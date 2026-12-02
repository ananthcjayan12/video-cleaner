import assert from 'node:assert/strict';
import test from 'node:test';
import { voiceEndIndex } from './reel-ending.js';

test('a short dip inside the last syllable is not the end of her voice', () => {
  // 10 ms frames: talking (-28 dB) with a 60 ms dip at frames 30-35, talking to 50, then quiet (-48 dB).
  const db = Array.from({ length: 120 }, (_, f) => (f >= 30 && f < 36 ? -45 : f < 50 ? -28 : -48));
  assert.equal(voiceEndIndex(db, -36, 20, 119), 60); // quiet from 50, + 100 ms of decay
});

test('the end of the search counts as the end when it is quiet to there', () => {
  const db = Array.from({ length: 40 }, (_, f) => (f < 30 ? -28 : -48));
  assert.equal(voiceEndIndex(db, -36, 0, 39), 39);
});
