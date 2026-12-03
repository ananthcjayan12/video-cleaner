import assert from 'node:assert/strict';
import test from 'node:test';
import { applyOwnClipPicks, ownClipPrompt } from './own-clip-timing.js';
import type { HybridSegment } from './hybrid-reel.js';

test('Gemini clip picks are kept inside the clip; bad answers keep the old start', () => {
  const segs: HybridSegment[] = [
    { id: 'seg-03', kind: 'own', start: 5, end: 8, ownId: 'M1', ownVideo: true, clipStart: 0 },
    { id: 'seg-07', kind: 'own', start: 20, end: 24, ownId: 'M1', ownVideo: true, clipStart: 2 },
    { id: 'seg-08', kind: 'broll', start: 24, end: 26 },
  ];
  const changed = applyOwnClipPicks(segs, { seconds: 10 }, { picks: [{ segId: 'seg-03', start: 4.234, shows: 'typing' }, { segId: 'seg-07', start: 9 }, { segId: 'seg-08', start: 1 }, { segId: 'seg-09', start: 1 }] });
  assert.equal(segs[0].clipStart, 4.23);
  assert.equal(segs[1].clipStart, 6); // 10 s clip, 4 s beat: must start by 6 s
  assert.equal(segs[2].clipStart, undefined);
  assert.equal(changed.length, 2);
  assert.deepEqual(applyOwnClipPicks(segs, { seconds: 10 }, 'nonsense'), []);
});

test('the clip prompt carries the note, every beat line and its length', () => {
  const prompt = ownClipPrompt({ note: 'step 1b shortcut', seconds: 12 }, [{ segId: 'seg-02', seconds: 3.2, line: 'Share അമർത്തി shortcut tap' }]);
  assert.match(prompt, /step 1b shortcut/); assert.match(prompt, /seg-02: 3\.2 s long/); assert.match(prompt, /Share അമർത്തി/); assert.match(prompt, /12\.0 s long/);
});
