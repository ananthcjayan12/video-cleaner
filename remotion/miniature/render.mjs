// node render.mjs <dir> still <reel.json> <t1:out1.jpg,t2:out2.jpg> [scale] | video <reel.json> <out.mp4>
// Pictures are served from <dir>/public, then from the shared library (MINI_LIBRARY). The bundle is kept in MINI_BUNDLE.
import http from 'node:http'; import path from 'node:path'; import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler'; import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
const here = path.dirname(fileURLToPath(import.meta.url)); const [dir, mode, reelFile, a, scale] = process.argv.slice(2);
const folders = [path.join(dir, 'public'), path.join(process.env.MINI_LIBRARY ?? dir, 'public')]; const types = { '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const name = path.basename(decodeURIComponent((req.url ?? '').split('?')[0])); const file = folders.map((folder) => path.join(folder, name)).find((candidate) => existsSync(candidate));
  if (!file) { console.error(`missing picture ${name}`); res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream', 'access-control-allow-origin': '*', 'cache-control': 'max-age=3600' }); createReadStream(file).pipe(res);
}).listen(0, '127.0.0.1');
await new Promise((resolve) => server.on('listening', resolve));
const inputProps = { ...JSON.parse(readFileSync(reelFile, 'utf8')), base: `http://127.0.0.1:${server.address().port}` };
const outDir = process.env.MINI_BUNDLE ?? path.join(dir, 'bundle'); const built = path.join(outDir, 'index.html');
const stale = !existsSync(built) || ['Miniature.tsx', 'index.tsx', 'types.ts'].some((file) => statSync(path.join(here, file)).mtimeMs > statSync(built).mtimeMs);
const serveUrl = stale ? await bundle({ entryPoint: path.join(here, 'index.tsx'), outDir }) : outDir;
const browser = { browserExecutable: process.env.MINI_CHROME || undefined, chromeMode: 'chrome-for-testing' };
const composition = await selectComposition({ serveUrl, id: 'Miniature', inputProps, ...browser });
if (mode === 'still') for (const item of a.split(',')) {
  const cut = item.indexOf(':'); await renderStill({ serveUrl, composition, inputProps, ...browser, frame: Math.min(composition.durationInFrames - 1, Math.round(Number(item.slice(0, cut)) * 30)), scale: Number(scale) || 1, imageFormat: 'jpeg', jpegQuality: 92, output: item.slice(cut + 1) });
} else await renderMedia({ serveUrl, composition, inputProps, ...browser, codec: 'h264', crf: 18, muted: true, concurrency: 2, imageFormat: 'jpeg', jpegQuality: 92, outputLocation: a, onProgress: ({ progress }) => process.stdout.write(`progress ${progress.toFixed(3)}\n`) });
server.close(); process.exit(0);
