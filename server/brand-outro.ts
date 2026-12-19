/**
 * The clinic's fixed reel ending (user, 2026-11-29: "use the follow request video and audio of 9588 as the default for
 * all videos, save it as cache, show the clinic name"): the caricature with the clinic's name plate (styled like the
 * clinic's signboard) and her own recorded follow line, made once and kept in brands/<id>/outro/:
 *   outro.mp4 (1080x1920, 30 fps, silent), voice.wav (her line, cleaned and mastered), outro.json, plate.png.
 * Every auto reel of that clinic then ends with it (compose appends it after the talk, before the cover), and the edit
 * drops her follow line from new recordings so it is not said twice.
 */
import { screenshotHtml } from './chrome-pdf.js';
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { brandDir } from './brand-theme.js';

const exec = promisify(execFile);
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FONTS = path.join(repoRoot, 'remotion', 'captions', 'public', 'fonts');

/** voiceless: a designed end card (owner, 2026-12-19) with no line of its own, so her own closing line stays in the edit. */
export type BrandOutro = { video: string; voice: string; seconds: number; voiceSeconds: number; voiceless?: boolean };
export type OutroPlate = { above: string; name: string; below: string; place?: string; phone?: string };

/** The clinic's saved ending, or null when it has none. */
export async function loadBrandOutro(workspaceId: string | undefined): Promise<BrandOutro | null> {
  if (!workspaceId) return null;
  const dir = path.join(brandDir(workspaceId), 'outro');
  const saved = await fs.readFile(path.join(dir, 'outro.json'), 'utf8').then((text) => JSON.parse(text), () => null);
  if (!saved || saved.enabled === false) return null;
  const video = path.join(dir, 'outro.mp4'); const voice = path.join(dir, 'voice.wav');
  if (!(await fs.stat(video).catch(() => null)) || !(await fs.stat(voice).catch(() => null))) return null;
  const seconds = Number(saved.seconds); const voiceSeconds = Number(saved.voiceSeconds);
  return seconds > 0.5 && seconds < 10 ? { video, voice, seconds, voiceSeconds: voiceSeconds > 0 ? voiceSeconds : seconds, ...(saved.voiceless ? { voiceless: true } : {}) } : null;
}

const esc = (text: string) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
/** The name plate as a transparent 1080x1920 page (signboard look: white name, teal lines and "DENTAL CLINIC"). */
export function outroPlateHtml(plate: OutroPlate, teal = '#4BBDC2', top = 1385) {
  const phone = plate.phone ? `<div class="ph"><span class="ic"><svg width="28" height="28" viewBox="0 0 24 24"><path fill="#000" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg></span>${esc(plate.phone)}</div>` : '';
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Mont;src:url('file://${FONTS}/Montserrat-VF.ttf');font-weight:100 900}
@font-face{font-family:PopB;src:url('file://${FONTS}/Poppins-Bold.ttf');font-weight:700}
html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:transparent}
.plate{position:absolute;left:0;right:0;top:${top}px;display:grid;justify-items:center;text-align:center;color:#fff;font-family:Mont}
.dr{display:flex;align-items:center;gap:22px;font-family:PopB;font-weight:700;font-size:46px;line-height:1}
.dr i{display:block;width:190px;height:6px;background:${teal};border-radius:3px}
.name{font-family:PopB;font-weight:700;font-size:118px;line-height:1.05;letter-spacing:1px;margin-top:2px}
.clinic{font-weight:800;font-size:56px;letter-spacing:17px;margin-right:-17px;color:${teal};line-height:1}
.place{margin-top:20px;font-weight:600;font-size:30px;letter-spacing:9px;margin-right:-9px;color:#fff;opacity:.85}
.ph{margin-top:18px;display:flex;align-items:center;gap:14px;border:3px solid ${teal};border-radius:60px;padding:8px 32px 8px 10px;font-family:PopB;font-weight:700;font-size:42px;letter-spacing:2px}
.ic{width:52px;height:52px;border-radius:50%;background:${teal};display:grid;place-items:center}
</style></head><body><div class="plate">
<div class="dr"><i></i>${esc(plate.above)}<i></i></div><div class="name">${esc(plate.name)}</div><div class="clinic">${esc(plate.below)}</div>
${plate.place ? `<div class="place">${esc(plate.place)}</div>` : ''}${phone}</div></body></html>`;
}

/**
 * Make (or remake) the clinic's ending from a finished reel whose caricature window holds her follow line:
 * her voice from that window (auto/speech-master.wav, already cleaned and mastered) and the caricature clip under the
 * name plate, held `hold` seconds after her line.
 */
export async function makeBrandOutro(options: { workspaceId: string; projectDir: string; plate: OutroPlate; chromeBin: string; ffmpegBin: string; hold?: number; mascotFile?: string; accent?: string }) {
  const { workspaceId, projectDir, plate, chromeBin, ffmpegBin } = options;
  const dir = path.join(brandDir(workspaceId), 'outro'); await fs.mkdir(dir, { recursive: true });
  const auto = path.join(projectDir, 'auto');
  const motion = JSON.parse(await fs.readFile(path.join(auto, 'motion.json'), 'utf8')) as { mascot?: { file: string; start: number; end: number; plateFrom?: number } };
  if (!motion.mascot) throw new Error('That reel has no caricature ending to take the follow line from.');
  const { start, end } = motion.mascot; const voiceSeconds = Math.round((end - start) * 1000) / 1000;
  const seconds = Math.round((voiceSeconds + (options.hold ?? 0.4)) * 30) / 30;
  // Her line: cleaned + mastered voice of that reel, with 10 ms edges so it joins any reel without a click.
  await exec(ffmpegBin, ['-v', 'error', '-y', '-ss', start.toFixed(3), '-t', voiceSeconds.toFixed(3), '-i', path.join(auto, 'speech-master.wav'),
    '-af', `afade=t=in:d=0.01,afade=t=out:st=${(voiceSeconds - 0.01).toFixed(3)}:d=0.01`, '-ar', '48000', '-ac', '2', path.join(dir, 'voice.wav')]);
  // Name plate: a transparent page shot by Chrome.
  const html = path.join(dir, 'plate.html'); await fs.writeFile(html, outroPlateHtml(plate, options.accent));
  // DevTools screenshot, not `--screenshot` (hangs since Chrome 158).
  await screenshotHtml(chromeBin, html, path.join(dir, 'plate.png'), { width: 1080, height: 1920, transparent: true, timeoutMs: 60_000 });
  // Caricature (name plate of the clip already blacked out: the .noplate copy auto_composite.py makes) + our plate.
  const mascotFile = options.mascotFile ?? `${motion.mascot.file.replace(/\.[^.]+$/, '')}.noplate-1080x1920.mp4`;
  await exec(ffmpegBin, ['-v', 'error', '-y', '-stream_loop', '-1', '-t', seconds.toFixed(3), '-i', mascotFile, '-i', path.join(dir, 'plate.png'),
    '-filter_complex', '[0:v]fps=30,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,format=yuv420p[m];[m][1:v]overlay=0:0,format=yuv420p[v]',
    '-map', '[v]', '-frames:v', String(Math.round(seconds * 30)), '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart', path.join(dir, 'outro.mp4')]);
  const info = { seconds, voiceSeconds, plate, from: { project: path.basename(projectDir), start, end }, made: new Date().toISOString() };
  await fs.writeFile(path.join(dir, 'outro.json'), JSON.stringify(info, null, 2));
  return { dir, ...info };
}

/**
 * The clinic's designed END CARD as its saved ending (owner, 2026-12-19: logo, doctor, designation, address, phone,
 * hours; the design approved as a still): brands/<id>/outro/endcard.png becomes outro.mp4, the card settling in with a
 * soft push (0.6 s) and then holding, with a silent voice track. It has no line of its own (voiceless), so her own
 * closing follow line stays in the reel and the card comes after it. The old caricature ending, if any, is kept aside.
 */
export async function makeEndCard(options: { workspaceId: string; image: string; ffmpegBin: string; seconds?: number }) {
  const dir = path.join(brandDir(options.workspaceId), 'outro'); await fs.mkdir(dir, { recursive: true });
  const seconds = options.seconds ?? 3.5;
  const old = await fs.readFile(path.join(dir, 'outro.json'), 'utf8').then((text) => JSON.parse(text) as { kind?: string }, () => null);
  if (old && old.kind !== 'endcard') {
    const keep = path.join(dir, `caricature-ending-${new Date().toISOString().slice(0, 10)}`); await fs.mkdir(keep, { recursive: true });
    for (const name of ['outro.json', 'outro.mp4', 'voice.wav', 'plate.png', 'plate.html']) await fs.rename(path.join(dir, name), path.join(keep, name)).catch(() => undefined);
  }
  const card = path.join(dir, 'endcard.png');
  if (path.resolve(options.image) !== path.resolve(card)) await fs.copyFile(options.image, card);
  const frames = Math.round(seconds * 30);
  await exec(options.ffmpegBin, ['-v', 'error', '-y', '-loop', '1', '-framerate', '30', '-i', card, '-vf',
    "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,scale=w='2*trunc(540*(1+0.06*pow(max(0,1-t/0.6),3)))':h=-2:eval=frame,crop=1080:1920,setsar=1,fade=t=in:st=0:d=0.25:color=black,format=yuv420p",
    '-frames:v', String(frames), '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart', path.join(dir, 'outro.mp4')]);
  await exec(options.ffmpegBin, ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', seconds.toFixed(3), path.join(dir, 'voice.wav')]);
  const info = { kind: 'endcard', voiceless: true, seconds: frames / 30, voiceSeconds: frames / 30, image: 'endcard.png', made: new Date().toISOString() };
  await fs.writeFile(path.join(dir, 'outro.json'), JSON.stringify(info, null, 2));
  return { dir, ...info };
}
