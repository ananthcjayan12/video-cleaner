/**
 * "Fix the ending" of a finished auto reel without rendering it again (user, 2026-11-29: her closing follow line was
 * cut before its last syllable; "just cut that portion and render that part only"). Only the end is redone:
 *
 * 1. voiceEndAt(): where her voice really stops after the reel's last word, measured in the recording (a short dip
 *    inside the last syllable is not the end; the same rule auto_edit.py's snap_end now uses for new reels).
 * 2. extendSpeakerVideo() / rebuildRawVoice(): the edited speaker video gets the missing frames (same encoder as its
 *    shots, joined without re-encoding) and the cut voice its missing part; the caller then cleans and masters it.
 * 3. patchReelEnd(): the finished reel is copied up to the last keyframe before the caricature and only the rest is
 *    encoded again (the caricature for the longer line, then the cover if the reel has one).
 * The caller (index.ts, POST /api/projects/:id/auto/fix-ending) then mixes music and effects again with the outro
 * window, so her closing line is louder and the music comes up under the caricature (reel-sound.ts).
 */
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const FPS = 30;
const frame = (t: number) => Math.round(t * FPS) / FPS;
const run = (bin: string, args: string[]) => exec(bin, args, { maxBuffer: 64 * 1024 * 1024 });

/**
 * The end of the voice after `fromIndex` in a 10 ms dB envelope: the first stretch of `quietRun` frames below `quiet`
 * (or the end of the search) plus 100 ms of natural decay. Returns a frame index.
 */
export function voiceEndIndex(db: number[], quiet: number, fromIndex: number, hiIndex: number, quietRun = 25) {
  let f = Math.max(0, fromIndex);
  while (f <= hiIndex) {
    if (db[f] >= quiet) { f += 1; continue; }
    let g = f; while (g <= hiIndex && db[g] < quiet && g - f < quietRun) g += 1;
    if (g - f >= quietRun || g > hiIndex) return Math.min(hiIndex, f + 10);
    f = g;
  }
  return hiIndex;
}

/** 10 ms RMS envelope (30 ms window) of a file's audio, in dB, and a quiet threshold just above the room noise. */
export async function audioEnvelope(ffmpegBin: string, file: string) {
  const { stdout } = await exec(ffmpegBin, ['-v', 'error', '-i', file, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], { encoding: 'buffer', maxBuffer: 512 * 1024 * 1024 });
  const samples = new Int16Array(stdout.buffer, stdout.byteOffset, Math.floor(stdout.byteLength / 2));
  const db: number[] = [];
  for (let i = 0; i + 480 <= samples.length; i += 160) {
    let sum = 0; for (let k = i; k < i + 480; k += 1) sum += samples[k] * samples[k];
    db.push(20 * Math.log10((Math.sqrt(sum / 480) || 1) / 32768));
  }
  // The room's real noise floor (5th percentile) + 8 dB. Not auto_edit.py's 10th percentile + 10: a short clip that is
  // nearly all talk puts that above a soft last syllable (IMG_9591: -33 dB threshold, "ണേ" at -35, room at -46).
  const floor = [...db].sort((a, b) => a - b)[Math.floor(db.length / 20)] ?? -90;
  return { db, quiet: floor + 8 };
}

type Clip = { path: string; start: number; end: number; audio?: string; color?: string };

/** Where her voice stops after the word ending at `wordEnd` (reel timeline), no later than `limit` or the clip end. */
export async function voiceEndAt(ffmpegBin: string, clip: Clip, wordEnd: number, limit: number) {
  const { db, quiet } = await audioEnvelope(ffmpegBin, clip.audio || clip.path);
  const local = (t: number) => Math.round((t - clip.start) * 100);
  const hi = Math.min(db.length - 1, local(Math.min(limit, clip.end - 0.02)));
  return frame(clip.start + voiceEndIndex(db, quiet, local(wordEnd - 0.15), hi) / 100);
}

/** True when the file's video was made by x264 (else the hardware encoder made it). */
async function madeByX264(ffmpegBin: string, file: string) {
  const { stdout } = await exec(ffmpegBin, ['-v', 'error', '-i', file, '-frames:v', '1', '-c:v', 'copy', '-f', 'h264', '-'], { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 });
  return stdout.includes('x264');
}
const VAAPI = process.env.VIDEO_CLEANER_VAAPI_DEVICE ?? '/dev/dri/renderD128';
/** Encoder arguments matching how `like` was made (Quick Sync at `qp`, VideoToolbox on a Mac, or x264 superfast at `crf`), so the parts can be joined without re-encoding. */
async function encoderLike(ffmpegBin: string, like: string, quality: number) {
  if (await madeByX264(ffmpegBin, like)) return { pre: [] as string[], up: '', out: ['-c:v', 'libx264', '-preset', 'superfast', '-crf', String(quality), '-pix_fmt', 'yuv420p'] };
  // A Mac render computer made it with VideoToolbox (same bit rates as auto_edit.py shots / auto_composite.py full).
  if (process.platform === 'darwin') return { pre: [] as string[], up: '', out: ['-c:v', 'h264_videotoolbox', '-b:v', quality <= 17 ? '24M' : '14M', '-allow_sw', '1', '-pix_fmt', 'yuv420p'] };
  return { pre: ['-vaapi_device', VAAPI], up: ',scale=out_range=tv,format=nv12,hwupload', out: ['-c:v', 'h264_vaapi', '-qp', String(quality)] };
}
/** The H.264 headers (SPS/PPS) of a file, to check that two parts can be joined by copying. */
async function codecHeaders(ffmpegBin: string, file: string) {
  const { stdout } = await exec(ffmpegBin.replace(/ffmpeg$/, 'ffprobe'), ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=extradata', '-show_data', '-of', 'json', file], { maxBuffer: 16 * 1024 * 1024 }).catch(() => ({ stdout: '' }));
  const data = stdout ? JSON.parse(stdout).streams?.[0]?.extradata : undefined;
  return typeof data === 'string' ? data.replace(/^[0-9a-f]+:\s*/gm, '').replace(/\s{2,}.*$/gm, '') : undefined;
}
export async function keyframesBefore(ffmpegBin: string, file: string, t: number) {
  const { stdout } = await run(ffmpegBin.replace(/ffmpeg$/, 'ffprobe'), ['-v', 'error', '-select_streams', 'v', '-skip_frame', 'nokey', '-show_entries', 'frame=pts_time', '-of', 'csv=p=0', file]);
  return stdout.split('\n').filter((line) => line.trim()).map(Number).filter((k) => Number.isFinite(k) && k <= t + 1e-3).at(-1) ?? 0;
}

/**
 * The edited speaker video (auto/video.mp4) carried on from `from` to `to` of `clip` (reel-source times), framed like
 * its last shot: one extra part with the same encoder as the shots, then the shots joined again without re-encoding.
 */
export async function extendSpeakerVideo(options: { ffmpegBin: string; autoDir: string; clip: Clip; from: number; to: number; zoom: number; width: number; height: number }) {
  const { ffmpegBin, autoDir, clip, from, to, zoom, width: W, height: H } = options;
  const listing = (await fs.readFile(path.join(autoDir, 'shots.txt'), 'utf8')).split('\n').filter((line) => line.startsWith('file '));
  const lastShot = listing.filter((line) => !line.includes('-end.mp4')).at(-1)!.slice(6, -1);
  const enc = await encoderLike(ffmpegBin, lastShot, 17);
  // Same framing as auto_edit.py encode_shots (FOCUS 0.5 / 0.36).
  const cw = W / zoom; const ch = H / zoom;
  const x = Math.min(Math.max(0.5 * W - cw / 2, 0), W - cw); const y = Math.min(Math.max(0.36 * H - ch / 2, 0), H - ch);
  const color = clip.color ? `${clip.color},` : '';
  const vf = `${color}scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H},crop=${cw.toFixed(0)}:${ch.toFixed(0)}:${x.toFixed(0)}:${y.toFixed(0)},scale=${W}:${H}:flags=lanczos,`
    + `eq=contrast=1.04:saturation=1.06,unsharp=5:5:0.35,setsar=1,fps=30,format=yuv420p${enc.up}`;
  const part = path.join(path.dirname(lastShot), 'shot-end.mp4');
  await run(ffmpegBin, ['-v', 'error', '-y', ...enc.pre, '-ss', (from - clip.start).toFixed(3), '-t', (to - from + 0.1).toFixed(3), '-i', clip.path, '-frames:v', String(Math.round((to - from) * FPS)), '-an', '-vf', vf, ...enc.out, '-r', '30', part]);
  const kept = listing.filter((line) => !line.includes('shot-end.mp4'));
  await fs.writeFile(path.join(autoDir, 'shots.txt'), [...kept, `file '${part}'`].join('\n') + '\n');
  await run(ffmpegBin, ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(autoDir, 'shots.txt'), '-c', 'copy', path.join(autoDir, 'video.part.mp4')]);
  await fs.rename(path.join(autoDir, 'video.part.mp4'), path.join(autoDir, 'video.mp4'));
}

/** The cut voice (auto/speech-raw.wav) with its last range made again from the recording, now `from`–`to`. */
export async function rebuildRawVoice(options: { ffmpegBin: string; autoDir: string; clip: Clip; before: number; from: number; to: number }) {
  const { ffmpegBin, autoDir, clip, before, from, to } = options;
  const raw = path.join(autoDir, 'speech-raw.wav'); const d = to - from;
  const graph = `[0:a]atrim=0:${before.toFixed(4)},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=mono[a0];`
    + `[1:a]atrim=${(from - clip.start).toFixed(3)}:${(to - clip.start).toFixed(3)},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=mono,`
    + `afade=t=in:d=0.02,afade=t=out:st=${(d - 0.02).toFixed(3)}:d=0.02[a1];[a0][a1]concat=n=2:v=0:a=1[cut]`;
  await run(ffmpegBin, ['-v', 'error', '-y', '-i', raw, '-i', clip.path, '-filter_complex', graph, '-map', '[cut]', '-ac', '1', path.join(autoDir, 'speech-raw.part.wav')]);
  await fs.rename(path.join(autoDir, 'speech-raw.part.wav'), raw);
}

/**
 * A new reel (picture only) from the finished one with a longer caricature ending: copied up to the last keyframe
 * before the caricature is fully in, encoded again from there (the old picture, then the caricature over it until
 * `talkEnd`, then the cover still if any). Falls back to encoding the whole picture when the parts would not join.
 */
export async function patchReelEnd(options: { ffmpegBin: string; reel: string; output: string; mascotFile: string; mascotStart: number; talkEnd: number; cover?: string | null; coverSeconds?: number; width: number; height: number; log?: (line: string) => void }) {
  const { ffmpegBin, reel, output, mascotFile, mascotStart, talkEnd, width: W, height: H } = options;
  const log = options.log ?? (() => undefined); const coverS = options.cover ? options.coverSeconds ?? 1 : 0;
  const enc = await encoderLike(ffmpegBin, reel, 20);
  const work = await fs.mkdtemp(path.join(path.dirname(output), '.ending-'));
  try {
    const opaque = mascotStart + 0.3; // the caricature has faded in by then (auto_composite.py fades it over 0.25 s)
    const tailFrom = async (k: number) => {
      const tail = path.join(work, `tail-${k}.mp4`);
      const inputs = [...enc.pre, ...(k > 0 ? ['-ss', k.toFixed(3)] : []), '-i', reel, '-stream_loop', '-1', '-i', mascotFile, ...(options.cover ? ['-loop', '1', '-framerate', '30', '-t', coverS.toFixed(3), '-i', options.cover] : [])];
      const len = talkEnd - k; const from = Math.max(0, opaque - k);
      const graph = [`[0:v]fps=30,format=yuv420p,tpad=stop_mode=clone:stop_duration=${(talkEnd + 2).toFixed(3)},trim=duration=${len.toFixed(3)},setpts=PTS-STARTPTS[old]`,
        `[1:v]fps=30,scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1,format=yuv420p,setpts=PTS-STARTPTS+${(mascotStart - k).toFixed(3)}/TB[m]`,
        `[old][m]overlay=0:0:eof_action=pass:enable='gte(t,${from.toFixed(3)})',trim=duration=${len.toFixed(3)},setsar=1,format=yuv420p[body]`];
      if (options.cover) graph.push(`[2:v]scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H},setsar=1,fps=30,format=yuv420p[cover]`, '[body][cover]concat=n=2:v=1:a=0[joined]');
      graph.push(`[${options.cover ? 'joined' : 'body'}]null${enc.up}[v]`);
      await run(ffmpegBin, ['-v', 'error', '-y', ...inputs, '-filter_complex', graph.join(';'), '-map', '[v]', '-an', ...enc.out, '-r', '30', '-movflags', '+faststart', tail]);
      return tail;
    };
    const k = await keyframesBefore(ffmpegBin, reel, opaque);
    if (k > 1) {
      const tail = await tailFrom(k);
      const [a, b] = await Promise.all([codecHeaders(ffmpegBin, reel), codecHeaders(ffmpegBin, tail)]);
      if (a && a === b) {
        const list = path.join(work, 'parts.txt');
        // The head is the first k*30 packets (decode order): with B-frames that is exactly the frames before the
        // keyframe. The concat demuxer's outpoint compares decode times and kept the old keyframe too (a doubled frame).
        const head = path.join(work, 'head.mp4');
        await run(ffmpegBin, ['-v', 'error', '-y', '-i', reel, '-map', '0:v', '-c', 'copy', '-frames:v', String(Math.round(k * FPS)), head]);
        await fs.writeFile(list, `file '${head}'\nfile '${tail}'\n`);
        await run(ffmpegBin, ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-map', '0:v', '-c', 'copy', '-movflags', '+faststart', output]);
        log(`copied the reel up to ${k.toFixed(2)} s, encoded only the last ${(talkEnd + coverS - k).toFixed(1)} s`);
        return { copiedUntil: k };
      }
      log('the new end would not join by copying; encoding the whole picture once');
    }
    await fs.rename(await tailFrom(0), output);
    return { copiedUntil: 0 };
  } finally { await fs.rm(work, { recursive: true, force: true }); }
}

/**
 * A finished reel with the clinic's saved ending (brand-outro.ts) in place of its own end (user, 2026-11-29): picture
 * copied up to the last keyframe before `talkEnd`, then encoded again from there: the old picture to `talkEnd`, the
 * saved ending, then the cover still if any. Same joining rules as patchReelEnd (falls back to one full encode).
 */
export async function appendOutroAt(options: { ffmpegBin: string; reel: string; output: string; talkEnd: number; outroVideo?: string | null; outroSeconds: number; cover?: string | null; coverSeconds?: number; width: number; height: number; log?: (line: string) => void }) {
  const { ffmpegBin, reel, output, talkEnd, width: W, height: H } = options;
  const log = options.log ?? (() => undefined); const coverS = options.cover ? options.coverSeconds ?? 1 : 0;
  const enc = await encoderLike(ffmpegBin, reel, 20);
  const work = await fs.mkdtemp(path.join(path.dirname(output), '.ending-'));
  try {
    const tailFrom = async (k: number) => {
      const tail = path.join(work, `tail-${k}.mp4`); const len = Math.max(1 / FPS, talkEnd - k);
      // Inputs: 0 the reel, then the saved ending and the cover when given (either can be left out: cover only = add a cover).
      const parts = [...(options.outroVideo ? ['outro'] : []), ...(options.cover ? ['cover'] : [])];
      const inputs = [...enc.pre, ...(k > 0 ? ['-ss', k.toFixed(3)] : []), '-i', reel, ...(options.outroVideo ? ['-i', options.outroVideo] : []), ...(options.cover ? ['-loop', '1', '-framerate', '30', '-t', coverS.toFixed(3), '-i', options.cover] : [])];
      const graph = [`[0:v]fps=30,format=yuv420p,tpad=stop_mode=clone:stop_duration=2,trim=duration=${len.toFixed(3)},setpts=PTS-STARTPTS,setsar=1[body]`,
      ];
      if (options.outroVideo) graph.push(`[${parts.indexOf('outro') + 1}:v]fps=30,scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1,format=yuv420p,trim=duration=${options.outroSeconds.toFixed(3)},setpts=PTS-STARTPTS[outro]`);
      if (options.cover) graph.push(`[${parts.indexOf('cover') + 1}:v]scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H},setsar=1,fps=30,format=yuv420p[cover]`);
      graph.push(`[body]${parts.map((p) => `[${p}]`).join('')}concat=n=${parts.length + 1}:v=1:a=0,format=yuv420p${enc.up}[v]`);
      await run(ffmpegBin, ['-v', 'error', '-y', ...inputs, '-filter_complex', graph.join(';'), '-map', '[v]', '-an', ...enc.out, '-r', '30', '-movflags', '+faststart', tail]);
      return tail;
    };
    const k = await keyframesBefore(ffmpegBin, reel, talkEnd - 0.1);
    if (k > 1) {
      const tail = await tailFrom(k);
      const [a, b] = await Promise.all([codecHeaders(ffmpegBin, reel), codecHeaders(ffmpegBin, tail)]);
      if (a && a === b) {
        const head = path.join(work, 'head.mp4'); const list = path.join(work, 'parts.txt');
        await run(ffmpegBin, ['-v', 'error', '-y', '-i', reel, '-map', '0:v', '-c', 'copy', '-frames:v', String(Math.round(k * FPS)), head]);
        await fs.writeFile(list, `file '${head}'\nfile '${tail}'\n`);
        await run(ffmpegBin, ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-map', '0:v', '-c', 'copy', '-movflags', '+faststart', output]);
        log(`copied the reel up to ${k.toFixed(2)} s, encoded only the last ${(talkEnd + (options.outroVideo ? options.outroSeconds : 0) + coverS - k).toFixed(1)} s`);
        return { copiedUntil: k };
      }
      log('the new end would not join by copying; encoding the whole picture once');
    }
    await fs.rename(await tailFrom(0), output);
    return { copiedUntil: 0 };
  } finally { await fs.rm(work, { recursive: true, force: true }); }
}

/** Cut a wav at `seconds` (20 ms fade-out), in place. */
export async function truncateWav(ffmpegBin: string, file: string, seconds: number) {
  if (!(await fs.stat(file).catch(() => null))) return false;
  const part = file.replace(/\.wav$/, '.part.wav');
  await run(ffmpegBin, ['-v', 'error', '-y', '-i', file, '-af', `atrim=0:${seconds.toFixed(4)},afade=t=out:st=${Math.max(0, seconds - 0.02).toFixed(4)}:d=0.02`, part]);
  await fs.rename(part, file); return true;
}
