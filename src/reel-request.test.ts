import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hybridRequest, reelDefaults } from './reel-request.js';

// These are the exact requests Stick Studio sent before the redesign (2026-12-10). If one changes, reels change:
// update it only when the owner asks for a different default.

test('a normal face + voice reel: 4 shortest face moments, 3 stick scenes, mostly full-screen pictures, PDF auto', () => {
  assert.deepEqual(hybridRequest({}, false), {
    hybrid: {
      talking: { on: true, count: 4, minSec: 1.2, maxSec: 2, size: 480 },
      broll: { on: true, faceBg: true, cardShare: 0.25 },
      stick: { maxScenes: 3 },
    },
    guide: 'auto',
  });
});

test('a photo-first account (Pooja): 2 short face moments, no stick scenes, half cards (owner, 2026-12-11)', () => {
  assert.deepEqual(reelDefaults(true), { faces: 2, sticks: 0, faceLength: 'short', cards: 'half' });
  assert.deepEqual(hybridRequest({}, true), {
    hybrid: {
      talking: { on: true, count: 2, minSec: 2, maxSec: 3.2, size: 480 },
      broll: { on: true, faceBg: true, cardShare: 0.5 },
      stick: { maxScenes: 0 },
    },
    guide: 'auto',
  });
  assert.deepEqual(hybridRequest({ faceLength: 'shortest', cards: 'few' }, true).hybrid.talking, { on: true, count: 2, minSec: 1.2, maxSec: 2, size: 480 });
});

test('"None" turns the AI face and the stick scenes fully off', () => {
  const { hybrid } = hybridRequest({ faces: 0, sticks: 0 }, false);
  assert.deepEqual(hybrid.talking, { on: false, count: 1, minSec: 1.2, maxSec: 2, size: 480 });
  assert.deepEqual(hybrid.stick, { on: false, hook: false, maxScenes: 0 });
});

test('every other choice passes through as chosen', () => {
  assert.deepEqual(hybridRequest({ faces: 6, faceLength: 'short', faceSize: 480, sticks: 5, pictures: false, faceBg: false, cards: 'many', guide: true }, false), {
    hybrid: {
      talking: { on: true, count: 6, minSec: 1.5, maxSec: 2.6, size: 480 },
      broll: { on: false, faceBg: false, cardShare: 0.75 },
      stick: { maxScenes: 5 },
    },
    guide: true,
  });
  assert.equal(hybridRequest({ cards: 'half' }, false).hybrid.broll.cardShare, 0.5);
  assert.equal(hybridRequest({ guide: false }, false).guide, false);
});

test('the mentor autopilot reel = the account default with 3 face moments of 1.2-3 s (owner, 2026-12-13)', async () => {
  const { autoReelRequest } = await import('../server/mentor-autopilot.js');
  for (const photoFirst of [false, true]) {
    const manual = hybridRequest({ faces: 3 }, photoFirst);
    const auto = autoReelRequest('T', photoFirst);
    assert.deepEqual(auto.hybrid, { ...manual.hybrid, talking: { ...manual.hybrid.talking, minSec: 1.2, maxSec: 3 } });
    assert.equal(auto.guide, manual.guide);
  }
});
