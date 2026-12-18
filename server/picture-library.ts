/**
 * A reel's picture library (owner, 2026-12-12: "when redoing, reuse the B-roll we already made").
 *
 * Every picture made for a reel is kept with the words it shows: the camera reel's B-roll (broll-plan.json, each scene
 * has startWordId/endWordId) and the face + pictures / AI reel pictures of earlier director plans (archived here when a
 * new plan replaces them, instead of being deleted). A new director plan is told which lines already have a picture,
 * and after planning every picture beat whose words match a library picture gets that picture, so it is not made again.
 *
 * Files: <reel>/picture-library.json (entries) and <reel>/picture-library/ (archived copies of earlier plans' pictures).
 *
 * A picture is found again by the WORDS it shows, never by word ids alone (owner, 2026-12-17): "Listen again"
 * transcribes the talk anew and renumbers every word, and Athira's IMG_1598 got its pictures back on the old numbers,
 * up to 20 words (a line or two) away from what they show. Each picture keeps its line (`said`: the words, and a few
 * words either side); anchorLibrary finds that line in the transcript as it is now, and a picture whose line is gone,
 * changed or said twice the same way is not reused (a new one is made). Pictures saved without their line are never reused.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { HybridLook, HybridPlan, HybridSegment, SaidLine } from './hybrid-reel.js';

type Word = { id: string; text: string; start: number; end: number };
export type LibraryPicture = {
  id: string;
  /** Absolute path of the picture. */
  file: string;
  /** First and last word (transcript word ids) the picture shows. */
  from: string; to: string;
  /** What it shows (scene title / picture prompt), for the director. */
  shows: string;
  look?: HybridLook;
  source: 'broll' | 'plan';
  /** The line it shows, by its words (see the top of this file). Without it the picture is never reused. */
  said?: SaidLine;
};

const libraryFile = (workDir: string) => path.join(workDir, 'picture-library.json');
const libraryDir = (workDir: string) => path.join(workDir, 'picture-library');
const usable = async (file: string) => ((await fs.stat(file).catch(() => null))?.size ?? 0) > 10_000;
const short = (text: unknown, max: number) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

async function loadSaved(workDir: string): Promise<LibraryPicture[]> {
  const raw = await fs.readFile(libraryFile(workDir), 'utf8').then((text) => JSON.parse(text) as unknown, () => []);
  return Array.isArray(raw) ? raw.filter((p): p is LibraryPicture => Boolean(p && typeof p === 'object' && typeof (p as LibraryPicture).file === 'string' && (p as LibraryPicture).from && (p as LibraryPicture).to)) : [];
}

/** The camera reel's B-roll pictures (broll-plan.json), each with its word range. */
async function brollPictures(workDir: string): Promise<LibraryPicture[]> {
  const plan = await fs.readFile(path.join(workDir, 'broll-plan.json'), 'utf8').then((text) => JSON.parse(text) as { scenes?: Array<Record<string, unknown>> }, () => null);
  const out: LibraryPicture[] = [];
  for (const scene of plan?.scenes ?? []) {
    if (scene.enabled === false || typeof scene.startWordId !== 'string' || typeof scene.endWordId !== 'string') continue;
    const named = typeof scene.imageFile === 'string' && scene.imageFile ? scene.imageFile : `broll/${scene.id}.png`;
    const file = path.isAbsolute(named) ? named : path.join(workDir, named);
    if (!(await usable(file))) continue;
    // A scene's narration is the exact words it was planned on.
    const said = typeof scene.narration === 'string' && scene.narration.trim() ? { text: scene.narration.trim(), before: '', after: '' } : undefined;
    out.push({ id: `broll-${scene.id}`, file, from: scene.startWordId, to: scene.endWordId, shows: short(`${scene.title ?? ''}: ${scene.imagePrompt ?? scene.keyPoint ?? ''}`, 220), source: 'broll', ...(said ? { said } : {}) });
  }
  return out;
}

/** Everything the reel has: its B-roll and the archived pictures of earlier plans (missing files left out). */
export async function pictureLibrary(workDir: string): Promise<LibraryPicture[]> {
  const all = [...await brollPictures(workDir), ...await loadSaved(workDir)];
  const seen = new Set<string>(); const out: LibraryPicture[] = [];
  for (const picture of all) { if (seen.has(picture.file) || !(await usable(picture.file))) continue; seen.add(picture.file); out.push(picture); }
  return out;
}

/** The word ids spoken during a segment (reel time). */
export function segmentWordIds(seg: Pick<HybridSegment, 'start' | 'end'>, words: Word[]) {
  return words.filter((word) => word.start >= seg.start - 0.01 && word.start < seg.end).map((word) => word.id);
}
/** The picture a segment shows: a broll beat's file, or the picture on top of a split face beat. */
const pictureOf = (seg: HybridSegment) => seg.kind === 'broll' ? seg.file : seg.kind === 'talking' && seg.mode === 'split' ? seg.picture : undefined;
const takesPicture = (seg: HybridSegment) => seg.kind === 'broll' || (seg.kind === 'talking' && seg.mode === 'split');

/**
 * Before a new director plan replaces the old one: its made pictures go into the library (copied into
 * picture-library/, with the words they show) and the old picture folder is emptied, so a new beat can never pick up
 * an old beat's picture just because the ids repeat. `words`: the reel's timed words (to place pictures of plans saved
 * before word ranges were kept). Returns how many were added.
 */
export async function archivePlanPictures(workDir: string, autoDir: string, words: Word[]) {
  const plan = await fs.readFile(path.join(autoDir, 'hybrid-plan.json'), 'utf8').then((text) => JSON.parse(text) as HybridPlan, () => null);
  const saved = await loadSaved(workDir); let added = 0;
  if (plan?.segments?.length) {
    await fs.mkdir(libraryDir(workDir), { recursive: true });
    const stamp = Date.now().toString(36);
    for (const seg of plan.segments.filter(takesPicture)) {
      const own = path.join(autoDir, 'hybrid-broll', `${seg.id}.png`);
      const current = await usable(own) ? own : pictureOf(seg);
      if (!current || !(await usable(current))) continue;
      const ids = seg.wordIds?.length === 2 ? seg.wordIds : (() => { const spoken = segmentWordIds(seg, words); return spoken.length ? [spoken[0], spoken[spoken.length - 1]] : undefined; })();
      // Only with the words it was made for (a plan saved before lines were kept, or after the talk was transcribed
      // again, cannot say which words they were: its pictures are not kept for reuse).
      if (!ids || !seg.said?.text) continue;
      // A picture that already lives in the library (reused, or B-roll) is not copied again.
      if (current.startsWith(libraryDir(workDir) + path.sep) || current.startsWith(path.join(workDir, 'broll') + path.sep)) continue;
      const file = path.join(libraryDir(workDir), `${stamp}-${seg.id}${path.extname(current) || '.png'}`);
      await fs.copyFile(current, file);
      saved.push({ id: `plan-${stamp}-${seg.id}`, file, from: ids[0], to: ids[1], shows: short(seg.prompt, 220), ...(seg.look ? { look: seg.look } : {}), source: 'plan', said: seg.said });
      added++;
    }
    if (added) await fs.writeFile(libraryFile(workDir), JSON.stringify(saved, null, 1));
  }
  await fs.rm(path.join(autoDir, 'hybrid-broll'), { recursive: true, force: true });
  return added;
}

/** Index of each word id in the transcript order (for word-range overlap). */
const orderOf = (words: Word[]) => new Map(words.map((word, i) => [word.id, i]));

/** Lines for the director: which lines already have a picture (only lines still in the talk). Empty when there is none.
 *  transcript: the full transcript, for word order (the talk may have lost a picture's first or last word in the review). */
export function libraryForDirector(library: LibraryPicture[], words: Word[], transcript: Word[] = words) {
  const order = orderOf(transcript); const spoken = words.map((word) => order.get(word.id)).filter((at): at is number => at !== undefined);
  const said = (p: LibraryPicture) => spoken.some((at) => at >= order.get(p.from)! && at <= order.get(p.to)!);
  const placed = library.filter((p) => order.has(p.from) && order.has(p.to) && said(p)).sort((a, b) => order.get(a.from)! - order.get(b.from)!);
  if (!placed.length) return '';
  return [
    'READY PICTURES (already made for this reel; owner, 2026-12-12: reuse them, do not pay for them twice): a broll beat that starts at the first word of one of these lines gets that picture and is NOT drawn again. Put a broll beat (or a split face beat) on each of these lines where a picture fits, starting at its first word; still write a prompt for it (it is only used if no ready picture matches). New pictures only where no ready picture fits.',
    ...placed.map((p) => `  ${p.from}-${p.to}: ${p.shows}`),
  ].join('\n');
}

/* ---------- Finding a line again by its words ---------- */

// Malayalam chillu letters are also written as consonant + virama ("ൽ" / "ല്"): transcripts mix both.
const CHILLU: Record<string, string> = { 'ൺ': 'ണ്', 'ൻ': 'ന്', 'ർ': 'ര്', 'ൽ': 'ല്', 'ൾ': 'ള്', 'ൿ': 'ക്' };
/** Letters only: no spaces, punctuation or joiners, one spelling of each Malayalam letter. */
export function lettersOf(text: string) {
  return text.normalize('NFC').toLowerCase().replace(/[ൺൻർൽൾൿ]/g, (c) => CHILLU[c]).replace(/[\u200b-\u200d\s.,!?;:"'“”‘’()[\]…\-–—|/]+/g, '');
}
const pairsOf = (letters: string) => { const out = new Map<string, number>(); for (let i = 0; i + 1 < letters.length; i++) { const p = letters.slice(i, i + 2); out.set(p, (out.get(p) ?? 0) + 1); } return out; };
/** How alike two texts are, 0-1 (shared letter pairs). */
export function alike(a: string, b: string) {
  const x = pairsOf(lettersOf(a)); const y = pairsOf(lettersOf(b));
  let sizeX = 0; let sizeY = 0; let both = 0;
  for (const n of x.values()) sizeX += n; for (const n of y.values()) sizeY += n;
  if (!sizeX && !sizeY) return 1; if (!sizeX || !sizeY) return 0;
  for (const [pair, n] of x) both += Math.min(n, y.get(pair) ?? 0);
  return (2 * both) / (sizeX + sizeY);
}
/** How much of `part` is inside `whole`, 0-1 (a beat shows part of a picture's line). */
export function within(part: string, whole: string) {
  const x = pairsOf(lettersOf(part)); const y = pairsOf(lettersOf(whole)); let size = 0; let inside = 0;
  for (const [pair, n] of x) { size += n; inside += Math.min(n, y.get(pair) ?? 0); }
  return size ? inside / size : 0;
}
const CONTEXT_WORDS = 6;
/** The line words[first..last] by its words, with the words either side. */
export function saidLine(words: Word[], first: number, last: number): SaidLine {
  const text = (from: number, to: number) => words.slice(Math.max(0, from), Math.max(0, to)).map((word) => word.text).join(' ');
  return { text: text(first, last + 1), before: text(first - CONTEXT_WORDS, first), after: text(last + 1, last + 1 + CONTEXT_WORDS) };
}
/** Too short to find again with confidence (a word or two that is said all over the talk). */
const MIN_LETTERS = 6;
/** A window is the line when its words are this alike (spelling may differ a little between two transcripts). */
const SAME_LINE = 0.72;

/**
 * Where a line is in the transcript now: the first and last word index, or null when it is not there, not said the
 * same way any more, or said twice so it is unclear which (then the picture is made again instead of guessed).
 */
export function findLine(said: SaidLine, transcript: Word[]): [number, number] | null {
  if (lettersOf(said.text).length < MIN_LETTERS || !transcript.length) return null;
  const n = Math.max(1, said.text.split(/\s+/).filter(Boolean).length);
  const found: Array<{ first: number; last: number; same: number; score: number }> = [];
  for (let first = 0; first < transcript.length; first++) {
    let best: { last: number; same: number } | null = null;
    for (let length = Math.max(1, n - 2); length <= n + 3 && first + length <= transcript.length; length++) {
      const last = first + length - 1;
      const same = alike(said.text, transcript.slice(first, last + 1).map((word) => word.text).join(' '));
      if (!best || same > best.same + 1e-9 || (Math.abs(same - best.same) < 1e-9 && Math.abs(length - n) < Math.abs(best.last - first + 1 - n))) best = { last, same };
    }
    if (!best || best.same < SAME_LINE) continue;
    const near = saidLine(transcript, first, best.last);
    const context = (said.before ? alike(said.before, near.before) : 0) + (said.after ? alike(said.after, near.after) : 0);
    found.push({ first, last: best.last, same: best.same, score: best.same + 0.15 * context });
  }
  if (!found.length) return null;
  found.sort((a, b) => b.score - a.score);
  const top = found[0];
  // The same line said again elsewhere, just as alike: unclear which one the picture was made for.
  const other = found.find((f) => f.last < top.first || f.first > top.last);
  if (other && other.score > top.score - 0.08) return null;
  return [top.first, top.last];
}

/**
 * The library placed on the transcript as it is now: each picture's line found again by its words, its from/to set to
 * the words that say it now. Pictures without their line, or whose line is not found, are left out (made again).
 */
export function anchorLibrary(library: LibraryPicture[], transcript: Word[]): LibraryPicture[] {
  return library.flatMap((picture) => {
    if (!picture.said?.text) return [];
    const at = findLine(picture.said, transcript);
    return at ? [{ ...picture, from: transcript[at[0]].id, to: transcript[at[1]].id }] : [];
  });
}

/**
 * After planning: every picture beat gets a library picture whose words cover most of the beat's words (each picture
 * used once), and every picture beat remembers its word range and its line (for the next archive). `library` must be
 * anchored on `transcript` (anchorLibrary). A picture is only given when the words the beat shows are the picture's
 * own line (checked by their words, not only their ids). Returns how many were reused.
 */
export function reuseLibraryPictures(segments: HybridSegment[], words: Word[], library: LibraryPicture[], transcript: Word[] = words) {
  const order = orderOf(transcript); const at = orderOf(words); const used = new Set<string>(); let reused = 0;
  for (const seg of segments.filter(takesPicture)) {
    const spoken = segmentWordIds(seg, words);
    if (spoken.length) { seg.wordIds = [spoken[0], spoken[spoken.length - 1]]; seg.said = saidLine(words, at.get(spoken[0])!, at.get(spoken[spoken.length - 1])!); }
    if (pictureOf(seg) || !spoken.length) continue;
    // A build-up run is made as one chain (each picture from the one before), never from saved pictures.
    if (seg.buildsOn || segments.some((other) => other.buildsOn === seg.id)) continue;
    let best: LibraryPicture | undefined; let bestShare = 0;
    for (const picture of library) {
      if (used.has(picture.file)) continue;
      const from = order.get(picture.from); const to = order.get(picture.to);
      if (from === undefined || to === undefined) continue;
      const inside = spoken.filter((id) => { const i = order.get(id); return i !== undefined && i >= from && i <= to; }).length;
      const share = inside / spoken.length;
      if (share > bestShare) { best = picture; bestShare = share; }
    }
    // Most of the beat's words are what the picture shows, and they really are its line's words.
    if (!best || bestShare < 0.5 || !best.said?.text || within(seg.said!.text, best.said.text) < 0.6) continue;
    used.add(best.file); reused++;
    if (seg.kind === 'broll') seg.file = best.file; else seg.picture = best.file;
  }
  return reused;
}
