import test from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { accountPaused, growthProfile, mentorAddress, reelFacts, setAccountPause, spokenIn, spokenLanguages, spokenLines } from './growth-profile.js';
import { answerBrief, applyBrief, briefWithoutFilming, checkCaption, checkScript, countedPoints, endingOf, opensAs, pacedSpeed, readBrief, testMissed } from './creative-brief.js';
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

test('every new part of a brief is a real setting, checked, or honestly said to need a person', () => {
  const how = (controls: Record<string, unknown>, mode: 'film' | 'ai' | 'stick', control: string) => answerBrief(brief(controls), mode).controls.find((c) => c.control === control)!.support;
  assert.equal(how({ pacing: 'fast' }, 'ai', 'pacing'), 'setting'); assert.equal(how({ pacing: 'fast' }, 'film', 'pacing'), 'unsupported'); assert.equal(how({ pacing: 'slow' }, 'ai', 'pacing'), 'unsupported');
  assert.equal(how({ format: 'film' }, 'film', 'format'), 'setting'); assert.equal(how({ format: 'film' }, 'ai', 'format'), 'unsupported');
  assert.equal(how({ structure: 'list' }, 'ai', 'structure'), 'checked'); assert.equal(how({ structure: 'story' }, 'ai', 'structure'), 'direction');
  assert.equal(how({ ending: 'save' }, 'film', 'ending'), 'checked'); assert.equal(how({ postCaption: 'long' }, 'ai', 'postCaption'), 'checked');
  assert.ok(answerBrief(brief({ structure: 'story' }, 'structure'), 'ai').hold); // nobody would know whether it was a story
  assert.equal(answerBrief(readBrief({ version: 1, tests: 'structure', personChecks: true, controls: { structure: 'story' } })!, 'ai').hold, undefined);
});
test('pace and caption length reach the reel; a normal pace changes nothing', () => {
  const before = autoReelRequest('Demo', false);
  const after = applyBrief(before, brief({ pacing: 'fast', postCaption: 'long' }), 'ai') as typeof before & { pace?: string; captionSize?: string };
  assert.equal(after.pace, 'fast'); assert.equal(after.captionSize, 'long'); assert.equal('pace' in applyBrief(before, brief({ pacing: 'normal' }), 'ai'), false);
  const steps = [1, 1.05, 1.1, 1.15, 1.2]; assert.equal(pacedSpeed(1, 'fast', steps), 1.1); assert.equal(pacedSpeed(1.15, 'fast', steps), 1.2); assert.equal(pacedSpeed(1.15, undefined, steps), 1.15);
  const b = brief({ postCaption: 'short' }, 'postCaption'); assert.equal(testMissed(b, checkCaption(b, 'Short one. #dental #kerala')), false); assert.equal(testMissed(b, checkCaption(b, 'x'.repeat(400))), true);
});
test('endings and counted lists are read from the script in both languages', () => {
  assert.equal(endingOf(['Brush softly.', 'Save this for later.']), 'save'); assert.equal(endingOf(['ഇത് ആവശ്യമുള്ളവർക്ക് ഷെയർ ചെയ്യൂ']), 'send'); assert.equal(endingOf(['കൂടുതൽ അറിയാൻ ഫോളോ ചെയ്യൂ']), 'follow');
  assert.equal(endingOf(['നിങ്ങൾക്ക് ഇങ്ങനെ ഉണ്ടോ?']), 'question'); assert.equal(endingOf(['Brush twice.']), null);
  assert.equal(countedPoints(['ഒന്ന്, പതുക്കെ തേക്കുക', 'രണ്ട്, രാത്രി തേക്കുക']), 2);
  const list = brief({ structure: 'list' }, 'structure'); assert.equal(testMissed(list, checkScript(list, { lines: ['Three things.', '1. Soft brush', '2. Two minutes'] })), false); assert.equal(testMissed(list, checkScript(list, { lines: ['Brush softly.'] })), true);
});
test('what a published reel was like: facts only, and its language from what was said', () => {
  const words = 'പല്ല് തേക്കുമ്പോൾ ചോര വരുന്നത് എന്തുകൊണ്ട് brush softly every day. ഇത് സേവ് ചെയ്യൂ.'.split(' ').map((text, n) => ({ text, start: n * 0.5, end: n * 0.5 + 0.4 }));
  const facts = reelFacts({ name: 'Gums', postedAt: '2026-12-01T10:00:00Z', instagramPost: { mediaId: 'm1', status: 'published', trial: true }, transcript: { words } }, { finalSeconds: 31.6, options: { hybrid: { broll: { on: true, cardShare: 0.5 }, talking: { on: true } } }, package: { caption: 'Hello #a' } })!;
  assert.equal(facts.language, 'ml'); assert.equal(facts.mode, 'ai'); assert.equal(facts.seconds, 32); assert.equal(facts.pictureShare, 'half'); assert.equal(facts.ending, 'save'); assert.equal(facts.captionLength, 5); assert.equal(facts.trial, true);
  assert.ok(!JSON.stringify(facts).includes('തേക്കുമ്പോൾ')); assert.equal(reelFacts({ instagramPost: {} }, null), null);
  assert.equal(spokenIn('Drink water before every meal and walk for ten minutes after it, every single day.'), 'en'); assert.equal(spokenIn('short'), null); assert.deepEqual(spokenLanguages([facts, { ...facts, language: null }]), { ml: 1 });
  assert.deepEqual(spokenLines([{ text: 'One.' }, { text: 'Two' }, { text: 'three.' }]), ['One.', 'Two three.']);
});
test('questions to the mentor go to whoever runs the week', () => {
  assert.equal(mentorAddress({}, () => { throw new Error('no file'); }), 'http://127.0.0.1:3093'); assert.equal(mentorAddress({}, () => '{"weekly":"growth"}'), 'http://127.0.0.1:3095');
  assert.equal(mentorAddress({}, () => '{"weekly":"legacy"}'), 'http://127.0.0.1:3093'); assert.equal(mentorAddress({ MENTOR_URL: 'http://127.0.0.1:4100/' }, () => '{"weekly":"growth"}'), 'http://127.0.0.1:4100');
});
test('a test run cannot reach the live apps or the internet', async () => {
  for (const url of ['http://127.0.0.1:3001/', 'http://127.0.0.1:3093/', 'http://localhost:3095/', 'https://practireels.srshti.co.in/']) await assert.rejects(fetch(url), (error: Error) => /Test stopped/.test(String((error as Error & { cause?: Error }).cause?.message ?? error.message)));
});

test('a filmed brief made with the AI face: filming directions and the test go, the words and the review stay', () => {
  const filmed = readBrief({ version: 1, director: { version: 1, revision: 2, review: true, template: 'doctor' }, experimentId: 'e1', variantId: 'e1:b', tests: 'format', personChecks: true, controls: { format: 'film', hook: 'ഒരു ചോദ്യം?', delivery: 'Calm', shotList: ['Chair'], openingVisual: 'speaker', firstVisual: 'A toy', brollCues: ['Mirror'], seconds: 35 } })!;
  assert.match(answerBrief(filmed, 'ai').hold!, /not possible|cannot do/);
  const ai = briefWithoutFilming(filmed); assert.equal(answerBrief(ai, 'ai').hold, undefined); assert.equal(ai.tests, undefined); assert.equal(ai.experimentId, undefined);
  assert.equal(ai.director?.review, true); assert.deepEqual(ai.controls, { hook: 'ഒരു ചോദ്യം?', firstVisual: 'A toy', seconds: 35, brollCues: ['Mirror'] }); assert.equal(filmed.controls.format, 'film', 'the filmed brief is kept for "Film it myself instead"');
});
