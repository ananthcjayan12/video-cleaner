import assert from 'node:assert/strict';
import test from 'node:test';
import { checkKeep, checkPictures, flagsToIndexRanges, keptFlags, keptSeconds, reelTime, splitLines, type EditWord } from './reel-edit.js';

// Three sentences, one second a word, with a long pause before the third.
const words: EditWord[] = ['Brushing', 'harder', 'hurts.', 'um', 'so', 'basically,', 'use', 'a', 'soft', 'brush.']
  .map((text, i) => ({ id: `w${i}`, text, start: i + (i >= 6 ? 2 : 0), end: i + 0.8 + (i >= 6 ? 2 : 0) }));

test('lines: split at a sentence end and at a long pause', () => {
  assert.deepEqual(splitLines(words), [{ first: 0, last: 2 }, { first: 3, last: 5 }, { first: 6, last: 9 }]);
});

test('lines: a long run without punctuation is cut every 18 words', () => {
  const long = Array.from({ length: 40 }, (_, i) => ({ id: `x${i}`, text: 'word', start: i * 0.3, end: i * 0.3 + 0.25 }));
  const lines = splitLines(long);
  assert.equal(lines.length, 3); assert.deepEqual(lines[0], { first: 0, last: 17 }); assert.equal(lines[2].last, 39);
});

test('flags and index ranges go both ways', () => {
  const flags = keptFlags(words, [{ startWordId: 'w0', endWordId: 'w2' }, { startWordId: 'w6', endWordId: 'w9' }]);
  assert.deepEqual(flags, [true, true, true, false, false, false, true, true, true, true]);
  assert.deepEqual(flagsToIndexRanges(flags), [[0, 2], [6, 9]]);
  assert.ok(Math.abs(keptSeconds(words, flags) - (2.8 + 0.2 + 3.8 + 0.2)) < 1e-9);
});

test('check: removing a filler and putting back a line', () => {
  const before = [{ startWordId: 'w0', endWordId: 'w2', reason: 'hook' }, { startWordId: 'w3', endWordId: 'w5' }];
  const result = checkKeep(words, before, [[0, 2], [6, 9]]);
  assert.ok(result.ok);
  assert.deepEqual(result.keepRanges, [{ startWordId: 'w0', endWordId: 'w2', reason: 'hook' }, { startWordId: 'w6', endWordId: 'w9', reason: 'Kept in the phone editor' }]);
  assert.equal(result.removed, 3); assert.equal(result.added, 4); assert.equal(result.changed, true);
});

test('check: the same keep is not a change', () => {
  const before = [{ startWordId: 'w0', endWordId: 'w9' }];
  const result = checkKeep(words, before, [[0, 9]]);
  assert.ok(result.ok); assert.equal(result.changed, false);
});

test('check: refuses broken, overlapping, out-of-range and too-short edits', () => {
  for (const keep of [undefined, [], [[0]], [[3, 2]], [[0, 4], [4, 9]], [[6, 9], [0, 2]], [[0, 10]], [[-1, 3]], [['a', 'b']]]) {
    assert.equal(checkKeep(words, [], keep).ok, false, JSON.stringify(keep));
  }
  const short = checkKeep(words, [], [[0, 1]]);
  assert.ok(!short.ok); assert.match(short.error, /at least 5 seconds/);
});

test('reel time: words map through the play order and the reel speed; cut words have none', () => {
  const ranges = [{ words: [6, 9] as [number, number], start: 7.9, end: 11.9 }, { words: [0, 2] as [number, number], start: 0, end: 2.9 }];
  assert.ok(Math.abs(reelTime(words, ranges, 6)! - 0.1) < 1e-9); // plays first
  assert.ok(Math.abs(reelTime(words, ranges, 1)! - 5) < 1e-9); // after the 4 s of the first part
  assert.ok(Math.abs(reelTime(words, ranges, 1, 2)! - 2.5) < 1e-9);
  assert.equal(reelTime(words, ranges, 4), undefined);
});

test('pictures: only this reel\'s scenes and only on/off', () => {
  assert.deepEqual(checkPictures(['a', 'b'], { a: false, b: true, c: false, d: 'no' }), { a: false, b: true });
  assert.deepEqual(checkPictures(['a'], null), {});
});
