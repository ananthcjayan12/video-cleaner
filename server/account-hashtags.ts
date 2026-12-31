/** Hashtags an account wants on every post (owner, 2026-12-31, GoAsian Wellness: goasianwellness, goa, ayurveda, retreat,
 *  detox, India). Kept in brands/<workspaceId>/hashtags.json as { "always": ["#goa", ...] }. They are added when the
 *  caption is written and again when a post is sent, so reels made before the list existed get them too. */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { brandDir } from './brand-theme.js';

const tag = (raw: unknown) => `#${String(raw ?? '').trim().replace(/^#+/, '').replace(/\s+/g, '')}`;

export async function alwaysHashtags(workspaceId: string): Promise<string[]> {
  const raw = await fs.readFile(path.join(brandDir(workspaceId), 'hashtags.json'), 'utf8').then((text) => JSON.parse(text) as { always?: unknown }, () => null);
  return (Array.isArray(raw?.always) ? raw.always : []).map(tag).filter((t) => t.length > 1).slice(0, 15);
}

/** The reel's own tags first, then the account's missing ones (the same tag in other letter case counts as there). */
export function withAlwaysHashtags(tags: string[] = [], always: string[] = []): string[] {
  const out = tags.map(tag).filter((t) => t.length > 1); const seen = new Set(out.map((t) => t.toLowerCase()));
  for (const t of always.map(tag)) if (t.length > 1 && !seen.has(t.toLowerCase())) { seen.add(t.toLowerCase()); out.push(t); }
  return out.slice(0, 30); // Instagram's limit
}

export async function accountHashtags(workspaceId: string, tags: string[] = []): Promise<string[]> {
  return withAlwaysHashtags(tags, await alwaysHashtags(workspaceId));
}
