import type { ContentPlan, PlanItem, VideoType } from './content-plan.js';

/**
 * "Your plan" (redesign B3) a page at a time: a plan has up to 50+ topics and each one can carry its whole approved
 * script, so the phone gets 20 slim topics (no script text) per call plus the counts for the filter chips.
 */
export const PLAN_GROUPS = ['todo', 'doing', 'posted', 'all'] as const;
export type PlanGroup = (typeof PLAN_GROUPS)[number];
/** A topic as the list shows it: everything but the script text (only its title and number of lines). */
export type PlanTopic = Omit<PlanItem, 'script'> & { script?: { title: string; lines: number } };
export type PlanCounts = Record<PlanGroup, number>;
export type PlanTopicsPage = {
  items: PlanTopic[]; next?: string; counts: PlanCounts;
  /** Numbered reels posted / in the plan (the topic bank has no number) and the next one to make. */
  posted: number; total: number; nextId?: string;
};

/** In progress = a script is being written or the reel is being made. Skipped topics only show under All. */
export function planGroup(item: Pick<PlanItem, 'status'>): Exclude<PlanGroup, 'all'> | 'skipped' {
  if (item.status === 'todo') return 'todo';
  if (item.status === 'posted') return 'posted';
  if (item.status === 'skipped') return 'skipped';
  return 'doing';
}

export function slimTopic(item: PlanItem): PlanTopic {
  const { script, ...rest } = item;
  return script ? { ...rest, script: { title: script.title, lines: script.lines.length } } : rest;
}

/** One page of one group, in plan order (so the next reel to make comes first under To do). Cursor = offset. */
export function planTopicsPage(plan: Pick<ContentPlan, 'items'>, group: PlanGroup, cursor?: string, limit = 20): PlanTopicsPage {
  const counts: PlanCounts = { todo: 0, doing: 0, posted: 0, all: plan.items.length };
  for (const item of plan.items) { const g = planGroup(item); if (g !== 'skipped') counts[g] += 1; }
  const numbered = plan.items.filter((item) => item.n);
  const rows = group === 'all' ? plan.items : plan.items.filter((item) => planGroup(item) === group);
  const size = Math.max(1, Math.min(50, Math.floor(limit) || 20));
  const start = Math.max(0, Math.floor(Number(cursor)) || 0);
  return {
    items: rows.slice(start, start + size).map(slimTopic),
    next: start + size < rows.length ? String(start + size) : undefined,
    counts,
    posted: numbered.filter((item) => item.status === 'posted').length,
    total: numbered.length,
    nextId: numbered.find((item) => item.status === 'todo')?.id,
  };
}

/** The shared video types in this plan's own words (a doctor's "Tier list" instead of "Screen demo"); same ids and mix. */
export function planVideoTypes(plan: Pick<ContentPlan, 'videoTypes'>, types: VideoType[]): VideoType[] {
  return types.map((type) => {
    const own = plan.videoTypes?.[type.id];
    return own ? { ...type, label: own.label || type.label, detail: own.detail || type.detail } : type;
  });
}
