/**
 * The phone's reel list in pages (redesign v2, 2026-12-10): one account at a time, 20 reels per page, plus how many
 * reels sit in each group so the chips and the tab badge can show counts without loading every reel.
 * Pure: no files, no Node APIs, so the phone app imports the same grouping rules (src/phone/v2/shared.tsx).
 */
export type ListedReelStatus = {
  kind?: 'stick'; state?: 'idle' | 'running' | 'review' | 'completed' | 'failed' | 'stopped';
  step?: string; queuePosition?: number; finishedAt?: number; coverUrl?: string;
};
/** One row of the list: only what the row shows (the old /api/projects sent clips, media and edit state too). */
export type ListedReel = { id: string; name: string; workspaceId: string; createdAt: string; updatedAt: string; postedAt?: string; reel: ListedReelStatus | null;
  /** Media cleanup (server/media-store.ts): when the "not posted" notice went out, "Keep" was tapped, the videos were deleted here. */
  cleanupNoticeAt?: string; keepMedia?: boolean; mediaCleanedAt?: string };

export const REEL_GROUPS = ['needs', 'making', 'ready', 'drafts', 'posted', 'all'] as const;
export type ReelGroup = (typeof REEL_GROUPS)[number];
export type ReelCounts = Record<ReelGroup, number>;
export type ReelPage = { items: ListedReel[]; next?: string; counts: ReelCounts };

/** Where a reel stands. Same rules as the old phone list (reelBadge in src/phone/PhoneApp.tsx). */
export type ReelBucket = 'turn' | 'problem' | 'ready' | 'making' | 'draft' | 'posted';
export function reelBucket(row: Pick<ListedReel, 'postedAt' | 'reel'>): ReelBucket {
  const reel = row.reel;
  if (row.postedAt) return 'posted';
  if (!reel) return 'draft';
  if (reel.kind === 'stick' && !reel.state) return 'draft';
  if (reel.state === 'completed') return 'ready';
  if (reel.state === 'review') return 'turn';
  if (reel.state === 'running') return 'making';
  if (reel.state === 'stopped') return 'draft';
  return 'problem';
}

const FRESH_MS = 14 * 86_400_000;
/** Finished in the last 14 days and not posted: it belongs in "Needs you". Older ones wait under Ready. */
export function freshReady(row: Pick<ListedReel, 'postedAt' | 'reel' | 'updatedAt'>, now: number) {
  return reelBucket(row) === 'ready' && now - (row.reel?.finishedAt ?? Date.parse(row.updatedAt)) < FRESH_MS;
}
export function needsYou(row: Pick<ListedReel, 'postedAt' | 'reel' | 'updatedAt'>, now: number) {
  const bucket = reelBucket(row);
  return bucket === 'turn' || bucket === 'problem' || freshReady(row, now);
}

export function inGroup(row: ListedReel, group: ReelGroup, now: number) {
  const bucket = reelBucket(row);
  if (group === 'needs') return needsYou(row, now);
  if (group === 'making') return bucket === 'making';
  if (group === 'ready') return bucket === 'ready';
  if (group === 'drafts') return bucket === 'draft';
  if (group === 'posted') return bucket === 'posted';
  return true;
}

export function reelCounts(rows: ListedReel[], now: number): ReelCounts {
  const counts = { needs: 0, making: 0, ready: 0, drafts: 0, posted: 0, all: rows.length };
  for (const row of rows) for (const group of ['needs', 'making', 'ready', 'drafts', 'posted'] as const) if (inGroup(row, group, now)) counts[group] += 1;
  return counts;
}

/** "Needs you" puts your turn first, then reels that stopped, then fresh ones to post; every other group is newest first. */
const NEEDS_ORDER: Record<ReelBucket, number> = { turn: 0, problem: 1, ready: 2, making: 3, draft: 4, posted: 5 };
export function reelPage(rows: ListedReel[], group: ReelGroup, cursor: string | undefined, limit: number, now: number): ReelPage {
  const newest = (a: ListedReel, b: ListedReel) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt) || a.id.localeCompare(b.id);
  const chosen = rows.filter((row) => inGroup(row, group, now))
    .sort(group === 'needs' ? (a, b) => NEEDS_ORDER[reelBucket(a)] - NEEDS_ORDER[reelBucket(b)] || newest(a, b) : newest);
  const size = Math.min(50, Math.max(1, Math.floor(limit) || 20));
  const start = Math.max(0, Math.floor(Number(cursor)) || 0);
  const items = chosen.slice(start, start + size);
  return { items, ...(start + size < chosen.length ? { next: String(start + size) } : {}), counts: reelCounts(rows, now) };
}
