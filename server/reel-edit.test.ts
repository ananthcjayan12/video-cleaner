import assert from 'node:assert/strict';
import test from 'node:test';
import { checkKeep, checkPictures, cutPlayRanges, cutWords, flagsToIndexRanges, keepSpans, keptFlags, keptSeconds, reelTime, remapSpan, remapTime, cutPieces, remapMoment, checkTexts, checkAdds, splitMoment, spansSeconds, splitLines, type EditWord } from './reel-edit.js';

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

test('AI reels: kept spans pad the words, keep the whole start and end, and sit on whole frames', () => {
  const flags = words.map((_, i) => !(i >= 3 && i <= 5)); // cut "um so basically," (words 3-5, 3.0-5.8 s)
  const spans = keepSpans(words, flags, 12);
  assert.equal(spans.length, 2);
  assert.equal(spans[0][0], 0, 'the start of the narration stays');
  assert.ok(spans[0][1] > 2.8 && spans[0][1] <= 3 - 0.01 + 1e-9, `first span ends in the gap before the cut: ${spans[0][1]}`);
  assert.ok(spans[1][0] >= 5.8 && spans[1][0] <= 8, 'second span starts after the cut words');
  assert.equal(spans[1][1], 12, 'the end of the narration stays');
  for (const [a, b] of spans) for (const t of [a, b]) assert.ok(Math.abs(t * 30 - Math.round(t * 30)) < 1e-6, `${t} is on a frame`);
  assert.deepEqual(keepSpans(words, words.map(() => true), 12), [[0, 12]]);
});

test('AI reels: moments, play ranges and caption words follow the cut', () => {
  const flags = words.map((_, i) => !(i >= 3 && i <= 5));
  const spans: Array<[number, number]> = [[0, 2.9], [7.9, 12]];
  assert.ok(Math.abs(spansSeconds(spans) - 7) < 1e-9);
  assert.deepEqual(remapSpan(1, 2, spans), [[1, 2]]);
  assert.deepEqual(remapSpan(2, 9, spans).map(([a, b]) => [a, Math.round(b * 10) / 10]), [[2, 4]], 'a moment across the cut joins up');
  assert.deepEqual(remapSpan(3.5, 5, spans), [], 'a moment wholly cut is gone');
  assert.deepEqual(cutPlayRanges(words, flags, spans), [{ words: [0, 2], start: 0, end: 2.9 }, { words: [6, 9], start: 7.9, end: 12 }]);
  const kept = cutWords(words, flags, spans);
  assert.deepEqual(kept.map((w) => w.text), ['Brushing', 'harder', 'hurts.', 'use', 'a', 'soft', 'brush.']);
  assert.ok(Math.abs(kept[3].start - 3) < 1e-9, '"use" (8 s) plays at 2.9 + 0.1');
});

test('AI reels: sound cues move with the cut, or go with a cut part', () => {
  const spans: Array<[number, number]> = [[0, 2.9], [7.9, 12]];
  assert.equal(remapTime(1, spans), 1);
  assert.equal(remapTime(5, spans), null);
  assert.ok(Math.abs(remapTime(9, spans)! - 4) < 1e-9);
});

test('AI reels: a sliver of a cut moment at a join is covered by its neighbour, not flashed', () => {
  // moments: A 0-10, B 10-14 (cut away but for 0.07 s), C 14.07-20
  const spans: Array<[number, number]> = [[0, 9], [14, 20]];
  const pieces = cutPieces(spans, [10, 14.07]);
  assert.deepEqual(pieces[0], { start: 0, end: 9, from: 0, to: 9, lead: 0, tail: 0 });
  assert.equal(pieces[1].from, onFrameTest(14.07)); assert.equal(pieces[1].to, 20);
  assert.ok(Math.abs(pieces[1].lead - (onFrameTest(14.07) - 14)) < 1e-9);
  assert.deepEqual(remapMoment(10, 14.07, pieces), [], 'B does not show at all');
  const c = remapMoment(14.07, 20, pieces); assert.equal(c.length, 1); assert.ok(Math.abs(c[0][0] - 9) < 1e-9 && Math.abs(c[0][1] - 15) < 1e-9, `C fills the whole second span: ${c}`);
  assert.deepEqual(remapMoment(0, 10, pieces), [[0, 9]]);
  // a span wholly inside one moment is left alone
  assert.deepEqual(cutPieces([[2, 5]], [10]), [{ start: 2, end: 5, from: 2, to: 5, lead: 0, tail: 0 }]);
});
const onFrameTest = (t: number) => Math.round(t * 30) / 30;

test('caption fixes: trimmed, unchanged dropped, empty and long refused', () => {
  assert.deepEqual(checkTexts(words, { 0: ' Brushing ', 1: 'harder!' }), { ok: true, texts: { 1: 'harder!' } });
  assert.equal(checkTexts(words, { 0: '  ' }).ok, false);
  assert.equal(checkTexts(words, { 0: 'x'.repeat(41) }).ok, false);
  assert.equal(checkTexts(words, { 99: 'x' }).ok, false);
  assert.deepEqual(checkTexts(words, undefined), { ok: true, texts: {} });
});

test('added pictures: known uploads only, never two on one word', () => {
  assert.deepEqual(checkAdds(words, [{ first: 6, last: 9, to: 'own', mediaId: 'E1' }, { first: 0, last: 2, to: 'ai', note: ' a soft brush ' }], ['E1']),
    { ok: true, adds: [{ first: 0, last: 2, to: 'ai', note: 'a soft brush' }, { first: 6, last: 9, to: 'own', mediaId: 'E1' }] });
  assert.equal(checkAdds(words, [{ first: 0, last: 2, to: 'own', mediaId: 'E9' }], ['E1']).ok, false);
  assert.equal(checkAdds(words, [{ first: 0, last: 3, to: 'ai' }, { first: 3, last: 4, to: 'ai' }], []).ok, false);
});

test('AI reels: a picture added inside a moment splits it; her clip carries on after it; faces are not split', () => {
  const segs = [{ id: 's1', kind: 'broll', start: 0, end: 6, file: 'a.png' }, { id: 's2', kind: 'own', start: 6, end: 14, file: 'c.mp4', ownVideo: true, clipStart: 1 }, { id: 's3', kind: 'talking', start: 14, end: 18, file: 'f.mp4' }];
  const a = splitMoment(segs, 8, 10, 'add-1');
  assert.ok('segments' in a);
  assert.deepEqual(a.segments.map((s) => [s.id, s.start, s.end, s.file, s.clipStart]), [['s1', 0, 6, 'a.png', undefined], ['s2', 6, 8, 'c.mp4', 1], ['add-1', 8, 10, undefined, undefined], ['s2-r100', 10, 14, 'c.mp4', 5], ['s3', 14, 18, 'f.mp4', undefined]]);
  const b = splitMoment(segs, 0.3, 5.8, 'add-2'); // leftovers under 0.6 s go to the new picture
  assert.ok('segments' in b); assert.deepEqual(b.segments.slice(0, 2).map((s) => [s.id, s.start, s.end]), [['add-2', 0, 6], ['s2', 6, 14]]);
  assert.ok('error' in splitMoment(segs, 15, 16, 'add-3'));
});
