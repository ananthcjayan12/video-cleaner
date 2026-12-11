import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Several Modal accounts share the AI-face renders (owner, 2026-12-11: one account cannot carry the load; three team
 * members each make an account and the clips are spread across all of them).
 *
 * - "This server's login" is the `modal token new` login in ~/.modal.toml (or MODAL_TOKEN_ID in the environment).
 * - Every other account is a token pair (ak-… / as-…) pasted in the owner console. The modal CLI reads
 *   MODAL_TOKEN_ID / MODAL_TOKEN_SECRET before its config file, so each run just gets its account's pair in its env.
 * - A new account's workspace is empty: it must download the models (~35 GB) once before it renders. Until then it is
 *   not used.
 * - Spread: each clip goes to the account with the fewest clips running now (ties take turns).
 * - Takeover: a clip that fails on a limit (spend limit, credits, billing, quota, rate limit, a bad or revoked token)
 *   moves to the next account, and the failing account rests for 30 minutes (it is still used if every account rests).
 *   Any other failure (a bad render) is not retried elsewhere: it would only spend twice.
 */

export type ModalModels = 'missing' | 'preparing' | 'ready' | 'failed';
export type ModalAccountRecord = {
  id: string; name: string; tokenId: string; tokenSecret: string; addedAt: number;
  enabled?: boolean; models?: ModalModels; modelsDetail?: string; preparedAt?: number;
};
export type ModalSlot = { id: string; name: string; env: NodeJS.ProcessEnv };
export type ModalAccountView = {
  id: string; name: string; server: boolean; token: string; enabled: boolean; models: ModalModels; modelsDetail?: string;
  usable: boolean; running: number; restingUntil?: number; restReason?: string; lastUsedAt?: number; clips: number; failures: number;
};

export const SERVER_ACCOUNT = 'server';
export const REST_MS = 30 * 60_000;
const TOKEN_ID = /^ak-[A-Za-z0-9]{8,}$/;
const TOKEN_SECRET = /^as-[A-Za-z0-9]{8,}$/;

/** A failure that another Modal account would not have: limits, money, or this account's sign-in. */
export function isModalLimitError(text: string) {
  return /spend(?:ing)? limit|billing|out of credits?|credits? (?:exhausted|remaining|balance)|insufficient (?:credit|fund|balance)|payment|quota|resource.?exhausted|rate.?limit|too many requests|\b429\b|limit (?:reached|exceeded|hit)|exceeded (?:the |your |its )?(?:\w+ )?limit|unauthenticated|unauthori[sz]ed|not authenticated|invalid (?:token|credentials)|token (?:is )?(?:invalid|missing|malformed|expired|revoked|not found)|workspace (?:is )?(?:disabled|suspended|deactivated|blocked)/i
    .test(text);
}

export function validateModalToken(tokenId: string, tokenSecret: string) {
  if (!TOKEN_ID.test(tokenId)) return 'The token ID starts with "ak-" (Modal → Settings → API Tokens).';
  if (!TOKEN_SECRET.test(tokenSecret)) return 'The token secret starts with "as-". Modal shows it only once, when the token is made.';
  return '';
}

const maskToken = (tokenId: string) => `${tokenId.slice(0, 3)}…${tokenId.slice(-4)}`;

/** The active profile of the server's own `modal token new` login, or '' when there is none. */
export async function serverModalLogin(home = os.homedir(), env: NodeJS.ProcessEnv = process.env): Promise<string> {
  if (env.MODAL_TOKEN_ID && env.MODAL_TOKEN_SECRET) return 'environment token';
  const text = await fs.readFile(path.join(home, '.modal.toml'), 'utf8').catch(() => '');
  if (!text.trim()) return '';
  let current = ''; let first = ''; let active = '';
  for (const line of text.split(/\r?\n/)) {
    const header = line.match(/^\s*\[([^\]]+)\]/);
    if (header) { current = header[1].trim(); first ||= current; continue; }
    if (current && /^\s*active\s*=\s*true\b/.test(line)) active ||= current;
  }
  return active || first || 'modal login';
}

/** The env for one account: the token pair wins over ~/.modal.toml; no profile pin that could point elsewhere. */
export function envFor(record: Pick<ModalAccountRecord, 'tokenId' | 'tokenSecret'>, base: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...base, MODAL_TOKEN_ID: record.tokenId, MODAL_TOKEN_SECRET: record.tokenSecret };
  delete env.MODAL_PROFILE;
  return env;
}

type Store = {
  load: () => { accounts: ModalAccountRecord[]; serverOff: boolean };
  save: (accounts: ModalAccountRecord[], serverOff: boolean) => Promise<void>;
};

type Live = { running: number; restingUntil?: number; restReason?: string; lastUsedAt?: number; clips: number; failures: number };

export class ModalPool {
  private live = new Map<string, Live>();
  private turn = 0;
  private preparing = new Map<string, ReturnType<typeof spawn>>();

  constructor(
    private store: Store,
    private options: { now?: () => number; serverLogin?: () => Promise<string>; modalBin?: () => Promise<string>; narratorDir?: string } = {},
  ) {}

  private now() { return this.options.now?.() ?? Date.now(); }
  private state(id: string) { let s = this.live.get(id); if (!s) { s = { running: 0, clips: 0, failures: 0 }; this.live.set(id, s); } return s; }

  /** Every account that can render now, the server's own login first. */
  async slots(): Promise<ModalSlot[]> {
    const { accounts, serverOff } = this.store.load();
    const login = await (this.options.serverLogin ?? serverModalLogin)();
    const out: ModalSlot[] = [];
    if (login && !serverOff) out.push({ id: SERVER_ACCOUNT, name: `This server's login (${login})`, env: { ...process.env } });
    for (const a of accounts) if (a.enabled !== false && a.models === 'ready') out.push({ id: a.id, name: a.name, env: envFor(a) });
    return out;
  }

  /** Least busy first; an account resting after a limit only when nothing else is left; ties take turns. */
  pick(slots: ModalSlot[], exclude: Set<string> = new Set()): ModalSlot | undefined {
    const now = this.now();
    const open = slots.filter((s) => !exclude.has(s.id));
    if (!open.length) return undefined;
    const resting = (s: ModalSlot) => (this.state(s.id).restingUntil ?? 0) > now;
    const start = this.turn++ % open.length;
    const rotated = [...open.slice(start), ...open.slice(0, start)];
    return rotated.reduce((best, s) => {
      const a = [resting(s) ? 1 : 0, this.state(s.id).running]; const b = [resting(best) ? 1 : 0, this.state(best.id).running];
      return a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? s : best;
    });
  }

  /**
   * Runs one render on the best account; on a limit failure, again on the next one, until every account was tried.
   * `work` gets the account's env for the modal CLI.
   */
  async run<T>(work: (slot: ModalSlot) => Promise<T>, hooks: { onSwitch?: (from: ModalSlot, to: ModalSlot, reason: string) => void; onStart?: (slot: ModalSlot) => void } = {}): Promise<T> {
    const slots = await this.slots();
    if (!slots.length) throw new Error('No Modal account is ready. Add one in the owner console → AI engines → Modal accounts (or log in on this server with: modal token new).');
    const tried = new Set<string>();
    let slot = this.pick(slots, tried)!;
    for (;;) {
      tried.add(slot.id);
      const s = this.state(slot.id); s.running += 1; s.lastUsedAt = this.now(); hooks.onStart?.(slot);
      try {
        const result = await work(slot);
        s.clips += 1; s.restingUntil = undefined; s.restReason = undefined;
        return result;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        s.failures += 1;
        if (message === 'Stopped.' || !isModalLimitError(message)) throw error;
        s.restingUntil = this.now() + REST_MS; s.restReason = message.replace(/\s+/g, ' ').slice(-200);
        const next = this.pick(slots, tried);
        if (!next) throw new Error(`Every Modal account hit a limit. Last one (${slot.name}): ${s.restReason}`);
        hooks.onSwitch?.(slot, next, s.restReason);
        console.error(`[modal] ${slot.name} hit a limit, moving the clip to ${next.name}: ${s.restReason}`);
        slot = next;
      } finally {
        s.running -= 1;
      }
    }
  }

  async view(): Promise<{ accounts: ModalAccountView[]; serverLogin: string }> {
    const { accounts, serverOff } = this.store.load();
    const login = await (this.options.serverLogin ?? serverModalLogin)();
    const now = this.now();
    const liveOf = (id: string) => { const s = this.state(id); const resting = (s.restingUntil ?? 0) > now; return { running: s.running, clips: s.clips, failures: s.failures, lastUsedAt: s.lastUsedAt, ...(resting ? { restingUntil: s.restingUntil, restReason: s.restReason } : {}) }; };
    const list: ModalAccountView[] = [];
    if (login) list.push({ id: SERVER_ACCOUNT, name: `This server's login (${login})`, server: true, token: '~/.modal.toml', enabled: !serverOff, models: 'ready', usable: !serverOff, ...liveOf(SERVER_ACCOUNT) });
    for (const a of accounts) {
      const models = a.models ?? 'missing';
      list.push({ id: a.id, name: a.name, server: false, token: maskToken(a.tokenId), enabled: a.enabled !== false, models, ...(a.modelsDetail ? { modelsDetail: a.modelsDetail } : {}), usable: a.enabled !== false && models === 'ready', ...liveOf(a.id) });
    }
    return { accounts: list, serverLogin: login };
  }

  async add(input: { name: string; tokenId: string; tokenSecret: string }) {
    const name = input.name.trim().slice(0, 60); const tokenId = input.tokenId.trim(); const tokenSecret = input.tokenSecret.trim();
    if (!name) throw Object.assign(new Error('Give the account a name, e.g. the team member it belongs to.'), { status: 400 });
    const problem = validateModalToken(tokenId, tokenSecret);
    if (problem) throw Object.assign(new Error(problem), { status: 400 });
    const { accounts, serverOff } = this.store.load();
    if (accounts.some((a) => a.tokenId === tokenId)) throw Object.assign(new Error('That token is already added.'), { status: 409 });
    const record: ModalAccountRecord = { id: randomUUID(), name, tokenId, tokenSecret, addedAt: this.now(), enabled: true, models: 'missing' };
    await this.store.save([...accounts, record], serverOff);
    return record;
  }

  async update(id: string, change: { enabled?: boolean; name?: string }) {
    const { accounts, serverOff } = this.store.load();
    if (id === SERVER_ACCOUNT) { if (typeof change.enabled === 'boolean') await this.store.save(accounts, !change.enabled); return; }
    const record = accounts.find((a) => a.id === id);
    if (!record) throw Object.assign(new Error('Modal account not found.'), { status: 404 });
    if (typeof change.enabled === 'boolean') record.enabled = change.enabled;
    if (typeof change.name === 'string' && change.name.trim()) record.name = change.name.trim().slice(0, 60);
    await this.store.save(accounts, serverOff);
  }

  async remove(id: string) {
    if (id === SERVER_ACCOUNT) throw Object.assign(new Error("This server's own login cannot be removed here; switch it off instead."), { status: 400 });
    this.preparing.get(id)?.kill('SIGTERM'); this.preparing.delete(id);
    const { accounts, serverOff } = this.store.load();
    await this.store.save(accounts.filter((a) => a.id !== id), serverOff);
    this.live.delete(id);
  }

  /**
   * Downloads the face models into the account's own Modal volume (and builds the render image there), once.
   * Runs in the background; the account is used as soon as this finishes.
   */
  async prepare(id: string) {
    if (this.preparing.has(id)) return;
    const { accounts } = this.store.load();
    const record = accounts.find((a) => a.id === id);
    if (!record) throw Object.assign(new Error('Modal account not found.'), { status: 404 });
    const setState = async (models: ModalModels, detail?: string) => {
      const current = this.store.load();
      const target = current.accounts.find((a) => a.id === id); if (!target) return;
      target.models = models; target.modelsDetail = detail; if (models === 'ready') target.preparedAt = this.now();
      await this.store.save(current.accounts, current.serverOff);
    };
    const modalBin = await (this.options.modalBin?.() ?? Promise.resolve('modal'));
    const narratorDir = this.options.narratorDir ?? path.resolve('narrator');
    await setState('preparing', 'Starting…');
    let child: ReturnType<typeof spawn>;
    try {
      child = spawn(modalBin, ['run', 'infinitetalk_modal.py::download_models'], { cwd: narratorDir, env: envFor(record), stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    } catch (error) {
      await setState('failed', `Could not start modal: ${error instanceof Error ? error.message : String(error)}`); return;
    }
    this.preparing.set(id, child);
    let tail = ''; let lastWrite = 0;
    const onData = (chunk: Buffer) => {
      tail = (tail + chunk.toString()).slice(-4000);
      const line = tail.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).pop();
      if (line && this.now() - lastWrite > 5000) { lastWrite = this.now(); void setState('preparing', line.slice(0, 160)); }
    };
    child.stdout!.on('data', onData); child.stderr!.on('data', onData);
    child.on('error', (error) => { this.preparing.delete(id); void setState('failed', (error as NodeJS.ErrnoException).code === 'ENOENT' ? 'Modal is not installed on this server.' : error.message); });
    child.on('close', (code) => {
      if (this.preparing.get(id) !== child) return; // removed or restarted
      this.preparing.delete(id);
      const last = tail.replace(/\s+/g, ' ').trim().slice(-300);
      void setState(code === 0 ? 'ready' : 'failed', code === 0 ? 'Models downloaded' : (isModalLimitError(last) ? `Modal refused the token or a limit: ${last}` : `Download failed (exit ${code}): ${last}`));
    });
  }

  /** After a restart: a download that was running is gone; mark it so the owner can start it again. */
  async recover() {
    const { accounts, serverOff } = this.store.load();
    let changed = false;
    for (const a of accounts) if (a.models === 'preparing' && !this.preparing.has(a.id)) { a.models = 'failed'; a.modelsDetail = 'The server restarted during the download. Press Download models again (it keeps what it already has).'; changed = true; }
    if (changed) await this.store.save(accounts, serverOff);
  }
}

let shared: ModalPool | undefined;
/** Set once at start-up (server/index.ts), with the settings file as the store. */
export function configureModalPool(pool: ModalPool) { shared = pool; }
/** The pool, or one that only knows this server's login (tests, scripts). */
export function modalPool(): ModalPool {
  shared ??= new ModalPool({ load: () => ({ accounts: [], serverOff: false }), save: async () => undefined });
  return shared;
}
