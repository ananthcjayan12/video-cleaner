import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import { cleanMontageShots, fallbackShots, montagePrompt, narrationPlaceholder, placeShots, renderMontage, type MontageItem } from './montage.js';

const exec = promisify(execFile);
const kept = Array.from({ length: 20 }, (_, i) => ({ id: `w${i}`, text: i % 5 === 4 ? `t${i}.` : `t${i}`, start: i * 0.5, end: i * 0.5 + 0.4 }));
const items: MontageItem[] = [{ id: 'P1', kind: 'video', file: '/x/rct.mp4', name: 'rct.mp4', note: 'root canal', seconds: 30 }, { id: 'P2', kind: 'image', file: '/x/clinic.jpg', name: 'clinic.jpg', note: '' }];

test('montage: shots on known words and items, in order, hook on the first word, clip seconds inside the clip', () => {
  const shots = cleanMontageShots({ shots: [
    { startWordId: 'w8', itemId: 'P2', clipStart: 5, strength: 'filler', shows: 'clinic' },
    { startWordId: 'w2', itemId: 'P1', clipStart: 99, strength: 'match', shows: 'drilling' }, // past the clip end
    { startWordId: 'w8', itemId: 'P1', clipStart: 3 }, // same word twice
    { startWordId: 'w12', itemId: 'nope', clipStart: 0 },
  ] }, items, kept);
  assert.deepEqual(shots.map((s) => [s.startWordId, s.itemId, s.clipStart, s.strength]), [['w0', 'P1', 29, 'match'], ['w8', 'P2', 0, 'filler']]);
  assert.ok(fallbackShots(items, kept).length >= 3, 'no answer: the clips in turn');
  assert.deepEqual(cleanMontageShots({ shots: [] }, items, kept).map((s) => s.itemId).slice(0, 2), ['P1', 'P2']);
});

test('montage: shots get both clocks; the base video runs on the narration clock to its end', () => {
  const source = kept.map((w, i) => ({ ...w, start: w.start + (i >= 10 ? 3 : 0), end: w.end + (i >= 10 ? 3 : 0) })); // 3 s cut before w10
  const placed = placeShots([{ startWordId: 'w0', itemId: 'P1', clipStart: 0, strength: 'match', shows: '' }, { startWordId: 'w10', itemId: 'P2', clipStart: 0, strength: 'filler', shows: '' }], kept, source, 14);
  assert.deepEqual(placed.map((s) => [s.start, s.end, s.keptStart, s.keptEnd, s.endWordId]), [[0, 8, 0, 5, 'w9'], [8, 14, 5, 9.9, 'w19']]);
});

test('montage prompt: the talk with word ids, the items with notes, the directions', () => {
  const prompt = montagePrompt(items, kept.slice(0, 6), 'start with the drilling');
  assert.match(prompt, /P1: video, 30\.0 s, "rct\.mp4"; the creator says: root canal/); assert.match(prompt, /start with the drilling/);
  assert.match(prompt, /0\.0 s: w0:t0 w1:t1 w2:t2 w3:t3 w4:t4\./);
});

test('montage: a voice-over becomes a black video, then the shots become a 1080x1920 base video with that voice', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'montage-'));
  const voice = path.join(dir, 'voice.m4a'); const clip = path.join(dir, 'land.mp4'); const photo = path.join(dir, 'photo.jpg');
  await exec('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=5', '-c:a', 'aac', voice]);
  await exec('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=320x180:rate=25:duration=3', '-c:v', 'libx264', clip]);
  await exec('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=200x300:rate=1:duration=1', '-frames:v', '1', photo]);
  const narration = await narrationPlaceholder('ffmpeg', voice, path.join(dir, 'narration.mp4'));
  const out = await renderMontage({ narration, ffmpegBin: 'ffmpeg', outDir: path.join(dir, 'out'),
    items: [{ id: 'P1', kind: 'video', file: clip, name: 'land', note: '', seconds: 3 }, { id: 'P2', kind: 'image', file: photo, name: 'photo', note: '' }],
    shots: [{ startWordId: 'a', itemId: 'P1', clipStart: 1, strength: 'match', shows: '', start: 0, end: 3, keptStart: 0, keptEnd: 3, endWordId: 'b' }, // runs past the clip: holds the last frame
      { startWordId: 'c', itemId: 'P2', clipStart: 0, strength: 'filler', shows: '', start: 3, end: 5, keptStart: 3, keptEnd: 5, endWordId: 'd' }] });
  const { stdout } = await exec('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height,sample_rate:format=duration', '-of', 'json', out]);
  const info = JSON.parse(stdout) as { streams: Array<{ codec_type: string; width?: number; height?: number; sample_rate?: string }>; format: { duration: string } };
  assert.deepEqual(info.streams.map((s) => s.codec_type === 'video' ? [s.width, s.height] : s.sample_rate), [[1080, 1920], '48000']);
  assert.ok(Math.abs(Number(info.format.duration) - 5) < 0.2, `duration ${info.format.duration}`);
  await fs.rm(dir, { recursive: true, force: true });
});
