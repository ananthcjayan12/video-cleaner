/**
 * "Edit video" on the phone (owner, 2026-12-17): a finished camera reel is cut again from the phone. The phone edits the
 * reel's keep decision (which words of her recording stay) and which B-roll pictures show; the server makes the reel
 * again from the cutting step with the same pictures, so captions and pictures follow the words.
 * Pure, and free of imports: the phone screen (src/phone/v2/EditV2.tsx) uses the same functions for its live length.
 */

export type EditWord = { id: string; text: string; start: number; end: number };
export type EditKeepRange = { startWordId: string; endWordId: string; reason?: string };
/** A part of the reel's play order: source words [first, last] played from `start` (source seconds) for (end - start). */
export type EditPlayRange = { words: [number, number]; start: number; end: number };
/** A spoken line on the editor's timeline: transcript words first..last. */
export type EditLine = { first: number; last: number };

/** Shortest reel the editor saves (seconds of kept talk). */
export const MIN_EDIT_SECONDS = 5;
const LINE_END = /[.?!।॥]["'”’)\]]*$/;
const MAX_LINE_WORDS = 18;
const LINE_GAP = 0.7;

/** Her talk split into lines: at the end of a sentence, at a pause, or every 18 words at most. */
export function splitLines(words: EditWord[]): EditLine[] {
  const lines: EditLine[] = []; let first = 0;
  for (let i = 0; i < words.length; i += 1) {
    const next = words[i + 1];
    const end = !next || LINE_END.test(words[i].text.trim()) || next.start - words[i].end > LINE_GAP || i - first + 1 >= MAX_LINE_WORDS;
    if (end) { lines.push({ first, last: i }); first = i + 1; }
  }
  return lines;
}

/** Which words the reel keeps, one flag per word. */
export function keptFlags(words: EditWord[], keepRanges: EditKeepRange[]): boolean[] {
  const index = new Map(words.map((word, i) => [word.id, i]));
  const flags = words.map(() => false);
  for (const range of keepRanges) {
    const a = index.get(range.startWordId); const b = index.get(range.endWordId);
    if (a === undefined || b === undefined) continue;
    for (let i = a; i <= b; i += 1) flags[i] = true;
  }
  return flags;
}

/** Kept words as index ranges [[first, last], ...] in order (what the phone sends). */
export function flagsToIndexRanges(flags: boolean[]): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  flags.forEach((kept, i) => {
    if (!kept) return;
    const last = out[out.length - 1];
    if (last && last[1] === i - 1) last[1] = i; else out.push([i, i]);
  });
  return out;
}

/** About how long the kept talk runs (each kept run from its first word to its last, plus the cutter's small padding). */
export function keptSeconds(words: EditWord[], flags: boolean[]) {
  return flagsToIndexRanges(flags).reduce((sum, [a, b]) => sum + Math.max(0, words[b].end - words[a].start) + 0.2, 0);
}

/** Where a source word plays in the current reel (seconds of the reel at its speed), or undefined when it is cut. */
export function reelTime(words: EditWord[], ranges: EditPlayRange[], index: number, speed = 1) {
  let offset = 0;
  for (const range of ranges) {
    if (index >= range.words[0] && index <= range.words[1]) return (offset + Math.max(0, words[index].start - range.start)) / (speed || 1);
    offset += range.end - range.start;
  }
  return undefined;
}

export type EditCheck =
  | { ok: true; keepRanges: EditKeepRange[]; changed: boolean; removed: number; added: number; seconds: number }
  | { ok: false; error: string };

/** The phone's kept index ranges checked against the transcript and turned into the reel's keep decision. */
export function checkKeep(words: EditWord[], before: EditKeepRange[], keep: unknown): EditCheck {
  if (!Array.isArray(keep) || !keep.length) return { ok: false, error: 'The edit removed the whole talk.' };
  const flags = words.map(() => false); let previous = -1;
  for (const pair of keep) {
    if (!Array.isArray(pair) || pair.length !== 2) return { ok: false, error: 'The edit is not readable. Open the editor again.' };
    const [a, b] = pair.map(Number);
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b >= words.length || a > b) return { ok: false, error: 'The edit does not match this reel. Open the editor again.' };
    if (a <= previous) return { ok: false, error: 'The edit is out of order. Open the editor again.' };
    for (let i = a; i <= b; i += 1) flags[i] = true;
    previous = b;
  }
  const seconds = keptSeconds(words, flags);
  if (seconds < MIN_EDIT_SECONDS) return { ok: false, error: `Keep at least ${MIN_EDIT_SECONDS} seconds of talk.` };
  const was = keptFlags(words, before);
  let removed = 0; let added = 0;
  flags.forEach((kept, i) => { if (was[i] && !kept) removed += 1; if (!was[i] && kept) added += 1; });
  // Unchanged runs keep their reason (e.g. the cleaner's note); new runs say they came from the phone.
  const reasons = new Map(before.map((range) => [`${range.startWordId}:${range.endWordId}`, range.reason ?? '']));
  const keepRanges = flagsToIndexRanges(flags).map(([a, b]) => {
    const startWordId = words[a].id; const endWordId = words[b].id;
    return { startWordId, endWordId, reason: reasons.get(`${startWordId}:${endWordId}`) ?? 'Kept in the phone editor' };
  });
  return { ok: true, keepRanges, changed: removed > 0 || added > 0, removed, added, seconds };
}

/** Picture switches from the phone: only scenes of this reel, only true/false. */
export function checkPictures(sceneIds: string[], raw: unknown): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  if (!raw || typeof raw !== 'object') return out;
  const known = new Set(sceneIds);
  for (const [id, on] of Object.entries(raw as Record<string, unknown>)) if (known.has(id) && typeof on === 'boolean') out[id] = on;
  return out;
}

// ---- AI-face reels (owner, 2026-12-17, part 2): the made picture + voice is cut at word gaps, like a camera reel. ----
const FPS = 30;
const onFrame = (t: number) => Math.round(t * FPS) / FPS;

/** Narration seconds to keep for the kept words: padded like the camera cutter but never into a cut word, the very
 *  start and end kept whole when their words stay, on whole frames so picture and voice are cut at the same moment. */
export function keepSpans(words: EditWord[], flags: boolean[], duration: number): Array<[number, number]> {
  const spans: Array<[number, number]> = [];
  for (const [a, b] of flagsToIndexRanges(flags)) {
    const prev = words[a - 1]; const next = words[b + 1];
    const start = !prev ? 0 : Math.max(words[a].start - 0.08, Math.min(words[a].start, prev.end + 0.01));
    const end = !next ? duration : Math.min(words[b].end + 0.12, Math.max(words[b].end, next.start - 0.01));
    const span: [number, number] = [onFrame(Math.max(0, start)), onFrame(Math.min(duration, end))];
    if (span[1] - span[0] < 1 / FPS) continue;
    const last = spans[spans.length - 1];
    if (last && span[0] <= last[1]) last[1] = Math.max(last[1], span[1]); else spans.push(span);
  }
  return spans;
}

/** Seconds of the cut narration. */
export const spansSeconds = (spans: Array<[number, number]>) => spans.reduce((sum, [a, b]) => sum + (b - a), 0);

/** A narration span (e.g. a face moment) through the cut: its parts on the edited timeline, joined where they meet. */
export function remapSpan(start: number, end: number, spans: Array<[number, number]>): Array<[number, number]> {
  const out: Array<[number, number]> = []; let offset = 0;
  for (const [a, b] of spans) {
    const s = Math.max(start, a); const e = Math.min(end, b);
    if (e - s > 1e-6) {
      const from = offset + s - a; const to = offset + e - a; const last = out[out.length - 1];
      if (last && Math.abs(last[1] - from) < 1e-6) last[1] = to; else out.push([from, to]);
    }
    offset += b - a;
  }
  return out;
}

/** The play order of a cut narration (edit.json ranges): each kept span with the kept words in it. */
export function cutPlayRanges(words: EditWord[], flags: boolean[], spans: Array<[number, number]>): EditPlayRange[] {
  const out: EditPlayRange[] = [];
  for (const [a, b] of spans) {
    let first = -1; let last = -1;
    words.forEach((word, i) => { if (flags[i] && word.start >= a - 1e-6 && word.start < b) { if (first < 0) first = i; last = i; } });
    if (first >= 0) out.push({ words: [first, last], start: a, end: b });
  }
  return out;
}

/** The kept words with their times on the cut timeline (the captions are made from them). */
export function cutWords<T extends EditWord>(words: T[], flags: boolean[], spans: Array<[number, number]>): T[] {
  return words.flatMap((word, i) => {
    if (!flags[i]) return [];
    const at = remapSpan(word.start, word.end, spans)[0];
    return at ? [{ ...word, start: at[0], end: at[1] }] : [];
  });
}

/** A narration moment (a sound cue) on the cut timeline, or null when it falls in a cut part. */
export function remapTime(t: number, spans: Array<[number, number]>): number | null {
  let offset = 0;
  for (const [a, b] of spans) { if (t >= a - 1e-6 && t < b) return offset + Math.max(0, t - a); offset += b - a; }
  return null;
}

/** A kept narration span and the part of the made picture shown for it: start..end of the voice, video from..to, the
 *  first frame held for `lead` s and the last for `tail` s (lead + to - from + tail = end - start). */
export type CutPiece = { start: number; end: number; from: number; to: number; lead: number; tail: number };
/**
 * The picture cut for the kept spans: where a span starts or ends a moment (face, picture, stick) only a sliver in, that
 * sliver of a moment that is otherwise cut would flash for a few frames; instead the next (or previous) moment's frame
 * is held there. The voice is never changed, so the face keeps its lip sync.
 */
export function cutPieces(spans: Array<[number, number]>, boundaries: number[], sliver = 0.35): CutPiece[] {
  return spans.map(([start, end]) => {
    let from = start; let to = end;
    const after = boundaries.filter((b) => b > start + 1e-6 && b < start + sliver).sort((a, b) => b - a)[0];
    if (after !== undefined) from = onFrame(after);
    const before = boundaries.filter((b) => b < end - 1e-6 && b > end - sliver && b > from + 1 / FPS).sort((a, b) => a - b)[0];
    if (before !== undefined) to = onFrame(before);
    if (to - from < 1 / FPS) { from = start; to = end; }
    return { start, end, from, to, lead: from - start, tail: end - to };
  });
}
/** Where a moment (narration start..end) shows in the cut reel, with the held frames counted. */
export function remapMoment(start: number, end: number, pieces: CutPiece[]): Array<[number, number]> {
  start = onFrame(start); end = onFrame(end); // the made video starts each moment on a whole frame (hybrid_base.py)
  const out: Array<[number, number]> = []; let offset = 0;
  for (const p of pieces) {
    const s = Math.max(start, p.from); const e = Math.min(end, p.to);
    if (e - s > 1e-6) {
      let a = offset + p.lead + (s - p.from); let b = offset + p.lead + (e - p.from);
      if (s <= p.from + 1e-6) a = offset; // its first frame is held over the lead
      if (e >= p.to - 1e-6) b = offset + (p.end - p.start); // its last frame is held over the tail
      const last = out[out.length - 1];
      if (last && Math.abs(last[1] - a) < 1e-6) last[1] = b; else out.push([a, b]);
    }
    offset += p.end - p.start;
  }
  return out;
}

// ---- Caption fixes and added pictures (owner, 2026-12-17, part 2) ----
export const MAX_TEXT_FIXES = 200;
export const MAX_ADDS = 12;

/** Spelling fixes for caption words: word index -> new text (one word or a few, no line breaks); unchanged ones dropped. */
export function checkTexts(words: EditWord[], raw: unknown): { ok: true; texts: Record<number, string> } | { ok: false; error: string } {
  const texts: Record<number, string> = {};
  if (raw === undefined || raw === null) return { ok: true, texts };
  if (typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, error: 'Bad word fixes.' };
  const entries = Object.entries(raw as Record<string, unknown>);
  if (entries.length > MAX_TEXT_FIXES) return { ok: false, error: `At most ${MAX_TEXT_FIXES} word fixes at a time.` };
  for (const [key, value] of entries) {
    const i = Number(key);
    if (!Number.isInteger(i) || i < 0 || i >= words.length || typeof value !== 'string') return { ok: false, error: 'Bad word fixes.' };
    const text = value.replace(/\s+/g, ' ').trim();
    if (!text) return { ok: false, error: `"${words[i].text}" cannot be empty. Cut the word instead.` };
    if (text.length > 40) return { ok: false, error: `"${text.slice(0, 20)}…" is too long for one word.` };
    if (text !== words[i].text) texts[i] = text;
  }
  return { ok: true, texts };
}

export type EditAdd = { first: number; last: number; to: 'ai' | 'own'; note?: string; mediaId?: string };
/** Pictures added on lines: a new AI picture (with what it should show) or one of her uploads; never two on one word. */
export function checkAdds(words: EditWord[], raw: unknown, media: string[]): { ok: true; adds: EditAdd[] } | { ok: false; error: string } {
  if (raw === undefined || raw === null) return { ok: true, adds: [] };
  if (!Array.isArray(raw)) return { ok: false, error: 'Bad added pictures.' };
  if (raw.length > MAX_ADDS) return { ok: false, error: `At most ${MAX_ADDS} added pictures at a time.` };
  const adds: EditAdd[] = [];
  for (const item of raw as Array<Record<string, unknown>>) {
    const first = Number(item?.first); const last = Number(item?.last); const to = item?.to;
    if (!Number.isInteger(first) || !Number.isInteger(last) || first < 0 || last < first || last >= words.length || (to !== 'ai' && to !== 'own')) return { ok: false, error: 'Bad added picture.' };
    const note = typeof item.note === 'string' ? item.note.replace(/\s+/g, ' ').trim().slice(0, 300) : '';
    const mediaId = typeof item.mediaId === 'string' ? item.mediaId : undefined;
    if (to === 'own' && (!mediaId || !media.includes(mediaId))) return { ok: false, error: 'That photo or clip is not uploaded any more. Add it again.' };
    if (adds.some((a) => first <= a.last && last >= a.first)) return { ok: false, error: 'Two added pictures are on the same line. Keep one.' };
    adds.push({ first, last, to, ...(note ? { note } : {}), ...(to === 'own' ? { mediaId } : {}) });
  }
  return { ok: true, adds: adds.sort((a, b) => a.first - b.first) };
}

/** A moment of an AI reel (face, picture, stick scene, her photo or clip) as far as splitting it is concerned. */
export type SplitMoment = { id: string; kind: string; mode?: string; start: number; end: number; file?: string; ownVideo?: boolean; clipStart?: number };
export const MIN_MOMENT = 0.6;
/**
 * Make room for a new picture at start..end (narration seconds) inside one moment: the moment before it and the rest
 * after it keep what they show (her clip carries on where it was), leftovers shorter than MIN_MOMENT go to the new
 * one. Returns the new list and the new moment's id; null when it is not inside one moment or that moment is a face.
 */
export function splitMoment<T extends SplitMoment>(segments: T[], start: number, end: number, newId: string): { segments: T[]; id: string } | { error: string } {
  const index = segments.findIndex((seg) => start >= seg.start - 1e-6 && start < seg.end);
  if (index < 0) return { error: 'That line is not in the reel.' };
  const seg = segments[index];
  if (seg.kind === 'talking') return { error: 'This line is on the AI face. Swap the face for a picture in Change pictures.' };
  let from = onFrame(start); let to = onFrame(Math.min(end, seg.end));
  if (from - seg.start < MIN_MOMENT) from = seg.start;
  if (seg.end - to < MIN_MOMENT) to = seg.end;
  if (to - from < MIN_MOMENT) return { error: 'That line is too short for a picture of its own.' };
  const parts: T[] = [];
  if (from > seg.start) parts.push({ ...seg, end: from });
  parts.push({ ...seg, id: newId, start: from, end: to, file: undefined, clipStart: undefined, ownVideo: undefined });
  if (to < seg.end) parts.push({ ...seg, id: `${seg.id}-r${Math.round(to * 10)}`, start: to, ...(seg.kind === 'own' && seg.ownVideo ? { clipStart: (seg.clipStart ?? 0) + (to - seg.start) } : {}) });
  return { segments: [...segments.slice(0, index), ...parts, ...segments.slice(index + 1)], id: newId };
}
