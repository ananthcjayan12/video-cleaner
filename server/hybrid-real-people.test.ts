import assert from 'node:assert/strict';
import { test } from 'node:test';
import { enforceCreatorRules, hybridSwitchesFrom, timeHybridBeats, type HybridBeat } from './hybrid-reel.js';

// Doctor Files (owner, 2026-12-11): the voice-over names a real clinic; the creator uploaded its profile screenshot M1.
const text = ['Vaduvanchal', 'dental', 'care', 'had', 'only', '1047', 'followers', 'but', 'one', 'reel', 'got', '34', 'lakh', 'views', 'and', 'the', 'secret', 'was', 'simple', 'really'];
const words = text.map((t, i) => ({ id: `w${i}`, text: t, start: i * 0.5, end: i * 0.5 + 0.45 }));
const own = [{ id: 'M1', kind: 'image' as const, file: '/tmp/M1.png', name: 'IMG_0119.png', note: '' }];
const sw = { ...hybridSwitchesFrom({ talking: { on: false, count: 1 }, stick: { on: true, maxScenes: 3, hook: false } }), own };
const pic = (id: string, prompt = 'a happy patient', extra: Partial<HybridBeat> = {}): HybridBeat => ({ startWordId: id, kind: 'broll', mode: 'full', prompt, look: 'photo', ...extra });
const mine = (id: string): HybridBeat => ({ startWordId: id, kind: 'own', ownId: 'M1' });
const rules = (names: string[], noAi = false) => ({ noAi, names });

test('the creator\'s screenshot may come back every time the clinic is named (it was refused as "used too many times")', () => {
  const { errors } = timeHybridBeats([mine('w0'), pic('w3'), mine('w7'), pic('w10'), mine('w14'), pic('w17')], words, 10, sw);
  assert.deepEqual(errors.filter((e) => /too many/.test(e)), []);
});

test('an AI picture on a line about a real clinic is a rule break the director must fix', () => {
  const { errors } = timeHybridBeats([pic('w0', 'a dental team in Wayanad'), mine('w4'), pic('w8'), pic('w14')], words, 10, sw, rules(['Vaduvanchal Dental Care']));
  assert.ok(errors.some((e) => /seg-01.*Vaduvanchal Dental Care, a real person\/place/.test(e)), errors.join('\n'));
  assert.ok(!errors.some((e) => /seg-03.*real person/.test(e)));
  // The director's own flag counts too, even when the name is not in the words.
  const flagged = timeHybridBeats([mine('w0'), pic('w4', 'the doctor smiling', { realPerson: 'Dr Shamna' }), pic('w10')], words, 10, sw);
  assert.ok(flagged.errors.some((e) => /seg-02.*Dr Shamna/.test(e)), flagged.errors.join('\n'));
});

test('"no AI pictures": every broll beat and split picture is a rule break, and stick scenes may fill the reel', () => {
  const faces = { ...sw, talking: { ...sw.talking, on: true, count: 2 } };
  const { errors } = timeHybridBeats([mine('w0'), pic('w4'), { startWordId: 'w8', kind: 'talking', mode: 'split', prompt: 'x', look: 'photo' }, { startWordId: 'w11', kind: 'stick' }, { startWordId: 'w14', kind: 'stick' }, { startWordId: 'w16', kind: 'stick' }, { startWordId: 'w18', kind: 'talking' }],
    words, 10, faces, rules([], true));
  assert.ok(errors.some((e) => /seg-02.*NO AI pictures/.test(e)));
  assert.ok(errors.some((e) => /seg-03.*NO AI pictures/.test(e)));
  assert.ok(!errors.some((e) => /stick beats/.test(e)), errors.join('\n'));
  assert.ok(!errors.some((e) => /must be mode "split"/.test(e)));
});

test('after the director, code replaces whatever AI picture is left where it may not be', () => {
  const { segments } = timeHybridBeats([mine('w0'), pic('w3', 'a smiling dentist at Vaduvanchal'), pic('w8'), { startWordId: 'w12', kind: 'talking', mode: 'split', prompt: 'the clinic front', look: 'photo', realPerson: 'Vaduvanchal Dental Care' }, pic('w15')],
    words, 10, { ...sw, talking: { ...sw.talking, on: true } });
  const fixes = enforceCreatorRules(segments, words, sw, rules(['Vaduvanchal Dental Care']));
  assert.equal(fixes.length, 2, fixes.join('\n'));
  assert.equal(segments[1].kind, 'own'); assert.equal(segments[1].ownId, 'M1'); assert.equal(segments[1].prompt, undefined);
  assert.equal(segments[2].kind, 'broll'); // an ordinary picture stays
  assert.equal(segments[3].mode, undefined); assert.equal(segments[3].prompt, undefined); // face alone
  // "No AI pictures" with nothing of the creator's: stick scenes instead.
  const bare = timeHybridBeats([pic('w0'), pic('w5'), pic('w10')], words, 10, { ...sw, own: [] }).segments;
  enforceCreatorRules(bare, words, { ...sw, own: [] }, rules([], true));
  assert.deepEqual(bare.map((seg) => seg.kind), ['stick', 'stick', 'stick']);
  assert.ok(bare.every((seg) => !seg.prompt));
});
