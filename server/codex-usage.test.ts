import assert from 'node:assert/strict';
import test from 'node:test';
import { summarizeCodexUsage, type CodexBatch } from './codex-usage.js';

const r = (usedPercent: number, resetsAt = 100) => ({ usedPercent, windowMins: 10080, resetsAt, at: '' });
const img = (ok = true, project = 'p1') => ({ at: '2026-12-04T10:00:00Z', ok, task: 'stick pictures', project, output: 'x.png', seconds: 40 });
const b = (before: number | null, after: number | null, images: ReturnType<typeof img>[], resetsAfter = 100): CodexBatch =>
  ({ start: '2026-12-04T10:00:00Z', end: '2026-12-04T10:05:00Z', model: 'gpt-6-luna', before: before === null ? null : r(before), after: after === null ? null : r(after, resetsAfter), images });

test('per-picture share = total rise / pictures, only batches with both readings in one weekly window', () => {
  const s = summarizeCodexUsage([
    b(1, 3, [img(), img(), img(), img()]),        // 2% for 4 pictures
    b(3, 4, [img(), img(), img(false)]),          // 1% for 2 good pictures (failed one not counted)
    b(4, null, [img()]),                          // no after reading: not measured
    b(90, 2, [img()], 200),                       // across a weekly reset: not measured
  ], r(4));
  assert.equal(s.measured.images, 6); assert.equal(s.measured.percent, 3);
  assert.equal(s.measured.perImage, 0.5); assert.equal(s.measured.perWeek, 200); assert.equal(s.measured.perMonth, 857);
  assert.equal(s.allTime.images, 8); assert.equal(s.allTime.failed, 1);
  assert.ok(Math.abs(s.measured.planUsdPerImage! - 20 / 857) < 1e-9);
});

test('Codex pictures default to gpt-6-luna at low effort; Settings and a step can change it', async () => {
  const { codexImageArgs, setCodexImageDefaults } = await import('./broll.js');
  assert.deepEqual(codexImageArgs(), ['--model', 'gpt-6-luna', '-c', 'model_reasoning_effort="low"']);
  assert.deepEqual(codexImageArgs({ codexImageModel: 'gpt-x', codexImageEffort: 'high' }), ['--model', 'gpt-x', '-c', 'model_reasoning_effort="high"']);
  setCodexImageDefaults({ model: 'gpt-y', effort: 'max' });
  assert.deepEqual(codexImageArgs(), ['--model', 'gpt-y', '-c', 'model_reasoning_effort="low"']);
  setCodexImageDefaults({});
  assert.deepEqual(codexImageArgs({ codexImageModel: '' }), ['--model', 'gpt-6-luna', '-c', 'model_reasoning_effort="low"']);
});
