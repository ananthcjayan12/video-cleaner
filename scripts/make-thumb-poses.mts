/**
 * Make a thumbnail persona's pose photos once with Codex image generation (ChatGPT plan, no API key), the person's
 * reference photos attached. Only missing poses are made, three at a time.
 *   [OUT_DIR=<review folder>] node --import tsx scripts/make-thumb-poses.mts ananthu ~/.video-cleaner/looks/ananthu-studio-v4.png ~/.video-cleaner/looks/ananthu-podcast-b.png
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { generateWithAgentCli } from '../server/broll.ts';
import { ANANTHU, ATHIRA, JITHU, POOJA, jithuPosePrompt, personaPoseDir } from '../server/stick-thumbnail.ts';

const [id, ...references] = process.argv.slice(2);
const persona = [ANANTHU, ATHIRA, JITHU, POOJA].find((p) => p.id === id);
if (!persona || !references.length) { console.error('usage: make-thumb-poses.ts <ananthu|athira|jithu|pooja> <reference.png>...'); process.exit(1); }
// OUT_DIR: make them somewhere else first (a review folder), so none is used before the owner has looked at it.
const dir = process.env.OUT_DIR || personaPoseDir(persona); await fs.mkdir(dir, { recursive: true });
const live = personaPoseDir(persona);
const work = path.join(dir, 'codex-work'); await fs.mkdir(work, { recursive: true });
const only = process.env.POSES ? new Set(process.env.POSES.split(',')) : null;
const todo = [];
for (const pose of persona.poses) {
  if (only && !only.has(pose.id)) continue;
  const out = path.join(dir, `pose-${pose.id}.png`);
  if (!only && ((await fs.stat(out).catch(() => null))?.size || (await fs.stat(path.join(live, `pose-${pose.id}.png`)).catch(() => null))?.size)) continue;
  todo.push({ pose, out });
}
console.log(`${todo.length} pose(s) to make in ${dir}`);
let next = 0;
const worker = async () => {
  while (next < todo.length) {
    const { pose, out } = todo[next++]; const t0 = Date.now();
    try {
      await generateWithAgentCli('codex-cli', jithuPosePrompt(pose, persona), { codexBin: process.env.CODEX_BIN || 'codex' }, work, out, references);
      console.log(`ok ${pose.id} (${Math.round((Date.now() - t0) / 1000)} s)`);
    } catch (error) { console.log(`FAILED ${pose.id}: ${error instanceof Error ? error.message.slice(0, 200) : error}`); }
  }
};
await Promise.all([worker(), worker(), worker()]);
