import assert from 'node:assert/strict';
import test from 'node:test';
import { CUT_WIDTH, draftSeconds, editSummary, layoutLines, skipSpans, timeToX, xToTime } from './reel-edit-view';

// Three lines of one-second words; the reel plays words 0-5 then 6-9 (a gap of 2 s cut out between them).
const words = ['Brushing', 'harder', 'hurts.', 'um', 'so', 'basically.', 'use', 'a', 'soft', 'brush.']
  .map((text, i) => ({ id: `w${i}`, text, start: i + (i >= 6 ? 2 : 0), end: i + 0.8 + (i >= 6 ? 2 : 0) }));
const play = [{ words: [0, 5] as [number, number], start: 0, end: 5.8 }, { words: [6, 9] as [number, number], start: 8, end: 11.8 }];
const all = words.map(() => true);

test('layout: lines side by side, a cut line collapsed, reel times from the play order', () => {
  const now = all.map((_, i) => !(i >= 3 && i <= 5));
  const lines = layoutLines(words, now, play, 1, 40);
  assert.deepEqual(lines.map((l) => l.state), ['kept', 'cut', 'kept']);
  assert.equal(lines[1].w, CUT_WIDTH); assert.equal(lines[1].x, lines[0].w + 4);
  assert.equal(lines[0].reelStart, 0); assert.ok(Math.abs(lines[2].reelStart! - 5.8) < 1e-9);
  assert.match(lines[2].text, /soft brush/);
});

test('preview: the cut words are jumped over, in reel seconds and at the reel speed', () => {
  const now = all.map((_, i) => !(i >= 3 && i <= 5));
  assert.deepEqual(skipSpans(words, now, play, 1), [[3, 5.8]]);
  assert.deepEqual(skipSpans(words, now, play, 2), [[1.5, 2.9]]);
  const lastTwo = all.map((_, i) => i < 8);
  assert.deepEqual(skipSpans(words, lastTwo, play, 1).map(([a, b]) => [a, Math.round(b * 10) / 10]), [[7.8, 9.6]]);
  assert.deepEqual(skipSpans(words, all, play, 1), []);
});

test('timeline: reel seconds and positions go both ways; a line not in the reel has no time', () => {
  const lines = layoutLines(words, all, play, 1, 40);
  const x = timeToX(lines, 6.8); // one second into the third line
  assert.ok(Math.abs(xToTime(lines, x)! - 6.8) < 1e-6);
  const cut = layoutLines(words, all, [play[1]], 1, 40); // the first two lines are not in this reel
  assert.equal(xToTime(cut, 5), undefined);
});

test('summary: lines and words cut or put back, pictures switched', () => {
  const was = all.map((_, i) => i < 6);
  const now = all.map((_, i) => i < 3 || i >= 6);
  const lines = layoutLines(words, now, play, 1, 40);
  const s = editSummary(lines, was, now, { a: true, b: false }, { a: false, b: false });
  assert.deepEqual(s, { cutLines: 1, cutWords: 0, backLines: 1, backWords: 0, picturesOff: 1, picturesOn: 0, changed: true });
  const trimmed = all.map((_, i) => i !== 1); // one word out of the first line
  assert.deepEqual(editSummary(lines, all, trimmed, {}, {}), { cutLines: 0, cutWords: 1, backLines: 0, backWords: 0, picturesOff: 0, picturesOn: 0, changed: true });
  assert.equal(editSummary(lines, was, was, {}, {}).changed, false);
});

test('length: the kept talk at the reel speed plus its ending', () => {
  assert.ok(Math.abs(draftSeconds(words, all.map((_, i) => i < 3), 1, 2) - (2.8 + 0.2 + 2)) < 1e-9);
});
