import test from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { accountPaused, growthProfile, setAccountPause } from './growth-profile.js';
import { answerBrief, applyBrief, checkScript, opensAs, readBrief, testMissed } from './creative-brief.js';
import { RequestLedger, requestIdFrom } from './mentor-requests.js';
import { autoReelRequest } from './mentor-autopilot.js';
import { hybridSwitchesFrom } from './hybrid-reel.js';

test('a growth profile carries no login, phone, email or cost, and guesses nothing', () => {
  const profile = growthProfile({ changedAt: '2026-12-30T00:00:00Z', workspace: { id: 'demo', name: 'Demo', niche: 'dental', instagram: '@Demo.Clinic', members: [{ username: 'u', password: 'secret-pw' }], costThisMonth: { costUsd: 4 } },
    clinic: { doctorName: 'Dr. Demo', place: 'Kochi, Kerala', phone: '9999999999', email: 'a@b.c' }, studio: { cloneVoiceId: 'voice-key' } });
  assert.doesNotMatch(JSON.stringify(profile), /secret-pw|9999999999|a@b\.c|voice-key|costUsd|"u"/);
  assert.deepEqual(profile.languages, []); // Kerala is not proof of Malayalam
  assert.equal(profile.writesIn, 'ml'); assert.equal(profile.instagram, 'demo.clinic'); assert.equal(profile.consent, null);
});
test('the revision changes only when a permitted field changes', () => {
  const base = { workspace: { id: 'demo', name: 'Demo' }, studio: { scriptLanguage: 'malayalam' } };
  const a = growthProfile({ ...base, changedAt: '2026-12-30T00:00:00Z' });
  assert.equal(growthProfile({ ...base, changedAt: '2026-12-31T00:00:00Z', clinic: { phone: '1' } }).revision, a.revision);
  assert.notEqual(growthProfile({ ...base, changedAt: '2026-12-31T00:00:00Z', studio: { scriptLanguage: 'english' } }).revision, a.revision);
});
test('one clinic is paused, the others are not; pausing twice keeps the first time', () => {
  const one = setAccountPause(undefined, 'a', true, 'Owner', new Date('2026-12-30T00:00:00Z'));
  assert.equal(accountPaused({ paused: one }, 'a'), true); assert.equal(accountPaused({ paused: one }, 'b'), false);
  assert.deepEqual(setAccountPause(one, 'a', true, 'Again'), one); assert.deepEqual(setAccountPause(one, 'a', false), {});
});
const brief = (controls: object, tests?: string) => readBrief({ version: 1, experimentId: 'exp-1', variantId: 'exp-1:b', tests, controls })!;
test('a brief is optional, and an unknown version or an empty test is refused', () => {
  assert.equal(readBrief(undefined), null); assert.throws(() => readBrief({ version: 2, controls: {} }), /version/);
  assert.throws(() => readBrief({ version: 1, tests: 'opening', controls: {} }), /does not say/);
});
test('speaker first or picture first: each kind of reel says what it cannot do, and holds', () => {
  assert.match(answerBrief(brief({ openingVisual: 'visual' }, 'openingVisual'), 'film').hold!, /first 1\.5 seconds/);
  assert.equal(answerBrief(brief({ openingVisual: 'visual' }, 'openingVisual'), 'ai').hold, undefined);
  assert.match(answerBrief(brief({ openingVisual: 'speaker' }, 'openingVisual'), 'ai').hold!, /never shown in the first 3 seconds/);
});
test('picture first really changes an automatic reel that opens on a stick scene', () => {
  const before = autoReelRequest('Demo', false);
  assert.equal(hybridSwitchesFrom(before.hybrid).stick.hook, true);
  const after = applyBrief(before, brief({ openingVisual: 'visual', pictureShare: 'half' }), 'ai');
  assert.equal(hybridSwitchesFrom(after.hybrid).stick.hook, false); assert.equal(hybridSwitchesFrom(after.hybrid).broll.cardShare, 0.5);
  assert.deepEqual(applyBrief(before, undefined, 'ai'), before); // no brief: nothing changes
});
test('a doctor may not claim to be the best, whoever accepts it', () => {
  assert.equal(answerBrief(brief({ hook: 'Painless root canal in one visit' }), 'ai', { doctor: true }).conflicts.length, 1);
  assert.equal(answerBrief(brief({ hook: 'Painless root canal in one visit' }), 'ai').conflicts.length, 0);
  assert.equal(answerBrief(brief({ opening: 'statement', hook: 'Why do gums bleed?' }), 'ai').conflicts.length, 1);
});
test('question or statement, in English and Malayalam, and a test that did not survive is told', () => {
  assert.equal(opensAs('Why do my gums bleed when I brush'), 'question'); assert.equal(opensAs('Bleeding gums are a warning.'), 'statement');
  assert.equal(opensAs('പല്ല് തേക്കുമ്പോൾ ചോര വരുന്നത് എന്തുകൊണ്ട്'), 'question'); assert.equal(opensAs('മോണയിൽ നിന്ന് ചോര വരുന്നത് ഒരു സൂചനയാണ്.'), 'statement');
  const b = brief({ opening: 'statement' }, 'opening');
  assert.equal(testMissed(b, checkScript(b, { lines: ['Bleeding gums are a warning.'] })), false);
  assert.equal(testMissed(b, checkScript(b, { lines: ['Do your gums bleed?'] })), true);
});
test('the same request is done once: at the same moment, again later, and after a restart', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'requests-'));
  try {
    const ledger = new RequestLedger(() => dir); const id = requestIdFrom('handoff:demo:r1:v1')!;
    const both = await Promise.all([ledger.begin(id, 'demo'), ledger.begin(id, 'demo')]);
    assert.equal(both.filter((b) => b.start).length, 1);
    await ledger.finish(id, 'demo', 200, { id: 'mentor-abc' });
    const again = await ledger.begin(id, 'demo'); assert.equal(again.start, false); assert.deepEqual((again as { record: { answer: unknown } }).record.answer, { id: 'mentor-abc' });
    await assert.rejects(ledger.begin(id, 'someone-else'), /another account/);
    await ledger.begin('handoff:demo:r2:v1', 'demo'); // cut off by a restart: a new process may do it again
    assert.equal((await new RequestLedger(() => dir).get('handoff:demo:r2:v1'))!.state, 'failed');
    assert.equal((await new RequestLedger(() => dir).begin('handoff:demo:r2:v1', 'demo')).start, true);
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
});
