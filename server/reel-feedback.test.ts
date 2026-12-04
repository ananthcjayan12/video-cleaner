import assert from 'node:assert/strict';
import test from 'node:test';
import { buildFeedbackPrompt, cleanFeedbackPlan, withFeedbackNote, type FeedbackScene } from './reel-feedback.js';

const scenes: FeedbackScene[] = [
  { id: 'pixar-01', kind: 'cartoon', start: 0, end: 3, line: 'കുട്ടികളുടെ പല്ലിൽ white patches കണ്ടിട്ടുണ്ടോ', state: 'clip', actions: ['animate', 'picture', 'still', 'remove'], shows: 'germs on Tiny' },
  { id: 'scene-001', kind: 'picture', start: 5, end: 9, line: 'early signs', state: 'picture', actions: ['picture', 'remove'] },
  { id: 'pixar-02', kind: 'cartoon', line: 'old', state: 'removed', actions: ['restore'] },
];
const steps = ['package', 'motion', 'cutaways', 'edit', 'broll-plan', 'cutaway-plan'] as const;

test('feedback: keeps allowed scene actions, drops unknown scenes and actions', () => {
  const plan = cleanFeedbackPlan({ summary: 'Hook becomes a real photo.', from: '', fromNote: '', cannot: '', scenes: [
    { sceneId: 'pixar-01', action: 'photo', note: 'real child teeth with white chalky patches near the gum line' },
    { sceneId: 'pixar-01', action: 'remove', note: '' }, // a second change to the same scene
    { sceneId: 'scene-001', action: 'animate', note: '' }, // not allowed for a picture
    { sceneId: 'nope', action: 'remove', note: '' },
    { sceneId: 'pixar-02', action: 'photo', note: '' }, // removed scenes can only be put back
  ] }, 'show real teeth on the hook', scenes, [...steps]);
  assert.deepEqual(plan.scenes.map((c) => `${c.sceneId}=${c.action}`), ['pixar-01=photo']);
  assert.equal(plan.from, undefined); assert.equal(plan.cannot, undefined);
});

test('feedback: a planning step drops single changes it would redo anyway; unknown steps are ignored', () => {
  const replan = cleanFeedbackPlan({ summary: 'x', from: 'broll-plan', fromNote: 'more pictures', cannot: '', scenes: [
    { sceneId: 'scene-001', action: 'picture', note: 'x' }, { sceneId: 'pixar-01', action: 'still', note: '' }] }, 'c', scenes, [...steps]);
  assert.equal(replan.from, 'broll-plan'); assert.deepEqual(replan.scenes.map((c) => c.sceneId), ['pixar-01']);
  assert.equal(cleanFeedbackPlan({ summary: 'x', from: 'hybrid-plan', scenes: [] }, 'c', scenes, [...steps]).from, undefined, 'this reel has no hybrid step');
  assert.equal(cleanFeedbackPlan({ summary: 'x', from: 'transcribe', scenes: [] }, 'c', scenes, [...steps]).from, undefined, 'not offered for feedback');
});

test('feedback prompt: comment, scenes with their actions, steps of this reel only', () => {
  const prompt = buildFeedbackPrompt({ comment: 'hook should be a real picture', scenes, words: [{ text: 'കുട്ടികളുടെ', start: 0.2, end: 0.6 }, { text: 'പല്ലിൽ?', start: 0.6, end: 1 }], steps: ['motion', 'package'], hook: 'White Patches?' });
  assert.match(prompt, /hook should be a real picture/);
  assert.match(prompt, /pixar-01 · cartoon · 0\.0 s-3\.0 s .*\[animate, picture, still, remove, photo\]/);
  assert.match(prompt, /pixar-02 · cartoon · removed .*\[restore\]/);
  assert.match(prompt, /- motion:/); assert.doesNotMatch(prompt, /- cutaway-plan:/);
  assert.match(prompt, /0\.2 s: കുട്ടികളുടെ പല്ലിൽ\?/);
});

test('feedback note: added after the director notes, capped at 3000 characters', () => {
  const plan = { comment: 'no animation on the hook', fromNote: 'real photo at 0-3 s', summary: '', scenes: [], createdAt: 0 };
  assert.equal(withFeedbackNote('', plan), 'After watching the reel, the creator asked: no animation on the hook\nWhat to do: real photo at 0-3 s');
  assert.match(withFeedbackNote('earlier note', plan), /^earlier note\n\nAfter watching/);
  assert.equal(withFeedbackNote('x'.repeat(3000), plan).length, 3000);
});
