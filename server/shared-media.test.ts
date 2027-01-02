import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import express from 'express';
import { openLinks, sharedMediaRoutes, sharedPassword } from './shared-media.js';

test('shared video: only with the password, only the listed file, guesses are limited', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'pr-watch-')); const file = path.join(dir, 'guide.mp4'); await fs.writeFile(file, '0123456789');
  const config = path.join(dir, 'shared.json'); process.env.PRACTIREEL_SHARED_MEDIA_FILE = config;
  const save = async (password: string, secret: string) => fs.writeFile(config, JSON.stringify({ ...await sharedPassword(password, secret), items: { guide: { file, title: 'Guide <1>' } } }));
  await save('open-me', 's1');
  const app = express(); sharedMediaRoutes(app, express); app.use((_req, res) => void res.status(418).end());
  const server = app.listen(0, '127.0.0.1'); await new Promise((r) => server.once('listening', r));
  t.after(async () => { server.close(); server.closeAllConnections(); delete process.env.PRACTIREEL_SHARED_MEDIA_FILE; await fs.rm(dir, { recursive: true, force: true }); });
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/watch`;
  const get = (url: string, headers: Record<string, string> = {}) => fetch(base + url, { redirect: 'manual', headers });
  const enter = (password: string, ip: string) => fetch(`${base}/guide`, { method: 'POST', redirect: 'manual', body: new URLSearchParams({ password }), headers: { 'cf-connecting-ip': ip } });

  const ask = await (await get('/guide')).text(); assert.match(ask, /type="password"/); assert.ok(!ask.includes('<video') && !ask.includes('Guide <1>'));
  assert.equal((await get('/guide/video')).status, 302);
  assert.equal((await get('/guide/video', { cookie: 'pr_watch=9999999999999.bad' })).status, 302);
  for (const bad of ['/other', '/constructor', '/__proto__', '/..%2Fshared.json']) assert.equal((await get(bad)).status, 404, bad);
  const wrong = await enter('nope', '1.1.1.1'); assert.equal(wrong.status, 401); assert.equal(wrong.headers.get('set-cookie'), null);

  const ok = await enter(' open-me ', '1.1.1.1'); assert.equal(ok.status, 303);
  const set = ok.headers.get('set-cookie')!; assert.match(set, /HttpOnly; Secure/); const cookie = set.split(';')[0];
  assert.match(await (await get('/guide', { cookie })).text(), /<video/);
  const part = await get('/guide/video', { cookie, range: 'bytes=2-4' }); assert.equal(part.status, 206); assert.equal(await part.text(), '234');
  assert.match(part.headers.get('cache-control')!, /private/); assert.match(part.headers.get('content-type')!, /video\/mp4/);
  assert.match((await get('/guide/video?download=1', { cookie })).headers.get('content-disposition')!, /attachment; filename="guide.mp4"/);

  const [link] = await openLinks(); const open = (url: string) => get(url.replace('/watch', '')); const inside = await open(link.path); assert.equal(inside.status, 303, 'the open link needs no password');
  assert.equal(inside.headers.get('location'), '/watch/guide'); assert.equal((await get('/guide/video', { cookie: inside.headers.get('set-cookie')!.split(';')[0] })).status, 200);
  assert.equal((await open(`${link.path.slice(0, -2)}__`)).headers.get('set-cookie'), null, 'a wrong key opens nothing');

  await save('new-one', 's2'); assert.equal((await open(link.path)).headers.get('set-cookie'), null, 'a new secret ends old open links');
  assert.equal((await get('/guide/video', { cookie })).status, 302, 'a new password ends old sessions');
  const tries = await Promise.all([...Array(14)].map(() => enter('guess', '2.2.2.2'))); assert.equal(tries.filter((r) => r.status === 429).length, 4);
  assert.equal((await enter('new-one', '2.2.2.2')).status, 429); assert.equal((await enter('new-one', '3.3.3.3')).status, 303);
});
