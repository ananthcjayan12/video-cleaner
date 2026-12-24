import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { priceUsage, recordUsage, usageContext, type EngineProfile, type UsageEntry } from './usage.js';

/**
 * Several Modal accounts share the AI-face renders (owner, 2026-12-11: one account cannot carry the load; three team
 * members each make an account and the clips are spread across all of them).
 *
 * - "This server's login" is the `modal token new` login in ~/.modal.toml (or MODAL_TOKEN_ID in the environment).
 * - Every other account is a token pair (ak-… / as-…) pasted in the owner console. The modal CLI reads
 *   MODAL_TOKEN_ID / MODAL_TOKEN_SECRET before its config file, so each run just gets its account's pair in its env.
 * - A new account's workspace is empty: it must download the models (~35 GB) once before it renders. Until then it is
 *   not used.
 * - Spread: only while Modal's bills cannot be read, each clip goes to the account with the fewest clips running.
 * - Busy (owner, 2026-12-14, after "App create rate limit exceeded. Please wait and retry." left a black gap in a reel):
 *   Modal asking us to slow down is not the account's fault. The clip waits about 30 s, 1, 2 and 4 minutes (a little
 *   random spread so clips don't retry together) and tries the same account again; only then does it move on, and the
 *   account rests 5 minutes, not 30.
 * - Takeover: a clip that fails on a limit (spend limit, credits, billing, quota, a bad or revoked token) moves to the
 *   next account, and the failing account rests for 30 minutes (it is still used if every account rests).
 *   Any other failure (a bad render) is not retried elsewhere: it would only spend twice.
 * - Rounds of $30 (owner, 2026-12-24: "each should be used as round bases like 30 each rotated, and when I add a new
 *   api, that also will be rotated"): one account takes every clip until its Modal bill this month reaches $30, then the
 *   next one does. Once all have used $30 a second round starts (to $60 each). A new account is behind, so it is used
 *   next. The month's new bill starts it all again. Another account steps in early only when this one hits a limit.
 * - Cost (owner, 2026-12-11: "how much each account used, and how much each video costs"): every face clip is written
 *   to its reel's usage.jsonl with the account that paid and its Modal app id, priced first from its run time. Modal's
 *   bill shows each run by app id about an hour later; settle() then adds a correction so the reel holds the billed cost.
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
  /** This account's turn: clips go here until its bill reaches untilUsd. */
  untilUsd?: number;
};

export const SERVER_ACCOUNT = 'server';
/**
 * First guess of a face clip's cost from its run time, until the bill settles it: an L40S ($0.000542/s) plus the 64 GiB
 * of memory the renderer asks for ($0.0000022 per GiB-second), Modal's list prices in Dec 2026. Includes queue time,
 * so it errs high.
 */
export const MODAL_USD_PER_SECOND = Number(process.env.MODAL_USD_PER_SECOND || 0.000542 + 64 * 0.0000022);
/** A clip the bill has not shown after this long keeps its estimate. */
const SETTLE_GIVE_UP_MS = 3 * 86_400_000;
/** Modal reports full hours only: ask for a run's cost once its hour is surely closed. */
const SETTLE_AFTER_MS = 90 * 60_000;
export type ModalPending = { appId: string; accountId: string; account: string; file: string; estimateUsd: number; at: number; task: string; profile: EngineProfile };
export type ModalSpend = { id: string; name: string; meteredUsd?: number; billedUsd?: number; creditsUsd?: number; error?: string };
/** Each account's share of a round, in dollars on its monthly bill (Modal's free credits are $30 a month). */
export const ROUND_USD = 30;
export const REST_MS = 30 * 60_000;
/** How long a clip waits before asking a busy account again (Modal: "please wait and retry"); then it moves on. */
export const BUSY_WAITS_MS = [30_000, 60_000, 120_000, 240_000];
/** A busy account rests this long once a clip gave up on it. */
export const BUSY_REST_MS = 5 * 60_000;
const TOKEN_ID = /^ak-[A-Za-z0-9]{8,}$/;
const TOKEN_SECRET = /^as-[A-Za-z0-9]{8,}$/;

/** Modal asking to slow down (too many apps or calls at once): wait and try the same account again. */
export function isModalBusyError(text: string) {
  return /rate.?limit|please wait and retry|try again later|too many requests|\b429\b|temporarily unavailable|server is busy/i.test(text)
    && !/spend(?:ing)? limit|billing|credits?|payment|quota/i.test(text);
}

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

type Live = { running: number; restingUntil?: number; restReason?: string; lastUsedAt?: number; finishedAt?: number; clips: number; failures: number };
/**
 * Warm GPU (owner, 2026-12-15: "render all face clips together on one warm GPU"): most of a clip's GPU time was
 * starting a machine and loading the 35 GB model, not rendering. An account whose last clip finished this recently
 * still has its renderer running on Modal (scaledown_window 120 s in narrator/infinitetalk_modal.py), so the next clip
 * goes there and skips the start. Clips of one reel now run one after another (talking-head.ts), so they all land on
 * the same warm machine; overnight reels back to back keep it warm too.
 */
export const WARM_MS = 100_000;

export class ModalPool {
  private live = new Map<string, Live>();
  private turn = 0;
  private preparing = new Map<string, ReturnType<typeof spawn>>();

  constructor(
    private store: Store,
    private options: {
      now?: () => number; serverLogin?: () => Promise<string>; modalBin?: () => Promise<string>; narratorDir?: string;
      /** Where face clips wait for their billed cost (default ~/.video-cleaner/modal-pending.jsonl). */
      pendingFile?: string;
      /** Runs `modal <args>` as one account and returns stdout (tests replace it). */
      modalCli?: (args: string[], env: NodeJS.ProcessEnv) => Promise<string>;
      /** Waits between tries on a busy account (tests replace it). */
      sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
    } = {},
  ) {}

  private ledger: Promise<unknown> = Promise.resolve();
  private spendCache?: { at: number; spend: ModalSpend[] };
  private pendingFile() { return this.options.pendingFile ?? path.join(os.homedir(), '.video-cleaner', 'modal-pending.jsonl'); }
  /** One ledger change at a time (a clip finishing while settle() rewrites the file). */
  private withLedger<T>(work: () => Promise<T>): Promise<T> { const next = this.ledger.then(work, work); this.ledger = next.catch(() => undefined); return next; }

  private async cli(args: string[], env: NodeJS.ProcessEnv): Promise<string> {
    if (this.options.modalCli) return this.options.modalCli(args, env);
    const modalBin = await (this.options.modalBin?.() ?? Promise.resolve('modal'));
    return new Promise((resolve, reject) => {
      const child = spawn(modalBin, args, { env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
      let out = ''; let err = '';
      const timer = setTimeout(() => child.kill('SIGTERM'), 60_000);
      child.stdout.on('data', (c: Buffer) => { out += c.toString(); }); child.stderr.on('data', (c: Buffer) => { err += c.toString(); });
      child.on('error', (e) => { clearTimeout(timer); reject(e); });
      child.on('close', (code) => { clearTimeout(timer); if (code === 0) resolve(out); else reject(new Error((err || out).trim().slice(-300) || `modal exited ${code}`)); });
    });
  }

  private envOf(accountId: string): NodeJS.ProcessEnv | undefined {
    if (accountId === SERVER_ACCOUNT) return { ...process.env };
    const record = this.store.load().accounts.find((a) => a.id === accountId);
    return record ? envFor(record) : undefined;
  }

  /** Writes one face clip onto its reel (estimate from run time) and keeps it until Modal's bill shows its real cost. */
  async meter(slot: Pick<ModalSlot, 'id' | 'name'>, appId: string, seconds: number, task: string, billed = true) {
    const estimateUsd = Math.round(Math.max(0, seconds) * MODAL_USD_PER_SECOND * 10000) / 10000;
    const context = usageContext();
    await recordUsage({ kind: 'render', provider: 'modal', model: 'InfiniteTalk', task, account: slot.name, appId, usd: estimateUsd, estimated: true, renderSeconds: Math.round(seconds) });
    // A clip on the deployed app shares its app id with every other clip: Modal's bill cannot tell them apart, so it keeps the estimate.
    if (!context.file || !billed) return;
    const pending: ModalPending = { appId, accountId: slot.id, account: slot.name, file: context.file, estimateUsd, at: this.now(), task, profile: context.profile };
    await this.withLedger(async () => {
      await fs.mkdir(path.dirname(this.pendingFile()), { recursive: true });
      await fs.appendFile(this.pendingFile(), JSON.stringify(pending) + '\n');
    }).catch((error) => console.error('[modal] could not keep a clip for billing:', error));
  }

  /**
   * Looks up the billed cost of every face clip whose hour has closed, one bill per account, and adds the difference to
   * its reel. Returns how many clips were settled.
   */
  async settle(): Promise<number> {
    return this.withLedger(async () => {
      const text = await fs.readFile(this.pendingFile(), 'utf8').catch(() => '');
      const all = text.split('\n').filter(Boolean).flatMap((line) => { try { return [JSON.parse(line) as ModalPending]; } catch { return []; } });
      if (!all.length) return 0;
      const now = this.now(); const keep: ModalPending[] = []; let settled = 0;
      const byAccount = new Map<string, ModalPending[]>();
      for (const p of all) { if (now - p.at < SETTLE_AFTER_MS) keep.push(p); else byAccount.set(p.accountId, [...(byAccount.get(p.accountId) ?? []), p]); }
      for (const [accountId, due] of byAccount) {
        const env = this.envOf(accountId);
        const costs = new Map<string, number>();
        if (env) {
          const start = new Date(Math.min(...due.map((p) => p.at)) - 86_400_000).toISOString().slice(0, 10);
          try {
            const rows = JSON.parse(await this.cli(['billing', 'report', '--start', start, '--resolution', 'h', '--json'], env)) as Array<{ object_id?: string; cost?: string | number }>;
            for (const row of rows) if (row.object_id) costs.set(row.object_id, (costs.get(row.object_id) ?? 0) + Number(row.cost ?? 0));
          } catch (error) { console.error(`[modal] bill for ${due[0].account} not read:`, error instanceof Error ? error.message : error); }
        }
        for (const p of due) {
          const billed = costs.get(p.appId);
          if (billed === undefined) { if (now - p.at < SETTLE_GIVE_UP_MS) keep.push(p); continue; }
          const correction = { kind: 'render' as const, provider: 'modal', model: 'InfiniteTalk', task: p.task, account: p.account, appId: p.appId, usd: Math.round((billed - p.estimateUsd) * 1e6) / 1e6, correction: true };
          const entry: UsageEntry = { ...correction, profile: p.profile, at: new Date(now).toISOString(), ...priceUsage(correction) };
          await fs.appendFile(p.file, JSON.stringify(entry) + '\n').catch(() => undefined); // a deleted reel needs no correction
          settled += 1;
        }
      }
      await fs.writeFile(this.pendingFile(), keep.map((p) => JSON.stringify(p) + '\n').join(''));
      return settled;
    });
  }

  /** This month on each account's Modal bill (cached 10 minutes). */
  async spend(refresh = false): Promise<ModalSpend[]> {
    if (!refresh && this.spendCache && this.now() - this.spendCache.at < 10 * 60_000) return this.spendCache.spend;
    const { accounts } = this.store.load();
    const login = await (this.options.serverLogin ?? serverModalLogin)();
    const list = [...(login ? [{ id: SERVER_ACCOUNT, name: `This server's login (${login})` }] : []), ...accounts.map((a) => ({ id: a.id, name: a.name }))];
    const spend = await Promise.all(list.map(async ({ id, name }): Promise<ModalSpend> => {
      const env = this.envOf(id); if (!env) return { id, name, error: 'No token' };
      try {
        const s = JSON.parse(await this.cli(['billing', 'summary', '--json'], env)) as { metered_cost?: string; billed_cost?: string; adjustments?: { credits?: string } };
        this.lastBill.set(id, Number(s.metered_cost ?? 0)); // kept when a later read fails
        return { id, name, meteredUsd: Number(s.metered_cost ?? 0), billedUsd: Number(s.billed_cost ?? 0), creditsUsd: Math.abs(Number(s.adjustments?.credits ?? 0)) };
      } catch (error) { return { id, name, error: error instanceof Error ? error.message.slice(0, 160) : String(error) }; }
    }));
    this.spendCache = { at: this.now(), spend };
    return spend;
  }

  private lastBill = new Map<string, number>();
  private recent = new Map<string, Array<{ at: number; usd: number }>>();
  /** Used this month: Modal's bill, plus our estimate of the clips it may not show yet (errs high, so it stops early, not late). */
  private usedUsd(id: string): number | undefined {
    if (!this.lastBill.has(id)) return undefined;
    const fresh = (this.recent.get(id) ?? []).filter((r) => this.now() - r.at < SETTLE_AFTER_MS); this.recent.set(id, fresh);
    return (this.lastBill.get(id) ?? 0) + fresh.reduce((sum, r) => sum + r.usd, 0);
  }
  /** Whose turn it is: the lowest round, and in it the account already furthest (it is finished before the next starts). */
  private turnOf<T extends { id: string }>(list: T[]): T | undefined {
    const known = list.flatMap((item) => { const used = this.usedUsd(item.id); return used === undefined ? [] : [{ item, used, round: Math.floor(used / ROUND_USD) }]; });
    return known.sort((a, b) => a.round - b.round || b.used - a.used)[0]?.item;
  }

  private now() { return this.options.now?.() ?? Date.now(); }
  private state(id: string) { let s = this.live.get(id); if (!s) { s = { running: 0, clips: 0, failures: 0 }; this.live.set(id, s); } return s; }

  /** Every account that can render now, the server's own login first. */
  async slots(): Promise<ModalSlot[]> {
    const { accounts, serverOff } = this.store.load();
    const login = await (this.options.serverLogin ?? serverModalLogin)();
    const out: ModalSlot[] = [];
    if (login && !serverOff) out.push({ id: SERVER_ACCOUNT, name: `This server's login (${login})`, env: { ...process.env } });
    for (const a of accounts) if (a.enabled !== false && a.models === 'ready') out.push({ id: a.id, name: a.name, env: envFor(a) });
    if (out.length > 1) await this.spend(); // the bills decide whose turn it is
    return out;
  }

  /** The account whose turn it is (unless it rests); with no bill to go by, a warm idle account (WARM_MS); else least busy; an account resting after a limit only when nothing else is left; ties take turns. */
  pick(slots: ModalSlot[], exclude: Set<string> = new Set()): ModalSlot | undefined {
    const now = this.now();
    const open = slots.filter((s) => !exclude.has(s.id));
    if (!open.length) return undefined;
    const resting = (s: ModalSlot) => (this.state(s.id).restingUntil ?? 0) > now;
    const turn = this.turnOf(open.filter((s) => !resting(s)));
    if (turn) return turn;
    const warm = open.filter((s) => !resting(s) && this.state(s.id).running === 0 && now - (this.state(s.id).finishedAt ?? -Infinity) < WARM_MS);
    if (warm.length) return warm.reduce((best, s) => ((this.state(s.id).finishedAt ?? 0) > (this.state(best.id).finishedAt ?? 0) ? s : best));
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
  async run<T>(work: (slot: ModalSlot, seenApp: (appId: string, billedById?: boolean) => void) => Promise<T>, hooks: { onSwitch?: (from: ModalSlot, to: ModalSlot, reason: string) => void; onStart?: (slot: ModalSlot) => void;
    /** A busy account: the clip waits this long and tries the same account again. */
    onWait?: (slot: ModalSlot, ms: number, reason: string) => void;
    /** Stops a wait between tries. */
    signal?: AbortSignal;
    /** Write each run's cost onto the current reel under this task name (failed runs too: Modal bills them). */
    meter?: string } = {}): Promise<T> {
    const slots = await this.slots();
    if (!slots.length) throw new Error('No Modal account is ready. Add one in the owner console → AI engines → Modal accounts (or log in on this server with: modal token new).');
    const tried = new Set<string>();
    let slot = this.pick(slots, tried)!; let busyTries = 0;
    for (;;) {
      tried.add(slot.id);
      const s = this.state(slot.id); s.running += 1; s.lastUsedAt = this.now(); hooks.onStart?.(slot);
      const started = this.now(); let appId = ''; let billed = true; const current = slot;
      let wait = 0;
      try {
        const result = await work(slot, (id, billedById = true) => { if (!appId) { appId = id; billed = billedById; } });
        s.clips += 1; s.restingUntil = undefined; s.restReason = undefined;
        return result;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        s.failures += 1;
        if (message === 'Stopped.' || !isModalLimitError(message)) throw error;
        const reason = message.replace(/\s+/g, ' ').slice(-200);
        if (isModalBusyError(message) && busyTries < BUSY_WAITS_MS.length) {
          // Modal said "wait and retry": the same account, after a pause (±20% so clips don't come back together).
          wait = Math.round(BUSY_WAITS_MS[busyTries] * (0.8 + Math.random() * 0.4)); busyTries += 1;
          hooks.onWait?.(slot, wait, reason);
          console.error(`[modal] ${slot.name} is busy, trying again in ${Math.round(wait / 1000)} s (${busyTries}/${BUSY_WAITS_MS.length}): ${reason}`);
        } else {
          s.restingUntil = this.now() + (isModalBusyError(message) ? BUSY_REST_MS : REST_MS); s.restReason = reason;
          const next = this.pick(slots, tried);
          if (!next) throw new Error(`Every Modal account hit a limit. Last one (${slot.name}): ${s.restReason}`);
          hooks.onSwitch?.(slot, next, s.restReason);
          console.error(`[modal] ${slot.name} hit a limit, moving the clip to ${next.name}: ${s.restReason}`);
          slot = next; busyTries = 0;
        }
      } finally {
        s.running -= 1; s.finishedAt = this.now();
        this.recent.set(current.id, [...(this.recent.get(current.id) ?? []), { at: this.now(), usd: (this.now() - started) / 1000 * MODAL_USD_PER_SECOND }]);
        if (hooks.meter && appId) await this.meter(current, appId, (this.now() - started) / 1000, hooks.meter, billed).catch(() => undefined);
      }
      if (wait) {
        await (this.options.sleep ?? abortableSleep)(wait, hooks.signal);
        tried.delete(slot.id);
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
    const turn = this.turnOf(list.filter((a) => a.usable && !a.restingUntil));
    if (turn) turn.untilUsd = (Math.floor(this.usedUsd(turn.id)! / ROUND_USD) + 1) * ROUND_USD;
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

/** Waits, or rejects with "Stopped." when the reel is stopped. */
export function abortableSleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new Error('Stopped.'));
    const timer = setTimeout(() => { signal?.removeEventListener('abort', onAbort); resolve(); }, ms);
    const onAbort = () => { clearTimeout(timer); reject(new Error('Stopped.')); };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}
