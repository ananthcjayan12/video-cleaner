import assert from 'node:assert/strict';
import test from 'node:test';
import { buildReel, direction, lineGap, parseMiniScript, plainText, miniFixPrompt, planProblems, redrawn, speakersOf, spokenText, wordsOfLines, type MiniatureCast, type MiniPlan, type Place } from './miniature.js';

const cast: MiniatureCast = {
  accounts: { clinic: { doctors: ['pooja'], signoff: 'Dr. Pooja' }, other: { doctors: ['bastin'], signoff: 'Roots' } },
  members: {
    pooja: { name: 'Pooja', kind: 'doctor', label: 'Dr. POOJA', color: '#0ff', base: 'p.png', look: '', voice: { eleven: 'x' }, minPitch: 175, poses: { p4: 'smile', stare: 'stare' } },
    bastin: { name: 'Bastin', kind: 'doctor', label: 'Dr. BASTIN', color: '#ff0', base: 'b.png', look: '', voice: { eleven: 'y' }, poses: { b1: 'smile' } },
    nikhil: { name: 'Nikhil', kind: 'friend', label: 'NIKHIL', color: '#fc0', base: 'n.png', look: '', voice: { gemini: 'z' }, poses: {} },
  },
  sets: { s1: { file: 's1.jpg', kind: 'stage', what: 'room' } },
};
const TABLE = `| No. | Who | Line | How | What we see | Big words |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Nikhil | Doctor, veneer മാറ്റാം! | Proud | phone | VENEER |
| 2 | Dr. Pooja | ഇല്ല. | Dry, amused | tea | ഇല്ല |
| 3 | Dr. Pooja | (silent look) | Blank | stares | ... |
| 4 | Dr. Pooja | സംശയമുണ്ടോ? DM ചെയ്യ്. | Warm, to camera | smile | DM |`;
const lines = parseMiniScript(TABLE);
const place: Place[] = [{ i: 0, who: 'Nikhil', start: 0, end: 2 }, { i: 1, who: 'Pooja', start: 2.1, end: 2.8 }, { i: 2, who: 'Pooja', start: 2.8, end: 4, silent: true }, { i: 3, who: 'Pooja', start: 4, end: 6 }];
const words = wordsOfLines(lines, place, []);
const shot = (at: string, kind: 'stage' | 'cutaway' | 'close' | 'stare', pose: string, extra = {}) => ({ at, kind, into: 'cut' as const, picture: kind === 'close' ? '' : 's1', actors: pose ? [{ pose, side: 'center' as const, shake: false }] : [], big: [], props: [], zoomAt: '', ...extra });
const plan = (): MiniPlan => ({ newPoses: [{ id: 'n1', cast: 'nikhil', what: 'proud', who: '' }], newPictures: [{ id: 'x1', kind: 'cutaway', what: 'tooth' }], sounds: [{ name: 'hit', at: '1.0' }, { name: 'ding', at: '2.0' }], music: null, cover: { headline: 'A', picture: 's1', left: 'n1', right: 'p4' },
  shots: [shot('0.0', 'stage', 'n1', { big: [{ text: 'VENEER 💬', at: '0.1', until: '', spot: 'top', color: 'yellow', slam: true }] }), shot('1.0', 'close', 'p4'), shot('2.0', 'stare', 'stare'), shot('3.0', 'stage', 'p4')] });
const facts = { words, lines, place, duration: 6.6, cast, speakers: ['nikhil', 'pooja'] };

test('a script table and "Name (how): line" text read the same', () => {
  assert.equal(lines.length, 4); assert.equal(lines[1].who, 'Pooja'); assert.equal(lines[2].silent, true); assert.equal(lines[3].big, 'DM');
  const plain = parseMiniScript('Nikhil (proud): Doctor, veneer മാറ്റാം!\nDr. Pooja: ഇല്ല.\n\nPooja: (silent look)');
  assert.deepEqual(plain.map((l) => [l.who, l.text, l.how, Boolean(l.silent)]), [['Nikhil', 'Doctor, veneer മാറ്റാം!', 'proud', false], ['Pooja', 'ഇല്ല.', '', false], ['Pooja', '(silent look)', '', true]]);
});
test('words that make the clone speak like a man are never sent to the voice', () => {
  assert.equal(direction('Dry, amused'), 'amused'); assert.equal(direction('Short, deadpan'), 'amused, gentle'); assert.equal(direction('Warm, to camera'), 'warm');
  assert.equal(spokenText('Doctor-േ, "veneer" — നോക്ക്'), 'ഡോക്ടറേ, veneer, നോക്ക്');
});
test('a character of another account, or an unknown name, is refused', () => {
  assert.deepEqual(speakersOf(lines, cast, 'clinic').speakers, ['nikhil', 'pooja']); assert.throws(() => speakersOf(lines, cast, 'other'), /another account/);
  assert.throws(() => speakersOf(parseMiniScript('Ravi: hi'), cast, 'clinic'), /no character called Ravi/);
});
test('every word stays inside its own line, also when the aligner is wrong', () => {
  const odd = wordsOfLines(lines, place, [{ text: 'a', start: 5, end: 5.2 }, { text: 'b', start: 0.4, end: 9 }]);
  for (const word of odd) { const at = place.find((q) => q.i === word.line)!; assert.ok(word.start >= at.start && word.start <= at.end && word.end > word.start && word.end <= at.end + 0.06, JSON.stringify(word)); }
  assert.equal(odd.length, lines.filter((l) => !l.silent).flatMap((l) => l.text.split(/\s+/)).length); assert.equal(lineGap(lines, 0), 0); assert.ok(lineGap(lines, 1) < 0.1);
});
test('a good plan passes; wrong ones say what is wrong', () => {
  assert.deepEqual(planProblems(plan(), facts), []); const bad = plan(); bad.newPoses.push({ id: 'p9', cast: 'pooja', what: '', who: '' }); bad.shots[1].actors[0].pose = 'nobody'; bad.shots.splice(2, 1);
  const wrong = planProblems(bad, facts).join('\n'); assert.match(wrong, /doctor only has the listed poses/); assert.match(wrong, /unknown pose "nobody"/); assert.match(wrong, /SILENT LOOK/);
});
test('a stamp in the last shot makes room for the sign-off', () => {
  const last = plan(); last.shots[3].props = [{ kind: 'stamp', at: '3.0', spot: 'low', text: 'CHECK', to: '', toAt: '', good: true, items: [] }];
  const end = buildReel(last, { ...facts, levels: [], signoff: 'Dr. Pooja' }).shots[3]; assert.ok(!end.props.some((p) => p.kind === 'stamp')); assert.ok(end.props.some((p) => p.text === 'Dr. Pooja'));
});
test('a close-up at the end carries the sign-off above the head', () => {
  const last = plan(); last.shots[3] = shot('3.0', 'close', 'p4', { big: [{ text: 'DM', at: '3.0', until: '', spot: 'bottom', color: 'white', slam: false }] });
  assert.ok(buildReel(last, { ...facts, levels: [], signoff: 'Roots' }).shots[3].props.some((p) => p.text === 'Roots' && Number(p.y) < 300));
});
test('the built reel: order, name tags once, DM bubble, silence kept quiet, mouths by speaker', () => {
  const reel = buildReel(plan(), { ...facts, levels: Array(198).fill(0.5), signoff: 'Dr. Pooja' });
  assert.equal(reel.shots.length, 4); assert.ok(reel.shots.every((s, i) => !i || s.at > reel.shots[i - 1].at)); assert.equal(reel.shots[0].big[0].text, 'VENEER'); assert.equal(plainText('DM FOR/ALIGNERS 💬'), 'DM FOR/ALIGNERS'); assert.equal(plainText('നാണക്കേടാ/Doctor-േ!'), 'നാണക്കേടാ/ഡോക്ടറേ!');
  const tags = reel.shots.flatMap((s) => s.props).filter((p) => p.kind === 'tag').map((p) => p.text); assert.deepEqual(tags, ['NIKHIL', 'Dr. Pooja']); assert.ok(reel.shots[3].props.some((p) => p.kind === 'chat')); assert.equal(reel.shots[2].big[0].text, '...');
  assert.ok(!reel.sfx.some((s) => s.name === 'ding')); assert.ok(reel.voices.Nikhil[30] > 0 && reel.voices.Pooja[30] === 0 && reel.voices.Pooja[150] > 0 && reel.voices.Nikhil[150] === 0);
  assert.deepEqual(reel.cutouts.sort(), ['n1', 'p4', 'stare']);
});

test('a note changes the last plan; only pictures with a new description are drawn again', () => {
  const made = (poses: Array<[string, string]>, pictures: Array<[string, string]>) => ({ newPoses: poses.map(([id, what]) => ({ id, what })), newPictures: pictures.map(([id, what]) => ({ id, what })) }) as never;
  const last = made([['grin', 'grins']], [['n1', 'a cake'], ['n2', 'a tooth']]);
  assert.deepEqual(redrawn(last, made([['grin', 'grins, big head']], [['n1', 'a cake'], ['n3', 'a chair']])), ['grin']);
  const prompt = miniFixPrompt('RULES', { note: 'Amal looks different', plan: last }); assert.ok(prompt.startsWith('RULES') && prompt.includes('Amal looks different') && prompt.includes('a cake'));
});
