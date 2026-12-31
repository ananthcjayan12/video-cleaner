/**
 * Mentor autopilot (owner, 2026-12-13): a mentor script nobody has made by its posting time is made and posted by
 * itself. At the planned time (India) the account gets a notification; 10 minutes later, if the script is still
 * waiting, PractiReel approves it, records the voice, makes the reel (3 AI face moments of 1.2-3 s, the account's
 * other defaults) and posts it to Instagram as an auto-share trial reel: Instagram shares it with followers if it does well.
 * Pure: the timer and the work live in server/index.ts.
 */
import type { BriefCheck, CreativeBrief } from './creative-brief.js';
import { filmsIt, type MentorCard } from './mentor-card.js';
import { isUsageLimit, retryTime } from './usage-limit.js';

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
  state: 'notified' | 'making' | 'posting' | 'posted' | 'failed' | 'skipped' | 'held' | 'filming' | 'approved';
  /** A person approved its script (owner, 2026-12-15, after Pooja's 1 pm reel vanished): from then on this record keeps
   *  the reel and its slot until it is posted. "approved" = voice made or being made, reel not started yet; the
   *  autopilot starts it by itself (approvedStep) if nobody does. Never made again with new rules by itself. */
  approved?: { at: string; by?: string; /** "Approve & make the reel" (true) or "listen to the voice first" (false) */ reel: boolean };
  /** The approved script (as approved, edits included), to make the voice again if it failed. */
  script?: { title: string; lines: string[]; media?: Array<{ uploadId: string; note: string }>; instruction?: string; doctor?: string };
  /** The reel choices the phone sent when it was approved: the reel is made with these, not the automatic ones. */
  reelRequest?: Record<string, unknown>;
  /** Its creative brief and how the approved script kept to it (creative-brief.ts). */
  approvedExport?: string; brief?: CreativeBrief; briefChecks?: BriefCheck[];
  /** Times the autopilot tried to start an approved reel and it did not start (it gives up after APPROVED_TRIES). */
  tries?: number;
  error?: string; updatedAt: string;
  /** Her own video (a reel she filmed for the mentor's plan): posted as the plan says, as a trial reel or not. */
  film?: boolean; trial?: boolean;
  /** A reel she was to film, made with her AI face because no video came in time (owner, 2026-12-19): a normal post, never a trial. */
  filmAi?: boolean;
  /** "Don't post it by itself" (owner): made, it waits in Ready to publish until someone posts it. */
  kept?: boolean;
  /** Edited and saved in the phone editor (owner, 2026-12-17: an edit means a person checked it): normal = posts as a
   *  normal reel (the Save screen's switch, on by default unless the plan said trial); off = a trial reel. */
  checked?: { at: string; by?: string; normal: boolean };
  alerts?: string[];
  /** The owner put it at this slot (added a reel they made, or moved one): it keeps the slot and a reel already there moves on. */
  placedAt?: string;
  /** "YYYY-MM-DD HH:MM" it was first planned for, before the queue moved it (the queue keeps first-planned reels first). */
  movedFrom?: string;
  /** R7 (2026-12-18): moved once already because it missed its time; missing again sends it to Needs you. */
  missedOnce?: boolean;
  /** R7: missed its time twice (auto posting paused): it waits in Needs you (pick a time or skip), never posted by itself. */
  missedAt?: string;
  /** The rules version its script was written with (mentor-rules.ts); lower than the account's = made with old rules. */
  rulesVersion?: number;
  /** Its script is being written again with new rules (the mentor app holds it): the autopilot waits (rewriteWait). */
  rewriting?: string;
  /** Dropped or replaced in the Mentor (R3, 2026-12-18): the reel is never posted by itself, even if it was made. */
  dropped?: string;
  /** Made again with new rules before its slot: once finished it waits as "held" for its slot instead of posting. */
  early?: boolean;
  /** Made overnight by the night maker: held until its slot; a failure waits in "Needs you" (told in the 7 am summary). */
  night?: boolean;
  /** Its reel stopped at Claude's usage limit: it carries on by itself at `until` (limitWait); `tries` = waits so far. */
  limit?: { until: string; tries: number };
  /** PostPilot was down at the slot: when the sending is tried again (`at`), and how many of these tries were used. */
  resend?: { at?: string; tries: number };
  /** The owner was told, 2 hours before the slot, that this reel is not ready. */
  lateToldAt?: string;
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
  if (record.approved) return false; // a person approved this script: only marked "Old rules", made again only by the owner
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

/** An approved reel nobody started is started this long before its slot, so it is made in time (a reel takes 15-25 min). */
export const APPROVED_LEAD_MS = 40 * 60_000;
/** ...but never sooner than this after the approval: the person may still be listening to the voice. */
export const APPROVED_GRACE_MS = 10 * 60_000;
/** Starting an approved reel failed this many times: it waits in "Needs you" with a notification. */
export const APPROVED_TRIES = 2;

/**
 * Hard to follow, and nobody looked (2026-12-21: Jithu's 9 am and 1 pm reels were skipped for this, after 2 of 3 the day
 * before): the autopilot writes such a script again by itself, aimed at the lines the check got lost at, up to this many
 * times. A script that is still unclear stays held for the owner, as before: an unclear script never goes out.
 */
export const CLARITY_REPAIR_TRIES = 2;
/** Room a repair needs before the slot: writing it again (~3-5 min), then making the reel (15-45 min). */
export const CLARITY_REPAIR_LEAD_MS = 90 * 60_000;
/** Whether a script held only for its clarity is written again by itself now. */
export function clarityRepairDue(o: { clarityOnly: boolean; tries: number; at: Date | null; now: Date; rewriting?: string }): boolean {
  if (!o.clarityOnly || o.tries >= CLARITY_REPAIR_TRIES || !o.at) return false;
  if (o.at.getTime() - o.now.getTime() < CLARITY_REPAIR_LEAD_MS) return false;
  return !rewriteWait(o.rewriting, o.at, o.now);
}
/** What the writer is told: the check's own words about where a first-time viewer gets lost. */
export function clarityRepairNote(clarityWarning: string) {
  return `A first-time viewer, listening once, gets lost in this script. The check said: ${clarityWarning.replace(/^A first-time viewer gets lost at /, '')}. `
    + 'Write it again so every line can be followed by ear alone: where a line points at the screen (this list, this card, these numbers), '
    + 'say in words what it shows; name what "this" or "that" means; link each point to the topic and to what it means for the viewer. '
    + 'Keep the topic, what the first line promises, every planned point and the facts. The rules block still wins, and it must sound like the speaker talking naturally.';
}

/** A reel she films herself, still without her video this long before its slot, is made with her AI face + cloned voice
 *  instead (accounts whose mentor cadence says unfilmed: "ai_face"; owner, 2026-12-19). A reel takes 15-45 min. */
export const FILM_AI_LEAD_MS = 90 * 60_000;
/** Time to switch an unfilmed reel to the AI face: inside the lead window, before its slot (a missed slot is the queue's). */
export const filmAiDue = (at: Date, now: Date) => now.getTime() >= at.getTime() - FILM_AI_LEAD_MS && now.getTime() < at.getTime();

/**
 * A reel that stopped at Claude's usage limit (2026-12-22: Jithu's 7 pm reel stopped at 10:35 pm the night before, the
 * limit was back at midnight, and nothing tried again): it waits for the reset and carries on from the step that
 * stopped. Null = a real failure: another error, too many waits, or the reset is too long after the slot.
 */
export const LIMIT_TRIES = 6;
export function limitWait(o: { error?: string; failedAt: number; tries: number; slot: Date | null }): Date | null {
  if (!o.error || !isUsageLimit(o.error) || o.tries >= LIMIT_TRIES) return null;
  const until = retryTime(o.error, o.failedAt);
  return o.slot && until - o.slot.getTime() > TOO_LATE_MS ? null : new Date(until);
}
/** A reel that is not ready this long before its slot is told to the owner, once. */
export const LATE_ALERT_MS = 2 * 3600_000;
/** Whether to tell the owner now that this reel (waiting for the limit, or failed overnight) is not ready. */
export function lateAlertDue(record: Pick<AutopilotRecord, 'day' | 'time' | 'state' | 'night' | 'limit' | 'lateToldAt' | 'dropped'>, now: Date): boolean {
  if (record.lateToldAt || record.dropped) return false;
  if (!(record.state === 'making' && record.limit) && !(record.state === 'failed' && record.night)) return false;
  const at = postMoment(record); if (!at) return false;
  const left = at.getTime() - now.getTime();
  return left <= LATE_ALERT_MS && left > -TOO_LATE_MS;
}

/** When the autopilot starts an approved reel nobody started: 40 min before its slot, at least 10 min after the approval. */
export function approvedStartAt(record: Pick<AutopilotRecord, 'day' | 'time' | 'approved' | 'updatedAt'>): Date | null {
  const at = postMoment(record); if (!at) return null;
  const approvedAt = Date.parse(record.approved?.at ?? record.updatedAt ?? '');
  return new Date(Math.max(at.getTime() - APPROVED_LEAD_MS, Number.isFinite(approvedAt) ? approvedAt + APPROVED_GRACE_MS : 0));
}
/**
 * The next step for an approved reel whose reel has not started: wait, make (start it now), or late (its slot is more
 * than 6 hours gone, e.g. the app was off: it moves to the next slot instead of going out hours late).
 */
export function approvedStep(record: AutopilotRecord, now: Date): 'wait' | 'make' | 'late' | 'none' {
  if (record.state !== 'approved') return 'none';
  const at = postMoment(record); const start = approvedStartAt(record);
  if (!at || !start) return 'none';
  if (now.getTime() - at.getTime() > TOO_LATE_MS) return 'late';
  return now.getTime() >= start.getTime() ? 'make' : 'wait';
}
/**
 * Overnight making (owner, 2026-12-15, cost plan): tomorrow's scripts reach PractiReel at 6 pm (the mentor app); from
 * 10 pm to 6 am India time the night maker makes them, a few at a time, with their Claude steps on the Batch API (half
 * price) and the face clips back to back on one warm GPU. Each waits "held" for its slot; at 7 am one notification
 * says today's reels are ready. Anything not started by 6 am is made the normal way at its slot; one that failed waits in
 * "Needs you" (no notification in the night; the 7 am summary says so).
 */
export const NIGHT_START = '22:00';
export const NIGHT_END = '06:00';
export const NIGHT_SUMMARY_AT = '07:00';
/** Reels made at the same time at night (batches overlap; the face clips share the warm GPU). */
export const NIGHT_PARALLEL = 2;
/** Only reels whose slot is between 2 and 32 hours away. */
export const NIGHT_MIN_AHEAD_MS = 2 * 3600_000;
export const NIGHT_MAX_AHEAD_MS = 32 * 3600_000;
const istClock = (at: Date) => indiaSlot(at).time;
/** True between 10 pm and 6 am India time. */
export const isNight = (now: Date) => { const t = istClock(now); return t >= NIGHT_START || t < NIGHT_END; };
/** Whether a reel with this slot is made tonight. */
export function nightCandidate(slot: Date | null, now: Date) {
  if (!slot || !isNight(now)) return false;
  const ahead = slot.getTime() - now.getTime();
  return ahead >= NIGHT_MIN_AHEAD_MS && ahead <= NIGHT_MAX_AHEAD_MS;
}
/** Batch calls stop waiting at 6:30 am or 2 hours before the slot, whichever is first: the reel is ready in the morning. */
export function nightBatchUntil(slot: Date, now: Date): number {
  const { day, time } = indiaSlot(now);
  const morningDay = time >= NIGHT_START ? indiaSlot(new Date(now.getTime() + 86400_000)).day : day;
  return Math.min(Date.parse(`${morningDay}T06:30:00+05:30`), slot.getTime() - 2 * 3600_000);
}
/** "Today's 3 reels are ready" (7 am), with what needs a look. */
export function nightSummary(records: Array<Pick<AutopilotRecord, 'title' | 'time' | 'state'>>) {
  const ready = records.filter((r) => r.state === 'held').sort((a, b) => a.time.localeCompare(b.time));
  const look = records.filter((r) => r.state === 'skipped' || r.state === 'failed');
  if (!ready.length && !look.length) return null;
  const title = ready.length ? `Today's ${ready.length === 1 ? 'reel is' : `${ready.length} reels are`} ready` : "Today's reels need you";
  const parts = [ready.length ? ready.map((r) => `${clockLabel(r.time)} ${r.title}`).join(', ') : '',
    look.length ? `${look.length} need${look.length === 1 ? 's' : ''} you: open Needs you` : ''].filter(Boolean);
  return { title, body: `${parts.join('. ')}.`.slice(0, 180) };
}
/** How a reel the autopilot posts goes out: an automatic AI reel nobody checked as a trial; her own video or a reel a
 *  person approved as the mentor planned it (a trial only when the plan says trial); a reel edited in the phone editor as
 *  its Save screen said. An unfilmed reel made with her AI face (filmAi) is a normal post (owner, 2026-12-19). */
export const postsAsTrial = (record: Pick<AutopilotRecord, 'film' | 'approved' | 'trial' | 'checked' | 'filmAi'>) =>
  record.filmAi && !record.checked ? undefined
  : record.checked ? (record.checked.normal ? undefined : 'performance' as const)
    : ((record.film || record.approved) && !record.trial ? undefined : 'performance' as const);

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
/** A mentor reel planned as a stick-figure skit (its card's format names "stick"). */
export const isStickSkit = (card?: { format?: string }) => /\bstick\b/i.test(card?.format ?? '');
/**
 * A stick skit the autopilot makes by itself (owner, 2026-12-15: "its fine make stick skits"): the same voice + reel
 * pipeline as face reels, with stick scenes only (no AI face, no pictures).
 */
export function stickSkitRequest(title: string) {
  return { title, hybrid: { talking: { on: false }, broll: { on: false }, stick: { on: true, maxScenes: 12, hook: true } }, guide: 'auto' as const, media: [] as never[] };
}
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
export type QueueItem = { id: string; day: string; time?: string; film?: boolean; placedAt?: string; movedFrom?: string; missedOnce?: boolean };
/** needs: missed its time a second time; it stays where it is and waits in Needs you (R7). */
export type QueueMove = { id: string; day: string; time: string; missed: boolean; needs?: boolean };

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
    // R7 (2026-12-18, Black Spot moved 8 times): a reel moves once for a missed time; missing again, it stops moving and
    // waits in Needs you. Her own video keeps its 2-day grace (filmOverdue).
    if (due && !item.film && item.missedOnce) { moves.push({ id: item.id, day: item.day, time: item.time ?? DEFAULT_POST_TIME, missed: true, needs: true }); continue; }
    if (at.getTime() > previous.getTime()) { previous = at; continue; }
    const to = nextSlot(previous, times); previous = to;
    moves.push({ id: item.id, ...indiaSlot(to), missed: due });
  }
  return moves;
}

/**
 * What /api/mentor/script does with a script the Mentor sends for a reel already in PractiReel (R3, 2026-12-18).
 * Not made yet: written again in place. "Make again" (remake): made again. A new version of a made reel (newTopic: the
 * Mentor's replace or "use this version"): the made reel is stopped and the new script written. Anything else already
 * made is never written a second time: a retry or rewrite of a made reel used to write a new script beside it, so one
 * plan item gave two reels. Her own video, a reel kept for the owner, one made by hand, or one going out stay as they are.
 */
export function mentorWriteDecision(o: { replaces: boolean; old: boolean; inPlace: boolean; remake: boolean; rulesOnly: boolean; newTopic: boolean;
  record?: Pick<AutopilotRecord, 'state' | 'film' | 'kept'> }): { write: 'fresh' | 'in-place' | 'remake' | 'new-topic' } | { made: string } {
  const { record } = o;
  if (o.inPlace) return { write: 'in-place' };
  if (o.remake) return { write: 'remake' };
  if (o.newTopic && record && !record.film && !record.kept && record.state !== 'posting' && record.state !== 'posted') return { write: 'new-topic' };
  if (o.replaces && (o.old || record)) {
    if (!record) return { made: 'It was made by hand.' };
    if (record.film) return { made: 'It is her own video.' };
    if (record.kept) return { made: 'You kept it to post yourself.' };
    if (record.state === 'posted') return { made: 'It is posted already.' };
    if (record.state === 'held') return { made: 'It is made and waits for its slot: use "Make again" to change it.' };
    return { made: 'It is being made or posted already.' };
  }
  if (o.rulesOnly) return { made: 'It was made by hand.' };
  return { write: 'fresh' };
}
