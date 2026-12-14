import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SCENES, asOwnMedia, cleanCheck, faceCountWithClips, filmNext, packsFor, pickCandidates, recordUses, sceneByCode, type ClipIndex, type LibraryClip } from './clip-library.js';
import { hybridSwitchesFrom, timeHybridBeats, type HybridBeat } from './hybrid-reel.js';

const NOW = Date.parse('2026-12-14T12:00:00Z');
const day = (n: number) => new Date(NOW - n * 86_400_000).toISOString();
const clip = (id: string, code: string, extra: Partial<LibraryClip> = {}): LibraryClip =>
  ({ id, code, file: `/lib/${id}.mp4`, seconds: 4, width: 1080, height: 1920, createdAt: day(10), status: 'ok', ...extra });

test('the scene list: unique codes, the core 30, a pack per specialty, the signature lines are voice scenes', () => {
  assert.equal(new Set(SCENES.map((s) => s.code)).size, SCENES.length);
  assert.equal(SCENES.filter((s) => s.pack === 'core').length, 30);
  for (const pack of ['dental', 'physio', 'ayurveda', 'general'] as const) assert.equal(SCENES.filter((s) => s.pack === pack).length, 10);
  assert.ok(SCENES.filter((s) => s.pack === 'voice').every((s) => s.voice));
  assert.equal(sceneByCode('C12')?.name, 'Counting 3');
});

test('packs follow the account niche', () => {
  assert.deepEqual(packsFor('dental'), ['core', 'hands', 'dental', 'voice']);
  assert.deepEqual(packsFor('physiotherapy'), ['core', 'hands', 'physio', 'voice']);
  assert.deepEqual(packsFor('ayurveda'), ['core', 'hands', 'ayurveda', 'voice']);
  assert.deepEqual(packsFor(undefined), ['core', 'hands', 'general', 'voice']);
});

test('candidates: good silent clips only, not used this week, not in the last reel, one per scene, core first', () => {
  const index: ClipIndex = {
    clips: [clip('a', 'D1'), clip('b', 'C10'), clip('c', 'C10', { createdAt: day(1) }), clip('d', 'C3', { status: 'retake', reason: 'shaky' }),
      clip('e', 'V2'), clip('f', 'C15'), clip('g', 'C16'), clip('h', 'P1')],
    uses: [{ clipId: 'f', projectId: 'p1', at: day(3) }, { clipId: 'g', projectId: 'p0', at: day(9) }, { clipId: 'b', projectId: 'p0', at: day(9) }],
  };
  const picked = pickCandidates(index, NOW, packsFor('dental')).map((c) => c.id);
  // f: used 3 days ago; d: retake; e: a voice line; h: physio, not this doctor's pack; c beats b (b was used before)
  assert.deepEqual(picked, ['c', 'g', 'a']);
});

test('a clip from the last reel is never offered, even after a week', () => {
  const index: ClipIndex = { clips: [clip('a', 'C1'), clip('b', 'C2')], uses: [{ clipId: 'a', projectId: 'p9', at: day(12) }] };
  assert.deepEqual(pickCandidates(index, NOW).map((c) => c.id), ['b']);
});

test('uses: a redo of the same reel replaces its earlier uses', () => {
  const index: ClipIndex = { clips: [], uses: [{ clipId: 'a', projectId: 'p1', at: day(1) }, { clipId: 'b', projectId: 'p2', at: day(1) }] };
  recordUses(index, 'p1', ['c', 'c', 'd'], day(0));
  assert.deepEqual(index.uses.map((u) => `${u.projectId}:${u.clipId}`), ['p2:b', 'p1:c', 'p1:d']);
});

test('AI face moments drop when real clips can stand in', () => {
  assert.equal(faceCountWithClips(3, 0), 3);
  assert.equal(faceCountWithClips(3, 2), 3);
  assert.equal(faceCountWithClips(4, 3), 2);
  assert.equal(faceCountWithClips(3, 6), 1);
  assert.equal(faceCountWithClips(1, 3), 1);
});

test('film next: missing core scenes first, then a fresh version of the most used', () => {
  const core = SCENES.filter((s) => s.pack === 'core');
  const index: ClipIndex = { clips: core.slice(0, 28).map((s, i) => clip(`k${i}`, s.code)), uses: [0, 1, 2].map((n) => ({ clipId: 'k5', projectId: `p${n}`, at: day(n + 1) })) };
  const next = filmNext(index, packsFor('dental'), NOW, 40);
  assert.deepEqual(next.slice(0, 2).map((n) => n.code), ['C29', 'C30']);
  assert.equal(next[2].code, 'D1'); // then the specialty pack
  assert.ok(next.some((n) => n.code === core[5].code && /another version/.test(n.why)));
});

test('the check: takes kept inside the clip, at least 1.5 s, no overlaps, at most 3', () => {
  const r = cleanCheck({ matches: true, problems: [' shaky '], takes: [{ start: 0, end: 3 }, { start: 2.5, end: 5 }, { start: 5, end: 6 }, { start: 6, end: 40 }, { start: 9, end: 9.5 }] }, 12);
  assert.deepEqual(r.problems, ['shaky']);
  // 2.5-5 overlaps the first take, 5-6 and 9-9.5 are too short, 6-40 is cut at the clip's end
  assert.deepEqual(r.takes, [{ start: 0, end: 3 }, { start: 6, end: 12 }]);
  assert.equal(cleanCheck({ matches: false }, 4).matches, false);
  assert.deepEqual(cleanCheck(null, 4), { matches: true, problems: [], takes: [] });
});

// The director (hybrid-reel.ts): library clips are optional and used at most once; the creator's own media stay required.
const words = Array.from({ length: 20 }, (_, i) => ({ id: `w${i}`, text: `word${i}`, start: i * 0.5, end: i * 0.5 + 0.45 }));
const broll = (id: string): HybridBeat => ({ startWordId: id, kind: 'broll', mode: 'full', prompt: 'a picture', look: 'photo' });
const lib = asOwnMedia(clip('x', 'C10'));
const lib2 = asOwnMedia(clip('y', 'C3'));

test('director: library clips are optional', () => {
  const sw = { ...hybridSwitchesFrom({ talking: { on: false, count: 1 }, stick: { on: false, maxScenes: 0, hook: false } }), own: [lib, lib2] };
  const { errors } = timeHybridBeats([broll('w0'), broll('w5'), broll('w10'), broll('w15')], words, 10, sw);
  assert.deepEqual(errors.filter((e) => /library|not used/.test(e)), []);
});

test('director: a library clip used twice is a rule break', () => {
  const sw = { ...hybridSwitchesFrom({ talking: { on: false, count: 1 }, stick: { on: false, maxScenes: 0, hook: false } }), own: [lib] };
  const own = (id: string): HybridBeat => ({ startWordId: id, kind: 'own', ownId: lib.id, clipStart: 0 });
  const { segments, errors } = timeHybridBeats([broll('w0'), own('w4'), broll('w8'), own('w12'), broll('w16')], words, 10, sw);
  assert.ok(errors.some((e) => /at most once/.test(e)), errors.join('\n'));
  assert.equal(segments[1].file, '/lib/x.mp4');
});
