/**
 * Remake a reel in another language, step 3 (owner, 2026-12-19): make the new voice, start the face + pictures reel in
 * the target account, and hand it the pictures taken from the original reel (erase.py), each tied to the new
 * language's words it shows, so the director reuses them instead of drawing them again.
 *
 *   npx tsx scripts/remake/run.mts <job.json>
 *
 * job.json: { account, title, lines: string[], instruction?, director?, media?: [{ uploadId }], faces?: number,
 *   pictures?: [{ file, said (exact words of `lines` it shows), shows, look? }] }
 * Talks to the live app on this machine (localhost = owner). Prints the project id, then waits for the reel.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';

const APP = 'http://127.0.0.1:3001';
const job = JSON.parse(await fs.readFile(process.argv[2], 'utf8'));
const headers = { 'Content-Type': 'application/json', 'x-studio-account': job.account };
const call = async (route: string, body?: unknown) => {
  const res = await fetch(`${APP}${route}`, { method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json() as any;
  if (!res.ok) throw new Error(`${route}: ${data.error ?? res.status}`);
  return data;
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const log = (line: string) => console.log(`${new Date().toISOString().slice(11, 19)} ${job.title}: ${line}`);

// 1. The voice.
const voice = (await call('/api/stick/narrate', { script: { title: job.title, lines: job.lines }, ...(job.instruction ? { instruction: job.instruction } : {}) })).job;
let v = voice;
while (v.state === 'running') { await sleep(5000); v = (await call(`/api/stick/narrate/${voice.id}`)).job; }
if (v.state !== 'ready') throw new Error(`voice failed: ${v.error}`);
log(`voice ready, ${Math.round(v.seconds)} s`);

// 2. The reel (one face moment unless asked).
const { projectId } = await call('/api/stick/hybrid', {
  narrationId: voice.id, title: job.title,
  hybrid: { talking: { on: true, count: job.faces ?? 1, minSec: 1.2, maxSec: 2, notBeforeSec: 3 }, broll: { on: true, modes: ['full', 'blur', 'card'] }, stick: { on: true, maxScenes: 3, hook: true } },
  director: { notes: job.director ?? '' }, ...(job.media?.length ? { media: job.media } : {}),
});
log(`reel ${projectId}`);

// 3. The original's pictures, into this reel's picture library before the director plans (transcribing comes first).
if (job.pictures?.length) {
  const workDir = path.join(process.env.HOME!, 'VideoCleaner', 'projects', projectId);
  const dir = path.join(workDir, 'picture-library'); await fs.mkdir(dir, { recursive: true });
  const entries = [];
  for (const [i, p] of job.pictures.entries()) {
    const file = path.join(dir, `orig-${i + 1}${path.extname(p.file) || '.png'}`);
    await fs.copyFile(p.file, file);
    entries.push({ id: `orig-${i + 1}`, file, from: 'w000001', to: 'w000001', shows: String(p.shows ?? '').slice(0, 220), ...(p.look ? { look: p.look } : {}), source: 'plan', said: { text: p.said, before: '', after: '' } });
  }
  await fs.writeFile(path.join(workDir, 'picture-library.json'), JSON.stringify(entries, null, 1));
  log(`${entries.length} pictures from the original handed over`);
}

// 4. Wait for it.
for (;;) {
  await sleep(30_000);
  const state = await call(`/api/projects/${projectId}/auto`);
  if (state.state === 'completed') { log(`done: ${state.outputPath}`); break; }
  if (state.state === 'failed' || state.state === 'idle') throw new Error(`reel ${projectId} ${state.state}: ${state.error ?? ''}`);
}
