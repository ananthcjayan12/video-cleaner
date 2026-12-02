// Experiment: render caption/sticker cues as transparent WebMs with one Remotion bundle, then composite them over a clip.
// Usage: node experiments/caption-styles/render.mjs <cues.json> <base.mp4> <out.mp4>
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { spawnSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const [cuesPath, basePath, outPath] = process.argv.slice(2);
const { cues, from = 0, to } = JSON.parse(await fs.readFile(cuesPath, 'utf8'));
const work = path.join(path.dirname(outPath), 'cue-renders');
await fs.mkdir(work, { recursive: true });

let t = Date.now();
const serveUrl = await bundle({ entryPoint: path.join(here, 'src/index.tsx'), publicDir: path.join(here, 'public'), outDir: path.join(work, 'bundle') });
console.log(`bundled in ${((Date.now() - t) / 1000).toFixed(1)}s`);

const files = [];
for (const [index, cue] of cues.entries()) {
  t = Date.now();
  const inputProps = { ...cue.props, duration: cue.end - cue.start };
  const composition = await selectComposition({ serveUrl, id: cue.template, inputProps, browserExecutable: process.env.CHROME_BIN || '/usr/bin/google-chrome' });
  const file = path.join(work, `cue-${String(index).padStart(2, '0')}-${cue.template}.webm`);
  await renderMedia({
    composition, serveUrl, inputProps, codec: 'vp9', imageFormat: 'png', pixelFormat: 'yuva420p', outputLocation: file,
    concurrency: 2, browserExecutable: process.env.CHROME_BIN || '/usr/bin/google-chrome', muted: true, overwrite: true,
  });
  console.log(`${cue.template} ${cue.start}-${cue.end}s rendered in ${((Date.now() - t) / 1000).toFixed(1)}s`);
  files.push({ file, start: cue.start - from, y: cue.y ?? 0 });
}

// LAYERS_ONLY=1 stops here: another compositor (e.g. the glass-blur pass) uses the cue WebMs.
if (process.env.LAYERS_ONLY) { console.log(JSON.stringify(files)); process.exit(0); }

// Composite: upscale the base to 1080x1920 and lay each transparent cue on at its start time.
const inputs = ['-ss', String(from), ...(to ? ['-to', String(to)] : []), '-i', basePath];
const filters = ['[0:v]scale=1080:1920:flags=lanczos,setsar=1,format=yuv420p[b0]'];
files.forEach(({ file, start, y }, i) => {
  inputs.push('-c:v', 'libvpx-vp9', '-i', file);
  filters.push(`[${i + 1}:v]setpts=PTS-STARTPTS+${start.toFixed(3)}/TB[o${i}]`);
  filters.push(`[b${i}][o${i}]overlay=0:${y}:eof_action=pass:format=auto[b${i + 1}]`);
});
t = Date.now();
const result = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...inputs, '-filter_complex', filters.join(';'), '-map', `[b${files.length}]`, '-map', '0:a?',
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', outPath], { stdio: 'inherit' });
if (result.status !== 0) process.exit(result.status ?? 1);
console.log(`composited in ${((Date.now() - t) / 1000).toFixed(1)}s -> ${outPath}`);
