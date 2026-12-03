import assert from 'node:assert/strict';
import test from 'node:test';
import { scaleSoundPlan } from './reel-sound.js';

test('a faster reel moves every sound, the ending and the saved voice earlier, and shortens the mix', () => {
  const plan = { cues: [{ at: 1.15, sfx: 'a', gainScale: 1 }, { at: 23, sfx: 'b', gainScale: 0.5 }], duration: 69, outro: { start: 57.5, end: 66.7 }, extraVoice: { file: 'v.wav', at: 57.5 } };
  const fast = scaleSoundPlan(plan, 1.15);
  assert.deepEqual(fast.cues.map((cue) => cue.at), [1, 20]);
  assert.deepEqual(fast.cues.map((cue) => [cue.sfx, cue.gainScale]), [['a', 1], ['b', 0.5]]);
  assert.equal(fast.duration, 60);
  assert.deepEqual(fast.outro, { start: 50, end: 58 });
  assert.deepEqual(fast.extraVoice, { file: 'v.wav', at: 50 });
  assert.equal(plan.cues[0].at, 1.15, 'the 1x plan is not changed');
  assert.equal(scaleSoundPlan({ ...plan, outro: null, extraVoice: undefined }, 1.1).outro, null);
});
