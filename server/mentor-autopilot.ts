/**
 * Mentor autopilot (owner, 2026-12-13): a mentor script nobody has made by its posting time is made and posted by
 * itself. At the planned time (India) the account gets a notification; 10 minutes later, if the script is still
 * waiting, PractiReel approves it, records the voice, makes the reel (3 AI face moments of 1.2-3 s, the account's
 * other defaults) and posts it to Instagram as a trial reel that stays a trial until the owner shares it.
 * Pure: the timer and the work live in server/index.ts.
 */
import type { MentorCard } from './mentor-card.js';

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
  state: 'notified' | 'making' | 'posting' | 'posted' | 'failed' | 'skipped';
  error?: string; updatedAt: string;
};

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
  if (!card || card.asked) return 'none';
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
      talking: { on: true, count: 3, minSec: 1.2, maxSec: 3, size: 720 },
      broll: { on: true, faceBg: true, cardShare: photoFirst ? 0.5 : 0.25 },
      stick: { maxScenes: photoFirst ? 0 : 3 },
    },
    guide: 'auto' as const, media: [] as never[],
  };
}
