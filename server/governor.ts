/**
 * Work governor (owner, 2026-12-09): one CPU queue per computer, so many reels can be queued (e.g. overnight)
 * without the computer choking. Before this, only the edit / captions / compose steps took the render slot;
 * pictures-and-stick drawing, motion graphics, previews and exports started at once, each asking for every core,
 * and a 2-core server ran 4-7x more work than it had cores (site slow, Chrome renders dying with "Target closed").
 *
 * - CPU budget = this computer's cores. Heavy work asks for 'all' (it then runs with exactly the cores it got:
 *   Remotion concurrency, …) or a number of cores (1 for a single ffmpeg encode). Work only starts when it fits.
 * - Network work (AI text, pictures, voice, the Modal GPU) never takes CPU, so it keeps going while a render runs.
 * - Lanes: 'now' (someone is waiting at the screen: exports, previews), 'reel' (the reel pipeline, oldest reel
 *   first so one reel finishes instead of several half-done), 'background' (catch-up work). Strict order: the first
 *   in line is never overtaken; background work waiting 20 min moves up to the reel lane.
 * - Other programs on the computer (the owner's Chrome, a Claude session, a build) are measured (Linux: the
 *   computer's busy CPU minus this app's own) and their cores are left free.
 * - Nested heavy calls (a render inside a governed step) run inside the outer call's cores, never deadlock.
 * - The reel line: at most N reels in progress at a time; a reel waiting for your review gives its place up.
 * - Drain: before an app update, no new reel step starts; running steps finish, then the update restarts the app
 *   and the reels carry on from the next step (scripts/auto-update.sh).
 * - Linux: every program the app starts runs at a lower priority (nice 10), so the website stays quick.
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { readFileSync, readdirSync } from 'node:fs';
import os from 'node:os';

export type Lane = 'now' | 'reel' | 'background';
const LANE_ORDER: Record<Lane, number> = { now: 0, reel: 1, background: 2 };
const AGE_UP_MS = 20 * 60_000;

type Context = { lane: Lane; rank: number; label?: string; cores?: number };
const context = new AsyncLocalStorage<Context>();

/** Runs fn (and everything it starts) in a lane. rank orders work in the same lane: lower goes first (a reel's start time). */
export function workLane<T>(lane: Lane, fn: () => T, options: { rank?: number; label?: string } = {}): T {
  const outer = context.getStore();
  return context.run({ lane, rank: options.rank ?? outer?.rank ?? Date.now(), label: options.label ?? outer?.label, cores: outer?.cores }, fn);
}

/** The cores the surrounding heavy work holds (undefined outside one). */
export const heldCores = () => context.getStore()?.cores;

export type WorkOptions = { lane?: Lane; rank?: number; signal?: AbortSignal; stopped?: () => boolean; onWait?: (ahead: number) => void; retryCrash?: boolean };
type Waiter = { id: number; label: string; cost: number | 'all'; lane: Lane; rank: number; since: number; grant: (cores: number) => void; onWait?: (ahead: number) => void };
type Running = { id: number; label: string; cores: number; lane: Lane; since: number };

/** Headless Chrome dying under load: worth one more try once the computer is calmer. */
export const BROWSER_CRASH = /Target closed|Session closed|browser has disconnected|Protocol error|Navigation timeout|Timed out after|delayRender\(\) .*timed out|ECONNRESET/i;

export class Governor {
  private waiting: Waiter[] = []; private running = new Map<number, Running>(); private seq = 0;
  constructor(public budget: number, private external: () => number = () => 0) {}
  used() { let sum = 0; for (const item of this.running.values()) sum += item.cores; return sum; }
  effective() { return Math.max(1, this.budget - Math.max(0, this.external())); }

  /** Runs fn when the cores it needs are free; fn gets the number of cores it may use. */
  async run<T>(label: string, cost: number | 'all', fn: (cores: number) => Promise<T>, options: WorkOptions = {}): Promise<T> {
    const outer = context.getStore();
    if (outer?.cores) return fn(outer.cores); // inside heavy work that already holds cores
    const lane = options.lane ?? outer?.lane ?? 'now'; const rank = options.rank ?? outer?.rank ?? Date.now();
    const attempt = async (): Promise<T> => {
      const id = ++this.seq;
      const cores = await new Promise<number>((resolve, reject) => {
        const waiter: Waiter = { id, label: outer?.label ? `${outer.label} · ${label}` : label, cost, lane, rank, since: Date.now(), grant: resolve, onWait: options.onWait };
        this.waiting.push(waiter);
        const gone = () => !this.waiting.includes(waiter);
        const stop = () => { if (gone()) return; this.waiting = this.waiting.filter((w) => w !== waiter); clearInterval(timer); this.pump(); reject(new Error('Stopped')); };
        const timer = options.stopped ? setInterval(() => { if (gone()) clearInterval(timer); else if (options.stopped!()) stop(); }, 1000) : undefined;
        options.signal?.addEventListener('abort', stop, { once: true });
        waiter.grant = (granted) => { clearInterval(timer); options.signal?.removeEventListener('abort', stop); resolve(granted); };
        this.pump();
      });
      try { return await context.run({ lane, rank, label: outer?.label ?? label, cores }, () => fn(cores)); }
      finally { this.running.delete(id); this.pump(); }
    };
    try { return await attempt(); }
    catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!options.retryCrash || options.signal?.aborted || options.stopped?.() || !BROWSER_CRASH.test(message)) throw error;
      console.error(`[governor] ${label}: the browser died (${message.slice(0, 160)}); trying once more`);
      await new Promise((resolve) => setTimeout(resolve, 5000));
      return attempt();
    }
  }

  private lineUp() {
    const now = Date.now(); const lane = (w: Waiter) => w.lane === 'background' && now - w.since > AGE_UP_MS ? LANE_ORDER.reel : LANE_ORDER[w.lane];
    return [...this.waiting].sort((a, b) => lane(a) - lane(b) || a.rank - b.rank || a.id - b.id);
  }
  pump() {
    const budget = this.effective(); const line = this.lineUp();
    for (const waiter of line) {
      const used = this.used(); const free = budget - used;
      const want = waiter.cost === 'all' ? (used === 0 ? budget : Infinity) : Math.max(1, Math.min(waiter.cost, budget));
      if (want > free) break; // strict order: whoever is first is never overtaken
      this.waiting = this.waiting.filter((w) => w !== waiter);
      this.running.set(waiter.id, { id: waiter.id, label: waiter.label, cores: want, lane: waiter.lane, since: Date.now() });
      waiter.grant(want);
    }
    this.lineUp().forEach((waiter, index) => waiter.onWait?.(index + 1));
  }
  snapshot() {
    const now = Date.now();
    return {
      cores: this.budget, usable: this.effective(), outside: Math.round(Math.max(0, this.external()) * 10) / 10, used: this.used(),
      running: [...this.running.values()].map((r) => ({ label: r.label, cores: r.cores, lane: r.lane, seconds: Math.round((now - r.since) / 1000) })),
      waiting: this.lineUp().map((w) => ({ label: w.label, cores: w.cost === 'all' ? 'all' : w.cost, lane: w.lane, seconds: Math.round((now - w.since) / 1000) })),
    };
  }
}

/** A ranked line with a fixed number of places (the reel line). */
export class Line {
  private holders = new Map<string, { label: string; since: number }>();
  private waiting: Array<{ key: string; label: string; rank: number; since: number; grant: () => void; onWait?: (ahead: number) => void }> = [];
  constructor(public capacity: number) {}
  holds(key: string) { return this.holders.has(key); }
  async acquire(key: string, options: { label: string; rank: number; onWait?: (ahead: number) => void; stopped?: () => boolean }) {
    if (this.holders.has(key)) return;
    await new Promise<void>((resolve, reject) => {
      const waiter = { key, label: options.label, rank: options.rank, since: Date.now(), grant: resolve, onWait: options.onWait };
      this.waiting.push(waiter); this.waiting.sort((a, b) => a.rank - b.rank);
      const timer = options.stopped ? setInterval(() => {
        if (!this.waiting.includes(waiter)) return void clearInterval(timer);
        if (options.stopped!()) { clearInterval(timer); this.waiting = this.waiting.filter((w) => w !== waiter); this.pump(); reject(new Error('Stopped')); }
      }, 1000) : undefined;
      waiter.grant = () => { clearInterval(timer); resolve(); };
      this.pump();
    });
  }
  release(key: string) { if (this.holders.delete(key)) this.pump(); }
  pump() {
    while (this.holders.size < this.capacity && this.waiting.length) {
      const next = this.waiting.shift()!; this.holders.set(next.key, { label: next.label, since: Date.now() }); next.grant();
    }
    this.waiting.forEach((waiter, index) => waiter.onWait?.(index + 1));
  }
  snapshot() {
    const now = Date.now();
    return { places: this.capacity, active: [...this.holders.values()].map((h) => ({ label: h.label, seconds: Math.round((now - h.since) / 1000) })), waiting: this.waiting.map((w) => ({ label: w.label, seconds: Math.round((now - w.since) / 1000) })) };
  }
}

// ---- Other programs' CPU use (Linux): the computer's busy time minus this app's own cgroup.
function readBusySeconds() {
  const fields = readFileSync('/proc/stat', 'utf8').split('\n')[0].trim().split(/\s+/).slice(1).map(Number);
  const [user, nice, system, , , irq = 0, softirq = 0, steal = 0] = fields; // idle and iowait are not busy
  return (user + nice + system + irq + softirq + steal) / 100; // USER_HZ = 100
}
function ownCgroupFile() {
  const line = readFileSync('/proc/self/cgroup', 'utf8').split('\n').find((l) => l.startsWith('0::'));
  return line ? `/sys/fs/cgroup${line.slice(3).trim()}/cpu.stat` : '';
}
function readOwnSeconds(file: string) { const match = /usage_usec (\d+)/.exec(readFileSync(file, 'utf8')); return match ? Number(match[1]) / 1e6 : NaN; }

/** Cores busy with other programs, smoothed over ~30 s; 0 where it cannot be measured (macOS, Windows). */
export function startOutsideLoad(onChange?: () => void): () => number {
  if (process.platform !== 'linux') return () => 0;
  let file = ''; try { file = ownCgroupFile(); readOwnSeconds(file); readBusySeconds(); } catch { return () => 0; }
  let last = { at: Date.now(), busy: readBusySeconds(), own: readOwnSeconds(file) }; let smooth = 0; let cores = 0;
  setInterval(() => {
    try {
      const now = { at: Date.now(), busy: readBusySeconds(), own: readOwnSeconds(file) }; const seconds = (now.at - last.at) / 1000;
      if (seconds > 0 && Number.isFinite(now.own)) smooth = 0.7 * smooth + 0.3 * Math.max(0, (now.busy - last.busy) - (now.own - last.own)) / seconds;
      last = now;
      const next = Math.floor(smooth + 0.2); // 0.8 of a core busy elsewhere: leave that core free
      if (next !== cores) { cores = next; onChange?.(); }
    } catch { /* keep the last value */ }
  }, 5000).unref();
  return () => cores;
}

/** Linux: everything this app starts (ffmpeg, Python, Chrome, CLIs) runs at nice 10; the web server itself stays at 0. */
export function startRenicer(level = 10) {
  if (process.platform !== 'linux') return;
  const tick = () => {
    try {
      const children = new Map<number, number[]>();
      for (const name of readdirSync('/proc')) {
        if (!/^\d+$/.test(name)) continue;
        try {
          const stat = readFileSync(`/proc/${name}/stat`, 'utf8'); const ppid = Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1]);
          const list = children.get(ppid) ?? []; list.push(Number(name)); children.set(ppid, list);
        } catch { /* exited */ }
      }
      const stack = [...(children.get(process.pid) ?? [])];
      while (stack.length) {
        const pid = stack.pop()!; stack.push(...(children.get(pid) ?? []));
        try { if (os.getPriority(pid) < level) os.setPriority(pid, level); } catch { /* exited or not ours */ }
      }
    } catch { /* /proc unreadable */ }
  };
  setInterval(tick, 5000).unref();
}

// ---- This computer's governor, reel line and drain switch.
const outside = startOutsideLoad(() => governor.pump());
export const CPU_CORES = Math.max(1, Number(process.env.PRACTIREEL_CPU_CORES) || os.cpus().length);
export const governor = new Governor(CPU_CORES, outside);
/** Reels in progress at once (the rest wait in line). Default: cores + 1, between 2 and 6. */
export const reelLine = new Line(Math.max(1, Number(process.env.PRACTIREEL_ACTIVE_REELS) || Math.max(2, Math.min(6, CPU_CORES + 1))));

/** Heavy work on this computer: waits for its cores, runs with them (see Governor.run). */
export function cpuWork<T>(label: string, cost: number | 'all', fn: (cores: number) => Promise<T>, options: WorkOptions = {}) {
  return governor.run(label, cost, fn, options);
}

let drainUntil = 0;
export const draining = () => Date.now() < drainUntil;
/** Stop starting new reel steps for `minutes` (renewed by each call; 0 turns it off). */
export function setDrain(minutes: number) { drainUntil = minutes > 0 ? Date.now() + minutes * 60_000 : 0; }
export async function waitWhileDraining(stopped?: () => boolean) {
  while (draining()) { if (stopped?.()) throw new Error('Stopped'); await new Promise((resolve) => setTimeout(resolve, 2000)); }
}
