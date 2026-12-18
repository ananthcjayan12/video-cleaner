import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPromiseCheckPrompt, buildScriptPrompt, DEFAULT_STUDIO_SETTINGS, draftScore, dropLeadingLabels, spokenLabels, lengthRange, speakerRate, lineStarts, nativeVoice, plannedNumbers, recentVoiceLines, rewriteDrift, rewriteReasons, writeCheckedScript, type PromiseCheck, type StickScript } from './stick-narration.js';
import { mentorConcept, mentorRulesBlock } from './mentor-rules.js';

// Owner, 2026-12-15: mentor scripts "feel mechanical"; they must sound like a native Malayali (Sharique Samsudheen as the
// reference) while the mentor's rules still decide what is said and when.

test('every script writer gets the native voice, with short reaction lines allowed', () => {
  const doctor = buildScriptPrompt({ concept: 'black spots on teeth', settings: DEFAULT_STUDIO_SETTINGS });
  assert.match(doctor, /NATIVE MALAYALI VOICE/);
  assert.ok(doctor.indexOf('UNDERSTANDABLE NARRATION') < doctor.indexOf('NATIVE MALAYALI VOICE'), 'clarity comes before the voice');
  assert.match(doctor, /1-18 words/); assert.doesNotMatch(doctor, /4-14 words/);
  assert.match(doctor, /A question to the viewer is fine/); assert.doesNotMatch(doctor, /NO questions anywhere|let the quote itself show it/);
  assert.match(doctor, /Never bookish/);
  const business = buildScriptPrompt({ concept: 'price list leak', settings: { ...DEFAULT_STUDIO_SETTINGS, niche: 'business-ai' } });
  assert.match(business, /NATIVE MALAYALI VOICE/); assert.doesNotMatch(business, /A question to the viewer is fine/);
  const jithu = buildScriptPrompt({ concept: 'one reel full clinic', settings: DEFAULT_STUDIO_SETTINGS, jithu: true });
  assert.match(jithu, /cheeky consultant/);
  assert.equal(nativeVoice('doctor').includes('ഞെട്ടിക്കും'), false, 'the stock turn is not handed out as an example');
});

test('the speaker\'s own words and the account\'s recent lines reach the writer', () => {
  const prompt = buildScriptPrompt({ concept: 'x', settings: DEFAULT_STUDIO_SETTINGS, voice: { speaker: 'She says നമുക്ക് a lot.', recent: ['ഇത് പലരെയും ഞെട്ടിക്കും'] } });
  assert.match(prompt, /HOW THIS SPEAKER REALLY TALKS[\s\S]*നമുക്ക്/);
  assert.match(prompt, /RECENT REELS ALREADY SAID[\s\S]*ഞെട്ടിക്കും/);
  assert.doesNotMatch(buildScriptPrompt({ concept: 'x', settings: DEFAULT_STUDIO_SETTINGS }), /RECENT REELS ALREADY SAID/);
});

test('a phrase said in 3 recent reels is named, with each reel\'s opening and send line', () => {
  const scripts = [
    ['Patient says: A', 'ഞാൻ നോക്കുന്നത് 2 കാര്യം', 'x', 'ഇത് പലരെയും ഞെട്ടിക്കും: y', 'അച്ഛനോ അമ്മയ്ക്കോ അയക്കൂ'],
    ['Patient says: B', 'c', 'ഇത് പലരെയും ഞെട്ടിക്കും, z', 'send it'],
    ['C', 'd', 'e: ഇത് പലരെയും ഞെട്ടിക്കും', 'f'],
  ];
  const lines = recentVoiceLines(scripts);
  assert.ok(lines.includes('(said in several reels) ഇത് പലരെയും ഞെട്ടിക്കും'), lines.join(' | '));
  assert.ok(lines.includes('Patient says: A') && lines.includes('അച്ഛനോ അമ്മയ്ക്കോ അയക്കൂ'));
});

test('mentor rules decide what and when; their quoted phrases are examples', () => {
  assert.match(mentorRulesBlock(["By 3 s she says how many points ('ഞാൻ നോക്കുന്നത് 2 കാര്യം')"]), /decide WHAT happens and WHEN[\s\S]*own natural words/);
});

test('the check reads the account rules with line timings and asks for stiff lines', () => {
  const prompt = buildPromiseCheckPrompt({ title: 't', lines: ['ഒന്ന് രണ്ട് മൂന്ന് നാല്', 'അഞ്ച്'] }, 10, '', 'malayalam', ['Point 1 by 6 s']);
  assert.match(prompt, /1\. \[0s\]/); assert.match(prompt, /2\. \[1\.8s\]/);
  assert.match(prompt, /RULES THIS ACCOUNT APPROVED[\s\S]*Point 1 by 6 s/);
  assert.match(prompt, /stiff_lines/); assert.match(prompt, /unclear_lines[\s\S]*first-time viewer/);
  assert.deepEqual(lineStarts(['a b', 'c'], 'english'), [0, 0.8]);
});

test('the rewrite is asked to fix rules and stiff lines, quoting them', () => {
  const script = { title: 't', lines: ['a', 'Plus: cheap'] };
  const reasons = rewriteReasons({ promise: 'p', delivered: true, fits: true, missing: '', ruleBreaks: 'R4: no send line', breaks: 1, stiff: [{ line: 2, why: 'label' }], unclear: [{ line: 1, why: 'no context' }] }, 30, script);
  assert.match(reasons, /R4: no send line/); assert.match(reasons, /line 2 "Plus: cheap" \(label\)/); assert.match(reasons, /first-time viewer[\s\S]*line 1 "a" \(no context\)/);
  assert.equal(rewriteReasons({ promise: 'p', delivered: true, fits: true, missing: '', ruleBreaks: '', breaks: 0, stiff: [], unclear: [] }, 30, script), '');
});

test('a rewrite that changes the plan is caught: numbers, the count, the keyword, claim words, length', () => {
  const words = (n: number) => Array.from({ length: n }, () => 'വാക്ക്').join(' ');
  const before = { title: 't', lines: ['ഞാൻ നോക്കുന്നത് 2 കാര്യം', `ദിവസം 3 ചായ ${words(20)}`, `comment PDF ${words(20)}`] };
  const same = { title: 't', lines: ['2 കാര്യം ഞാൻ കാണിച്ചു തരാം', `3 ചായ കുടിക്കുന്ന ആളാണെങ്കിൽ ${words(20)}`, `PDF എന്ന് comment ${words(20)}`] };
  assert.equal(rewriteDrift(before, same, 20, 'malayalam'), '');
  assert.match(rewriteDrift(before, { ...same, lines: ['ഞാൻ നോക്കുന്നത് 3 കാര്യം', ...same.lines.slice(1)] }, 20, 'malayalam'), /opening lost 2/);
  assert.match(rewriteDrift(before, { ...same, lines: [same.lines[0], same.lines[1], words(22)] }, 20, 'malayalam'), /PDF lost/);
  // numbers the writer added may go (a rule may move them); the mentor's planned ones may not
  const four = { title: 't', lines: ['ഞാൻ നോക്കുന്നത് 2 കാര്യം', words(14), words(14), `ദിവസം 3 ചായ ${words(12)}`] };
  const noTea = { ...four, lines: [...four.lines.slice(0, 3), `ചായ കുടിക്കുന്ന ആളാണെങ്കിൽ ${words(12)}`] };
  assert.equal(rewriteDrift(four, noTea, 20, 'malayalam'), '');
  assert.match(rewriteDrift(four, noTea, 20, 'malayalam', 'PDF', plannedNumbers('Topic: x\nOpening line to start with (keep its idea and number; polish the words): ദിവസം 3 ചായ')), /planned numbers lost: 3/);
  assert.match(rewriteDrift(before, { ...same, lines: [...same.lines, 'painless ആണ്'] }, 20, 'malayalam'), /claim word/);
  assert.match(rewriteDrift(before, { ...same, lines: [...same.lines, words(60)] }, 20, 'malayalam'), /instead of 20 s/);
});

const verdict = (over: Partial<PromiseCheck> = {}): PromiseCheck => ({ promise: 'p', delivered: true, fits: true, missing: '', ruleBreaks: '', breaks: 0, stiff: [], unclear: [], ...over });
const words = (n: number, w = 'വാക്ക്') => Array.from({ length: n }, () => w).join(' ');
async function run(drafts: StickScript[], verdicts: Array<PromiseCheck | null>) {
  let w = 0; let c = 0; const asked: Array<string | undefined> = [];
  const out = await writeCheckedScript({ seconds: 20, language: 'malayalam',
    write: async (feedback) => { asked.push(feedback); return drafts[w++]; }, check: async () => verdicts[c++] });
  return { ...out, writes: w, asked };
}

test('one rewrite (2026-12-18): a less clear rewrite is not used, the first draft goes out', async () => {
  const a = { title: 'a', lines: ['2 കാര്യം', words(42)] }; const b = { title: 'b', lines: ['2 കാര്യം', words(42, 'b')] }; const c = { title: 'c', lines: ['2 കാര്യം', words(42, 'c')] };
  const out = await run([a, b, c], [verdict({ breaks: 1, ruleBreaks: 'R3 late', unclear: [{ line: 1, why: 'x' }] }), verdict({ breaks: 1, ruleBreaks: 'R3 late', unclear: [{ line: 1, why: 'x' }, { line: 2, why: 'y' }] }), verdict()]);
  assert.equal(out.script.title, 'a'); assert.equal(out.writes, 2);
  assert.match(String(out.asked[1]), /do not make any other line less clear/);
  assert.match(buildPromiseCheckPrompt(a, 30, '', 'malayalam', ['R3: count by 3 s']), /NOT here: a timing that is off by 3 seconds or less[\s\S]*other_notes/);
});

test('understanding comes first, then the mentor rules; nothing to fix means no rewrite', async () => {
  const a = { title: 'a', lines: ['x', words(42)] }; const b = { title: 'b', lines: ['x', words(42, 'b')] };
  const c = { title: 'c', lines: ['x', words(42, 'c')] };
  // fewer rule breaks but a line a viewer gets lost at: the clear draft stays
  assert.equal((await run([a, b, c], [verdict({ breaks: 2, ruleBreaks: 'r' }), verdict({ breaks: 1, ruleBreaks: 'r', unclear: [{ line: 1, why: 'x' }] }), verdict({ breaks: 2, ruleBreaks: 'r' })])).script.title, 'a');
  // equally clear: fewer rule breaks wins
  assert.equal((await run([a, b, c], [verdict({ breaks: 2, ruleBreaks: 'r' }), verdict({ breaks: 1, ruleBreaks: 'r' }), verdict({ breaks: 2, ruleBreaks: 'r' })])).script.title, 'b');
  // a promise left half done counts like a lost line
  assert.deepEqual(draftScore(verdict({ delivered: false, missing: 'm', unclear: [{ line: 2, why: 'x' }] })), [2, 0, 0]);
  const once = await run([a], [verdict()]); assert.equal(once.writes, 1); assert.equal(once.script.title, 'a');
});

test('a rewrite that drops the opening number is not used; a draft that broke its promise is always replaced', async () => {
  const a = { title: 'a', lines: ['ഞാൻ നോക്കുന്നത് 2 കാര്യം', words(42)] }; const b = { title: 'b', lines: ['ഞാൻ നോക്കുന്നത് 3 കാര്യം', words(42)] };
  const kept = await run([a, b, b], [verdict({ stiff: [{ line: 1, why: 's' }] }), verdict(), verdict()]);
  assert.equal(kept.script.title, 'a'); assert.match(kept.log.join(' '), /opening lost 2/);
  assert.deepEqual(plannedNumbers('Opening line to start with (keep): ₹42,000-ന്റെ sofa, ₹32,000-ന് quote'), ['42000', '32000']);
  const replaced = await run([a, b], [verdict({ delivered: false, missing: '7 of 9' }), verdict()]);
  assert.equal(replaced.script.title, 'b');
});

test('length: up to 10 s more for clarity, 3 s on a trial testing length; the speaker\'s own pace', () => {
  assert.deepEqual(lengthRange(20, 'Topic: teething', 1.95), { seconds: 20, max: 30, min: 14, rate: 1.95 });
  assert.equal(lengthRange(15, 'This trial tests: Length: 15 s vs the ~50 s trials (12 and 14 Dec)').max, 18);
  assert.equal(lengthRange(8, 'This trial tests: Length: 8-s loop vs Crown trial (58 s)').max, 11);
  assert.equal(lengthRange(25, 'This trial tests: opener statement vs the question trial').max, 35);
  assert.equal(speakerRate('malayalam', { wordsPerSecond: 1.95 }), 1.95);
  assert.equal(speakerRate('malayalam', {}), 2.2);
  const prompt = buildScriptPrompt({ concept: 'Topic: teething', seconds: 20, settings: DEFAULT_STUDIO_SETTINGS, voice: { wordsPerSecond: 1.95 } });
  assert.match(prompt, /planned 20 seconds, roughly 39 words/); assert.match(prompt, /up to 30 seconds/); assert.match(prompt, /TIME PLAN/);
  assert.match(mentorConcept({ topic: 't', test: 'Length: 15 s vs 50 s', seconds: 15 }), /This trial tests: Length: 15 s vs 50 s/);
  assert.match(mentorRulesBlock(['R1: count by 3 s']), /guides from word-count estimates/);
});

test('the checker and the drift guard use the allowed length', () => {
  const script = { title: 't', lines: [words(20), words(30, 'b')] };
  const range = lengthRange(20, '', 2);
  assert.match(buildPromiseCheckPrompt(script, 20, '', 'malayalam', ['R1'], range), /allowed 14-30 seconds so it can be clear; it has 50 words, about 25 seconds/);
  assert.equal(rewriteDrift(script, script, 20, 'malayalam', 'GUIDE', [], range), '');
  assert.match(rewriteDrift(script, { title: 't', lines: [words(70)] }, 20, 'malayalam', 'GUIDE', [], range), /about 35 s/);
  assert.match(rewriteReasons(verdict({ fits: false }), 20, script, 30), /within 20-30 seconds/);
});

// Owner, 2026-12-18: "a dentist would never say You asked, Ranked, Tier 1"; and line 1 must give a reason to stay.
test('a doctor never says a format or series name aloud: the writer is told, and code finds it', () => {
  assert.match(nativeVoice('doctor'), /NO LABELS IN THE VOICE[\s\S]*"You asked"[\s\S]*reel-ന് താഴെ ഒരാൾ ചോദിച്ചു/);
  assert.match(buildScriptPrompt({ concept: 'x', settings: DEFAULT_STUDIO_SETTINGS }), /NO LABELS IN THE VOICE[\s\S]*/);
  const lines = ["Patient says: 'Scaling ചെയ്താൽ പല്ല് ഇളകും.'", 'You asked, നല്ല paste ഏതാന്ന്.', 'Metal crown, C tier.', 'ദാ ഈ AI picture-ൽ മുറിച്ച പല്ല് നോക്കിക്കേ.', 'Ranked-ൽ ഇന്ന് ഞാൻ rank ചെയ്യാം.', 'Kids teeth: രാത്രി പല്ല് കടി.', 'ഒന്ന്, ദാ ഈ label നോക്കിക്കേ.'];
  assert.deepEqual(spokenLabels(lines, 'Kids teeth').map((item) => item.line), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(spokenLabels(['Crack വന്ന പല്ല് ഏറ്റവും അവസാനം.', 'Strawberry, frank ആയി പറഞ്ഞാൽ.']), []);
  assert.deepEqual(dropLeadingLabels(lines.slice(0, 2).concat('Ranked: simple ആയതിൽ തുടങ്ങാം.', 'Kids teeth – പല്ല് കടി.'), 'Kids teeth'),
    ["'Scaling ചെയ്താൽ പല്ല് ഇളകും.'", 'നല്ല paste ഏതാന്ന്.', 'simple ആയതിൽ തുടങ്ങാം.', 'പല്ല് കടി.']);
});

test('line 1 must give a stranger a reason to stay; a weak opening is sent back and scores worse', () => {
  assert.match(buildScriptPrompt({ concept: 'x', settings: DEFAULT_STUDIO_SETTINGS }), /LINE 1[\s\S]*4 കാരണമുണ്ട്/);
  assert.match(buildPromiseCheckPrompt({ title: 't', lines: ['a'] }, 30, '', 'malayalam'), /weak_opening[\s\S]*Ranked/);
  const ok: PromiseCheck = { promise: 'p', delivered: true, fits: true, missing: '', ruleBreaks: '', breaks: 0, stiff: [], unclear: [] };
  const weak = { ...ok, weakOpening: 'only a topic and a count' };
  assert.equal(rewriteReasons(ok, 30, { title: 't', lines: ['a'] }), '');
  assert.match(rewriteReasons(weak, 30, { title: 't', lines: ['a'] }), /Line 1 gives a stranger no reason to stay \(only a topic and a count\)/);
  assert.deepEqual(draftScore(weak), [0, 1, 0]);
});

// Owner, 2026-12-18: "Doctor, braces എന്നാ ഇരുമ്പ് കമ്പി." came from strict seconds, the quote trick and a bare "എന്നാ".
test('sounding like the speaker comes first; timings guide; no quote trick; "എന്ന് പറഞ്ഞാ" for "means"', () => {
  const prompt = buildScriptPrompt({ concept: 'Opening idea (keep its idea and number): 4 തരം braces', settings: DEFAULT_STUDIO_SETTINGS, accountRules: ['First spoken sentence ends by 2.5 s.'], voice: { speaker: 'She says നമുക്ക്.' } });
  assert.match(prompt, /this comes FIRST: no rule in this prompt/);
  assert.match(prompt, /never over sounding like a real person talking/);
  assert.match(prompt, /guides from word-count estimates, not limits/);
  assert.match(prompt, /never a bare "എന്നാ"/); assert.doesNotMatch(prompt, /Use one at least every 3-4 lines|ONE HONESTY BEAT/);
  assert.deepEqual(plannedNumbers('Opening idea (keep its idea and number): ഇന്ന് 4 തരമുണ്ട്'), ['4']);
});
