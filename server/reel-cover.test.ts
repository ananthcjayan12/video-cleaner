import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chatGptImagePrompt } from './chatgpt-images.js';
import { allowedCoverStyle, cleanCoverText, coverImagePrompt, coverRequest } from './reel-cover.js';

test('the AI cover headline is cleaned and needs at least two lines', () => {
  assert.deepEqual(cleanCoverText({ lines: ['  പല്ല്  Clean ചെയ്താൽ ', 'Enamel', 'പോകുമോ?', 'extra'], picture: ' a scaler. ' }), { lines: ['പല്ല് Clean ചെയ്താൽ', 'Enamel', 'പോകുമോ?'], picture: 'a scaler.' });
  assert.throws(() => cleanCoverText({ lines: ['one'] }), /empty/);
});

test('the cover prompt carries the exact headline lines, the logo rule and the 3:4 safe area', () => {
  const prompt = coverImagePrompt({ lines: ['ചെറിയ ശീലങ്ങൾ', 'ബാധിക്കുമോ?'], picture: 'a dental model.' }, { clinic: 'Smile Craft', hasStyle: true, hasLogo: true });
  assert.match(prompt, /Line 1 \(white box\): ചെറിയ ശീലങ്ങൾ/);
  assert.match(prompt, /Line 2 \(teal ribbon\): ബാധിക്കുമോ\?/);
  assert.match(prompt, /attached logo/);
  assert.match(prompt, /3:4/);
  assert.match(prompt, /a dental model\.\n/);
});

test('a clinic with references gets a designed ChatGPT request with them attached; one without gets none', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'brands-'));
  process.env.VIDEO_CLEANER_BRANDS_DIR = dir;
  try {
    const work = path.join(dir, 'reel');
    assert.equal(await coverRequest({ workDir: work, workspaceId: 'clinic', text: { lines: ['a', 'b'], picture: 'p' } }), null);
    await fs.mkdir(path.join(dir, 'clinic', 'cover-refs'), { recursive: true });
    for (const name of ['logo.jpg', 'style.jpg', 'posts.jpg', 'notes.txt']) await fs.writeFile(path.join(dir, 'clinic', 'cover-refs', name), 'x');
    const request = (await coverRequest({ workDir: work, workspaceId: 'clinic', text: { lines: ['a', 'b'], picture: 'p' } }))!;
    assert.deepEqual(request.references!.map((file) => path.basename(file)), ['style.jpg', 'posts.jpg', 'logo.jpg']);
    assert.equal(request.outputPath, path.join(work, 'auto', 'cover.raw.png'));
    assert.ok(request.references!.every((file) => file.startsWith(path.join(work, 'auto', 'cover-refs')))); // copied into the reel folder
    const prompt = chatGptImagePrompt([request]);
    assert.match(prompt, /Attach these reference images to the same message: .*style\.jpg/);
    assert.match(prompt, /DESIGNED picture/);
    assert.match(prompt, /file-upload tool/);
  } finally { delete process.env.VIDEO_CLEANER_BRANDS_DIR; await fs.rm(dir, { recursive: true, force: true }); }
});

test('face moments come from the pauses, spread out, inside the video', async () => {
  const { faceMoments } = await import('./reel-cover.js');
  const words = Array.from({ length: 60 }, (_, i) => ({ start: i, end: i + (i % 7 === 0 ? 0.3 : 0.95) }));
  const moments = faceMoments(words, 60, 8);
  assert.equal(moments.length, 8);
  assert.ok(moments.every((t) => t >= 1 && t <= 59));
  assert.ok(moments.slice(0, 4).some((t) => Math.abs(t - Math.round(t - 0.5) - 0.65) < 0.01)); // a long pause midpoint (x.65)
  for (let i = 1; i < moments.length; i++) assert.ok(moments[i] > moments[i - 1]);
});

test('a face style attaches the doctor photo first and asks for a closed-mouth smile; no face falls back to the post look', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'brands-'));
  process.env.VIDEO_CLEANER_BRANDS_DIR = dir;
  try {
    const work = path.join(dir, 'reel'); await fs.mkdir(path.join(dir, 'clinic', 'cover-refs'), { recursive: true });
    for (const name of ['logo.jpg', 'style.jpg']) await fs.writeFile(path.join(dir, 'clinic', 'cover-refs', name), 'x');
    const face = path.join(dir, 'face.jpg'); await fs.writeFile(face, 'x');
    const text = { lines: ['പല്ല് Clean ചെയ്താൽ', 'Enamel', 'പോകുമോ?'], picture: 'a scaler on teeth.' };
    const side = (await coverRequest({ workDir: work, workspaceId: 'clinic', text, style: 'side', face }))!;
    assert.deepEqual(side.references!.map((file) => path.basename(file)), ['face.jpg', 'logo.jpg', 'style.jpg']);
    assert.match(side.prompt, /MOUTH CLOSED/); assert.match(side.prompt, /RIGHT side/); assert.match(side.prompt, /Line 2: Enamel .*mint/);
    const split = (await coverRequest({ workDir: work, workspaceId: 'clinic', text, style: 'split', face }))!;
    assert.deepEqual(split.references!.map((file) => path.basename(file)), ['face.jpg', 'logo.jpg']);
    assert.match(split.prompt, /a scaler on teeth/); assert.match(split.prompt, /no white circle/);
    const none = (await coverRequest({ workDir: work, workspaceId: 'clinic', text, style: 'side' }))!;
    assert.doesNotMatch(none.prompt, /MOUTH CLOSED/);
  } finally { delete process.env.VIDEO_CLEANER_BRANDS_DIR; await fs.rm(dir, { recursive: true, force: true }); }
});

test('a clinic portrait is picked at random, not the same one twice in a row', async () => {
  const { randomPortrait } = await import('./reel-cover.js');
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'brands-'));
  process.env.VIDEO_CLEANER_BRANDS_DIR = dir;
  try {
    assert.equal(await randomPortrait('clinic'), undefined);
    await fs.mkdir(path.join(dir, 'clinic', 'portraits', 'refs'), { recursive: true });
    for (const name of ['portrait-1.png', 'portrait-2.png', 'portrait-3.png', 'notes.txt']) await fs.writeFile(path.join(dir, 'clinic', 'portraits', name), 'x');
    let prev = '';
    for (let i = 0; i < 12; i++) {
      const pick = path.basename((await randomPortrait('clinic'))!);
      assert.match(pick, /^portrait-[123]\.png$/); assert.notEqual(pick, prev); prev = pick;
    }
  } finally { delete process.env.VIDEO_CLEANER_BRANDS_DIR; await fs.rm(dir, { recursive: true, force: true }); }
});

test('a clinic can turn a cover style off; the reel then gets its default style', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cover-styles-'));
  const before = process.env.VIDEO_CLEANER_BRANDS_DIR; process.env.VIDEO_CLEANER_BRANDS_DIR = dir;
  try {
    await fs.mkdir(path.join(dir, 'rebirth'), { recursive: true });
    await fs.writeFile(path.join(dir, 'rebirth', 'theme.json'), JSON.stringify({ coverStyle: 'side', coverStyles: ['side', 'post'] }));
    assert.equal(await allowedCoverStyle('rebirth', 'split'), 'side');
    assert.equal(await allowedCoverStyle('rebirth', 'post'), 'post');
    assert.equal(await allowedCoverStyle('rebirth'), 'side');
    await fs.mkdir(path.join(dir, 'open'), { recursive: true });
    await fs.writeFile(path.join(dir, 'open', 'theme.json'), JSON.stringify({ coverStyle: 'side' }));
    assert.equal(await allowedCoverStyle('open', 'split'), 'split'); // no list: every style is allowed
  } finally { if (before === undefined) delete process.env.VIDEO_CLEANER_BRANDS_DIR; else process.env.VIDEO_CLEANER_BRANDS_DIR = before; await fs.rm(dir, { recursive: true, force: true }); }
});
