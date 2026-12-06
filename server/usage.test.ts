import assert from 'node:assert/strict';
import test from 'node:test';
import { priceUsage } from './usage.js';

test('Codex $imagegen pictures are on the ChatGPT plan: nothing really paid, API price kept for comparison', () => {
  const priced = priceUsage({ kind: 'image', provider: 'codex-imagegen', images: 2 });
  assert.equal(priced.costUsd, 0); assert.ok(priced.apiUsd > 0.1);
  assert.ok(priceUsage({ kind: 'image', provider: 'gemini', images: 1 }).costUsd > 0);
});
