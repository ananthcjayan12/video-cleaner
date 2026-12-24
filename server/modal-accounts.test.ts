import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { BUSY_REST_MS, BUSY_WAITS_MS, envFor, isModalBusyError, isModalLimitError, ModalPool, REST_MS, serverModalLogin, WARM_MS, validateModalToken, type ModalAccountRecord } from './modal-accounts.js';

const account = (id: string, extra: Partial<ModalAccountRecord> = {}): ModalAccountRecord =>
  ({ id, name: id, tokenId: `ak-${id}12345678`, tokenSecret: `as-${id}12345678`, addedAt: 0, models: 'ready', ...extra });

function pool(accounts: ModalAccountRecord[], options: { login?: string; now?: () => number; waits?: number[] } = {}) {
  const state = { accounts, serverOff: false };
  const p = new ModalPool({ load: () => state, save: async (a, off) => { state.accounts = a; state.serverOff = off; } },
    { serverLogin: async () => options.login ?? '', now: options.now, sleep: async (ms) => { options.waits?.push(ms); },
      modalCli: async () => { throw new Error('no bill'); } });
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
  // ...and normally again once the rest is over (clips at the same time spread over both).
  now += REST_MS + 1;
  const gate = deferred(); const picks = new Set<string>();
  const runs = Array.from({ length: 4 }, () => p.run(async (slot) => { picks.add(slot.id); await gate.promise; return slot.id; }));
  await new Promise((r) => setImmediate(r)); gate.resolve(); await Promise.all(runs);
  assert.deepEqual([...picks].sort(), ['a', 'b']);
});

test('warm GPU: the next clip goes to the account that just finished, until its machine has shut down', async () => {
  let now = 1000;
  const { p } = pool([account('a'), account('b'), account('c')], { now: () => now });
  const first = await p.run(async (slot) => { now += 60_000; return slot.id; });
  now += 5_000;
  for (let i = 0; i < 3; i += 1) { assert.equal(await p.run(async (slot) => slot.id), first); now += 30_000; }
  // A clip that is busy on the warm account does not block: a second clip at the same time goes elsewhere.
  const gate = deferred();
  const busy = p.run(async (slot) => { await gate.promise; return slot.id; });
  await new Promise((r) => setImmediate(r));
  assert.notEqual(await p.run(async (slot) => slot.id), first);
  gate.resolve(); assert.equal(await busy, first);
  // Cold again after WARM_MS: back to taking turns.
  now += WARM_MS + 1;
  const picks = new Set<string>(); for (let i = 0; i < 3; i += 1) { picks.add(await p.run(async (slot) => slot.id)); now += WARM_MS + 1; }
  assert.equal(picks.size, 3);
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

test('each face clip lands on its reel with the account that paid, then the bill corrects it', async () => {
  const { runWithUsage, readUsage, summarizeUsage } = await import('./usage.js');
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'modal-meter-'));
  const file = path.join(dir, 'usage.jsonl'); const pendingFile = path.join(dir, 'pending.jsonl');
  let now = Date.parse('2026-12-11T10:00:00Z');
  const state = { accounts: [account('jithu', { name: 'Jithu' })], serverOff: false };
  const bills: Record<string, Array<{ object_id: string; cost: string }>> = {
    server: [{ object_id: 'ap-owner000001', cost: '0.10' }, { object_id: 'ap-owner000001', cost: '0.05' }],
    'ak-jithu12345678': [{ object_id: 'ap-jithu000001', cost: '0.40' }],
  };
  const asked: string[] = [];
  const p = new ModalPool({ load: () => state, save: async () => undefined }, {
    serverLogin: async () => 'owner', now: () => now, pendingFile,
    modalCli: async (args, env) => { if (args[1] === 'summary') throw new Error('no bill'); asked.push(args.join(' ')); return JSON.stringify(bills[env.MODAL_TOKEN_ID ?? 'server'] ?? []); },
  });
  await runWithUsage({ file, task: 'hybrid-make' }, async () => {
    let n = 0;
    await Promise.all([1, 2].map(() => p.run(async (slot, seen) => { seen(slot.id === 'server' ? 'ap-owner000001' : 'ap-jithu000001'); now += 200_000; n += 1; return n; }, { meter: 'AI face' })));
  });
  let s = summarizeUsage(await readUsage(file));
  assert.equal(s.faces.clips, 2); assert.equal(s.faces.estimated, true);
  assert.deepEqual(Object.keys(s.faces.byAccount).sort(), ['Jithu', "This server's login (owner)"]);
  assert.ok(s.byTask['AI face'].costUsd > 0);
  // Too soon: Modal has not closed the hour yet.
  assert.equal(await p.settle(), 0); assert.equal(asked.length, 0);
  now += 2 * 3600_000;
  assert.equal(await p.settle(), 2);
  assert.ok(asked.every((a) => a.startsWith('billing report --start 2026-12-10')));
  s = summarizeUsage(await readUsage(file));
  assert.equal(s.faces.estimated, false);
  assert.equal(s.faces.byAccount.Jithu.usd, 0.4); assert.equal(s.faces.byAccount["This server's login (owner)"].usd, 0.15);
  assert.equal(s.faces.usd, 0.55); assert.equal(s.faces.clips, 2);
  assert.equal((await fs.readFile(pendingFile, 'utf8')).trim(), '');
  await fs.rm(dir, { recursive: true, force: true });
});

test('a clip the bill never shows keeps its estimate and is dropped after 3 days', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'modal-meter-'));
  const pendingFile = path.join(dir, 'pending.jsonl');
  let now = 0;
  const p = new ModalPool({ load: () => ({ accounts: [], serverOff: false }), save: async () => undefined }, { serverLogin: async () => 'owner', now: () => now, pendingFile, modalCli: async () => '[]' });
  await fs.writeFile(pendingFile, JSON.stringify({ appId: 'ap-missing00001', accountId: 'server', account: 'owner', file: path.join(dir, 'u.jsonl'), estimateUsd: 0.1, at: 0, task: 'AI face', profile: 'in-house' }) + '\n');
  now = 2 * 3600_000; assert.equal(await p.settle(), 0); assert.match(await fs.readFile(pendingFile, 'utf8'), /ap-missing/);
  now = 4 * 86_400_000; assert.equal(await p.settle(), 0); assert.equal((await fs.readFile(pendingFile, 'utf8')).trim(), '');
  await fs.rm(dir, { recursive: true, force: true });
});

test("spend reads each account's monthly bill", async () => {
  const q = new ModalPool({ load: () => ({ accounts: [account('jithu', { name: 'Jithu' })], serverOff: false }), save: async () => undefined }, {
    serverLogin: async () => 'owner',
    modalCli: async (_args, env) => JSON.stringify(env.MODAL_TOKEN_ID ? { metered_cost: '0.05', billed_cost: '0', adjustments: { credits: '-0.05' } } : { metered_cost: '35.3', billed_cost: '4.26', adjustments: { credits: '-30' } }),
  });
  const spend = await q.spend();
  assert.deepEqual(spend.map((s) => [s.name, s.meteredUsd, s.billedUsd, s.creditsUsd]), [["This server's login (owner)", 35.3, 4.26, 30], ['Jithu', 0.05, 0, 0.05]]);
});

const APP_CREATE = 'Modal InfiniteTalk failed (exit 1): RESOURCE_EXHAUSTED App create rate limit exceeded. Please wait and retry. for /modal.client.ModalClient/AppCreate';

test('busy: "wait and retry" waits and tries the same account again, without resting it', async () => {
  const waits: number[] = []; let calls = 0;
  const { p } = pool([account('a'), account('b')], { waits });
  const result = await p.run(async (slot) => { calls += 1; if (calls <= 2) throw new Error(APP_CREATE); return slot.id; });
  assert.equal(calls, 3);
  assert.equal(waits.length, 2);
  assert.ok(waits[0] >= BUSY_WAITS_MS[0] * 0.8 && waits[0] <= BUSY_WAITS_MS[0] * 1.2 && waits[1] >= BUSY_WAITS_MS[1] * 0.8, String(waits));
  assert.ok(!(await p.view()).accounts.find((v) => v.id === result)?.restingUntil);
});

test('busy: after the last wait the clip moves on and the account rests only briefly', async () => {
  let now = 1000; const waits: number[] = [];
  const { p } = pool([account('a'), account('b')], { now: () => now, waits });
  const result = await p.run(async (slot) => { if (slot.id === 'a') throw new Error(APP_CREATE); return slot.id; });
  assert.equal(result, 'b');
  assert.equal(waits.length, BUSY_WAITS_MS.length);
  assert.equal((await p.view()).accounts.find((v) => v.id === 'a')?.restingUntil, now + BUSY_REST_MS);
});

test('busy vs limit: slowing down is not running out of money', () => {
  assert.ok(isModalBusyError(APP_CREATE));
  assert.ok(isModalBusyError('429 Too Many Requests'));
  assert.ok(!isModalBusyError('Workspace spend limit reached for this billing cycle'));
  assert.ok(!isModalBusyError('RESOURCE_EXHAUSTED: out of credits'));
});

function billed(accounts: ModalAccountRecord[], bills: Record<string, number>) {
  const clock = { now: 1000, down: false };
  const state = { accounts, serverOff: false };
  const p = new ModalPool({ load: () => state, save: async (a) => { state.accounts = a; } }, { serverLogin: async () => 'owner', now: () => clock.now,
    modalCli: async (_args, env) => { if (clock.down) throw new Error('offline'); return JSON.stringify({ metered_cost: String(bills[state.accounts.find((a) => a.tokenId === env.MODAL_TOKEN_ID)?.id ?? 'server'] ?? 0) }); } });
  /** One clip after the bills are read again. */
  const next = async () => { clock.now += 11 * 60_000; return p.run(async (slot) => slot.id); };
  return { p, state, clock, next };
}

test('rounds of $30: one account at a time, then the next, then a second round; a new account joins', async () => {
  const bills: Record<string, number> = { server: 36.8, jithu: 48.9, pooja: 0 };
  const { p, state, clock, next } = billed([account('jithu'), account('pooja')], bills);
  // Several at the same time too: nothing spreads.
  assert.deepEqual(await Promise.all([1, 2, 3].map(() => p.run(async (slot) => { await new Promise((r) => setImmediate(r)); return slot.id; }))), ['pooja', 'pooja', 'pooja']);
  assert.equal((await p.view()).accounts.find((v) => v.id === 'pooja')?.untilUsd, 30);
  bills.pooja = 29.5; assert.equal(await next(), 'pooja');
  bills.pooja = 30.1; assert.equal(await next(), 'jithu'); // round 2: the one furthest along is finished first
  assert.equal((await p.view()).accounts.find((v) => v.id === 'jithu')?.untilUsd, 60);
  bills.jithu = 60.2; assert.equal(await next(), 'server');
  state.accounts = [...state.accounts, account('new')]; assert.equal(await next(), 'new');
  clock.down = true; assert.equal(await next(), 'new'); // the last bills read still count
  clock.down = false; for (const id of Object.keys(bills)) bills[id] = 0; // a new month
  const first = await next(); bills[first] = 5; assert.equal(await next(), first);
  bills[first] = 31; assert.notEqual(await next(), first);
});

test('rounds of $30: clips the bill does not show yet count too', async () => {
  const { p, clock } = billed([account('pooja')], { server: 36, pooja: 29.5 });
  assert.equal(await p.run(async (slot) => { clock.now += 3600_000; return slot.id; }), 'pooja');
  assert.equal(await p.run(async (slot) => slot.id), 'server');
});

test('rounds of $30: a limit still moves the clip on, so the reel keeps its face', async () => {
  const { p } = billed([account('pooja')], { server: 36, pooja: 5 });
  assert.equal(await p.run(async (slot) => { if (slot.id === 'pooja') throw new Error('Workspace is out of credits'); return slot.id; }), 'server');
  assert.equal(await p.run(async (slot) => slot.id), 'server'); // while it rests
});
