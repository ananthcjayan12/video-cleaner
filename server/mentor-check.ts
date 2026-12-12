/**
 * "Ask your mentor" (owner, 2026-12-12): paste a reel link in PractiReel and ask the Reels Mentor whether a reel like it
 * would work for this account's audience. PractiReel reads the reel (stick-source.ts: Gemini watches it), the mentor app
 * on this server judges it with the account's niche study, results, week plan and rules (POST /api/practireel/check,
 * with the mentor token), and the owner then makes their own version with the mentor's changes, or skips it. The
 * version is written like a planned mentor reel and waits under "From your mentor".
 * Pure: no files, no Node APIs, so the phone app imports the same types and labels.
 */
import type { MentorCard } from './mentor-card.js';

export type Verdict = 'make' | 'change' | 'skip';
export type MentorVerdict = {
  verdict: Verdict; headline: string; fit: string; keep: string[]; changes: Array<{ what: string; how: string }>;
  ruleIssues: string[]; when: string; day: string;
  /** The mentor's version, in the fields of a planned reel (none for a skip). */
  reel?: { topic?: string; hook?: string; format?: string; structure?: string; seconds?: number; trial?: boolean; first_frame?: string; on_screen_text?: string; metric?: string; why?: string };
};
/** What the phone sees of the reel that was read. */
export type CheckedReel = { url: string; platform: string; creator: string; topic: string; durationSec: number };
export type MentorCheck = {
  id: string; account: string; link: string; notes?: string; createdAt: string; finishedAt?: string;
  state: 'reading' | 'judging' | 'ready' | 'failed'; stage: string; error?: string;
  reel?: CheckedReel; verdict?: MentorVerdict;
  /** The owner's answer: their version was written (readyId), or skipped. */
  decision?: 'made' | 'skipped'; readyId?: string; making?: boolean; makeError?: string;
};

export const VERDICT_TEXT: Record<Verdict, string> = { make: 'Make it', change: 'Make it with changes', skip: 'Skip it' };

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const texts = (value: unknown, count: number, max: number) => (Array.isArray(value) ? value.map((item) => text(item, max)).filter(Boolean).slice(0, count) : []);

/** The mentor app's answer, kept to known fields at safe lengths; null when it is not a verdict. */
export function verdictFrom(raw: unknown): MentorVerdict | null {
  const r = raw as Record<string, unknown> | null;
  if (!r || typeof r !== 'object' || !['make', 'change', 'skip'].includes(r.verdict as string)) return null;
  const verdict = r.verdict as Verdict;
  const changes = (Array.isArray(r.changes) ? r.changes : []).map((c) => ({ what: text((c as { what?: unknown })?.what, 30) || 'Other', how: text((c as { how?: unknown })?.how, 400) })).filter((c) => c.how).slice(0, 5);
  const v = r.reel && typeof r.reel === 'object' && verdict !== 'skip' ? r.reel as Record<string, unknown> : null;
  const seconds = Number(v?.seconds);
  const reel = v ? Object.fromEntries(Object.entries({
    topic: text(v.topic, 200), hook: text(v.hook, 300), format: text(v.format, 80), structure: text(v.structure, 600),
    seconds: Number.isFinite(seconds) && seconds >= 10 && seconds <= 180 ? Math.round(seconds) : undefined, trial: v.trial === true ? true : undefined,
    first_frame: text(v.first_frame, 240), on_screen_text: text(v.on_screen_text, 160), metric: text(v.metric, 80), why: text(v.why, 400),
  }).filter(([, value]) => value !== undefined && value !== '')) as MentorVerdict['reel'] : undefined;
  return {
    verdict, headline: text(r.headline, 140) || VERDICT_TEXT[verdict], fit: text(r.fit, 700), keep: texts(r.keep, 3, 240), changes,
    ruleIssues: texts(r.rule_issues ?? r.ruleIssues, 3, 300), when: text(r.when, 200),
    day: typeof r.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.day) ? r.day : '',
    ...(reel && (reel.hook || reel.topic) ? { reel } : {}),
  };
}

/** What the script writer is told about the mentor's verdict (with the reel itself as the reference). */
export function checkConcept(verdict: MentorVerdict, note?: string): string {
  const reel = verdict.reel ?? {};
  const line = (label: string, value?: string | number) => (value !== undefined && String(value).trim() ? `${label}: ${String(value).trim()}` : '');
  return [
    'The account owner asked their growth mentor about the reference reel below. The mentor judged it against the account\'s audience, results and niche, and planned this version:',
    line('Topic', reel.topic), line('Opening line to start with (keep its idea; polish the words)', reel.hook), line('Format', reel.format), line('Structure', reel.structure),
    line('First frame (what is on screen in second one)', reel.first_frame), line('On-screen text over the first frame', reel.on_screen_text),
    reel.trial ? 'It goes out as a trial reel (shown to non-followers first), so it must work for people who do not know the account.' : '',
    line('It should improve', reel.metric), line('Why this version', reel.why),
    verdict.keep.length ? `Keep from the reference: ${verdict.keep.join('; ')}` : '',
    verdict.changes.length ? `The mentor's changes (follow them):\n${verdict.changes.map((c) => `- ${c.what}: ${c.how}`).join('\n')}` : '',
    verdict.ruleIssues.length ? `Leave out (the account must not say or show these): ${verdict.ruleIssues.join('; ')}` : '',
    note ? `The owner adds: ${note}` : '',
  ].filter(Boolean).join('\n').slice(0, 3000);
}

/** The card saved with the script, so it shows under "From your mentor" with its day and the reel it came from. */
export function askedCard(verdict: MentorVerdict, reel: CheckedReel | undefined, day: string): MentorCard {
  const v = verdict.reel ?? {};
  const url = reel && /^https:\/\/(www\.|m\.)?(instagram\.com|youtube\.com|youtu\.be)\/[\w./?=&-]{1,200}$/.test(reel.url) ? reel.url : undefined;
  const card: MentorCard = {
    day, plan: '', asked: true,
    topic: v.topic, format: v.format, seconds: v.seconds, trial: v.trial, why: v.why || verdict.headline, metric: v.metric,
    firstFrame: v.first_frame, onScreenText: v.on_screen_text,
    ...(reel ? { adapts: { creator: reel.creator.replace(/^@/, '').slice(0, 60), ...(url ? { url } : {}) } } : {}),
  };
  return { ...Object.fromEntries(Object.entries(card).filter(([, value]) => value !== undefined && value !== '')), day, plan: '' } as MentorCard;
}
