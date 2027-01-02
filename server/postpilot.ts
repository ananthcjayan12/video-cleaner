import { promises as fs } from 'node:fs';
import path from 'node:path';

/**
 * PostPilot: our own publishing/scheduling app (Cloudflare Worker, see postpilot-react/docs/external-api.md).
 * A finished reel goes to PostPilot with the account's Instagram handle; PostPilot publishes it to that
 * Instagram channel at the scheduled time. Each clinic/customer account has its own channel
 * (Workspace.instagram), and every channel is connected once in PostPilot → Accounts → Add Instagram account.
 */
export type PostPilotConfig = { url: string; apiKey: string };
export type InstagramPostStatus = 'uploading' | 'draft' | 'scheduled' | 'publishing' | 'published' | 'partial' | 'failed' | 'cancelled';
/** What the reel remembers about its Instagram post (project.json → instagramPost). */
/**
 * A trial reel (owner, 2026-12-09) is shown to non-followers first. 'manual': the owner shares it to followers from the
 * Instagram app; 'performance': Instagram shares it by itself when it does well.
 */
export type InstagramTrial = 'manual' | 'performance';
export const instagramTrialValue = (raw: unknown): InstagramTrial | undefined => (raw === 'manual' || raw === 'performance' ? raw : undefined);
export type InstagramPost = {
  postId?: string; account: string; status: InstagramPostStatus; scheduledFor?: string; url?: string; error?: string; trial?: InstagramTrial;
  /** Instagram's "AI info" label was asked for (owner, 2026-12-14). */
  ai?: boolean;
  /** Instagram's id of the published reel (matches PostPilot's Instagram stats). */
  mediaId?: string;
  videoMediaId?: string; coverMediaId?: string; updatedAt: string;
  /** It failed because PostPilot was down or the app restarted, not because the reel was refused: sending it again can work. */
  again?: boolean;
};
/** Who can watch a YouTube video. */
export type YouTubePrivacy = 'public' | 'unlisted' | 'private';
export const youtubePrivacyValue = (raw: unknown): YouTubePrivacy => (raw === 'unlisted' || raw === 'private' ? raw : 'public');
/** The account's YouTube channel (Workspace.youtube), connected through PostPilot. */
export type YouTubeChannelRef = { channelId: string; title: string; handle?: string };
/** What the reel remembers about its YouTube Short (project.json → youtubePost). */
export type YouTubePost = {
  postId?: string; channelId: string; channelTitle: string; status: InstagramPostStatus; scheduledFor?: string; url?: string; error?: string;
  /** YouTube's video id once it is up (for stats). */
  videoId?: string;
  title: string; privacy: YouTubePrivacy;
  /** The project's daily YouTube quota is used up: PostPilot posts it by itself after the reset (scheduledFor). */
  waitingForQuota?: boolean;
  videoMediaId?: string; coverMediaId?: string;
  /** The video was made and uploaded for YouTube only (youtube-version.ts): its stored copy goes once the Short is up. */
  ownVideo?: boolean;
  /** Sent by the app itself after the reel went out on Instagram (Workspace.youtubeAuto). */
  auto?: boolean;
  /** The YouTube version could not be made cleanly: the owner looks, it is not tried again by itself. */
  held?: boolean;
  /** YouTube did not take the cover (the Short itself is up). */
  coverError?: string; updatedAt: string;
};
/** PostPilot's marker for a post waiting for the YouTube daily limit (apps/worker/src/youtube.ts QUOTA_WAIT). */
export const YOUTUBE_QUOTA_WAIT = 'YouTube daily upload limit reached';
export type YouTubeQuota = { day: string; usedUnits: number; dailyUnits: number; uploadUnits: number; uploadsPerDay: number; uploadsLeft: number; resetsAt: string };
export type YouTubeStats = {
  channel: { id: string; title: string; handle?: string; subscribers?: number | null; views?: number | null; videos?: number | null; subscribersWeekAgo: number | null; fetchedAt: string | null };
  days: Array<{ day: string; subscribers: number | null; views: number | null }>;
  videos: Record<string, { views?: number | null; likes?: number | null; comments?: number | null; privacy?: string; missing?: boolean; fetchedAt: string }>;
  error?: string;
};
export type InstagramStats = {
  account: { id: string; username?: string };
  /** error: why PostPilot cannot read the numbers (e.g. the account must be reconnected for the stats permission). */
  state?: { listedAt: string | null; error: string | null };
  days: Array<{ day: string; followers: number | null; metrics: Record<string, unknown> | null }>;
  media: Array<{ id: string; permalink?: string; postedAt?: string; likeCount?: number | null; commentsCount?: number | null; metrics: Record<string, unknown> | null }>;
};
/** Minimal PostPilot post shape (GET /api/posts/:id). */
export type PostPilotPost = {
  id: string; status: string; scheduledFor?: string; lastError?: string;
  results?: Record<string, { ok: boolean; id?: string; url?: string; error?: string; thumbnailError?: string }>;
  targetStatuses?: Record<string, string>;
  /** What PostPilot stored; older PostPilot versions leave it out because they do not know trial reels. */
  instagramTrial?: InstagramTrial | null;
  /** Instagram's AI info label as PostPilot stored it; older PostPilot versions leave it out. */
  aiGenerated?: boolean;
};
export type PostInput = {
  title: string; caption: string; hashtags: string; mediaId: string; thumbnailMediaId: string | null;
  platforms: ['instagram']; instagramAccount: string; action: 'draft' | 'schedule' | 'publish'; scheduledFor?: string; instagramTrial?: InstagramTrial | null;
  aiGenerated?: boolean;
};
/** A YouTube Short of a finished reel (its own PostPilot post, so the Instagram and YouTube posts never hold each other up). */
export type YouTubePostInput = {
  title: string; caption: string; hashtags: ''; mediaId: string; thumbnailMediaId: string | null;
  platforms: ['youtube']; youtubeChannel: string; youtubeFormat: 'short'; videoMetadata: { width: number; height: number; duration: number };
  youtubePrivacy: YouTubePrivacy; action: 'draft' | 'schedule' | 'publish'; scheduledFor?: string;
};

/** "@Name", "name" or "https://www.instagram.com/name?igsh=…" → "name" (empty when it is not a handle). */
export function normalizeInstagramHandle(value: unknown) {
  let text = String(value ?? '').trim();
  const url = text.match(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([^/?#]+)/i);
  if (url) text = url[1];
  text = text.replace(/^@/, '').trim().toLowerCase();
  return /^[a-z0-9._]{1,30}$/.test(text) ? text : '';
}

/** The PostPilot origin: https only (Instagram must fetch the media from it), or localhost while developing. */
export function postPilotOrigin(value: unknown) {
  const text = String(value ?? '').trim().replace(/\/+$/, '');
  if (!text) return '';
  let url: URL;
  try { url = new URL(text); } catch { throw new Error('PostPilot address must be a full URL, e.g. https://postpilot.example.com'); }
  const local = ['localhost', '127.0.0.1'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) throw new Error('PostPilot address must start with https://');
  return url.origin;
}

/** A schedule time at least 2 minutes ahead (PostPilot dispatches once a minute) and at most ~75 days ahead. */
export function scheduleTimeValue(value: unknown, now = Date.now()) {
  const time = Date.parse(String(value ?? ''));
  if (!Number.isFinite(time)) throw new Error('Pick a date and time to post.');
  if (time < now + 2 * 60_000) throw new Error('Pick a time at least 2 minutes from now, or post now.');
  if (time > now + 75 * 86_400_000) throw new Error('Pick a time within the next 75 days.');
  return new Date(time).toISOString();
}

/** PostPilot post title: the reel name (1–100 characters). */
export const reelTitle = (name: string) => (name.trim() || 'Reel').slice(0, 100);
/** Hashtags as one "#a #b" line (PostPilot appends it below the caption on Instagram). */
export const hashtagLine = (tags: string[] = []) => tags.map((tag) => tag.trim().replace(/^#*/, '#')).filter((tag) => tag.length > 1).join(' ').slice(0, 1000);

/**
 * A trial reel must stay a trial: if PostPilot did not keep the choice (an older PostPilot drops fields it does not
 * know), stop before anything is scheduled or published, so it never goes out as a normal reel by mistake.
 */
export function confirmTrial(remote: PostPilotPost, trial: InstagramTrial | undefined) {
  if (trial && remote.instagramTrial !== trial) throw new Error('PostPilot did not keep the trial reel choice, so nothing was posted. PostPilot needs updating before trial reels can be posted; you can post it as a normal reel instead.');
}

/** An AI reel must carry Instagram's AI label (NMC; Instagram stops recommending unlabelled realistic AI): if PostPilot
 *  did not keep it, stop before anything is scheduled or published. */
export function confirmAiLabel(remote: PostPilotPost, ai: boolean | undefined) {
  if (ai && remote.aiGenerated !== true) throw new Error('PostPilot did not keep the AI label, so nothing was posted. PostPilot needs updating before AI reels can be posted.');
}
/** Every reel made with AI is labelled: an AI face, an AI voice, AI pictures, Pixar clips or stick scenes. A camera reel
 *  with only cuts, captions and her own clips is not. */
export function reelMadeWithAi(options: { hybrid?: { talking: { on: boolean; real?: unknown }; broll: { on: boolean }; stick: { on: boolean } }; cameraFace?: boolean; broll?: boolean; cutaways?: unknown } | undefined, isStickReel: boolean) {
  if (isStickReel) return true;
  if (!options) return false;
  if (options.hybrid) return !options.cameraFace || options.hybrid.broll.on || options.hybrid.stick.on || (options.hybrid.talking.on && !options.hybrid.talking.real);
  return Boolean(options.broll || options.cutaways);
}

/** YouTube refuses < and > in titles and descriptions. */
const youtubeText = (text: string) => text.replace(/[<>]/g, '');
/** The Short's title (1–100 characters): what the owner typed, else the reel name. */
export const youtubeTitle = (value: unknown, fallback: string) => youtubeText(String(value ?? '').trim() || fallback.trim() || 'Short').replace(/\s+/g, ' ').slice(0, 100).trim() || 'Short';
/** The Short's description: the reel's caption with its hashtags below (YouTube shows the first three over the title). */
export const youtubeDescription = (caption = '', tags: string[] = []) => youtubeText([caption.trim(), hashtagLine(tags)].filter(Boolean).join('\n\n')).slice(0, 5000);

/** Fold a PostPilot post into what the reel shows (YouTube). */
export function youtubePostView(post: PostPilotPost, previous: YouTubePost): YouTubePost {
  const result = post.results?.youtube; const target = post.targetStatuses?.youtube;
  const waitingForQuota = post.status === 'scheduled' && (post.lastError ?? '').includes(YOUTUBE_QUOTA_WAIT);
  const status: InstagramPostStatus = post.status === 'published' || result?.ok ? 'published'
    : post.status === 'scheduled' ? 'scheduled' : post.status === 'draft' ? (previous.status === 'cancelled' ? 'cancelled' : 'draft')
      : post.status === 'publishing' ? 'publishing' : post.status === 'partial' ? 'partial' : 'failed';
  const error = status === 'failed' || status === 'partial'
    ? (target === 'review' ? 'YouTube did not confirm the upload. Check the channel before trying again.' : result?.error || post.lastError || 'YouTube did not accept the Short.')
    : undefined;
  return { ...previous, postId: post.id, status, scheduledFor: post.scheduledFor ?? (status === 'scheduled' ? previous.scheduledFor : undefined), url: result?.url ?? previous.url, videoId: result?.id ?? previous.videoId, error, coverError: result?.thumbnailError, waitingForQuota: waitingForQuota || undefined, updatedAt: new Date().toISOString() };
}

/** Fold a PostPilot post into what the reel shows. */
export function postView(post: PostPilotPost, previous: InstagramPost): InstagramPost {
  const result = post.results?.instagram; const target = post.targetStatuses?.instagram;
  const status: InstagramPostStatus = post.status === 'published' || result?.ok ? 'published'
    : post.status === 'scheduled' ? 'scheduled' : post.status === 'draft' ? (previous.status === 'cancelled' ? 'cancelled' : 'draft')
      : post.status === 'publishing' ? 'publishing' : post.status === 'partial' ? 'partial' : 'failed';
  const error = status === 'failed' || status === 'partial'
    ? (target === 'review' ? 'Instagram did not confirm the post. Check the Instagram account before trying again.' : result?.error || post.lastError || 'Instagram did not accept the reel.')
    : undefined;
  return { ...previous, postId: post.id, status, scheduledFor: post.scheduledFor ?? (status === 'scheduled' ? previous.scheduledFor : undefined), url: result?.url ?? previous.url, mediaId: result?.id ?? previous.mediaId, error, again: undefined, updatedAt: new Date().toISOString() };
}

const MIME: Record<string, string> = { '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };

/**
 * Trying again when PostPilot is down (owner, 2026-12-24: one "Unexpected server error" at 9:00 lost Jithu's slot).
 * Only for errors that say nothing about the reel: no answer, 408, 429 and 5xx. A refusal (400, 401, 409…) is final.
 */
export class PostPilotDown extends Error {}
export const canSendAgain = (error: unknown) => error instanceof PostPilotDown;
const isDownStatus = (status: number) => status === 408 || status === 429 || status >= 500;
/** The wait before try n + 1 (0-based): 5 s, 10 s, 20 s… doubling, at most 5 minutes. */
export const sendRetryWait = (n: number) => Math.min(5_000 * 2 ** n, 300_000);
/** All waits of one sending together (about 10 minutes); after that the autopilot tries the whole sending again later. */
export const SEND_RETRY_BUDGET = 640_000;
/** The autopilot's own tries after that: 10, 20, 40, 80 and 160 minutes later; then the reel is told as failed. */
export const RESEND_TRIES = 5;
export const resendAt = (tries: number, now: Date): Date | null => (tries >= RESEND_TRIES ? null : new Date(now.getTime() + 10 * 60_000 * 2 ** tries));
export type SendRetry = { log?: (line: string) => void; sleep?: (ms: number) => Promise<unknown>; budget?: number };

export class PostPilotClient {
  private waited = 0;
  constructor(private config: PostPilotConfig, private fetchImpl: typeof fetch = fetch, private retry?: SendRetry) {}

  /** A client for sending one reel in the background: it waits and tries again while PostPilot is down. */
  patient(retry: SendRetry = {}) { return new PostPilotClient(this.config, this.fetchImpl, retry); }

  /** Wait before the next try, or give the error back when this client does not wait or has waited long enough. */
  private async pause(n: number, error: unknown) {
    const wait = sendRetryWait(n);
    if (!this.retry || !canSendAgain(error) || this.waited + wait > (this.retry.budget ?? SEND_RETRY_BUDGET)) throw error;
    this.waited += wait;
    this.retry.log?.(`${(error as Error).message} Trying again in ${Math.round(wait / 1000)} s.`);
    await (this.retry.sleep ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms))))(wait);
  }
  private async repeat<T>(work: () => Promise<T>): Promise<T> {
    for (let n = 0; ; n += 1) { try { return await work(); } catch (error) { await this.pause(n, error); } }
  }
  /** fetch, with "no answer" told apart from a refusal. */
  private async reach(url: string, init: RequestInit, what: string) {
    try { return await this.fetchImpl(url, init); }
    catch (error) { throw new PostPilotDown(`${what}: no answer (${error instanceof Error ? error.message : String(error)}).`); }
  }

  /** Safe to repeat: reading, saving a draft, moving a post, uploading (PostPilot keeps one result for each). */
  private request<T>(route: string, init: RequestInit = {}): Promise<T> { return this.repeat(() => this.once<T>(route, init)); }
  private async once<T>(route: string, init: RequestInit = {}): Promise<T> {
    const response = await this.reach(`${this.config.url}${route}`, {
      ...init, headers: { Authorization: `Bearer ${this.config.apiKey}`, ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...(init.headers ?? {}) },
      signal: init.signal ?? AbortSignal.timeout(60_000),
    }, 'PostPilot');
    const body = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) {
      if (response.status === 401) throw new Error('PostPilot did not accept the API key. Make a new key in PostPilot → Settings → External API access.');
      const message = `PostPilot: ${body.error || `request failed (${response.status})`}`;
      throw isDownStatus(response.status) ? new PostPilotDown(message) : new Error(message);
    }
    return body as T;
  }

  channels() { return this.request<{ instagram: Array<{ accountId: string; username?: string; displayName: string; isDefault: boolean }>; youtube?: Array<{ channelId: string; title: string; handle?: string; isDefault: boolean }>; youtubeQuota?: YouTubeQuota }>('/api/channels'); }
  getPost(id: string) { return this.request<PostPilotPost>(`/api/posts/${encodeURIComponent(id)}`); }
  /** Only a draft is created again after an error: a spare draft is never posted, a second scheduled post would be. */
  createPost(input: PostInput | YouTubePostInput) {
    const init = { method: 'POST', body: JSON.stringify(input) };
    return input.action === 'draft' ? this.request<PostPilotPost>('/api/posts', init) : this.once<PostPilotPost>('/api/posts', init);
  }
  /** One-time link (30 min) that runs Google sign-in and adds the YouTube channel, then returns to returnTo. */
  async connectYouTubeLink(returnTo: string) { return (await this.request<{ url: string }>('/api/connect/youtube', { method: 'POST', body: JSON.stringify({ returnTo }) })).url; }
  youtubeQuota() { return this.request<YouTubeQuota>('/api/youtube/quota'); }
  youtubeStats(channelId: string, videoIds: string[]) { return this.request<YouTubeStats>(`/api/youtube/stats?${new URLSearchParams({ channel: channelId, videos: videoIds.slice(0, 50).join(',') })}`); }
  instagramStats(account: string) { return this.request<InstagramStats>(`/api/instagram/stats?${new URLSearchParams({ account })}`); }
  updatePost(id: string, input: PostInput | YouTubePostInput) { return this.request<PostPilotPost>(`/api/posts/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(input) }); }
  /** One-time link (30 min) that runs Instagram Login and adds the account as a channel, then returns to returnTo. */
  async connectInstagramLink(returnTo: string) { return (await this.request<{ url: string }>('/api/connect/instagram', { method: 'POST', body: JSON.stringify({ returnTo }) })).url; }
  /** Start posting. After an error the post is read first: it is only asked again while it is still a draft, so a lost
   *  answer never posts a reel twice (PostPilot also ignores a second "publish" of a post that is going out). */
  async publish(id: string) {
    for (let n = 0; ; n += 1) {
      try { return await this.once<PostPilotPost>(`/api/posts/${encodeURIComponent(id)}/publish`, { method: 'POST' }); }
      catch (error) {
        await this.pause(n, error);
        const now = await this.getPost(id);
        if (now.status !== 'draft') return now;
      }
    }
  }

  /** Frees a stored file once every post that uses it is out (the posts and their numbers stay). */
  freeMedia(id: string) { return this.request<{ ok: true }>(`/api/media/${encodeURIComponent(id)}/file`, { method: 'DELETE' }); }

  /** Multipart upload (PostPilot hands out signed part URLs); returns the PostPilot media id. */
  async uploadFile(file: string, onProgress?: (fraction: number) => void) {
    const type = MIME[path.extname(file).toLowerCase()];
    if (!type) throw new Error(`PostPilot cannot take ${path.extname(file)} files.`);
    const { size } = await fs.stat(file);
    const upload = await this.request<{ id: string; partSize: number; parts: number }>('/api/media/uploads', { method: 'POST', body: JSON.stringify({ name: path.basename(file), type, size }) });
    const handle = await fs.open(file, 'r');
    try {
      const parts: Array<{ partNumber: number; etag: string }> = [];
      for (let partNumber = 1; partNumber <= upload.parts; partNumber += 1) {
        const start = (partNumber - 1) * upload.partSize; const length = Math.min(upload.partSize, size - start);
        const bytes = Buffer.alloc(length); await handle.read(bytes, 0, length, start);
        // R2 signed URLs must not get the PostPilot key; the local-development adapter needs it.
        // Local development hands out a path on PostPilot itself; R2 hands out a full signed URL (a new one for each try).
        const { target, response } = await this.repeat(async () => {
          const target = await this.once<{ url: string; local?: boolean }>(`/api/media/uploads/${upload.id}/parts`, { method: 'POST', body: JSON.stringify({ partNumber }) });
          const response = await this.reach(new URL(target.url, this.config.url).toString(), { method: 'PUT', body: bytes, headers: target.local ? { Authorization: `Bearer ${this.config.apiKey}` } : {}, signal: AbortSignal.timeout(300_000) }, `PostPilot upload part ${partNumber}`);
          if (!response.ok) { const message = `PostPilot upload part ${partNumber} failed (${response.status})`; throw isDownStatus(response.status) ? new PostPilotDown(message) : new Error(message); }
          return { target, response };
        });
        const etag = (target.local ? ((await response.json().catch(() => ({}))) as { etag?: string }).etag : response.headers.get('etag'))?.replace(/"/g, '');
        if (!etag) throw new Error(`PostPilot upload part ${partNumber} returned no ETag`);
        parts.push({ partNumber, etag }); onProgress?.(partNumber / upload.parts);
      }
      const asset = await this.request<{ id: string }>(`/api/media/uploads/${upload.id}/complete`, { method: 'POST', body: JSON.stringify({ parts }) });
      return asset.id;
    } catch (error) {
      await this.once(`/api/media/uploads/${upload.id}/abort`, { method: 'POST' }).catch(() => undefined);
      throw error;
    } finally { await handle.close(); }
  }
}
