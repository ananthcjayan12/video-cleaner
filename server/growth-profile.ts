import { createHash } from 'node:crypto';
import { countedPoints, endingOf, opensAs } from './creative-brief.js';

/**
 * What the Customers dashboard may know about a clinic for its growth plans (owner's handoff, 2026-12-30): a short list
 * of fields, built one by one. Logins, passwords, phone numbers, emails and costs never go through here, so nothing has
 * to be stripped later (GET /api/mentor/growth-profiles, mentor token only).
 *
 * Every field that PractiReel does not hold is null, never a guess: a clinic in Kerala is not assumed to speak
 * Malayalam, and an Instagram handle is not proof that Instagram is connected.
 */
export type GrowthProfile = {
  id: string; name: string; doctor: string | null; clinic: string | null; niche: string | null;
  /** The handle typed in PractiReel. Whether PostPilot can really read or post to it is checked there. */
  instagram: string | null;
  /** Languages somebody chose for the scripts. Empty = nobody chose; `writesIn` is then only the writer's default. */
  languages: Array<'ml' | 'en'>; writesIn: 'ml' | 'en';
  serviceArea: string | null; about: string | null;
  /** PractiReel has no field for these yet; they are asked for in Customers when an action needs them. */
  audience: null; services: null; goals: null; consent: null;
  cadence: { reelsPerMonth: number | null };
  recording: { aiFace: boolean; stickReels: boolean };
  lifecycle: 'active' | 'paused'; createdAt: string | null;
  /** Newest change of the files it was read from, and a digest of the fields above (same digest = nothing to do). */
  changedAt: string; revision: string;
};

const text = (value: unknown, max: number) => { const clean = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''; return clean || null; };
const record = (value: unknown) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {}) as Record<string, unknown>;

export function growthProfile(input: { workspace: unknown; clinic?: unknown; studio?: unknown; paused?: boolean; changedAt: Date | string }): GrowthProfile {
  const w = record(input.workspace); const c = record(input.clinic); const s = record(input.studio);
  const chosen = s.scriptLanguage === 'english' ? 'en' as const : s.scriptLanguage === 'malayalam' ? 'ml' as const : null;
  const limit = Number(w.reelsPerMonth);
  const fields = {
    id: String(w.id ?? ''), name: text(w.name, 120) ?? String(w.id ?? ''), doctor: text(c.doctorName, 120), clinic: text(c.clinicName, 120), niche: text(w.niche, 40),
    instagram: text(w.instagram, 60)?.replace(/^@/, '').toLowerCase() ?? null,
    languages: chosen ? [chosen] : [], writesIn: chosen ?? 'ml' as const,
    serviceArea: text(c.place, 120), about: text(c.about, 400),
    audience: null, services: null, goals: null, consent: null,
    cadence: { reelsPerMonth: Number.isFinite(limit) && limit > 0 ? limit : null },
    recording: { aiFace: Boolean(s.faceLook && s.cloneVoiceId), stickReels: w.stickReels === true },
    lifecycle: input.paused ? 'paused' as const : 'active' as const, createdAt: text(w.createdAt, 40),
  };
  return { ...fields, changedAt: new Date(input.changedAt).toISOString(), revision: createHash('sha256').update(JSON.stringify(fields)).digest('hex').slice(0, 16) };
}

/** The reason in the switch file: one clinic can be paused while the others keep posting (Customers → Operations). */
export type AccountPauses = Record<string, { at: string; reason?: string }>;
export const accountPaused = (autopost: { paused?: AccountPauses } | undefined, account: string) => Boolean(autopost?.paused?.[account]);
export function setAccountPause(pauses: AccountPauses | undefined, account: string, on: boolean, reason?: string, now = new Date()): AccountPauses {
  const next = { ...(pauses ?? {}) };
  if (!on) delete next[account];
  else next[account] = next[account] ?? { at: now.toISOString(), ...(text(reason, 160) ? { reason: text(reason, 160)! } : {}) };
  return next;
}

/** What a published reel was like, for learning what works: facts, never what was said. */
export type ReelFacts = { mediaId: string; postedAt: string | null; trial: boolean; mode: 'film' | 'ai' | 'stick' | null; seconds: number | null; language: string | null; opening: 'question' | 'statement' | null; ending: string | null;
  list: boolean | null; wordsPerSecond: number | null; pictureShare: 'few' | 'half' | 'many' | null; captionLength: number | null; title: string };
const SCRIPTS: Array<[string, RegExp]> = [['ml', /[\u0D00-\u0D7F]/g], ['hi', /[\u0900-\u097F]/g], ['ta', /[\u0B80-\u0BFF]/g], ['kn', /[\u0C80-\u0CFF]/g], ['te', /[\u0C00-\u0C7F]/g], ['en', /[A-Za-z]/g]];
/** The language of a transcript by its letters; Malayalam reels carry many English words, so 40% is enough for it. */
export function spokenIn(said: string): string | null {
  const count = SCRIPTS.map(([id, re]) => [id, said.match(re)?.length ?? 0] as const); const all = count.reduce((n, [, c]) => n + c, 0); if (all < 40) return null;
  const local = count.filter(([id]) => id !== 'en').sort((a, b) => b[1] - a[1])[0]; if (local[1] / all >= 0.4) return local[0];
  return local[1] / all <= 0.1 ? 'en' : 'mixed';
}
/** Sentences from timed words: an end mark, or a pause of half a second. */
export function spokenLines(words: Array<{ text: string; start?: number; end?: number }>): string[] {
  const out: string[] = []; let line: string[] = [];
  words.forEach((word, n) => { line.push(word.text); const next = words[n + 1]; if (!next || /[.?!।]["'”]?$/.test(word.text) || (next.start ?? 0) - (word.end ?? 0) > 0.5 && line.length >= 3) { out.push(line.join(' ')); line = []; } });
  return out;
}
export function reelFacts(project: unknown, job: unknown): ReelFacts | null {
  const p = record(project); const post = record(p.instagramPost); if (!post.mediaId) return null;
  const j = record(job); const options = record(j.options); const hybrid = record(options.hybrid); const share = record(hybrid.broll).cardShare; const pkg = record(j.package);
  const words = (record(p.transcript).words ?? []) as Array<{ text: string; start?: number; end?: number }>; const lines = Array.isArray(words) ? spokenLines(words) : [];
  const last = words.length ? Number(words[words.length - 1].end) : 0; const seconds = Number(j.finalSeconds) || Number(record(p.media).duration) || null;
  const talking = record(hybrid.talking);
  return { mediaId: String(post.mediaId), postedAt: text(p.postedAt, 40), trial: post.trial === true, title: text(p.name, 120) ?? 'Reel',
    mode: !job ? null : options.hybrid ? (options.cameraFace ? 'film' : talking.on === false && record(hybrid.broll).on === false ? 'stick' : 'ai') : options.miniature ? null : 'film',
    seconds: seconds ? Math.round(seconds) : null, language: spokenIn(words.map((word) => word.text).join(' ')), opening: lines.length ? opensAs(lines[0]) : null, ending: lines.length ? endingOf(lines) ?? null : null, list: lines.length ? countedPoints(lines) >= 2 : null,
    wordsPerSecond: words.length > 20 && last > 5 ? Math.round(words.length / last * 100) / 100 : null, pictureShare: !options.hybrid || options.cameraFace || typeof share !== 'number' ? null : share < 0.4 ? 'few' : share < 0.65 ? 'half' : 'many',
    captionLength: typeof pkg.caption === 'string' && pkg.caption ? pkg.caption.replace(/#[^\s#]+/gu, '').trim().length : null };
}
export const spokenLanguages = (reels: ReelFacts[]) => { const out: Record<string, number> = {}; for (const { language } of reels) if (language) out[language] = (out[language] ?? 0) + 1; return out; };

/** The mentor's address: a fixed one from the environment (a staging copy), else whoever owns the week. */
export function mentorAddress(env: { MENTOR_URL?: string; CUSTOMERS_URL?: string }, ownerFile: () => string): string {
  const clean = (url: string) => url.replace(/\/$/, ''); if (env.MENTOR_URL) return clean(env.MENTOR_URL);
  let owner = ''; try { owner = String((JSON.parse(ownerFile()) as { weekly?: string }).weekly ?? ''); } catch { /* no file: the old Mentor */ }
  return owner === 'growth' ? clean(env.CUSTOMERS_URL || 'http://127.0.0.1:3095') : 'http://127.0.0.1:3093';
}
