import test from 'node:test';
import assert from 'node:assert/strict';
import { playableKey, reviewAnswer } from './review-video.js';
import type { Audit } from './creative-director.js';

const audit = { hash: 'abc', mtime: 5, bytes: 9 } as Audit;
const job = { state: 'completed', finishedAt: 77, outputPath: '/x/a.mp4', audit };
test('Only the export that was inspected can be played for a review', () => {
  assert.equal(playableKey('p1', job, { mtimeMs: 5, size: 9 }), 'p1:77:abc');
  assert.equal(playableKey('p1', { ...job, audit: undefined }, { mtimeMs: 1, size: 1 }), 'p1:77');
  for (const [j, s] of [[job, { mtimeMs: 6, size: 9 }], [job, { mtimeMs: 5, size: 8 }], [job, null], [null, { mtimeMs: 5, size: 9 }], [{ ...job, state: 'running' }, { mtimeMs: 5, size: 9 }], [{ ...job, speeding: true }, { mtimeMs: 5, size: 9 }]] as const) assert.equal(playableKey('p1', j, s), null);
});
test('An older key never gets the newer video', () => {
  assert.equal(reviewAnswer('p1:77:abc', 'p1:77:abc').status, 200);
  assert.equal(reviewAnswer('p1:70:old', 'p1:77:abc').status, 409);
  assert.equal(reviewAnswer('', 'p1:77:abc').status, 409);
  assert.equal(reviewAnswer('p1:77:abc', null).status, 404);
});
