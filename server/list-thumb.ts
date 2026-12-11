import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const exec = promisify(execFile);

/**
 * Small copies of reel covers for the phone's lists (redesign v2, 2026-12-11). A list tile is 38 px wide, but the
 * cover is 1080 px and ~280 KB, so a page of reels pulled megabytes through the tunnel. `?w=` asks for one of these
 * widths; the copy is made once per cover version (path + size + time) and kept in the temp folder.
 */
export const THUMB_WIDTHS = [120, 240, 360, 480] as const;
const IMAGE = /\.(jpe?g|png|webp)$/i;

/** The width to use for `?w=`, or 0 when the file is not a picture or no width was asked. */
export function thumbWidth(asked: unknown, file: string): number {
  const wanted = Number(asked);
  if (!wanted || !Number.isFinite(wanted) || !IMAGE.test(file)) return 0;
  return THUMB_WIDTHS.find((w) => w >= wanted) ?? THUMB_WIDTHS[THUMB_WIDTHS.length - 1];
}

export const thumbDir = () => path.join(os.tmpdir(), 'practireel-list-thumbs');
const making = new Map<string, Promise<string>>();

/** The small copy's path, made if needed. Falls back to the original when ffmpeg cannot make it. */
export async function listThumb(file: string, stat: { size: number; mtimeMs: number }, width: number, ffmpegBin = 'ffmpeg', dir = thumbDir()): Promise<string> {
  const key = createHash('sha1').update(`${file}|${stat.size}|${Math.round(stat.mtimeMs)}|${width}`).digest('hex');
  const out = path.join(dir, `${key}.jpg`);
  if (await fs.access(out).then(() => true, () => false)) return out;
  const running = making.get(out); if (running) return running;
  const job = (async () => {
    await fs.mkdir(dir, { recursive: true });
    const temp = `${out}.${process.pid}.${Date.now()}.tmp.jpg`;
    try {
      await exec(ffmpegBin || 'ffmpeg', ['-v', 'error', '-y', '-i', file, '-vf', `scale=${width}:-2:flags=lanczos`, '-frames:v', '1', '-q:v', '4', temp], { timeout: 20_000 });
      await fs.rename(temp, out);
      return out;
    } catch {
      await fs.rm(temp, { force: true }).catch(() => undefined);
      return file;
    }
  })();
  making.set(out, job);
  try { return await job; } finally { making.delete(out); }
}
