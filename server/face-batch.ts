/**
 * One GPU start for a night's planned reels (owner, 2027-01-01: "planned reels will be using modal batch creation so in
 * single server startup itself we can create all"). Before this each reel rendered its own face clips when it got
 * there: two reels at once started two Modal machines, and between pairs the machine had already shut down (2 minutes).
 * Now every reel of the night first gets its voice and its plan, waits here, and then all face clips are rendered one
 * after another on one warm machine. A reel goes on with its pictures as soon as its own faces are done.
 *
 * It never costs a reel its slot: the batch starts when no other reel is on its way, at the latest at the first
 * waiting reel's `openBy`, or when nobody told it what is coming for a while. A clip that fails here is simply made by
 * the reel's own step afterwards (renderTalkingSlices keeps the clips that are there).
 */
import { AsyncResource } from 'node:async_hooks';

type Waiter = { id: string; label: string; openBy: number; work: () => Promise<void>; done: () => void; signal?: AbortSignal };
/** No word from the night maker for this long (it stopped, or the night is over): nothing is waited for any more. */
export const FACE_SILENCE_MS = 15 * 60_000;
/** The faces of a night start at the latest this long before its Batch API deadline, so the rest of the reel fits. */
export const FACE_LEAD_MS = 2.5 * 3600_000;

export class FaceBatch {
  private queue: Waiter[] = []; private current?: Waiter; private coming = 1; /* after a start: the night maker says first what is coming */ private toldAt: number; private running = false; private timer?: NodeJS.Timeout;
  constructor(private options: { now?: () => number; /** waits while the app is about to be updated */ pause?: () => Promise<void>; log?: (line: string) => void; checkMs?: number } = {}) { this.toldAt = this.now(); }
  private now() { return this.options.now?.() ?? Date.now(); }

  /** How many reels of tonight are still on their way to their faces (not counting those waiting here). */
  update(coming: number) { this.coming = coming; this.toldAt = this.now(); this.check(); }
  /** Waiting for the batch to start, or for their turn in it: they use no place and no CPU. */
  waiting(id: string) { return this.queue.some((w) => w.id === id); }
  has(id: string) { return this.current?.id === id || this.waiting(id); }
  /** A reel's faces are being rendered right now (an app update waits for them). */
  busy() { return Boolean(this.current); }

  /** Hands in a reel's face work; resolves when it is done, failed or stopped. It never throws: the reel's own step makes what is missing. */
  join(id: string, label: string, openBy: number, work: () => Promise<void>, signal?: AbortSignal): Promise<void> {
    return new Promise((resolve) => {
      if (signal?.aborted) return resolve();
      // bound to the caller, so the GPU cost is written on this reel and not on the one that opened the batch
      const waiter: Waiter = { id, label, openBy, work: AsyncResource.bind(work), done: resolve, signal };
      signal?.addEventListener('abort', () => { if (this.queue.includes(waiter)) { this.queue = this.queue.filter((w) => w !== waiter); resolve(); } }, { once: true });
      this.queue.push(waiter);
      if (!this.timer) { this.timer = setInterval(() => this.check(), this.options.checkMs ?? 30_000); this.timer.unref(); }
    });
  }

  private check() {
    if (this.running || !this.queue.length) return; const now = this.now();
    const why = now >= Math.min(...this.queue.map((w) => w.openBy)) ? 'it is late' : now - this.toldAt > FACE_SILENCE_MS ? 'no news of others' : this.coming <= 0 ? 'all are here' : '';
    if (why) void this.run(why);
  }
  private async run(why: string) {
    this.running = true; let reels = 0; const from = this.now(); this.options.log?.(`faces of ${this.queue.length} reels start on one GPU (${why})`);
    try {
      while (this.queue.length) { // one that arrives meanwhile joins at the end, the machine is still warm
        await this.options.pause?.().catch(() => undefined);
        const next = this.queue.shift(); if (!next) break;
        if (next.signal?.aborted) { next.done(); continue; }
        this.current = next;
        try { await next.work(); reels += 1; }
        catch (error) { this.options.log?.(`${next.label}: faces not made in the batch (${error instanceof Error ? error.message : String(error)}); the reel makes them itself`); }
        finally { this.current = undefined; next.done(); }
      }
    } finally {
      this.running = false; if (!this.queue.length) { clearInterval(this.timer); this.timer = undefined; }
      this.options.log?.(`faces of ${reels} reels done in ${Math.round((this.now() - from) / 60_000)} min`);
    }
  }
}
/** Whether a night reel still has its face step ahead (so the batch waits for it). Not known yet (its voice is being made): yes. */
export function facesAhead(job: { state: string; options: { hybrid?: { talking?: { on?: boolean } }; cameraFace?: boolean }; stages: Array<{ id: string; state: string }> } | null | undefined): boolean {
  if (!job) return true;
  return job.state === 'running' && Boolean(job.options.hybrid?.talking?.on) && !job.options.cameraFace && job.stages.some((s) => s.id === 'hybrid-make' && s.state === 'pending');
}
