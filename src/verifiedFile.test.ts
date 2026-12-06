import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchVerifiedFile, mp4LooksWhole } from './verifiedFile.js';

const box = (type: string, body: number) => { const b = new Uint8Array(8 + body); new DataView(b.buffer).setUint32(0, 8 + body); b.set([...type].map((c) => c.charCodeAt(0)), 4); return b; };
const mp4 = () => new Blob([box('ftyp', 16), box('moov', 100), box('mdat', 1000)]);

test('a whole MP4 passes; cut short, missing moov or not an MP4 fails', async () => {
  assert.equal(await mp4LooksWhole(mp4()), null);
  const whole = new Uint8Array(await mp4().arrayBuffer());
  assert.match(String(await mp4LooksWhole(new Blob([whole.slice(0, whole.length - 300)]))), /cut short/);
  assert.match(String(await mp4LooksWhole(new Blob([box('ftyp', 16), box('mdat', 50)]))), /no moov/);
  assert.match(String(await mp4LooksWhole(new Blob([box('mdat', 50)]))), /not an MP4/);
});

test('a short or damaged download is fetched again; three bad ones fail instead of being saved', async () => {
  const whole = new Uint8Array(await mp4().arrayBuffer()); let calls = 0;
  const flaky = (async () => {
    calls++;
    const body = calls === 1 ? whole.slice(0, 500) : whole; // first try: the connection dropped part-way
    return new Response(body, { headers: { 'X-File-Size': String(whole.length) } });
  }) as typeof fetch;
  const file = await fetchVerifiedFile('/x', 'reel.mp4', 'video/mp4', { fetcher: flaky, waitMs: 1 });
  assert.equal(calls, 2); assert.equal(file.size, whole.length);
  const broken = (async () => new Response(whole.slice(0, 500))) as typeof fetch;
  await assert.rejects(fetchVerifiedFile('/x', 'reel.mp4', 'video/mp4', { fetcher: broken, waitMs: 1 }), /did not download properly/);
});
