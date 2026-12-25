import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clinicPersona } from './clinic-thumbs.js';
import { buildThumbReviewPrompt, buildThumbWriterPrompt } from './stick-thumbnail.js';

const poses = [{ id: 'explain', label: 'open hand, explaining', pose: '' }];
const clinic = { clinicName: 'GoAsian Wellness', doctorName: 'Dr. Alishia Maria Raju', place: 'Goa' };
const prompts = (english: boolean) => {
  const persona = clinicPersona({ workspaceId: 'goasian-wellness', niche: 'ayurveda', clinic, poses, english });
  return [buildThumbWriterPrompt('Panchakarma is not just a massage.', false, poses, undefined, persona), buildThumbReviewPrompt('Panchakarma is not just a massage.', false, [{ lines: ['PANCHAKARMA', 'IS NOT A MASSAGE'], highlight: [] }], undefined, persona)];
};

test('an English account gets English thumbnail rules in both passes, with no Malayalam asked for or shown', () => {
  for (const prompt of prompts(true)) {
    assert.match(prompt, /ENGLISH ONLY/); assert.match(prompt, /in simple spoken English/);
    assert.doesNotMatch(prompt, /[\u0D00-\u0D7F]/); assert.doesNotMatch(prompt, /Malayali|usually the Malayalam word|native Malayalam/);
  }
});

test('other clinics keep the Malayalam headline rules', () => {
  for (const prompt of prompts(false)) { assert.match(prompt, /[\u0D00-\u0D7F]/); assert.match(prompt, /usually the Malayalam word/); assert.doesNotMatch(prompt, /ENGLISH ONLY/); }
});
