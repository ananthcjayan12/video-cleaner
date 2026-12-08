import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reelSoundCues } from './reel-sound.js';

const phrase = (start: number, key: boolean) => ({ start, end: start + 1, words: [{ text: 'x', at: start, key }] });

test('talking-head reels get a start hit, a whoosh in and out of each B-roll, and sparing pops', () => {
  const phrases = [phrase(0.2, false), phrase(3, true), phrase(4, true), phrase(9, true), phrase(12.5, true), phrase(19.8, true)];
  const cues = reelSoundCues([{ start: 12, end: 14 }, { start: 20, end: 20.3 }], phrases, 20.5);
  assert.deepEqual(cues.map((cue) => [cue.at, cue.sfx]), [
    [0.2, 'impacts-deep-hit-2'],
    [3, 'ui-pop-sound'],           // 4 s is too soon after it
    [9, 'ui-pop-sound'],
    [12, 'whoosh-transitions-swoosh-quick-low'], // 12.5 pop skipped: too close to the whoosh
    [14, 'whoosh-transitions-swish-1'],
    [20, 'whoosh-transitions-simple-whoosh-1'],  // B-roll running to the end gets no swish out
  ]);
  for (let i = 1; i < cues.length; i++) assert.ok(cues[i].at - cues[i - 1].at >= 0.45);
});

test('hybrid reels keep the stick plan sounds: foley anywhere, library hits only in the stick parts', async () => {
  const { stickBeatCues } = await import('./stick-reel.js');
  const draft = { scenes: [
    { at: 0, sfx: 'impacts-deep-hit-2', sfxQuery: 'door slam', beats: [{ at: 1, sfx: 'ui-chime' }] },
    { at: 5, sfx: 'ui-swipe', beats: [{ at: 6, sfx: 'ui-pop-sound', punch: true }] }, // outside the stick part: dropped
    { at: 10, sfxQuery: 'cash register bell' }, // foley: kept although a picture is on screen
    { at: 10.2, sfx: 'ui-chime' },
  ] } as any;
  const cues = stickBeatCues(draft, [{ start: 0, end: 3 }, { start: 9.5, end: 11 }]);
  assert.deepEqual(cues.map((cue) => [cue.at, cue.sfxQuery ?? cue.sfx]), [[0, 'door slam'], [1, 'ui-chime'], [10, 'cash register bell']]);
});

test('extra cues join the planned ones and push out a planned cue right next to them', async () => {
  const { reelSoundPlan } = await import('./reel-sound.js');
  const os = await import('node:os'); const fs = await import('node:fs/promises'); const path = await import('node:path');
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'reel-sound-extra-'));
  try {
    const plan = await reelSoundPlan({ autoDir: dir, phrases: [], duration: 20, cues: [{ at: 2, sfx: 'ui-pop-sound', gainScale: 1 }, { at: 8.2, sfx: 'whoosh-transitions-swish-1', gainScale: 1 }],
      extraCues: [{ at: 8, sfx: 'ui-chime', sfxQuery: 'cash register bell', gainScale: 0.9 }, { at: 19.9, sfx: 'ui-chime', gainScale: 1 }] });
    assert.deepEqual(plan.cues.map((cue) => [cue.at, cue.sfxQuery ?? cue.sfx]), [[2, 'ui-pop-sound'], [8, 'cash register bell']]);
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
});

test('every comment ask becomes the one freebie word', async () => {
  const { pdfCommentAsk, FREEBIE_KEYWORD: k } = await import('./freebie.js');
  assert.equal(pdfCommentAsk('step by step PDF-ലുണ്ട്. CRM എന്ന് comment ചെയ്യ്.'), `step by step PDF-ലുണ്ട്. ${k} എന്ന് comment ചെയ്യ്.`);
  assert.equal(pdfCommentAsk('"DM" എന്ന് comment ചെയ്യൂ'), `${k} എന്ന് comment ചെയ്യൂ`);
  assert.equal(pdfCommentAsk('PDF-ൽ ഉണ്ട് CRM-ന് comment ചെയ്യ്'), `PDF-ൽ ഉണ്ട് ${k} എന്ന് comment ചെയ്യ്`);
  assert.equal(pdfCommentAsk('Comment FOLLOW below.'), `Comment ${k} below.`);
  assert.equal(pdfCommentAsk('comment below and tell me'), 'comment below and tell me');
  assert.equal(pdfCommentAsk('PDF എന്ന് comment ചെയ്യ്'), `${k} എന്ന് comment ചെയ്യ്`);
});

test('sound effects are ducked under the voice', async () => {
  const fs = await import('node:fs/promises');
  const source = await fs.readFile(new URL('./reel-sound.ts', import.meta.url), 'utf8');
  assert.match(source, /\[fxbus\]\[fxkey\]sidechaincompress/);
});
