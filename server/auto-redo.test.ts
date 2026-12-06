import assert from 'node:assert/strict';
import test from 'node:test';
import { newAutoJob, resetStages, resetStagesFrom, type AutoJob } from './auto-reel.js';

const finished = (options = { imageProvider: 'chatgpt' as const, broll: true, captions: true, review: true }) => {
  const job = newAutoJob(options) as AutoJob;
  for (const s of job.stages) if (s.state !== 'skipped') Object.assign(s, { state: 'done', detail: 'x', seconds: 3 });
  Object.assign(job, { state: 'completed', finishedAt: 1, error: undefined });
  return job;
};

test('redo: from "Re-cut the video" keeps earlier steps, runs edit and everything after', () => {
  const job = finished();
  assert.equal(resetStagesFrom(job, 'edit'), true);
  const state = Object.fromEntries(job.stages.map((s) => [s.id, s.state]));
  for (const id of ['audio', 'transcribe', 'clean', 'review', 'broll-plan', 'broll-images']) assert.equal(state[id], 'done', id);
  for (const id of ['edit', 'motion', 'captions', 'compose', 'package']) assert.equal(state[id], 'pending', id);
  assert.equal(state['hybrid-plan'], 'skipped', 'steps this reel never had stay skipped');
  assert.equal(job.state, 'running'); assert.equal(job.finishedAt, undefined);
});

test('redo: "Change what stays" turns the check on even when the reel skipped it', () => {
  const job = finished({ imageProvider: 'chatgpt', broll: true, captions: true, review: false });
  assert.equal(job.stages.find((s) => s.id === 'review')!.state, 'skipped');
  assert.equal(resetStagesFrom(job, 'review'), true);
  assert.equal(job.stages.find((s) => s.id === 'review')!.state, 'pending'); assert.equal(job.options.review, true);
  assert.equal(job.stages.find((s) => s.id === 'clean')!.state, 'done');
});

test('redo: a step the reel does not have, or not offered, is refused and nothing changes', () => {
  const job = finished({ imageProvider: 'chatgpt', broll: false, captions: true, review: true });
  assert.equal(resetStagesFrom(job, 'broll-plan'), false, 'no pictures in this reel');
  assert.equal(resetStagesFrom(job, 'audio'), false, 'not offered');
  assert.equal(job.state, 'completed');
});

test('redo: a remade video drops the old 1x files but keeps the speed; "Cover and caption" keeps both', () => {
  const sped = () => Object.assign(finished(), { speed: 1.15, speedBase: { output: '/x/old-1x.mp4', seconds: 110 }, outputPath: '/x/old-x115.mp4' });
  const remade = sped();
  assert.equal(resetStagesFrom(remade, 'edit'), true);
  assert.equal(remade.speedBase, undefined, 'the new 1x reel is the base, not the old one');
  assert.equal(remade.speed, 1.15, 'applied again at the end of the run');
  const recaptioned = sped();
  assert.equal(resetStagesFrom(recaptioned, 'package'), true);
  assert.deepEqual(recaptioned.speedBase, { output: '/x/old-1x.mp4', seconds: 110 }, 'same reel, same speed files');
});

test('redo scenes: only the named steps run again', () => {
  const job = newAutoJob({ cutaways: { pixar: { on: true, share: 0.4 }, stick: { on: false, maxScenes: 2 } }, broll: true, captions: true } as never);
  for (const s of job.stages) if (s.state !== 'skipped') s.state = 'done';
  Object.assign(job, { state: 'completed', finishedAt: 1 });
  assert.equal(resetStages(job, ['cutaways', 'compose']), true);
  assert.deepEqual(job.stages.filter((s) => s.state === 'pending').map((s) => s.id), ['cutaways', 'compose']);
  assert.equal(job.stages.find((s) => s.id === 'package')?.state, 'done', 'cover and caption are kept');
  assert.equal(job.state, 'running'); assert.equal(job.finishedAt, undefined);
  assert.equal(resetStages(job, ['hybrid-plan']), false, 'skipped steps are not run');
});
