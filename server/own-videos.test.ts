import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import { cleanOwnVideoParts, cutOwnVideoPart, ownVideoPrompt } from './own-videos.js';

const exec = promisify(execFile);
const words = Array.from({ length: 30 }, (_, i) => ({ id: `w${i}`, text: `t${i}`, start: i, end: i + 0.8 }));

test('own videos: parts are kept inside the clip and the talk; overlaps and bad ids are dropped', () => {
  const parts = cleanOwnVideoParts({ parts: [
    { clipStart: 2, clipEnd: 7, startWordId: 'w5', endWordId: 'w9', shows: 'root canal' },
    { clipStart: 1, clipEnd: 4, startWordId: 'w8', endWordId: 'w12', shows: 'overlaps the first' },
    { clipStart: 18, clipEnd: 40, startWordId: 'w15', endWordId: 'w20', shows: 'runs past the end' },
    { clipStart: 0, clipEnd: 3, startWordId: 'nope', endWordId: 'w3' },
  ] }, { id: 'P1', seconds: 20 }, words, [{ start: 14.5, end: 14.9 }]);
  assert.deepEqual(parts.map((p) => [p.startWordId, p.endWordId, p.clipStart, p.clipEnd]), [['w5', 'w9', 2, 7], ['w15', 'w20', 18, 20]]);
  assert.deepEqual(cleanOwnVideoParts({ parts: [{ clipStart: 0, clipEnd: 3, startWordId: 'w5', endWordId: 'w6' }] }, { id: 'P2', seconds: 10 }, words, [{ start: 4, end: 7 }]), [], 'another video already has those words');
});

test('own videos: the prompt carries the note, the directions and the talk with word ids', () => {
  const prompt = ownVideoPrompt({ id: 'P1', name: 'rct.mp4', seconds: 20, note: 'root canal I did' }, words.slice(0, 3), 'show my treatment when I talk about pain', [{ startWordId: 'w0', endWordId: 'w1' }]);
  assert.match(prompt, /root canal I did/); assert.match(prompt, /talk about pain/); assert.match(prompt, /do not use them: w0-w1/);
  assert.match(prompt, /0\.0 s: w0:t0 w1:t1 w2:t2/);
});

test('own videos: a landscape clip becomes a 1080x1920 clip on a blurred copy, muted, with a still', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'own-video-')); const file = path.join(dir, 'land.mp4');
  await exec('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=320x180:rate=25:duration=4', '-f', 'lavfi', '-i', 'sine=duration=4', '-shortest', '-c:v', 'libx264', '-c:a', 'aac', file]);
  const cut = await cutOwnVideoPart('ffmpeg', { id: 'P1', file, name: 'land.mp4', note: '', seconds: 4 }, { videoId: 'P1', clipStart: 1, clipEnd: 3, startWordId: 'w1', endWordId: 'w2', shows: '' }, path.join(dir, 'out'));
  const { stdout } = await exec('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height:format=duration', '-of', 'json', cut.clip]);
  const info = JSON.parse(stdout) as { streams: Array<{ codec_type: string; width?: number; height?: number }>; format: { duration: string } };
  assert.deepEqual(info.streams.map((s) => [s.codec_type, s.width, s.height]), [['video', 1080, 1920]]);
  assert.ok(Math.abs(Number(info.format.duration) - 2) < 0.15);
  assert.ok((await fs.stat(cut.still)).size > 0);
  await fs.rm(dir, { recursive: true, force: true });
});
