import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { sweepClaudeVersions, sweepCodexPictures, sweepReelScratch, sweepSamplePictures, sweepTemp } from './disk-upkeep.js';
import { captionsReady } from './auto-reel.js';

const HOUR = 3_600_000; const DAY = 24 * HOUR;
async function put(file: string, ageMs: number, bytes = 100) {
  await fs.mkdir(path.dirname(file), { recursive: true }); await fs.writeFile(file, Buffer.alloc(bytes));
  const when = new Date(Date.now() - ageMs); await fs.utimes(file, when, when); await fs.utimes(path.dirname(file), when, when);
}
const exists = (file: string) => fs.stat(file).then(() => true, () => false);

test('Codex picture copies go after 2 days, in every Codex home; new ones stay', async () => {
  const home = await fs.mkdtemp(path.join(os.tmpdir(), 'disk-home-'));
  await put(path.join(home, '.codex/generated_images/old/a.png'), 3 * DAY);
  await put(path.join(home, '.codex/generated_images/new/a.png'), HOUR);
  await put(path.join(home, '.codex-accounts/alby/generated_images/old/a.png'), 3 * DAY);
  assert.equal(await sweepCodexPictures({ home, tmp: home, uid: 1, processStart: Date.now() }), 200);
  assert.equal(await exists(path.join(home, '.codex/generated_images/old')), false);
  assert.equal(await exists(path.join(home, '.codex/generated_images/new/a.png')), true);
  assert.equal(await exists(path.join(home, '.codex-accounts/alby/generated_images/old')), false);
});

test('temp folders: old bundles from an earlier server run, old test folders and stale Claude scratch go; in-use ones stay', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'disk-tmp-'));
  const started = Date.now() - 2 * DAY;
  await put(path.join(tmp, 'remotion-webpack-bundle-old/x.js'), 3 * DAY); // made before this server started
  await put(path.join(tmp, 'remotion-webpack-bundle-mine/x.js'), DAY); // this server's cached bundle
  await put(path.join(tmp, 'video-cleaner-caption-bundle/x.js'), 5 * DAY); // in use for every render
  await put(path.join(tmp, 'node-sync-abc/x'), 2 * DAY);
  await put(path.join(tmp, 'node-sync-new/x'), HOUR);
  await put(path.join(tmp, 'something-else/x'), 9 * DAY); // not ours
  await put(path.join(tmp, 'claude-7/-home-x/old-session/scratchpad/a'), 4 * DAY);
  { const when = new Date(Date.now() - 4 * DAY); await fs.utimes(path.join(tmp, 'claude-7/-home-x/old-session'), when, when); }
  await put(path.join(tmp, 'claude-7/-home-x/live-session/scratchpad/a'), HOUR);
  await sweepTemp({ home: tmp, tmp, uid: 7, processStart: started });
  for (const [rel, kept] of [['remotion-webpack-bundle-old', false], ['remotion-webpack-bundle-mine', true], ['video-cleaner-caption-bundle', true], ['node-sync-abc', false],
    ['node-sync-new', true], ['something-else', true], ['claude-7/-home-x/old-session', false], ['claude-7/-home-x/live-session', true]] as const) assert.equal(await exists(path.join(tmp, rel)), kept, rel);
});

test('old Claude Code versions go; the current one, the newest two and running ones stay', async () => {
  const home = await fs.mkdtemp(path.join(os.tmpdir(), 'disk-claude-'));
  const dir = path.join(home, '.local/share/claude/versions');
  for (const v of ['2.1.9', '2.1.10', '2.1.11', '2.1.12', '2.1.13']) await put(path.join(dir, v), DAY);
  await fs.mkdir(path.join(home, '.local/bin'), { recursive: true }); await fs.symlink(path.join(dir, '2.1.12'), path.join(home, '.local/bin/claude'));
  assert.equal(await sweepClaudeVersions({ home, tmp: home, uid: 1, processStart: Date.now(), running: new Set(['2.1.9']) }), 200); // 2.1.10 and 2.1.11
  assert.deepEqual((await fs.readdir(dir)).sort(), ['2.1.12', '2.1.13', '2.1.9']);
});

test('a caption list is ready only when its images are there (a reel back from R2 has the list alone)', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cap it's-"));
  const list = path.join(dir, 'captions-glass.txt'); const image = path.join(dir, 'captions-glass-frames', 'state-0.png');
  assert.equal(await captionsReady(list), false);
  await fs.writeFile(list, `ffconcat version 1.0\nfile '${image.replace(/'/g, "'\\''")}'\noption framerate 30\nduration 1.000000\n`);
  assert.equal(await captionsReady(list), false);
  await fs.mkdir(path.dirname(image), { recursive: true }); await fs.writeFile(image, 'x');
  assert.equal(await captionsReady(list), true);
});

test('a finished reel loses only its drawing leftovers, and only when they are old and nobody is editing it', async () => {
  const reel = await fs.mkdtemp(path.join(os.tmpdir(), 'disk-reel-'));
  const scratch = ['auto/captions-glass-frames/s.png', 'auto/motion-layer-frames/m.png', 'broll/codex-work/seg-1-png/seg-1.png', 'mini/broll/codex-work/a/a.png'];
  const kept = ['exports/reel.mp4', 'auto/video.mp4', 'auto/hybrid-broll/seg-1.png', 'auto/captions-glass.txt', 'broll/scene-1.png', 'auto/thumb/cover.jpg', 'project.json'];
  const age = async (ms: number) => { for (const rel of [...scratch, ...kept]) await put(path.join(reel, rel), ms); for (const dir of ['broll/codex-work', 'mini/broll/codex-work']) { const when = new Date(Date.now() - ms); await fs.utimes(path.join(reel, dir), when, when); } };
  await age(HOUR); assert.equal(await sweepReelScratch(reel, { idle: () => true }), 0); // just made
  await age(DAY); assert.equal(await sweepReelScratch(reel, { idle: () => false }), 0); // being edited
  for (const rel of scratch) assert.equal(await exists(path.join(reel, rel)), true, rel);
  assert.equal(await sweepReelScratch(reel, { idle: () => true }), 400);
  for (const rel of scratch) assert.equal(await exists(path.join(reel, rel)), false, rel);
  for (const rel of kept) assert.equal(await exists(path.join(reel, rel)), true, rel);
});

test('sample pictures: only the old Codex scratch copies go', async () => {
  const configDir = await fs.mkdtemp(path.join(os.tmpdir(), 'disk-samples-')); const work = path.join(configDir, 'clip-scenes/work/broll/codex-work');
  await put(path.join(configDir, 'clip-scenes/A1.png'), 9 * DAY); await put(path.join(work, 'A1-png/A1.png'), 9 * DAY); await put(path.join(work, 'A2-png/A2.png'), HOUR);
  assert.equal(await sweepSamplePictures({ home: configDir, tmp: configDir, uid: 1, processStart: Date.now(), configDir }), 100);
  assert.deepEqual([await exists(path.join(configDir, 'clip-scenes/A1.png')), await exists(path.join(work, 'A1-png')), await exists(path.join(work, 'A2-png/A2.png'))], [true, false, true]);
});
