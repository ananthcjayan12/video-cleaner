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

test('alignment: Gemini joined two words, the aligner split them: every word still lines up by its letters (IMG_1598)', () => {
  const words = [w('ഇനി', 1.0, 1.2, 1), w('അവസ്ഥ എന്ന്', 1.3, 1.9, 2), w('പറഞ്ഞു കഴിഞ്ഞാൽ', 2.0, 2.6, 3), w('നമ്മുടെ', 2.7, 3.0, 4), w('കണ്ണിൽ', 3.0, 3.3, 5), w('sugar', 3.3, 3.6, 6), w('കാരണം.', 3.6, 4.0, 7)];
  const aligned = [['ഇനി', 1.1, 1.25], ['അവസ്ഥ', 1.76, 2.0], ['എന്ന്', 2.02, 2.14], ['പറഞ്ഞു', 2.16, 2.36], ['കഴിഞ്ഞാൽ', 2.38, 2.7], ['നമ്മുടെ', 2.76, 3.0], ['കണ്ണിൽ', 3.02, 3.3], ['sugar', 3.36, 3.7], ['കാരണം', 3.78, 4.1]].map(([text, start, end]) => ({ text: text as string, start: start as number, end: end as number }));
  const { words: out, matched } = mergeAlignedTimes(words, aligned);
  assert.equal(matched, 7);
  assert.deepEqual([out[1].start, out[1].end], [1.76, 2.14], 'a joined word spans both aligner words');
  assert.deepEqual([out[2].start, out[2].end], [2.16, 2.7]);
  assert.deepEqual([out[6].start, out[6].end], [3.78, 4.1], 'still in step at the end');
});

test('alignment: the aligner joined two words: their time is shared by letters', () => {
  const words = [w('ab', 0, 1, 1), w('cd', 1, 2, 2), w('e', 2, 3, 3)];
  const { words: out, matched } = mergeAlignedTimes(words, [{ text: 'abcd', start: 10, end: 14 }, { text: 'e', start: 14, end: 15 }]);
  assert.equal(matched, 3);
  assert.deepEqual([out[0].start, out[0].end, out[1].start, out[1].end], [10, 12, 12, 14]);
});

test('alignment: when the letters differ, in-order pairing matches a joined word to the aligner words that spell it and keeps its place', () => {
  const words = [w('കുട്ടികൾക്കാണെങ്കിൽ', 0, 1, 1), w('അവസ്ഥ എന്ന്', 1, 2, 2), w('a', 2, 3, 3), w('b', 3, 4, 4), w('c', 4, 5, 5), w('d', 5, 6, 6), w('e', 6, 7, 7)];
  const aligned = [['കുട്ടികൾക്ക്', 0.1, 0.5], ['ആണെങ്കിൽ', 0.5, 0.9], ['അവസ്ഥ', 1.1, 1.5], ['എന്ന്', 1.5, 1.9], ['a', 2.1, 2.9], ['b', 3.1, 3.9], ['c', 4.1, 4.9], ['d', 5.1, 5.9], ['e', 6.1, 6.9]].map(([text, start, end]) => ({ text: text as string, start: start as number, end: end as number }));
  const { words: out, matched } = mergeAlignedTimes(words, aligned);
  assert.equal(matched, 6); assert.equal(out[0].start, 0, 'unmatched word keeps its Gemini time');
  assert.deepEqual([out[1].start, out[1].end], [1.1, 1.9]); assert.equal(out[6].start, 6.1);
});
