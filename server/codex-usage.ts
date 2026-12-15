import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { IMAGE_PRICE_USD, usageContext } from './usage.js';

/**
 * How much of the ChatGPT plan's Codex limit the pictures use (owner, 2026-12-04: "so I know whether the API or the
 * $20 subscription is cheaper"). Codex reports only the WEEKLY limit, in whole percent, so one picture cannot be
 * measured alone: we read the % before and after every run of Codex pictures (pictures that overlap count as one
 * batch) and divide the total rise by the pictures made. It gets reliable after a few dozen pictures.
 * Reading the limit (`codex app-server` → account/rateLimits/read) is free and makes nothing.
 */
export type CodexReading = { usedPercent: number; windowMins: number; resetsAt: number; plan?: string; at: string };
export type CodexImageRecord = { at: string; ok: boolean; task: string; project?: string; output: string; seconds: number };
export type CodexBatch = { start: string; end: string; model: string; before: CodexReading | null; after: CodexReading | null; images: CodexImageRecord[] };

export const codexUsageFile = () => process.env.VIDEO_CLEANER_CODEX_USAGE_FILE || path.join(os.homedir(), '.video-cleaner', 'codex-usage.jsonl');
/** What one picture would cost on OpenAI's image API (GPT Image 2.5, high, 1024x1536 ≈ $0.165, Dec 2026). */
/** The same API price per picture as every reel's cost meter (usage.ts), so the two pages agree. */
export const API_IMAGE_USD = Number(process.env.CODEX_COMPARE_API_USD || IMAGE_PRICE_USD);
/** The ChatGPT plan price (Plus). */
export const PLAN_USD = Number(process.env.CODEX_PLAN_USD || 20);

const off = () => Boolean(process.env.NODE_TEST_CONTEXT || process.env.CODEX_USAGE_OFF);

/** The Codex limit right now, or null (never throws). */
export async function readCodexUsage(codexBin = 'codex', timeoutMs = 20_000): Promise<CodexReading | null> {
  if (off()) return null;
  return new Promise((resolve) => {
    const env: NodeJS.ProcessEnv = { ...process.env }; delete env.OPENAI_API_KEY; delete env.CODEX_API_KEY;
    let child: ReturnType<typeof spawn>;
    try { child = spawn(codexBin, ['app-server'], { env, stdio: ['pipe', 'pipe', 'ignore'] }); } catch { return resolve(null); }
    let buffer = ''; let done = false;
    const finish = (value: CodexReading | null) => { if (done) return; done = true; clearTimeout(timer); child.kill(); resolve(value); };
    const timer = setTimeout(() => finish(null), timeoutMs);
    child.on('error', () => finish(null)); child.on('close', () => finish(null));
    child.stdout!.on('data', (chunk: Buffer) => {
      buffer += chunk.toString();
      let nl: number;
      while ((nl = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, nl); buffer = buffer.slice(nl + 1);
        let msg: { id?: number; result?: { rateLimits?: { primary?: { usedPercent?: number; windowDurationMins?: number; resetsAt?: number }; planType?: string } } };
        try { msg = JSON.parse(line); } catch { continue; }
        if (msg.id !== 2) continue;
        const limits = msg.result?.rateLimits; const p = limits?.primary;
        finish(p && typeof p.usedPercent === 'number' ? { usedPercent: p.usedPercent, windowMins: p.windowDurationMins ?? 0, resetsAt: p.resetsAt ?? 0, plan: limits?.planType, at: new Date().toISOString() } : null);
      }
    });
    child.stdin!.write([
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: { clientInfo: { name: 'practireel', version: '1' } } },
      { jsonrpc: '2.0', method: 'initialized' },
      { jsonrpc: '2.0', id: 2, method: 'account/rateLimits/read' },
    ].map((m) => JSON.stringify(m)).join('\n') + '\n');
  });
}

let active = 0;
let batch: { start: string; model: string; before: Promise<CodexReading | null>; images: CodexImageRecord[]; codexBin: string } | null = null;

/** Run one Codex picture and log it into the current batch; the batch's before/after readings frame every overlapping picture. */
export async function trackCodexImage<T>(input: { codexBin: string; model: string; output: string }, work: () => Promise<T>): Promise<T> {
  if (off()) return work();
  active += 1;
  if (!batch) batch = { start: new Date().toISOString(), model: input.model, before: readCodexUsage(input.codexBin), images: [], codexBin: input.codexBin };
  const current = batch;
  await current.before; // the reading is taken before the first picture of the batch starts
  const ctx = usageContext(); const t0 = Date.now(); let ok = false;
  try { const result = await work(); ok = true; return result; }
  finally {
    current.images.push({ at: new Date().toISOString(), ok, task: ctx.task, project: ctx.file ? path.basename(path.dirname(ctx.file)) : undefined, output: path.basename(input.output), seconds: Math.round((Date.now() - t0) / 1000) });
    active -= 1;
    if (active === 0 && batch === current) {
      batch = null;
      void (async () => {
        const record: CodexBatch = { start: current.start, end: new Date().toISOString(), model: current.model, before: await current.before, after: await readCodexUsage(current.codexBin), images: current.images };
        await fs.mkdir(path.dirname(codexUsageFile()), { recursive: true });
        await fs.appendFile(codexUsageFile(), JSON.stringify(record) + '\n');
      })().catch((error) => console.error('[codex usage]', error instanceof Error ? error.message : error));
    }
  }
}

export async function loadCodexBatches(file = codexUsageFile()): Promise<CodexBatch[]> {
  const text = await fs.readFile(file, 'utf8').catch(() => '');
  return text.split('\n').filter(Boolean).flatMap((line) => { try { return [JSON.parse(line) as CodexBatch]; } catch { return []; } });
}

/**
 * The plan maths. A batch counts only when both readings exist and fall in the same weekly window (the limit resets
 * weekly, so a rise across a reset is meaningless).
 */
export function summarizeCodexUsage(batches: CodexBatch[], now: CodexReading | null) {
  const measured = batches.filter((b) => b.before && b.after && b.before.resetsAt === b.after.resetsAt);
  const images = measured.reduce((n, b) => n + b.images.filter((i) => i.ok).length, 0);
  const percent = measured.reduce((n, b) => n + Math.max(0, b.after!.usedPercent - b.before!.usedPercent), 0);
  const perImage = images ? percent / images : undefined;
  const perWeek = perImage ? Math.floor(100 / perImage) : undefined;
  const perMonth = perWeek ? Math.floor(perWeek * 30 / 7) : undefined;
  const windowStart = now ? now.resetsAt * 1000 - now.windowMins * 60_000 : 0;
  const thisWeek = batches.filter((b) => Date.parse(b.start) >= windowStart);
  const byTask: Record<string, number> = {}; const byProject: Record<string, number> = {};
  for (const b of batches) for (const i of b.images) if (i.ok) { byTask[i.task] = (byTask[i.task] ?? 0) + 1; if (i.project) byProject[i.project] = (byProject[i.project] ?? 0) + 1; }
  return {
    now, planUsd: PLAN_USD, apiImageUsd: API_IMAGE_USD,
    allTime: { images: batches.reduce((n, b) => n + b.images.filter((i) => i.ok).length, 0), failed: batches.reduce((n, b) => n + b.images.filter((i) => !i.ok).length, 0), batches: batches.length },
    thisWeek: { images: thisWeek.reduce((n, b) => n + b.images.filter((i) => i.ok).length, 0) },
    measured: { images, percent, perImage, perWeek, perMonth, planUsdPerImage: perMonth ? PLAN_USD / perMonth : undefined, apiUsdPerMonthSame: perMonth ? perMonth * API_IMAGE_USD : undefined },
    byTask, byProject,
  };
}
