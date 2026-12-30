import type { Project } from './project-store.js';
import type { Workspace } from './workspaces.js';
import type { InstagramPost, InstagramStats, YouTubePost, YouTubeQuota, YouTubeStats } from './postpilot.js';

/**
 * The Posts tab (owner, 2026-12-10): for one account, every reel that is scheduled, posted or failed on Instagram and
 * YouTube, with its numbers, the accounts' followers/subscribers and views per day. Numbers come from PostPilot:
 * Instagram insights (read by its cron) and YouTube stats (read on demand, cached there).
 */
export type PlatformState = {
  status: InstagramPost['status']; scheduledFor?: string; url?: string; error?: string; postedAt?: string;
  views?: number; likes?: number; comments?: number; shares?: number; reach?: number; saves?: number;
};
export type SocialReel = {
  id: string; name: string; coverUrl?: string;
  instagram?: PlatformState & { trial?: InstagramPost['trial'] };
  youtube?: PlatformState & { waitingForQuota?: boolean; privacy?: YouTubePost['privacy']; title?: string };
};
export type SocialDay = { day: string; instagram: number | null; youtube: number | null };

/** An insight value: a plain number, or { value } for total_value metrics. */
export function metricNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value && typeof value === 'object' && typeof (value as { value?: unknown }).value === 'number') return (value as { value: number }).value;
  return undefined;
}
const DAY = 86_400_000;
const shiftDay = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

/** The latest value and the one from a week before it, from days listed in any order. */
function weekChange<T extends { day: string }>(rows: T[], pick: (row: T) => number | null | undefined) {
  const known = rows.filter((row) => typeof pick(row) === 'number').sort((a, b) => b.day.localeCompare(a.day));
  const latest = known[0];
  if (!latest) return { now: undefined, weekAgo: undefined };
  const before = known.find((row) => row.day <= shiftDay(latest.day, -7));
  return { now: pick(latest) as number, weekAgo: before ? (pick(before) as number) : undefined };
}

/** YouTube views per day: the growth of the channel's total views between daily readings. */
export function youtubeDailyViews(days: YouTubeStats['days']) {
  const rows = days.filter((row) => typeof row.views === 'number').sort((a, b) => a.day.localeCompare(b.day));
  const out = new Map<string, number>();
  for (let i = 1; i < rows.length; i += 1) {
    const delta = (rows[i].views as number) - (rows[i - 1].views as number);
    if (delta >= 0) out.set(rows[i].day, delta);
  }
  return out;
}

export function socialDashboard(input: {
  workspace: Pick<Workspace, 'instagram' | 'youtube'>; projects: Project[]; covers: Map<string, string | undefined>;
  instagramStats: InstagramStats | null; youtubeStats: YouTubeStats | null; quota: YouTubeQuota | null;
}) {
  const { workspace, projects, covers, instagramStats, youtubeStats, quota } = input;
  const igMedia = new Map((instagramStats?.media ?? []).map((media) => [media.id, media]));
  const reels: SocialReel[] = projects.map((project) => {
    const reel: SocialReel = { id: project.id, name: project.name, coverUrl: covers.get(project.id) };
    const ig = project.instagramPost;
    if (ig && ig.status !== 'draft') {
      const media = ig.mediaId ? igMedia.get(ig.mediaId) : undefined;
      const metrics = media?.metrics ?? {};
      reel.instagram = {
        status: ig.status, scheduledFor: ig.scheduledFor, url: ig.url ?? media?.permalink, error: ig.error, trial: ig.trial,
        postedAt: ig.status === 'published' ? media?.postedAt ?? project.postedAt ?? ig.updatedAt : undefined,
        views: metricNumber(metrics.views), likes: metricNumber(metrics.likes) ?? media?.likeCount ?? undefined,
        comments: metricNumber(metrics.comments) ?? media?.commentsCount ?? undefined, shares: metricNumber(metrics.shares),
        reach: metricNumber(metrics.reach), saves: metricNumber(metrics.saved),
      };
    }
    const yt = project.youtubePost;
    if (yt && yt.status !== 'draft') {
      const stats = yt.videoId ? youtubeStats?.videos[yt.videoId] : undefined;
      reel.youtube = {
        status: yt.status, scheduledFor: yt.scheduledFor, url: yt.url, error: yt.error, waitingForQuota: yt.waitingForQuota, privacy: yt.privacy, title: yt.title,
        postedAt: yt.status === 'published' ? yt.updatedAt : undefined,
        views: stats?.views ?? undefined, likes: stats?.likes ?? undefined, comments: stats?.comments ?? undefined,
      };
    }
    return reel;
  }).filter((reel) => reel.instagram || reel.youtube);

  const igViews = new Map<string, number>();
  for (const row of instagramStats?.days ?? []) { const views = metricNumber(row.metrics?.views); if (views !== undefined) igViews.set(row.day, views); }
  const ytViews = youtubeDailyViews(youtubeStats?.days ?? []);
  const days: SocialDay[] = [...new Set([...igViews.keys(), ...ytViews.keys()])].sort()
    .map((day) => ({ day, instagram: igViews.get(day) ?? null, youtube: ytViews.get(day) ?? null }));

  const followers = weekChange(instagramStats?.days ?? [], (row) => row.followers);
  const subscribers = weekChange(youtubeStats?.days ?? [], (row) => row.subscribers);
  return {
    instagram: workspace.instagram ? {
      handle: workspace.instagram, followers: followers.now, followersWeekAgo: followers.weekAgo,
      // Instagram stats need the account connected again once (PostPilot asks for the insights permission since 2026-12-09).
      needsReconnect: /reconnect|permission/i.test(instagramStats?.state?.error ?? '') || undefined,
    } : null,
    youtube: workspace.youtube ? {
      ...workspace.youtube,
      subscribers: youtubeStats?.channel.subscribers ?? subscribers.now,
      subscribersWeekAgo: youtubeStats?.channel.subscribersWeekAgo ?? subscribers.weekAgo,
    } : null,
    quota,
    days,
    reels,
  };
}
