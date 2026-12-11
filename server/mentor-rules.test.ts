import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { cleanRules, loadMentorRules, mentorRulesBlock, mentorRulesFile } from './mentor-rules.js';
import { buildScriptPrompt } from './stick-narration.js';
import { buildDuoPrompt } from './stick-duo.js';
import { DEFAULT_STUDIO_SETTINGS } from './stick-narration.js';

test('mentor rules: loaded per account, cleaned, missing file = none', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'mr-'));
  process.env.VIDEO_CLEANER_BRANDS_DIR = dir;
  assert.deepEqual(await loadMentorRules('ananthu'), []);
  await fs.mkdir(path.dirname(mentorRulesFile('ananthu')), { recursive: true });
  await fs.writeFile(mentorRulesFile('ananthu'), JSON.stringify({ rules: ['  Line 1 states the loss  ', '', 7] }));
  assert.deepEqual(await loadMentorRules('ananthu'), ['Line 1 states the loss', '7']);
  assert.equal(cleanRules(Array.from({ length: 20 }, (_, i) => `r${i}`)).length, 10);
});

test('mentor rules: go into both script prompts, but not twice when the brief already has them', () => {
  const rules = ['Line 1 states a real result with its number.'];
  const settings = { ...DEFAULT_STUDIO_SETTINGS };
  assert.match(buildScriptPrompt({ concept: 'Ayurveda clinic result', settings, accountRules: rules }), /INSTAGRAM RESULTS PROVED[\s\S]*Line 1 states a real result/);
  assert.match(buildDuoPrompt({ concept: 'x', seconds: 40, settings, accountRules: rules }), /INSTAGRAM RESULTS PROVED/);
  assert.equal(mentorRulesBlock(rules, `Rules:\n- ${rules[0]}`), '');
  assert.doesNotMatch(buildScriptPrompt({ concept: 'x', settings }), /INSTAGRAM RESULTS PROVED/);
});

test('mentor token: made once, kept, compared safely; concept carries the plan', async () => {
  const { ensureMentorToken, mentorTokenMatches, mentorConcept } = await import('./mentor-rules.js');
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'mt-'));
  const a = await ensureMentorToken(dir); const b = await ensureMentorToken(dir);
  assert.equal(a, b); assert.ok(a.length >= 32);
  assert.equal(((await fs.stat(path.join(dir, 'mentor-token'))).mode & 0o777), 0o600);
  assert.ok(mentorTokenMatches(a, a)); assert.ok(!mentorTokenMatches(a, `${a}x`)); assert.ok(!mentorTokenMatches('', '')); assert.ok(!mentorTokenMatches(a, undefined));
  const c = mentorConcept({ hook: 'Staff resign ചെയ്ത ദിവസം', seconds: 60, trial: true, metric: 'follows_per_1k' });
  assert.match(c, /Opening line[\s\S]*Staff resign/); assert.match(c, /trial reel/);
  assert.doesNotMatch(c, /proven reel/);
  const viral = mentorConcept({ hook: 'x', inspiration: "@dr.a's reel, 12x their usual plays. Hook: says \"3 mistakes\"" });
  assert.match(viral, /proven reel in this niche[\s\S]*never copy[\s\S]*12x their usual/);
  const doc = mentorConcept({ hook: 'x', first_frame: 'model jaw close-up', series: 'Myth or fact', compliance: 'No testimonials, no before/after.' });
  assert.match(doc, /First frame[^\n]*model jaw/); assert.match(doc, /Series[^\n]*Myth or fact/); assert.match(doc, /must follow[^\n]*No testimonials/);
});
