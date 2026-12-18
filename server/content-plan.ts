import { promises as fs } from 'node:fs';
import path from 'node:path';
import { brandDir } from './brand-theme.js';

/**
 * An account's content plan (e.g. Ananthu's 50-reel plan): the strategy points, the series and one card per reel.
 * The owner opens it on the phone, adds corrections to a topic, picks the video type and taps "Write script": Stick
 * Studio's "My face + my voice" flow then writes the script from buildBrief() and carries on as usual (voice, reel).
 * Stored per account as brands/<id>/content-plan.json; seeded from docs/content-plan-<id>.json.
 */
export type PlanStatus = 'todo' | 'scripting' | 'making' | 'posted' | 'skipped';
export const PLAN_STATUSES: PlanStatus[] = ['todo', 'scripting', 'making', 'posted', 'skipped'];

export type PlanItem = {
  id: string; n?: number; phase: string; series: string; tool?: string; hook: string; business?: string; signal?: string; hookType?: string;
  /** Honest lines this reel must say on camera (licence, paid features, Meta charges…). */
  say?: string[];
  /** The owner's corrections, followed first when the script is written. */
  notes?: string; videoType?: string; seconds?: number; status: PlanStatus; projectId?: string; updatedAt?: string;
  /** The approved script (saved when its voice is made), so later parts of the series continue it. */
  script?: { title: string; lines: string[] };
};
export type ContentPlan = {
  title: string; goal: string; updatedAt?: string;
  /** Strategy points shown at the top of the plan (what worked, rules, caveats, money, tools to skip…). */
  sections: Array<{ title: string; points: string[] }>;
  /** Rules every script follows (go into every brief). */
  scriptRules: string[];
  series: Array<{ name: string; tool: string; pain: string; replaces?: string; licence?: string; note?: string; status?: string }>;
  phases: Array<{ id: string; title: string; note?: string }>;
  items: PlanItem[];
  /** Who the reels speak to (goes into every brief). Missing = business owners of every kind (Ananthu's plan). */
  audience?: string;
  /** The plan's own wording for the shared video types (same ids and reel mix), e.g. "Tier list" for a doctor. */
  videoTypes?: Record<string, { label?: string; detail?: string; scriptHint?: string }>;
  /** The plan page's headings for a niche that has treatments, not tools. */
  labels?: { strategy?: string; series?: string; seriesNote?: string; tool?: string; notes?: string };
};

/** Video types for "My face + my voice" reels: a script style plus the hybrid reel's mix (face, stick scenes, pictures). */
export type VideoType = { id: string; label: string; detail: string; scriptHint: string; faces: number; sticks: number; pictures: boolean };
export const VIDEO_TYPES: VideoType[] = [
  { id: 'story', label: 'Owner story', detail: 'Stick figures act out a business owner\'s loss, you explain the fix (the 48k CRM reel\'s format).', faces: 3, sticks: 5, pictures: true,
    scriptHint: 'Write it as a short story: a business owner, a concrete loss with a number in the first line, scenes stick figures can act out, then the fix shown on real screens.' },
  { id: 'talk', label: 'Talking to camera', detail: 'Mostly your face, a few pictures and screens.', faces: 6, sticks: 1, pictures: true,
    scriptHint: 'Direct to camera, like explaining to a business owner across the table. Short spoken sentences.' },
  { id: 'demo', label: 'Screen demo', detail: 'The tool doing the job on screen; add your screen recordings when the reel is made.', faces: 2, sticks: 1, pictures: true,
    scriptHint: 'Walk through what happens on screen, step by step: each line matches one screen or one action in the tool.' },
  { id: 'photo', label: 'Photo story', detail: 'Realistic photos of the shop instead of stick figures.', faces: 4, sticks: 0, pictures: true,
    scriptHint: 'Tell it with realistic scenes from a Kerala business (an office, clinic, restaurant, shop or institute) that photos can show; no cartoon actions.' },
  { id: 'versus', label: 'Myth vs truth / paid vs free', detail: 'A side-by-side comparison.', faces: 4, sticks: 2, pictures: true,
    scriptHint: 'Contrast format: what people believe vs the truth, or the paid tool vs the free one, with the rupee numbers side by side.' },
];
export const PLAN_SECONDS = [45, 60, 90];

export const contentPlanFile = (workspaceId: string) => path.join(brandDir(workspaceId), 'content-plan.json');

export async function loadContentPlan(workspaceId: string): Promise<ContentPlan | null> {
  try { return JSON.parse(await fs.readFile(contentPlanFile(workspaceId), 'utf8')) as ContentPlan; }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null; throw error; }
}

async function savePlan(workspaceId: string, plan: ContentPlan) {
  const file = contentPlanFile(workspaceId);
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}`;
  await fs.writeFile(tmp, JSON.stringify({ ...plan, updatedAt: new Date().toISOString() }, null, 1));
  await fs.rename(tmp, file);
}

/** Apply an edit from the phone: corrections, video type, length, status and the reel it became. Unknown values are ignored. */
export function applyItemEdit(item: PlanItem, body: Record<string, unknown>): PlanItem {
  const next: PlanItem = { ...item };
  if (typeof body.notes === 'string') next.notes = body.notes.slice(0, 2000);
  if (typeof body.videoType === 'string' && VIDEO_TYPES.some((t) => t.id === body.videoType)) next.videoType = body.videoType;
  if (typeof body.seconds === 'number' && PLAN_SECONDS.includes(body.seconds)) next.seconds = body.seconds;
  if (typeof body.status === 'string' && PLAN_STATUSES.includes(body.status as PlanStatus)) next.status = body.status as PlanStatus;
  if (typeof body.projectId === 'string' && /^[\w-]{1,64}$/.test(body.projectId)) next.projectId = body.projectId;
  if (body.projectId === null) delete next.projectId;
  const script = body.script as { title?: unknown; lines?: unknown } | undefined;
  if (script && typeof script.title === 'string' && Array.isArray(script.lines)) {
    next.script = { title: script.title.slice(0, 120), lines: script.lines.filter((line): line is string => typeof line === 'string').map((line) => line.slice(0, 400)).slice(0, 40) };
  }
  next.updatedAt = new Date().toISOString();
  return next;
}

// One edit at a time per account, so two quick taps don't overwrite each other.
const queues = new Map<string, Promise<unknown>>();
export async function updatePlanItem(workspaceId: string, itemId: string, body: Record<string, unknown>): Promise<PlanItem | null> {
  const run = async () => {
    const plan = await loadContentPlan(workspaceId); if (!plan) return null;
    const index = plan.items.findIndex((item) => item.id === itemId); if (index < 0) return null;
    plan.items[index] = applyItemEdit(plan.items[index], body);
    await savePlan(workspaceId, plan);
    return plan.items[index];
  };
  const previous = queues.get(workspaceId) ?? Promise.resolve();
  const result = previous.then(run, run);
  queues.set(workspaceId, result.catch(() => undefined));
  return result;
}

/** "One inbox 3" → "One inbox": the parts of one series share this. */
export const seriesGroup = (series: string) => series.replace(/\s+\d+$/, '').trim().toLowerCase();

/** Who the reels speak to, unless the plan says (Ananthu's): every kind of business, not only shops (owner, 2026-12-09). */
const AUDIENCE = 'Speak to owners of any business (shops, clinics, restaurants, offices, agencies, institutes, distributors), never only shops. Do not invent a business name, a person\'s name or a town unless the corrections or the earlier parts below give one.';

/**
 * What came before, so the script continues the series: the earlier parts' scripts (same example, names and story;
 * continue, don't repeat) and the latest reels of other series (don't reuse their story or hook).
 */
export function planContext(plan: ContentPlan, item: PlanItem, budget = 1200): string[] {
  const order = (entry: PlanItem) => entry.n ?? 1000 + plan.items.indexOf(entry);
  const done = plan.items.filter((entry) => entry.id !== item.id && entry.script?.lines.length);
  const group = seriesGroup(item.series);
  const parts = done.filter((entry) => seriesGroup(entry.series) === group && order(entry) < order(item)).sort((a, b) => order(a) - order(b));
  const out: string[] = [];
  if (parts.length) {
    const each = Math.max(200, Math.floor(budget / parts.length));
    out.push(`Earlier parts of this series (keep the same example, names and facts; continue the story, don't repeat it):\n${parts.map((entry) =>
      `- ${entry.n ? `Reel ${entry.n}` : entry.series} "${entry.script!.title}": ${entry.script!.lines.join(' ')}`.slice(0, each)).join('\n')}`);
  }
  const others = done.filter((entry) => seriesGroup(entry.series) !== group).sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')).slice(0, 5);
  if (others.length) out.push(`Recent reels of other series (don't reuse their story, example or hook): ${others.map((entry) => `"${entry.script!.title}"`).join(', ')}`);
  return out;
}

/** A shared video type in the plan's own words (label, detail, script hint); the reel mix stays the shared one. */
export function planVideoType(plan: Pick<ContentPlan, 'videoTypes'>, type: VideoType): VideoType {
  const own = plan.videoTypes?.[type.id];
  if (!own) return type;
  return { ...type, label: own.label?.trim() || type.label, detail: own.detail?.trim() || type.detail, scriptHint: own.scriptHint?.trim() || type.scriptHint };
}

/** The concept handed to the script writer (max 3000 characters: the hook and the corrections always fit). */
export function buildBrief(plan: ContentPlan, item: PlanItem, shared: VideoType, seconds: number): string {
  const type = planVideoType(plan, shared);
  const head = [
    `${item.n ? `Reel ${item.n}` : 'A reel'} of ${plan.title}. Series: ${item.series}${item.tool ? ` (${item.tool})` : ''}.`,
    `Hook idea: ${item.hook}`,
    item.business && item.business !== 'any' ? (plan.audience?.trim() ? `Example situation (only if it helps and no earlier part of this series already set one; the message is for every viewer): ${item.business}` : `Example business (only if it helps and no earlier part of this series already set one; the message is for every business): ${item.business}`) : '',
    item.signal ? `Show on screen: ${item.signal}` : '',
    `Video type: ${type.label}. ${type.scriptHint} About ${seconds} seconds.`,
    plan.audience?.trim() || AUDIENCE,
  ].filter(Boolean);
  const notes = item.notes?.trim() ? [`Owner's corrections (follow these first, over everything below): ${item.notes.trim()}`] : [];
  const say = item.say?.length ? [`Say honestly on camera: ${item.say.join(' / ')}`] : [];
  const rules = plan.scriptRules.length ? `Rules:\n- ${plan.scriptRules.join('\n- ')}` : '';
  const fixed = [...head, ...notes, ...say].join('\n');
  // The rules go in whole if they fit; what came before fills the rest of the 3000 characters.
  const room = 3000 - fixed.length - (rules ? rules.length + 1 : 0) - 2;
  const context = room > 200 ? planContext(plan, item, room - 150).join('\n') : '';
  const text = [fixed, context, rules].filter(Boolean).join('\n');
  return text.length <= 3000 ? text : [fixed, rules].filter(Boolean).join('\n').slice(0, 3000);
}
