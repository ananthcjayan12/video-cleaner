import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { envFor, isModalLimitError, ModalPool, REST_MS, serverModalLogin, validateModalToken, type ModalAccountRecord } from './modal-accounts.js';

const account = (id: string, extra: Partial<ModalAccountRecord> = {}): ModalAccountRecord =>
  ({ id, name: id, tokenId: `ak-${id}12345678`, tokenSecret: `as-${id}12345678`, addedAt: 0, models: 'ready', ...extra });

function pool(accounts: ModalAccountRecord[], options: { login?: string; now?: () => number } = {}) {
  const state = { accounts, serverOff: false };
  const p = new ModalPool({ load: () => state, save: async (a, off) => { state.accounts = a; state.serverOff = off; } },
    { serverLogin: async () => options.login ?? '', now: options.now });
  return { p, state };
}
const deferred = () => { let resolve!: () => void; const promise = new Promise<void>((r) => { resolve = r; }); return { promise, resolve }; };

test('clips running at the same time spread over every ready account', async () => {
  const { p } = pool([account('a'), account('b'), account('c')], { login: 'owner' });
  const gate = deferred(); const used: string[] = [];
  const runs = Array.from({ length: 8 }, () => p.run(async (slot) => { used.push(slot.id); await gate.promise; return slot.id; }));
  await new Promise((r) => setImmediate(r));
  gate.resolve(); await Promise.all(runs);
  const count = (id: string) => used.filter((u) => u === id).length;
  assert.deepEqual(['server', 'a', 'b', 'c'].map(count), [2, 2, 2, 2]);
});

test('accounts still downloading models or switched off are not used', async () => {
  const { p } = pool([account('a', { models: 'preparing' }), account('b', { enabled: false }), account('c')]);
  assert.deepEqual((await p.slots()).map((s) => s.id), ['c']);
});

test('a limit moves the clip to the next account, which then rests', async () => {
  let now = 1000;
  const { p } = pool([account('a'), account('b')], { now: () => now });
  const switched: string[] = [];
  const result = await p.run(async (slot) => {
    if (slot.id === 'a') throw new Error('Modal InfiniteTalk failed (exit 1): Error: Workspace spend limit reached for this billing cycle');
    return slot.id;
  }, { onSwitch: (from, to) => switched.push(`${from.id}->${to.id}`) });
  assert.equal(result, 'b');
  assert.deepEqual(switched, ['a->b']);
  const view = (await p.view()).accounts;
  assert.ok(view.find((v) => v.id === 'a')?.restingUntil);
  // The resting account is picked last while it rests...
  assert.equal((await p.run(async (slot) => slot.id)), 'b');
  // ...and normally again once the rest is over.
  now += REST_MS + 1;
  const picks = new Set<string>(); for (let i = 0; i < 4; i += 1) picks.add(await p.run(async (slot) => slot.id));
  assert.deepEqual([...picks].sort(), ['a', 'b']);
});

test('a render failure that is not a limit is not retried on another account', async () => {
  const { p } = pool([account('a'), account('b')]);
  let calls = 0;
  await assert.rejects(p.run(async () => { calls += 1; throw new Error('Modal InfiniteTalk produced an empty or corrupted MP4 file.'); }), /corrupted/);
  assert.equal(calls, 1);
});

test('every account at its limit gives one clear error', async () => {
  const { p } = pool([account('a'), account('b')]);
  await assert.rejects(p.run(async () => { throw new Error('429 Too Many Requests'); }), /Every Modal account hit a limit/);
});

test('no account at all says where to add one', async () => {
  const { p } = pool([]);
  await assert.rejects(p.run(async () => 'x'), /owner console/);
});

test('limit detection', () => {
  for (const text of ['spend limit reached', 'Your workspace is out of credits', 'RESOURCE_EXHAUSTED', 'HTTP 429', 'Token is invalid', 'UNAUTHENTICATED: bad token', 'billing issue on workspace', 'Workspace is suspended'])
    assert.ok(isModalLimitError(text), text);
  for (const text of ['Modal InfiniteTalk produced an empty or corrupted MP4 file.', 'CUDA out of memory', 'Stopped.', 'ComfyUI node failed'])
    assert.ok(!isModalLimitError(text), text);
});

test('token checks, env and adding', async () => {
  assert.equal(validateModalToken('ak-abcdefgh12', 'as-abcdefgh12'), '');
  assert.match(validateModalToken('abc', 'as-abcdefgh12'), /ak-/);
  assert.match(validateModalToken('ak-abcdefgh12', 'nope'), /as-/);
  const env = envFor({ tokenId: 'ak-x', tokenSecret: 'as-y' }, { MODAL_PROFILE: 'other', PATH: '/bin' });
  assert.equal(env.MODAL_TOKEN_ID, 'ak-x'); assert.equal(env.MODAL_TOKEN_SECRET, 'as-y'); assert.equal(env.MODAL_PROFILE, undefined); assert.equal(env.PATH, '/bin');
  const { p, state } = pool([]);
  await p.add({ name: ' Jithu ', tokenId: 'ak-abcdefgh12', tokenSecret: 'as-abcdefgh12' });
  assert.equal(state.accounts[0].name, 'Jithu'); assert.equal(state.accounts[0].models, 'missing');
  await assert.rejects(p.add({ name: 'again', tokenId: 'ak-abcdefgh12', tokenSecret: 'as-abcdefgh12' }), /already/);
  const view = await p.view();
  assert.equal(view.accounts[0].token, 'ak-…gh12');
  assert.ok(!JSON.stringify(view).includes('as-abcdefgh12'));
});

test('switching off the server login leaves it out', async () => {
  const { p } = pool([account('a')], { login: 'owner' });
  await p.update('server', { enabled: false });
  assert.deepEqual((await p.slots()).map((s) => s.id), ['a']);
});

test('reads the active profile of ~/.modal.toml', async () => {
  const home = await fs.mkdtemp(path.join(os.tmpdir(), 'modal-home-'));
  assert.equal(await serverModalLogin(home, {}), '');
  await fs.writeFile(path.join(home, '.modal.toml'), '[first]\ntoken_id = "ak-1"\n\n[second]\ntoken_id = "ak-2"\nactive = true\n');
  assert.equal(await serverModalLogin(home, {}), 'second');
  assert.equal(await serverModalLogin(home, { MODAL_TOKEN_ID: 'ak', MODAL_TOKEN_SECRET: 'as' }), 'environment token');
  await fs.rm(home, { recursive: true, force: true });
});
