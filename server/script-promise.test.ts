import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mentorConcept } from './mentor-rules.js';
import { buildPromiseCheckPrompt, buildScriptPrompt, normalizeStudioSettings, SCRIPT_MIN_SECONDS } from './stick-narration.js';

const clinic = normalizeStudioSettings({ niche: 'dental', scriptLanguage: 'malayalam' } as never);

test('script: a clinic account gets the full 5-step story method and the promise rule', () => {
  const prompt = buildScriptPrompt({ concept: '9 bite types', settings: clinic, seconds: 45, reelKind: 'face' });
  for (const step of ['1. STOP', '2. STAY', '3. FEEL', '4. FINISH', '5. SEND', 'PROMISE RULE']) assert.match(prompt, new RegExp(step));
  assert.match(prompt, /all 9 are named/);
  assert.doesNotMatch(prompt, /SHORT REEL/);
});

test('script: the mentor\'s short length is kept (down to 7 s) with the short-reel shape', () => {
  const prompt = buildScriptPrompt({ concept: '9 bite types', settings: clinic, seconds: 8, reelKind: 'face' });
  assert.equal(SCRIPT_MIN_SECONDS, 7);
  assert.match(prompt, /about 8 seconds spoken/);
  assert.match(prompt, /SHORT REEL \(about 8 seconds\)/);
  assert.match(buildScriptPrompt({ concept: 'x', settings: clinic, seconds: 3 }), /about 7 seconds spoken/);
});

test('script: the writer is told what the voice is laid over', () => {
  assert.match(buildScriptPrompt({ concept: 'x', settings: clinic }), /stick-figure version of the creator/);
  const face = buildScriptPrompt({ concept: 'x', settings: clinic, reelKind: 'face' });
  assert.doesNotMatch(face, /stick-figure/); assert.match(face, /moments of the creator talking/);
  assert.match(buildScriptPrompt({ concept: 'x', settings: clinic, reelKind: 'pictures' }), /pictures only/);
});

test('script: the business method keeps its own steps and gets the promise rule too', () => {
  const prompt = buildScriptPrompt({ concept: 'x', settings: normalizeStudioSettings({ niche: 'business-ai' } as never), seconds: 45 });
  assert.match(prompt, /Tuan Le/); assert.match(prompt, /PROMISE RULE/); assert.doesNotMatch(prompt, /inside the health rules/);
});

test('mentor concept: a planned chart is named to the writer, with the planned length', () => {
  const concept = mentorConcept({ topic: '9 bite types chart', hook: '9 തരം bite ഉണ്ട്', format: 'clinic walk + illustrated chart loop', structure: 'a 3x3 illustrated bite chart with Malayalam labels stays on screen', seconds: 8 });
  assert.match(concept, /chart, list or diagram/);
  assert.match(concept, /Planned length: about 8 seconds/);
  assert.doesNotMatch(mentorConcept({ topic: 'x', format: 'talking head', structure: 'she explains' }), /chart, list or diagram/);
});

test('promise check prompt: counts the spoken length and offers the planned pictures', () => {
  const prompt = buildPromiseCheckPrompt({ title: 't', lines: ['9 തരം bite ഉണ്ട്', 'ഇത് normal bite'] }, 8, 'a 3x3 bite chart', 'malayalam');
  assert.match(prompt, /planned length about 8 seconds/); assert.match(prompt, /a 3x3 bite chart/); assert.match(prompt, /ALL of it/);
});

test('an English script is checked with an English ear, a Malayalam one with a Malayali ear', async () => {
  const { buildPromiseCheckPrompt } = await import('./stick-narration.js');
  const script = { title: 't', lines: ['You paved your whole yard.', 'That is why the water stays.'] };
  assert.match(buildPromiseCheckPrompt(script, 30, '', 'english'), /native Indian English speaker would not say/);
  assert.doesNotMatch(buildPromiseCheckPrompt(script, 30, '', 'english'), /native Kerala Malayali/);
  assert.match(buildPromiseCheckPrompt(script, 30, '', 'malayalam'), /native Kerala Malayali would not say/);
});
