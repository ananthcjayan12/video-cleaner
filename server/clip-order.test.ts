import assert from 'node:assert/strict';
import test from 'node:test';
import { clipSections, keepEveryClip, reorderWords } from './clip-order.js';

const clips = [
  { id: 'a', sourceName: 'IMG_1.mov', timelineStart: 0, timelineEnd: 10 },
  { id: 'b', sourceName: 'IMG_2.mov', timelineStart: 10, timelineEnd: 40 },
  { id: 'c', sourceName: 'IMG_3.mov', timelineStart: 40, timelineEnd: 50 },
];
const words = [1, 2, 3, 12, 20, 30, 41, 45].map((t, i) => ({ id: `w${String(i + 1).padStart(6, '0')}`, text: `t${t}`, start: t, end: t + 0.5 }));

test('words are grouped by the clip they were spoken in', () => {
  assert.deepEqual(clipSections(words, clips).map((s) => [s.name, s.first, s.last]), [['IMG_1', 0, 2], ['IMG_2', 3, 5], ['IMG_3', 6, 7]]);
});

test('reordering clips moves their words with them and renumbers the ids', () => {
  const after = [{ ...clips[1], timelineStart: 0, timelineEnd: 30 }, { ...clips[2], timelineStart: 30, timelineEnd: 40 }, { ...clips[0], timelineStart: 40, timelineEnd: 50 }];
  const moved = reorderWords(words, clips, after);
  assert.deepEqual(moved.map((w) => w.text), ['t12', 't20', 't30', 't41', 't45', 't1', 't2', 't3']);
  assert.deepEqual(moved.map((w) => w.start), [2, 10, 20, 31, 35, 41, 42, 43]);
  assert.equal(moved[0].id, 'w000001'); assert.equal(moved.at(-1)!.id, 'w000008');
});

test('a clip the clean step dropped completely is put back in its place', () => {
  const sections = clipSections(words, clips);
  const { ranges, restored } = keepEveryClip(words, sections, [{ startWordId: 'w000004', endWordId: 'w000006' }, { startWordId: 'w000007', endWordId: 'w000007' }]);
  assert.deepEqual(restored.map((s) => s.name), ['IMG_1']);
  assert.deepEqual(ranges.map((r) => `${r.startWordId}-${r.endWordId}`), ['w000001-w000003', 'w000004-w000006', 'w000007-w000007']);
});
