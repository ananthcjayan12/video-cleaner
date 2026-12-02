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
