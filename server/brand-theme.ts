/**
 * Each clinic's brand theme for reel graphics: colours, fonts, logo text, tagline and the face/avatar badge, so reels
 * match the clinic's own Instagram posts. Stored per account outside the repo:
 *   ~/.video-cleaner/brands/<workspaceId>/theme.json   (BrandTheme fields, all optional)
 *   ~/.video-cleaner/brands/<workspaceId>/avatar.png   (round, transparent; used as watermark and in graphics)
 * An account without a theme gets one built from its niche pack's colours.
 */
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { NichePack } from './niche-packs.js';

/** Mirrors BrandTheme in remotion/captions/src/Graphics.tsx. */
export type BrandTheme = {
  dark: string; deep: string; ribbon: string; glow: string; soft: string; card: string; onDark: string; onRibbon?: string;
  display: string; script: string;
  logo?: { above?: string; name: string; below?: string };
  tagline?: string;
  /** data: URI of the avatar badge (filled in when loading; theme.json does not store it). */
  avatar?: string;
  /** Small brand mark in graphics without a logo image: the clinic tooth (dental, default) or a neutral spark. */
  mark?: 'tooth' | 'spark';
};

export const BRAND_FONTS = {
  rounded: "'VC Baloo Chettan', 'Noto Color Emoji', sans-serif",
  script: "'VC Dancing Script', cursive",
};

export const brandsDir = () => process.env.VIDEO_CLEANER_BRANDS_DIR || path.join(os.homedir(), '.video-cleaner', 'brands');
const safeId = (workspaceId: string) => workspaceId.replace(/[^a-zA-Z0-9_-]/g, '');
export const brandDir = (workspaceId: string) => path.join(brandsDir(), safeId(workspaceId));

const HEX = /^#[0-9a-fA-F]{6}$/;
const colourKeys = ['dark', 'deep', 'ribbon', 'glow', 'soft', 'card', 'onDark', 'onRibbon'] as const;

/** A theme from the niche pack alone (accounts that have not set up their own look yet). */
export function packTheme(pack: NichePack): BrandTheme {
  return { dark: '#0B0D0C', deep: '#14181A', ribbon: pack.accent, glow: pack.highlight, soft: pack.highlight, card: '#FFFFFF', onDark: '#FFFFFF', onRibbon: pack.onAccent,
    display: BRAND_FONTS.rounded, script: BRAND_FONTS.script, mark: pack.id === 'dental' ? 'tooth' : 'spark' };
}

/** The account's theme (theme.json over the pack theme) with its avatar badge, if it has one. */
export async function loadBrandTheme(workspaceId: string | undefined, pack: NichePack): Promise<BrandTheme> {
  const theme = packTheme(pack);
  if (!workspaceId) return theme;
  const dir = brandDir(workspaceId);
  const saved = await fs.readFile(path.join(dir, 'theme.json'), 'utf8').then((text) => JSON.parse(text) as Partial<BrandTheme>, () => null);
  if (saved) {
    for (const key of colourKeys) if (typeof saved[key] === 'string' && HEX.test(saved[key]!)) theme[key] = saved[key]!;
    if (saved.display === 'rounded' || saved.display === BRAND_FONTS.rounded) theme.display = BRAND_FONTS.rounded;
    if (saved.logo && typeof saved.logo.name === 'string') theme.logo = { above: saved.logo.above?.slice(0, 40), name: saved.logo.name.slice(0, 40), below: saved.logo.below?.slice(0, 40) };
    if (typeof saved.tagline === 'string') theme.tagline = saved.tagline.slice(0, 60);
  }
  const avatar = await fs.readFile(path.join(dir, 'avatar.png')).catch(() => null);
  if (avatar) theme.avatar = `data:image/png;base64,${avatar.toString('base64')}`;
  return theme;
}

/**
 * The clinic's free PDFs (comment a keyword → get the PDF): brands/<id>/freebies/freebies.json
 * {"freebies": [{"keyword", "title", "file" (in that folder), "about"}]}. Reels show the PDF scrolling on a phone
 * while the speaker talks about it.
 */
export type Freebie = { keyword: string; title: string; file: string; about: string };
export async function loadFreebies(workspaceId: string | undefined): Promise<Freebie[]> {
  if (!workspaceId) return [];
  const dir = path.join(brandDir(workspaceId), 'freebies');
  const saved = await fs.readFile(path.join(dir, 'freebies.json'), 'utf8').then((text) => JSON.parse(text), () => null);
  const list: Freebie[] = [];
  for (const item of Array.isArray(saved?.freebies) ? saved.freebies : []) {
    const keyword = String(item?.keyword ?? '').trim().toUpperCase().slice(0, 16); const file = path.join(dir, path.basename(String(item?.file ?? '')));
    if (!keyword || !item?.file || !(await fs.stat(file).catch(() => null))) continue;
    list.push({ keyword, title: String(item.title ?? keyword).slice(0, 40), file, about: String(item.about ?? '').slice(0, 200) });
  }
  return list;
}

/**
 * The clinic's animated mascot clips for the comment ask at the end of a reel: brands/<id>/mascots/library.json
 * {"plateFrom": 0.72, "default": id, "clips": {id: {"file", "use_when", "loop"?}}}. plateFrom: where a baked-in name
 * plate starts (fraction of the height); the reel blacks out everything below it.
 */
export type MascotClip = { id: string; file: string; useWhen: string; loop: boolean };
export type MascotLibrary = { plateFrom: number; fallback: string; clips: MascotClip[] };
export async function loadMascots(workspaceId: string | undefined): Promise<MascotLibrary | null> {
  if (!workspaceId) return null;
  const dir = path.join(brandDir(workspaceId), 'mascots');
  const saved = await fs.readFile(path.join(dir, 'library.json'), 'utf8').then((text) => JSON.parse(text), () => null);
  if (!saved?.clips) return null;
  const clips: MascotClip[] = [];
  for (const [id, clip] of Object.entries<any>(saved.clips)) {
    const file = path.join(dir, path.basename(String(clip?.file ?? '')));
    if (clip?.file && await fs.stat(file).catch(() => null)) clips.push({ id: id.replace(/[^a-z0-9_-]/gi, ''), file, useWhen: String(clip.use_when ?? '').slice(0, 200), loop: clip.loop === true });
  }
  if (!clips.length) return null;
  const plateFrom = Number(saved.plateFrom);
  return { plateFrom: plateFrom > 0.3 && plateFrom <= 1 ? plateFrom : 1, fallback: clips.some((clip) => clip.id === saved.default) ? saved.default : clips[0].id, clips };
}
