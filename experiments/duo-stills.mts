// Preview stills for the Jithu & Vackachan duo look.
// npx tsx experiments/duo-stills.mts <projectDir> <outDir> <setImage.jpg|-> t1 t2 ...
// Optional env: LOOK=plate|float|cutaway, PHOTOS=a.jpg:photo,b.png:screenshot  SCENE_PHOTOS=3:0,10:1 (scene index:photo index)
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { promises as fs } from 'node:fs';
import path from 'node:path';

const [dir, out, setImage, ...times] = process.argv.slice(2);
const draft = JSON.parse(await fs.readFile(path.join(dir, 'stick-draft.json'), 'utf8'));
const project = JSON.parse(await fs.readFile(path.join(dir, 'project.json'), 'utf8'));
const setUrl = setImage && setImage !== '-' ? `data:image/jpeg;base64,${(await fs.readFile(setImage)).toString('base64')}` : undefined;
const photos = (process.env.PHOTOS ?? '').split(',').filter(Boolean).map((p) => p.split(':'));
const photoUrls = await Promise.all(photos.map(async ([file]) => `data:image/${file.endsWith('.png') ? 'png' : 'jpeg'};base64,${(await fs.readFile(file)).toString('base64')}`));
for (const pair of (process.env.SCENE_PHOTOS ?? '').split(',').filter(Boolean)) { const [scene, photo] = pair.split(':').map(Number); draft.scenes[scene].photo = photo; }
const root = path.resolve('remotion/stick-reel');
const serveUrl = await bundle({ entryPoint: path.join(root, 'index.tsx'), publicDir: path.join(root, 'local') });
const inputProps = { scenes: draft.scenes, words: draft.words, duration: project.media.duration, faces: 'stick-demo', badge: '', theme: {}, style: process.env.STYLE ?? 'vackachan-jithu', cast: draft.cast ?? [],
  tracker: draft.tracker ?? [], setUrl, photoUrls, photoKinds: photos.map(([, kind]) => kind ?? 'photo'), ...(process.env.LOOK ? { brollLook: process.env.LOOK } : {}) };
const browserExecutable = process.env.CHROME_BIN || '/usr/bin/google-chrome';
const composition = await selectComposition({ serveUrl, id: 'ReelStudio', inputProps, browserExecutable });
await fs.mkdir(out, { recursive: true });
for (const t of times) {
  await renderStill({ serveUrl, composition, inputProps, frame: Math.round(Number(t) * 30), output: path.join(out, `${process.env.LOOK ?? 'duo'}_${t}.jpg`), imageFormat: 'jpeg', scale: 0.5, browserExecutable });
}
