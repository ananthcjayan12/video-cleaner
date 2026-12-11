import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keptParts, flagsToRanges, keepFlags, keptSeconds, sentences } from './review.js';

const words = ['ഹലോ.', 'ഈ', 'video', 'doctors-നും.', 'okay', 'അല്ല'].map((text, i) => ({ id: `w${i}`, text, start: i, end: i + 0.5 }));

test('keep ranges and per-word flags convert both ways', () => {
  const flags = keepFlags(words, [{ startWordId: 'w1', endWordId: 'w3' }, { startWordId: 'w5', endWordId: 'w5' }]);
  assert.deepEqual(flags, [false, true, true, true, false, true]);
  assert.deepEqual(flagsToRanges(words, flags).map((r) => [r.startWordId, r.endWordId]), [['w1', 'w3'], ['w5', 'w5']]);
  assert.deepEqual(flagsToRanges(words, words.map(() => true)).map((r) => [r.startWordId, r.endWordId]), [['w0', 'w5']]);
  assert.deepEqual(flagsToRanges(words, words.map(() => false)), []);
});

test('sentences break at full stops and pauses', () => {
  assert.deepEqual(sentences(words), [{ from: 0, to: 0 }, { from: 1, to: 3 }, { from: 4, to: 5 }]);
  const paused = words.map((w, i) => (i >= 2 ? { ...w, start: w.start + 2, end: w.end + 2 } : w));
  assert.deepEqual(sentences(paused), [{ from: 0, to: 0 }, { from: 1, to: 1 }, { from: 2, to: 3 }, { from: 4, to: 5 }]);
});

test('kept seconds add up each kept run', () => {
  assert.equal(keptSeconds(words, [false, true, true, true, false, true]), (3.5 - 1) + 0.5);
});

test('Hear the cut plays only kept words: a run is one stretch, split at a long pause, cut words skipped', () => {
  const words = [{ start: 0, end: 0.4 }, { start: 0.5, end: 0.9 }, { start: 1, end: 1.3 }, { start: 1.4, end: 1.8 }, { start: 3, end: 3.4 }];
  const parts = keptParts(words, [true, true, false, true, true]);
  assert.deepEqual(parts.map((p) => [Number(p.start.toFixed(2)), Number(p.end.toFixed(2))]), [[0, 0.95], [1.35, 1.85], [2.95, 3.45]]);
  assert.deepEqual(keptParts(words, [false, false, false, false, false]), []);
});
