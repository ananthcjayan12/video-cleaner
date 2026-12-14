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
  videoMediaId?: string; updatedAt: string;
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
  results?: Record<string, { ok: boolean; id?: string; url?: string; error?: string }>;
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
  title: string; caption: string; hashtags: ''; mediaId: string; thumbnailMediaId: null;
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
  return { ...previous, postId: post.id, status, scheduledFor: post.scheduledFor ?? (status === 'scheduled' ? previous.scheduledFor : undefined), url: result?.url ?? previous.url, videoId: result?.id ?? previous.videoId, error, waitingForQuota: waitingForQuota || undefined, updatedAt: new Date().toISOString() };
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
  return { ...previous, postId: post.id, status, scheduledFor: post.scheduledFor ?? (status === 'scheduled' ? previous.scheduledFor : undefined), url: result?.url ?? previous.url, mediaId: result?.id ?? previous.mediaId, error, updatedAt: new Date().toISOString() };
}

const MIME: Record<string, string> = { '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };

export class PostPilotClient {
  constructor(private config: PostPilotConfig, private fetchImpl: typeof fetch = fetch) {}

  private async request<T>(route: string, init: RequestInit = {}): Promise<T> {
    const response = await this.fetchImpl(`${this.config.url}${route}`, {
      ...init, headers: { Authorization: `Bearer ${this.config.apiKey}`, ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...(init.headers ?? {}) },
      signal: init.signal ?? AbortSignal.timeout(60_000),
    });
    const body = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) {
      if (response.status === 401) throw new Error('PostPilot did not accept the API key. Make a new key in PostPilot → Settings → External API access.');
      throw new Error(`PostPilot: ${body.error || `request failed (${response.status})`}`);
    }
    return body as T;
  }

  channels() { return this.request<{ instagram: Array<{ accountId: string; username?: string; displayName: string; isDefault: boolean }>; youtube?: Array<{ channelId: string; title: string; handle?: string; isDefault: boolean }>; youtubeQuota?: YouTubeQuota }>('/api/channels'); }
  getPost(id: string) { return this.request<PostPilotPost>(`/api/posts/${encodeURIComponent(id)}`); }
  createPost(input: PostInput | YouTubePostInput) { return this.request<PostPilotPost>('/api/posts', { method: 'POST', body: JSON.stringify(input) }); }
  /** One-time link (30 min) that runs Google sign-in and adds the YouTube channel, then returns to returnTo. */
  async connectYouTubeLink(returnTo: string) { return (await this.request<{ url: string }>('/api/connect/youtube', { method: 'POST', body: JSON.stringify({ returnTo }) })).url; }
  youtubeQuota() { return this.request<YouTubeQuota>('/api/youtube/quota'); }
  youtubeStats(channelId: string, videoIds: string[]) { return this.request<YouTubeStats>(`/api/youtube/stats?${new URLSearchParams({ channel: channelId, videos: videoIds.slice(0, 50).join(',') })}`); }
  instagramStats(account: string) { return this.request<InstagramStats>(`/api/instagram/stats?${new URLSearchParams({ account })}`); }
  updatePost(id: string, input: PostInput | YouTubePostInput) { return this.request<PostPilotPost>(`/api/posts/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(input) }); }
  /** One-time link (30 min) that runs Instagram Login and adds the account as a channel, then returns to returnTo. */
  async connectInstagramLink(returnTo: string) { return (await this.request<{ url: string }>('/api/connect/instagram', { method: 'POST', body: JSON.stringify({ returnTo }) })).url; }
  publish(id: string) { return this.request<PostPilotPost>(`/api/posts/${encodeURIComponent(id)}/publish`, { method: 'POST' }); }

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
        const target = await this.request<{ url: string; local?: boolean }>(`/api/media/uploads/${upload.id}/parts`, { method: 'POST', body: JSON.stringify({ partNumber }) });
        // R2 signed URLs must not get the PostPilot key; the local-development adapter needs it.
        // Local development hands out a path on PostPilot itself; R2 hands out a full signed URL.
        const response = await this.fetchImpl(new URL(target.url, this.config.url).toString(), { method: 'PUT', body: bytes, headers: target.local ? { Authorization: `Bearer ${this.config.apiKey}` } : {}, signal: AbortSignal.timeout(300_000) });
        if (!response.ok) throw new Error(`PostPilot upload part ${partNumber} failed (${response.status})`);
        const etag = (target.local ? ((await response.json().catch(() => ({}))) as { etag?: string }).etag : response.headers.get('etag'))?.replace(/"/g, '');
        if (!etag) throw new Error(`PostPilot upload part ${partNumber} returned no ETag`);
        parts.push({ partNumber, etag }); onProgress?.(partNumber / upload.parts);
      }
      const asset = await this.request<{ id: string }>(`/api/media/uploads/${upload.id}/complete`, { method: 'POST', body: JSON.stringify({ parts }) });
      return asset.id;
    } catch (error) {
      await this.request(`/api/media/uploads/${upload.id}/abort`, { method: 'POST' }).catch(() => undefined);
      throw error;
    } finally { await handle.close(); }
  }
}
