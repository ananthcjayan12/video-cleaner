import { randomBytes, randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { hashPassword, type AuthFile } from './auth.js';
import { sealPassword } from './member-passwords.js';
import { ENGINE_PROFILES, type EngineProfile } from './usage.js';
import { nicheValue, type Niche } from './ideas.js';
import { cutawaySwitchesFrom } from './cutaway-switches.js';
import { normalizeInstagramHandle } from './postpilot.js';

/**
 * Workspaces: one per account (you, your clinic, each customer). Each has an engine profile:
 * - "in-house": Claude/Codex CLI and ChatGPT in Chrome on this computer's subscriptions (you and your clinic);
 * - "api": paid API keys (Claude API, Gemini) for customers.
 * Members are customer logins tied to one workspace. The owner login (auth.json) is the admin and sees everything.
 * Stored in ~/.video-cleaner/workspaces.json (mode 600).
 */
/** extraReels: reels added on top of the plan for one month only (e.g. "5 more" bought mid-month). */
export type Workspace = { id: string; name: string; profile: EngineProfile; niche?: Niche; reelsPerMonth?: number; /** The owner allowed stick-figure reels for this account. */ stickReels?: boolean; extraReels?: { month: string; reels: number };
  /** Speed every finished reel of this account gets (owner console; owner, 2026-12-03: only Ananthu at 1.15 by default). */
  reelSpeed?: number;
  /** Which computer renders this account's reels (owner console): 'hub', 'auto' or a render computer id; unset = the console's
   *  Default render (2026-12-12; it used to mean 'hub', so the HP was never used). */
  renderOn?: string;
  /** The account's logins may redo a finished reel from any step (owner console; owner, 2026-12-03). */
  redoSteps?: boolean;
  /** The account's logins see "Edit video" on a finished camera reel (owner console; owner, 2026-12-17; server/reel-edit.ts). */
  videoEditor?: boolean;
  /** Recorded on a good mic: the edit step only levels the voice (no denoise, EQ or voice cleaning; owner, 2026-12-08, Pooja). */
  studioMic?: boolean;
  /** New camera uploads start as "Face + pictures" (the face + voice reel pipeline with her own video) instead of a plain
   *  talking video; she can still pick "Talking video" (owner console; owner, 2026-12-12: Dr. Athira). */
  facePictures?: boolean;
  /** The doctor's clip library (owner console; owner, 2026-12-14, Pooja first): "My clips" on the phone, and her real
   *  clips stand in for AI face moments and pictures in her AI reels (server/clip-library.ts). */
  clipLibrary?: boolean;
  /** Cartoon cut-aways in this account's camera reels (owner console; owner, 2026-12-03: Pixar ~40% + stick, on for Pooja). */
  cutaways?: import('./cutaway-switches.js').CutawaySwitches;
  /** The account's Instagram handle; finished reels are scheduled to that channel through PostPilot. */
  instagram?: string;
  /** The account's YouTube channel (connected through PostPilot); finished reels go there as Shorts. */
  youtube?: { channelId: string; title: string; handle?: string };
  /** Since when a reel that goes out on Instagram also goes to this account's YouTube by itself (owner, 2027-01-02: Jithu). */
  youtubeAuto?: string;
  createdAt: string };
/** Speeds the owner can pick for an account's reels. */
export const REEL_SPEEDS = [1, 1.05, 1.1, 1.15, 1.2];
export const reelSpeedValue = (value: unknown) => REEL_SPEEDS.find((speed) => Math.abs(speed - Number(value)) < 0.001);
/** Accounts that start faster when the owner never set a speed (Ananthu's AI reels: 1.15x); every other account: 1x. */
const DEFAULT_REEL_SPEED: Record<string, number> = { ananthu: 1.15 };
export const workspaceReelSpeed = (workspace: Pick<Workspace, 'id' | 'reelSpeed'>) => reelSpeedValue(workspace.reelSpeed) ?? DEFAULT_REEL_SPEED[workspace.id] ?? 1;
export const monthKey = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
/** This month's reel limit: the plan plus any extra reels added for this month. undefined = no limit. */
export function limitThisMonth(workspace: Workspace, now = new Date()) {
  if (!workspace.reelsPerMonth) return undefined;
  return workspace.reelsPerMonth + (workspace.extraReels?.month === monthKey(now) ? workspace.extraReels.reels : 0);
}
/** Add reels for this month only (they do not carry over). */
export function addExtraReels(data: WorkspaceFile, id: string, reels: unknown, now = new Date()) {
  const workspace = data.workspaces.find((w) => w.id === id); if (!workspace) throw new Error('Account not found.');
  const n = Math.floor(Number(reels)); if (!Number.isFinite(n) || n < 1 || n > 100) throw new Error('Add between 1 and 100 reels.');
  const month = monthKey(now); const already = workspace.extraReels?.month === month ? workspace.extraReels.reels : 0;
  workspace.extraReels = { month, reels: already + n }; return workspace;
}
export type Member = { username: string; salt: string; hash: string; sessionSecret: string; workspaceId: string; createdAt: string;
  /** Signs in with the owner's full rights (owner, 2026-12-03: "add ananthu as admin role"). */
  admin?: boolean;
  /** The password an admin set, encrypted (member-passwords.ts), so the console can show it again. Not used to sign in. */
  sealedPassword?: string };
export type WorkspaceFile = { workspaces: Workspace[]; members: Member[] };
export type SessionUser = { username: string; role: 'admin' | 'member'; workspaceId?: string };

export const PERSONAL_WORKSPACE: Workspace = { id: 'personal', name: 'Personal', profile: 'in-house', niche: 'dental', createdAt: '2026-11-25T00:00:00.000Z' };
export const workspacesPath = () => process.env.VIDEO_CLEANER_WORKSPACES_FILE || path.join(os.homedir(), '.video-cleaner', 'workspaces.json');

export async function loadWorkspaces(file = workspacesPath()): Promise<WorkspaceFile> {
  const raw = await fs.readFile(file, 'utf8').then((text) => JSON.parse(text) as Partial<WorkspaceFile>).catch(() => ({} as Partial<WorkspaceFile>));
  const workspaces: Workspace[] = (Array.isArray(raw.workspaces) ? raw.workspaces : []).filter((w) => w?.id && w.name).map((w) => ({ ...w, profile: profileValue(w.profile), niche: nicheValue(w.niche) }));
  if (!workspaces.some((w) => w.id === PERSONAL_WORKSPACE.id)) workspaces.unshift({ ...PERSONAL_WORKSPACE });
  const members = (Array.isArray(raw.members) ? raw.members : []).filter((m) => m?.username && m.hash && m.salt && m.sessionSecret && m.workspaceId);
  return { workspaces, members };
}
export async function saveWorkspaces(data: WorkspaceFile, file = workspacesPath()) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(temp, JSON.stringify(data, null, 2), { mode: 0o600 });
  await fs.rename(temp, file);
}

export const profileValue = (value: unknown): EngineProfile => ENGINE_PROFILES.includes(value as EngineProfile) ? value as EngineProfile : 'api';

/** Profiles this server may run. A cloud deployment sets ALLOWED_ENGINES=api so subscription engines can never run there. */
export function allowedProfiles(env = process.env.ALLOWED_ENGINES): EngineProfile[] {
  const listed = String(env ?? '').split(',').map((value) => value.trim()).filter((value): value is EngineProfile => ENGINE_PROFILES.includes(value as EngineProfile));
  return listed.length ? listed : [...ENGINE_PROFILES];
}
/** The profile a workspace actually runs with on this server. A workspace never falls back from "api" to "in-house". */
export function effectiveProfile(workspace: Pick<Workspace, 'profile'>, allowed = allowedProfiles()): EngineProfile {
  if (allowed.includes(workspace.profile)) return workspace.profile;
  if (allowed.includes('api')) return 'api';
  throw new Error('This server is not allowed to run any AI engine for this account.');
}

export function slug(name: string) {
  const base = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  return base || `ws-${randomUUID().slice(0, 8)}`;
}

/** "" clears the handle; anything that is not a handle or instagram.com profile link is refused. */
function instagramValue(value: unknown) {
  if (value === undefined || value === null || String(value).trim() === '') return undefined;
  const handle = normalizeInstagramHandle(value);
  if (!handle) throw new Error('Enter the Instagram handle (e.g. @clinic) or the profile link.');
  return handle;
}
/** null / "" clears the channel; otherwise { channelId: "UC…", title, handle? } as PostPilot reported it. */
function youtubeValue(value: unknown): Workspace['youtube'] {
  if (value === null || value === '' || value === undefined) return undefined;
  const raw = value as { channelId?: unknown; title?: unknown; handle?: unknown };
  const channelId = String(raw?.channelId ?? '').trim();
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(channelId)) throw new Error('Unknown YouTube channel.');
  const handle = String(raw.handle ?? '').trim();
  return { channelId, title: String(raw.title ?? '').trim().slice(0, 100) || 'YouTube', ...(handle ? { handle: handle.slice(0, 100) } : {}) };
}
export function createWorkspace(data: WorkspaceFile, input: { name: string; profile?: unknown; niche?: unknown; reelsPerMonth?: unknown; instagram?: unknown }): Workspace {
  const name = String(input.name ?? '').trim().slice(0, 80);
  if (!name) throw new Error('Give the account a name.');
  let id = slug(name); for (let n = 2; data.workspaces.some((w) => w.id === id); n += 1) id = `${slug(name)}-${n}`;
  const workspace: Workspace = { id, name, profile: input.profile === undefined ? 'api' : profileValue(input.profile), niche: nicheValue(input.niche), reelsPerMonth: reelLimit(input.reelsPerMonth), instagram: instagramValue(input.instagram), createdAt: new Date().toISOString() };
  data.workspaces.push(workspace);
  return workspace;
}
export function updateWorkspace(data: WorkspaceFile, id: string, patch: { name?: unknown; profile?: unknown; niche?: unknown; reelsPerMonth?: unknown; stickReels?: unknown; reelSpeed?: unknown; renderOn?: unknown; redoSteps?: unknown; videoEditor?: unknown; studioMic?: unknown; facePictures?: unknown; clipLibrary?: unknown; cutaways?: unknown; instagram?: unknown; youtube?: unknown; youtubeAuto?: unknown }) {
  const workspace = data.workspaces.find((w) => w.id === id); if (!workspace) throw new Error('Account not found.');
  if (typeof patch.name === 'string' && patch.name.trim()) workspace.name = patch.name.trim().slice(0, 80);
  if (patch.profile !== undefined) workspace.profile = profileValue(patch.profile);
  if (patch.niche !== undefined) workspace.niche = nicheValue(patch.niche);
  if (patch.reelsPerMonth !== undefined) workspace.reelsPerMonth = reelLimit(patch.reelsPerMonth);
  if (typeof patch.stickReels === 'boolean') workspace.stickReels = patch.stickReels || undefined;
  if (typeof patch.redoSteps === 'boolean') workspace.redoSteps = patch.redoSteps || undefined;
  if (typeof patch.videoEditor === 'boolean') workspace.videoEditor = patch.videoEditor || undefined;
  if (typeof patch.studioMic === 'boolean') workspace.studioMic = patch.studioMic || undefined;
  if (typeof patch.facePictures === 'boolean') workspace.facePictures = patch.facePictures || undefined;
  if (typeof patch.clipLibrary === 'boolean') workspace.clipLibrary = patch.clipLibrary || undefined;
  if (patch.cutaways !== undefined) workspace.cutaways = cutawaySwitchesFrom(patch.cutaways); // both off -> undefined
  // 'default' (nothing saved) follows the console's Default render; 'hub' is kept, it pins the account to this laptop.
  if (typeof patch.renderOn === 'string') { if (!/^(default|hub|auto|node-[a-z0-9-]{1,40})$/.test(patch.renderOn)) throw new Error('Unknown computer.'); workspace.renderOn = patch.renderOn === 'default' ? undefined : patch.renderOn; }
  if (patch.reelSpeed !== undefined) { const speed = reelSpeedValue(patch.reelSpeed); if (!speed) throw new Error(`Speed must be one of ${REEL_SPEEDS.join(', ')}.`); workspace.reelSpeed = speed; }
  if (patch.instagram !== undefined) workspace.instagram = instagramValue(patch.instagram);
  if (patch.youtube !== undefined) workspace.youtube = youtubeValue(patch.youtube);
  if (typeof patch.youtubeAuto === 'boolean') workspace.youtubeAuto = patch.youtubeAuto ? workspace.youtubeAuto ?? new Date().toISOString() : undefined;
  return workspace;
}
/** Empty / 0 / invalid means no monthly limit. */
function reelLimit(value: unknown) { const n = Math.floor(Number(value)); return Number.isFinite(n) && n > 0 ? Math.min(n, 1000) : undefined; }

export function normalizeUsername(value: unknown) { return String(value ?? '').trim().toLowerCase(); }
export async function addMember(data: WorkspaceFile, input: { username: unknown; password: unknown; workspaceId: string }, ownerUsername?: string) {
  const username = normalizeUsername(input.username); const password = String(input.password ?? '');
  if (!/^[a-z0-9._@-]{3,60}$/.test(username)) throw new Error('Use 3–60 letters, numbers, dots, dashes or @ for the username.');
  if (password.length < 10) throw new Error('The password needs at least 10 characters.');
  if (!data.workspaces.some((w) => w.id === input.workspaceId)) throw new Error('Account not found.');
  if (ownerUsername && normalizeUsername(ownerUsername) === username) throw new Error('That username is the owner login.');
  const { salt, hash } = await hashPassword(password);
  const existing = data.members.find((m) => m.username === username);
  // A new secret logs out the member's other devices when the password changes.
  const member: Member = { username, salt, hash, sessionSecret: randomBytes(32).toString('base64url'), workspaceId: input.workspaceId, createdAt: existing?.createdAt ?? new Date().toISOString(), ...(existing?.admin ? { admin: true } : {}), sealedPassword: await sealPassword(password) };
  if (existing && existing.workspaceId !== input.workspaceId) throw new Error('That username belongs to another account.');
  data.members = [...data.members.filter((m) => m.username !== username), member];
  return member;
}
export function removeMember(data: WorkspaceFile, username: string) {
  const before = data.members.length; data.members = data.members.filter((m) => m.username !== normalizeUsername(username));
  if (data.members.length === before) throw new Error('Login not found.');
}
/** A member as the shape auth.ts signs and checks sessions with. */
export const memberAuth = (member: Member): AuthFile => ({ username: member.username, salt: member.salt, hash: member.hash, sessionSecret: member.sessionSecret, updatedAt: member.createdAt });

/** The username inside a session cookie (not trusted until the signature is checked). */
export function sessionUsername(token: string | undefined) {
  const part = token?.split('.')[0]; if (!part) return '';
  try { return Buffer.from(part, 'base64url').toString(); } catch { return ''; }
}

/**
 * What a customer login may call: their reels (list, create, auto-reel steps, downloads, rename, delete), uploads,
 * and who-am-I. Everything else (settings, the advanced editor, other accounts) is for the owner only.
 */
export function memberRoute(method: string, url: string): { allowed: boolean; projectId?: string } {
  const pathname = url.split('?')[0];
  if (pathname === '/api/me' || pathname === '/api/logout' || (pathname === '/api/ideas' && method === 'GET')) return { allowed: true };
  if (pathname === '/api/push/key' && method === 'GET') return { allowed: true };
  if ((pathname === '/api/push/subscribe' || pathname === '/api/push/unsubscribe') && method === 'POST') return { allowed: true };
  if (pathname === '/api/uploads' && method === 'POST') return { allowed: true };
  if (pathname === '/api/share/setup' && (method === 'GET' || method === 'POST')) return { allowed: true }; // Me → Share from Instagram (their own key)
  if ((pathname === '/api/instagram/connect' || pathname === '/api/youtube/connect') && method === 'POST') return { allowed: true };
  if (pathname === '/api/social' && method === 'GET') return { allowed: true }; // Posts tab (the server keeps a member to their own account)
  if (/^\/api\/uploads\/[^/]+$/.test(pathname) && (method === 'GET' || method === 'PUT')) return { allowed: true };
  if (pathname === '/api/projects' && method === 'GET') return { allowed: true };
  if (pathname === '/api/editor/music-bed' && method === 'GET') return { allowed: true }; // Edit video: the reel's music (the same file for everyone)
  if (pathname === '/api/reels' && method === 'GET') return { allowed: true }; // the phone's reel list in pages (the server keeps a member to their own account)
  if (pathname === '/api/director/voice-note' && method === 'POST') return { allowed: true }; // "Tell the director" voice note
  if (pathname === '/api/projects/select' && method === 'POST') return { allowed: true };
  // Stick studio: the server lets a member in only when the owner allowed stick reels for their account.
  if (/^\/api\/stick\/[a-z-]+(\/[^/]+){0,2}$/.test(pathname) && ['GET', 'PUT', 'POST'].includes(method)) return { allowed: true };
  if (/^\/api\/stick\/ready-scripts\/[\w-]+$/.test(pathname) && method === 'DELETE') return { allowed: true }; // Reels → Edit → Delete a script to check
  // "Ask your mentor" about a reel link (mentor-check.ts): the same stick-studio check keeps a member to their own account.
  if (pathname === '/api/mentor-checks' && (method === 'GET' || method === 'POST')) return { allowed: true };
  if (/^\/api\/mentor-checks\/[\w-]+\/(make|skip)$/.test(pathname) && method === 'POST') return { allowed: true };
  if (/^\/api\/mentor-checks\/[\w-]+$/.test(pathname) && method === 'DELETE') return { allowed: true };
  // The mentor's week (Home "This week's reels"): the same stick-studio check keeps a member to their own account;
  // she uploads a reel she filmed, starts an approved reel whose reel never started ("Make it"), and on her own planned
  // reel asks for its script to be written ("Write the script") makes it with her AI face (2026-12-20: was refused), or films it herself after all.
  if (pathname === '/api/mentor-queue' && method === 'GET') return { allowed: true };
  if (/^\/api\/mentor-queue\/mentor-[\w-]{1,56}\/(filmed|make|write|ai|film)$/.test(pathname) && method === 'POST') return { allowed: true };
  // Their own content plan (Pooja's): the same stick-studio check keeps a member to their own account.
  if (pathname === '/api/content-plan' && method === 'GET') return { allowed: true };
  if ((pathname === '/api/content-plan/topics' || pathname === '/api/content-plan/about') && method === 'GET') return { allowed: true }; // "Your plan" a page at a time
  if (/^\/api\/content-plan\/items\/[^/]+$/.test(pathname) && (method === 'PUT' || method === 'GET')) return { allowed: true };
  if (/^\/api\/content-plan\/items\/[^/]+\/brief$/.test(pathname) && method === 'GET') return { allowed: true };
  const match = pathname.match(/^\/api\/projects\/([^/]+)(\/.*)?$/);
  if (!match) return { allowed: false };
  const projectId = decodeURIComponent(match[1]); const rest = match[2] ?? '';
  const ok = (rest === '' && method === 'DELETE') || (rest === '/meta' && method === 'PUT') || (rest === '/posted' && method === 'POST')
    || (rest === '/row' && method === 'GET') // the reel page: its name and posted state
    || (rest === '/auto' && (method === 'GET' || method === 'POST'))
    || (/^\/auto\/(review|stop|package|speed|redo)$/.test(rest) && (method === 'POST' || (rest === '/auto/package' && method === 'PUT')))
    || (/^\/auto\/(feedback|feedback\/apply|scenes\/redo)$/.test(rest) && method === 'POST') // "Tell us what to change", "Redo scenes" (the server checks the account's redo switch)
    || (/^\/auto\/scenes(\/[a-z0-9-]+\/thumb)?$/i.test(rest) && method === 'GET')
    || (/^\/auto\/(beats\/redo|own)$/.test(rest) && method === 'POST') // "Change pictures" (server/hybrid-beat-edit.ts)
    || (rest === '/auto/face-style' && method === 'POST') // "Edit as face + pictures" (the server checks the account's redo switch)
    || (/^\/auto\/(beats|beats\/[a-z0-9-]+\/thumb|own\/[a-z0-9-]+\/thumb)$/i.test(rest) && method === 'GET')
    || (/^\/auto\/frames\/\d+$/.test(rest) && method === 'GET')
    || (rest === '/auto/review-audio' && method === 'GET') // "Hear the cut" on Check what stays
    // Edit video (word editor and clip timeline): every route also checks the account's Edit video switch itself
    || ((rest === '/auto/editor' || rest === '/auto/clips' || (rest === '/auto/clips/music' && method === 'GET')) && (method === 'GET' || method === 'POST'))
    || (rest === '/auto/editor/media' && method === 'POST')
    || (/^\/auto\/(editor\/frame|editor\/media\/[\w-]+|clips\/proxy)$/.test(rest) && method === 'GET')
    || (/^\/(instagram|youtube)$/.test(rest) && (method === 'GET' || method === 'POST')) || (/^\/(instagram|youtube)\/cancel$/.test(rest) && method === 'POST')
    || (/^\/exports\/[^/]+$/.test(rest) && method === 'GET')
    || (rest === '/guide.pdf' && method === 'GET')
    || (/^\/stick(\/[a-z-]+(\/[^/]+)?)?$/.test(rest) && ['GET', 'PUT', 'POST', 'DELETE'].includes(method));
  return ok ? { allowed: true, projectId } : { allowed: false };
}

/** Reels finished this calendar month by a workspace (a credit is used only when a reel finishes). */
export function reelsThisMonth(finishedAt: Array<number | undefined>, now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  return finishedAt.filter((time) => typeof time === 'number' && time >= start).length;
}
