import assert from 'node:assert/strict';
import test from 'node:test';
import { applyBeatChanges, beatRows } from './hybrid-beat-edit.js';
import { NO_PEOPLE_HERE, type HybridPlan, type OwnMedia } from './hybrid-reel.js';

const words = [
  { text: 'Doctor', start: 0, end: 0.5 }, { text: 'Files', start: 0.5, end: 1 },
  { text: 'Vaduvanchal', start: 2, end: 2.6 }, { text: 'Dental', start: 2.6, end: 3 },
  { text: 'smile', start: 4.1, end: 4.6 }, { text: 'more', start: 6.1, end: 6.6 },
];
const own: OwnMedia[] = [
  { id: 'M1', kind: 'image', file: '/r/own/M1.png', name: 'profile.png', note: '' },
  { id: 'M2', kind: 'video', file: '/r/own/M2.mp4', name: 'clinic.mp4', note: '', seconds: 40 },
];
const plan = (): HybridPlan => ({ beats: [], segments: [
  { id: 'seg-01', kind: 'stick', start: 0, end: 2, file: '/r/auto/hybrid-stick.mp4' },
  { id: 'seg-02', kind: 'broll', mode: 'card', start: 2, end: 4, prompt: 'A busy dental reception', file: '/r/auto/hybrid-broll/sheet-1-ab12cd-cut-1.jpg' },
  { id: 'seg-03', kind: 'talking', mode: 'split', start: 4, end: 6, prompt: 'A smile', picture: '/r/auto/hybrid-broll/seg-03.png', file: '/r/auto/hybrid-talking/seg-03.mp4' },
  { id: 'seg-04', kind: 'talking', start: 6, end: 7, file: '/r/auto/hybrid-talking/seg-04.mp4' },
] });

test('change pictures: every beat with what it shows, its line and the choices it has', () => {
  const rows = beatRows(plan(), words);
  assert.deepEqual(rows.map((r) => [r.shows, r.line, r.can.join(',')]), [
    ['stick', 'Doctor Files', 'ai,own,face'], ['ai', 'Vaduvanchal Dental', 'ai,own,face'], ['split', 'smile', 'ai,own,face'], ['face', 'more', 'ai,own'],
  ]);
});

test('change pictures: a new AI picture of what the creator says, with no people on a protected name line', () => {
  const p = plan();
  const out = applyBeatChanges(p, [{ id: 'seg-02', to: 'ai', note: 'a tooth model on a desk' }], own, { words, dir: '/r/auto', names: ['Vaduvanchal Dental Care'] });
  const seg = p.segments[1];
  assert.equal(seg.kind, 'broll'); assert.equal(seg.mode, 'card'); assert.equal(seg.file, undefined);
  assert.match(seg.prompt!, /a tooth model on a desk/); assert.ok(seg.prompt!.includes(NO_PEOPLE_HERE));
  assert.ok(out.remove.includes('/r/auto/hybrid-broll/sheet-1-ab12cd-cut-1.jpg'));
  assert.equal(out.kinds, false);
  // again without a note: the director's prompt again (a new take), not the earlier note
  applyBeatChanges(p, [{ id: 'seg-02', to: 'ai' }], own, { words, dir: '/r/auto' });
  assert.doesNotMatch(p.segments[1].prompt!, /tooth model/);
});

test('change pictures: a stick scene becomes my photo, a split face gets a new picture, a long clip is timed by Gemini', () => {
  const p = plan();
  const out = applyBeatChanges(p, [
    { id: 'seg-01', to: 'own', ownId: 'M1' }, { id: 'seg-03', to: 'ai' }, { id: 'seg-04', to: 'own', ownId: 'M2' }, { id: 'seg-02', to: 'own', ownId: 'M9' },
  ], own, { words, dir: '/r/auto' });
  assert.deepEqual(out.done.map((c) => c.id), ['seg-01', 'seg-03', 'seg-04']); // M9 is not one of hers
  assert.deepEqual([p.segments[0].kind, p.segments[0].file, p.segments[0].ownVideo, p.segments[0].mode], ['own', '/r/own/M1.png', false, 'full']);
  assert.deepEqual([p.segments[2].kind, p.segments[2].mode, p.segments[2].picture, p.segments[2].prompt], ['talking', 'split', undefined, 'A smile']);
  assert.ok(out.remove.includes('/r/auto/hybrid-broll/seg-03.png'));
  assert.deepEqual(out.longClips.map((m) => m.id), ['M2']);
  assert.ok(applyBeatChanges(plan(), [{ id: 'seg-02', to: 'own', ownId: 'M1' }], own, { words, dir: '/r/auto' }).remove.includes('/r/auto/hybrid-broll/seg-02.png'));
  assert.equal(out.kinds, true);
});

test('change pictures: a picture becomes the face (an old face clip of that beat id is made again)', () => {
  const p = plan();
  const out = applyBeatChanges(p, [{ id: 'seg-02', to: 'face' }, { id: 'seg-04', to: 'face' }], own, { words, dir: '/r/auto' });
  assert.deepEqual(out.done.map((c) => c.id), ['seg-02']); // seg-04 is already the face
  assert.deepEqual([p.segments[1].kind, p.segments[1].mode, p.segments[1].file, p.segments[1].prompt], ['talking', undefined, undefined, undefined]);
  assert.ok(out.remove.includes('/r/auto/hybrid-talking/seg-02.mp4'));
});
