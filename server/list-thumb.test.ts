import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { listThumb, thumbWidth } from './list-thumb.js';

test('thumbWidth: only pictures, rounded up to a known width', () => {
  assert.equal(thumbWidth('120', 'cover.jpg'), 120);
  assert.equal(thumbWidth('100', 'cover.PNG'), 120);
  assert.equal(thumbWidth('300', 'cover.webp'), 360);
  assert.equal(thumbWidth('5000', 'cover.jpg'), 480);
  assert.equal(thumbWidth(undefined, 'cover.jpg'), 0);
  assert.equal(thumbWidth('abc', 'cover.jpg'), 0);
  assert.equal(thumbWidth('120', 'reel.mp4'), 0);
});

test('listThumb makes a small copy once, and a new one when the cover changes', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'list-thumb-'));
  try {
    const cover = path.join(dir, 'cover.jpg');
    execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=red:s=1080x1920', '-frames:v', '1', cover]);
    const stat = await fs.stat(cover);
    const small = await listThumb(cover, stat, 120, 'ffmpeg', path.join(dir, 'thumbs'));
    assert.notEqual(small, cover);
    assert.ok((await fs.stat(small)).size < stat.size);
    const probe = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', small]).toString().trim();
    assert.equal(probe, '120,214');
    assert.equal(await listThumb(cover, stat, 120, 'ffmpeg', path.join(dir, 'thumbs')), small);
    const changed = await listThumb(cover, { ...stat, mtimeMs: stat.mtimeMs + 1000 }, 120, 'ffmpeg', path.join(dir, 'thumbs'));
    assert.notEqual(changed, small);
    // Not a picture ffmpeg can read: the original comes back.
    const broken = path.join(dir, 'broken.jpg'); await fs.writeFile(broken, 'nope');
    assert.equal(await listThumb(broken, await fs.stat(broken), 120, 'ffmpeg', path.join(dir, 'thumbs')), broken);
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
});
