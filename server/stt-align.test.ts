import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeAlignedTimes } from './stt.js';

const w = (text: string, start: number, end: number, i: number) => ({ id: `w${i}`, text, start, end });

test('alignment: same word count -> every time replaced, text kept', () => {
  const words = [w('ഒരു', 18.0, 18.1, 1), w('Brush', 18.2, 18.5, 2)];
  const { words: out, matched } = mergeAlignedTimes(words, [{ text: 'ഒരു', start: 18.28, end: 18.4 }, { text: 'brush', start: 18.44, end: 18.9 }]);
  assert.equal(matched, 2); assert.equal(out[0].text, 'ഒരു'); assert.equal(out[1].text, 'Brush'); assert.equal(out[1].end, 18.9);
});

test('alignment: a split word keeps its Gemini times, the rest line up in order', () => {
  const words = [w('കുട്ടികൾക്കാണെങ്കിൽ,', 17.0, 17.6, 1), w('ഒരു', 18.0, 18.1, 2), w('size-ലാണ്.', 30.5, 30.8, 3)];
  const aligned = [{ text: 'കുട്ടികൾക്ക്', start: 17.26, end: 17.7 }, { text: 'ആണെങ്കിൽ', start: 17.78, end: 18.16 }, { text: 'ഒരു', start: 18.28, end: 18.4 }, { text: 'size-ലാണ്', start: 30.6, end: 31.1 }];
  const { words: out, matched } = mergeAlignedTimes(words, aligned);
  assert.equal(matched, 2);
  assert.equal(out[0].start, 17.0, 'unmatched word keeps Gemini time');
  assert.equal(out[1].start, 18.28); assert.equal(out[2].end, 31.1, 'punctuation is ignored when matching');
});

test('alignment: times always run forward with some length', () => {
  const { words: out } = mergeAlignedTimes([w('a', 1, 2, 1), w('b', 2, 3, 2)], [{ text: 'a', start: 1.5, end: 1.5 }, { text: 'b', start: 1.2, end: 1.2 }]);
  assert.ok(out[0].end > out[0].start); assert.ok(out[1].start >= out[0].start); assert.ok(out[1].end > out[1].start);
});
