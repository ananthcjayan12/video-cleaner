import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { groupHybridPictures, hybridJobPrompt, makeHybridPictures } from './hybrid-pictures.js';
import type { HybridSegment } from './hybrid-reel.js';

const seg = (n: number, mode: HybridSegment['mode'], kind: HybridSegment['kind'] = 'broll', look: 'photo' | 'screenshot' = 'photo'): HybridSegment =>
  ({ id: `seg-${String(n).padStart(2, '0')}`, kind, mode, prompt: `picture ${n}`, look, start: n, end: n + 1 });

test('hybrid pictures: full and split one by one, card/blur four to a sheet', () => {
  const segs = [seg(1, undefined, 'stick'), seg(2, 'full'), seg(3, 'card'), seg(4, 'blur'), seg(5, 'card'), seg(6, 'card', 'broll', 'screenshot'),
    seg(7, 'split', 'talking'), seg(8, 'blur'), seg(9, 'card')];
  const jobs = groupHybridPictures(segs);
  assert.deepEqual(jobs.map((j) => j.kind === 'single' ? j.id : `${j.id.replace(/-[0-9a-f]{6}$/, '')}:${j.segs.map((s) => s.id).join(',')}`),
    ['seg-02', 'seg-07', 'sheet-1:seg-03,seg-04,seg-05,seg-06', 'sheet-2:seg-08,seg-09']);
  const sheet = hybridJobPrompt(jobs[2]);
  assert.match(sheet, /2 columns × 2 rows/); assert.match(sheet, /\[SCREENSHOT\] picture 6/); assert.match(sheet, /latest app interface/);
  assert.match(hybridJobPrompt(jobs[3]), /Spare/);
  assert.match(hybridJobPrompt(jobs[0]), /hyper-realistic, original photograph/);
  // a lone last card picture is made on its own
  assert.deepEqual(groupHybridPictures([seg(1, 'card'), seg(2, 'card'), seg(3, 'card'), seg(4, 'card'), seg(5, 'blur')]).map((j) => j.id.replace(/-[0-9a-f]{6}$/, '')), ['sheet-1', 'seg-05']);
  // the sheet's id names its pictures: other pictures in a later sheet never reuse its file
  const other = groupHybridPictures([seg(1, 'card'), seg(2, 'card')])[0].id;
  assert.notEqual(other, groupHybridPictures([seg(1, 'card'), { ...seg(2, 'card'), prompt: 'another picture' }])[0].id);
});

test('hybrid pictures: Codex first, ChatGPT only for what Codex missed, sheets cut into 4', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'hybrid-pics-'));
  const sheetColors = ['red', 'green', 'blue', 'orange'];
  const makeImage = (out: string, sheet: boolean) => {
    // 1024x1536 white sheet with four coloured cells and noise (so files are > 10 KB), or one noisy picture.
    const cells = sheet ? sheetColors.map((c, i) => `drawbox=x=${50 + (i % 2) * 487}:y=${50 + Math.floor(i / 2) * 743}:w=437:h=693:color=${c}:t=fill`).join(',') + ',noise=alls=20:allf=t' : 'noise=alls=60:allf=t';
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `color=c=${sheet ? 'white' : 'gray'}:s=1024x1536`, '-vf', cells, '-frames:v', '1', out]);
  };
  const codexCalls: string[] = []; const chatCalls: string[] = [];
  const files = await makeHybridPictures({
    segments: [seg(2, 'full'), seg(3, 'card'), seg(4, 'blur'), seg(5, 'card'), seg(6, 'card')], dir, workDir: dir, config: {}, browser: { provider: 'claude' } as never,
    ffmpeg: 'ffmpeg', ffprobe: 'ffprobe', say: () => {}, note: () => {},
    makeCodex: async (prompt, out) => { codexCalls.push(path.basename(out)); if (/2 columns/.test(prompt)) makeImage(out, true); else throw new Error('codex down'); },
    makeChatGpt: async (requests) => { for (const r of requests) { chatCalls.push(r.id); makeImage(r.outputPath, false); } },
  });
  assert.deepEqual(chatCalls, ['seg-02']);
  assert.ok(codexCalls.some((name) => /^sheet-1-[0-9a-f]{6}\.png$/.test(name)));
  assert.equal(files.size, 5);
  assert.match(files.get('seg-03')!, /sheet-1-[0-9a-f]{6}-cut-1\.jpg$/); assert.match(files.get('seg-06')!, /sheet-1-[0-9a-f]{6}-cut-4\.jpg$/);
  const size = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width', '-of', 'csv=p=0', files.get('seg-03')!]).toString().trim();
  assert.ok(Number(size) >= 800, `cut is ${size} px wide`);
  await fs.rm(dir, { recursive: true, force: true });
});

test('hybrid pictures: a beat that already has its picture keeps it (Change pictures makes only the changed ones)', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'hybrid-keep-'));
  const kept = path.join(dir, 'kept.jpg');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=gray:s=600x900', '-vf', 'noise=alls=60:allf=t', '-frames:v', '1', kept]);
  const made: string[] = [];
  const files = await makeHybridPictures({
    segments: [{ ...seg(3, 'card'), file: kept }, seg(4, 'full')], dir, workDir: dir, config: {}, browser: { provider: 'claude' } as never,
    ffmpeg: 'ffmpeg', ffprobe: 'ffprobe', say: () => {}, note: () => {},
    makeCodex: async (_prompt, out) => { made.push(path.basename(out)); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=gray:s=600x900', '-vf', 'noise=alls=60:allf=t', '-frames:v', '1', out]); },
  });
  assert.deepEqual(made, ['seg-04.png']);
  assert.equal(files.get('seg-03'), kept);
  await fs.rm(dir, { recursive: true, force: true });
});

test('hybrid pictures: a beat that became her photo never gets its old picture back', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'hybrid-own-'));
  await fs.mkdir(path.join(dir, 'hybrid-broll'), { recursive: true });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=gray:s=600x900', '-vf', 'noise=alls=60:allf=t', '-frames:v', '1', path.join(dir, 'hybrid-broll', 'seg-02.png')]);
  const files = await makeHybridPictures({
    segments: [{ id: 'seg-02', kind: 'own', mode: 'full', ownId: 'M2', file: '/r/own/M2.png', start: 5, end: 8 }], dir, workDir: dir, config: {}, browser: { provider: 'claude' } as never,
    ffmpeg: 'ffmpeg', ffprobe: 'ffprobe', say: () => {}, note: () => {}, makeCodex: async () => { throw new Error('no pictures here'); },
  });
  assert.equal(files.has('seg-02'), false);
  await fs.rm(dir, { recursive: true, force: true });
});

test('hybrid pictures: a build-up run is made in order, each step from the picture before it, never in a sheet', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'hybrid-build-'));
  const calls: Array<{ out: string; refs: string[]; prompt: string }> = [];
  const steps: HybridSegment[] = [{ ...seg(2, 'full'), look: 'drawing' }, { ...seg(3, 'full'), look: 'drawing', buildsOn: 'seg-02' }, { ...seg(4, 'full'), look: 'drawing', buildsOn: 'seg-03' }];
  assert.deepEqual(groupHybridPictures([...steps, seg(5, 'card')]).map((job) => job.id), ['seg-02', 'seg-05']);
  const files = await makeHybridPictures({
    segments: steps, dir, workDir: dir, config: {}, browser: { provider: 'claude' } as never, ffmpeg: 'ffmpeg', ffprobe: 'ffprobe', say: () => {}, note: () => {},
    makeCodex: async (prompt, out, refs = []) => {
      calls.push({ out: path.basename(out), refs: refs.map((ref) => path.basename(ref)), prompt });
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=gray:s=600x900', '-vf', 'noise=alls=60:allf=t', '-frames:v', '1', out]);
    },
  });
  assert.deepEqual(calls.map((call) => [call.out, call.refs.join(',')]), [['seg-02.png', ''], ['seg-03.png', 'seg-02.png'], ['seg-04.png', 'seg-03.png']]);
  assert.match(calls[0].prompt, /architectural presentation drawing/);
  assert.match(calls[1].prompt, /EDIT the attached picture[\s\S]*Change ONLY this: picture 3/);
  assert.equal(files.size, 3);
  await fs.rm(dir, { recursive: true, force: true });
});
