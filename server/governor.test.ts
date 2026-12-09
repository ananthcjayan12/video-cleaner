import assert from 'node:assert/strict';
import test from 'node:test';
import { Governor, Line, workLane } from './governor.js';

const tick = () => new Promise((resolve) => setImmediate(resolve));
function gate() { let open!: () => void; const done = new Promise<void>((resolve) => { open = resolve; }); return { done, open }; }

test('heavy work runs one at a time with every core; light work shares', async () => {
  const gov = new Governor(2); const order: string[] = [];
  const first = gate(); const a = gov.run('a', 'all', async (cores) => { order.push(`a:${cores}`); await first.done; });
  const b = gov.run('b', 'all', async (cores) => { order.push(`b:${cores}`); });
  await tick(); assert.deepEqual(order, ['a:2']); assert.equal(gov.snapshot().waiting.length, 1);
  first.open(); await Promise.all([a, b]); assert.deepEqual(order, ['a:2', 'b:2']);
  const x = gate(); const one = gov.run('x', 1, async () => { order.push('x'); await x.done; }); const two = gov.run('y', 1, async () => { order.push('y'); });
  await two; assert.deepEqual(order.slice(2), ['x', 'y']); x.open(); await one;
});

test('the first in line is never overtaken, and lanes and rank decide the line', async () => {
  const gov = new Governor(2); const order: string[] = [];
  const hold = gate(); const running = gov.run('hold', 1, async () => { await hold.done; });
  const later = gov.run('reel-new', 'all', async () => { order.push('reel-new'); }, { lane: 'reel', rank: 200 });
  const older = gov.run('reel-old', 'all', async () => { order.push('reel-old'); }, { lane: 'reel', rank: 100 });
  const small = gov.run('background', 1, async () => { order.push('background'); }, { lane: 'background' });
  const now = gov.run('preview', 1, async () => { order.push('preview'); }, { lane: 'now' });
  await tick(); assert.deepEqual(order, ['preview']); // 'now' fits beside the held core
  hold.open(); await Promise.all([running, later, older, small, now]);
  assert.deepEqual(order, ['preview', 'reel-old', 'reel-new', 'background']);
});

test('nested heavy work runs inside the outer cores (no deadlock) and lanes pass down', async () => {
  const gov = new Governor(2);
  const result = await workLane('reel', () => gov.run('outer', 'all', async (cores) => gov.run('inner', 'all', async (inner) => `${cores}/${inner}`)), { rank: 5 });
  assert.equal(result, '2/2');
});

test('other programs on the computer shrink the budget, never below one core', async () => {
  let outside = 1; const gov = new Governor(2, () => outside);
  assert.equal(await gov.run('a', 'all', async (cores) => cores), 1);
  outside = 5; assert.equal(gov.effective(), 1);
});

test('stopping while in line leaves the line', async () => {
  const gov = new Governor(1); const hold = gate(); const busy = gov.run('hold', 'all', async () => hold.done);
  const controller = new AbortController(); const waiting = gov.run('w', 'all', async () => 'ran', { signal: controller.signal });
  controller.abort(); await assert.rejects(waiting, /Stopped/); assert.equal(gov.snapshot().waiting.length, 0);
  hold.open(); await busy;
});

test('the reel line holds N places in start order and lets a reviewing reel step out', async () => {
  const line = new Line(2); const got: string[] = [];
  await line.acquire('r1', { label: 'r1', rank: 1 }); await line.acquire('r2', { label: 'r2', rank: 2 });
  let ahead = 0; const r4 = line.acquire('r4', { label: 'r4', rank: 4, onWait: (n) => { ahead = n; } }).then(() => got.push('r4'));
  const r3 = line.acquire('r3', { label: 'r3', rank: 3 }).then(() => got.push('r3'));
  await tick(); assert.equal(ahead, 2); assert.deepEqual(got, []);
  line.release('r1'); await r3; assert.deepEqual(got, ['r3']);
  await line.acquire('r2', { label: 'r2', rank: 2 }); // already holds: returns at once
  line.release('r2'); await r4; assert.deepEqual(got, ['r3', 'r4']);
});
