import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * AI Talking-Head generator powered by Modal InfiniteTalk (narrator/infinitetalk_modal.py).
 * Generates a lip-synced talking-head MP4 from a portrait image in ~/.video-cleaner/looks/
 * and an audio clip (uploaded audio or Stick Studio Gemini TTS narration). The resulting MP4
 * is registered as a normal video-cleaner project so it flows straight into the Auto Reel
 * pipeline (audio cleaning, B-roll, motion graphics, music bed, SFX library, captions, cover).
 */

export const DEFAULT_TALKING_HEAD_PROMPT =
  'A confident, calm Malayali tech founder and AI engineer in his early thirties speaking naturally directly to the camera in a modern dark-slate Kerala studio, subtle natural head movement, sharp focus, realistic lighting.';

const IMAGE_EXT = /\.(png|jpe?g|webp)$/i;

export const looksDir = () =>
  process.env.VIDEO_CLEANER_LOOKS_DIR || path.join(os.homedir(), '.video-cleaner', 'looks');

export type TalkingHeadLook = { name: string; filePath: string };

export async function listTalkingHeadLooks(): Promise<TalkingHeadLook[]> {
  const dir = looksDir();
  const entries = await fs.readdir(dir).catch(() => [] as string[]);
  return entries
    .filter((name) => IMAGE_EXT.test(name))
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
  modalBin?: string;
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

  const modalBin = options.modalBin || process.env.MODAL_BIN || 'modal';
  const prompt = options.prompt?.trim() || DEFAULT_TALKING_HEAD_PROMPT;
  const rawScale = Number(options.audioScale);
  const audioScale = Number.isFinite(rawScale) ? Math.min(1.5, Math.max(0.3, rawScale)) : 0.8;

  const args = [
    'run',
    'infinitetalk_modal.py::batch',
    '--image', options.lookPath,
    '--audio-dir', audioDir,
    '--out-dir', outDir,
    '--workflow', 'workflow_api.json',
    '--prompt', prompt,
    '--audio-scale', String(audioScale),
  ];

  try {
    await new Promise<void>((resolve, reject) => {
      const child = spawn(modalBin, args, {
        cwd: narratorDir,
        shell: false,
        windowsHide: true,
        env: process.env,
      });
      let stderr = '';
      let stdout = '';
      const onAbort = () => {
        child.kill('SIGTERM');
        reject(new Error('Stopped.'));
      };
      if (options.signal) {
        if (options.signal.aborted) return onAbort();
        options.signal.addEventListener('abort', onAbort, { once: true });
      }
      const emitLines = (chunk: Buffer, isErr: boolean) => {
        const text = chunk.toString();
        if (isErr) stderr += text; else stdout += text;
        for (const line of text.split(/\r?\n/)) {
          if (line.trim()) options.onLine?.(line.trim());
        }
      };
      child.stdout.on('data', (chunk) => emitLines(chunk, false));
      child.stderr.on('data', (chunk) => emitLines(chunk, true));
      child.on('error', (error) => {
        options.signal?.removeEventListener('abort', onAbort);
        reject(new Error(`Failed to launch ${modalBin}: ${error.message}`));
      });
      child.on('close', (code) => {
        options.signal?.removeEventListener('abort', onAbort);
        if (code === 0) resolve();
        else reject(new Error(`Modal InfiniteTalk failed (exit ${code}): ${(stderr || stdout).slice(-800)}`));
      });
    });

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
