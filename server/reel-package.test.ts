import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildPackagePrompt, buildStickCaptionPrompt, cleanPackage, englishOnly, hasMalayalam } from './reel-package.js';

test('an English account: caption and hashtags are asked for in English only, in both writers', () => {
  for (const prompt of [buildPackagePrompt('Panchakarma is not just a massage.', ['a.jpg'], undefined, 'FIELD', true), buildStickCaptionPrompt('Hello', false, undefined, 'FIELD', true)]) {
    assert.match(prompt, /ENGLISH ONLY/); assert.match(prompt, /\(English only\)/);
    assert.doesNotMatch(prompt, /[\u0D00-\u0D7F]|Malayalam-audience|in Malayalam script/);
  }
});

test('other accounts keep the Malayalam caption rules', () => {
  for (const prompt of [buildPackagePrompt('x', ['a.jpg']), buildStickCaptionPrompt('x', false)]) { assert.match(prompt, /Malayalam words in Malayalam script/); assert.match(prompt, /tags like #malayalam where they fit/); assert.doesNotMatch(prompt, /ENGLISH ONLY/); }
  assert.match(buildStickCaptionPrompt('x', true), /#malayalam, #malayalamcomedy where they fit/);
});

test('the last check drops Malayalam tags and lines, and keeps the rest', () => {
  const text = cleanPackage({ caption: 'Just a massage?\nഎണ്ണ മാത്രമല്ല\nAsk your doctor.', hashtags: ['#ayurveda', '#malayalam', '#MalayalamReels', '#malayali', '#kerala', '#ആയുർവേദം'], lines: ['PANCHAKARMA', 'മാത്രമല്ല', 'A MASSAGE'], label: 'WATCH' });
  assert.equal(hasMalayalam(text), true);
  const clean = englishOnly(text);
  assert.equal(clean.caption, 'Just a massage?\nAsk your doctor.'); assert.deepEqual(clean.hashtags, ['#ayurveda', '#kerala']);
  assert.deepEqual(clean.lines, ['PANCHAKARMA', '', 'A MASSAGE']); assert.equal(clean.label, 'WATCH'); assert.equal(hasMalayalam(clean), false);
});
