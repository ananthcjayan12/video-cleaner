/**
 * Share a reel from the phone (iPhone shortcut "Make a PractiReel"): POST /api/share with `Authorization: Bearer <share
 * key>` and the shared link. The script is written by itself ("thinking lane": at most 2 at a time, no reel credit) and
 * waits as a ready script ("Script to check") with a phone notification. Only approved scripts use the render computers.
 *
 * Keys: ~/.video-cleaner/share-keys.json (mode 600), one per login and account, stored as a hash (shown once).
 * Shares: <stick-studio>/shares/<id>.json, so a restart carries on with the ones still waiting.
 */
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';

export type ShareKey = { id: string; hash: string; username: string; role: 'admin' | 'member'; account: string; createdAt: string; lastUsedAt?: string };
export type ShareState = 'waiting' | 'reading' | 'writing' | 'done' | 'failed';
export type Share = {
  id: string; account: string; username: string; role: 'admin' | 'member'; input: string; notes?: string;
  state: ShareState; stage?: string; error?: string; readyId?: string; title?: string; createdAt: string; finishedAt?: string;
  /** The reel as read, kept so a retry after an AI usage limit does not read it again. */
  source?: unknown; attempts?: number; retryAt?: string;
};

/** Shares one key may send in 24 hours (a stuck shortcut must not fill the line). */
export const SHARES_PER_DAY = 40;
/** Reels read and written at the same time. */
export const THINKING_AT_ONCE = 2;

const hashKey = (key: string) => createHash('sha256').update(key).digest('hex');

async function writePrivate(file: string, value: unknown) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.${randomBytes(3).toString('hex')}.tmp`;
  await fs.writeFile(temp, JSON.stringify(value, null, 2), { mode: 0o600 }); await fs.rename(temp, file);
}

// ---- Keys
export async function loadShareKeys(file: string): Promise<ShareKey[]> {
  const raw = await fs.readFile(file, 'utf8').then((text) => JSON.parse(text) as { keys?: unknown }).catch(() => ({ keys: [] }));
  return Array.isArray(raw.keys) ? (raw.keys as ShareKey[]).filter((key) => key && typeof key.hash === 'string' && typeof key.username === 'string') : [];
}
/** A new key for this login and account; it replaces the old one (an old shortcut stops working). */
export async function createShareKey(file: string, owner: { username: string; role: 'admin' | 'member'; account: string }) {
  const key = `prs_${randomBytes(24).toString('base64url')}`;
  const keys = (await loadShareKeys(file)).filter((item) => !(item.username === owner.username && item.account === owner.account));
  const record: ShareKey = { id: randomUUID(), hash: hashKey(key), ...owner, createdAt: new Date().toISOString() };
  await writePrivate(file, { keys: [...keys, record] });
  return { key, record };
}
export async function shareKeyFor(file: string, username: string, account: string) {
  return (await loadShareKeys(file)).find((item) => item.username === username && item.account === account) ?? null;
}
/** The key a request carries (Authorization: Bearer prs_…), or null. Marks it as used. */
export async function findShareKey(file: string, header: string | undefined) {
  const token = (header ?? '').replace(/^Bearer\s+/i, '').trim();
  if (!/^prs_[\w-]{20,64}$/.test(token)) return null;
  const keys = await loadShareKeys(file); const found = keys.find((item) => item.hash === hashKey(token));
  if (!found) return null;
  found.lastUsedAt = new Date().toISOString(); await writePrivate(file, { keys }).catch(() => undefined);
  return found;
}

// ---- What was shared
/** The shortcut sends JSON {text, notes}, or the link as plain text. A list (several items shared) is joined. */
export function sharedText(body: unknown): { text: string; notes?: string } {
  const flat = (value: unknown): string => Array.isArray(value) ? value.map(flat).filter(Boolean).join('\n') : typeof value === 'string' ? value : value == null ? '' : String(value);
  if (typeof body === 'string') return { text: body.trim().slice(0, 4000) };
  const input = (body ?? {}) as { text?: unknown; url?: unknown; input?: unknown; notes?: unknown };
  const text = flat(input.text ?? input.url ?? input.input).trim().slice(0, 4000);
  const notes = flat(input.notes).trim().slice(0, 1500);
  return { text, ...(notes ? { notes } : {}) };
}
/** The first web link in the shared text, or '' when it is only words (an idea). */
export const firstLink = (text: string) => /https?:\/\/\S+/i.exec(text)?.[0].replace(/[),.;!?'"]+$/, '') ?? '';

/** The one line the shortcut shows ("Show Result"). */
export function shareReply(options: { isLink: boolean; ahead: number; notifications: boolean; note?: boolean }) {
  const what = `Got it! Writing your script from ${options.isLink ? 'this reel' : 'your idea'}${options.note ? ', with your note' : ''}.`;
  const when = options.ahead > 0 ? ` ${options.ahead} ${options.ahead === 1 ? 'share is' : 'shares are'} ahead of it, so give it a few minutes.` : ' It takes about 2 minutes.';
  const ping = options.notifications ? " We'll tell you when it's ready to check." : ' Open PractiReel to check it (turn on notifications in the app to get a ping).';
  return `${what}${when}${ping}`;
}

// ---- Shares on disk
export const shareFile = (dir: string, id: string) => path.join(dir, `${id.replace(/[^\w-]/g, '')}.json`);
export async function saveShare(dir: string, share: Share) { await writePrivate(shareFile(dir, share.id), share); }
export async function loadShares(dir: string): Promise<Share[]> {
  const names = await fs.readdir(dir).catch(() => [] as string[]);
  const all = await Promise.all(names.filter((name) => /^[\w-]{1,64}\.json$/.test(name)).map((name) => fs.readFile(path.join(dir, name), 'utf8').then((text) => JSON.parse(text) as Share, () => null)));
  return all.filter((item): item is Share => Boolean(item?.id && item.account)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
/** Finished shares are kept a week (for the owner to look at), then removed. */
export async function sweepShares(dir: string, now = Date.now()) {
  for (const share of await loadShares(dir)) if ((share.state === 'done' || share.state === 'failed') && now - Date.parse(share.finishedAt ?? share.createdAt) > 7 * 86_400_000) await fs.rm(shareFile(dir, share.id), { force: true });
}
export const sharesToday = (shares: Share[], username: string, account: string, now = Date.now()) =>
  shares.filter((share) => share.username === username && share.account === account && now - Date.parse(share.createdAt) < 86_400_000).length;

/** The thinking lane: runs shares in the order they came, a few at a time. */
export class ThinkingLane {
  private waiting: Array<() => Promise<void>> = []; private running = 0;
  constructor(private readonly limit = THINKING_AT_ONCE) {}
  /** How many are ahead of a share added now. */
  ahead() { return this.running >= this.limit ? this.running + this.waiting.length : 0; }
  add(work: () => Promise<void>) { this.waiting.push(work); this.pump(); }
  private pump() {
    while (this.running < this.limit && this.waiting.length) {
      const work = this.waiting.shift()!; this.running += 1;
      void work().catch(() => undefined).finally(() => { this.running -= 1; this.pump(); });
    }
  }
}

/** The script writer's account hit its usage limit ("You've hit your 5-hour limit · resets 9:10pm (UTC)"). */
export const isUsageLimit = (message: string) => /hit your .{0,40}limit|usage limit|rate.?limit|resets \d{1,2}(:\d{2})?\s*[ap]m/i.test(message);
/** When to try again after a usage limit: a minute after the reset it names (UTC), else in 15 minutes. */
export function retryTime(message: string, now = Date.now()) {
  const match = /resets\s+(\d{1,2})(?::(\d{2}))?\s*([ap]m)\s*\(UTC\)/i.exec(message);
  if (!match) return now + 15 * 60_000;
  const hour = (Number(match[1]) % 12) + (match[3]!.toLowerCase() === 'pm' ? 12 : 0);
  const at = new Date(now); at.setUTCHours(hour, Number(match[2] ?? 0) + 1, 0, 0);
  if (at.getTime() <= now) at.setUTCDate(at.getUTCDate() + 1);
  return Math.min(at.getTime(), now + 6 * 3600_000);
}
/** What the phone shows for a share that did not work (the full error stays in the server log). */
export function shareProblem(message: string, isLink: boolean) {
  if (isLink && /yt-dlp|download|private|login|sign in|unavailable|not found|404|403|cookies/i.test(message)) return "Instagram wouldn't let us read it. Upload the video instead.";
  if (/gemini/i.test(message)) return "We couldn't watch the reel. Try again, or upload the video.";
  return isLink ? 'Something went wrong. Try it again in the app.' : 'Something went wrong writing it. Try again in the app.';
}
