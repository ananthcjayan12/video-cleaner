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
