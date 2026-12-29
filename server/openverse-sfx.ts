import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { atomicWriteJson } from './project-store.js';

export type OpenverseSfxEntry = {
  id: string;
  title: string;
  query: string;
  file: string;
  source: string;
  license: string;
  licenseVersion?: string;
  creator?: string;
  attribution: string;
  foreignUrl?: string;
  duration: number;
  peakTime: number;
  peakDb: number;
  loudnessDb: number;
  cachedAt: string;
};

type CacheIndex = {
  version: 1;
  queries: Record<string, string>; // normalized query -> entry id
  entries: Record<string, OpenverseSfxEntry>;
};

const CACHE_DIR = path.resolve('assets/sfx-cache');
const INDEX_PATH = path.join(CACHE_DIR, 'index.json');
const OPENVERSE_API = 'https://api.openverse.org/v1/audio/';
const OPENVERSE_TOKEN_API = 'https://api.openverse.org/v1/auth_tokens/token/';

let openverseToken: { value: string; expiresAt: number } | null = null;
/**
 * The free Openverse account (10,000 searches a day instead of 10). Its key is in ~/.video-cleaner/openverse.json
 * { client_id, client_secret }. No file, or a refused key: '' and the search goes on without an account.
 */
export async function openverseAccessToken(keyFile = path.join(os.homedir(), '.video-cleaner/openverse.json'), now = Date.now()): Promise<string> {
  if (openverseToken && openverseToken.expiresAt > now) return openverseToken.value;
  openverseToken = null;
  try {
    const key = JSON.parse(await fs.readFile(keyFile, 'utf8')) as { client_id?: string; client_secret?: string };
    if (!key.client_id || !key.client_secret) return '';
    const response = await fetch(OPENVERSE_TOKEN_API, {
      method: 'POST',
      body: new URLSearchParams({ grant_type: 'client_credentials', client_id: key.client_id, client_secret: key.client_secret }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return '';
    const body = await response.json() as { access_token?: string; expires_in?: number };
    if (!body.access_token) return '';
    openverseToken = { value: body.access_token, expiresAt: now + Math.max(0, (body.expires_in ?? 3600) - 300) * 1000 };
    return openverseToken.value;
  } catch {
    return '';
  }
}

function normalizeQuery(query: string) {
  return query.toLowerCase().replace(/[^a-z0-9\s]+/g, ' ').replace(/\s+/g, ' ').trim();
}

async function loadIndex(): Promise<CacheIndex> {
  try {
    const parsed = JSON.parse(await fs.readFile(INDEX_PATH, 'utf8')) as CacheIndex;
    if (parsed && parsed.version === 1 && parsed.entries && parsed.queries) return parsed;
  } catch { /* fresh cache */ }
  return { version: 1, queries: {}, entries: {} };
}

async function saveIndex(index: CacheIndex) {
  await fs.mkdir(CACHE_DIR, { recursive: true });
  await atomicWriteJson(INDEX_PATH, index);
}

/** The start time of the loudest block in FFmpeg's astats/ametadata log (pts_time:… then …RMS_level=…), or null. */
export function loudestMoment(log: string): number | null {
  let time = 0; let best = -Infinity; let at: number | null = null;
  for (const line of log.split(/\r?\n|\r/)) {
    const t = line.match(/pts_time:([\d.]+)/); if (t) time = Number(t[1]);
    const r = line.match(/RMS_level=(-?[\d.]+)/);
    if (r && Number(r[1]) > best) { best = Number(r[1]); at = time; }
  }
  return at;
}
/** Measure duration, RMS loudness, peak dB, and peak timestamp (measured for takes over 2.5 s) using FFmpeg. */
export async function analyzeAudioClip(
  filePath: string,
  runFfmpeg: (args: string[]) => Promise<{ stdout: string; stderr: string }>,
): Promise<{ duration: number; peakTime: number; peakDb: number; loudnessDb: number }> {
  let duration = 1.0;
  let peakDb = -3;
  let loudnessDb = -18;
  let peakTime = 0.08;
  try {
    const { stderr } = await runFfmpeg([
      '-hide_banner', '-i', filePath,
      '-af', 'volumedetect',
      '-f', 'null', '-',
    ]);
    const durMatch = [...stderr.matchAll(/time=(\d+):(\d+):([\d.]+)/g)].at(-1);
    if (durMatch) duration = Math.max(0.05, Number(durMatch[1]) * 3600 + Number(durMatch[2]) * 60 + Number(durMatch[3]));
    const maxMatch = stderr.match(/max_volume:\s*(-?[\d.]+)\s*dB/i);
    const meanMatch = stderr.match(/mean_volume:\s*(-?[\d.]+)\s*dB/i);
    if (maxMatch && Number.isFinite(Number(maxMatch[1]))) peakDb = Number(maxMatch[1]);
    if (meanMatch && Number.isFinite(Number(meanMatch[1]))) loudnessDb = Number(meanMatch[1]);
    // Short UI/foley one-shots generally peak right near the transient; risers peak later.
    peakTime = duration <= 0.6 ? Math.min(0.06, duration * 0.2) : Math.min(0.18, duration * 0.15);
    // A longer take (a bucket dropped into a well, 45 s): find its loudest 0.1 s, so the reel plays the moment itself
    // and not the quiet start (2026-12-08: the peak was assumed at 0.18 s for every clip).
    if (duration > 2.5) {
      const loud = await runFfmpeg(['-hide_banner', '-i', filePath, '-af', 'aresample=22050,asetnsamples=2205,astats=metadata=1:reset=1,ametadata=mode=print:key=lavfi.astats.Overall.RMS_level', '-f', 'null', '-']);
      const found = loudestMoment(loud.stderr);
      if (found !== null) peakTime = Math.min(found + 0.05, duration);
    }
  } catch { /* keep safe defaults */ }
  return {
    duration: Math.round(duration * 1000) / 1000,
    peakTime: Math.round(peakTime * 1000) / 1000,
    peakDb: Math.round(peakDb * 10) / 10,
    loudnessDb: Math.round(loudnessDb * 10) / 10,
  };
}

export type OpenverseAudioResult = {
  id?: string;
  title?: string;
  url?: string;
  audio_set?: { title?: string };
  duration?: number; // milliseconds in Openverse API
  source?: string;
  license?: string;
  license_version?: string;
  creator?: string;
  attribution?: string;
  foreign_landing_url?: string;
  filetype?: string;
  tags?: Array<{ name?: string }>;
};

/**
 * Search Openverse for a short, commercially usable sound effect (CC0 / CC-BY / PDM from Freesound),
 * download it into `assets/sfx-cache/`, measure its loudness/peak with FFmpeg, and cache metadata.
 * Returns null gracefully when offline, rate-limited, or when no suitable short SFX is found.
 */
/** The phrase, then shorter forms of it (first two words, last two words, the first word when it is long). */
export function openverseQueryVariants(query: string): string[] {
  const words = query.split(/\s+/).filter(Boolean);
  const forms = [words.join(' ')];
  if (words.length > 2) forms.push(words.slice(0, 2).join(' '), words.slice(-2).join(' '));
  if (words.length > 1 && words[0].length >= 5) forms.push(words[0]);
  return [...new Set(forms)];
}
/** How many of the search words a result's title and tags contain ("well water bucket" must not pick "sipping a coffee"). */
function matchScore(item: OpenverseAudioResult, words: string[]) {
  const hay = `${item.title ?? ''} ${(item.tags ?? []).map((t) => t.name ?? '').join(' ')}`.toLowerCase();
  return words.filter((w) => hay.includes(w.length > 4 ? w.slice(0, -1) : w)).length; // "pouring" ~ "pour", "squeeze" ~ "squeez"
}
/**
 * Usable results for `query`: those naming at least one search word, the best match first; among equal matches a clip
 * under maxMs before a longer take (up to 60 s: only ~2.5 s around its peak is used), then free licences, then Openverse's order.
 */
export function pickOpenverseCandidates(results: OpenverseAudioResult[], maxMs: number, query = ''): OpenverseAudioResult[] {
  const words = query.toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
  return results
    .map((item, order) => ({ item, order, score: words.length ? matchScore(item, words) : 1 }))
    .filter(({ item, score }) => item.id && item.url && score > 0 && (item.duration ?? 0) <= 60_000)
    .sort((a, b) => b.score - a.score
      || Number((a.item.duration ?? 0) > maxMs) - Number((b.item.duration ?? 0) > maxMs)
      || Number(!['cc0', 'pdm'].includes(a.item.license ?? '')) - Number(!['cc0', 'pdm'].includes(b.item.license ?? ''))
      || a.order - b.order)
    .map(({ item }) => item);
}
async function searchOpenverse(q: string, base: URLSearchParams): Promise<OpenverseAudioResult[] | null> {
  const params = new URLSearchParams(base); params.set('q', q);
  try {
    const token = await openverseAccessToken();
    const response = await fetch(`${OPENVERSE_API}?${params.toString()}`, {
      headers: { Accept: 'application/json', 'User-Agent': 'video-cleaner-stick-reel/2.0', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return null;
    const body = await response.json() as { results?: OpenverseAudioResult[] };
    return Array.isArray(body.results) ? body.results : [];
  } catch {
    return null;
  }
}

export async function resolveOpenverseSfx(
  query: string,
  options: {
    commercialOnly?: boolean;
    maxDurationSec?: number;
    runFfmpeg?: (args: string[]) => Promise<{ stdout: string; stderr: string }>;
  } = {},
): Promise<{ path: string; entry: OpenverseSfxEntry } | null> {
  const clean = normalizeQuery(query);
  if (!clean) return null;

  const index = await loadIndex();
  const cachedId = index.queries[clean];
  if (cachedId && index.entries[cachedId]) {
    const entry = index.entries[cachedId];
    const cachedFile = path.join(CACHE_DIR, entry.file);
    if (await fs.stat(cachedFile).then(s => s.isFile() && s.size > 500).catch(() => false)) {
      return { path: cachedFile, entry };
    }
  }

  const maxMs = Math.round((options.maxDurationSec ?? 5) * 1000);
  const params = new URLSearchParams({
    source: 'freesound',
    license: options.commercialOnly ? 'cc0,pdm' : 'cc0,by,pdm',
    page_size: '20',
  });

  // Foley on Freesound is mostly 5-30 s takes (2026-12-08: 3 of Pooja's 4 water/toothpaste sounds were all longer
  // than 5 s and were dropped). Short clips first; else a take up to 30 s (only ~2.5 s around its peak is used).
  // A phrase with no results is tried again with fewer words ("toothpaste tube squeeze" -> "toothpaste tube", "tube squeeze").
  let candidates: OpenverseAudioResult[] = [];
  for (const q of openverseQueryVariants(clean)) {
    const results = await searchOpenverse(q, params);
    if (results === null) return null; // offline or refused: do not hammer the API
    candidates = pickOpenverseCandidates(results, maxMs, clean);
    if (candidates.length) break;
  }

  const pick = candidates[0];
  if (!pick || !pick.id || !pick.url) return null;

  const ext = pick.filetype && /^[a-z0-9]{2,5}$/i.test(pick.filetype) ? `.${pick.filetype.toLowerCase()}` : '.mp3';
  const safeId = pick.id.replace(/[^a-z0-9_-]+/gi, '').slice(0, 48) || createHash('sha1').update(pick.url).digest('hex').slice(0, 16);
  const fileName = `ov-${safeId}${ext}`;
  const targetPath = path.join(CACHE_DIR, fileName);

  await fs.mkdir(CACHE_DIR, { recursive: true });
  try {
    const audioRes = await fetch(pick.url, {
      headers: { 'User-Agent': 'video-cleaner-stick-reel/2.0' },
      signal: AbortSignal.timeout(15_000),
    });
    if (!audioRes.ok) return null;
    const buffer = Buffer.from(await audioRes.arrayBuffer());
    if (buffer.length < 500 || buffer.length > 8_000_000) return null;
    await fs.writeFile(targetPath, buffer);
  } catch {
    return null;
  }

  const metrics = options.runFfmpeg
    ? await analyzeAudioClip(targetPath, options.runFfmpeg)
    : { duration: (pick.duration ?? 1000) / 1000, peakTime: 0.08, peakDb: -3, loudnessDb: -18 };

  const attribution = (pick.attribution || `"${pick.title || clean}" by ${pick.creator || 'Unknown'} (${String(pick.license || 'cc0').toUpperCase()}) via Openverse / ${pick.source || 'freesound'}${pick.foreign_landing_url ? ` — ${pick.foreign_landing_url}` : ''}`).trim();

  const entry: OpenverseSfxEntry = {
    id: safeId,
    title: String(pick.title || clean).slice(0, 120),
    query: clean,
    file: fileName,
    source: String(pick.source || 'freesound'),
    license: String(pick.license || 'cc0'),
    licenseVersion: pick.license_version,
    creator: pick.creator,
    attribution,
    foreignUrl: pick.foreign_landing_url,
    ...metrics,
    cachedAt: new Date().toISOString(),
  };

  index.entries[safeId] = entry;
  index.queries[clean] = safeId;
  await saveIndex(index);

  return { path: targetPath, entry };
}

export function formatSfxCredits(entries: OpenverseSfxEntry[]): string {
  const unique = new Map<string, OpenverseSfxEntry>();
  for (const entry of entries) unique.set(entry.id, entry);
  if (!unique.size) return '';
  const lines = [
    'Audio & Sound Effects Credits (Openverse)',
    '=========================================',
    '',
    ...[...unique.values()].map(entry => `- ${entry.attribution}`),
    '',
  ];
  return lines.join('\n');
}
