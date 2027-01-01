import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cpuWork } from './governor.js';
import { modalPool } from './modal-accounts.js';

/** Face clips of one reel start this far apart. */
export const CLIP_STAGGER_MS = 5_000;

/**
 * AI Talking-Head generator powered by Modal InfiniteTalk (narrator/infinitetalk_modal.py).
 * Generates a lip-synced talking-head MP4 from a portrait image in ~/.video-cleaner/looks/
 * and an audio clip (uploaded audio or Stick Studio Gemini TTS narration). The resulting MP4
 * is registered as a normal video-cleaner project so it flows straight into the Auto Reel
 * pipeline (audio cleaning, B-roll, motion graphics, music bed, SFX library, captions, cover).
 */

// A plain caption, not a list of expressions (owner, 2026-12-11, setting B): asking for smiles, expressive eyebrows and
// nods made the face over-act, and InfiniteTalk smiles too much already (InfiniteTalk #107). Its authors use captions
// like "the man is talking".
export const DEFAULT_TALKING_HEAD_PROMPT =
  'A young Indian man with black rectangular glasses, a short beard and a black t-shirt is talking to the camera in a dark studio with warm amber lights.';

const IMAGE_EXT = /\.(png|jpe?g|webp)$/i;

export const looksDir = () =>
  process.env.VIDEO_CLEANER_LOOKS_DIR || path.join(os.homedir(), '.video-cleaner', 'looks');

export type TalkingHeadLook = { name: string; filePath: string };

export async function listTalkingHeadLooks(): Promise<TalkingHeadLook[]> {
  const dir = looksDir();
  const entries = await fs.readdir(dir).catch(() => [] as string[]);
  return entries
    .filter((name) => IMAGE_EXT.test(name) && !name.includes('.mood-')) // a look's expression set is not a look of its own
    .sort()
    .map((name) => ({ name, filePath: path.join(dir, name) }));
}

export async function resolveTalkingHeadLook(name: string): Promise<string> {
  const clean = path.basename(String(name ?? '').trim());
  if (!clean || !IMAGE_EXT.test(clean)) {
    throw new Error('Choose a valid portrait image (PNG, JPG, or WEBP) from ~/.video-cleaner/looks/.');
  }
  const full = path.join(looksDir(), clean);
  const stat = await fs.stat(full).catch(() => null);
  if (!stat?.isFile()) {
    throw new Error(`Talking-head look "${clean}" was not found in ${looksDir()}.`);
  }
  return full;
}

export async function generateTalkingHead(options: {
  lookPath: string;
  audioPath: string;
  outPath: string;
  prompt?: string;
  audioScale?: number;
  /** An AI twin of a creator (owner, 2026-12-01): lively face, no "calm" limits. */
  natural?: boolean;
  /** Render size (default 480x832, the Wan 480p model's size); both multiples of 16. */
  width?: number;
  height?: number;
  modalBin?: string;
  /** The Modal account to render on (its token pair); default: this server's own login. */
  modalEnv?: NodeJS.ProcessEnv;
  /** The run's Modal app id (ap-…) as soon as Modal prints it: its cost on Modal's bill is looked up by it. */
  onApp?: (appId: string, billedById?: boolean) => void;
  signal?: AbortSignal;
  onLine?: (line: string) => void;
}): Promise<{ outPath: string }> {
  const narratorDir = path.resolve('narrator');
  const scriptPath = path.join(narratorDir, 'infinitetalk_modal.py');
  const workflowPath = path.join(narratorDir, 'workflow_api.json');
  await fs.access(scriptPath).catch(() => {
    throw new Error('narrator/infinitetalk_modal.py is missing.');
  });
  await fs.access(workflowPath).catch(() => {
    throw new Error('narrator/workflow_api.json is missing.');
  });

  const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'vc-talking-head-'));
  const audioDir = path.join(tmpRoot, 'audio');
  const outDir = path.join(tmpRoot, 'out');
  await fs.mkdir(audioDir, { recursive: true });
  await fs.mkdir(outDir, { recursive: true });

  const ext = path.extname(options.audioPath).toLowerCase() || '.wav';
  const stagedAudio = path.join(audioDir, `01_narration${ext}`);
  await fs.copyFile(options.audioPath, stagedAudio);

  const modalBin = options.modalBin || await findModalBin();
  const prompt = options.prompt?.trim() || DEFAULT_TALKING_HEAD_PROMPT;
  const rawScale = Number(options.audioScale);
  const audioScale = Number.isFinite(rawScale) ? Math.min(1.5, Math.max(0.3, rawScale)) : 0.8; // owner's approved 0.8

  const args = [
    'run',
    'infinitetalk_modal.py::batch',
    '--image', options.lookPath,
    '--audio-dir', audioDir,
    '--out-dir', outDir,
    '--workflow', 'workflow_api.json',
    '--prompt', prompt,
    '--audio-scale', String(audioScale),
    ...(options.natural === false ? ['--no-natural'] : ['--natural']), // owner's approved setting A by default
    ...(options.width && options.height ? ['--width', String(options.width), '--height', String(options.height)] : []),
  ];

  try {
    // The deployed app first (owner, 2026-12-14): `modal run` makes a new Modal app per clip, and 3 at once hit Modal's
    // "App create rate limit". `modal run` stays the backup (not deployed yet, deploy failed, or MODAL_DEPLOYED=0).
    let done = false;
    const env = options.modalEnv ?? process.env;
    if (process.env.MODAL_DEPLOYED !== '0' && await ensureDeployed(modalBin, narratorDir, env, options.onLine)) {
      const python = await modalPython(modalBin);
      const callArgs = ['infinitetalk_call.py', '--image', options.lookPath, '--audio', stagedAudio, '--out', path.join(outDir, '01_narration.mp4'),
        '--workflow', 'workflow_api.json', '--prompt', prompt, '--audio-scale', String(audioScale), options.natural === false ? '--no-natural' : '--natural',
        ...(options.width && options.height ? ['--width', String(options.width), '--height', String(options.height)] : [])];
      try {
        await runModalProcess(python, callArgs, narratorDir, env, options, (line) => { const call = line.match(/^call (fc-[A-Za-z0-9]+)/); if (call) options.onApp?.(call[1], false); });
        done = true;
      } catch (error) {
        if (!(error instanceof Error && /NOT_DEPLOYED/.test(error.message))) throw error;
        await forgetDeployed(env); options.onLine?.('the face renderer is not deployed on this account: using modal run');
      }
    }
    if (!done) await runModalProcess(modalBin, args, narratorDir, env, options, (line) => { const app = line.match(/\b(ap-[A-Za-z0-9]{10,})\b/); if (app) options.onApp?.(app[1]); });

    const outputs = (await fs.readdir(outDir)).filter((name) => name.toLowerCase().endsWith('.mp4')).sort();
    if (!outputs.length) {
      throw new Error('Modal InfiniteTalk finished without producing an MP4 file.');
    }
    const produced = path.join(outDir, outputs[0]);
    const stat = await fs.stat(produced);
    if (stat.size < 20_000) {
      throw new Error('Modal InfiniteTalk produced an empty or corrupted MP4 file.');
    }
    await fs.mkdir(path.dirname(options.outPath), { recursive: true });
    await fs.copyFile(produced, options.outPath);
    return { outPath: options.outPath };
  } finally {
    await fs.rm(tmpRoot, { recursive: true, force: true }).catch(() => undefined);
  }
}

/** Runs the modal CLI or the deployed-app caller, streaming its lines; "Stopped." when the reel is stopped. */
function runModalProcess(bin: string, args: string[], cwd: string, env: NodeJS.ProcessEnv,
  options: { signal?: AbortSignal; onLine?: (line: string) => void }, onEachLine: (line: string) => void) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(bin, args, { cwd, shell: false, windowsHide: true, env });
    let stderr = ''; let stdout = '';
    const onAbort = () => { child.kill('SIGTERM'); reject(new Error('Stopped.')); };
    if (options.signal) {
      if (options.signal.aborted) return onAbort();
      options.signal.addEventListener('abort', onAbort, { once: true });
    }
    const emitLines = (chunk: Buffer, isErr: boolean) => {
      const text = chunk.toString();
      if (isErr) stderr += text; else stdout += text;
      for (const line of text.split(/\r?\n/)) { if (line.trim()) { onEachLine(line.trim()); options.onLine?.(line.trim()); } }
    };
    child.stdout.on('data', (chunk) => emitLines(chunk, false));
    child.stderr.on('data', (chunk) => emitLines(chunk, true));
    child.on('error', (error) => {
      options.signal?.removeEventListener('abort', onAbort);
      reject(new Error((error as NodeJS.ErrnoException).code === 'ENOENT'
        ? 'Modal is not installed on this computer, so the AI face cannot be made. Install it and log in once: python3 -m venv ~/.local/modal-venv && ~/.local/modal-venv/bin/pip install modal && ln -s ~/.local/modal-venv/bin/modal ~/.local/bin/modal && modal token new'
        : `Failed to launch ${bin}: ${error.message}`));
    });
    child.on('close', (code) => {
      options.signal?.removeEventListener('abort', onAbort);
      if (code === 0) resolve();
      else if (code === 3 && /NOT_DEPLOYED/.test(stderr)) reject(new Error(`NOT_DEPLOYED ${stderr.slice(-300)}`));
      else reject(new Error(`Modal InfiniteTalk failed (exit ${code}): ${(stderr || stdout).slice(-800)}`));
    });
  });
}

/** The modal virtualenv's python (next to the modal CLI), which runs infinitetalk_call.py. */
async function modalPython(modalBin: string) {
  const real = await fs.realpath(modalBin).catch(() => modalBin);
  const python = path.join(path.dirname(real), 'python');
  return await fs.access(python).then(() => python, () => 'python3');
}

// ---- Deployed face renderer (owner, 2026-12-14). Each Modal account gets `modal deploy infinitetalk_modal.py::app`
// once, and again whenever that file changes; ~/.video-cleaner/modal-deployed.json remembers which version each
// account has (by a hash of its token id, never the token).
const deployedFile = () => process.env.MODAL_DEPLOYED_FILE || path.join(os.homedir(), '.video-cleaner', 'modal-deployed.json');
const accountKey = (env: NodeJS.ProcessEnv) => createHash('sha256').update(env.MODAL_TOKEN_ID || 'server-login').digest('hex').slice(0, 16);
const readDeployed = () => fs.readFile(deployedFile(), 'utf8').then((text) => JSON.parse(text) as Record<string, { hash: string; at: string }>, () => ({} as Record<string, { hash: string; at: string }>));
const deploying = new Map<string, Promise<boolean>>();
async function forgetDeployed(env: NodeJS.ProcessEnv) {
  const state = await readDeployed(); delete state[accountKey(env)];
  await fs.writeFile(deployedFile(), JSON.stringify(state, null, 1)).catch(() => undefined);
}
/** True once this account runs the current renderer as a deployed app; false (use `modal run`) if it cannot be deployed. */
export async function ensureDeployed(modalBin: string, narratorDir: string, env: NodeJS.ProcessEnv, onLine?: (line: string) => void): Promise<boolean> {
  const key = accountKey(env);
  const hash = createHash('sha256').update(await fs.readFile(path.join(narratorDir, 'infinitetalk_modal.py'))).digest('hex').slice(0, 16);
  if ((await readDeployed())[key]?.hash === hash) return true;
  const running = deploying.get(key); if (running) return running;
  const work = (async () => {
    onLine?.('deploying the face renderer to this Modal account (once)…');
    try {
      await runModalProcess(modalBin, ['deploy', 'infinitetalk_modal.py::app'], narratorDir, env, {}, () => undefined);
      const state = await readDeployed(); state[key] = { hash, at: new Date().toISOString() };
      await fs.mkdir(path.dirname(deployedFile()), { recursive: true }); await fs.writeFile(deployedFile(), JSON.stringify(state, null, 1));
      console.error('[talking head] face renderer deployed to a Modal account');
      return true;
    } catch (error) {
      console.error('[talking head] deploy failed, using modal run:', error instanceof Error ? error.message.slice(-300) : error);
      return false;
    }
  })();
  deploying.set(key, work);
  try { return await work; } finally { deploying.delete(key); }
}

/** The modal CLI: MODAL_BIN, else on PATH, else the story-reels virtualenv (the app service has no modal on PATH). */
export async function findModalBin() {
  if (process.env.MODAL_BIN) return process.env.MODAL_BIN;
  for (const candidate of [path.join(os.homedir(), '.local', 'bin', 'modal'), path.join(os.homedir(), '.local', 'modal-venv', 'bin', 'modal'), path.join(os.homedir(), 'story-reels', '.venv', 'bin', 'modal')]) {
    if (await fs.access(candidate).then(() => true, () => false)) return candidate;
  }
  return 'modal';
}


/**
 * Several short talking-head moments at once: one Modal run per clip, all in parallel (the owner asked for parallel
 * renders, 2026-12-01). Each slice is cut from the narration so the lips match the final reel. Failed clips are left
 * out (the caller shows something else there).
 */
/**
 * The motion prompt for a portrait: <look>.prompt.txt next to it (e.g. Jithu's, owner 2026-12-04), else the owner's own
 * creator prompt.
 */
export async function lookPrompt(lookPath: string) {
  const text = await fs.readFile(lookPath.replace(/\.(png|jpe?g|webp)$/i, '.prompt.txt'), 'utf8').catch(() => '');
  return text.trim() || DEFAULT_TALKING_HEAD_PROMPT;
}

/**
 * How a portrait's face is rendered: <look>.motion.json next to it, e.g. {"audioScale": 0.6, "width": 720, "height": 1280}
 * (owner, 2026-12-09, Pooja: 0.6 calms her head and keeps the lips; 720p is far less waxy than 480p stretched to 1080p,
 * at about twice the GPU time). audioScale is how strongly the voice drives the face; calm adds the no-head-bobbing
 * negatives and lower audio guidance (tested: weaker lips, hardly calmer); width/height must be multiples of 16; grain
 * (0 to 20) adds fine moving film grain so the face reads like phone footage (the base step already sharpens every face).
 * No file: the lively creator setting at 480x832, no grain.
 */
export async function lookMotion(lookPath: string): Promise<{ natural: boolean; audioScale?: number; width?: number; height?: number; grain?: number }> {
  const raw = await fs.readFile(lookPath.replace(/\.(png|jpe?g|webp)$/i, '.motion.json'), 'utf8').catch(() => '');
  let parsed: { calm?: unknown; audioScale?: unknown; width?: unknown; height?: unknown; grain?: unknown } = {};
  try { parsed = raw.trim() ? JSON.parse(raw) as typeof parsed : {}; } catch { console.error(`[talking head] ignoring a broken ${path.basename(lookPath)} motion file`); }
  const scale = Number(parsed.audioScale);
  const side = (value: unknown) => { const n = Number(value); return Number.isInteger(n) && n >= 256 && n <= 1920 && n % 16 === 0 ? n : undefined; };
  const width = side(parsed.width); const height = side(parsed.height);
  const grain = Number(parsed.grain);
  return { natural: parsed.calm !== true, audioScale: Number.isFinite(scale) && scale > 0 ? scale : undefined, ...(width && height ? { width, height } : {}),
    ...(Number.isFinite(grain) && grain > 0 ? { grain: Math.min(20, grain) } : {}) };
}

/** Fine moving film grain on a face clip, in place (the clip keeps its sound). */
async function addGrain(ffmpegBin: string, file: string, strength: number) {
  const temp = file.replace(/\.mp4$/, '.grain.mp4');
  // Every face slice comes back from Modal at about the same time: one core each, in the shared queue (server/governor.ts).
  await cpuWork('face grain', 1, (cores) => new Promise<void>((resolve, reject) => {
    const child = spawn(ffmpegBin, ['-hide_banner', '-v', 'error', '-y', '-i', file, '-vf', `noise=alls=${strength}:allf=t,format=yuv420p`, '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-threads', String(cores), '-c:a', 'copy', temp]);
    child.on('error', reject); child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
  }));
  await fs.rename(temp, file);
}

/** InfiniteTalk always draws one 81-frame window (3.24 s at 25 fps); a longer audio starts a second one. */
export const FACE_WINDOW_SEC = 3.24;

/**
 * Where a face moment's audio window sits in the narration (owner, 2026-12-11, setting B). A short moment gets the real
 * speech around it, up to one full window, so the model never fills the rest with silence: faces drift in trailing
 * silence (InfiniteTalk #146), and the face is already mid-speech when the moment starts. pre is where the moment
 * starts inside the window. A moment longer than a window is used as it is.
 */
export function faceWindow(start: number, end: number, total: number) {
  const length = end - start;
  if (length >= FACE_WINDOW_SEC || !(total > 0)) return { start, end, pre: 0 };
  const spare = FACE_WINDOW_SEC - length;
  let from = Math.max(0, start - spare / 2);
  let to = from + FACE_WINDOW_SEC;
  if (to > total) { to = total; from = Math.max(0, to - FACE_WINDOW_SEC); }
  return { start: from, end: to, pre: start - from };
}

async function ffmpegRun(ffmpegBin: string, args: string[], what: string) {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(ffmpegBin, ['-hide_banner', '-v', 'error', '-y', ...args]);
    let err = ''; child.stderr.on('data', (chunk) => { err += chunk.toString(); });
    child.on('error', reject); child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg could not ${what}: ${err.slice(-300)}`))));
  });
}

/** The narration's length, read from a full decode, so it works for any input ffmpeg reads. */
async function narrationSeconds(ffmpegBin: string, narration: string) {
  return new Promise<number>((resolve) => {
    const child = spawn(ffmpegBin, ['-hide_banner', '-i', narration, '-map', '0:a:0', '-f', 'null', '-']);
    let err = ''; child.stderr.on('data', (chunk) => { err += chunk.toString(); });
    child.on('error', () => resolve(0));
    child.on('close', () => {
      const times = [...err.matchAll(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/g)].map((m) => Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]));
      resolve(times.length ? times[times.length - 1] : 0);
    });
  });
}

/** Cuts the face moment's audio window from the narration (16 kHz mono, as InfiniteTalk's wav2vec reads it). */
async function cutFaceWindow(ffmpegBin: string, narration: string, total: number, slice: { id: string; start: number; end: number }, audio: string) {
  const win = faceWindow(slice.start, slice.end, total);
  await ffmpegRun(ffmpegBin, ['-ss', win.start.toFixed(3), '-to', win.end.toFixed(3), '-i', narration, '-ac', '1', '-ar', '16000', audio], `cut ${slice.id}`);
  return win;
}

/** The face moment out of its window render, frame-exact (re-encoded), with its sound. */
async function cutFaceMoment(ffmpegBin: string, full: string, pre: number, length: number, outPath: string) {
  if (pre <= 0.001) { await fs.rename(full, outPath); return; }
  const temp = outPath.replace(/\.mp4$/, '.cut.mp4');
  await ffmpegRun(ffmpegBin, ['-i', full, '-ss', pre.toFixed(3), '-t', (length + 0.2).toFixed(3), '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', temp], 'cut the face moment');
  await fs.rename(temp, outPath);
}

/** Face sharpness (owner, 2026-12-11: a setting, 720p by default): the render size of every face moment. */
export type FaceSize = 480 | 720;
export const FACE_SIZES: Record<FaceSize, { width: number; height: number }> = { 480: { width: 480, height: 832 }, 720: { width: 720, height: 1280 } };

/** The expressions a face moment can have (the director picks one per line). */
export const FACE_MOODS = ['calm', 'smile', 'serious', 'concerned', 'excited'] as const;
export type FaceMood = typeof FACE_MOODS[number];

/**
 * The picture a face moment starts from (owner, 2026-12-11: "add more expressions as first pictures so the planner can
 * send those faces as per the emotion"). A look can have an expression set next to it, <look>.mood-<mood>.png (Pooja's
 * are frames of her own reels). When a look has one, every face moment uses the set (calm when the mood has no
 * picture), never the look itself: a set is one recording, so the clothes and room match from moment to moment.
 */
export async function moodLook(lookPath: string, mood?: string) {
  const base = lookPath.replace(/\.(png|jpe?g|webp)$/i, '');
  const exists = (file: string) => fs.stat(file).then((stat) => stat.isFile(), () => false);
  for (const name of [mood, 'calm']) {
    if (name && FACE_MOODS.includes(name as FaceMood) && await exists(`${base}.mood-${name}.png`)) return `${base}.mood-${name}.png`;
  }
  return lookPath;
}

export async function renderTalkingSlices(options: {
  ffmpegBin: string; lookPath: string; narration: string; outDir: string;
  slices: Array<{ id: string; start: number; end: number; mood?: string }>;
  prompt?: string; audioScale?: number; size?: FaceSize; signal?: AbortSignal; onLine?: (line: string) => void;
  /** Collects the finishing work on our own CPU (film grain), so the caller's next face need not wait for it. Left out: all is done on return. */
  finishing?: Promise<unknown>[];
}) {
  await fs.mkdir(options.outDir, { recursive: true });
  const prompt = options.prompt ?? await lookPrompt(options.lookPath);
  const motion = await lookMotion(options.lookPath);
  const size = options.size ? FACE_SIZES[options.size] : motion.width && motion.height ? { width: motion.width, height: motion.height } : undefined;
  const total = await narrationSeconds(options.ffmpegBin, options.narration);
  // One after another on one warm GPU (owner, 2026-12-15): in parallel each clip started its own Modal machine and
  // loaded the model again (about 7 GPU-minutes a clip, mostly start-up). Now the first clip starts the machine and the
  // rest reuse it (modal-accounts.ts WARM_MS). A reel's faces take a few minutes longer; the GPU bill is far smaller.
  const finishing: Promise<unknown>[] = options.finishing ?? [];
  const one = async (slice: (typeof options.slices)[number]) => {
    const outPath = path.join(options.outDir, `${slice.id}.mp4`);
    if (await fs.stat(outPath).then((stat) => stat.size > 20_000, () => false)) return { ...slice, file: outPath }; // made before a restart
    // The grain runs on our own CPU, next to the following clip: waiting for it here left the GPU idle until Modal shut it
    // down, 8 times in one batch (2027-01-01). The plain clip becomes the finished one only when its grain is done.
    const plain = path.join(options.outDir, `${slice.id}.plain.mp4`);
    const finish = () => { finishing.push(addGrain(options.ffmpegBin, plain, motion.grain!).catch((error) => console.error(`[talking head] ${slice.id} kept without grain:`, error instanceof Error ? error.message : error)).then(() => fs.rename(plain, outPath)).catch((error) => console.error(`[talking head] ${slice.id} not finished, it is made again:`, error instanceof Error ? error.message : error))); };
    if (motion.grain && await fs.stat(plain).then((stat) => stat.size > 20_000, () => false)) { finish(); return { ...slice, file: outPath }; } // the app restarted before its grain
    const audio = path.join(options.outDir, `${slice.id}.wav`);
    const win = await cutFaceWindow(options.ffmpegBin, options.narration, total, slice, audio);
    const full = path.join(options.outDir, `${slice.id}.window.mp4`);
    try {
      const picture = await moodLook(options.lookPath, slice.mood);
      // Spread over every Modal account; a clip that hits an account's limit moves to the next one (owner, 2026-12-11).
      await modalPool().run((account, seenApp) => generateTalkingHead({ lookPath: picture, audioPath: audio, outPath: full, prompt, audioScale: options.audioScale ?? motion.audioScale ?? 0.8, natural: motion.natural, ...size, signal: options.signal,
        modalEnv: account.env, onApp: seenApp, onLine: (line) => { if (/rendered|✗|Error/i.test(line)) options.onLine?.(`${slice.id}: ${line}`); } }), {
        meter: 'AI face', signal: options.signal, onStart: (account) => console.error(`[talking head] ${slice.id} on Modal account ${account.name}`),
        onWait: (account, ms) => options.onLine?.(`${slice.id}: Modal is busy on ${account.name}, trying again in ${Math.round(ms / 1000)} s`),
        onSwitch: (from, to) => options.onLine?.(`${slice.id}: ${from.name} hit a limit, moved to ${to.name}`),
      });
      await cutFaceMoment(options.ffmpegBin, full, win.pre, slice.end - slice.start, motion.grain ? plain : outPath);
      await fs.rm(full, { force: true });
      if (motion.grain) finish();
      return { ...slice, file: outPath };
    } catch (error) {
      options.onLine?.(`${slice.id} failed: ${error instanceof Error ? error.message.slice(0, 200) : String(error)}`);
      // Kept in the server log too: the step note is overwritten, and 4/4 faces failed silently (2026-12-07, no Modal on the hub).
      console.error(`[talking head] ${slice.id} failed:`, error instanceof Error ? error.message : error);
      return { ...slice, file: undefined as string | undefined };
    }
  };
  const results: Array<Awaited<ReturnType<typeof one>>> = [];
  for (const slice of options.slices) {
    if (options.signal?.aborted) { results.push({ ...slice, file: undefined }); continue; }
    results.push(await one(slice));
  }
  if (!options.finishing) await Promise.all(finishing);
  return results;
}

export type TalkingHeadJob = {
  id: string;
  state: 'running' | 'ready' | 'failed';
  stage: string;
  projectId?: string;
  error?: string;
  startedAt: number;
  abort?: AbortController;
};

export const talkingHeadJobs = new Map<string, TalkingHeadJob>();

export const newTalkingHeadJob = (): TalkingHeadJob => {
  for (const [id, job] of talkingHeadJobs) {
    if (Date.now() - job.startedAt > 6 * 3600_000) talkingHeadJobs.delete(id);
  }
  const job: TalkingHeadJob = {
    id: randomUUID(),
    state: 'running',
    stage: 'Starting Modal InfiniteTalk…',
    startedAt: Date.now(),
    abort: new AbortController(),
  };
  talkingHeadJobs.set(job.id, job);
  return job;
};
