/**
 * A reel's picture library (owner, 2026-12-12: "when redoing, reuse the B-roll we already made").
 *
 * Every picture made for a reel is kept with the words it shows: the camera reel's B-roll (broll-plan.json, each scene
 * has startWordId/endWordId) and the face + pictures / AI reel pictures of earlier director plans (archived here when a
 * new plan replaces them, instead of being deleted). A new director plan is told which lines already have a picture,
 * and after planning every picture beat whose words match a library picture gets that picture, so it is not made again.
 *
 * Files: <reel>/picture-library.json (entries) and <reel>/picture-library/ (archived copies of earlier plans' pictures).
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { HybridPlan, HybridSegment } from './hybrid-reel.js';

type Word = { id: string; text: string; start: number; end: number };
export type LibraryPicture = {
  id: string;
  /** Absolute path of the picture. */
  file: string;
  /** First and last word (transcript word ids) the picture shows. */
  from: string; to: string;
  /** What it shows (scene title / picture prompt), for the director. */
  shows: string;
  look?: 'photo' | 'screenshot';
  source: 'broll' | 'plan';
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
    out.push({ id: `broll-${scene.id}`, file, from: scene.startWordId, to: scene.endWordId, shows: short(`${scene.title ?? ''}: ${scene.imagePrompt ?? scene.keyPoint ?? ''}`, 220), source: 'broll' });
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
      if (!ids) continue;
      // A picture that already lives in the library (reused, or B-roll) is not copied again.
      if (current.startsWith(libraryDir(workDir) + path.sep) || current.startsWith(path.join(workDir, 'broll') + path.sep)) continue;
      const file = path.join(libraryDir(workDir), `${stamp}-${seg.id}${path.extname(current) || '.png'}`);
      await fs.copyFile(current, file);
      saved.push({ id: `plan-${stamp}-${seg.id}`, file, from: ids[0], to: ids[1], shows: short(seg.prompt, 220), ...(seg.look ? { look: seg.look } : {}), source: 'plan' });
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

/**
 * After planning: every picture beat gets a library picture whose words cover most of the beat's words (each picture
 * used once), and every picture beat remembers its word range (for the next archive). Returns how many were reused.
 */
export function reuseLibraryPictures(segments: HybridSegment[], words: Word[], library: LibraryPicture[], transcript: Word[] = words) {
  const order = orderOf(transcript); const used = new Set<string>(); let reused = 0;
  for (const seg of segments.filter(takesPicture)) {
    const spoken = segmentWordIds(seg, words);
    if (spoken.length) seg.wordIds = [spoken[0], spoken[spoken.length - 1]];
    if (pictureOf(seg) || !spoken.length) continue;
    let best: LibraryPicture | undefined; let bestShare = 0;
    for (const picture of library) {
      if (used.has(picture.file)) continue;
      const from = order.get(picture.from); const to = order.get(picture.to);
      if (from === undefined || to === undefined) continue;
      const inside = spoken.filter((id) => { const at = order.get(id); return at !== undefined && at >= from && at <= to; }).length;
      const share = inside / spoken.length;
      if (share > bestShare) { best = picture; bestShare = share; }
    }
    // Most of the beat's words are what the picture shows.
    if (!best || bestShare < 0.5) continue;
    used.add(best.file); reused++;
    if (seg.kind === 'broll') seg.file = best.file; else seg.picture = best.file;
  }
  return reused;
}
