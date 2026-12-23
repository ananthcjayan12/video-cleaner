import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { cleanupStep, encodeKey, reelMediaToKeep, removeReelMedia, signR2, type R2Config } from './media-store.js';

// Amazon's published Signature V4 examples (S3 docs: "Signature Calculations for the Authorization Header" and
// "Authenticating Requests: Using Query Parameters"), with their example key.
const example: R2Config = { accountId: 'x', accessKeyId: 'AKIAIOSFODNN7EXAMPLE', secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY', bucket: 'examplebucket' };
const endpoint = { host: 'examplebucket.s3.amazonaws.com', region: 'us-east-1', bucketInPath: false };
const now = new Date('2013-05-24T00:00:00Z');

test('signing matches Amazon\'s example: GET with a header signature', () => {
  const { headers } = signR2(example, { method: 'GET', key: 'test.txt', headers: { Range: 'bytes=0-9' }, payloadHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', now, endpoint });
  assert.match(headers.authorization, /Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41$/);
  assert.match(headers.authorization, /SignedHeaders=host;range;x-amz-content-sha256;x-amz-date,/);
});

test('signing matches Amazon\'s example: a presigned link', () => {
  const { url } = signR2(example, { method: 'GET', key: 'test.txt', expiresSeconds: 86400, now, endpoint });
  assert.ok(url.endsWith('X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404'), url);
  assert.ok(url.startsWith('https://examplebucket.s3.amazonaws.com/test.txt?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAIOSFODNN7EXAMPLE%2F20130524%2Fus-east-1%2Fs3%2Faws4_request'));
});

test('R2 links: the bucket in the path, region auto, keys encoded', () => {
  const r2: R2Config = { ...example, accountId: 'acc123', bucket: 'practireel-media' };
  assert.ok(signR2(r2, { method: 'GET', key: 'reels/a/b c.mp4', expiresSeconds: 60, now }).url.startsWith('https://acc123.r2.cloudflarestorage.com/practireel-media/reels/a/b%20c.mp4?'));
  assert.equal(encodeKey("x/it's (1).mp4"), 'x/it%27s%20%281%29.mp4');
});

test('cleanup: a day after posting; unposted reels get a notice at 14 days and go 2 days later unless kept', () => {
  const DAY = 86_400_000; const t = Date.parse('2026-12-14T00:00:00Z'); const at = (days: number) => new Date(t - days * DAY).toISOString();
  assert.equal(cleanupStep({ createdAt: at(3), postedAt: at(0.5) }, t), 'none');
  assert.equal(cleanupStep({ createdAt: at(3), postedAt: at(1) }, t), 'posted');
  assert.equal(cleanupStep({ createdAt: at(30), postedAt: at(5), mediaCleanedAt: at(4) }, t), 'none');
  assert.equal(cleanupStep({ createdAt: at(13) }, t), 'none');
  assert.equal(cleanupStep({ createdAt: at(20), finishedAt: t - 5 * DAY }, t), 'none'); // remade 5 days ago
  assert.equal(cleanupStep({ createdAt: at(14) }, t), 'notice');
  assert.equal(cleanupStep({ createdAt: at(15), cleanupNoticeAt: at(1) }, t), 'none');
  assert.equal(cleanupStep({ createdAt: at(16), cleanupNoticeAt: at(2) }, t), 'remove-unposted');
  assert.equal(cleanupStep({ createdAt: at(16), cleanupNoticeAt: at(2), keepMedia: true }, t), 'none');
  assert.equal(cleanupStep({ createdAt: at(16), postedAt: at(3), busy: true }, t), 'none'); // being posted or made
});

test('cleanup removes videos, voice tracks, frame folders and working picture folders; covers, pictures and JSON stay', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'reel-clean-'));
  const put = async (rel: string, bytes = 10) => { await fs.mkdir(path.dirname(path.join(dir, rel)), { recursive: true }); await fs.writeFile(path.join(dir, rel), Buffer.alloc(bytes)); };
  for (const rel of ['auto/base.mp4', 'auto/speech-master.wav', 'auto/shots/s1.mp4', 'auto/captions-glass-frames/f1.png', 'exports/reel-auto-reel.mp4', 'auto/sound-mix.m4a',
    'broll/codex-work/seg-01-png/seg-01.png', 'auto/hybrid-broll/seg-02.png', 'picture-library/old-seg-03.png']) await put(rel, 100);
  for (const rel of ['project.json', 'auto/job.json', 'exports/cover.png', 'thumb-pose/p.png', 'broll/b1.png']) await put(rel);
  const outside = path.join(dir, '..', `${path.basename(dir)}-upload.mov`); await fs.writeFile(outside, Buffer.alloc(50));
  assert.equal(await removeReelMedia(dir, [outside]), 950);
  for (const rel of ['project.json', 'auto/job.json', 'exports/cover.png', 'thumb-pose/p.png', 'broll/b1.png']) assert.ok(await fs.stat(path.join(dir, rel)), rel);
  for (const rel of ['auto/base.mp4', 'auto/shots', 'auto/captions-glass-frames', 'exports/reel-auto-reel.mp4', 'broll/codex-work', 'auto/hybrid-broll', 'picture-library']) assert.equal(await fs.stat(path.join(dir, rel)).catch(() => null), null, rel);
});

test('a reel brought back from R2 is not cleaned again for 3 days', () => {
  const t = Date.parse('2026-12-19T00:00:00Z'); const at = (days: number) => new Date(t - days * 86_400_000).toISOString();
  assert.equal(cleanupStep({ createdAt: at(30), postedAt: at(10), mediaRestoredAt: at(1) }, t), 'none');
  assert.equal(cleanupStep({ createdAt: at(30), postedAt: at(10), mediaRestoredAt: at(3) }, t), 'posted');
});

test('before cleanup: videos, AI face clips, pictures and the source go to R2; rendered frames and Codex scratch do not', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'reel-keep-'));
  const put = async (rel: string) => { await fs.mkdir(path.dirname(path.join(dir, rel)), { recursive: true }); await fs.writeFile(path.join(dir, rel), 'x'); };
  for (const rel of ['exports/r-auto-reel.mp4', 'auto/hybrid-talking/seg-04.mp4', 'auto/hybrid-talking/seg-04.mp4.head.json', 'auto/hybrid-broll/seg-02.png',
    'auto/motion-layer-frames/f1.png', 'broll/codex-work/s/s.png', 'project.json', 'exports/cover.jpg']) await put(rel);
  const source = path.join(dir, '..', `${path.basename(dir)}-src.mov`); await fs.writeFile(source, 'x');
  const kept = (await reelMediaToKeep(dir, [source])).map(([, name]) => name).sort();
  assert.deepEqual(kept, [`_uploads/${path.basename(source)}`, 'auto/hybrid-broll/seg-02.png', 'auto/hybrid-talking/seg-04.mp4', 'auto/hybrid-talking/seg-04.mp4.head.json', 'exports/r-auto-reel.mp4']);
});

test('disk short of space: unposted reels with no slot go after 2 days (untouched for a day); queued and kept reels stay', () => {
  const DAY = 86_400_000; const t = Date.parse('2026-12-23T00:00:00Z'); const at = (days: number) => new Date(t - days * DAY).toISOString();
  const reel = { createdAt: at(4), updatedAt: at(3), pressure: true };
  assert.equal(cleanupStep(reel, t), 'remove-unposted');
  assert.equal(cleanupStep({ ...reel, pressure: false }, t), 'none'); // normal days: the 14 + 2 day rule
  assert.equal(cleanupStep({ ...reel, queued: true }, t), 'none'); // waits for its slot
  assert.equal(cleanupStep({ ...reel, keepMedia: true }, t), 'none');
  assert.equal(cleanupStep({ ...reel, busy: true }, t), 'none');
  assert.equal(cleanupStep({ ...reel, createdAt: at(1), updatedAt: at(1) }, t), 'none'); // made yesterday
  assert.equal(cleanupStep({ ...reel, updatedAt: at(0.5) }, t), 'none'); // someone worked on it today
  assert.equal(cleanupStep({ ...reel, createdAt: at(10), finishedAt: t - 1 * DAY }, t), 'none'); // remade yesterday
  assert.equal(cleanupStep({ ...reel, postedAt: at(0.5) }, t), 'none'); // posted reels keep their day
  assert.equal(cleanupStep({ ...reel, mediaRestoredAt: at(1) }, t), 'none'); // just brought back from R2
});
