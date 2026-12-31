import { hybridSwitchesFrom, timeHybridBeats } from './hybrid-reel.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { editedTime, keepIndexRanges, newAutoJob, placeBroll } from './auto-reel.js';

const words = Array.from({ length: 40 }, (_, i) => ({ id: `w${i}`, text: `t${i}`, start: i, end: i + 0.8 }));

test('keep ranges become sorted word-index pairs; unknown ids are dropped', () => {
  assert.deepEqual(keepIndexRanges(words, [{ startWordId: 'w10', endWordId: 'w12' }, { startWordId: 'w1', endWordId: 'w3' }, { startWordId: 'x', endWordId: 'w5' }]), [[1, 3], [10, 12]]);
});

test('edited time skips removed passages', () => {
  const ranges = [{ words: [0, 9] as [number, number], start: 0, end: 9.8 }, { words: [20, 39] as [number, number], start: 19.9, end: 39.8 }];
  assert.equal(editedTime(words, ranges, 5), 5);
  assert.equal(editedTime(words, ranges, 15), undefined, 'cut word');
  assert.ok(Math.abs(editedTime(words, ranges, 21)! - (9.8 + 1.1)) < 1e-9);
});

test('B-roll stays out of the hook and the ending, is short, and leaves the speaker on screen between cutaways', () => {
  const ranges = [{ words: [0, 39] as [number, number], start: 0, end: 39.8 }];
  const scenes = [
    { id: 'a', startWordId: 'w0', sourceStart: 0, sourceEnd: 5, image: 'a.jpg' },
    { id: 'b', startWordId: 'w3', sourceStart: 3, sourceEnd: 4, image: 'b.jpg' },
    { id: 'c', startWordId: 'w10', sourceStart: 10, sourceEnd: 20, image: 'c.jpg' },
    { id: 'd', startWordId: 'w20', sourceStart: 20, sourceEnd: 22 },
    { id: 'e', startWordId: 'w38', sourceStart: 38, sourceEnd: 39, image: 'e.jpg' },
  ];
  const placed = placeBroll(words, ranges, scenes, 39.8);
  assert.deepEqual(placed.map((p) => p.id), ['a', 'b', 'c']);
  assert.ok(placed[0].start >= 1.5, 'not in the hook');
  for (const p of placed) assert.ok(p.end - p.start >= 1.79 && p.end - p.start <= 2.61);
  for (let i = 1; i < placed.length; i += 1) assert.ok(placed[i].start - placed[i - 1].end >= 1.49);
});

test('her own video part plays on its words for as long as they last (up to the clip), and may open the reel', () => {
  const ranges = [{ words: [0, 39] as [number, number], start: 0, end: 39.8 }];
  const placed = placeBroll(words, ranges, [
    { id: 'own-p1-1', startWordId: 'w0', endWordId: 'w5', sourceStart: 0, sourceEnd: 5.8, image: 'p1.jpg', video: 'p1.mp4', seconds: 8 },
    { id: 'pic', startWordId: 'w7', sourceStart: 7, sourceEnd: 9, image: 'x.jpg' },
    { id: 'own-p2-1', startWordId: 'w12', endWordId: 'w30', sourceStart: 12, sourceEnd: 30.8, image: 'p2.jpg', video: 'p2.mp4', seconds: 4 },
  ], 39.8);
  assert.deepEqual(placed.map((p) => [p.id, p.start, p.end, p.video]), [['own-p1-1', 0, 5.8, 'p1.mp4'], ['pic', 7.3, 9.3, undefined], ['own-p2-1', 11.9, 15.9, 'p2.mp4']]);
});

test('a new job skips B-roll and caption stages when they are switched off', () => {
  const job = newAutoJob({ imageProvider: 'gemini', broll: false, captions: false, review: false });
  assert.deepEqual(job.stages.filter((s) => s.state === 'skipped').map((s) => s.id), ['review', 'montage', 'guide', 'hybrid-plan', 'hybrid-make', 'cutaway-plan', 'broll-plan', 'broll-images', 'cutaways', 'captions']);
});

test('a camera job with cartoon cut-aways runs their two steps; a hybrid job never does', () => {
  const cut = { pixar: { on: true, share: 0.4 }, stick: { on: true, maxScenes: 2 } };
  const job = newAutoJob({ imageProvider: 'chatgpt', broll: true, captions: true, review: true, cutaways: cut });
  const order = job.stages.map((s) => s.id);
  assert.ok(order.indexOf('review') < order.indexOf('cutaway-plan') && order.indexOf('cutaway-plan') < order.indexOf('broll-plan'));
  assert.ok(order.indexOf('edit') < order.indexOf('cutaways') && order.indexOf('cutaways') < order.indexOf('compose'));
  for (const id of ['cutaway-plan', 'cutaways']) assert.equal(job.stages.find((s) => s.id === id)?.state, 'pending');
  const hybrid = newAutoJob({ imageProvider: 'chatgpt', broll: false, captions: true, review: false, hybrid: hybridSwitchesFrom({}), cutaways: cut });
  for (const id of ['cutaway-plan', 'cutaways']) assert.equal(hybrid.stages.find((s) => s.id === id)?.state, 'skipped');
});

test('a hybrid job runs the director steps and skips cleaning, review and the camera B-roll steps', () => {
  const job = newAutoJob({ imageProvider: 'chatgpt', broll: false, captions: true, review: false, hybrid: hybridSwitchesFrom({}) });
  const state = (id: string) => job.stages.find((s) => s.id === id)?.state;
  assert.equal(state('hybrid-plan'), 'pending'); assert.equal(state('hybrid-make'), 'pending'); assert.equal(state('edit'), 'pending');
  for (const id of ['clean', 'review', 'broll-plan', 'broll-images']) assert.equal(state(id), 'skipped');
});

test('hybrid director rules: face count, length, not at the start, no two faces in a row', () => {
  const words = Array.from({ length: 40 }, (_, i) => ({ id: `w${i}`, text: `w${i}`, start: i, end: i + 0.8 }));
  const sw = hybridSwitchesFrom({ talking: { count: 2, minSec: 1.5, maxSec: 2.6, notBeforeSec: 3 }, stick: { on: true, maxScenes: 1 } });
  const good = timeHybridBeats([
    { startWordId: 'w0', kind: 'stick' }, { startWordId: 'w3', kind: 'broll', mode: 'blur', prompt: 'a phone' },
    { startWordId: 'w6', kind: 'talking', mode: 'split', prompt: 'a phone' }, { startWordId: 'w8', kind: 'stick' }, { startWordId: 'w13', kind: 'broll', mode: 'card', prompt: 'a desk' },
    { startWordId: 'w16', kind: 'broll', mode: 'full', prompt: 'a clinic' }, { startWordId: 'w19', kind: 'talking' }, { startWordId: 'w21', kind: 'broll', mode: 'full', prompt: 'calls' },
    { startWordId: 'w24', kind: 'broll', mode: 'blur', prompt: 'x' }, { startWordId: 'w28', kind: 'broll', mode: 'full', prompt: 'y' }, { startWordId: 'w32', kind: 'broll', mode: 'card', prompt: 'z' },
    { startWordId: 'w36', kind: 'broll', mode: 'full', prompt: 'end' },
  ], words, 40, sw);
  assert.deepEqual(good.errors, []);
  assert.equal(good.segments[0].start, 0); assert.equal(good.segments.at(-1)!.end, 40);
  const bad = timeHybridBeats([{ startWordId: 'w0', kind: 'talking' }, { startWordId: 'w5', kind: 'talking' }, { startWordId: 'w9', kind: 'broll', mode: 'full', prompt: 'p' }], words, 12, sw);
  assert.ok(bad.errors.some((e) => /no talking before/.test(e)));
  assert.ok(bad.errors.some((e) => /two talking beats in a row/.test(e)));
  assert.ok(bad.errors.some((e) => /talking must be/.test(e)));
  assert.ok(bad.errors.some((e) => /first beat must be a stick beat/.test(e)));
  // the opening stick hook comes on top of the stick limit; a second extra stick scene is too many
  const many = timeHybridBeats([{ startWordId: 'w0', kind: 'stick' }, { startWordId: 'w4', kind: 'stick' }, { startWordId: 'w8', kind: 'stick' }], words, 12, sw);
  assert.ok(many.errors.some((e) => /at most 1 stick beats after the opening hook \(now 2\)/.test(e)));
  const off = hybridSwitchesFrom({ stick: { on: false, maxScenes: 0 } });
  assert.ok(!timeHybridBeats([{ startWordId: 'w0', kind: 'broll', mode: 'full', prompt: 'p' }], words, 3, off).errors.some((e) => /first beat/.test(e)));
});

test('hybrid director: no AI face across a pause (it looks frozen there)', () => {
  const words = Array.from({ length: 20 }, (_, i) => ({ id: `w${i}`, text: `w${i}`, start: i + (i >= 7 ? 1 : 0), end: i + 0.8 + (i >= 7 ? 1 : 0) }));
  const sw = hybridSwitchesFrom({ talking: { count: 1, minSec: 1.5, maxSec: 3, notBeforeSec: 3 }, stick: { on: true, maxScenes: 0 } });
  const plan = (faceAt: string, next: string) => timeHybridBeats([{ startWordId: 'w0', kind: 'stick' }, { startWordId: 'w3', kind: 'broll', mode: 'full', prompt: 'p' },
    { startWordId: faceAt, kind: 'talking' }, { startWordId: next, kind: 'broll', mode: 'full', prompt: 'q' }, { startWordId: 'w14', kind: 'broll', mode: 'full', prompt: 'r' }, { startWordId: 'w17', kind: 'broll', mode: 'full', prompt: 's' }], words, 21, sw);
  // w6 ends at 6.8, w7 starts at 8.0: a 1.2 s pause
  assert.ok(plan('w6', 'w8').errors.some((e) => /pause inside this talking beat/.test(e)));
  assert.ok(!plan('w8', 'w10').errors.some((e) => /pause/.test(e)));
});

test('hybrid own clips/photos: every item used, notes followed by the director, clip length respected', () => {
  const words = Array.from({ length: 20 }, (_, i) => ({ id: `w${i}`, text: `w${i}`, start: i, end: i + 0.8 }));
  const sw = hybridSwitchesFrom({ talking: { on: false }, stick: { on: true, maxScenes: 0 } });
  sw.own = [
    { id: 'M1', kind: 'video', file: '/r/own/M1.mov', name: 'shop.mov', note: 'when I say reviews', seconds: 4, width: 1920, height: 1080 },
    { id: 'M2', kind: 'image', file: '/r/own/M2.jpg', name: 'board.jpg', note: '' },
  ];
  const good = timeHybridBeats([
    { startWordId: 'w0', kind: 'stick' }, { startWordId: 'w3', kind: 'own', ownId: 'M1', clipStart: 0.5 },
    { startWordId: 'w6', kind: 'broll', mode: 'full', prompt: 'p' }, { startWordId: 'w9', kind: 'own', ownId: 'M2', mode: 'card' },
    { startWordId: 'w12', kind: 'broll', mode: 'card', prompt: 'q' }, { startWordId: 'w15', kind: 'broll', mode: 'full', prompt: 'r' },
    { startWordId: 'w17', kind: 'broll', mode: 'blur', prompt: 's' },
  ], words, 20, sw);
  assert.deepEqual(good.errors, []);
  const clip = good.segments.find((seg) => seg.ownId === 'M1')!;
  assert.equal(clip.file, '/r/own/M1.mov'); assert.equal(clip.ownVideo, true); assert.equal(clip.clipStart, 0.5); assert.equal(clip.mode, 'full');
  assert.equal(good.segments.find((seg) => seg.ownId === 'M2')!.mode, 'card');
  // a 4 s clip cannot fill a 5 s beat from 0.5 s; an unused item and an unknown id are flagged
  const bad = timeHybridBeats([
    { startWordId: 'w0', kind: 'stick' }, { startWordId: 'w3', kind: 'own', ownId: 'M1', clipStart: 0.5 }, { startWordId: 'w8', kind: 'own', ownId: 'M9' },
    { startWordId: 'w10', kind: 'broll', mode: 'full', prompt: 'p' },
  ], words, 12, sw);
  assert.ok(bad.errors.some((e) => /M1 has only 3.5 s/.test(e)));
  assert.ok(bad.errors.some((e) => /M2 \(the creator's own image\) is not used/.test(e)));
  assert.ok(bad.errors.some((e) => /ownId "M9"/.test(e)));
});

test('hybrid stick: only the stick seconds are drawn, back to back, and each beat finds its offset', async () => {
  const { stickRenderRanges, stickOffset } = await import('./hybrid-reel.js');
  const seg = (id: string, kind: 'stick' | 'broll', start: number, end: number) => ({ id, kind, start, end });
  const segs = [seg('a', 'stick', 0, 3.4), seg('b', 'broll', 3.4, 9.3), seg('c', 'stick', 9.3, 13.9), seg('d', 'stick', 13.9, 15), seg('e', 'stick', 44.5, 47.7)];
  const ranges = stickRenderRanges(segs);
  assert.deepEqual(ranges.map((r) => [r.ids.join('+'), r.from, r.to]), [['a', 0, 101], ['c+d', 279, 449], ['e', 1335, 1430]]);
  assert.equal(ranges[1].offset, 102 / 30);
  assert.equal(stickOffset(ranges, segs[0]), 0);
  assert.equal(stickOffset(ranges, segs[3]), (102 + (417 - 279)) / 30);
  assert.equal(stickOffset(ranges, segs[4]), (102 + 171) / 30);
});

test('a voice-over + clips job runs "Editing your clips" after the review; other reels skip it', () => {
  const job = newAutoJob({ imageProvider: 'gemini', broll: true, captions: true, review: true, montage: true });
  const ids = job.stages.map((s) => s.id);
  assert.equal(job.stages.find((s) => s.id === 'montage')!.state, 'pending');
  assert.ok(ids.indexOf('montage') === ids.indexOf('review') + 1);
  assert.equal(newAutoJob({ imageProvider: 'gemini', broll: true, captions: true, review: true }).stages.find((s) => s.id === 'montage')!.state, 'skipped');
});

test('photo-first face + voice reels (Pooja): no stick hook, open on a photo, stick scenes rare', () => {
  const words = Array.from({ length: 40 }, (_, i) => ({ id: `w${i}`, text: `w${i}`, start: i, end: i + 0.8 }));
  const none = hybridSwitchesFrom({ talking: { count: 2, minSec: 2, maxSec: 3.2, notBeforeSec: 3 }, stick: { hook: false, maxScenes: 0 } });
  assert.equal(none.stick.on, false); assert.equal(none.stick.hook, false);
  const photoOpen = timeHybridBeats([
    { startWordId: 'w0', kind: 'broll', mode: 'full', prompt: 'a glass of well water' }, { startWordId: 'w3', kind: 'talking', mode: 'split', prompt: 'a glass' }, { startWordId: 'w6', kind: 'broll', mode: 'full', prompt: 'teeth' },
    { startWordId: 'w9', kind: 'talking' }, { startWordId: 'w12', kind: 'broll', mode: 'card', prompt: 'end' },
  ], words, 15, none);
  assert.deepEqual(photoOpen.errors, []);
  const one = hybridSwitchesFrom({ talking: { count: 1, minSec: 2, maxSec: 3.2 }, stick: { hook: false, maxScenes: 1 } });
  const stickFirst = timeHybridBeats([{ startWordId: 'w0', kind: 'stick' }, { startWordId: 'w4', kind: 'talking' }, { startWordId: 'w7', kind: 'stick' }], words, 10, one);
  assert.ok(stickFirst.errors.some((e) => /open on a photo, not a stick beat/.test(e)));
  assert.ok(stickFirst.errors.some((e) => /at most 1 stick beats \(now 2\)/.test(e)));
  assert.equal(hybridSwitchesFrom({}).stick.hook, true); // Jithu and Ananthu keep the stick hook
});

test('"face + pictures" camera reels: the talk is cleaned and checked, then the face + voice director runs (no Pixar, no B-roll plan)', async () => {
  const { newAutoJob } = await import('./auto-reel.js');
  const job = newAutoJob({ imageProvider: 'chatgpt', broll: false, captions: true, review: true, hybrid: hybridSwitchesFrom({ talking: { on: false } }), cameraFace: true, cutaways: { pixar: { on: true, share: 0.4 }, stick: { on: false, maxScenes: 0 } } });
  const state = Object.fromEntries(job.stages.map((s) => [s.id, s.state]));
  for (const id of ['clean', 'review', 'hybrid-plan', 'hybrid-make', 'edit', 'motion', 'captions', 'compose', 'package']) assert.equal(state[id], 'pending', id);
  for (const id of ['broll-plan', 'broll-images', 'cutaway-plan', 'cutaways']) assert.equal(state[id], 'skipped', id);
  const voice = Object.fromEntries(newAutoJob({ imageProvider: 'chatgpt', broll: false, captions: true, review: false, hybrid: hybridSwitchesFrom({}) }).stages.map((s) => [s.id, s.state]));
  assert.equal(voice.clean, 'skipped'); assert.equal(voice.review, 'skipped');
});
