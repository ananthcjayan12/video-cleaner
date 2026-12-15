/**
 * Mentor autopilot (owner, 2026-12-13): a mentor script nobody has made by its posting time is made and posted by
 * itself. At the planned time (India) the account gets a notification; 10 minutes later, if the script is still
 * waiting, PractiReel approves it, records the voice, makes the reel (3 AI face moments of 1.2-3 s, the account's
 * other defaults) and posts it to Instagram as an auto-share trial reel: Instagram shares it with followers if it does well.
 * Pure: the timer and the work live in server/index.ts.
 */
import { filmsIt, type MentorCard } from './mentor-card.js';

/** A planned reel with no time (plans made before times were planned) goes out in the evening slot. */
export const DEFAULT_POST_TIME = '19:00';
/** From the notification to making it without the owner. */
export const GRACE_MS = 10 * 60_000;
/** A post time this far gone (the app was off) is left to the owner: no reel nobody expects hours later. */
export const TOO_LATE_MS = 6 * 3600_000;

/** What the autopilot did with one script (kept in stick-studio/autopilot/<script id>.json). */
export type AutopilotRecord = {
  id: string; account: string; title: string; day: string; time: string;
  notifiedAt?: string; startedAt?: string; narrationId?: string; projectId?: string;
  /** held: made, but auto posting was paused (or she filmed it early), so it waits in the queue for its (moved) slot.
   *  filming: a reel she films herself (mentor-week.ts), waiting for her video; `alerts` are the reminders sent. */
  state: 'notified' | 'making' | 'posting' | 'posted' | 'failed' | 'skipped' | 'held' | 'filming';
  error?: string; updatedAt: string;
  /** Her own video (a reel she filmed for the mentor's plan): posted as the plan says, as a trial reel or not. */
  film?: boolean; trial?: boolean;
  /** "Don't post it by itself" (owner): made, it waits in Ready to publish until someone posts it. */
  kept?: boolean;
  alerts?: string[];
  /** The owner put it at this slot (added a reel they made, or moved one): it keeps the slot and a reel already there moves on. */
  placedAt?: string;
  /** "YYYY-MM-DD HH:MM" it was first planned for, before the queue moved it (the queue keeps first-planned reels first). */
  movedFrom?: string;
  /** The rules version its script was written with (mentor-rules.ts); lower than the account's = made with old rules. */
  rulesVersion?: number;
  /** Its script is being written again with new rules (the mentor app holds it): the autopilot waits (rewriteWait). */
  rewriting?: string;
  /** Made again with new rules before its slot: once finished it waits as "held" for its slot instead of posting. */
  early?: boolean;
  /** The reel it had before it was made again: put back if making it again fails, so the slot is never lost. */
  previous?: { projectId: string; title: string; narrationId?: string; rulesVersion?: number };
};

/** How long past its slot a reel waits for its script being written again with new rules; then the old one goes out. */
export const REWRITE_WAIT_MS = 15 * 60_000;
/** A hold older than this is left over (the mentor app stopped): ignored. */
export const REWRITE_STALE_MS = 2 * 3600_000;
/** A made reel is made again with new rules by itself only when its slot is further away than this (owner, 2026-12-15, option b). */
export const REMAKE_MIN_MS = 3 * 3600_000;

/** True while the autopilot should leave a reel alone because its script is being written again (up to 15 min past its slot). */
export function rewriteWait(rewriting: string | undefined, at: Date | null, now: Date): boolean {
  const since = Date.parse(rewriting ?? '');
  if (!Number.isFinite(since) || now.getTime() - since > REWRITE_STALE_MS) return false;
  return !at || now.getTime() < at.getTime() + REWRITE_WAIT_MS;
}

/** Written with rules older than the account's list (no list yet, version 0: nothing is old). */
export const oldRules = (written: number | undefined, current: number) => current > 0 && (written ?? 0) < current;

/**
 * Whether a made reel waiting for its slot may be made again with new rules: one the autopilot made (not her own video,
 * not one the owner added), not posted yet. By itself (the mentor app after a rules change) only when the owner did not
 * keep it and its slot is more than 3 hours away; the owner's "Make again" (force) any time before it goes out.
 */
export function canRemake(record: AutopilotRecord | undefined, now: Date, force = false): boolean {
  if (!record || record.state !== 'held' || record.film || !record.narrationId || !record.projectId) return false;
  if (force) return true;
  const at = postMoment(record);
  return !record.kept && Boolean(at) && at!.getTime() - now.getTime() > REMAKE_MIN_MS;
}

/** The planned posting moment in India time, or null when the card has no usable day. */
export function postMoment(card: Pick<MentorCard, 'day' | 'time'>): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(card.day || '')) return null;
  const time = /^\d{2}:\d{2}$/.test(card.time || '') ? card.time : DEFAULT_POST_TIME;
  const at = new Date(`${card.day}T${time}:00+05:30`);
  return Number.isNaN(at.getTime()) ? null : at;
}

/**
 * The next step for a script still waiting in "Script to check":
 * wait (not its time yet), notify (its time: tell the owner), make (10 minutes after the notification),
 * or none (not a planned mentor script, already handled, or its time is long gone).
 */
export function nextStep(card: MentorCard | undefined, record: AutopilotRecord | undefined, now: Date): 'wait' | 'notify' | 'make' | 'none' {
  if (!card || card.asked || filmsIt(card)) return 'none'; // a reel she films herself is never made by itself
  if (record && record.state !== 'notified') return 'none';
  const at = postMoment(card);
  if (!at) return 'none';
  if (now.getTime() < at.getTime()) return 'wait';
  if (!record?.notifiedAt) return now.getTime() - at.getTime() > TOO_LATE_MS ? 'none' : 'notify';
  return now.getTime() - Date.parse(record.notifiedAt) >= GRACE_MS ? 'make' : 'wait';
}

/** "9 am", "1 pm", "7:30 pm" for the notification. */
export function clockLabel(time: string) {
  const m = /^(\d{2}):(\d{2})$/.exec(time); if (!m) return time;
  const hour = Number(m[1]); return `${hour % 12 || 12}${m[2] === '00' ? '' : `:${m[2]}`} ${hour < 12 ? 'am' : 'pm'}`;
}

/**
 * The reel an automatic run makes (the `then` of POST /api/stick/narrate): 3 AI face moments of 1.2-3 s (owner,
 * 2026-12-13, automatic reels only); everything else as the account's own default in src/reel-request.ts (pinned
 * by src/reel-request.test.ts): photo-first (Pooja) half cards and no stick scenes, others mostly full-screen
 * pictures and 3 stick scenes; the PDF guide when the talk promises one.
 */
export function autoReelRequest(title: string, photoFirst: boolean) {
  return {
    title,
    hybrid: {
      talking: { on: true, count: 3, minSec: 1.2, maxSec: 3, size: 480 },
      broll: { on: true, faceBg: true, cardShare: photoFirst ? 0.5 : 0.25 },
      stick: { maxScenes: photoFirst ? 0 : 3 },
    },
    guide: 'auto' as const, media: [] as never[],
  };
}

/**
 * Auto posting can be paused (owner, 2026-12-14, while Meta's Instagram publishing was failing): then nothing is made
 * or posted by itself, and a planned reel that misses its time moves to the account's next posting slot, pushing the
 * reels after it one slot on, like a queue. Turned back on, each reel goes out at its (moved) slot.
 */
/** film: a reel she films herself; when its time comes unfilmed it moves on even while auto posting is on. */
export type QueueItem = { id: string; day: string; time?: string; film?: boolean; placedAt?: string; movedFrom?: string };
export type QueueMove = { id: string; day: string; time: string; missed: boolean };

/** Day and time in India for a moment. */
export function indiaSlot(at: Date) {
  const ist = new Date(at.getTime() + 5.5 * 3600_000).toISOString();
  return { day: ist.slice(0, 10), time: ist.slice(11, 16) };
}
/** The account's first posting slot strictly after `after` (times are India HH:MM; none means the evening slot). */
export function nextSlot(after: Date, times: string[]): Date {
  const clean = [...new Set(times.filter((t) => /^\d{2}:\d{2}$/.test(t)))].sort();
  const slots = clean.length ? clean : [DEFAULT_POST_TIME];
  const start = Date.parse(`${indiaSlot(after).day}T12:00:00Z`);
  for (let i = 0; i < 400; i++) {
    const day = new Date(start + i * 86400_000).toISOString().slice(0, 10);
    for (const time of slots) { const at = new Date(`${day}T${time}:00+05:30`); if (at > after) return at; }
  }
  throw new Error('No posting slot found.');
}
/**
 * Two reels planned for the same slot (owner, 2026-12-14: "add this reel to the queue and push all one step back"):
 * the one the owner placed there last keeps it; then the one planned first (moved here from an earlier slot); then by id.
 */
export function queueOrder(a: QueueItem, b: QueueItem) {
  const first = (item: QueueItem) => {
    const m = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})$/.exec(item.movedFrom ?? '');
    return (m ? postMoment({ day: m[1], time: m[2] }) : postMoment(item))?.getTime() ?? 0;
  };
  return (b.placedAt ?? '').localeCompare(a.placedAt ?? '') || first(a) - first(b) || a.id.localeCompare(b.id);
}
/**
 * Where one account's waiting reels should go, oldest planned first. Paused: a reel whose time has come moves to the
 * next free slot after now; so does a reel she films herself that is not filmed by its time, paused or not. Always: two reels never share a time; the later one moves to the next slot after the
 * earlier. A reel is never moved earlier. Returns only the reels that move.
 */
export function requeue(items: QueueItem[], times: string[], now: Date, paused: boolean): QueueMove[] {
  const timed = items.map((item) => ({ item, at: postMoment(item) })).filter((x): x is { item: QueueItem; at: Date } => Boolean(x.at))
    .sort((a, b) => a.at.getTime() - b.at.getTime() || queueOrder(a.item, b.item));
  const moves: QueueMove[] = []; let previous = now;
  for (const { item, at } of timed) {
    const due = at.getTime() <= now.getTime();
    if (due && !paused && !item.film) continue; // on: the autopilot handles it at its time
    if (at.getTime() > previous.getTime()) { previous = at; continue; }
    const to = nextSlot(previous, times); previous = to;
    moves.push({ id: item.id, ...indiaSlot(to), missed: due });
  }
  return moves;
}
