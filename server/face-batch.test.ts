import assert from 'node:assert/strict';
import { AsyncLocalStorage } from 'node:async_hooks';
import test, { after } from 'node:test';
import { FaceBatch, FACE_SILENCE_MS, facesAhead } from './face-batch.js';

const alive = setInterval(() => undefined, 1000); after(() => clearInterval(alive)); // the batch's own timer never keeps the app open
const LATE = 1e15; const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const world = () => {
  const w = { t: 1_000_000, now: 0, most: 0, order: [] as string[] };
  const batch = new FaceBatch({ now: () => w.t, checkMs: 5 });
  const work = (id: string, ms = 10) => async () => { w.now += 1; w.most = Math.max(w.most, w.now); await sleep(ms); w.order.push(id); w.now -= 1; };
  return { w, batch, work };
};
test('all reels of the night wait for each other, then their faces go one after another', async () => {
  const { w, batch, work } = world(); batch.update(3);
  const all = [batch.join('a', 'A', LATE, work('a'))]; batch.update(2); all.push(batch.join('b', 'B', LATE, work('b'))); batch.update(1);
  await sleep(30); assert.deepEqual(w.order, [], 'one is still on its way'); assert.ok(batch.waiting('a')); assert.equal(batch.busy(), false);
  all.push(batch.join('c', 'C', LATE, work('c'))); batch.update(0); await sleep(3); assert.ok(batch.busy()); assert.ok(batch.has('a') && !batch.waiting('a'));
  await Promise.all(all); assert.deepEqual(w.order, ['a', 'b', 'c']); assert.equal(w.most, 1, 'never two machines');
});
test('one that arrives while the machine is warm goes on the end', async () => {
  const { w, batch, work } = world(); batch.update(0); const a = batch.join('a', 'A', LATE, work('a', 40)); await sleep(20); assert.ok(batch.busy()); batch.update(5);
  await Promise.all([a, batch.join('b', 'B', LATE, work('b'))]); assert.deepEqual(w.order, ['a', 'b']);
});
test('never later than the latest moment, and not forever when nobody says what is coming', async () => {
  const one = world(); one.batch.update(4); const a = one.batch.join('a', 'A', one.w.t + 1000, one.work('a')); await sleep(20); assert.deepEqual(one.w.order, []); one.w.t += 1000; await a; assert.deepEqual(one.w.order, ['a']);
  const two = world(); two.batch.update(4); const b = two.batch.join('b', 'B', LATE, two.work('b')); two.w.t += FACE_SILENCE_MS + 1; await b; assert.deepEqual(two.w.order, ['b']);
});
test('a failed or stopped reel never holds up the others', async () => {
  const { w, batch, work } = world(); batch.update(1); const stop = new AbortController();
  const all = [batch.join('bad', 'Bad', LATE, async () => { throw new Error('GPU'); }), batch.join('gone', 'Gone', LATE, work('gone'), stop.signal), batch.join('ok', 'Ok', LATE, work('ok'))];
  stop.abort(); await all[1]; batch.update(0); await Promise.all(all); assert.deepEqual(w.order, ['ok']);
  await batch.join('late', 'Late', LATE, work('late'), stop.signal); assert.deepEqual(w.order, ['ok']);
});
test('each reel pays for its own faces, whoever opened the batch', async () => {
  const { batch } = world(); const reel = new AsyncLocalStorage<string>(); const paid: string[] = []; batch.update(1);
  const go = (id: string) => reel.run(id, () => batch.join(id, id, LATE, async () => { await sleep(2); paid.push(`${id}=${reel.getStore()}`); }));
  const all = [go('a'), go('b')]; reel.run('someone else', () => batch.update(0)); await Promise.all(all); assert.deepEqual(paid, ['a=a', 'b=b']);
});
test('which reels are still on their way to their faces', () => {
  const job = (state: string, make: string, on = true) => ({ state, options: { hybrid: { talking: { on } } }, stages: [{ id: 'hybrid-make', state: make }] });
  assert.equal(facesAhead(null), true); assert.equal(facesAhead(job('running', 'pending')), true); assert.equal(facesAhead(job('running', 'done')), false); assert.equal(facesAhead(job('failed', 'pending')), false); assert.equal(facesAhead(job('running', 'pending', false)), false);
  assert.equal(facesAhead({ state: 'running', options: {}, stages: [] }), false);
});
test('after an app restart it waits for the night maker to say what is coming', async () => {
  const { w, batch, work } = world(); const a = batch.join('a', 'A', LATE, work('a')); await sleep(30); assert.deepEqual(w.order, []); batch.update(0); await a; assert.deepEqual(w.order, ['a']);
});
