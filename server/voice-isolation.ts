/**
 * Voice cleaning for auto reels with DeepFilterNet 3 (free, runs on this computer's CPU, ~5 s per 15 s of voice).
 * The cut voice (auto/speech-raw.wav) goes through deep-filter, which only turns noise down (a mask on the real
 * recording), so the words and pronunciation stay the speaker's own. ElevenLabs' Voice Isolator re-synthesised the
 * voice and changed Malayalam words; the user rejected it (2026-11-29) and picked DeepFilterNet at full strength.
 * The clean voice is then mastered louder than the plain voice (-13 LUFS) into auto/speech-master.wav.
 *
 * - The first master is kept as speech-master-plain.wav, so the reel can go back to the old voice.
 * - The cleaned voice is cached (speech-deepfilter.wav) until the cut changes.
 * - Binary: DEEPFILTER_BIN, else ~/.local/opt/deepfilternet/deep-filter, release v0.5.6 from
 *   github.com/Rikorose/DeepFilterNet/releases: the hub server (ARM, Oracle) needs deep-filter-0.5.6-aarch64-unknown-linux-gnu,
 *   an x86 Linux machine deep-filter-0.5.6-x86_64-unknown-linux-musl. Without it every real-voice reel silently kept the
 *   plain voice (seen 2026-12-10 to 12); `deep-filter --version` checks it. Only the hub runs it (after the
 *   cutting step), so render computers do not need it.
 */
import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cpuWork } from './governor.js';

/** Loudness of the cleaned voice and of the final reel mix (reel-sound.ts uses the same). */
export const REEL_VOICE_LUFS = -13;

export async function findDeepFilter() {
  const candidates = [process.env.DEEPFILTER_BIN, path.join(os.homedir(), '.local/opt/deepfilternet/deep-filter')].filter(Boolean) as string[];
  for (const file of candidates) if (await fs.access(file, 1).then(() => true, () => false)) return file;
  return null;
}

/** DeepFilterNet and the mastering passes use every core: they wait in the shared queue (server/governor.ts). */
function run(bin: string, args: string[]) {
  return cpuWork(`voice cleaning (${path.basename(bin)})`, /deep/i.test(path.basename(bin)) ? 'all' : 1, () => runNow(bin, args));
}
function runNow(bin: string, args: string[]) {
  return new Promise<string>((resolve, reject) => {
    const child = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let err = ''; child.stderr.on('data', (chunk) => { err += String(chunk); }); child.stdout.on('data', () => undefined);
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve(err) : reject(new Error(`${path.basename(bin)} failed (${code}): ${err.slice(-400)}`))));
  });
}

/** Clean the reel's voice with DeepFilterNet and master it into speech-master.wav. Returns what it did. */
export async function isolateReelVoice(options: { ffmpegBin: string; autoDir: string; log?: (line: string) => void }) {
  const { ffmpegBin, autoDir } = options; const log = options.log ?? (() => undefined);
  const deepFilter = await findDeepFilter();
  if (!deepFilter) throw new Error('DeepFilterNet is not installed (~/.local/opt/deepfilternet/deep-filter or DEEPFILTER_BIN).');
  const raw = path.join(autoDir, 'speech-raw.wav'); const cleaned = path.join(autoDir, 'speech-deepfilter.wav');
  const master = path.join(autoDir, 'speech-master.wav'); const plain = path.join(autoDir, 'speech-master-plain.wav');
  const [rawStat, cleanStat, plainStat] = await Promise.all([raw, cleaned, plain].map((file) => fs.stat(file).catch(() => null)));
  if (!rawStat) throw new Error('This reel has no cut voice yet (auto/speech-raw.wav).');
  // Keep the FFmpeg-cleaned master as the way back; refresh it when the cut is newer than the saved copy.
  if (!plainStat || plainStat.mtimeMs < rawStat.mtimeMs) await fs.copyFile(master, plain).catch(() => undefined);

  const cached = Boolean(cleanStat && cleanStat.mtimeMs >= rawStat.mtimeMs);
  if (!cached) {
    const work = await fs.mkdtemp(path.join(autoDir, 'deepfilter-'));
    try {
      const input = path.join(work, 'voice.wav');
      await run(ffmpegBin, ['-hide_banner', '-v', 'error', '-y', '-i', raw, '-ac', '1', '-ar', '48000', input]); // DeepFilterNet works at 48 kHz
      const started = Date.now();
      await run(deepFilter, ['--compensate-delay', '-o', path.join(work, 'out'), input]); // full strength; delay compensated (0 ms off the lips)
      await fs.rename(path.join(work, 'out', 'voice.wav'), cleaned);
      log(`voice cleaned with DeepFilterNet in ${((Date.now() - started) / 1000).toFixed(1)} s`);
    } finally { await fs.rm(work, { recursive: true, force: true }); }
  } else log('using the voice cleaned before');

  // Master: the noise is already gone, so no FFmpeg denoise. Presence and a little more compression so the voice
  // sounds close and full on a phone speaker, then two-pass loudnorm to -13 LUFS (louder than the plain -15).
  const chain = 'highpass=f=80,equalizer=f=220:t=q:w=1.2:g=1.5,equalizer=f=3200:t=q:w=1.2:g=2,'
    + 'acompressor=threshold=-22dB:ratio=3:attack=8:release=140:makeup=2';
  const target = `I=${REEL_VOICE_LUFS}:TP=-1:LRA=7`;
  const probe = await run(ffmpegBin, ['-hide_banner', '-i', cleaned, '-af', `${chain},loudnorm=${target}:print_format=json`, '-f', 'null', '-']);
  const m = JSON.parse(probe.slice(probe.lastIndexOf('{'), probe.lastIndexOf('}') + 1));
  const second = `loudnorm=${target}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,aresample=48000`;
  await run(ffmpegBin, ['-hide_banner', '-v', 'error', '-y', '-i', cleaned, '-af', `${chain},${second}`, '-ac', '2', master]);
  log(`voice mastered to ${REEL_VOICE_LUFS} LUFS`);
  return { cached };
}

/** Put the plain (FFmpeg-cleaned) voice back, if the reel was cleaned before. */
export async function restorePlainVoice(autoDir: string) {
  const plain = path.join(autoDir, 'speech-master-plain.wav');
  if (!(await fs.stat(plain).catch(() => null))) return false;
  await fs.copyFile(plain, path.join(autoDir, 'speech-master.wav'));
  return true;
}
