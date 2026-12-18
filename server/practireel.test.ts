import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findClaims, reviewSentences } from './claims.js';
import { IDEAS, NICHES, nicheValue, weeklyIdeas } from './ideas.js';
import { nichePack } from './niche-packs.js';
import { memberRoute } from './workspaces.js';
import { recipients, type PushSubscriber } from './push.js';

const words = (text: string) => text.split(' ').map((t, i) => ({ text: t, start: i * 0.4, end: i * 0.4 + 0.3 }));

test('every field has ideas with a hook and three points, and none promise results', () => {
  for (const { id } of NICHES) {
    const pack = nichePack(id);
    const businessPromises = pack.category === 'business' ? pack.risky : undefined;
    assert.ok(IDEAS[id].length >= 6, id);
    for (const idea of IDEAS[id]) {
      assert.equal(idea.points.length, 3, idea.id);
      assert.ok(idea.hook && idea.title, idea.id);
      assert.deepEqual(findClaims(words(`${idea.title} ${idea.hook} ${idea.points.join('. ')}.`), businessPromises, pack.category).map((f) => f.match), [], `${idea.id} reads as a promise`);
    }
  }
  assert.equal(nicheValue('physio'), 'physio'); assert.equal(nicheValue('x'), 'dental');
});

test('weekly ideas: three different ones, stable within a week, changing the next week', () => {
  const monday = new Date(2026, 10, 23, 9); const sunday = new Date(2026, 10, 29, 22); const next = new Date(2026, 10, 30, 9);
  const a = weeklyIdeas('dental', 'personal', monday).map((i) => i.id);
  assert.equal(new Set(a).size, 3);
  assert.deepEqual(weeklyIdeas('dental', 'personal', sunday).map((i) => i.id), a);
  assert.notDeepEqual(weeklyIdeas('dental', 'personal', next).map((i) => i.id), a);
});

test('claims: risky words are flagged per sentence, plain talk is not', () => {
  const w = words('Bleeding gums are a sign of inflammation. The treatment is painless and simple. Please get checked.');
  const flags = findClaims(w);
  assert.equal(flags.length, 1); assert.equal(flags[0].match.toLowerCase(), 'painless');
  const sentence = reviewSentences(w).find((s) => s.from === flags[0].from)!;
  assert.equal(w.slice(sentence.from, sentence.to + 1).map((x) => x.text).join(' '), 'The treatment is painless and simple.');
  assert.equal(findClaims(words('We are the best dentist in Kochi.'))[0]?.title, 'Promises a result');
  assert.deepEqual(findClaims(words('Brush twice a day with a soft brush.')), []);
});

test('customers can use ideas, notifications and "posted", nothing more', () => {
  assert.equal(memberRoute('GET', '/api/ideas').allowed, true);
  assert.equal(memberRoute('GET', '/api/mentor-checks?as=x').allowed, true);
  assert.equal(memberRoute('POST', '/api/mentor-checks/check-abc123/make').allowed, true);
  assert.equal(memberRoute('DELETE', '/api/mentor-checks/check-abc123').allowed, true);
  assert.equal(memberRoute('POST', '/api/mentor/script').allowed, false);
  assert.equal(memberRoute('POST', '/api/push/subscribe').allowed, true);
  assert.equal(memberRoute('GET', '/api/push/key').allowed, true);
  assert.deepEqual(memberRoute('POST', '/api/projects/p1/posted'), { allowed: true, projectId: 'p1' });
  assert.equal(memberRoute('GET', '/api/projects/p1/posted').allowed, false);
});

test('notifications go to the account\'s logins; the owner hears about own reels and any failure', () => {
  const sub = (username: string, role: 'admin' | 'member', workspaceId?: string): PushSubscriber => ({ username, role, workspaceId, subscription: { endpoint: `https://push.example/${username}`, keys: { p256dh: 'x', auth: 'y' } }, createdAt: '' });
  const all = [sub('owner', 'admin'), sub('drmeera', 'member', 'smile'), sub('grace', 'member', 'grace-physio')];
  assert.deepEqual(recipients(all, 'smile').map((s) => s.username), ['drmeera']);
  assert.deepEqual(recipients(all, 'personal').map((s) => s.username), ['owner']);
  assert.deepEqual(recipients(all, 'smile', true).map((s) => s.username), ['owner', 'drmeera']);
  // what only the owner can act on (auto posting, the queue, an automatic reel that failed): the owner only
  assert.deepEqual(recipients(all, 'smile', 'owner').map((s) => s.username), ['owner']);
});

test('niche packs: every field has a full look, distinct fonts, and its own risky promises', async () => {
  const { NICHE_PACKS, nichePack, packLook, packWriterNotes } = await import('./niche-packs.js');
  const fonts = new Set<string>();
  for (const { id } of NICHES) {
    const pack = NICHE_PACKS[id];
    assert.match(pack.font, /^VC [A-Za-z ]+$/, id); fonts.add(pack.font);
    for (const colour of [pack.accent, pack.onAccent, pack.highlight]) assert.match(colour, /^#[0-9A-F]{6}$/i, id);
    assert.ok(pack.artDirection.length > 100 && pack.writer && pack.hashtagHints.length >= 5, id);
    assert.match(packWriterNotes(pack), new RegExp(pack.label));
  }
  assert.ok(fonts.size >= 4);
  assert.equal(nichePack(undefined).id, 'dental');
  assert.equal(nichePack('business-ai').category, 'business');
  assert.equal(nichePack('dental').category, 'healthcare');
  assert.equal(packLook(nichePack('dental')).coverHighlight, '#D7F25B'); // dental keeps its lime cover
  assert.equal(packLook(nichePack('business-ai')).accent, '#FFFFFF'); // dark + white theme (owner, 2026-12-02)
  assert.equal(findClaims(words('This detox tea melts belly fat.'), nichePack('nutrition').risky)[0]?.match, 'detox');
  assert.equal(findClaims(words('You will never need glasses again.'), nichePack('optometry').risky)[0]?.match.toLowerCase(), 'never need glasses');
  assert.deepEqual(findClaims(words('This detox tea melts belly fat.')), [], 'field words only count for that field');
});

test('business-ai: skips healthcare claim rules, flags income promises, and uses business prompts', async () => {
  const { nichePack } = await import('./niche-packs.js');
  const { buildMotionPrompt } = await import('./reel-motion.js');
  const { buildCoverPrompt, coverImagePrompt } = await import('./reel-cover.js');
  const { buildScriptPrompt, DEFAULT_STUDIO_SETTINGS } = await import('./stick-narration.js');
  const { buildDirectorPrompt } = await import('./stick-planner.js');

  const pack = nichePack('business-ai');
  assert.equal(IDEAS['business-ai'].length, 8);
  // Healthcare words like "100%" or "painless" are NOT flagged for business reels:
  assert.deepEqual(findClaims(words('Our AI receptionist handles 100% of after-hours calls cleanly.'), pack.risky, pack.category), []);
  // Business income guarantees ARE flagged:
  const bizFlags = findClaims(words('This workflow gives guaranteed profit in one week.'), pack.risky, pack.category);
  assert.equal(bizFlags.length, 1);
  assert.equal(bizFlags[0].title, 'Unverified income/result promise');

  const motionPrompt = buildMotionPrompt({ words: [{ id: 'w1', text: 'Comment', at: 1 }, { id: 'w2', text: 'CALLER', at: 1.5 }], broll: [], duration: 45, field: pack.label, category: 'business' });
  assert.match(motionPrompt, /Kerala AI engineer/i);
  assert.doesNotMatch(motionPrompt, /healthcare practitioner/i);

  const coverPrompt = buildCoverPrompt('Half your evening calls go missed. Comment CALLER.', pack.label, 'business');
  assert.doesNotMatch(coverPrompt, /realistic dental picture/i);
  const imgPrompt = coverImagePrompt({ lines: ['Missed Calls?', 'AI Receptionist'], picture: 'a smartphone on a shop counter' }, { hasStyle: false, hasLogo: false, category: 'business' });
  assert.match(imgPrompt, /emerald/i);
  assert.doesNotMatch(imgPrompt, /dental clinic/i);

  const scriptPrompt = buildScriptPrompt({ concept: 'AI receptionist for Kerala shops', settings: { ...DEFAULT_STUDIO_SETTINGS, niche: 'business-ai' } });
  assert.match(scriptPrompt, /BUSINESS RULES/);
  assert.doesNotMatch(scriptPrompt, /HEALTH RULES/);

  const directorPrompt = buildDirectorPrompt([{ id: 'w1', text: 'Missed', start: 0, end: 0.4 }, { id: 'w2', text: 'calls', start: 0.4, end: 0.8 }], 45, undefined, 'business-ai', 'business-ai');
  assert.match(directorPrompt, /BUSINESS RULES/);
  assert.match(directorPrompt, /FOUNDER/);
});

test('captions: each distinct card look is drawn once and the runs cover every frame in order', async () => {
  const { captionStates } = await import('./captions.js');
  const phrases = [
    { start: 1, end: 3, words: [{ text: 'Brush', at: 1.1, key: false }, { text: 'twice', at: 1.6, key: false }] },
    { start: 4, end: 5, words: [{ text: 'Floss', at: 4.05, key: true }] },
  ];
  const { times, runs, totalFrames } = captionStates(phrases, 6, 30);
  assert.equal(totalFrames, 180);
  assert.equal(runs.reduce((sum, run) => sum + run.frames, 0), 180, 'every frame is covered');
  assert.equal(times[0], -1, 'state 0 is the blank frame');
  assert.equal(runs[0].state, 0); assert.equal(runs[0].frames, 30, 'first second is blank');
  assert.ok(times.length < 60, `only changing frames are drawn (${times.length})`);
  // A frame in the middle of a still stretch maps to a state whose time shows the same look.
  let frame = 0; const stateAt = (f: number) => { frame = 0; for (const run of runs) { if (f < frame + run.frames) return run.state; frame += run.frames; } return -1; };
  assert.equal(stateAt(75), stateAt(85), 'card holds still between word changes');
  assert.equal(stateAt(105), 0, 'gap between phrases is blank');
});

test('business-ai script prompt follows the viral-reel patterns and spoken Malayalam', async () => {
  const { buildScriptPrompt, DEFAULT_STUDIO_SETTINGS } = await import('./stick-narration.js');
  const prompt = buildScriptPrompt({ concept: 'market research with Claude', settings: { ...DEFAULT_STUDIO_SETTINGS, niche: 'business-ai' } });
  assert.match(prompt, /Proof first, how second/);
  assert.match(prompt, /Salary replacement/);
  assert.match(prompt, /SPOKEN Malayalam/);
  assert.match(prompt, /comment-bait/);
  const clinic = buildScriptPrompt({ concept: 'brushing', settings: { ...DEFAULT_STUDIO_SETTINGS, niche: 'dental' } });
  assert.doesNotMatch(clinic, /Proof first/);
});
