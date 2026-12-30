/**
 * What a script from the Reels Mentor carries, so PractiReel can show it apart from other scripts (owner, 2026-12-12:
 * "scripts coming from the mentor should be shown separately"): the planned posting day, format, trial or not, why
 * the mentor planned it, the first frame, and the viral reel it adapts.
 * Pure: no files, no Node APIs, so the phone app imports the same type and day helpers.
 */
import type { CreativeBrief } from './creative-brief.js';

export type MentorCard = {
  /** Planned posting day (YYYY-MM-DD) and the week the plan starts. */
  day: string; plan: string;
  /** Planned posting time on that day (HH:MM, India), when the mentor plans several reels a day. */
  time?: string;
  /** Where it was planned before auto posting was paused and it moved along the queue ("YYYY-MM-DD HH:MM"). */
  movedFrom?: string;
  /** R7 (2026-12-18): moved once already because it missed its time; missing again sends it to Needs you. */
  missedOnce?: boolean;
  /** R7: missed its time twice (auto posting paused): it waits in Needs you (pick a time or skip), never posted by itself. */
  missedAt?: string;
  /** The owner put it at this slot: it keeps it and a reel already there moves on (mentor-autopilot.ts queueOrder). */
  placedAt?: string;
  /** She films it herself on her phone (mentor-week.ts): never made by the autopilot; she uploads her video. */
  film?: boolean;
  /** Written from a reel the owner asked the mentor about (mentor-check.ts), not from the week plan. */
  asked?: boolean;
  topic?: string; format?: string; seconds?: number; trial?: boolean; series?: string;
  /** The mentor's beat plan and what is on screen (e.g. "a 3x3 bite chart stays on screen"): the reel's director makes it. */
  structure?: string;
  why?: string; metric?: string; firstFrame?: string; onScreenText?: string;
  /** The niche reel it adapts: its creator, how many times their usual plays, and its link. */
  adapts?: { creator: string; times?: number; url?: string };
  /**
   * A REAL viewer comment the reel answers (owner, 2026-12-15): its exact words, picked by the mentor from the comments
   * the phone read (never reworded, never the commenter's name). Shown as an Instagram-style reply card (viewerComment).
   */
  comment?: string;
  /** What Customers asked of this reel, control by control, and the test it belongs to (creative-brief.ts). */
  /** The request of Customers that wrote it: found again after a restart, so asking twice never writes two. */
  requestId?: string;
  brief?: CreativeBrief;
};

type Reel = { film?: unknown; time?: unknown; topic?: unknown; format?: unknown; structure?: unknown; seconds?: unknown; trial?: unknown; series?: unknown; why?: unknown; metric?: unknown;
  first_frame?: unknown; on_screen_text?: unknown; inspiration?: unknown; inspired_by?: unknown; comment?: unknown };

const text = (value: unknown, max: number) => {
  const clean = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
  return clean || undefined;
};
const clockTime = (value: unknown) => {
  const m = typeof value === 'string' ? /^(\d{1,2}):(\d{2})/.exec(value.trim()) : null;
  return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? `${m[1].padStart(2, '0')}:${m[2]}` : undefined;
};
/** "13:00" -> "1 pm", "09:30" -> "9:30 am" */
export const timeLabel = (time?: string) => {
  const m = time ? /^(\d{2}):(\d{2})$/.exec(time) : null; if (!m) return '';
  const hour = Number(m[1]); return `${hour % 12 || 12}${m[2] === '00' ? '' : `:${m[2]}`} ${hour < 12 ? 'am' : 'pm'}`;
};
const isoDay = (value: unknown) => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.slice(0, 10)) ? value.slice(0, 10) : '');

/** Format words that mean "she films it on her phone" when the mentor did not send `film: true`. */
const FILM_FORMAT = /\b(real[- ]?camera|phone (video|camera)|own (phone|camera)|camera session|filmed by (her|him|the doctor)|(she|he|you) films?\b|selfie video)/i;
/** A reel the doctor films herself (her real phone video), from the mentor's flag or its format. */
export const filmsIt = (card?: Pick<MentorCard, 'film' | 'format'>) => Boolean(card && (card.film === true || FILM_FORMAT.test(card.format ?? '')));

/** The card saved with a mentor script, from the plan item the mentor app sends (POST /api/mentor/script). */
export function mentorCard(reel: Reel, day: unknown, plan: unknown): MentorCard {
  const seconds = Number(reel.seconds);
  const card: MentorCard = {
    day: isoDay(day), plan: isoDay(plan), time: clockTime(reel.time),
    topic: text(reel.topic, 160), format: text(reel.format, 80), series: text(reel.series, 80), structure: text(reel.structure, 400),
    seconds: Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds) : undefined, trial: reel.trial === true ? true : undefined,
    film: reel.film === true || FILM_FORMAT.test(typeof reel.format === 'string' ? reel.format : '') ? true : undefined,
    why: text(reel.why, 400), metric: text(reel.metric, 80), firstFrame: text(reel.first_frame, 240), onScreenText: text(reel.on_screen_text, 160),
    comment: text(reel.comment, 300),
  };
  // the mentor app describes the adapted reel as "@creator's reel, 5.2x their usual plays, 31 s. Hook: ..."
  const from = typeof reel.inspiration === 'string' ? reel.inspiration.match(/^@([\w.]{1,40})'s reel(?:, ([\d.]+)x)?/) : null;
  const url = typeof reel.inspired_by === 'string' && /^https:\/\/(www\.)?instagram\.com\/[\w./?=&-]{1,200}$/.test(reel.inspired_by) ? reel.inspired_by : undefined;
  if (from) card.adapts = { creator: from[1], ...(from[2] && Number(from[2]) > 0 ? { times: Number(from[2]) } : {}), ...(url ? { url } : {}) };
  return { ...Object.fromEntries(Object.entries(card).filter(([, value]) => value !== undefined)), day: card.day, plan: card.plan } as MentorCard;
}

/** Local calendar day as YYYY-MM-DD. */
export const todayIso = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

/** "SUN" + "13" for the day tile, "Sun 13 Dec" for text, and whether it is today or already past. */
export function planDay(day: string, today = todayIso()) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(day) ? new Date(`${day}T12:00:00`) : null;
  if (!date || Number.isNaN(date.getTime())) return { weekday: '', date: '', label: 'No day set', when: 'later' as const };
  const weekday = date.toLocaleDateString('en-GB', { weekday: 'short' });
  return { weekday: weekday.toUpperCase(), date: String(date.getDate()), label: `${weekday} ${date.getDate()} ${date.toLocaleDateString('en-GB', { month: 'short' })}`,
    when: day === today ? 'today' as const : day < today ? 'past' as const : 'later' as const };
}

/** Mentor scripts in posting order (a day already gone first, so it is not forgotten; same day by time), then the newest. */
export function byPlanDay<T extends { createdAt: string; mentor?: MentorCard }>(scripts: T[]): T[] {
  return [...scripts].sort((a, b) => (a.mentor?.day || '9999').localeCompare(b.mentor?.day || '9999') || (a.mentor?.time || '99').localeCompare(b.mentor?.time || '99') || b.createdAt.localeCompare(a.createdAt));
}

/** "1 pm · Trial reel · Myth vs fact · 45 s" */
export function mentorFacts(card: MentorCard) {
  return [timeLabel(card.time), card.trial ? 'Trial reel' : '', card.format ?? '', card.seconds ? `${card.seconds} s` : ''].filter(Boolean).join(' · ');
}
