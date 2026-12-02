// Preview stills for the Jithu & Vackachan duo look.
// npx tsx experiments/duo-stills.mts <projectDir> <outDir> <setImage.jpg|-> t1 t2 ...
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { promises as fs } from 'node:fs';
import path from 'node:path';

const [dir, out, setImage, ...times] = process.argv.slice(2);
const draft = JSON.parse(await fs.readFile(path.join(dir, 'stick-draft.json'), 'utf8'));
const project = JSON.parse(await fs.readFile(path.join(dir, 'project.json'), 'utf8'));
const setUrl = setImage && setImage !== '-' ? `data:image/jpeg;base64,${(await fs.readFile(setImage)).toString('base64')}` : undefined;
const root = path.resolve('remotion/stick-reel');
const serveUrl = await bundle({ entryPoint: path.join(root, 'index.tsx'), publicDir: path.join(root, 'local') });
const inputProps = { scenes: draft.scenes, words: draft.words, duration: project.media.duration, faces: 'stick-demo', badge: '', theme: {}, style: 'vackachan-jithu',
  tracker: draft.tracker ?? [], cast: [], setUrl, photoUrls: [] };
const browserExecutable = process.env.CHROME_BIN || '/usr/bin/google-chrome';
const composition = await selectComposition({ serveUrl, id: 'ReelStudio', inputProps, browserExecutable });
await fs.mkdir(out, { recursive: true });
for (const t of times) {
  await renderStill({ serveUrl, composition, inputProps, frame: Math.round(Number(t) * 30), output: path.join(out, `duo_${t}.jpg`), imageFormat: 'jpeg', scale: 0.5, browserExecutable });
}
