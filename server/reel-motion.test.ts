import { test } from 'node:test';
import assert from 'node:assert/strict';
import { animatedFor, buildMotionPrompt, motionStates, pdfWindow, timeTheMotion, validateMotionPlan } from './reel-motion.js';
import { followAskLast } from './auto-reel.js';
import type { Word } from './project-store.js';

// 60 words, one every 0.5 s, all kept in one range: edited time = source time.
const words: Word[] = Array.from({ length: 60 }, (_, i) => ({ id: `w${i}`, text: `word${i}`, start: i * 0.5, end: i * 0.5 + 0.4 }));
const ranges = [{ words: [0, 59] as [number, number], start: 0, end: 30 }];
const ids = new Set(words.map((word) => word.id));

test('a sloppy AI plan is cleaned: unknown words, sounds, kinds and long texts are dropped or fixed', () => {
  const plan = validateMotionPlan({
    hook: { tag: 'dental tips', line: '  പല്ല്   Clean ചെയ്താൽ ', ribbon: 'Enamel പോകുമോ?', emoji: '🦷', sfx: 'not-a-sound' },
    graphics: [
      { kind: 'mythfact', wordId: 'w10', factWordId: 'w14', myth: 'Cleaning damages enamel', fact: 'No damage at all', sfx: '' },
      { kind: 'counter', wordId: 'w20', value: 12, from: 0, label: 'MONTHS', sub: '6-12 months', sfx: 'ui-chime' },
      { kind: 'checklist', wordId: 'w30', title: 'Remember', items: [{ text: 'One', wordId: 'w31' }], sfx: '' }, // one item: dropped
      { kind: 'chart', wordId: 'w40', sfx: '' }, // unknown kind: dropped
      { kind: 'counter', wordId: 'nope', value: 3, sfx: '' }, // unknown word: dropped
    ],
    punches: [{ wordId: 'w10', text: '6 MONTHS', emotion: 'shock', sfx: 'impacts-impact-hit-2' }, { wordId: 'nope', text: 'X', emotion: 'joy', sfx: '' }],
    kicks: [{ wordId: 'w20', emotion: 'made-up', sfx: 'nope' }],
    cta: { wordId: '', keyword: '', line: '', sfx: '' },
    transitions: [{ sceneId: 's1', kind: 'split', title: '' }, { sceneId: 's2', kind: 'spin' }],
  }, ids, ['s1', 's2']);
  assert.deepEqual(plan.hook, { tag: 'DENTAL TIPS', line: 'പല്ല് Clean ചെയ്താൽ', ribbon: 'Enamel പോകുമോ?', emoji: '🦷', sfx: 'impacts-deep-hit-2' });
  assert.deepEqual(plan.graphics.map((g) => g.kind), ['mythfact', 'counter']);
  assert.deepEqual(plan.punches.map((p) => p.wordId), ['w10']);
  assert.equal(plan.kicks[0].emotion, 'emphasis');
  assert.equal(plan.cta, undefined);
  // A split screen needs a title; an unknown kind falls back to the rotation.
  assert.deepEqual(plan.transitions, [{ sceneId: 's1', kind: 'slide' }, { sceneId: 's2', kind: 'slide' }]);
});

test('timing keeps graphics off pictures and apart, shows the doctor name strip once (no badge), and never repeats a sound', () => {
  const plan = validateMotionPlan({
    hook: { tag: 'TIPS', line: 'Hook', ribbon: '', emoji: '', sfx: 'impacts-deep-hit-2' },
    graphics: [
      { kind: 'mythfact', wordId: 'w8', factWordId: 'w12', myth: 'Myth', fact: 'Fact', sfx: 'ui-ui-sound-3' },          // 4 s, fact at 6 s
      { kind: 'counter', wordId: 'w14', value: 12, from: 0, label: 'MONTHS', sub: 'x', sfx: 'ui-chime' },               // 7 s: overlaps the myth card
      { kind: 'checklist', wordId: 'w34', title: 'List', items: [{ text: 'a', wordId: 'w35' }, { text: 'b', wordId: 'w37' }], sfx: 'ui-chime' }, // 17 s
    ],
    punches: [{ wordId: 'w20', text: 'UNDER PICTURE', emotion: 'shock', sfx: 'impacts-impact-hit' }, { wordId: 'w46', text: 'ONE', emotion: 'emphasis', sfx: 'ui-pop-sound' }],
    kicks: [{ wordId: 'w47', emotion: 'emphasis', sfx: 'ui-pop-sound' }, { wordId: 'w50', emotion: 'emphasis', sfx: 'ui-pop-sound' }],
    cta: { wordId: 'w58', keyword: 'CLEAN', line: 'Free PDF', sfx: 'ui-success' },
    transitions: [{ sceneId: 'b1', kind: 'flash' }],
  }, ids, ['b1']);
  const timed = timeTheMotion(plan, words, ranges, [{ id: 'b1', start: 9.5, end: 12, image: '/x.png' }], 30, { watermark: true, doctor: { name: 'Dr. Athira', role: 'Eye & ENT', clinic: 'Nethra Sanjeevani', icon: 'eye' } });
  const shown = timed.graphics.filter((g) => g.kind !== 'doctor');
  assert.deepEqual(shown.map((g) => [g.kind, g.start]), [['headline', 0.1], ['mythfact', 4], ['checklist', 17], ['punch', 23], ['comment', 27.5]]);
  assert.equal(shown.find((g) => g.kind === 'mythfact')!.end, 8.4); // fact at 2 s + 2.4 s to read it
  assert.deepEqual(shown.find((g) => g.kind === 'checklist')!.itemAt, [0.5, 1.5]);
  assert.deepEqual(timed.kicks, [23, 25]); // w47 (23.5 s) is too close to the punch at 23 s
  assert.equal(timed.transitions.b1, 'flash');
  // No badge any more (owner, 2026-12-19); the name strip shows once after the opening, off the picture, captions aside.
  assert.ok(!timed.graphics.some((g) => g.kind === 'watermark'));
  const strip = timed.graphics.filter((g) => g.kind === 'doctor');
  assert.equal(strip.length, 1);
  assert.ok(strip[0].start >= 3 && strip[0].end <= 9.5 - 0.15, `${strip[0].start}-${strip[0].end}`);
  assert.equal(strip[0].name, 'Dr. Athira');
  assert.ok(timed.noCaptions?.some(([a, b]) => a === strip[0].start && b === strip[0].end));
  for (let i = 1; i < timed.sounds.length; i++) {
    assert.notEqual(timed.sounds[i].sfx, timed.sounds[i - 1].sfx);
    assert.ok(timed.sounds[i].at - timed.sounds[i - 1].at >= 0.45);
  }
});

test('a myth card right before a picture still fits, with its fact shown in time', () => {
  // Myth raised at 9.75 s, fact said at 20 s, a picture at 13.05 s (the case from the first real reel).
  const plan = validateMotionPlan({ graphics: [{ kind: 'mythfact', wordId: 'w20', factWordId: 'w40', myth: 'M', fact: 'F', sfx: '' },
    { kind: 'counter', wordId: 'w36', value: 6, label: 'MONTHS', sub: '', sfx: '' }] }, ids, ['b1', 'b2']);
  const timed = timeTheMotion(plan, words, ranges, [{ id: 'b1', start: 13.05, end: 15.6 }, { id: 'b2', start: 19.9, end: 22 }], 30);
  const myth = timed.graphics.find((g) => g.kind === 'mythfact')!;
  assert.equal(myth.end, 12.85);
  assert.ok(Number(myth.factAt) <= 12.85 - 10 - 1.6 + 1e-9);
  assert.equal(timed.graphics.find((g) => g.kind === 'counter')?.end, 19.7); // 1.7 s before the next picture: still shown
});

test('a split-screen picture becomes a graphic that carries its picture file', () => {
  const plan = validateMotionPlan({ transitions: [{ sceneId: 'b1', kind: 'split', title: 'How it works' }] }, ids, ['b1']);
  const timed = timeTheMotion(plan, words, ranges, [{ id: 'b1', start: 5, end: 8, image: '/pic.png' }], 30);
  assert.deepEqual(timed.graphics, [{ kind: 'split', start: 5, end: 8, title: 'How it works', pictureFile: '/pic.png' }]);
  assert.equal(timed.transitions.b1, 'split');
});

test('the motion layer is drawn once per distinct look', () => {
  const graphics = [{ kind: 'punch' as const, start: 1, end: 3, text: 'X' }];
  const { times, runs, totalFrames } = motionStates(graphics, 4);
  // blank + animated-in frames + one held look + fading-out frames (2.833-2.967 s)
  assert.equal(times.length, 1 + Math.round(animatedFor(graphics[0]) * 30) + 1 + 5);
  assert.equal(runs.reduce((sum, run) => sum + run.frames, 0), totalFrames);
});

test('a PDF stretch and the caricature clip are kept only when the clinic has them', () => {
  const extras = { freebies: [{ keyword: 'CLEAN', title: 'After-Care Cards', about: '' }], mascots: [{ id: 'simple_nod', useWhen: '' }, { id: 'storybook', useWhen: '' }] };
  const raw = { pdf: { keyword: 'clean', wordId: 'w40', endWordId: 'w49' }, cta: { wordId: 'w52', keyword: 'CLEAN', line: 'Guide', sfx: '', mascot: 'storybook' } };
  const plan = validateMotionPlan(raw, ids, [], extras);
  assert.deepEqual(plan.pdf, { keyword: 'CLEAN', wordId: 'w40', endWordId: 'w49' });
  assert.equal(plan.cta?.mascot, 'storybook');
  assert.equal(validateMotionPlan({ ...raw, cta: { ...raw.cta, mascot: 'dance' } }, ids, [], extras).cta?.mascot, 'simple_nod');
  const none = validateMotionPlan(raw, ids, []);
  assert.equal(none.pdf, undefined); assert.equal(none.cta?.mascot, undefined);
});

// A closing like reel IMG_9601: talk (w0-w39), her follow line (w40-w44), then the PDF (w45-w54) and its ask (w55-w59).
const closingTexts: Record<number, string> = { 39: 'ചെയ്യാം.', 40: 'അപ്പൊ', 41: 'നമ്മൾ', 42: 'ഒന്ന്', 43: 'ഫോളോ', 44: 'ചെയ്തേക്കണേ.', 54: 'ആക്കിയിട്ടുണ്ട്.', 55: 'സോ', 57: 'ക്ലീൻ', 58: 'കമന്റ്', 59: 'മതി.' };
const closing: Word[] = words.map((word, i) => ({ ...word, text: closingTexts[i] ?? word.text }));

test('the edit moves her follow line to the end when she recorded it before the closing ask', () => {
  assert.deepEqual(followAskLast(closing, [[0, 59]]), [[0, 39], [45, 59], [40, 44]]);
  assert.deepEqual(followAskLast(closing, [[0, 39], [45, 59]]), [[0, 39], [45, 59]]); // follow line cut: nothing to move
  // The cleaner's cuts between neighbouring ranges stay (no merging): [10,20] and [21,39] remain two ranges.
  assert.deepEqual(followAskLast(closing, [[0, 9], [10, 20], [21, 42], [43, 59]]), [[0, 9], [10, 20], [21, 39], [45, 59], [40, 42], [43, 44]]);
  const alreadyLast = closing.map((word, i) => ({ ...word, text: i === 59 ? 'ചെയ്തേക്കണേ.' : i === 58 ? 'ഫോളോ' : i === 43 ? 'word43' : word.text }));
  assert.deepEqual(followAskLast(alreadyLast, [[0, 59]]), [[0, 59]]);
  const early = closing.map((word, i) => ({ ...word, text: i === 5 ? 'follow.' : i === 43 ? 'word43' : word.text })); // in the first half: stays
  assert.deepEqual(followAskLast(early, [[0, 59]]), [[0, 59]]);
});

test('with a saved clinic ending her own follow line is cut out (wherever it is in the closing part)', () => {
  assert.deepEqual(followAskLast(closing, [[0, 59]], 'drop'), [[0, 39], [45, 59]]);
  const alreadyLast = closing.map((word, i) => ({ ...word, text: i === 59 ? 'ചെയ്തേക്കണേ.' : i === 58 ? 'ഫോളോ' : i === 43 ? 'word43' : word.text }));
  assert.deepEqual(followAskLast(alreadyLast, [[0, 59]], 'drop'), [[0, 54]]);
  const early = closing.map((word, i) => ({ ...word, text: i === 5 ? 'follow.' : i === 43 ? 'word43' : word.text })); // in the first half: stays
  assert.deepEqual(followAskLast(early, [[0, 59]], 'drop'), [[0, 59]]);
});

test('ending: the PDF runs through her ask for it, then the caricature plays over her closing follow line with nothing over it', () => {
  // Play order after followAskLast: [0-39] 0-19.95 s, [45-59] 22.5-29.95 s, [40-44] 20-22.45 s (edited 29.85 s).
  const played = [{ words: [0, 39] as [number, number], start: 0, end: 19.95 }, { words: [45, 59] as [number, number], start: 22.5, end: 29.95 }, { words: [40, 44] as [number, number], start: 20, end: 22.45 }];
  const duration = 29.85;
  const extras = { freebies: [{ keyword: 'CLEAN', title: 'T', about: '' }], mascots: [{ id: 'simple_nod', useWhen: '' }, { id: 'storybook', useWhen: '' }] };
  const plan = validateMotionPlan({ pdf: { keyword: 'CLEAN', wordId: 'w45', endWordId: 'w54' }, cta: { wordId: 'w55', keyword: 'CLEAN', line: 'Guide', sfx: '', mascot: 'storybook' },
    punches: [{ wordId: 'w43', text: 'FOLLOW', emotion: 'joy', sfx: '' }] }, ids, [], extras);
  const pdf = pdfWindow(plan, closing, played, duration)!;
  assert.equal(pdf.start, 19.85);
  assert.equal(pdf.end, 27.3); // through the ask, up to the follow line (27.4 s)
  const timed = timeTheMotion(plan, closing, played, [{ id: 'pdf', start: pdf.start, end: pdf.end, video: '/clean.mp4' }], duration, { watermark: true });
  assert.deepEqual(timed.mascot, { id: 'storybook', start: 27.3, end: duration });
  assert.deepEqual(timed.graphics.filter((g) => g.end > pdf.start && g.start < duration), []); // nothing over the PDF or the caricature
  // Without a follow line there is no caricature.
  assert.equal(timeTheMotion(plan, words, ranges, [], 30).mascot, undefined);
});

test('without a PDF the comment card shows over her and ends where the caricature starts', () => {
  const played = [{ words: [0, 39] as [number, number], start: 0, end: 19.95 }, { words: [45, 59] as [number, number], start: 22.5, end: 29.95 }, { words: [40, 44] as [number, number], start: 20, end: 22.45 }];
  const plan = validateMotionPlan({ cta: { wordId: 'w55', keyword: 'CLEAN', line: 'Guide', sfx: '', mascot: 'simple_nod' } }, ids, [], { mascots: [{ id: 'simple_nod', useWhen: '' }] });
  const timed = timeTheMotion(plan, closing, played, [], 29.85);
  const comment = timed.graphics.find((g) => g.kind === 'comment')!;
  assert.equal(comment.end, timed.mascot!.start);
});

test('hybrid reels: nothing over stick scenes, only big words on the AI face, focus only on full pictures, captions off where needed', () => {
  const hybrid = [
    { id: 's1', kind: 'broll' as const, mode: 'full', start: 0, end: 4 },
    { id: 's2', kind: 'talking' as const, start: 4, end: 6.5 },
    { id: 's3', kind: 'stick' as const, start: 6.5, end: 12 },
    { id: 's4', kind: 'broll' as const, mode: 'card', start: 12, end: 16 },
    { id: 's5', kind: 'broll' as const, mode: 'full', start: 16, end: 20 },
  ];
  const raw = { graphics: [
    { kind: 'kinetic', wordId: 'w8', sfx: '', words: [{ text: 'AI', wordId: 'w8' }, { text: 'TWIN', wordId: 'w9' }], strong: 1 }, // on the face: kept
    { kind: 'bubble', wordId: 'w10', sfx: '', words: [{ text: 'no', wordId: 'w10' }, { text: 'time', wordId: 'w11' }] }, // top graphic on the face: dropped
    { kind: 'steps', wordId: 'w14', sfx: '', title: 'Steps', items: [{ text: 'one', wordId: 'w14' }, { text: 'two', wordId: 'w16' }] }, // stick: dropped
    { kind: 'icons', wordId: 'w24', sfx: '', title: '', icons: [{ emoji: '📝', label: 'Script', mark: 'x', wordId: 'w24' }, { emoji: '🤖', label: 'AI', mark: 'check', wordId: 'w26' }] }, // card: kept
    { kind: 'statement', wordId: 'w25', sfx: '', words: [{ text: 'one', wordId: 'w25' }, { text: 'line', wordId: 'w26' }] }, // mid text over a card: dropped
    { kind: 'focus', wordId: 'w33', sfx: '', label: 'Look here' }, // full picture: kept
  ], punches: [], kicks: [{ wordId: 'w16', emotion: 'emphasis', sfx: '' }], transitions: [] };
  const plan = validateMotionPlan(raw, ids, []);
  const timed = timeTheMotion(plan, words, ranges, [], 30, { hybrid });
  assert.deepEqual(timed.graphics.map((g) => g.kind), ['kinetic', 'icons', 'focus']);
  for (const g of timed.graphics) assert.ok(!(g.start < 12 && g.end > 6.5), `${g.kind} overlaps the stick scene`);
  assert.ok(timed.graphics.find((g) => g.kind === 'kinetic')!.end <= 6.5);
  assert.ok(!timed.kicks.some((k) => k > 6.5 && k < 12), 'no kicks in stick scenes');
  assert.ok(timed.kicks.some((k) => Math.abs(k - 4) < 0.1), 'the AI face lands with a punch-in');
  assert.deepEqual(timed.noCaptions?.[0], [4, timed.graphics[0].end].map(Number) as [number, number]);
  assert.ok(timed.noCaptions?.some(([a, b]) => a === 6.5 && b === 12), 'the stick scene keeps its own captions');
  assert.ok(timed.sounds.some((cue) => Math.abs(cue.at - 12) < 0.01), 'every cut has a sound');
});

test('an English account gets English on-screen text: the prompt says so and Malayalam that slips through is taken out (Roniya)', () => {
  const words = [{ id: 'w1', text: 'Who', at: 0 }, { id: 'w2', text: 'is', at: 0.3 }, { id: 'w3', text: 'your', at: 0.5 }, { id: 'w4', text: 'yard', at: 0.7 }, { id: 'w5', text: 'for?', at: 0.9 }];
  const english = buildMotionPrompt({ words, broll: [], duration: 30, field: 'Landscape architecture', english: true, speaker: 'a landscape architect' });
  assert.match(english, /The talk is in English\./);
  assert.match(english, /LANGUAGE: the speaker talks English/);
  assert.match(english, /by a landscape architect/);
  assert.doesNotMatch(english, /mixes Malayalam|healthcare practitioner|short Malayalam|Malayalam with English words in English letters/);
  const malayali = buildMotionPrompt({ words, broll: [], duration: 30, field: 'Dentistry' });
  assert.match(malayali, /mixes Malayalam with English words/);
  assert.match(malayali, /healthcare practitioner/);
  assert.doesNotMatch(malayali, /LANGUAGE: the speaker talks English/);

  const raw = {
    hook: { tag: 'FRONT YARD', line: 'Yard ആർക്ക് വേണ്ടി?', ribbon: 'Neighbors-ന് അല്ല', emoji: '🏡', sfx: '' },
    graphics: [{ kind: 'checklist', wordId: 'w2', sfx: '', title: 'ആദ്യം Check ചെയ്യൂ', items: [{ text: 'Slope', wordId: 'w2' }, { text: 'Drainage', wordId: 'w3' }] },
      { kind: 'checklist', wordId: 'w3', sfx: '', title: 'Check these first', items: [{ text: 'Slope', wordId: 'w3' }, { text: 'Drainage', wordId: 'w4' }] }],
    punches: [{ wordId: 'w4', text: 'ഒരു മരം', emotion: '', sfx: '' }, { wordId: 'w5', text: 'ONE TREE', emotion: '', sfx: '' }],
    kicks: [], transitions: [], cta: { wordId: 'w5', keyword: 'A, B or C', line: 'നിങ്ങളുടെ Pick Comment ചെയ്യൂ', sfx: '' },
  };
  const ids = new Set(words.map((w) => w.id));
  const plan = validateMotionPlan(raw, ids, [], { english: true });
  assert.equal(plan.hook, undefined);
  assert.deepEqual(plan.graphics.map((g) => (g as { title?: string }).title), ['Check these first']);
  assert.deepEqual(plan.punches.map((p) => p.text), ['ONE TREE']);
  assert.equal(plan.cta?.keyword, 'A, B OR C', 'a pick between options keeps its own word, never "PDF"');
  assert.equal(plan.cta?.line, '');
  const kept = validateMotionPlan(raw, ids, []); // a Malayalam account keeps its Malayalam
  assert.equal(kept.hook?.line, 'Yard ആർക്ക് വേണ്ടി?');
  assert.equal(kept.graphics.length, 2);
  assert.equal(validateMotionPlan({ ...raw, cta: { ...raw.cta, keyword: 'CRM' } }, ids, []).cta?.keyword, 'PDF', 'other comment words still become the freebie word');
});

test('AI reels: the doctor name strip sits in a face beat, a compact one between face and card in a split beat', () => {
  const words = Array.from({ length: 60 }, (_, i) => ({ id: `w${i}`, text: `w${i}`, start: i * 0.5, end: i * 0.5 + 0.4 }));
  const ranges = [{ words: [0, 59] as [number, number], start: 0, end: 30 }];
  const plan = validateMotionPlan({ graphics: [], punches: [], kicks: [], transitions: [] }, new Set(words.map((w) => w.id)), []);
  const doctor = { name: 'Dr. Abhisha', role: 'Physiotherapist', clinic: 'Rebirth', icon: 'spine' };
  const split = [{ kind: 'broll', mode: 'full', start: 0, end: 6.6 }, { kind: 'talking', mode: 'split', start: 6.6, end: 9.2 }, { kind: 'broll', mode: 'full', start: 9.2, end: 30 }] as never;
  const a = timeTheMotion(plan, words, ranges, [], 30, { hybrid: split, doctor }).graphics.filter((g) => g.kind === 'doctor');
  assert.equal(a.length, 1); assert.equal(a[0].placement, 'split'); assert.ok(a[0].start >= 6.85 && a[0].end <= 9.1);
  const full = [{ kind: 'talking', mode: 'split', start: 3, end: 6 }, { kind: 'talking', start: 10, end: 15 }, { kind: 'broll', mode: 'full', start: 15, end: 30 }] as never;
  const b = timeTheMotion(plan, words, ranges, [], 30, { hybrid: full, doctor }).graphics.filter((g) => g.kind === 'doctor');
  assert.equal(b.length, 1); assert.equal(b[0].placement, undefined); assert.ok(b[0].start >= 10.25);
});
