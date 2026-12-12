import assert from 'node:assert/strict';
import { test } from 'node:test';
import { askedCard, checkConcept, verdictFrom } from './mentor-check.js';

test('mentor check: keeps the verdict fields, drops junk and the version of a skip', () => {
  const v = verdictFrom({
    id: 'abc', verdict: 'change', headline: ' Good idea,  wrong hook ', fit: 'Your audience are clinic owners.', keep: ['the demo', '', 3],
    changes: [{ what: 'Hook', how: 'Open with the ₹ loss' }, { what: 'Length', how: '' }, 'junk'], rule_issues: ['No guaranteed results'], when: 'Wed, as a trial reel', day: '2026-12-16',
    reel: { topic: 'AI receptionist', hook: 'You lose ₹40,000 a month', seconds: 400, trial: true, evil: '<script>' },
  });
  assert.ok(v);
  assert.equal(v.headline, 'Good idea, wrong hook');
  assert.deepEqual(v.keep, ['the demo']);
  assert.deepEqual(v.changes, [{ what: 'Hook', how: 'Open with the ₹ loss' }]);
  assert.deepEqual(v.ruleIssues, ['No guaranteed results']);
  assert.deepEqual(v.reel, { topic: 'AI receptionist', hook: 'You lose ₹40,000 a month', trial: true });
  assert.equal(verdictFrom({ verdict: 'maybe' }), null);
  assert.equal(verdictFrom(null), null);
  assert.equal(verdictFrom({ verdict: 'skip', reel: { hook: 'x' } })?.reel, undefined);
  assert.equal(verdictFrom({ verdict: 'make', day: 'Tuesday' })?.day, '');

  const concept = checkConcept(v, 'for dentists');
  assert.match(concept, /Opening line to start with .*: You lose ₹40,000 a month/);
  assert.match(concept, /- Hook: Open with the ₹ loss/);
  assert.match(concept, /Leave out .*No guaranteed results/);
  assert.match(concept, /The owner adds: for dentists/);
});

test('mentor check: the script card says it was asked about, with the reel it came from', () => {
  const v = verdictFrom({ verdict: 'make', headline: 'Make it', reel: { topic: 'T', hook: 'H', format: 'talking head', seconds: 30 } })!;
  assert.deepEqual(askedCard(v, { url: 'https://www.instagram.com/reel/XYZ/', platform: 'Instagram', creator: '@someone', topic: 't', durationSec: 20 }, '2026-12-14'),
    { day: '2026-12-14', plan: '', asked: true, topic: 'T', format: 'talking head', seconds: 30, why: 'Make it', adapts: { creator: 'someone', url: 'https://www.instagram.com/reel/XYZ/' } });
  // a link that is not Instagram or YouTube is not kept
  assert.equal(askedCard(v, { url: 'javascript:alert(1)', platform: 'x', creator: 'a', topic: '', durationSec: 0 }, '2026-12-14').adapts?.url, undefined);
});
