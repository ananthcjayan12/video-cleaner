import { promises as fs } from 'node:fs';
import path from 'node:path';

/**
 * One request, one effect (owner's handoff, 2026-12-30). Writing a script takes minutes, so the caller may lose the
 * connection after PractiReel started. A request that carries its own id is remembered on disk: asking again gives the
 * first answer back and never writes a second script, and the caller can ask what became of it before it tries again.
 */
export type RequestRecord = { requestId: string; account: string; state: 'working' | 'done' | 'failed'; startedAt: string; finishedAt?: string; status?: number; answer?: unknown };
export const requestIdFrom = (value: unknown) => (typeof value === 'string' && /^[\w:.-]{8,120}$/.test(value) ? value : undefined);

export class RequestLedger {
  /** Requests this process is working on now. One left "working" on disk by an earlier process was cut off by a restart. */
  private live = new Set<string>();
  constructor(private dir: () => string) {}
  private file(id: string) { return path.join(this.dir(), `${encodeURIComponent(id).replace(/%/g, '_')}.json`); }
  private async save(record: RequestRecord) {
    const file = this.file(record.requestId); const tmp = `${file}.tmp-${process.pid}`;
    await fs.mkdir(this.dir(), { recursive: true }); await fs.writeFile(tmp, JSON.stringify(record, null, 1)); await fs.rename(tmp, file);
  }
  async get(id: string): Promise<RequestRecord | null> {
    const record = await fs.readFile(this.file(id), 'utf8').then((text) => JSON.parse(text) as RequestRecord, () => null);
    if (record?.state === 'working' && !this.live.has(id)) return { ...record, state: 'failed', answer: { error: 'PractiReel restarted while it was working on this.' } };
    return record;
  }
  /** Start it, or say why not: it is running already, or it was done before (with the first answer). */
  async begin(id: string, account: string): Promise<{ start: true } | { start: false; record: RequestRecord }> {
    if (this.live.has(id)) return { start: false, record: (await this.get(id)) ?? { requestId: id, account, state: 'working', startedAt: new Date().toISOString() } };
    this.live.add(id); // before anything is awaited, so two requests at the same moment cannot both start
    const before = await this.get(id).catch(() => null);
    const own = await fs.readFile(this.file(id), 'utf8').then((text) => JSON.parse(text) as RequestRecord, () => null);
    if (own && own.account !== account) { this.live.delete(id); throw new Error('This request id belongs to another account.'); }
    if (before?.state === 'done') { this.live.delete(id); return { start: false, record: before }; }
    try { await this.save({ requestId: id, account, state: 'working', startedAt: new Date().toISOString() }); } catch (error) { this.live.delete(id); throw error; }
    return { start: true };
  }
  async finish(id: string, account: string, status: number, answer: unknown) {
    const startedAt = (await fs.readFile(this.file(id), 'utf8').then((text) => (JSON.parse(text) as RequestRecord).startedAt, () => undefined)) ?? new Date().toISOString();
    try { await this.save({ requestId: id, account, state: status < 400 ? 'done' : 'failed', startedAt, finishedAt: new Date().toISOString(), status, answer }); }
    finally { this.live.delete(id); }
  }
}
