// Make Jithu's thumbnail pose pack with Codex image generation (his face pack attached as reference).
// npx tsx experiments/jithu-poses.mts <outDir> [pose ...]
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { JITHU_POSES, jithuPosePrompt } from '../server/stick-thumbnail.js';
import { generateWithAgentCli } from '../server/broll.js';

const [out, ...only] = process.argv.slice(2).map((a, i) => (i === 0 ? path.resolve(a) : a));
await fs.mkdir(out, { recursive: true });
const faces = path.resolve('remotion/stick-reel/local/stick-demo');
const refs = ['neutral.png', 'happy.png', 'smirk.png'].map((f) => path.join(faces, f));
const jobs = JITHU_POSES.filter((p) => !only.length || only.includes(p.id));
let next = 0;
const worker = async () => {
  while (next < jobs.length) {
    const pose = jobs[next++]; const t = Date.now();
    try {
      await generateWithAgentCli('codex-cli', jithuPosePrompt(pose), { codexBin: '/home/ananthu/.npm-global/bin/codex' } as never, out, path.join(out, `pose-${pose.id}.png`), refs);
      console.log(pose.id, 'ok', Math.round((Date.now() - t) / 1000) + 's');
    } catch (error) { console.log(pose.id, 'FAILED', (error as Error).message.slice(0, 300)); }
  }
};
await Promise.all([worker(), worker(), worker()]);
