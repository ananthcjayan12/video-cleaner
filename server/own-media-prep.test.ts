import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanPieces, clipPrompt, voiceOverText } from './own-media-prep.js';

test('cleanPieces: inside the clip, 1.5-6 s, in order, no overlaps, at most 8', () => {
  const pieces = cleanPieces({ pieces: [
    { start: 10, end: 13, shows: 'the reception' }, { start: 0, end: 9, shows: 'too long, cut to 6 s' }, { start: 12, end: 14, shows: 'overlaps' },
    { start: 20, end: 20.5, shows: 'too short' }, { start: 28, end: 40, shows: 'runs past the end' }, { start: 'x', end: 2 },
  ] }, 30);
  assert.deepEqual(pieces, [{ start: 0, end: 6, shows: 'too long, cut to 6 s' }, { start: 10, end: 13, shows: 'the reception' }, { start: 28, end: 30, shows: 'runs past the end' }]);
  assert.deepEqual(cleanPieces(null, 30), []);
  assert.equal(cleanPieces({ pieces: Array.from({ length: 12 }, (_, i) => ({ start: i * 3, end: i * 3 + 2, shows: '' })) }, 60).length, 8);
});

test('the clip prompt carries the voice-over with its seconds and the creator\'s note', () => {
  const words = Array.from({ length: 10 }, (_, i) => ({ start: i, end: i + 0.5, text: `w${i}` }));
  assert.equal(voiceOverText(words), '[0.0 s] w0 w1 w2 w3 w4 w5 w6 w7\n[8.0 s] w8 w9');
  const prompt = clipPrompt({ id: 'M2', kind: 'video', file: '', name: 'a.mov', note: 'the doctor at work', seconds: 40 }, voiceOverText(words));
  assert.match(prompt, /40\.0 s long/); assert.match(prompt, /the doctor at work/); assert.match(prompt, /\[8\.0 s\] w8 w9/);
});
