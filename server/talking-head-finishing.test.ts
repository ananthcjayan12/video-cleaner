import test from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { lookMotion, renderTalkingSlices } from './talking-head.js';

// The grain of a face clip runs on our own CPU: the next face (and the next reel of a night) must not wait for it, or the
// Modal machine shuts down meanwhile (2027-01-01: 8 extra starts in one batch). These clips are there already, so no GPU.
test('a face clip is finished next to the following one, and is only there when its grain is done', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'faces-')); const ff = process.env.FFMPEG_BIN || 'ffmpeg';
  try {
    const look = path.join(dir, 'look.png'); const voice = path.join(dir, 'voice.wav'); const outDir = path.join(dir, 'out'); await fs.mkdir(outDir);
    await fs.writeFile(look, ''); await fs.writeFile(path.join(dir, 'look.motion.json'), JSON.stringify({ grain: 5 }));
    assert.equal((await lookMotion(look)).grain, 5); // without it the clips below would be asked from the real Modal
    spawnSync(ff, ['-v', 'error', '-f', 'lavfi', '-i', 'sine=duration=4', voice]);
    for (const id of ['a', 'b']) spawnSync(ff, ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=480x832:rate=25:duration=1', '-pix_fmt', 'yuv420p', path.join(outDir, `${id}.plain.mp4`)]);
    for (const id of ['a', 'b']) assert.ok((await fs.stat(path.join(outDir, `${id}.plain.mp4`))).size > 20_000); // same reason
    const slices = [{ id: 'a', start: 0, end: 1 }, { id: 'b', start: 1, end: 2 }]; const finishing: Promise<unknown>[] = [];
    const there = (name: string) => fs.stat(path.join(outDir, name)).then(() => true, () => false);
    const made = await renderTalkingSlices({ ffmpegBin: ff, lookPath: look, narration: voice, outDir, slices, prompt: 'x', finishing });
    assert.equal(made.length, 2); assert.equal(finishing.length, 2); assert.equal(await there('b.mp4'), false);
    await Promise.all(finishing);
    assert.deepEqual(await Promise.all(['a.mp4', 'b.mp4', 'a.plain.mp4', 'b.plain.mp4'].map(there)), [true, true, false, false]);
    for (const id of ['a', 'b']) await fs.rename(path.join(outDir, `${id}.mp4`), path.join(outDir, `${id}.plain.mp4`));
    await renderTalkingSlices({ ffmpegBin: ff, lookPath: look, narration: voice, outDir, slices, prompt: 'x' }); // nobody collects: done on return
    assert.deepEqual(await Promise.all(['a.mp4', 'b.mp4'].map(there)), [true, true]);
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
});
