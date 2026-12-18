import assert from 'node:assert/strict';
import { test } from 'node:test';
import { enforceCreatorRules, fakeSocialPost, hybridSwitchesFrom, NO_PEOPLE_HERE, ownAbout, timeHybridBeats, type HybridBeat, type OwnMedia } from './hybrid-reel.js';

// Doctor Files (owner, 2026-12-11/12): the voice-over names a real clinic; the creator uploaded its profile screenshot M1.
const text = ['Vaduvanchal', 'dental', 'care', 'had', 'only', '1047', 'followers', 'in', 'Wayanad', 'but', 'one', 'reel', 'got', '34', 'lakh', 'views', 'and', 'the', 'secret', 'was'];
const words = text.map((t, i) => ({ id: `w${i}`, text: t, start: i * 0.5, end: i * 0.5 + 0.45 }));
const own: OwnMedia[] = [
  { id: 'M1', kind: 'image', file: '/tmp/M1.png', name: 'IMG_0119.png', note: '', shows: 'Instagram profile of vaduvanchal_dentalcare, 1,047 followers' },
  { id: 'M2-1', kind: 'video', file: '/tmp/M2-1.mp4', name: 'clinic.mov (0.0-3.0 s)', note: '', seconds: 3, shows: 'the clinic reception', parent: 'M2' },
  { id: 'M2-2', kind: 'video', file: '/tmp/M2-2.mp4', name: 'clinic.mov (5.0-9.0 s)', note: '', seconds: 4, shows: 'a patient smiling in the chair', parent: 'M2' },
];
const sw = { ...hybridSwitchesFrom({ talking: { on: false, count: 1 }, stick: { on: true, maxScenes: 3, hook: false } }), own };
const pic = (id: string, prompt = 'a happy patient', extra: Partial<HybridBeat> = {}): HybridBeat => ({ startWordId: id, kind: 'broll', mode: 'full', prompt, look: 'photo', ...extra });
const mine = (id: string, ownId = 'M1'): HybridBeat => ({ startWordId: id, kind: 'own', ownId });
const clinic = { names: ['Vaduvanchal Dental Care'] };

test('own photos and clip pieces may come back as often as they fit; one piece of each clip is enough', () => {
  const { errors } = timeHybridBeats([mine('w0'), pic('w3'), mine('w7'), mine('w10', 'M2-2'), mine('w14'), mine('w17', 'M2-2')], words, 10, sw);
  assert.deepEqual(errors.filter((e) => /too many|not used|no piece/.test(e)), [], errors.join('\n'));
  const none = timeHybridBeats([mine('w0'), pic('w5'), pic('w10')], words, 10, sw).errors;
  assert.ok(none.some((e) => /no piece of the creator's clip M2/.test(e)), none.join('\n'));
});

test('the upload that shows a named clinic is found by what Gemini saw in it', () => {
  assert.equal(ownAbout('Vaduvanchal Dental Care', own)?.id, 'M1');
  assert.equal(ownAbout('Dr Archana Anand', own), undefined);
});

test('an AI picture on a line about a named clinic must be the creator\'s upload of it; places and other lines keep AI pictures', () => {
  const { errors } = timeHybridBeats([pic('w0', 'a dental team'), mine('w4'), pic('w8', 'misty hills of Wayanad'), mine('w12', 'M2-1'), pic('w16')], words, 10, sw, clinic);
  assert.ok(errors.some((e) => /seg-01.*show M1/.test(e)), errors.join('\n'));
  assert.ok(!errors.some((e) => /seg-0[35]/.test(e)), errors.join('\n'));
});

test('with no upload of them, a picture there must not name them (it is drawn without people)', () => {
  const noUpload = { ...sw, own: own.filter((m) => m.kind === 'video') };
  const { errors } = timeHybridBeats([pic('w0', 'the Vaduvanchal clinic front'), mine('w8', 'M2-1'), pic('w12')], words, 10, noUpload, clinic);
  assert.ok(errors.some((e) => /seg-01.*prompt names Vaduvanchal/.test(e)), errors.join('\n'));
  const fine = timeHybridBeats([pic('w0', 'a phone on a desk'), mine('w8', 'M2-1'), pic('w12')], words, 10, noUpload, clinic).errors;
  assert.ok(!fine.some((e) => /Vaduvanchal/.test(e)), fine.join('\n'));
});

test('after the director, code keeps real people off AI pictures and leaves the rest alone', () => {
  const faces = { ...sw, talking: { ...sw.talking, on: true } };
  const { segments } = timeHybridBeats([pic('w0', 'a smiling dentist'), pic('w4'), mine('w8', 'M2-1'), { startWordId: 'w12', kind: 'talking', mode: 'split', prompt: 'the Vaduvanchal clinic front', look: 'photo', realPerson: 'Vaduvanchal Dental Care' }, pic('w15')], words, 10, faces);
  const fixes = enforceCreatorRules(segments, words, faces, clinic);
  assert.equal(fixes.length, 2, fixes.join('\n'));
  assert.equal(segments[0].kind, 'own'); assert.equal(segments[0].ownId, 'M1'); assert.equal(segments[0].prompt, undefined);
  assert.equal(segments[1].kind, 'broll'); // another line: its AI picture stays
  assert.equal(segments[3].mode, undefined); assert.equal(segments[3].prompt, undefined); // face alone: its picture named the clinic
  // No upload of them: the picture stays, drawn with no people and no names.
  const bare = timeHybridBeats([pic('w0', 'a dental chair'), pic('w5'), pic('w10')], words, 10, { ...sw, own: [] }).segments;
  enforceCreatorRules(bare, words, { ...sw, own: [] }, clinic);
  assert.equal(bare[0].kind, 'broll'); assert.ok(bare[0].prompt?.includes(NO_PEOPLE_HERE));
  assert.ok(!bare[1].prompt?.includes(NO_PEOPLE_HERE));
});

// Owner, 2026-12-18: Pooja's root canal reel opened on an AI "Instagram comments" screenshot from a made-up "@anu_kottayam".
test('a picture that makes up someone\'s @handle goes back to the director, and code replaces it if it stays', () => {
  const fake = "Real-looking screenshot of the latest Instagram comments sheet. One comment from anonymous user '@anu_kottayam' with a plain grey avatar.";
  assert.ok(fakeSocialPost(fake));
  assert.ok(fakeSocialPost('a phone showing the profile of a made-up clinic @smile.clinic'));
  // Keyword-comment demos, login screens, stats, emails and door handles stay allowed.
  for (const fine of ["Instagram comments sheet with many comments saying 'PDF'", "Instagram login screen, username field filled 'kochi_silks_official'", 'Reel insights: 12 comments, 40 shares', 'an email to clinic@example.com', 'a hand on the door handle'])
    assert.ok(!fakeSocialPost(fine), fine);
  const { segments, errors } = timeHybridBeats([pic('w0', fake, { look: 'screenshot' }), pic('w4'), pic('w8'), pic('w12'), pic('w16')], words, 10, { ...sw, own: [] });
  assert.ok(errors.some((e) => /makes up someone's social post/.test(e)), errors.join('\n'));
  const fixes = enforceCreatorRules(segments, words, { ...sw, own: [] }, { names: [] });
  assert.equal(fixes.length, 1, fixes.join('\n'));
  assert.equal(segments[0].look, 'photo'); assert.ok(!segments[0].prompt?.includes('@'));
  assert.match(segments[0].prompt ?? '', /no comments, no names and no usernames/);
  assert.equal(segments[1].prompt, 'a happy patient');
});
