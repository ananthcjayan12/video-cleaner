import { createHash, createHmac } from 'node:crypto';
import { createReadStream, promises as fs } from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';

/**
 * Media storage and cleanup (owner, 2026-12-14). Oracle's disk was 87% full with no cleanup and no backup.
 *
 * - R2 bucket practireel-media (S3 API, key in ~/.video-cleaner/r2.json, made by the owner in Cloudflare):
 *     reels/<account>/<reel>/…  the finished reel after it is posted; R2 deletes it after 14 days (lifecycle rule)
 *     backup/<date>/…           accounts and settings every night; R2 deletes them after 14 days
 *     library/…                 brand files, the clip library, sample photos: kept for good (changed files only)
 *     work/<account>/<reel>/…   (owner 2026-12-19: "we should be able to use this media from R2 if needed") every file
 *                               the cleanup deletes, copied first and kept for good: videos, voice, the AI face clips,
 *                               pictures and the source recording (uploads/… as _uploads/<name>). Frame folders and Codex
 *                               scratch are not kept (they are made again). Editing or remaking a cleaned reel brings
 *                               them back first (index.ts bringBackReelMedia); project.r2Work lists them.
 * - A reel's videos stay on Oracle until it is posted (redo, music changes and trimming need them). A day after it is
 *   posted, the finished reel goes to R2 and every video and voice file of the reel is deleted on Oracle (its small
 *   files stay: the reel still shows in the lists). A reel never posted: a phone notice after 14 days, its videos
 *   deleted 2 days later unless someone taps "Keep".
 */

export type R2Config = { accountId: string; accessKeyId: string; secretAccessKey: string; bucket: string };

export async function loadR2(configDir: string): Promise<R2Config | null> {
  const raw = await fs.readFile(path.join(configDir, 'r2.json'), 'utf8').then((text) => JSON.parse(text) as Partial<R2Config>, () => null);
  if (!raw?.accountId || !raw.accessKeyId || !raw.secretAccessKey) return null;
  return { accountId: raw.accountId, accessKeyId: raw.accessKeyId, secretAccessKey: raw.secretAccessKey, bucket: raw.bucket || 'practireel-media' };
}

// ---------------------------------------------------------------- AWS Signature V4 (what R2's S3 API checks)
const sha256 = (data: string | Buffer) => createHash('sha256').update(data).digest('hex');
const hmac = (key: string | Buffer, data: string) => createHmac('sha256', key).update(data).digest();
/** S3 path encoding: every byte but A-Z a-z 0-9 - _ . ~ and "/" (between key parts) is percent-encoded. */
export const encodeKey = (key: string) => key.split('/').map((part) => encodeURIComponent(part).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)).join('/');
const amzDate = (now: Date) => now.toISOString().replace(/[:-]|\.\d{3}/g, '');

function signingKey(secret: string, day: string, region: string) {
  return hmac(hmac(hmac(hmac(`AWS4${secret}`, day), region), 's3'), 'aws4_request');
}

/** Signs one request; returns the URL and headers to send. Query-signed (presigned) when expiresSeconds is given. */
export function signR2(config: R2Config, request: { method: string; key: string; query?: Record<string, string>; headers?: Record<string, string>; payloadHash?: string; expiresSeconds?: number; now?: Date;
  /** Tests only: Amazon's example host (virtual-hosted bucket) and region. */
  endpoint?: { host: string; region: string; bucketInPath: boolean } }) {
  const now = request.now ?? new Date(); const stamp = amzDate(now); const day = stamp.slice(0, 8);
  const endpoint = request.endpoint ?? { host: `${config.accountId}.r2.cloudflarestorage.com`, region: 'auto', bucketInPath: true };
  const host = endpoint.host;
  const canonicalPath = endpoint.bucketInPath ? `/${config.bucket}/${encodeKey(request.key)}` : `/${encodeKey(request.key)}`;
  const scope = `${day}/${endpoint.region}/s3/aws4_request`;
  const headers: Record<string, string> = { host, ...Object.fromEntries(Object.entries(request.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v])) };
  const payloadHash = request.payloadHash ?? 'UNSIGNED-PAYLOAD';
  const query: Record<string, string> = { ...(request.query ?? {}) };
  if (request.expiresSeconds) Object.assign(query, { 'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': `${config.accessKeyId}/${scope}`, 'X-Amz-Date': stamp, 'X-Amz-Expires': String(request.expiresSeconds), 'X-Amz-SignedHeaders': 'host' });
  else Object.assign(headers, { 'x-amz-date': stamp, 'x-amz-content-sha256': payloadHash });
  const signed = request.expiresSeconds ? ['host'] : Object.keys(headers).sort();
  const enc = (value: string) => encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  const canonicalQuery = Object.keys(query).sort().map((k) => `${enc(k)}=${enc(query[k])}`).join('&');
  const canonical = [request.method, canonicalPath, canonicalQuery, signed.map((k) => `${k}:${headers[k].trim()}`).join('\n') + '\n', signed.join(';'), request.expiresSeconds ? 'UNSIGNED-PAYLOAD' : payloadHash].join('\n');
  const toSign = ['AWS4-HMAC-SHA256', stamp, scope, sha256(canonical)].join('\n');
  const signature = createHmac('sha256', signingKey(config.secretAccessKey, day, endpoint.region)).update(toSign).digest('hex');
  const url = `https://${host}${canonicalPath}`;
  if (request.expiresSeconds) return { url: `${url}?${canonicalQuery}&X-Amz-Signature=${signature}`, headers: {} as Record<string, string> };
  delete headers.host;
  return { url: canonicalQuery ? `${url}?${canonicalQuery}` : url, headers: { ...headers, authorization: `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${scope}, SignedHeaders=${signed.join(';')}, Signature=${signature}` } };
}

/** Uploads a file (streamed; R2 takes up to 5 GB in one PUT). */
export async function putFile(config: R2Config, key: string, file: string, contentType = guessType(file)) {
  const stat = await fs.stat(file);
  const { url, headers } = signR2(config, { method: 'PUT', key, headers: { 'content-type': contentType, 'content-length': String(stat.size) } });
  const response = await fetch(url, { method: 'PUT', headers, body: Readable.toWeb(createReadStream(file)) as unknown as BodyInit, duplex: 'half' } as RequestInit & { duplex: 'half' });
  if (!response.ok) throw new Error(`R2 upload of ${key} failed: ${response.status} ${(await response.text()).slice(0, 300)}`);
  return { key, size: stat.size };
}
export async function putText(config: R2Config, key: string, text: string, contentType = 'application/json') {
  const body = Buffer.from(text);
  const { url, headers } = signR2(config, { method: 'PUT', key, headers: { 'content-type': contentType }, payloadHash: sha256(body) });
  const response = await fetch(url, { method: 'PUT', headers, body });
  if (!response.ok) throw new Error(`R2 upload of ${key} failed: ${response.status} ${(await response.text()).slice(0, 300)}`);
}
/** True when the object is there (and its size, when expected, matches). */
export async function hasObject(config: R2Config, key: string, size?: number) {
  const { url, headers } = signR2(config, { method: 'HEAD', key });
  // identity (2026-12-23): R2 answers a text or JSON file gzipped, without content-length, so the size check failed for
  // every reel holding a .txt or .json, nothing was cleaned up, and the disk filled (ENOSPC on a render)
  const response = await fetch(url, { method: 'HEAD', headers: { ...headers, 'accept-encoding': 'identity' } });
  if (response.status === 404) return false;
  if (!response.ok) throw new Error(`R2 check of ${key} failed: ${response.status}`);
  return size === undefined || Number(response.headers.get('content-length')) === size;
}
/** A private link to the object that works for a while (the phone plays and saves the reel from it). */
export const linkFor = (config: R2Config, key: string, seconds = 3600) => signR2(config, { method: 'GET', key, expiresSeconds: seconds }).url;

export function guessType(file: string) {
  const ext = path.extname(file).toLowerCase();
  return ({ '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.pdf': 'application/pdf', '.txt': 'text/plain' } as Record<string, string>)[ext] ?? 'application/octet-stream';
}

// ---------------------------------------------------------------- what goes when
const DAY = 86_400_000;
/** A posted reel keeps its videos on Oracle this long (a wrong "posted" tap can still be undone; a YouTube post after). */
export const POSTED_GRACE_DAYS = 1;
/** A reel never posted: a notice after 14 days, its videos deleted 2 days after the notice unless kept. */
export const UNPOSTED_DAYS = 14; export const NOTICE_DAYS = 2;
/** Videos, voice tracks and frame folders: what a reel's cleanup deletes. Since 2026-12-19 (owner: "make this deletion a
 *  routine, we already have everything in R2") also its picture folders: the Codex scratch folders, the AI reel's
 *  pictures and the archived picture library. A cleaned reel cannot be made again, so nothing reads them any more;
 *  covers, thumbnails, the reel's other pictures and all JSON stay. */
export const MEDIA_FILE = /\.(mp4|mov|m4v|webm|mkv|avi|wav|m4a|aac|mp3|flac|ogg)$/i;
export const MEDIA_DIR = /^(shots|camera-cut|hybrid-parts|hybrid-talking|broll-clips|captions-glass-frames|motion-layer-frames|render-checkpoints|codex-work|hybrid-broll|picture-library)$/;

/** Made again whenever needed (rendered frames, Codex scratch): deleted, never copied to R2. */
export const SCRATCH_DIR = /^(captions-glass-frames|motion-layer-frames|render-checkpoints|codex-work)$/;
/** A reel brought back from R2 is not cleaned again for this long (time to edit or remake it). */
export const RESTORED_GRACE_DAYS = 3;

/**
 * Disk pressure (owner 2026-12-23: "find the main cause of storage filling every day"). About 4 in 10 reels made are
 * never posted (test batches, the English copies, skipped or failed slots), each ~250 MB, and the 14 + 2 day wait for
 * them alone needs more room than Oracle's 48 GB disk has. So when free space falls under LOW_FREE_BYTES, unposted
 * reels with no posting slot ahead of them, made at least PRESSURE_MIN_DAYS ago and untouched for a day, are cleaned
 * at once (oldest first, copied to R2 first like any cleanup, so editing or posting brings them back) until
 * TARGET_FREE_BYTES is free. "Keep" still protects a reel. Below ALERT_FREE_BYTES after that, the owner hears.
 */
export const LOW_FREE_BYTES = 10 * 2 ** 30; export const TARGET_FREE_BYTES = 15 * 2 ** 30; export const ALERT_FREE_BYTES = 5 * 2 ** 30;
export const PRESSURE_MIN_DAYS = 2;

export type CleanupState = { postedAt?: string; createdAt: string; finishedAt?: number; mediaCleanedAt?: string; cleanupNoticeAt?: string; keepMedia?: boolean; busy?: boolean; mediaRestoredAt?: string;
  /** the disk is short of space (see LOW_FREE_BYTES) */ pressure?: boolean; /** waits in the posting queue for a slot */ queued?: boolean; updatedAt?: string };
export type CleanupStep = 'none' | 'posted' | 'notice' | 'remove-unposted';
export function cleanupStep(reel: CleanupState, now = Date.now()): CleanupStep {
  if (reel.mediaCleanedAt || reel.keepMedia || reel.busy) return 'none';
  if (reel.mediaRestoredAt && now - Date.parse(reel.mediaRestoredAt) < RESTORED_GRACE_DAYS * DAY) return 'none';
  if (reel.postedAt) return now - Date.parse(reel.postedAt) >= POSTED_GRACE_DAYS * DAY ? 'posted' : 'none';
  const madeAt = Math.max(Date.parse(reel.createdAt) || 0, reel.finishedAt ?? 0);
  if (reel.pressure && !reel.queued && now - madeAt >= PRESSURE_MIN_DAYS * DAY && now - (Date.parse(reel.updatedAt ?? '') || 0) >= DAY) return 'remove-unposted';
  if (now - madeAt < UNPOSTED_DAYS * DAY) return 'none';
  if (!reel.cleanupNoticeAt) return 'notice';
  return now - Date.parse(reel.cleanupNoticeAt) >= NOTICE_DAYS * DAY ? 'remove-unposted' : 'none';
}

/** Deletes the reel's videos inside its folder; returns how many bytes were freed. Pictures, JSON and text stay. */
export async function removeReelMedia(workDir: string, extra: string[] = []) {
  let freed = 0;
  const walk = async (dir: string) => {
    for (const entry of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (MEDIA_DIR.test(entry.name)) { freed += await sizeOf(full); await fs.rm(full, { recursive: true, force: true }); }
        else await walk(full);
      } else if (MEDIA_FILE.test(entry.name)) { freed += (await fs.stat(full).catch(() => null))?.size ?? 0; await fs.rm(full, { force: true }); }
    }
  };
  await walk(workDir);
  for (const file of extra) { const stat = await fs.stat(file).catch(() => null); if (stat?.isFile()) { freed += stat.size; await fs.rm(file, { force: true }); } }
  return freed;
}
/** The files the cleanup would delete that are worth keeping in R2: [absolute path, name under work/<account>/<reel>/]. */
export async function reelMediaToKeep(workDir: string, extra: string[] = []): Promise<Array<[string, string]>> {
  const out: Array<[string, string]> = [];
  const walk = async (dir: string, kept: boolean) => {
    for (const entry of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) { if (!SCRATCH_DIR.test(entry.name)) await walk(full, kept || MEDIA_DIR.test(entry.name)); }
      else if (entry.isFile() && (kept || MEDIA_FILE.test(entry.name))) out.push([full, path.relative(workDir, full).split(path.sep).join('/')]);
    }
  };
  await walk(workDir, false);
  for (const file of extra) if ((await fs.stat(file).catch(() => null))?.isFile()) out.push([file, `_uploads/${path.basename(file)}`]);
  return out;
}
/** Downloads an object to a file (streamed, through a .part file). */
export async function getFile(config: R2Config, key: string, file: string) {
  const { url, headers } = signR2(config, { method: 'GET', key });
  const response = await fetch(url, { headers });
  if (!response.ok || !response.body) throw new Error(`R2 download of ${key} failed: ${response.status}`);
  await fs.mkdir(path.dirname(file), { recursive: true });
  const part = `${file}.r2part`;
  await fs.writeFile(part, Readable.fromWeb(response.body as import('node:stream/web').ReadableStream));
  await fs.rename(part, file);
}
async function sizeOf(target: string): Promise<number> {
  const stat = await fs.stat(target).catch(() => null); if (!stat) return 0; if (stat.isFile()) return stat.size;
  let total = 0; for (const name of await fs.readdir(target).catch(() => [] as string[])) total += await sizeOf(path.join(target, name)); return total;
}

// ---------------------------------------------------------------- nightly backup
/** Settings files that are secrets: never copied (they are small and made again on a new server). */
const SECRET = /^(r2\.json|auth\.json|login-passwords\.key|deploy-hook-secret|mentor-token|vapid\.json|share-keys\.json|push\.json)$/;
/** Every night: the small settings and account files into backup/<date>/ (kept 14 days by R2), and the brand files,
 *  clip library and sample photos into library/ (changed files only; kept for good). */
export async function nightlyBackup(config: R2Config, options: { configDir: string; day: string; log?: (line: string) => void }) {
  const log = options.log ?? (() => undefined);
  let settings = 0;
  for (const entry of await fs.readdir(options.configDir, { withFileTypes: true })) {
    if (!entry.isFile() || SECRET.test(entry.name) || !/\.(json|jsonl)$/.test(entry.name) || /\.bak|\.tmp/.test(entry.name)) continue;
    await putFile(config, `backup/${options.day}/${entry.name}`, path.join(options.configDir, entry.name)); settings += 1;
  }
  for (const folder of ['stick-studio']) settings += await uploadTree(config, path.join(options.configDir, folder), `backup/${options.day}/${folder}`, /\.(json|jsonl|txt|md)$/i);
  // library/: only what changed since the last night (size and time), listed in library-sync.json.
  const indexFile = path.join(options.configDir, 'library-sync.json');
  const index = JSON.parse(await fs.readFile(indexFile, 'utf8').catch(() => '{}')) as Record<string, string>;
  let library = 0;
  for (const folder of ['brands', 'clip-scenes', 'looks']) {
    const root = path.join(options.configDir, folder);
    for (const file of await listFiles(root)) {
      const stat = await fs.stat(file).catch(() => null); if (!stat) continue;
      const rel = path.relative(options.configDir, file).split(path.sep).join('/'); const mark = `${stat.size}:${Math.floor(stat.mtimeMs)}`;
      if (index[rel] === mark || /(^|\/)(work|codex-work|\.git)(\/|$)|\.(part|tmp)$/.test(rel)) continue;
      await putFile(config, `library/${rel}`, file); index[rel] = mark; library += 1;
      if (library % 50 === 0) await fs.writeFile(indexFile, JSON.stringify(index)); // progress survives a restart
    }
  }
  await fs.writeFile(indexFile, JSON.stringify(index));
  log(`backup ${options.day}: ${settings} settings files, ${library} library files`);
  return { settings, library };
}
async function uploadTree(config: R2Config, root: string, prefix: string, only: RegExp) {
  let count = 0;
  for (const file of await listFiles(root)) if (only.test(file)) { await putFile(config, `${prefix}/${path.relative(root, file).split(path.sep).join('/')}`, file); count += 1; }
  return count;
}
async function listFiles(root: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await fs.readdir(root, { withFileTypes: true }).catch(() => [])) {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) out.push(...await listFiles(full)); else if (entry.isFile()) out.push(full);
  }
  return out;
}
