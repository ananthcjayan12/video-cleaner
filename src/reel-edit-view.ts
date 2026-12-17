/**
 * The phone editor's view of a reel (src/phone/v2/EditV2.tsx): lines laid out on the timeline, where the reel jumps over
 * what was cut (preview without making the reel), and what changed. The keep rules themselves are server/reel-edit.ts.
 */
import { keptSeconds, reelTime, splitLines, type EditLine, type EditPlayRange, type EditWord } from '../server/reel-edit';

export type LineView = EditLine & {
  text: string; seconds: number;
  /** In the draft: every word kept, some, or none. */
  state: 'kept' | 'some' | 'cut';
  /** Where it plays in the current reel (reel seconds); missing when no word of it is in the reel now. */
  reelStart?: number; reelEnd?: number;
  /** Place on the timeline, px. */
  x: number; w: number;
};

/** Collapsed width of a cut line, so it can still be tapped and put back. */
export const CUT_WIDTH = 44;
const MIN_WIDTH = 64;

export function layoutLines(words: EditWord[], kept: boolean[], play: EditPlayRange[], speed: number, pxPerSecond: number, lines: EditLine[] = splitLines(words)): LineView[] {
  let x = 0;
  return lines.map((line) => {
    const span = words.slice(line.first, line.last + 1);
    const flags = kept.slice(line.first, line.last + 1);
    const state = flags.every(Boolean) ? 'kept' : flags.some(Boolean) ? 'some' : 'cut';
    const seconds = Math.max(0.2, words[line.last].end - words[line.first].start);
    let reelStart: number | undefined; let reelEnd: number | undefined;
    for (let i = line.first; i <= line.last; i += 1) {
      const t = reelTime(words, play, i, speed); if (t === undefined) continue;
      reelStart = reelStart === undefined ? t : Math.min(reelStart, t);
      reelEnd = Math.max(reelEnd ?? 0, t + (words[i].end - words[i].start) / (speed || 1));
    }
    const w = state === 'cut' ? CUT_WIDTH : Math.max(MIN_WIDTH, Math.round(seconds * pxPerSecond));
    const view: LineView = { ...line, text: span.map((word) => word.text).join(' '), seconds, state, x, w, ...(reelStart !== undefined ? { reelStart, reelEnd } : {}) };
    x += w + 4;
    return view;
  });
}

/** Total timeline width, px. */
export const timelineWidth = (lines: LineView[]) => (lines.length ? lines[lines.length - 1].x + lines[lines.length - 1].w : 0);

/** Parts of the current reel to jump over in the preview: words now in the reel that the draft cuts (reel seconds). */
export function skipSpans(words: EditWord[], draft: boolean[], play: EditPlayRange[], speed: number): Array<[number, number]> {
  const spans: Array<[number, number]> = []; let offset = 0; const k = speed || 1;
  for (const range of play) {
    const base = offset; const at = (i: number) => (base + Math.max(0, words[i].start - range.start)) / k;
    let open: number | undefined;
    for (let i = range.words[0]; i <= range.words[1]; i += 1) {
      if (!draft[i]) { if (open === undefined) open = i === range.words[0] ? base / k : at(i); }
      else if (open !== undefined) { spans.push([open, at(i)]); open = undefined; }
    }
    offset += range.end - range.start;
    if (open !== undefined) spans.push([open, offset / k]);
  }
  const merged: Array<[number, number]> = [];
  for (const span of spans.sort((a, b) => a[0] - b[0])) {
    const last = merged[merged.length - 1];
    if (last && span[0] - last[1] < 0.15) last[1] = Math.max(last[1], span[1]); else merged.push([...span]);
  }
  return merged;
}

/** The timeline position (px) of a reel second; the next line when it falls between lines. */
export function timeToX(lines: LineView[], t: number) {
  for (const line of lines) {
    if (line.reelStart === undefined || line.reelEnd === undefined) continue;
    if (t >= line.reelStart && t < line.reelEnd) return line.x + ((t - line.reelStart) / Math.max(0.01, line.reelEnd - line.reelStart)) * line.w;
  }
  const next = lines.filter((line) => line.reelStart !== undefined && line.reelStart >= t).sort((a, b) => a.reelStart! - b.reelStart!)[0];
  return next ? next.x : timelineWidth(lines);
}

/** The reel second at a timeline position, or undefined over a line that is not in the reel now. */
export function xToTime(lines: LineView[], x: number) {
  const line = lines.find((item) => x >= item.x && x < item.x + item.w + 4) ?? (x < 0 ? lines[0] : lines[lines.length - 1]);
  if (!line || line.reelStart === undefined || line.reelEnd === undefined) return undefined;
  const fraction = Math.min(1, Math.max(0, (x - line.x) / line.w));
  return line.reelStart + fraction * (line.reelEnd - line.reelStart);
}

export type EditSummary = { cutLines: number; cutWords: number; backLines: number; backWords: number; picturesOff: number; picturesOn: number; changed: boolean };
export function editSummary(lines: EditLine[], was: boolean[], now: boolean[], picturesWas: Record<string, boolean>, picturesNow: Record<string, boolean>): EditSummary {
  // A whole line cut or put back counts as a line; single words only in lines that stay (or stay cut).
  let cutWords = 0; let backWords = 0; let cutLines = 0; let backLines = 0;
  for (const line of lines) {
    const before = was.slice(line.first, line.last + 1).some(Boolean); const after = now.slice(line.first, line.last + 1).some(Boolean);
    if (before && !after) { cutLines += 1; continue; }
    if (!before && after) { backLines += 1; continue; }
    for (let i = line.first; i <= line.last; i += 1) { if (was[i] && !now[i]) cutWords += 1; if (!was[i] && now[i]) backWords += 1; }
  }
  let picturesOff = 0; let picturesOn = 0;
  for (const [id, on] of Object.entries(picturesNow)) if (picturesWas[id] !== on) { if (on) picturesOn += 1; else picturesOff += 1; }
  return { cutLines, cutWords, backLines, backWords, picturesOff, picturesOn, changed: cutLines + cutWords + backLines + backWords + picturesOff + picturesOn > 0 };
}

/** About how long the edited reel runs (seconds): the kept talk at the reel's speed, plus its ending. */
export const draftSeconds = (words: EditWord[], kept: boolean[], speed: number, outro: number) => keptSeconds(words, kept) / (speed || 1) + outro;
