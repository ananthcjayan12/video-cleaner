import assert from 'node:assert/strict';
import test from 'node:test';
import { buildScriptPrompt, cleanScript, doctorAngle, DEFAULT_STUDIO_SETTINGS, normalizeStudioSettings, speaksWithEleven, trimSilence, wavBytes } from './stick-narration.js';
import { PLANNER_SCHEMA } from './stick-planner.js';

test('studio settings are clamped and unknown values fall back to defaults', () => {
  const s = normalizeStudioSettings({ voice: 'Charon; rm -rf', speed: 9, lineGapMs: -5, scriptSeconds: 3, scriptLanguage: 'klingon' as never, music: 2 });
  assert.equal(s.voice, DEFAULT_STUDIO_SETTINGS.voice);
  assert.equal(s.speed, 1.25); assert.equal(s.lineGapMs, 0); assert.equal(s.scriptSeconds, 15); assert.equal(s.scriptLanguage, 'malayalam'); assert.equal(s.music, 1);
});

test('script prompt carries length, Manglish rule, CTA and the revision request', () => {
  const prompt = buildScriptPrompt({ concept: 'Logo vs doctor face', seconds: 45, settings: { ...DEFAULT_STUDIO_SETTINGS, cta: 'Follow for day 4' }, feedback: 'shorter hook', previous: { title: 'Old', lines: ['a', 'b'] } });
  assert.match(prompt, /planned 45 seconds/); assert.match(prompt, /Doctors-നും/); assert.match(prompt, /Follow for day 4/); assert.match(prompt, /shorter hook/); assert.match(prompt, /1\. a/);
});

test('cleanScript strips markdown and empty lines and needs two lines', () => {
  assert.deepEqual(cleanScript({ title: ' T ', lines: ['**ഹലോ**  doctor', '', ' രണ്ട് '] }), { title: 'T', lines: ['ഹലോ doctor', 'രണ്ട്'] });
  assert.throws(() => cleanScript({ lines: ['one'] }));
});

test('trimSilence cuts quiet edges and wavBytes writes a valid header', () => {
  const rate = 1000; const x = new Int16Array(3000); for (let i = 1000; i < 2000; i++) x[i] = 8000;
  const out = trimSilence(x, rate, 500, 0); assert.ok(out.length >= 1000 && out.length <= 1100, String(out.length));
  const wav = wavBytes(out, rate); assert.equal(wav.toString('latin1', 0, 4), 'RIFF'); assert.equal(wav.readUInt32LE(24), rate); assert.equal(wav.length, 44 + out.length * 2);
});

test('stick planner schema is strict: every object lists all its properties as required', () => {
  const walk = (node: any): void => {
    if (!node || typeof node !== 'object') return;
    if (node.properties) assert.deepEqual([...node.required].sort(), Object.keys(node.properties).sort());
    Object.values(node).forEach(walk);
  };
  walk(PLANNER_SCHEMA);
});

test('effort maps onto OpenAI reasoning_effort and Gemini thinkingLevel (which top out at high)', async () => {
  const { openAiEffort, geminiThinkingLevel } = await import('./text-models.js');
  assert.deepEqual(['low', 'medium', 'high', 'xhigh', 'max'].map(openAiEffort), ['low', 'medium', 'high', 'high', 'high']);
  assert.deepEqual(['low', 'medium', 'max'].map(geminiThinkingLevel), ['low', 'medium', 'high']);
});

test('narration goes in one request unless the script is very long, split on whole lines', async () => {
  const { narrationChunks, pauseInstruction } = await import('./stick-narration.js');
  assert.equal(narrationChunks(['a', 'b', 'c']).length, 1);
  const long = Array.from({ length: 40 }, (_, i) => `line ${i} `.repeat(10));
  const chunks = narrationChunks(long); assert.ok(chunks.length > 1); assert.equal(chunks.join('\n'), long.join('\n'));
  assert.match(pauseInstruction(50), /barely/); assert.match(pauseInstruction(220), /short natural pause where a sentence ends/); assert.match(pauseInstruction(600), /clear/);
});

test('link mode keeps the reference topic first and treats typed text as changes', () => {
  const prompt = buildScriptPrompt({ concept: 'make it for parents', settings: DEFAULT_STUDIO_SETTINGS, sourceText: 'REFERENCE REEL (instagram).\nTopic: gum bleeding' });
  assert.ok(prompt.indexOf('Topic: gum bleeding') < prompt.indexOf('make it for parents'));
  assert.match(prompt, /SAME topic as the reference reel/);
  assert.doesNotMatch(prompt, /CONCEPT FROM THE CREATOR/);
});

test('a take Gemini cut short is made again, then read in halves; never handed back short', async () => {
  const { speakWhole, takeIsShort } = await import('./stick-narration.js');
  assert.equal(takeIsShort('x'.repeat(1288), 44.8), true); assert.equal(takeIsShort('x'.repeat(965), 67.8), false);
  const rate = 1000; const loud = (seconds: number) => ({ samples: new Int16Array(Math.round(seconds * rate)).fill(8000), rate });
  const text = ['a'.repeat(100), 'b'.repeat(100), 'c'.repeat(100), 'd'.repeat(100)].join('\n');
  // Whole text always comes back at half length; each half reads fine.
  const asked: string[] = [];
  const clips = await speakWhole(text, async (t) => { asked.push(t); return loud(t === text ? t.length / 30 : t.length / 15); });
  assert.equal(asked.filter((t) => t === text).length, 2); assert.equal(clips.length, 2);
  await assert.rejects(speakWhole('z'.repeat(200), async (t) => loud(t.length / 40)), /kept skipping/);
});

test('ElevenLabs voice engine: only with a cloned voice; Gemini stays the default (Pooja, 2026-12-08)', () => {
  assert.equal(normalizeStudioSettings({}).voiceEngine, 'gemini');
  assert.equal(normalizeStudioSettings({ voiceEngine: 'other' as never }).voiceEngine, 'gemini');
  assert.equal(speaksWithEleven(normalizeStudioSettings({ voiceEngine: 'elevenlabs' })), false);
  assert.equal(speaksWithEleven(normalizeStudioSettings({ voiceEngine: 'elevenlabs', cloneVoiceId: '6ZpdPaLPCZJZtlcOctDN' })), true);
  assert.equal(speaksWithEleven(normalizeStudioSettings({ cloneVoiceId: '6ZpdPaLPCZJZtlcOctDN' })), false);
});

test("a doctor's own account retells a reference reel as the doctor talking to patients, not Jithu's clinic-owner angle (Pooja, 2026-12-08)", () => {
  const pooja = normalizeStudioSettings({ niche: 'dental', voiceStyle: 'A Malayali woman, a friendly young dentist talking to people on Instagram.' });
  const own = buildScriptPrompt({ concept: '', settings: pooja, sourceText: 'REFERENCE REEL: enamel erosion', jithu: false });
  assert.match(own, /WHO IS TALKING \(always\): the young dentist/);
  assert.doesNotMatch(own, /CLINIC ANGLE/);
  assert.match(own, /young dentist talks to her or his patients/);
  const jithu = buildScriptPrompt({ concept: '', settings: pooja, sourceText: 'REFERENCE REEL: enamel erosion', jithu: true });
  assert.match(jithu, /CLINIC ANGLE/); assert.doesNotMatch(jithu, /WHO IS TALKING/);
  assert.match(buildScriptPrompt({ concept: 'kids and sweets', settings: pooja }), /WHO IS TALKING/);
  assert.equal(doctorAngle(normalizeStudioSettings({ niche: 'business-ai' })), '');
});

test('business scripts use the 5-step story method and natural Manglish; clinic scripts get the clinic method, not Manglish', () => {
  const business = buildScriptPrompt({ concept: 'Free CRM', settings: normalizeStudioSettings({ niche: 'business-ai' }) });
  assert.match(business, /STORY METHOD/);
  assert.match(business, /never "and then"/);
  assert.match(business, /Never lead with the tool or product name/);
  assert.match(business, /natural Manglish/);
  assert.match(business, /Shuffle test/);
  assert.doesNotMatch(business, /Numbered points .* are welcome/);
  // Owner, 2026-12-14: clinic accounts get the same 5 steps, inside the health rules (they used to get one sentence).
  const clinic = buildScriptPrompt({ concept: 'Brushing', settings: DEFAULT_STUDIO_SETTINGS });
  assert.match(clinic, /STORY METHOD \(the same 5 steps as every account we run, inside the health rules\)/);
  assert.doesNotMatch(clinic, /Manglish|Tuan Le/);
});

test('an expert account (landscape, English) gets the expert angle, its own story method and voice, never the health rules', () => {
  const settings = normalizeStudioSettings({ ...DEFAULT_STUDIO_SETTINGS, niche: 'landscape', scriptLanguage: 'english', voiceStyle: 'A Malayali woman, a friendly landscape architect talking to home owners on Instagram.' });
  const prompt = buildScriptPrompt({ concept: 'Why water stands in a paved front yard', seconds: 45, settings, reelKind: 'face' });
  assert.match(prompt, /landscape architect herself or himself/);
  assert.match(prompt, /HONEST EXPERT RULES/);
  assert.match(prompt, /NATURAL SPOKEN VOICE/);
  assert.match(prompt, /Write in simple, spoken Indian English/);
  assert.doesNotMatch(prompt, /HEALTH RULES|health reel|NATIVE MALAYALI VOICE|a tooth, a mirror/);
  assert.match(doctorAngle(settings), /expert's own reel/);
});
