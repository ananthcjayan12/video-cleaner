// Try the duo director + Codex B-roll on an existing duo project (writes into a copy):
// npx tsx experiments/duo-plan-pictures.mts <duo-project-dir> <out-dir>
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { planDuoReelWithAi } from '../server/stick-planner.js';
import { makeStickPictures } from '../server/stick-pictures.js';

const [src, out] = process.argv.slice(2).map((p) => path.resolve(p));
await fs.mkdir(out, { recursive: true });
const draft = JSON.parse(await fs.readFile(path.join(src, 'stick-draft.json'), 'utf8'));
const project = JSON.parse(await fs.readFile(path.join(src, 'project.json'), 'utf8'));
let t = Date.now();
const planned = await planDuoReelWithAi({
  textConfig: { claudeBin: '/home/ananthu/.local/bin/claude', codexBin: '/home/ananthu/.npm-global/bin/codex' },
  choice: { provider: 'claude-cli', model: 'claude-opus-5-5', effort: 'medium' } as never,
  workDir: out, existing: { ...draft, set: undefined, photos: undefined }, duration: project.media.duration, niche: 'dental',
});
console.log('plan', Math.round((Date.now() - t) / 1000) + 's', JSON.stringify({ tracker: planned.tracker, setPrompt: planned.setPrompt, photoKinds: planned.photoKinds, photoPrompts: planned.photoPrompts, photoLines: planned.scenes.map((s, i) => [i, s.photo]).filter(([, p]) => p !== undefined) }, null, 1));
t = Date.now();
const pictures = await makeStickPictures({
  engine: 'chatgpt', assetsDir: path.join(out, 'stick-assets'), workDir: out, setPrompt: planned.setPrompt ?? '', photoPrompts: planned.photoPrompts ?? [], photoKinds: planned.photoKinds ?? [],
  config: { codexBin: '/home/ananthu/.npm-global/bin/codex' } as never, browser: { provider: 'claude', model: 'claude-opus-5-5', claudeBin: '/home/ananthu/.local/bin/claude' },
  ffmpeg: 'ffmpeg', ffprobe: 'ffprobe', progress: (stage) => console.log(Math.round((Date.now() - t) / 1000) + 's', stage),
});
console.log('pictures', Math.round((Date.now() - t) / 1000) + 's', JSON.stringify(pictures));
await fs.writeFile(path.join(out, 'stick-draft.json'), JSON.stringify({ ...planned, set: pictures.set, photos: pictures.photos }, null, 1));
await fs.copyFile(path.join(src, 'project.json'), path.join(out, 'project.json'));
