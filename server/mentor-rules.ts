/**
 * Script rules the account's owner approved in the Reels Mentor app (mentor.srshti.co.in, owner 2026-12-11): the mentor
 * reads the account's Instagram insights every day and proposes rules ("line 1 states the owner's loss or a ₹ number");
 * approved ones are written to brands/<id>/mentor-rules.json, and every script writer for that account follows them
 * (talk-to-camera/stick scripts and duo dialogues), not only scripts written from the content plan.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { brandDir } from './brand-theme.js';

export const mentorRulesFile = (workspaceId: string) => path.join(brandDir(workspaceId), 'mentor-rules.json');

/** One approved rule: a fixed id (R7), the part of the reel it is about, and its text (mentor app rules.mjs). */
export type MentorRule = { id: string; part: string; text: string };
/** The account's one rule list (owner, 2026-12-15). `version` goes up on every change; a script written with a lower
 *  version was written with old rules (the mentor app rewrites those still to come). Older files (a plain list) are version 0. */
export type MentorRuleList = { version: number; rules: MentorRule[] };
/** The order the writer reads rules in: the reel from its topic and first frame to its caption. */
export const RULE_PARTS = ['topic', 'frame', 'opening', 'points', 'length', 'ending', 'caption', 'compliance', 'tone', 'other'];
/** A sanity cap only: the mentor app asks the owner to merge rules long before this (never a silent drop of the newest). */
export const MAX_RULES = 30;

export function parseMentorRuleList(data: unknown): MentorRuleList {
  const raw = (data && typeof data === 'object' ? (data as { rules?: unknown; version?: unknown }) : {});
  const list = Array.isArray(raw.rules) ? raw.rules : [];
  const rules = list.map((rule, index): MentorRule | null => {
    if (rule && typeof rule === 'object') {
      const r = rule as { id?: unknown; part?: unknown; text?: unknown };
      const text = String(r.text ?? '').replace(/\s+/g, ' ').trim().slice(0, 300);
      const part = RULE_PARTS.includes(String(r.part)) ? String(r.part) : 'other';
      return text ? { id: String(r.id ?? `R${index + 1}`), part, text } : null;
    }
    const text = String(rule ?? '').replace(/\s+/g, ' ').trim().slice(0, 300);
    return text ? { id: `R${index + 1}`, part: 'other', text } : null;
  }).filter((rule): rule is MentorRule => Boolean(rule));
  const ordered = rules.map((rule, index) => ({ rule, index })).sort((a, b) => RULE_PARTS.indexOf(a.rule.part) - RULE_PARTS.indexOf(b.rule.part) || a.index - b.index).map((x) => x.rule);
  return { version: Number(raw.version) || 0, rules: ordered.slice(0, MAX_RULES) };
}

export async function loadMentorRuleList(workspaceId: string): Promise<MentorRuleList> {
  try { return parseMentorRuleList(JSON.parse(await fs.readFile(mentorRulesFile(workspaceId), 'utf8'))); } catch { return { version: 0, rules: [] }; }
}

/** The rule texts in reel order, as every script writer gets them. */
export async function loadMentorRules(workspaceId: string): Promise<string[]> {
  return (await loadMentorRuleList(workspaceId)).rules.map((rule) => rule.text);
}

export function cleanRules(rules: unknown): string[] {
  return parseMentorRuleList({ rules }).rules.map((rule) => rule.text);
}

/** The prompt block; rules the brief already carries (scripts from the content plan) are not repeated. */
/**
 * Owner, 2026-12-15: "our main priority is understanding". Timings in the first 3 seconds (what stops the scroll) stay
 * strict; a later timing may slip a little when the extra seconds make the reel easier to follow.
 */
// Owner, 2026-12-18: strict seconds made Pooja's openings clipped ("Doctor, braces എന്നാ ഇരുമ്പ് കമ്പി."): timings guide, speech wins.
export const TIMING_TOLERANCE = 'TIMINGS: the seconds in these rules are guides from word-count estimates, not limits: a line may run a few seconds longer when that is how a person would naturally say it. Never clip a sentence to hit a second.';
export function mentorRulesBlock(rules: string[] | undefined, alreadyIn = ''): string {
  const fresh = (rules ?? []).filter((rule) => !alreadyIn.includes(rule));
  if (!fresh.length) return '';
  // Owner, 2026-12-15 ("scripts feel mechanical"): the rules fix what happens and when; a phrase quoted in a rule was
  // copied word for word into every reel ("ഞാൻ നോക്കുന്നത് 2 കാര്യം"), so it is marked as an example of the kind of line.
  return `WHAT THIS ACCOUNT'S INSTAGRAM RESULTS PROVED (rules the owner approved from the reel insights; follow them, and where they clash with the general method above, these win; but never over sounding like a real person talking: if a rule would make a line sound unnatural, keep its intent and say it naturally):\n- ${fresh.join('\n- ')}\nThese rules decide WHAT happens and WHEN (the topic, line 1, the count, the timings, the ending). They do not choose your words: a phrase quoted in a rule shows the kind of line; say it in your own natural words, a little differently each reel.\n${TIMING_TOLERANCE}`;
}

// ---------------------------------------------------------------- the mentor app writes scripts through PractiReel
/**
 * The Reels Mentor app (same server) asks PractiReel to write each reel of an approved week plan with the account's
 * own writer (language, persona, CTA, approved rules). It authenticates with this token, not a login: the file
 * <config>/mentor-token (mode 600) is made on first start and read by the mentor app.
 */
export const mentorTokenFile = (configDir: string) => path.join(configDir, 'mentor-token');
export async function ensureMentorToken(configDir: string): Promise<string> {
  const file = mentorTokenFile(configDir);
  try { const token = (await fs.readFile(file, 'utf8')).trim(); if (token.length >= 32) return token; } catch { /* make one */ }
  const token = randomBytes(32).toString('base64url');
  await fs.mkdir(configDir, { recursive: true });
  await fs.writeFile(file, `${token}\n`, { mode: 0o600 });
  return token;
}
export function mentorTokenMatches(expected: string, given: unknown): boolean {
  if (!expected || typeof given !== 'string') return false;
  const a = Buffer.from(expected); const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** The brief for one planned reel, as the script writer gets it. */
export type MentorReel = { hook?: string; topic?: string; format?: string; structure?: string; seconds?: number; trial?: boolean; metric?: string; why?: string; inspiration?: string;
  first_frame?: string; on_screen_text?: string; cover?: string; series?: string; compliance?: string; inspired_by?: string;
  /** For a trial: the ONE variable it tests ("Length: 15 s vs the ~50 s trials"). */
  test?: string;
  /** A real viewer comment, word for word (mentor-card.ts MentorCard.comment). */
  comment?: string };
export function mentorConcept(reel: MentorReel): string {
  const line = (label: string, value?: string) => (value?.trim() ? `${label}: ${value.trim()}` : '');
  return [
    'A reel from this week\'s plan by the account\'s growth mentor (built from its Instagram insights).',
    line('Topic', reel.topic), line('Opening idea (keep its idea and number, but say it in the speaker\'s own natural words, not this wording or punctuation; a format label in it such as "Ranked", "You asked" or "Patient says" is dropped, never said)', reel.hook),
    line('Format', reel.format), // Owner, 2026-12-18: "keep the series' opening" made Pooja say "Ranked", "You asked", "Patient says" aloud.
    line('Series it belongs to (it sets the reel\'s shape, title and on-screen label; the series name is never said aloud, the shape is what viewers recognise)', reel.series), line('Structure', reel.structure),
    line('First frame (what is on screen in second one)', reel.first_frame), line('On-screen text over the first frame', reel.on_screen_text),
    /\b(chart|diagram|list|table|card|grid|infographic|labels?)\b/i.test(`${reel.structure ?? ''} ${reel.format ?? ''}`) ? 'The structure names a chart, list or diagram: that picture will be made and kept on screen, so the words point at it ("ഈ chart-ൽ…") and it may carry part of the answer; the script still delivers everything line 1 promises.' : '',
    reel.trial ? 'It goes out as a trial reel (shown to non-followers first), so it must work for people who do not know the account.' : '',
    line('This trial tests', reel.test),
    // Owner, 2026-12-15: a real comment is shown as a reply card in the first seconds; the words answer it, never reword it.
    reel.comment?.trim() ? `A REAL VIEWER COMMENT this reel answers (shown on screen as an Instagram reply card in the first 3 seconds, exactly as written): "${reel.comment.trim()}". Line 1 reacts to it the way the creator would really say it (a doctor: "reel-ന് താഴെ ഒരാൾ ചോദിച്ചു…", never the label "You asked"); never quote it differently, never name or describe who wrote it.` : '',
    // Owner, 2026-12-15: understanding first; the planned length may stretch (lengthRange in stick-narration.ts).
    reel.seconds ? `Planned length: about ${reel.seconds} seconds. Aim for it; understanding comes first, so it may run a little longer when the promise needs it (the exact limit is given below).` : '',
    line('It should improve', reel.metric), line('Why this reel', reel.why),
    line('Rules this account must follow in every line (legal and ethical; never break them for impact)', reel.compliance),
    line('A proven reel in this niche that it adapts (borrow the pattern: hook promise, format, pacing; never copy its words or claim its results)', reel.inspiration),
  ].filter(Boolean).join('\n').slice(0, 3000);
}
