import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { colorVideoFilter, type ColorProfile } from './color.js';
import { parseModelJson } from './text-models.js';
import { recordUsage } from './usage.js';

const exec = promisify(execFile);
/** Bumped when the share wording changes, so a saved plan made with the old wording is not reused. */
const PROMPT_VERSION = 2;

/**
 * The creator's own videos in a talk-to-camera reel (owner, 2026-12-04): in "Tell the director" a clinic adds videos
 * (a treatment they did, a clinic event, a screen recording) with an optional "where". Gemini WATCHES each video next
 * to the talk (word ids and times) and picks the parts that show what she is saying and the words they go on. Each part
 * is cut to a 1080x1920 clip (a landscape video sits on a blurred copy of itself) and shown muted as B-roll over those
 * words: no AI picture or cartoon is put there. One Gemini call per video; the answer is kept until the videos or notes change.
 */
export type OwnVideo = { id: string; file: string; name: string; note: string; seconds: number };
export type OwnVideoPart = { videoId: string; clipStart: number; clipEnd: number; startWordId: string; endWordId: string; shows: string };
type TalkWord = { id: string; text: string; start: number; end: number };

/** The talk in short lines, each word with its id, on the kept-talk clock (what the viewer hears). */
export function talkLines(words: TalkWord[]) {
  const lines: string[] = []; let line: TalkWord[] = [];
  for (const word of words) {
    line.push(word);
    if (word.end - line[0].start > 4 || /[.?!]$/.test(word.text)) { lines.push(`${line[0].start.toFixed(1)} s: ${line.map((w) => `${w.id}:${w.text}`).join(' ')}`); line = []; }
  }
  if (line.length) lines.push(`${line[0].start.toFixed(1)} s: ${line.map((w) => `${w.id}:${w.text}`).join(' ')}`);
  return lines;
}

export function ownVideoPrompt(video: Pick<OwnVideo, 'id' | 'note' | 'seconds' | 'name'>, words: TalkWord[], directions: string, taken: Array<{ startWordId: string; endWordId: string }>, share?: number) {
  const talk = words.length ? words[words.length - 1].end : 0;
  const more = Boolean(share && share > 35); // "How much B-roll": her own clips are the best B-roll, so they take a bigger share first
  return [
    `This video (${video.seconds.toFixed(1)} s, "${video.name}") was added by the creator of a ${talk.toFixed(0)} s Instagram reel in which a doctor or creator talks to camera. It will be shown MUTED over her talk, as B-roll, on the lines it illustrates (a treatment they did, a clinic moment or event, a screen recording, a before/after...).`,
    video.note.trim() ? `The creator's note about this video (follow it: it can say what it shows and where it goes): "${video.note.trim()}"` : '',
    directions.trim() ? `The creator's directions for the whole reel (follow what applies to this video):\n${directions.trim()}` : '',
    share ? `The creator wants about ${Math.round(share)}% of the reel to show her own videos: together your parts must cover about ${Math.round((talk * share) / 100)} s of the ${talk.toFixed(0)} s talk (or as much as this video has, if it is shorter). Do not stop at the one or two best moments: use every usable stretch of the video that goes with something she says (before, during, after, the result, the patient, the clinic), with longer parts and more of them, until that time is filled.` : '',
    `Watch the video. Choose the parts (1 to ${more ? 5 : 3}) that best SHOW what she is saying at some moment of her talk, and the words of the talk each part goes on.`,
    `- Each part 2-${more ? 10 : 8} s of the video (clipStart/clipEnd in seconds of the video, inside 0..its length); skip shaky, blurry, black or idle seconds; start where the action happens.`,
    '- startWordId..endWordId: the words she says while it shows, copied exactly from the talk below; the part should roughly last as long as those words.',
    '- Parts of this video never overlap each other on the talk, and keep off her first sentence (the hook) and her last 4 s (the call to action) unless the creator asks for it there.',
    taken.length ? `- These words already show other videos of hers; do not use them: ${taken.map((t) => `${t.startWordId}-${t.endWordId}`).join(', ')}` : '',
    '- If nothing in the video fits anything she says, return no parts.',
    'Answer JSON only: {"parts":[{"clipStart":seconds,"clipEnd":seconds,"startWordId":"…","endWordId":"…","shows":"a few words on what is on screen"}]}',
    `THE TALK (seconds: wordId:word …):\n${talkLines(words).join('\n')}`,
  ].filter(Boolean).join('\n');
}

/** Gemini's answer → parts that fit the video and the talk; overlapping or broken parts are dropped. */
export function cleanOwnVideoParts(raw: unknown, video: Pick<OwnVideo, 'id' | 'seconds'>, words: TalkWord[], taken: Array<{ start: number; end: number }>) {
  const at = new Map(words.map((w, i) => [w.id, i]));
  const list = Array.isArray((raw as { parts?: unknown })?.parts) ? (raw as { parts: Array<Record<string, unknown>> }).parts : [];
  const out: Array<OwnVideoPart & { start: number; end: number }> = [];
  for (const part of list) {
    const a = at.get(String(part.startWordId)); const b = at.get(String(part.endWordId));
    let clipStart = Number(part.clipStart); let clipEnd = Number(part.clipEnd);
    if (a === undefined || b === undefined || b < a || !Number.isFinite(clipStart) || !Number.isFinite(clipEnd)) continue;
    clipStart = Math.max(0, Math.min(clipStart, video.seconds - 1)); clipEnd = Math.min(video.seconds, Math.max(clipEnd, clipStart + 1.5));
    if (clipEnd - clipStart < 1.2) continue;
    const start = words[a].start; const end = words[b].end;
    if ([...taken, ...out].some((t) => start < t.end - 0.05 && end > t.start + 0.05)) continue;
    out.push({ videoId: video.id, clipStart: round(clipStart), clipEnd: round(Math.min(clipEnd, clipStart + 12)), startWordId: words[a].id, endWordId: words[b].id, shows: String(part.shows ?? '').slice(0, 120), start, end });
  }
  return out;
}
const round = (n: number) => Math.round(n * 100) / 100;

/** Plans every video (Gemini), keeping the answer in auto/own-videos.json until the videos or the directions change. */
export async function planOwnVideos(options: { videos: OwnVideo[]; words: TalkWord[]; directions: string; /** "How much B-roll" (percent), if set. */ share?: number; ffmpegBin: string; geminiApiKey?: string; model: string; autoDir: string; onLine?: (line: string) => void }) {
  if (!options.videos.length) return [];
  const stats = await Promise.all(options.videos.map((v) => fs.stat(v.file).then((s) => `${v.id}:${s.size}:${s.mtimeMs}:${v.note}`, () => v.id)));
  const key = createHash('sha1').update(JSON.stringify([stats, options.directions, options.words.map((w) => w.id), ...(options.share ? [options.share, PROMPT_VERSION] : [])])).digest('hex');
  const cache = path.join(options.autoDir, 'own-videos.json');
  const saved = await fs.readFile(cache, 'utf8').then((text) => JSON.parse(text) as { key: string; parts: OwnVideoPart[] }).catch(() => null);
  if (saved?.key === key) return saved.parts;
  if (!options.geminiApiKey) { options.onLine?.('Your videos need a Gemini key to be placed; they were left out.'); return []; }
  const parts: Array<OwnVideoPart & { start: number; end: number }> = [];
  for (const video of options.videos) {
    try {
      // A small copy for Gemini: 360p, 2 frames a second, no sound, at most 5 minutes.
      const small = path.join(options.autoDir, `own-${video.id}-gemini.mp4`);
      await exec(options.ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-i', video.file, '-t', '300', '-an', '-vf', 'scale=-2:360,fps=2', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', small], { timeout: 300_000 });
      const bytes = await fs.readFile(small); await fs.rm(small, { force: true });
      if (bytes.length > 19 * 1024 * 1024) { options.onLine?.(`${video.id}: too long for Gemini to watch; left out`); continue; }
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(options.model)}:generateContent`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': options.geminiApiKey }, signal: AbortSignal.timeout(240_000),
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ inlineData: { mimeType: 'video/mp4', data: bytes.toString('base64') } }, { text: ownVideoPrompt(video, options.words, options.directions, parts, options.share) }] }], generationConfig: { temperature: 0.1, responseMimeType: 'application/json' } }),
      });
      const body = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>; usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number }; error?: { message?: string } };
      if (!response.ok) throw new Error(body.error?.message || String(response.status));
      await recordUsage({ kind: 'text', provider: 'gemini', model: options.model, inputTokens: body.usageMetadata?.promptTokenCount, outputTokens: body.usageMetadata?.candidatesTokenCount, task: 'own video placing' });
      const picked = cleanOwnVideoParts(parseModelJson((body.candidates?.[0]?.content?.parts ?? []).map((part) => part.text ?? '').join('')), video, options.words, parts);
      parts.push(...picked);
      options.onLine?.(`${video.id}: ${picked.map((p) => `${p.clipStart.toFixed(0)}-${p.clipEnd.toFixed(0)} s of it at ${p.start.toFixed(1)} s (${p.shows})`).join('; ') || 'nothing in it fits the talk'}`);
    } catch (error) {
      options.onLine?.(`${video.id}: Gemini could not watch it (${error instanceof Error ? error.message.slice(0, 120) : error}); left out`);
    }
  }
  const out = parts.sort((x, y) => x.start - y.start).map(({ start: _s, end: _e, ...part }) => part);
  await fs.writeFile(cache, JSON.stringify({ key, parts: out }, null, 2));
  return out;
}

/** The video's colour tags (an iPhone clip is often HDR: HLG / BT.2020). */
async function colorProfile(ffmpegBin: string, file: string): Promise<ColorProfile> {
  const { stdout } = await exec(ffmpegBin.replace(/ffmpeg(\.exe)?$/, 'ffprobe$1'), ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=pix_fmt,color_primaries,color_transfer,color_space,color_range', '-of', 'json', file], { timeout: 60_000 }).catch(() => ({ stdout: '{}' }));
  const s = (JSON.parse(stdout || '{}') as { streams?: Array<Record<string, string>> }).streams?.[0] ?? {};
  return { pixelFormat: s.pix_fmt, colorPrimaries: s.color_primaries, colorTransfer: s.color_transfer, colorSpace: s.color_space, colorRange: s.color_range };
}
const isHdr = (profile: ColorProfile) => ['arib-std-b67', 'smpte2084'].includes(profile.colorTransfer ?? '');

/**
 * One part → a muted 1080x1920 30 fps clip (portrait fills the frame; landscape sits on a blurred copy) and a still of it.
 * Its colours are converted to standard BT.709 like the talk itself: an HDR phone clip is tone-mapped, not squeezed into
 * 8-bit as it is (that played grey and washed out next to the talk, owner 2026-12-05). A clip cut before that is cut again.
 */
export async function cutOwnVideoPart(ffmpegBin: string, video: OwnVideo, part: OwnVideoPart, outDir: string) {
  await fs.mkdir(outDir, { recursive: true });
  const base = path.join(outDir, `${part.videoId}-${part.clipStart.toFixed(2)}-${part.clipEnd.toFixed(2)}`);
  const clip = `${base}.mp4`; const still = `${base}.jpg`;
  if (await fs.stat(clip).catch(() => null) && isHdr(await colorProfile(ffmpegBin, clip))) await Promise.all([fs.rm(clip, { force: true }), fs.rm(still, { force: true })]);
  if (!(await fs.stat(clip).catch(() => null))) {
    const color = colorVideoFilter(await colorProfile(ffmpegBin, video.file), false);
    const fit = `[0:v]${color},split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=24:2,eq=brightness=-0.08[bg];`
      + '[b]scale=1080:1920:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,fps=30,format=yuv420p,setsar=1[v]';
    await exec(ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', part.clipStart.toFixed(2), '-t', (part.clipEnd - part.clipStart).toFixed(2), '-i', video.file,
      '-filter_complex', fit, '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', `${clip}.part.mp4`], { timeout: 600_000 });
    await fs.rename(`${clip}.part.mp4`, clip);
  }
  if (!(await fs.stat(still).catch(() => null))) await exec(ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', '0.5', '-i', clip, '-frames:v', '1', '-q:v', '3', still], { timeout: 60_000 });
  return { clip, still, seconds: part.clipEnd - part.clipStart };
}
