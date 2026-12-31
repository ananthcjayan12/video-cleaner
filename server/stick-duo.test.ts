import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateStickDraft } from './stick-reel.js';

test('duo drafts retain casting and the offscreen interruption after a save and reload', () => {
  const raw = {
    style: 'vackachan-jithu', words: [],
    scenes: [
      { at: 0, headline: 'Open', speaker: 'jithu' },
      { at: 2, headline: 'The key', speaker: 'vackachan', offscreen: true },
      { at: 4, headline: 'Takeover', speaker: 'vackachan' },
    ],
  };
  const saved = validateStickDraft(raw, 6);
  const restored = validateStickDraft(JSON.parse(JSON.stringify(saved)), 6);
  assert.equal(restored.style, 'vackachan-jithu');
  assert.deepEqual(restored.scenes.map(s => [s.speaker, Boolean(s.offscreen)]),
    [['jithu', false], ['vackachan', true], ['vackachan', false]]);
});

test('duo lines: bad speakers and empty lines are dropped, tags stay in the text but not in what is spoken', async () => {
  const { cleanDuoLines, spokenText } = await import('./stick-duo.js');
  const lines = cleanDuoLines([
    { speaker: 'vackachan', text: '[shouting] മാറി നിക്കെടാ!', pose: 'point_stage', offscreen: true, card: '01 · Step' },
    { speaker: 'someone', text: 'x' },
    { speaker: 'jithu', text: '[laughs]', offscreen: true },
    { speaker: 'jithu', text: 'ശരി.', pose: 'not-a-pose', offscreen: true },
  ]);
  assert.equal(lines.length, 2);
  assert.deepEqual(lines[0], { speaker: 'vackachan', text: '[shouting] മാറി നിക്കെടാ!', pose: 'point_stage', card: '01 · Step', offscreen: true });
  assert.deepEqual(lines[1], { speaker: 'jithu', text: 'ശരി.' }); // Jithu is never off-screen; unknown poses dropped
  assert.equal(spokenText(lines[0].text), 'മാറി നിക്കെടാ!');
});

test('B-roll prompts: photos are landscape film stills, screenshots portrait phone captures', async () => {
  const { brollPicturePrompt } = await import('./stick-pictures.js');
  assert.match(brollPicturePrompt('a man at a shutter'), /film still[\s\S]*Landscape 3:2/);
  assert.match(brollPicturePrompt('Google listing', 'screenshot'), /phone screenshot[\s\S]*Vertical 2:3/);
});

test('duo director prompt lists every line with its speaker and card', async () => {
  const { duoPlanPrompt } = await import('./stick-planner.js');
  const prompt = duoPlanPrompt([
    { id: 'a', at: 0, headline: 'x', note: '', template: 'key_idea', data: { title: 'Google · Open' }, speaker: 'jithu', face: 'happy', pose: 'phone_call', energy: 'normal', side: 'left', enter: 'slide' },
    { id: 'b', at: 2, headline: 'y', note: '', template: 'key_idea', data: {}, speaker: 'vackachan', offscreen: true, face: 'smirk', pose: 'lean_in', energy: 'hype', side: 'right', enter: 'slide' },
  ] as never, [{ id: '0', text: 'ഹലോ', start: 0.1, end: 0.5 }, { id: '1', text: 'ജിത്തൂ', start: 2.1, end: 2.6 }]);
  assert.match(prompt, /0\. \[0\.0s\] JITHU: ഹലോ   \[card: Google · Open\]/);
  assert.match(prompt, /1\. \[2\.0s\] VACKACHAN \(off-screen\): ജിത്തൂ/);
});

test('stick caption prompt: duo reels are written as the comedy sketch, captions are cleaned', async () => {
  const { buildStickCaptionPrompt, cleanStickCaption } = await import('./reel-package.js');
  const prompt = buildStickCaptionPrompt('JITHU: hello\nVACKACHAN: ente ponno', true);
  assert.match(prompt, /VACKACHAN/); assert.match(prompt, /#malayalamcomedy/);
  assert.doesNotMatch(buildStickCaptionPrompt('hello', false), /achayan/);
  assert.deepEqual(cleanStickCaption({ caption: ' Hi ', hashtags: ['dental care', '#kerala'] }), { caption: 'Hi', hashtags: ['#dentalcare', '#kerala'] });
});

test('inspiration reels are retold from a clinic point of view (solo and duo), not for business-ai', async () => {
  const { buildScriptPrompt, normalizeStudioSettings } = await import('./stick-narration.js');
  const { buildDuoPrompt } = await import('./stick-duo.js');
  const clinic = normalizeStudioSettings({});
  const source = 'REFERENCE REEL: 3 ways to get more Google reviews for your shop';
  assert.match(buildScriptPrompt({ concept: '', settings: clinic, jithu: true, sourceText: source }), /CLINIC ANGLE/);
  assert.match(buildDuoPrompt({ concept: '', seconds: 40, settings: clinic, sourceText: source }), /CLINIC ANGLE/);
  assert.doesNotMatch(buildDuoPrompt({ concept: 'braces myths', seconds: 40, settings: clinic }), /CLINIC ANGLE/);
  assert.doesNotMatch(buildScriptPrompt({ concept: '', settings: { ...clinic, niche: 'business-ai' }, sourceText: source }), /CLINIC ANGLE/);
});

test('Jithu is narrated as a consultant to clinic owners: duo always, solo only in his own studio', async () => {
  const { buildScriptPrompt, normalizeStudioSettings } = await import('./stick-narration.js');
  const { buildDuoPrompt } = await import('./stick-duo.js');
  const clinic = normalizeStudioSettings({});
  assert.match(buildDuoPrompt({ concept: 'Google reviews', seconds: 40, settings: clinic }), /WHO JITHU IS/);
  const solo = buildScriptPrompt({ concept: 'Google reviews', settings: clinic, jithu: true });
  assert.match(solo, /WHO JITHU IS/); assert.match(solo, /marketing consultant talks to the clinic owners/); assert.doesNotMatch(solo, /young doctor talks/);
  assert.doesNotMatch(buildScriptPrompt({ concept: 'Google reviews', settings: clinic }), /WHO JITHU IS/);
});

test('splitTake: the one Jithu take is always cut into lines, at the pauses when word counts differ', async () => {
  const { splitTake } = await import('./stick-duo.js');
  const w = (start: number, end: number) => ({ start, end });
  // Lines of 3 and 2 words, but the aligner merged two words of line 1: 4 words, the pause is after word 2.
  const words = [w(0, 0.3), w(0.35, 0.7), w(1.5, 1.8), w(1.85, 2.2)];
  assert.deepEqual(splitTake(words, [3, 2])?.map((g) => g.length), [2, 2]);
  assert.deepEqual(splitTake([...words, w(2.3, 2.5)], [3, 2])?.map((g) => g.length), [3, 2]);
  assert.equal(splitTake([w(0, 1)], [1, 1]), undefined);
});

test('clinic cinema scripts use the source for comedy and the clinic profile for facts', async () => {
  const { buildDuoPrompt } = await import('./stick-duo.js');
  const prompt = buildDuoPrompt({ concept: 'Explain booking', sourceText: 'A lost key', cinemaClinic: 'SmileCraft in Ezhupunna', seconds: 25, settings: {} as never });
  assert.match(prompt, /SmileCraft in Ezhupunna/);
  assert.match(prompt, /A lost key/);
  assert.match(prompt, /Explain booking/);
  assert.doesNotMatch(prompt, /marketing consultant/);
});

test('clinic cinema saves custom face packs and the handoff cue', () => {
  const draft = validateStickDraft({
    style: 'vackachan-jithu',
    duoLook: { patient: 'jagadish', doctor: 'cochin-haneefa' },
    words: [],
    scenes: [{ at: 0, headline: 'Handoff', speaker: 'vackachan', duoAction: 'dental-handoff' }],
  }, 4);
  assert.deepEqual(draft.duoLook, { patient: 'jagadish', doctor: 'cochin-haneefa' });
  assert.equal(draft.scenes[0].duoAction, 'dental-handoff');
});
