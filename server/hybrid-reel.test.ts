import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hybridSwitchesFrom, timeHybridBeats, type HybridBeat } from './hybrid-reel.js';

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
