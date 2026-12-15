import { test } from 'node:test';
import assert from 'node:assert/strict';
import { timeTheMotion, validateMotionPlan } from './reel-motion.js';
import { mentorCard } from './mentor-card.js';
import { mentorConcept } from './mentor-rules.js';
import { isStickSkit, stickSkitRequest } from './mentor-autopilot.js';
import type { Word } from './project-store.js';

// Owner, 2026-12-15: a real viewer comment is shown as an Instagram-style reply card (never the commenter's name), the
// mentor's card carries its exact words, and stick skits are made by the autopilot.
const words: Word[] = Array.from({ length: 60 }, (_, i) => ({ id: `w${i}`, text: `word${i}`, start: i * 0.5, end: i * 0.5 + 0.4 }));
const ranges = [{ words: [0, 59] as [number, number], start: 0, end: 30 }];
const plan = validateMotionPlan({ hook: { tag: 'TIPS', line: 'Hook', ribbon: '', emoji: '', sfx: 'impacts-deep-hit-2' }, graphics: [], punches: [], kicks: [], transitions: [] }, new Set(words.map((w) => w.id)), []);

test('a real viewer comment opens the reel as a reply card instead of the hook headline', () => {
  const timed = timeTheMotion(plan, words, ranges, [{ id: 'b1', start: 0, end: 4, image: '/pic.png' }], 30, { viewerComment: '  Doctor ,oru Nalla paste   paranju tharaamo ' });
  const card = timed.graphics.find((g) => g.kind === 'viewer');
  assert.ok(card, 'the card is shown even over the opening picture');
  assert.equal(card.text, 'Doctor ,oru Nalla paste paranju tharaamo');
  assert.equal(card.start, 0.1); assert.ok(card.end >= 3 && card.end <= 3.6);
  assert.equal(timed.graphics.some((g) => g.kind === 'headline'), false, 'no hook headline on top of it');
  assert.ok(timed.sounds.some((s) => s.sfx === 'ui-pop-sound' && s.at === 0.1));
  assert.equal(Object.keys(card).some((key) => /user|name|handle/i.test(key)), false, 'never the commenter');
});

test('without a comment the hook headline stays', () => {
  const timed = timeTheMotion(plan, words, ranges, [], 30);
  assert.ok(timed.graphics.some((g) => g.kind === 'headline'));
  assert.equal(timed.graphics.some((g) => g.kind === 'viewer'), false);
});

test("the mentor's card and the script brief carry the comment's exact words", () => {
  const card = mentorCard({ topic: 'Which toothpaste', comment: 'Doctor ,oru Nalla paste paranju tharaamo' }, '2026-12-16', '2026-12-15');
  assert.equal(card.comment, 'Doctor ,oru Nalla paste paranju tharaamo');
  const brief = mentorConcept({ topic: 'Which toothpaste', comment: 'Doctor ,oru Nalla paste paranju tharaamo' });
  assert.match(brief, /REAL VIEWER COMMENT.*"Doctor ,oru Nalla paste paranju tharaamo"/);
  assert.match(brief, /never name or describe who wrote it/);
  assert.equal(mentorCard({ topic: 'x' }, '2026-12-16', '2026-12-15').comment, undefined);
});

test('stick skits are made by the autopilot with stick scenes only', () => {
  assert.equal(isStickSkit({ format: 'stick-duo skit' }), true);
  assert.equal(isStickSkit({ format: 'split screen before/after edit' }), false);
  const request = stickSkitRequest('One reel, full clinic?');
  assert.deepEqual(request.hybrid, { talking: { on: false }, broll: { on: false }, stick: { on: true, maxScenes: 12, hook: true } });
});
