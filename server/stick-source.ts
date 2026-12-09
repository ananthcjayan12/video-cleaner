import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, promises as fs } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { parseModelJson } from './text-models.js';
import { recordUsage } from './usage.js';

/**
 * "From a link": the reel is downloaded with yt-dlp through a home connection (Tailscale exit node, see linkProxy;
 * YouTube and Instagram block server IPs), shrunk, and watched by Gemini. A YouTube video can also be watched by Gemini
 * straight from its link when there is no home connection. Instagram links
 * use an Instagram login: a cookies file (instagramCookiesFile) or the signed-in Chrome on this computer
 * (INSTAGRAM_COOKIES_BROWSER picks the browser[:profile], default "chrome"; "off" downloads logged out). Or the person
 * uploads the reel video itself. Gemini returns what it says and how it is built; the script writer then makes OUR OWN
 * version from that; the source video is deleted straight after.
 */

export type ReelSource = {
  url: string; platform: string; title: string; uploader: string; durationSec: number; caption: string;
  language: string; topic: string; hook: string; summary: string; structure: string[]; keyPoints: string[];
  onScreenText: string[]; visualStyle: string; transcript: string;
};
export type SourceJob = { id: string; state: 'running' | 'ready' | 'failed'; stage: string; source?: ReelSource; error?: string; startedAt: number; abort?: AbortController };
export const sourceJobs = new Map<string, SourceJob>();

const HOSTS = /(^|\.)(instagram\.com|instagr\.am|youtube\.com|youtu\.be|facebook\.com|fb\.watch|tiktok\.com)$/i;
export function cleanReelUrl(input: string): { url: string; platform: string } {
  const match = /https?:\/\/\S+/i.exec(input.trim());
  if (!match) throw new Error('Paste an Instagram or YouTube link.');
  let url: URL;
  try { url = new URL(match[0].replace(/[),.]+$/, '')); } catch { throw new Error('That link does not look right.'); }
  if (!HOSTS.test(url.hostname)) throw new Error('Only Instagram, YouTube, Facebook and TikTok links are supported.');
  const host = url.hostname.replace(/^www\.|^m\./, '');
  const platform = /instagr/.test(host) ? 'Instagram' : /youtu/.test(host) ? 'YouTube' : /tiktok/.test(host) ? 'TikTok' : 'Facebook';
  if (platform === 'Instagram') { url.search = ''; url.hash = ''; }
  else for (const key of [...url.searchParams.keys()]) if (/^(si|igsh|igshid|utm_.*|feature|fbclid)$/i.test(key)) url.searchParams.delete(key);
  return { url: url.toString(), platform };
}

/** yt-dlp: YTDLP_BIN, then PractiReel's own copy (~/.video-cleaner/ytdlp-venv, has the keyring module needed to read
 * Chrome's encrypted cookies), then PATH, then the copy in story-reels' Python environment. */
export function findYtDlp(): string | null {
  const candidates = [process.env.YTDLP_BIN, path.join(os.homedir(), '.video-cleaner/ytdlp-venv/bin/yt-dlp'), ...String(process.env.PATH ?? '').split(':').map((dir) => dir && path.join(dir, 'yt-dlp')), path.join(os.homedir(), '.local/bin/yt-dlp'), path.join(os.homedir(), 'story-reels/.venv/bin/yt-dlp')];
  return candidates.find((file): file is string => Boolean(file) && existsSync(file!)) ?? null;
}

function run(bin: string, args: string[], timeoutMs: number, currentSignal?: AbortSignal): Promise<string> {
  return new Promise((resolve, reject) => {
    if (currentSignal?.aborted) return reject(new Error('Stopped.'));
    const child = spawn(bin, args, { shell: false, signal: currentSignal });
    let out = ''; let err = '';
    const timer = setTimeout(() => child.kill('SIGTERM'), timeoutMs);
    child.stdout.on('data', (chunk) => { out += String(chunk); if (out.length > 20_000_000) child.kill('SIGTERM'); });
    child.stderr.on('data', (chunk) => { err += String(chunk); if (err.length > 200_000) err = err.slice(-100_000); });
    child.on('error', (error) => { clearTimeout(timer); reject(currentSignal?.aborted ? new Error('Stopped.') : error); });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) return resolve(out);
      const lines = err.split('\n').map((line) => line.trim()).filter(Boolean);
      reject(new Error(lines.reverse().find((line) => line.includes('ERROR')) ?? lines[0] ?? `${path.basename(bin)} exited ${code}`));
    });
  });
}

const ASK = `Watch this short video (a reel). It is a REFERENCE for a creator who will make their own, different version on the same topic.
Return JSON with:
- language: the language spoken (e.g. "Malayalam", "English", "Manglish")
- topic: what it is about, one line
- hook: what happens / is said in the first 3 seconds that grabs attention
- summary: 2-3 sentences on the message and the twist or payoff
- structure: the beats in order, one short line each (e.g. "hook question", "common myth", "real reason", "tip", "CTA")
- keyPoints: the facts or claims made, one per item
- onScreenText: notable text shown on screen
- visualStyle: one line on how it is shot or animated
- transcript: everything said, word for word, in the language spoken and its own script (Malayalam in Malayalam script; English words said inside Malayalam stay in English letters). Empty if nothing is said.`;

/** Instagram login for yt-dlp on a server with no signed-in Chrome (e.g. the cloud hub): a cookies.txt (Netscape format)
 * exported from a browser signed in to Instagram. INSTAGRAM_COOKIES_FILE, else ~/.video-cleaner/instagram-cookies.txt. */
export function instagramCookiesFile(): string | null {
  const file = process.env.INSTAGRAM_COOKIES_FILE || path.join(os.homedir(), '.video-cleaner', 'instagram-cookies.txt');
  return existsSync(file) ? file : null;
}

/**
 * Link downloads go out through a home internet connection: YouTube and Instagram block server IPs such as the cloud
 * hub's. A second, userspace Tailscale on the hub uses a Tailscale exit node and offers a SOCKS5 proxy
 * (scripts/link-exit-proxy.sh); only yt-dlp uses it, the rest of the hub's traffic stays direct.
 * REEL_LINK_PROXY sets the proxy ("off" for none); otherwise socks5://127.0.0.1:1055 is used when it is listening.
 */
export async function linkProxy(): Promise<string | null> {
  const set = process.env.REEL_LINK_PROXY;
  if (set) return set === 'off' ? null : set;
  const open = await new Promise<boolean>((resolve) => {
    const socket = net.connect({ host: '127.0.0.1', port: 1055 });
    const done = (ok: boolean) => { socket.destroy(); resolve(ok); };
    socket.setTimeout(1500, () => done(false)); socket.once('connect', () => done(true)); socket.once('error', () => done(false));
  });
  return open ? 'socks5://127.0.0.1:1055' : null;
}

type GeminiOptions = { geminiApiKey: string; model: string; signal?: AbortSignal };
/** Gemini watches the video (inline bytes or a public YouTube link) and returns the ASK fields. */
async function watchWithGemini(video: Record<string, unknown>, options: GeminiOptions, extra: Record<string, unknown> = {}) {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(options.model)}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': options.geminiApiKey }, signal: options.signal ? AbortSignal.any([options.signal, AbortSignal.timeout(300_000)]) : AbortSignal.timeout(300_000),
    body: JSON.stringify({ contents: [{ role: 'user', parts: [video, { text: ASK }] }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json', ...extra } }),
  });
  const body = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>; usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number }; error?: { message?: string } };
  if (!response.ok) throw new Error('Gemini: ' + (body.error?.message || response.status));
  await recordUsage({ kind: 'text', provider: 'gemini', model: options.model, inputTokens: body.usageMetadata?.promptTokenCount, outputTokens: body.usageMetadata?.candidatesTokenCount, task: 'read reel link' });
  return parseModelJson((body.candidates?.[0]?.content?.parts ?? []).map((part) => part.text ?? '').join('')) as Partial<Record<keyof ReelSource, unknown>>;
}

const str = (value: unknown, max: number) => String(value ?? '').trim().slice(0, max);
const list = (value: unknown, max: number) => (Array.isArray(value) ? value.map((item) => str(item, 300)).filter(Boolean).slice(0, max) : []);
function toSource(raw: Partial<Record<keyof ReelSource, unknown>>, meta: { url: string; platform: string; title?: string; uploader?: string; durationSec?: number; caption?: string }): ReelSource {
  return {
    url: meta.url, platform: meta.platform, title: str(meta.title, 200), uploader: str(meta.uploader, 100), durationSec: Math.round(meta.durationSec ?? 0), caption: str(meta.caption, 2000),
    language: str(raw.language, 40), topic: str(raw.topic, 300), hook: str(raw.hook, 400), summary: str(raw.summary, 1200),
    structure: list(raw.structure, 12), keyPoints: list(raw.keyPoints, 12), onScreenText: list(raw.onScreenText, 12), visualStyle: str(raw.visualStyle, 300), transcript: str(raw.transcript, 6000),
  };
}

/** Shrink a video (5 min, 360p, low fps) in workDir so Gemini can take it inline. */
async function shrinkForGemini(input: string, workDir: string, ffmpeg: string, signal?: AbortSignal) {
  const small = path.join(workDir, 'small.mp4');
  await run(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', input, '-t', '300', '-vf', 'scale=-2:360,fps=2', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '32', '-c:a', 'aac', '-ac', '1', '-b:a', '40k', small], 300_000, signal);
  const bytes = await fs.readFile(small);
  if (bytes.length > 19 * 1024 * 1024) throw new Error('The video is too long to read in one go. Use a reel under 5 minutes.');
  return bytes;
}

/** YouTube without a download: Gemini watches the public link (first 5 minutes, low resolution to keep it cheap). */
async function watchYouTubeLink(url: string, gemini: GeminiOptions, progress: (stage: string) => void): Promise<ReelSource> {
  progress('The AI is watching it on YouTube…');
  // Title and channel from YouTube's public oEmbed (best effort).
  const meta = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(15_000) })
    .then((r) => (r.ok ? r.json() as Promise<{ title?: string; author_name?: string }> : {}), () => ({})) as { title?: string; author_name?: string };
  const raw = await watchWithGemini({ fileData: { fileUri: url, mimeType: 'video/*' }, videoMetadata: { endOffset: '300s' } }, gemini, { mediaResolution: 'MEDIA_RESOLUTION_LOW' })
    .catch((error) => { throw new Error(/permission|not found|invalid|unsupported|private/i.test(String(error?.message)) ? `YouTube would not let the AI watch this video (it may be private, unlisted or age-restricted). Try another public link, or upload the video. (${String(error?.message).slice(0, 160)})` : error?.message ?? String(error)); });
  return toSource(raw, { url, platform: 'YouTube', title: meta.title, uploader: meta.author_name });
}

/** yt-dlp (through the exit-node proxy when there is one), shrink, Gemini watches it; the download is deleted. */
async function downloadAndWatch(url: string, platform: string, proxy: string | null, options: { workDir: string; ffmpeg: string; progress: (stage: string) => void; signal?: AbortSignal }, gemini: GeminiOptions): Promise<ReelSource> {
  const ytdlp = findYtDlp(); if (!ytdlp) throw new Error('yt-dlp is not installed on this computer. Upload the reel video instead.');
  await fs.mkdir(options.workDir, { recursive: true });
  const cookies = platform === 'Instagram' ? instagramCookiesFile() : null;
  const browser = process.env.INSTAGRAM_COOKIES_BROWSER ?? 'chrome';
  const login = platform !== 'Instagram' ? null : cookies ? ['--cookies', cookies] : browser !== 'off' ? ['--cookies-from-browser', browser] : null;
  const net_ = proxy ? ['--proxy', proxy, '--socket-timeout', '30'] : [];
  options.progress(`Reading the ${platform} post${proxy ? ' (through the home connection)' : ''}…`);
  // Public reels: logged out first (through a home IP Instagram shares them); the saved login only if that fails,
  // because a flagged or moved login session makes Instagram answer 401 even for public reels (owner, 2026-12-08).
  const tries = login ? [[], login] : [[]];
  let auth: string[] = []; let metaText = ''; let lastError: unknown;
  for (const attempt of tries) {
    try { metaText = await run(ytdlp, ['--no-warnings', '--no-playlist', ...net_, ...attempt, '--dump-single-json', url], 120_000, options.signal); auth = attempt; break; }
    catch (error) { lastError = error; if (options.signal?.aborted) throw error; }
  }
  if (!metaText) {
    const message = lastError instanceof Error ? lastError.message : String(lastError);
    const offline = proxy && /proxy|socks|connection refused|timed out|unreachable/i.test(message) ? ' The home connection (Tailscale exit node) did not answer: check the HP laptop or iPhone in servers.srshti.co.in.' : '';
    if (platform === 'Instagram') throw new Error(`Instagram did not let us read this reel (it may be private).${offline} Or save the reel to your phone and tap "upload the reel video" below. (${message.slice(0, 140)})`);
    throw new Error(/login|private|rate|not available|unavailable|bot/i.test(message) ? `${platform} would not share this video without a login (private, age-restricted or rate-limited).${offline} Try another public link, or upload the video. (${message.slice(0, 160)})` : `${message}${offline}`);
  }
  const meta = JSON.parse(metaText) as { title?: string; description?: string; uploader?: string; channel?: string; duration?: number };
  if ((meta.duration ?? 0) > 20 * 60) throw new Error('That video is over 20 minutes. Use a reel or a short.');

  options.progress('Downloading the video…');
  await run(ytdlp, ['--no-warnings', '--no-playlist', '-q', ...net_, ...auth, '-f', 'best[height<=720]/bv*[height<=720]+ba/best', '--max-filesize', '400M', '-o', path.join(options.workDir, 'source.%(ext)s'), url], 600_000, options.signal);
  const file = (await fs.readdir(options.workDir)).find((name) => name.startsWith('source.'));
  if (!file) throw new Error('The download finished without a video file.');

  options.progress('Preparing it for the AI…');
  const bytes = await shrinkForGemini(path.join(options.workDir, file), options.workDir, options.ffmpeg, options.signal);
  await fs.rm(path.join(options.workDir, file), { force: true });
  options.progress('The AI is watching it…');
  return toSource(await watchWithGemini({ inlineData: { mimeType: 'video/mp4', data: bytes.toString('base64') } }, gemini), { url, platform, title: meta.title, uploader: meta.uploader ?? meta.channel, durationSec: meta.duration, caption: meta.description });
}

/**
 * Read a reference reel: download it with yt-dlp through the Tailscale exit-node proxy (linkProxy), shrink it and let
 * Gemini watch it. YouTube with no proxy (or when the download fails): Gemini watches the public link itself.
 * `file` (an uploaded copy of the reel) skips the link entirely.
 */
export async function fetchReelSource(options: {
  input: string; file?: string; workDir: string; ffmpeg: string; geminiApiKey: string; model: string; progress: (stage: string) => void; signal?: AbortSignal;
}): Promise<ReelSource> {
  if (!options.geminiApiKey) throw new Error('Add a Gemini API key to read the video.');
  const gemini: GeminiOptions = { geminiApiKey: options.geminiApiKey, model: options.model, signal: options.signal };
  try {
    if (options.file) {
      await fs.mkdir(options.workDir, { recursive: true });
      options.progress('Preparing it for the AI…');
      const bytes = await shrinkForGemini(options.file, options.workDir, options.ffmpeg, options.signal);
      options.progress('The AI is watching it…');
      return toSource(await watchWithGemini({ inlineData: { mimeType: 'video/mp4', data: bytes.toString('base64') } }, gemini), { url: '', platform: 'Uploaded reel' });
    }
    const { url, platform } = cleanReelUrl(options.input);
    const proxy = await linkProxy();
    if (platform === 'YouTube' && !proxy) return await watchYouTubeLink(url, gemini, options.progress);
    try {
      return await downloadAndWatch(url, platform, proxy, options, gemini);
    } catch (error) {
      // The exit node is off (phone asleep, laptop shut) or YouTube still refused: Gemini can watch a public YouTube link itself.
      if (platform !== 'YouTube' || options.signal?.aborted) throw error;
      return await watchYouTubeLink(url, gemini, options.progress);
    }
  } catch (error) {
    if (options.signal?.aborted) throw new Error('Stopped.');
    throw error;
  } finally {
    await fs.rm(options.workDir, { recursive: true, force: true }).catch(() => undefined);
  }
}

export function newSourceJob(): SourceJob {
  for (const [id, job] of sourceJobs) if (Date.now() - job.startedAt > 6 * 3600_000) sourceJobs.delete(id);
  const job: SourceJob = { id: randomUUID(), state: 'running', stage: 'Starting…', startedAt: Date.now(), abort: new AbortController() };
  sourceJobs.set(job.id, job);
  return job;
}

/** What the script writer is told about the reference reel. */
export function sourceBrief(source: ReelSource): string {
  return [
    `REFERENCE REEL (${source.platform}${source.uploader ? `, by ${source.uploader}` : ''}). Make OUR OWN original version on the same topic: same kind of value for the viewer, a fresh hook and our own words. Never copy its sentences, jokes or structure line by line, and never mention the other creator. If a claim in it is wrong, exaggerated or unsafe, leave it out or correct it.`,
    source.topic && `Topic: ${source.topic}`,
    source.hook && `Its hook: ${source.hook}`,
    source.summary && `What it says: ${source.summary}`,
    source.structure.length ? `Its beats: ${source.structure.join(' → ')}` : '',
    source.keyPoints.length ? `Its points:\n${source.keyPoints.map((p) => `- ${p}`).join('\n')}` : '',
    source.transcript && `Its words (for understanding only, do not reuse):\n${source.transcript.slice(0, 3000)}`,
  ].filter(Boolean).join('\n');
}

/** Accept a source sent back by the browser, keeping only known fields at safe lengths. */
export function sourceFromBody(value: unknown): ReelSource | undefined {
  const raw = value as Partial<Record<keyof ReelSource, unknown>> | undefined;
  if (!raw || typeof raw !== 'object' || typeof raw.url !== 'string') return undefined;
  const str = (v: unknown, max: number) => String(v ?? '').slice(0, max);
  const list = (v: unknown) => (Array.isArray(v) ? v.map((item) => str(item, 300)).slice(0, 12) : []);
  return {
    url: str(raw.url, 500), platform: str(raw.platform, 20), title: str(raw.title, 200), uploader: str(raw.uploader, 100), durationSec: Number(raw.durationSec) || 0, caption: str(raw.caption, 2000),
    language: str(raw.language, 40), topic: str(raw.topic, 300), hook: str(raw.hook, 400), summary: str(raw.summary, 1200),
    structure: list(raw.structure), keyPoints: list(raw.keyPoints), onScreenText: list(raw.onScreenText), visualStyle: str(raw.visualStyle, 300), transcript: str(raw.transcript, 6000),
  };
}
