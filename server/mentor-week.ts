/**
 * The mentor's week in PractiReel (owner, 2026-12-14): every reel of the mentor's plan in one list (Home "This week",
 * Reels > Mentor), and the reels the doctor films herself. The mentor plans some reels as her real phone video
 * (playbook: at least 2 of every 5 reels show the real doctor). Those are never made by the autopilot: she uploads or
 * records the video any time before the slot, gets reminders as it comes closer, and a reel she has not filmed by its
 * time moves to the next slot (2 days after its first time it waits in "Needs you" instead).
 * Pure: no files, no Node APIs, so the phone app imports the same rules.
 */
import { clockLabel, postMoment } from './mentor-autopilot.js';
import { planDay, type MentorCard } from './mentor-card.js';
export { filmsIt } from './mentor-card.js';

/** A reel she has not filmed this long after its first planned time stops moving and waits in "Needs you". */
export const FILM_GRACE_MS = 2 * 86400_000;
const HOUR = 3600_000;

/** The first planned moment (before any move along the queue). */
export function firstMoment(card: Pick<MentorCard, 'day' | 'time' | 'movedFrom'>): Date | null {
  const m = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})$/.exec(card.movedFrom ?? '');
  return m ? postMoment({ day: m[1], time: m[2] }) : postMoment(card);
}
/** Not filmed 2 days after its first time: no more moving, it waits for her in "Needs you". */
export function filmOverdue(card: Pick<MentorCard, 'day' | 'time' | 'movedFrom'>, now: Date) {
  const first = firstMoment(card);
  return Boolean(first && now.getTime() - first.getTime() > FILM_GRACE_MS);
}

/** India hour (0-23) of a moment. */
const indiaHour = (at: Date) => new Date(at.getTime() + 5.5 * HOUR).getUTCHours();
const indiaDay = (at: Date) => new Date(at.getTime() + 5.5 * HOUR).toISOString().slice(0, 10);
/** No reminders between 10 pm and 7 am India time. */
export const quietHours = (now: Date) => { const h = indiaHour(now); return h >= 22 || h < 7; };

export type FilmAlertKind = 'new' | 'soon' | 'morning' | 'last';
/**
 * Which filming reminder is due now, or null. In order: when the script arrives (new), 2 days before (soon), 9 am on
 * the day (morning), 3 hours before (last). Only the latest open one is sent; the earlier ones are marked as sent with
 * it, so a script that arrives late never sends a burst. Keys carry the slot, so a reel that moved is reminded again.
 */
export function filmAlert(at: Date, sent: string[], now: Date): { kind: FilmAlertKind; mark: string[] } | null {
  const left = at.getTime() - now.getTime();
  if (left <= 0 || quietHours(now)) return null;
  const slot = at.toISOString();
  const keys: Record<FilmAlertKind, string> = { new: 'new', soon: `soon@${slot}`, morning: `morning@${slot}`, last: `last@${slot}` };
  const open: FilmAlertKind[] = ['new'];
  if (left <= 48 * HOUR && left > 3 * HOUR) open.push('soon');
  if (indiaDay(now) === indiaDay(at) && indiaHour(now) >= 9 && left > 3 * HOUR) open.push('morning');
  if (left <= 3 * HOUR) open.push('last');
  const latest = open[open.length - 1];
  if (sent.includes(keys[latest])) return null;
  return { kind: latest, mark: open.map((kind) => keys[kind]).filter((key) => !sent.includes(key)) };
}

/** "today at 1 pm", "tomorrow at 9 am", "Mon 21 Dec at 7 pm" ("on Mon 21 Dec …" with `on`; India time). */
export function whenLabel(at: Date, now: Date, on = false) {
  const day = indiaDay(at); const today = indiaDay(now); const tomorrow = indiaDay(new Date(now.getTime() + 86400_000));
  const time = clockLabel(new Date(at.getTime() + 5.5 * HOUR).toISOString().slice(11, 16));
  return `${day === today ? 'today' : day === tomorrow ? 'tomorrow' : `${on ? 'on ' : ''}${planDay(day, today).label}`} at ${time}`;
}

/** The words of each filming reminder. */
export function filmAlertText(kind: FilmAlertKind | 'missed' | 'overdue', title: string, at: Date, now: Date) {
  const when = whenLabel(at, now); const whenOn = whenLabel(at, now, true);
  switch (kind) {
    case 'new': return { title: 'New reel to film', body: `${title}: for ${when}. Upload your video any time before then.` };
    case 'soon': return { title: 'Film this reel when you have 10 minutes', body: `${title}: goes out ${whenOn}.` };
    case 'morning': return { title: `Today's ${when.replace(/^today at /, '')} reel needs your video`, body: `${title}: record it or upload it before then.` };
    case 'last': return { title: 'Last call: film it now', body: `${title} goes out ${whenOn}. Not filmed by then, it moves to the next slot.` };
    case 'missed': return { title: 'Not filmed in time', body: `${title}: moved to ${when}. Upload your video any time before then.` };
    case 'overdue': return { title: 'This reel still needs your video', body: `${title}: it waits in PractiReel until you film it.` };
  }
}

/**
 * How close a reel to film is, for its colour: later (more than 2 days: blue), soon (under 2 days: amber), due (today
 * or under 6 hours: red), late (its time has gone; it moves to the next slot).
 */
export type FilmUrgency = 'later' | 'soon' | 'due' | 'late';
export function filmUrgency(at: Date | null, now: Date): FilmUrgency {
  if (!at) return 'later';
  const left = at.getTime() - now.getTime();
  if (left <= 0) return 'late';
  if (left <= 6 * HOUR || indiaDay(at) === indiaDay(now)) return 'due';
  return left <= 48 * HOUR ? 'soon' : 'later';
}
/** The pill words: "Film by Fri", "Film by tomorrow", "Due in 5 h", "Due at 1 pm". */
export function filmDueText(at: Date | null, now: Date) {
  if (!at) return 'Film it';
  const left = at.getTime() - now.getTime(); const urgency = filmUrgency(at, now);
  if (urgency === 'late') return 'Time passed';
  if (urgency === 'due') return left < HOUR ? `Due in ${Math.max(1, Math.round(left / 60_000))} min` : left <= 6 * HOUR ? `Due in ${Math.round(left / HOUR)} h` : `Due at ${clockLabel(new Date(at.getTime() + 5.5 * HOUR).toISOString().slice(11, 16))}`;
  const day = indiaDay(at); const tomorrow = indiaDay(new Date(now.getTime() + 86400_000));
  // Filmed by the day before, so there is time to make it.
  const before = new Date(Date.parse(`${day}T12:00:00Z`) - 86400_000).toISOString().slice(0, 10);
  if (day === tomorrow || before <= indiaDay(now)) return 'Film by tomorrow';
  return `Film by ${new Date(`${before}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' })}`;
}

/** Where a reel of the mentor's week stands, as the phone groups it. */
export type WeekStage = 'needs' | 'film' | 'ready' | 'making' | 'script' | 'posted';
export const WEEK_STAGES: WeekStage[] = ['needs', 'film', 'ready', 'making', 'script', 'posted'];
/** One reel of the week, as GET /api/mentor-queue sends it. */
export type WeekItem = {
  /** The mentor script id (mentor-…), also the autopilot record id. */
  id: string; title: string; day: string; time: string; stage: WeekStage;
  film?: boolean; trial?: boolean; asked?: boolean; format?: string; seconds?: number; firstFrame?: string;
  /** The script, for the teleprompter (reels to film and scripts to check). */
  lines?: string[];
  /** Its reel once one exists, with what the reel row shows (cover, state, step). */
  projectId?: string; reel?: { state?: string; step?: string; coverUrl?: string; kind?: 'stick' } | null;
  /** Why it needs the owner (failed, not filmed, a stick skit to make by hand). */
  problem?: string;
  /** Planned for another time before it moved along the queue ("YYYY-MM-DD HH:MM"). */
  movedFrom?: string;
  /** R7: missed its time twice; the owner picks a time or skips it. */
  missed?: boolean;
  /** Made, but "Don't post it by itself": it waits in Ready to publish. */
  kept?: boolean;
  /** Being made by the autopilot in 10 minutes unless someone makes it first. */
  autoSoon?: boolean;
  /** Never made or posted by itself, and why (R-0, 2026-12-18: these showed "Auto at 7 pm"). */
  held?: string;
  /** Auto posting is off: nothing goes out by itself. */
  paused?: boolean;
  /** Written (or made) with rules older than the account's current list (mentor-rules.ts). */
  oldRules?: boolean;
  /** Its script is being written again with the new rules right now. */
  rewriting?: boolean;
  /** Owner: this made reel can be made again with the new rules. */
  canRemake?: boolean;
  /** A person approved its script (it posts as the plan says, and is never made again with new rules by itself). */
  approved?: boolean;
  /** Approved, but its reel has not started (voice checked, screen closed): show "Make it". */
  makeIt?: boolean;
  /** When PractiReel starts it by itself if nobody does (ISO), while that is still to come. */
  autoAt?: string;
};

/** Posting order inside a stage; "Needs you" and "Posted" put the newest first. */
export function sortWeek(items: WeekItem[]) {
  const at = (item: WeekItem) => postMoment(item)?.getTime() ?? Number.MAX_SAFE_INTEGER;
  return [...items].sort((a, b) => WEEK_STAGES.indexOf(a.stage) - WEEK_STAGES.indexOf(b.stage) || (a.stage === 'posted' ? at(b) - at(a) : at(a) - at(b)) || a.id.localeCompare(b.id));
}
