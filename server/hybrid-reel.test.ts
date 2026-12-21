import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hybridSwitchesFrom, missingPictures, reelNeedsLook, spreadBrollModes, timeHybridBeats, type HybridBeat, type HybridSegment } from './hybrid-reel.js';

// 20 words, one every 0.5 s (no pauses), 10 s of narration.
const words = Array.from({ length: 20 }, (_, i) => ({ id: `w${i}`, text: `word${i}`, start: i * 0.5, end: i * 0.5 + 0.45 }));
const sw = hybridSwitchesFrom({ talking: { count: 2, minSec: 1.2, maxSec: 2 }, stick: { on: false, maxScenes: 0, hook: false } });
const broll = (id: string): HybridBeat => ({ startWordId: id, kind: 'broll', mode: 'full', prompt: 'a picture', look: 'photo' });

test('split face beats: every face but the last is split, and the split label is kept short and upper case', () => {
  const beats: HybridBeat[] = [broll('w0'), { startWordId: 'w8', kind: 'talking', mode: 'split', prompt: 'a crown on a model', look: 'photo', label: 'zirconia crown' },
    broll('w11'), { startWordId: 'w15', kind: 'talking', label: 'ignored' }, broll('w18')];
  const { segments, errors } = timeHybridBeats(beats, words, 10, sw);
  assert.deepEqual(errors.filter((e) => /split/.test(e)), []);
  const faces = segments.filter((seg) => seg.kind === 'talking');
  assert.equal(faces[0].mode, 'split'); assert.equal(faces[0].label, 'ZIRCONIA CROWN');
  assert.equal(faces[1].mode, undefined); assert.equal(faces[1].label, undefined); // the last face: full screen, no label
});

test('split face beats: a full-screen face before the last one is a rule break', () => {
  const beats: HybridBeat[] = [broll('w0'), { startWordId: 'w8', kind: 'talking' }, broll('w11'), { startWordId: 'w15', kind: 'talking' }, broll('w18')];
  const { errors } = timeHybridBeats(beats, words, 10, sw);
  assert.ok(errors.some((e) => /must be mode "split"/.test(e)), errors.join('\n'));
});

test('Jithu/Ananthu options (owner, 2026-12-10): no face, no stick scenes, blurred face behind cards on/off', () => {
  const none = hybridSwitchesFrom({ talking: { on: false, count: 1 }, broll: { on: true, faceBg: false }, stick: { on: false, hook: false, maxScenes: 0 } });
  assert.equal(none.talking.on, false); assert.equal(none.stick.on, false); assert.equal(none.broll.faceBg, false); assert.equal(none.broll.on, true);
  assert.equal(hybridSwitchesFrom({}).broll.faceBg, true);
  assert.equal(hybridSwitchesFrom({ broll: { on: true } }).broll.faceBg, true);
});

test('B-roll like a pro editor (owner, 2026-12-10): the card share is a setting, cards spread through the reel', () => {
  const make = (mode: (i: number) => 'full' | 'card' | 'blur') => Array.from({ length: 8 }, (_, i): HybridSegment => ({ id: `s${i}`, kind: 'broll', mode: mode(i), start: i, end: i + 1, prompt: 'p' }));
  const cards = (segs: HybridSegment[]) => segs.filter((seg) => seg.mode !== 'full').length;
  const noTwoInARow = (segs: HybridSegment[]) => segs.forEach((seg, i) => { if (i && seg.mode !== 'full') assert.equal(segs[i - 1].mode, 'full'); });
  // too many cards: a quarter is kept, never back to back
  const many = spreadBrollModes(make((i) => (i % 2 ? 'card' : 'blur')), ['full', 'blur', 'card'], 0.25);
  assert.equal(cards(many), 2); noTwoInARow(many);
  // all full screen, half and half asked: cards are added, not on the opening beat, never back to back
  const half = spreadBrollModes(make(() => 'full'), ['full', 'blur', 'card'], 0.5);
  assert.equal(cards(half), 4); assert.equal(half[0].mode, 'full'); noTwoInARow(half);
  // mostly cards: up to two in a row
  const most = spreadBrollModes(make(() => 'card'), ['full', 'blur', 'card'], 0.75);
  assert.equal(cards(most), 6);
  // when the owner allows only cards, nothing is changed
  const only = spreadBrollModes(make(() => 'card'), ['card'], 0.25);
  assert.equal(cards(only), 8);
  assert.equal(hybridSwitchesFrom({}).broll.cardShare, 0.25);
  assert.equal(hybridSwitchesFrom({ broll: { cardShare: 0.5 } }).broll.cardShare, 0.5);
});

test('real camera face (owner, 2026-12-10): full screen, about the asked share, last beat is her face', () => {
  const real = hybridSwitchesFrom({ talking: { on: true, real: true, share: 0.5, count: 1, minSec: 1, maxSec: 3, notBeforeSec: 0 }, stick: { on: false, hook: false, maxScenes: 0 } });
  assert.equal(real.talking.real, true); assert.equal(real.talking.share, 0.5);
  const face = (id: string): HybridBeat => ({ startWordId: id, kind: 'talking' });
  const good = timeHybridBeats([broll('w0'), face('w4'), broll('w8'), face('w10'), broll('w14'), face('w16')], words, 10, real);
  assert.deepEqual(good.errors, []);
  const bad = timeHybridBeats([broll('w0'), broll('w4'), broll('w8'), broll('w10'), broll('w14'), { startWordId: 'w16', kind: 'talking', mode: 'split', prompt: 'x', look: 'photo' }], words, 10, real);
  assert.ok(bad.errors.some((e) => /no split/.test(e)), bad.errors.join('\n'));
  assert.ok(bad.errors.some((e) => /% of the reel/.test(e)), bad.errors.join('\n'));
  assert.ok(bad.errors.some((e) => /picture beats in a row/.test(e)), bad.errors.join('\n'));
});

test('build-ups (owner, 2026-12-18, Roniya): a step continues the picture before it, the run stays full screen in one look', () => {
  const on = hybridSwitchesFrom({ talking: { on: false }, stick: { on: false, maxScenes: 0, hook: false }, broll: { buildUps: true, cardShare: 0.5 } });
  assert.equal(on.broll.buildUps, true);
  assert.equal(hybridSwitchesFrom({}).broll.buildUps, undefined);
  const beats: HybridBeat[] = [
    { ...broll('w0'), look: 'drawing', mode: 'card' }, { ...broll('w4'), builds: true, look: 'photo', mode: 'card' }, { ...broll('w8'), builds: true },
    broll('w12'), broll('w16'),
  ];
  const { segments } = timeHybridBeats(beats, words, 10, on);
  assert.deepEqual(segments.map((seg) => seg.buildsOn ?? ''), ['', 'seg-01', 'seg-02', '', '']);
  assert.deepEqual(segments.slice(0, 3).map((seg) => [seg.mode, seg.look]), [['full', 'drawing'], ['full', 'drawing'], ['full', 'drawing']]);
  // the cards asked for go to the pictures outside the run
  assert.ok(segments.slice(3).some((seg) => seg.mode !== 'full'));
  // switched off: "builds" is ignored
  assert.ok(timeHybridBeats(beats, words, 10, hybridSwitchesFrom({ talking: { on: false }, stick: { on: false, maxScenes: 0, hook: false } })).segments.every((seg) => !seg.buildsOn));
});

test('a reel with picture beats left on the plain background needs a look before it goes out', () => {
  const segs = [{ id: 'a', kind: 'broll', prompt: 'eye drops' }, { id: 'b', kind: 'broll', prompt: 'screen', file: 'b.png' }, { id: 'c', kind: 'talking' }] as unknown as HybridSegment[];
  assert.deepEqual(missingPictures(segs).map((seg) => seg.id), ['a']);
  assert.equal(reelNeedsLook({}), null);
  assert.match(reelNeedsLook({ picturesMissing: ['a', 'd'] })!.error, /2 pictures could not be made/);
  assert.match(reelNeedsLook({ faceFailed: ['c'], picturesMissing: ['a'] })!.short, /AI face/);
});
