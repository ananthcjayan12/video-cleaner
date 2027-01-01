import type { PackLook } from './niche-packs.js';
import { captionStates } from './captions.js';
import { motionStates, type ReelGraphic } from './reel-motion.js';
import type { BrandTheme, Freebie } from './brand-theme.js';
import { cpuWork } from './governor.js';
import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CaptionPhrase } from './captions.js';
import type { KeepRange, Word } from './project-store.js';

/**
 * One-tap "Auto reel": upload -> audio -> transcript -> aggressive clean -> B-roll plan + images -> edit (cuts snapped
 * to quiet points, alternating zoom, mastered voice) -> Glass Card captions -> composite with B-roll and whooshes.
 * This module holds the pieces that do not need the web server; server/index.ts runs the job.
 */
export type AutoStageId = 'audio' | 'transcribe' | 'clean' | 'review' | 'montage' | 'guide' | 'hybrid-plan' | 'hybrid-make' | 'cutaway-plan' | 'broll-plan' | 'broll-images' | 'edit' | 'cutaways' | 'motion' | 'captions' | 'compose' | 'package';
export type AutoStage = { id: AutoStageId; label: string; state: 'pending' | 'running' | 'done' | 'skipped' | 'failed'; detail?: string; seconds?: number };
export type AutoJob = {
  directorBrief?: import('./creative-brief.js').CreativeBrief;
  trace?: import('./creative-director.js').Trace;
  audit?: import('./creative-director.js').Audit;
  inspectionError?:string;
  captionTreatment?:string;
  state: 'running' | 'review' | 'completed' | 'failed' | 'stopped'; stages: AutoStage[]; startedAt: number; finishedAt?: number;
  /** The reel's own PDF guide (download address), when it made one (server/reel-guide.ts). */
  guideUrl?: string;
  /** The guide on catalogue.srshti.co.in (the link for the comment DM) and its PDF there. */
  guideLink?: string; guidePdfLink?: string;
  /** Seconds of cover still at the end of the finished reel (0 or absent: none). */
  coverSeconds?: number;
  /** Seconds of the clinic's saved ending (brand-outro.ts) after the talk, before the cover. */
  outroSeconds?: number;
  /** While state is "review": the transcript and the current keep decision for the review screen. */
  review?: { words: Array<{ id: string; text: string; start: number; end: number }>; keepRanges: KeepRange[]; keptSeconds: number; sourceSeconds: number; notes?: string; redoing?: boolean; flags?: import('./claims.js').ClaimFlag[];
    /** Several clips: each one's words, in the reel's order (the review screen can reorder them). */
    clips?: Array<{ id: string; name: string; seconds: number; firstWordId: string; lastWordId: string }>; orderNotes?: string[] };
  /** Set while waiting for another reel to finish rendering (this machine renders one at a time). */
  queuePosition?: number; resumed?: boolean;
  /** The creator's last "Tell us what to change" comment (server/reel-feedback.ts), for the cover/caption writer. */
  feedback?: string;
  error?: string; outputPath?: string; previewUrl?: string; downloadUrl?: string; sourceSeconds?: number; finalSeconds?: number;
  /** Playback speed of the finished reel (owner, 2026-12-03: "make it a little faster"); 1 or absent = as made. speedBase = the 1x files, every speed is made from them. speeding = being made now. */
  speed?: number; speedBase?: { output: string; seconds: number }; speeding?: number;
  /** The voice was already sped to this before the reel was built (own-voice reels): no speed-up afterwards. */
  builtSpeed?: number;
  options: AutoOptions; stopRequested?: boolean;
  /** Thumbnail and Instagram post caption, made after the reel (and remade from the review screen). */
  package?: ReelPackage;
  /** A redo that keeps the talk (face + pictures): the next package keeps this post caption, hashtags and cover text and
   *  only picks a new cover frame (owner, 2026-12-12: same talk, same text). */
  keepPackageText?: Pick<ReelPackage, 'caption' | 'hashtags' | 'lines' | 'label' | 'badges'>;
  /** Engines the reel ran on, and what it cost (shown to the owner only). */
  profile?: import('./usage.js').EngineProfile; cost?: import('./usage.js').UsageSummary;
  /** The computer the last render step ran on ('hub' or a node id), so the next one goes where the files already are. */
  renderNode?: string;
  /** Only on a render computer: the steps the hub asked it to run in one trip (owner, 2026-12-14: captions + compose together). */
  only?: AutoStageId | AutoStageId[];
  /** A render computer kept this reel's big working files (shots, voice tracks, frames) and sends them later: its id. */
  heldOn?: string;
  /** A phone edit is being made (server/reel-edit.ts): if it fails or is stopped, the reel as it was (auto/before-edit/)
   *  is put back, so a reel waiting for its posting time still goes out. */
  editing?: { at: number; by?: string };
  /** The last phone edit could not be made (why); the reel is the one from before it. Cleared by the next edit or redo. */
  editFailed?: string;
  /** The next director step makes every picture new instead of reusing the reel's earlier ones (a redo asked for "all-new
   *  pictures": the doctor did not like them). Cleared once the director has planned. */
  freshPictures?: boolean;
  /** Things that went wrong without stopping the reel, shown on the reel screen so someone looks before it posts
   *  (owner, 2026-12-17: exact word timing failed, a step made no progress for a long time). */
  warnings?: string[];
  /** Clip edits on the made reel (server/reel-clips.ts): `output` is the edited reel the job points at, `base` the reel
   *  as made (what music, speed and effect changes work on; the edit is put on again after them). Stale (ignored) once
   *  outputPath is no longer `output`, e.g. after the reel was made again. */
  clipEdit?: { base: { output: string; seconds: number }; output: string; seconds: number; at: number; by?: string; clips: number };
  /** Clip edits being saved now (the autopilot waits for them). */
  clipping?: { at: number; by?: string };
  /** The last clip edit could not be saved (why); the reel is as it was before it. */
  clipFailed?: string;
};

/** The render steps that go to a render computer in one trip: captions and the final step together (no hub step between them). */
export function renderTrip(job: Pick<AutoJob, 'stages'>, id: AutoStageId): AutoStageId[] {
  const pending = (stage: AutoStageId) => { const item = job.stages.find((s) => s.id === stage); return Boolean(item && item.state !== 'done' && item.state !== 'skipped'); };
  return id === 'captions' && pending('compose') ? ['captions', 'compose'] : [id];
}
export type AutoOptions = { targetDurationSec?: number; imageProvider: 'gemini' | 'chatgpt'; broll: boolean; captions: boolean; review: boolean; thumbnail?: boolean; postCaption?: boolean; /** asked by a creative brief for this one reel */ captionSize?: 'short' | 'long';
  /** Where the render steps run: 'auto' (any free computer), 'hub' or a render computer's id; unset = the owner's default. */
  renderOn?: string;
  /** Hybrid AI reel (2026-12-02): a narration without camera footage; the director mixes AI face, B-roll and stick scenes. */
  hybrid?: import('./hybrid-reel.js').HybridSwitches;
  /** "Face + pictures" for a camera reel (owner, 2026-12-10): the talk is cleaned and checked as usual, then edited like a
   *  face + voice reel, with the face moments cut from her own recording instead of the AI face (no Pixar). */
  cameraFace?: boolean;
  /** Camera reels (owner, 2026-12-03): Pixar clips (~40%) and stick scenes cut in over the doctor's talk (server/cutaways.ts). */
  cutaways?: import('./cutaway-switches.js').CutawaySwitches;
  /** "Narration + clips" (2026-12-04): a voice-over plus her clips; Gemini edits the clips into the base video (server/montage.ts). */
  montage?: boolean;
  /** "Also make a PDF guide" (2026-12-04): the reel's promised PDF, written and laid out by the app (server/reel-guide.ts).
   *  "auto" (owner's and Jithu's reels, 2026-12-05): made when the talk promises a freebie for a comment. */
  guide?: boolean | 'auto';
  /** "How much B-roll" (owner, 2026-12-05): percent of the reel shown as B-roll (her clips first, then pictures), 10-80; unset = about 30%. */
  brollShare?: number;
  /** A "Miniature story" (server/miniature.ts): the conversation script; the reel is made from it alone, without a recording. */
  miniature?: { script: string };
  /** Made overnight (owner, 2026-12-15): until this moment (ms) its Claude API calls go through the Batch API at half price. */
  batchUntil?: number;
  /** Made together with other reels: its AI faces share their GPU start, which opens at the latest at this moment (face-batch.ts). */
  facesBy?: number };
export type ThumbnailBadge = { icon: string; label?: string };
export type ReelPackage = {
  state: 'running' | 'ready' | 'failed'; error?: string;
  /** Candidate frames of the speaker (URLs of small previews) and the one used. */
  frames: string[]; frame: number; faces?: number[];
  lines: string[]; label: string; badges: ThumbnailBadge[]; caption: string; hashtags: string[];
  thumbnailPath?: string; thumbnailUrl?: string; thumbnailDownloadUrl?: string;
};

export const AUTO_STAGES: Array<[AutoStageId, string]> = [
  ['audio', 'Preparing audio'], ['transcribe', 'Transcribing'], ['clean', 'Cleaning the talk'], ['review', 'Your review'], ['montage', 'Editing your clips'], ['guide', 'Making your PDF guide'], ['hybrid-plan', 'Directing the reel'],
  ['hybrid-make', 'Making face, pictures and stick scenes'], ['cutaway-plan', 'Choosing cartoon moments'], ['broll-plan', 'Planning B-roll'],
  ['broll-images', 'Making B-roll images'], ['edit', 'Cutting, zoom and voice'], ['cutaways', 'Pixar clips and stick scenes'], ['motion', 'Planning motion & sound'], ['captions', 'Rendering captions'], ['compose', 'Putting it together'], ['package', 'Thumbnail & post caption'],
];
/** The steps of a miniature story, under names the reel screen already knows. */
export const MINIATURE_STAGES: Array<[AutoStageId, string]> = [['audio', 'Recording the voices'], ['hybrid-plan', 'Planning every shot'], ['hybrid-make', 'Drawing characters and pictures'], ['compose', 'Making the film, music and sounds'], ['package', 'Cover & post caption']];
export const newAutoJob = (options: AutoOptions): AutoJob => options.miniature ? { state: 'running', startedAt: Date.now(), options, stages: MINIATURE_STAGES.map(([id, label]) => ({ id, label, state: 'pending' as const })) } : ({
  state: 'running', startedAt: Date.now(), options,
  stages: AUTO_STAGES.map(([id, label]) => ({ id, label, state: (id === 'montage' && !options.montage) || (id === 'guide' && !options.guide) || (options.hybrid ? (options.cameraFace ? ['broll-plan', 'broll-images'] : ['clean', 'review', 'broll-plan', 'broll-images']).includes(id) : id.startsWith('hybrid')) || (id.startsWith('cutaway') && (options.hybrid || !options.cutaways)) || (!options.broll && id.startsWith('broll')) || (!options.captions && id === 'captions') || (!options.review && id === 'review') || (id === 'package' && options.thumbnail === false && options.postCaption === false) ? 'skipped' : 'pending' })),
});

/** Steps a finished, failed or stopped reel can go back to ("Redo a step"). */
export const REDO_FROM: AutoStageId[] = ['transcribe', 'clean', 'review', 'montage', 'guide', 'hybrid-plan', 'hybrid-make', 'cutaway-plan', 'broll-plan', 'edit', 'cutaways', 'motion', 'package'];
/** Marks `from` and every later step to run again; earlier steps stay done. Returns false when the reel has no such step. */
export function resetStagesFrom(job: AutoJob, from: AutoStageId) {
  if (!REDO_FROM.includes(from) && !(from === 'compose' && job.options.miniature)) return false;
  const order = AUTO_STAGES.map(([id]) => id);
  const target = job.stages.find((s) => s.id === from);
  if (!target || (target.state === 'skipped' && from !== 'review')) return false;
  for (const item of job.stages) {
    if (order.indexOf(item.id) < order.indexOf(from)) continue;
    if (item.state === 'skipped' && !(item.id === 'review' && from === 'review')) continue;
    Object.assign(item, { state: 'pending', detail: undefined, seconds: undefined });
  }
  if (from === 'review') job.options.review = true;
  // A redo that makes the video again gives a new 1x reel: the old 1x files (speedBase) no longer match it, and the
  // reel's speed is applied again at the end of the run (job.speed is kept). Left in place, the redo stayed at 1x and a
  // later speed change sped up or went back to the old reel (ERPNext part 2, 2026-12-06). "Cover and caption" keeps it.
  if (from !== 'package') Object.assign(job, { speedBase: undefined, speeding: undefined });
  Object.assign(job, { state: 'running', error: undefined, finishedAt: undefined, stopRequested: undefined, review: undefined, queuePosition: undefined, resumed: false, startedAt: Date.now(), editFailed: undefined });
  return true;
}

/** "Redo scenes" (owner, 2026-12-04): run only these steps again (e.g. the cartoon clips and the final put-together); every other step stays done. */
export function resetStages(job: AutoJob, ids: AutoStageId[]) {
  const targets = job.stages.filter((s) => ids.includes(s.id) && s.state !== 'skipped');
  if (!targets.length) return false;
  for (const item of targets) Object.assign(item, { state: 'pending', detail: undefined, seconds: undefined });
  Object.assign(job, { state: 'running', error: undefined, finishedAt: undefined, stopRequested: undefined, review: undefined, queuePosition: undefined, resumed: false, startedAt: Date.now() });
  return true;
}

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const AUTO_EDIT_SCRIPT = path.join(repoRoot, 'server', 'auto_edit.py');
export const AUTO_COMPOSITE_SCRIPT = path.join(repoRoot, 'server', 'auto_composite.py');
export const CAPTIONS_ENTRY = path.join(repoRoot, 'remotion', 'captions', 'src', 'index.tsx');
export const CAPTIONS_PUBLIC = path.join(repoRoot, 'remotion', 'captions', 'public');
export const WHOOSH = path.join(repoRoot, 'assets', 'motion-sfx', 'Whoosh & Transitions', 'Simple Whoosh 1.wav');

/** Keep ranges (word ids) as inclusive word-index pairs for the edit script. */
export function keepIndexRanges(words: Word[], keepRanges: KeepRange[]) {
  const index = new Map(words.map((word, i) => [word.id, i]));
  return keepRanges.map((range) => [index.get(range.startWordId), index.get(range.endWordId)] as const)
    .filter((pair): pair is readonly [number, number] => pair[0] !== undefined && pair[1] !== undefined && pair[0] <= pair[1])
    .sort((a, b) => a[0] - b[0]).map(([a, b]) => [a, b]);
}

/** Her ask to follow / subscribe (Malayalam or English spelling). */
export const FOLLOW_ASK = /ഫോളോ|ഫോള്ളോ|സബ്സ്ക്രൈ|follow|subscribe/i;
const sentenceEnd = (text: string) => /[.?!।]["')\]]*$/.test(text.trim());

/**
 * The reel ends on her follow/subscribe line (where the caricature end screen plays): when she recorded it earlier in
 * the closing part (e.g. before the PDF ask), that sentence is moved to the end of the keep list (user, 2026-11-29).
 * `keep` is sorted inclusive word-index pairs; returns them in play order. A follow line in the first half stays put.
 * mode 'drop' (the clinic has a saved ending, brand-outro.ts): her closing follow line is cut out instead.
 */
export function followAskLast(words: Word[], keep: number[][], mode: 'last' | 'drop' = 'last') {
  const kept = keep.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, k) => a + k));
  if (kept.length < 4) return keep;
  // Sentences over the kept words (a sentence ends at a word with . ? !).
  const sentences: number[][] = []; let current: number[] = [];
  for (const i of kept) { current.push(i); if (sentenceEnd(words[i].text)) { sentences.push(current); current = []; } }
  if (current.length) sentences.push(current);
  let at = -1;
  for (let n = sentences.length - 1; n >= 0 && at < 0; n -= 1) if (sentences[n].some((i) => FOLLOW_ASK.test(words[i].text))) at = n;
  if (at < 0 || (mode === 'last' && at === sentences.length - 1)) return keep;
  const moved = new Set(sentences[at]);
  if (kept.indexOf(sentences[at][0]) < kept.length / 2) return keep;
  // 'drop': the clinic has a saved ending with her follow line (brand-outro.ts), so her own is left out.
  if (mode === 'drop' && sentences[at].length > 14) return keep; // a long sentence that only mentions "follow" stays
  // Split each kept range into its staying and moving parts; the cleaner's own cuts between ranges stay as they are.
  const pieces = (wanted: (i: number) => boolean) => keep.flatMap(([a, b]) => {
    const out: number[][] = [];
    for (let i = a; i <= b; i += 1) if (wanted(i)) { const last = out.at(-1); if (last && last[1] === i - 1) last[1] = i; else out.push([i, i]); }
    return out;
  });
  return mode === 'drop' ? pieces((i) => !moved.has(i)) : [...pieces((i) => !moved.has(i)), ...pieces((i) => moved.has(i))];
}

/** Where her closing follow/subscribe line starts on the edited reel (it is the last kept sentence), else undefined. */
export function closingFollowAsk(words: Word[], ranges: EditRange[]) {
  const kept = ranges.flatMap((range) => Array.from({ length: range.words[1] - range.words[0] + 1 }, (_, k) => range.words[0] + k));
  if (!kept.length) return undefined;
  let first = kept.length - 1;
  while (first > 0 && !sentenceEnd(words[kept[first - 1]].text)) first -= 1;
  const sentence = kept.slice(first);
  if (!sentence.some((i) => FOLLOW_ASK.test(words[i].text))) return undefined;
  return editedTime(words, ranges, sentence[0]);
}

export type EditRange = { words: [number, number]; start: number; end: number };
/** Where a source word lands on the edited timeline, or undefined when it was cut. */
export function editedTime(words: Word[], ranges: EditRange[], wordIndex: number) {
  let offset = 0;
  for (const range of ranges) {
    if (wordIndex >= range.words[0] && wordIndex <= range.words[1]) return offset + Math.max(0, words[wordIndex].start - range.start);
    offset += range.end - range.start;
  }
  return undefined;
}

/**
 * B-roll scenes are planned on the source timeline; place each one on the edited timeline, starting just before its
 * first kept word. Cutaways are short (1.8–2.6 s), never in the opening hook or the closing seconds, and at least
 * 1.5 s apart so the speaker stays on screen between them.
 */
export function placeBroll(words: Word[], ranges: EditRange[], scenes: Array<{ id: string; startWordId: string; endWordId?: string; sourceStart: number; sourceEnd: number; image?: string; video?: string; seconds?: number }>, duration: number) {
  const index = new Map(words.map((word, i) => [word.id, i]));
  const placed: Array<{ id: string; image: string; start: number; end: number; video?: string }> = [];
  let lastEnd = 1.5; // keep the first 1.5 s (the hook) on the speaker
  for (const scene of [...scenes].sort((a, b) => a.sourceStart - b.sourceStart)) {
    if (!scene.image) continue;
    const first = index.get(scene.startWordId);
    if (first === undefined) continue;
    let at: number | undefined;
    for (let i = first; i < words.length && words[i].start <= scene.sourceEnd; i += 1) { at = editedTime(words, ranges, i); if (at !== undefined) break; }
    if (at === undefined) continue;
    if (scene.video) { // her own video (server/own-videos.ts): on its words for as long as they last (up to the clip), may open the reel
      const lastWord = index.get(scene.endWordId ?? '') ?? first; let until: number | undefined;
      for (let i = lastWord; i >= first && until === undefined; i -= 1) { const t = editedTime(words, ranges, i); if (t !== undefined) until = t + Math.max(0.15, words[i].end - words[i].start); }
      const start = Math.max(placed.length ? lastEnd + 0.3 : 0, Math.round((at - 0.1) * 100) / 100);
      const end = Math.round(Math.min(start + (scene.seconds ?? 12), Math.max(start + 1.5, until ?? start + 3), duration - 1.5) * 100) / 100;
      if (end - start < 1.2) continue;
      placed.push({ id: scene.id, image: scene.image, video: scene.video, start, end }); lastEnd = end;
      continue;
    }
    const length = Math.min(2.6, Math.max(1.8, scene.sourceEnd - scene.sourceStart));
    const start = Math.max(lastEnd === 1.5 && !placed.length ? 1.5 : lastEnd + 1.5, Math.round((at - 0.2) * 100) / 100);
    const end = Math.round((start + length) * 100) / 100;
    if (end > duration - 1.5) break; // keep the closing call to action on the speaker
    placed.push({ id: scene.id, image: scene.image, start, end }); lastEnd = end;
  }
  return placed;
}

/**
 * Run a Python helper; it prints one JSON line at the end. Progress lines go to onLine.
 * The helpers (cut, compose, hybrid base) are FFmpeg-heavy: each waits for the whole computer (server/governor.ts).
 */
export function runPython(pythonBin: string, script: string, args: string[], onLine?: (line: string) => void, signal?: AbortSignal) {
  return cpuWork(path.basename(script), 'all', () => runPythonNow(pythonBin, script, args, onLine, signal), { signal });
}
function runPythonNow(pythonBin: string, script: string, args: string[], onLine?: (line: string) => void, signal?: AbortSignal) {
  return new Promise<any>((resolve, reject) => {
    const child = spawn(pythonBin, ['-I', script, ...args], { stdio: ['ignore', 'pipe', 'pipe'], signal });
    let out = ''; let err = '';
    child.stdout.on('data', (chunk) => { out += String(chunk); for (const line of String(chunk).split('\n')) if (line.trim()) onLine?.(line.trim()); });
    child.stderr.on('data', (chunk) => { err += String(chunk); });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) return reject(new Error(`${path.basename(script)} failed (${code}): ${err.slice(-800)}`));
      const last = out.trim().split('\n').reverse().find((line) => line.startsWith('{'));
      try { resolve(last ? JSON.parse(last) : {}); } catch { resolve({}); }
    });
  });
}

let captionBundle: Promise<string> | null = null;
/** Bundle the caption templates once per server start (bundling takes a few seconds; rendering reuses it). */
function captionServeUrl(workDir: string) {
  captionBundle ??= (async () => {
    const { bundle } = await import('@remotion/bundler');
    const outDir = path.join(os.tmpdir(), 'video-cleaner-caption-bundle');
    await fs.rm(outDir, { recursive: true, force: true });
    return bundle({
      entryPoint: CAPTIONS_ENTRY, publicDir: CAPTIONS_PUBLIC, outDir,
      webpackOverride: (config) => ({ ...config, resolve: { ...config.resolve, modules: [path.join(repoRoot, 'node_modules'), ...(config.resolve?.modules ?? [])] } }),
    });
  })().catch((error) => { captionBundle = null; throw error; });
  void workDir;
  return captionBundle;
}

/**
 * Render the Glass Card caption band (1080x300, transparent) for the whole edited video.
 * The card is still most of the time, so each distinct look is drawn once as a PNG (no video encode at all) and
 * outputPath gets an FFmpeg concat list that shows each image for as long as it holds. ~2-4x faster than VP9.
 */
export async function renderCaptionLayer(options: { look?: PackLook; phrases: CaptionPhrase[]; duration: number; outputPath: string; chromeBin?: string | null; workDir: string; onProgress?: (fraction: number) => void; signal?: AbortSignal }) {
  const serveUrl = await captionServeUrl(options.workDir);
  const { renderFrames, selectComposition, makeCancelSignal } = await import('@remotion/renderer');
  const fps = 30;
  const { times, runs } = captionStates(options.phrases, options.duration, fps);
  const inputProps = { phrases: options.phrases, size: 46, font: options.look?.font, keyColor: options.look?.highlight, frameTimes: times };
  const browserExecutable = options.chromeBin || null;
  const composition = await selectComposition({ serveUrl, id: 'GlassCardStates', inputProps, browserExecutable });
  const { cancelSignal, cancel } = makeCancelSignal();
  options.signal?.addEventListener('abort', cancel, { once: true });
  const framesDir = options.outputPath.replace(/\.txt$/, '') + '-frames';
  await fs.rm(framesDir, { recursive: true, force: true }); await fs.mkdir(framesDir, { recursive: true });
  await cpuWork('captions', 'all', (cores) => renderFrames({
    composition, serveUrl, inputProps, imageFormat: 'png', outputDir: framesDir, imageSequencePattern: 'state-[frame].[ext]',
    concurrency: cores, browserExecutable, cancelSignal, muted: true,
    onStart: () => undefined, onFrameUpdate: (done) => options.onProgress?.(done / times.length),
  }), { signal: options.signal, retryCrash: true });
  const files = (await fs.readdir(framesDir)).filter((name) => name.endsWith('.png')).sort();
  if (files.length !== times.length) throw new Error(`Caption render made ${files.length} of ${times.length} images`);
  // Concat list: each run of identical frames is one image with its duration; the last entry is repeated (FFmpeg rule).
  const lines = ['ffconcat version 1.0'];
  // "option framerate": each image is read on a 1/30 s clock. Without it FFmpeg uses 1/25 s, one-frame images get
  // duplicate timestamps and the overlays race (a blurred full-width band with no text at some cuts; 2026-12-02).
  for (const run of runs) lines.push(`file '${path.join(framesDir, files[run.state]).replace(/'/g, "'\\''")}'`, `option framerate ${fps}`, `duration ${(run.frames / fps).toFixed(6)}`);
  lines.push(`file '${path.join(framesDir, files[runs.at(-1)!.state]).replace(/'/g, "'\\''")}'`, `option framerate ${fps}`);
  await fs.writeFile(options.outputPath, lines.join('\n') + '\n');
  return options.outputPath;
}

/**
 * True when a caption list (captions-glass.txt) can be used as it is: it exists and the images it names are there.
 * A cleaned reel brought back from R2 has the list but not its images (rendered frames are not kept in R2), so its
 * captions are drawn again before the reel is put together (2026-12-23).
 */
export async function captionsReady(listFile: string) {
  const text = await fs.readFile(listFile, 'utf8').catch(() => null); if (text === null) return false;
  const first = text.match(/^file '((?:[^']|'\\'')*)'/m)?.[1]?.replace(/'\\''/g, "'");
  return !first || Boolean(await fs.stat(first).catch(() => null));
}

/**
 * The motion layer (brand graphics, punch boxes, comment sticker, split-screen frames, watermark) as a timed list of
 * full-frame transparent PNGs, drawn once per distinct look (see motionStates in reel-motion.ts). Returns null when
 * there is nothing to show. Split-screen pictures are shrunk to small JPEGs first: every frame render gets the props.
 */
export async function renderMotionLayer(options: { theme: BrandTheme; graphics: ReelGraphic[]; duration: number; outputPath: string; chromeBin?: string | null; workDir: string; ffmpegBin: string; onProgress?: (fraction: number) => void }) {
  if (!options.graphics.length) return null;
  const graphics = await Promise.all(options.graphics.map(async (graphic) => {
    if (graphic.kind !== 'split' || typeof graphic.pictureFile !== 'string') return graphic;
    const small = path.join(options.workDir, `split-${path.basename(graphic.pictureFile).replace(/\.[^.]+$/, '')}.jpg`);
    await new Promise<void>((resolve, reject) => {
      const child = spawn(options.ffmpegBin, ['-hide_banner', '-v', 'error', '-y', '-i', graphic.pictureFile as string, '-vf', 'scale=1080:-2', '-q:v', '4', '-frames:v', '1', small], { stdio: 'ignore' });
      child.on('error', reject); child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`Could not shrink ${graphic.pictureFile}`))));
    });
    const { pictureFile: _file, ...rest } = graphic;
    return { ...rest, picture: `data:image/jpeg;base64,${(await fs.readFile(small)).toString('base64')}` };
  }));
  const serveUrl = await captionServeUrl(options.workDir);
  const { renderFrames, selectComposition } = await import('@remotion/renderer');
  const fps = 30;
  const { times, runs } = motionStates(options.graphics, options.duration, fps);
  const inputProps = { graphics, frameTimes: times, theme: options.theme };
  const browserExecutable = options.chromeBin || null;
  const composition = await selectComposition({ serveUrl, id: 'ReelGraphicsStates', inputProps, browserExecutable });
  const framesDir = options.outputPath.replace(/\.txt$/, '') + '-frames';
  await fs.rm(framesDir, { recursive: true, force: true }); await fs.mkdir(framesDir, { recursive: true });
  await cpuWork('motion layer', 'all', (cores) => renderFrames({
    composition, serveUrl, inputProps, imageFormat: 'png', outputDir: framesDir, imageSequencePattern: 'state-[frame].[ext]',
    concurrency: cores, browserExecutable, muted: true,
    onStart: () => undefined, onFrameUpdate: (done) => options.onProgress?.(done / times.length),
  }), { retryCrash: true });
  const files = (await fs.readdir(framesDir)).filter((name) => name.endsWith('.png')).sort();
  if (files.length !== times.length) throw new Error(`Motion layer render made ${files.length} of ${times.length} images`);
  const lines = ['ffconcat version 1.0'];
  // "option framerate": each image is read on a 1/30 s clock. Without it FFmpeg uses 1/25 s, one-frame images get
  // duplicate timestamps and the overlays race (a blurred full-width band with no text at some cuts; 2026-12-02).
  for (const run of runs) lines.push(`file '${path.join(framesDir, files[run.state]).replace(/'/g, "'\\''")}'`, `option framerate ${fps}`, `duration ${(run.frames / fps).toFixed(6)}`);
  lines.push(`file '${path.join(framesDir, files[runs.at(-1)!.state]).replace(/'/g, "'\\''")}'`, `option framerate ${fps}`);
  await fs.writeFile(options.outputPath, lines.join('\n') + '\n');
  return options.outputPath;
}

/** Which PDF pages the reel shows: the cover and then the first main pages (the steps, the prompt...; "continued"
 *  pages and the page right after the cover are skipped when there are enough others), up to 6, plus one page not
 *  shown as the blurred "+N more pages" teaser. */
export function carouselPages(pageCount: number, continued: number[] = []) {
  const all = [...Array(pageCount).keys()].map((i) => i + 1); const k = Math.min(6, pageCount);
  let pool = all.filter((n) => !continued.includes(n)); if (pool.length < k) pool = all;
  if (pool.length > k) pool = [pool[0], ...pool.slice(2)];
  const shown = pool.slice(0, k);
  const teaser = pageCount > shown.length ? all.find((n) => !shown.includes(n) && n > shown[shown.length - 1]) ?? all.find((n) => !shown.includes(n)) ?? null : null;
  return { shown, teaser };
}

// One render per clip at a time: the early render (right after the PDF is made) and compose share it.
const pdfScrollRuns = new Map<string, Promise<string | null>>();
export function renderPdfScroll(options: { freebie: Freebie; theme: BrandTheme; chromeBin?: string | null; workDir: string; seconds?: number }) {
  const key = `${options.freebie.file}|${options.freebie.keyword}|${options.seconds ?? 10}`;
  let run = pdfScrollRuns.get(key);
  if (!run) { run = renderPdfScrollNow(options).finally(() => pdfScrollRuns.delete(key)); pdfScrollRuns.set(key, run); }
  return run;
}
async function renderPdfScrollNow(options: { freebie: Freebie; theme: BrandTheme; chromeBin?: string | null; workDir: string; seconds?: number }) {
  const { freebie } = options; const seconds = options.seconds ?? 10;
  const output = path.join(path.dirname(freebie.file), `${freebie.keyword}-carousel.mp4`); // (v2 look: big swiped pages)
  const [pdf, made] = await Promise.all([fs.stat(freebie.file), fs.stat(output).catch(() => null)]);
  if (made && made.mtimeMs >= pdf.mtimeMs && made.size > 0) return output;
  const tool = (bin: string, args: string[]) => new Promise<string>((resolve, reject) => {
    const child = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] }); let out = '';
    child.stdout.on('data', (chunk) => { out += String(chunk); }); child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(`${bin} failed (${code})`))));
  });
  const info = await tool('pdfinfo', [freebie.file]).catch(() => '');
  const pageCount = Number(/Pages:\s+(\d+)/.exec(info)?.[1] ?? 0);
  if (!pageCount) return null;
  const size = /Page size:\s+([\d.]+) x ([\d.]+)/.exec(info); const aspect = size ? Number(size[1]) / Number(size[2]) : 0.707;
  const texts = await Promise.all([...Array(Math.min(pageCount, 40)).keys()].map((i) => tool('pdftotext', ['-f', String(i + 1), '-l', String(i + 1), freebie.file, '-']).catch(() => '')));
  const { shown, teaser } = carouselPages(pageCount, texts.flatMap((text, i) => (/CONTINUED/.test(text) ? [i + 1] : [])));
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'vc-pdf-'));
  try {
    const numbers = [...shown, ...(teaser ? [teaser] : [])];
    const pages = [];
    for (const [i, n] of numbers.entries()) {
      const base = path.join(tmp, `p${i}`);
      await tool('pdftoppm', ['-jpeg', '-jpegopt', 'quality=88', '-scale-to-x', '1000', '-scale-to-y', '-1', '-f', String(n), '-l', String(n), '-singlefile', freebie.file, base]);
      pages.push(`data:image/jpeg;base64,${(await fs.readFile(`${base}.jpg`)).toString('base64')}`);
    }
    const serveUrl = await captionServeUrl(options.workDir);
    const { renderMedia, selectComposition } = await import('@remotion/renderer');
    const { avatar: _avatar, ...theme } = options.theme;
    const inputProps = { pages, title: freebie.title, keyword: freebie.keyword, fileName: path.basename(freebie.file), pageCount, theme, duration: seconds, aspect, pageNumbers: shown, teaser: Boolean(teaser) };
    const browserExecutable = options.chromeBin || null;
    const composition = await selectComposition({ serveUrl, id: 'PdfScroll', inputProps, browserExecutable });
    const partial = path.join(tmp, 'scroll.mp4');
    await cpuWork('PDF scroll', 'all', (cores) => renderMedia({ composition, serveUrl, codec: 'h264', crf: 18, outputLocation: partial, inputProps, browserExecutable, muted: true, concurrency: cores }), { retryCrash: true });
    await fs.copyFile(partial, output);
    return output;
  } finally { await fs.rm(tmp, { recursive: true, force: true }); }
}

/** Bundle the caption templates in the background at startup, so the first cover edit does not wait for it. */
export function warmCaptionRenderer(workDir: string) { void captionServeUrl(workDir).catch(() => undefined); }

// One Chrome kept open for cover renders (opening a new one costs a second or two per save); closed after a quiet spell.
let stillBrowser: Promise<any> | null = null; let stillBrowserTimer: NodeJS.Timeout | undefined;
/** Forget the shared browser (after a failed or stuck cover), so the next cover opens a fresh one. */
function dropCoverBrowser() { const open = stillBrowser; stillBrowser = null; void open?.then((b) => b.close({ silent: true })).catch(() => undefined); }
function withTimeout<T>(work: Promise<T>, ms: number, message: string) {
  let timer: NodeJS.Timeout | undefined;
  return Promise.race([work, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); })]).finally(() => clearTimeout(timer));
}
async function coverBrowser(chromeBin: string | null) {
  const { openBrowser } = await import('@remotion/renderer');
  stillBrowser ??= openBrowser('chrome', { browserExecutable: chromeBin }).catch((error) => { stillBrowser = null; throw error; });
  clearTimeout(stillBrowserTimer);
  stillBrowserTimer = setTimeout(() => { const open = stillBrowser; stillBrowser = null; void open?.then((b) => b.close({ silent: true })).catch(() => undefined); }, 5 * 60_000);
  stillBrowserTimer.unref();
  return stillBrowser;
}

/**
 * A small copy of the finished reel for watching on the phone (720p, ~2 Mbps, starts playing at once).
 * The full-quality file is still what "Save video" downloads.
 */
export function makePreviewVideo(ffmpegBin: string, input: string, output: string, signal?: AbortSignal) {
  return cpuWork('phone preview', 2, (cores) => new Promise<string>((resolve, reject) => {
    const args = ['-hide_banner', '-v', 'error', '-y', '-i', input, '-vf', "scale='if(gt(iw,ih),1280,720)':-2", '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '27',
      '-maxrate', '2500k', '-bufsize', '5000k', '-pix_fmt', 'yuv420p', '-threads', String(cores), '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', output];
    const child = spawn(ffmpegBin, args, { stdio: ['ignore', 'ignore', 'pipe'], signal });
    let err = ''; child.stderr.on('data', (chunk) => { err += String(chunk); });
    child.on('error', reject);
    child.on('close', (code) => code === 0 ? resolve(output) : reject(new Error(`Preview encode failed (${code}): ${err.slice(-300)}`)));
  }), { signal });
}

/** Render the reel cover (1080x1920 JPEG) from a frame of the speaker and the headline text. */
export async function renderThumbnail(options: { look?: PackLook; framePath: string; faceX?: number; lines: string[]; label: string; badges: ThumbnailBadge[]; outputPath: string; chromeBin?: string | null; workDir: string }) {
  const serveUrl = await captionServeUrl(options.workDir);
  const { renderStill, selectComposition } = await import('@remotion/renderer');
  const image = `data:image/jpeg;base64,${(await fs.readFile(options.framePath)).toString('base64')}`;
  const inputProps = { image, lines: options.lines, label: options.label, badges: options.badges.slice(0, 2), faceX: options.faceX ?? 0.5, font: options.look?.font, accent: options.look?.accent, onAccent: options.look?.onAccent, highlight: options.look?.coverHighlight };
  const browserExecutable = options.chromeBin || null;
  await fs.mkdir(path.dirname(options.outputPath), { recursive: true });
  // The shared browser is taken only once this cover has its CPU turn: taken before, a long render ahead in the line
  // (a stick reel, 11 min) outlived its 5-minute idle close and the cover waited on a closed browser forever (2026-12-12).
  await cpuWork('cover picture', 1, () => withTimeout((async () => {
    const puppeteerInstance = await coverBrowser(browserExecutable).catch(() => undefined);
    const composition = await selectComposition({ serveUrl, id: 'Thumbnail', inputProps, browserExecutable, puppeteerInstance });
    await renderStill({ composition, serveUrl, inputProps, output: options.outputPath, imageFormat: 'jpeg', jpegQuality: 92, browserExecutable, overwrite: true, puppeteerInstance });
  })(), 3 * 60_000, 'The cover picture took over 3 minutes').catch((error) => { dropCoverBrowser(); throw error; }));
  return options.outputPath;
}
