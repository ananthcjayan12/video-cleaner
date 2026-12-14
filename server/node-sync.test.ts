import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import express from 'express';
import { startNodeAgent } from './node-agent.js';
import { addNode, configureHub, heldUp, nodeRoutes, remadeBy, runOnNode, type Roots } from './nodes.js';
import { renderTrip } from './auto-reel.js';

// One trip per reel (owner, 2026-12-14): a hub and a render computer, each with its own folders, in one process.
const MB = 1024 * 1024;
let hubRoots: Roots; let nodeRoots: Roots; let agent: { stop: () => void }; let server: import('node:http').Server; let nodeId = '';
const P = 'data/projects/reel1';
const real = (roots: Roots, virtual: string) => path.join(roots.data, virtual.replace(/^data\//, ''));
const put = async (roots: Roots, virtual: string, bytes: number, fill = 'a', mtime?: number) => {
  const file = real(roots, virtual); await fs.mkdir(path.dirname(file), { recursive: true }); await fs.writeFile(file, Buffer.alloc(bytes, fill));
  if (mtime) await fs.utimes(file, mtime, mtime);
};
const has = (roots: Roots, virtual: string) => fs.stat(real(roots, virtual)).then(() => true, () => false);
const firstByte = async (roots: Roots, virtual: string) => (await fs.readFile(real(roots, virtual)))[0];

before(async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'node-sync-'));
  const roots = (name: string): Roots => ({ data: path.join(base, name, 'data'), config: path.join(base, name, 'config'), repo: path.join(base, name, 'repo'), home: path.join(base, name, 'home') });
  hubRoots = roots('hub'); nodeRoots = roots('node');
  configureHub({ registryFile: path.join(base, 'nodes.json'), roots: () => hubRoots });
  const { node, token } = await addNode('test node'); nodeId = node.id;
  const app = express(); app.use(express.json({ limit: '64mb' })); nodeRoutes(app, express);
  server = app.listen(0); const port = (server.address() as AddressInfo).port;
  // Fake render steps: "edit" makes the cut files; "compose" needs base.mp4 from the cut and makes the reel.
  agent = startNodeAgent({ hubUrl: `http://127.0.0.1:${port}`, token, roots: nodeRoots, pollMs: 200, log: () => undefined,
    info: async () => ({ name: 'test node' } as never),
    handlers: {
      'fake-edit': async () => {
        await put(nodeRoots, `${P}/auto/base.mp4`, 2 * MB, 'n'); await put(nodeRoots, `${P}/auto/video.mp4`, 2 * MB, 'v');
        await put(nodeRoots, `${P}/auto/speech-raw.wav`, 2 * MB, 'r'); await put(nodeRoots, `${P}/auto/speech-master.wav`, 2 * MB, 'm');
        await put(nodeRoots, `${P}/auto/edited-words.json`, 100, '{'.repeat(1)); await fs.writeFile(real(nodeRoots, `${P}/auto/edited-words.json`), '{"words":[]}');
        return { ok: true };
      },
      'fake-compose': async () => {
        const base = await firstByte(nodeRoots, `${P}/auto/base.mp4`).catch(() => 0);
        await put(nodeRoots, `${P}/auto/motion-layer-frames/f1.png`, 2 * MB, 'f'); await put(nodeRoots, `${P}/exports/reel.mp4`, 2 * MB, 'e');
        return { base: String.fromCharCode(base) };
      },
    } });
});
after(() => { agent?.stop(); server?.close(); });

const trip = (kind: string, stages: string[], cutHere = false) => runOnNode(nodeId, { kind, projectId: 'reel1', payload: {}, include: [P], writable: [P], skipDown: remadeBy(stages, cutHere), holdUp: true });

test('the rules: what is held, what a trip skips, which steps go together', () => {
  assert.equal(heldUp({ path: `${P}/auto/base.mp4`, size: 2 * MB, mtime: 0 }), true);
  assert.equal(heldUp({ path: `${P}/auto/video.mp4`, size: 2 * MB, mtime: 0 }), false); // cover frames
  assert.equal(heldUp({ path: `${P}/auto/speech-master.wav`, size: 2 * MB, mtime: 0 }), false); // speed and sound mix
  assert.equal(heldUp({ path: `${P}/auto/edit.json`, size: 2000, mtime: 0 }), false); // small
  assert.equal(heldUp({ path: `${P}/exports/reel.mp4`, size: 9 * MB, mtime: 0 }), false); // the reel itself
  const edit = new RegExp(remadeBy(['edit'])!);
  assert.ok(edit.test(`${P}/auto/shots/shot-001.mp4`)); assert.ok(edit.test(`${P}/auto/base.mp4`)); assert.ok(!edit.test(`${P}/auto/hybrid-talking/t1.mp4`));
  assert.ok(!new RegExp(remadeBy(['captions', 'compose'])!).test(`${P}/auto/base.mp4`)); // compose needs the cut
  const job = (compose: string) => ({ stages: [{ id: 'captions', label: '', state: 'pending' }, { id: 'compose', label: '', state: compose }] }) as never;
  assert.deepEqual(renderTrip(job('pending'), 'captions'), ['captions', 'compose']);
  assert.deepEqual(renderTrip(job('done'), 'captions'), ['captions']);
  assert.deepEqual(renderTrip(job('pending'), 'edit'), ['edit']);
});

test('a reel in two trips: big cut files stay on the render computer, then come back in the background', { timeout: 60_000 }, async () => {
  // Inputs on the hub, plus old shots from an earlier version that the cut makes again (never sent down).
  await put(hubRoots, `${P}/auto/hybrid-talking/t1.mp4`, 2 * MB, 't');
  await put(hubRoots, `${P}/auto/shots/shot-001.mp4`, 3 * MB, 'o');
  const one = await trip('fake-edit', ['edit']);
  assert.equal(await has(nodeRoots, `${P}/auto/hybrid-talking/t1.mp4`), true);
  assert.equal(await has(nodeRoots, `${P}/auto/shots/shot-001.mp4`), false, 'old shots were not sent down');
  assert.equal(one.timing?.copiedMb, 2);
  // Right away on the hub: the small files, the cut picture and the mastered voice; base.mp4 and the raw voice stay there.
  assert.equal(await has(hubRoots, `${P}/auto/edited-words.json`), true);
  assert.equal(await has(hubRoots, `${P}/auto/video.mp4`), true);
  assert.equal(await has(hubRoots, `${P}/auto/speech-master.wav`), true);
  assert.equal(await has(hubRoots, `${P}/auto/base.mp4`), false);
  assert.equal(one.timing?.held, 2);

  // The hub plans motion (small file) and still has an OLD base.mp4 from before: the node must keep its own.
  await fs.writeFile(real(hubRoots, `${P}/auto/motion.json`), '{}');
  await put(hubRoots, `${P}/auto/base.mp4`, 1 * MB, 'O', Math.floor(Date.now() / 1000) - 3600);
  const two = await trip('fake-compose', ['captions', 'compose'], true);
  assert.deepEqual(two.result, { base: 'n' }, 'compose used the cut made on the render computer');
  assert.equal(await has(nodeRoots, `${P}/auto/video.mp4`), true, 'its own cut files were not removed');
  assert.equal(await has(nodeRoots, `${P}/auto/motion.json`), true);
  assert.equal(await firstByte(hubRoots, `${P}/exports/reel.mp4`), 'e'.charCodeAt(0));
  assert.equal(await has(hubRoots, `${P}/auto/motion-layer-frames/f1.png`), false);
  assert.ok((two.timing?.copiedMb ?? 99) < 1, 'nothing big sent down for the second trip');

  // After the reel: everything kept comes back.
  const back = await runOnNode(nodeId, { kind: 'send-held', projectId: 'reel1', payload: { folders: [P] }, include: [], writable: [P] });
  assert.equal((back.result as { sent: number }).sent, 3);
  assert.equal(await firstByte(hubRoots, `${P}/auto/base.mp4`), 'n'.charCodeAt(0));
  assert.equal(await has(hubRoots, `${P}/auto/speech-raw.wav`), true);
  assert.equal(await has(hubRoots, `${P}/auto/motion-layer-frames/f1.png`), true);
  const again = await runOnNode(nodeId, { kind: 'send-held', projectId: 'reel1', payload: { folders: [P] }, include: [], writable: [P] });
  assert.equal((again.result as { sent: number }).sent, 0);
});

test('a file the hub made again after the node kept it: the hub copy wins', { timeout: 60_000 }, async () => {
  await trip('fake-edit', ['edit']); // base.mp4 held again
  await put(hubRoots, `${P}/auto/base.mp4`, 1 * MB, 'H', Math.floor(Date.now() / 1000) + 120); // remade on the hub, newer
  const two = await trip('fake-compose', ['captions', 'compose']); // the cut was made elsewhere since: the hub's copies are used
  assert.deepEqual(two.result, { base: 'H' });
});
