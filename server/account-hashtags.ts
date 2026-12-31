/** An account's own post-description rules, from brands/<workspaceId>/hashtags.json:
 *  { "always": ["#goa", ...], "max": 5, "keywords": ["spa in goa", ...] }
 *  - always: hashtags on every post (owner, 2026-12-31, GoAsian Wellness). They come first, then the reel's own, up to max.
 *  - max: Instagram allows 5 hashtags a post since 18 Dec 2025 (30 before); without max the old 30 stays.
 *  - keywords: search phrases worked into the description text itself (owner, 2026-12-31), as many as fit naturally.
 *  Applied when the caption is written and again when a post is sent, so reels made earlier follow the rules too. */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { brandDir } from './brand-theme.js';

/** Instagram's caption limit, hashtags included. */
export const CAPTION_LIMIT = 2200;
const tag = (raw: unknown) => `#${String(raw ?? '').trim().replace(/^#+/, '').replace(/\s+/g, '')}`;
export type PostRules = { always: string[]; max: number; keywords: string[] };

export async function postRules(workspaceId: string): Promise<PostRules> {
  const raw = await fs.readFile(path.join(brandDir(workspaceId), 'hashtags.json'), 'utf8').then((text) => JSON.parse(text) as { always?: unknown; max?: unknown; keywords?: unknown }, () => null);
  const max = Math.round(Number(raw?.max)); const list = (value: unknown) => (Array.isArray(value) ? value : []);
  return { always: list(raw?.always).map(tag).filter((t) => t.length > 1).slice(0, 30), max: max >= 1 && max <= 30 ? max : 30,
    keywords: [...new Set(list(raw?.keywords).map((k) => String(k ?? '').trim().replace(/\s+/g, ' ')).filter((k) => k.length > 2 && k.length < 80))].slice(0, 80) };
}

/** The account's tags first, then the reel's own that are not there yet (letter case ignored), up to max. */
export function withAlwaysHashtags(tags: string[] = [], always: string[] = [], max = 30): string[] {
  const out: string[] = []; const seen = new Set<string>();
  for (const t of [...always, ...tags].map(tag)) if (t.length > 1 && !seen.has(t.toLowerCase())) { seen.add(t.toLowerCase()); out.push(t); }
  return out.slice(0, max);
}
export async function accountHashtags(workspaceId: string, tags: string[] = []): Promise<string[]> {
  const rules = await postRules(workspaceId); return withAlwaysHashtags(tags, rules.always, rules.max);
}

/** Caption + hashtag line within Instagram's 2,200 characters: cut at the last paragraph or sentence end that fits. */
export function fitCaption(caption: string, hashtagLine = ''): string {
  const room = CAPTION_LIMIT - (hashtagLine ? hashtagLine.length + 2 : 0); const text = caption.trim();
  if (text.length <= room) return text;
  const cut = text.slice(0, room); const end = Math.max(cut.lastIndexOf('\n'), cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return (end > room * 0.6 ? cut.slice(0, end + 1) : cut).trim();
}

/** Seeded shuffle, so each reel puts other phrases first and the descriptions do not all read the same. */
function shuffled<T>(items: T[], seed: string): T[] {
  let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const out = [...items]; for (let i = out.length - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; const j = h % (i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/** What the caption writer is told for an account with search phrases ('' when it has none). */
export function keywordNote(rules: PostRules, clinic: { clinicName?: string; place?: string; phone?: string; hours?: string }, seed: string): string {
  if (!rules.keywords.length) return '';
  const name = clinic.clinicName || 'the clinic'; const book = [clinic.phone && `call or WhatsApp ${clinic.phone}`, clinic.hours].filter(Boolean).join(', ');
  return [
    `DESCRIPTION FOR SEARCH (the clinic's standing request): Instagram search reads the caption text, so this caption is a full description of 1,750 to 2,050 characters, never more (Instagram allows ${CAPTION_LIMIT} including the hashtags).`,
    '1. First line, under 125 characters: a hook about this reel\'s own topic (it is all people see before "more").',
    '2. Then 3 to 5 short paragraphs on what the reel says, in plain English, only what the speaker actually says.',
    `3. Then one or two paragraphs about ${name}${clinic.place ? ` (${clinic.place}, India)` : ''} that work in AS MANY of the search phrases below as fit naturally, at least 30 (all of them if they fit), each written exactly as given (only the capital letters may change), spread through full sentences, never a bare list or a line of keywords. Phrases closest to this reel's topic first. Use each phrase once.`,
    '   The "best ..." phrases are what people type into search: write them that way (for example "If you are searching for the best spa in Goa, ..."), never as a claim that the clinic is the best.',
    `4. Last line: how to book${book ? ` (${book})` : ''}.`,
    `Search phrases (any order): ${shuffled(rules.keywords, seed).join('; ')}.`,
    `Hashtags: Instagram allows only ${Math.min(rules.max, 30)}; give at most ${Math.min(rules.max, 30)}.`,
  ].join('\n');
}
