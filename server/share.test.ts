import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { shareRecipients, type PushSubscriber } from './push.js';
import { createShareKey, findShareKey, firstLink, isUsageLimit, retryTime, shareProblem, loadShares, saveShare, shareKeyFor, shareReply, sharedText, sharesToday, sweepShares, ThinkingLane, type Share } from './share.js';
import { memberRoute } from './workspaces.js';

test('a share key is stored as a hash, found by its Bearer header and replaced by a new one', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'share-')); const file = path.join(dir, 'share-keys.json');
  try {
    const first = await createShareKey(file, { username: 'pooja', role: 'member', account: 'smile-craft' });
    assert.match(first.key, /^prs_/);
    assert.ok(!(await readFile(file, 'utf8')).includes(first.key), 'the key itself is never written');
    assert.equal((await findShareKey(file, `Bearer ${first.key}`))?.account, 'smile-craft');
    assert.ok((await shareKeyFor(file, 'pooja', 'smile-craft'))?.lastUsedAt);
    assert.equal(await findShareKey(file, 'Bearer prs_wrongwrongwrongwrongwrong'), null);
    assert.equal(await findShareKey(file, undefined), null);
    const second = await createShareKey(file, { username: 'pooja', role: 'member', account: 'smile-craft' });
    assert.equal(await findShareKey(file, `Bearer ${first.key}`), null, 'the old shortcut stops working');
    assert.ok(await findShareKey(file, `Bearer ${second.key}`));
    await createShareKey(file, { username: 'owner', role: 'admin', account: 'personal' });
    assert.ok(await findShareKey(file, `Bearer ${second.key}`), "another login's key leaves this one alone");
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('what the shortcut sends: JSON text, a list, or plain text', () => {
  assert.deepEqual(sharedText({ text: ' https://www.instagram.com/reel/abc/?igsh=x ' }), { text: 'https://www.instagram.com/reel/abc/?igsh=x' });
  assert.deepEqual(sharedText({ text: ['https://a.example/1', 'caption'], notes: 'for kids' }), { text: 'https://a.example/1\ncaption', notes: 'for kids' });
  assert.deepEqual(sharedText('https://youtu.be/x'), { text: 'https://youtu.be/x' });
  assert.deepEqual(sharedText(undefined), { text: '' });
  assert.equal(firstLink('Look at this: https://www.instagram.com/reel/abc/.'), 'https://www.instagram.com/reel/abc/');
  assert.equal(firstLink('why gums bleed'), '');
});

test('the one-line reply says what happens next', () => {
  assert.match(shareReply({ isLink: true, ahead: 0, notifications: true }), /from this reel.*about 2 minutes.*tell you/);
  assert.match(shareReply({ isLink: false, ahead: 2, notifications: false }), /your idea.*2 shares are ahead.*turn on notifications/);
  assert.match(shareReply({ isLink: true, ahead: 0, notifications: true, note: true }), /this reel, with your note\./);
});

test('shares on disk: today count, and finished ones leave after a week', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'shares-'));
  try {
    const now = Date.now(); const day = 86_400_000;
    const base = { account: 'smile-craft', username: 'pooja', role: 'member' as const, input: 'https://x.example/1' };
    const shares: Share[] = [
      { ...base, id: 'a', state: 'done', createdAt: new Date(now - 8 * day).toISOString(), finishedAt: new Date(now - 8 * day).toISOString() },
      { ...base, id: 'b', state: 'waiting', createdAt: new Date(now - 8 * day).toISOString() },
      { ...base, id: 'c', state: 'done', createdAt: new Date(now - 1000).toISOString(), finishedAt: new Date(now).toISOString() },
    ];
    for (const share of shares) await saveShare(dir, share);
    assert.equal(sharesToday(await loadShares(dir), 'pooja', 'smile-craft', now), 1);
    await sweepShares(dir, now);
    assert.deepEqual((await loadShares(dir)).map((share) => share.id), ['b', 'c'], 'a waiting share is never swept');
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('the thinking lane runs 2 at a time in order and counts who is ahead', async () => {
  const lane = new ThinkingLane(2); const started: number[] = []; const release: Array<() => void> = [];
  const job = (n: number) => () => new Promise<void>((resolve) => { started.push(n); release.push(resolve); });
  assert.equal(lane.ahead(), 0); lane.add(job(1));
  assert.equal(lane.ahead(), 0); lane.add(job(2));
  assert.equal(lane.ahead(), 2); lane.add(job(3));
  assert.equal(lane.ahead(), 3);
  assert.deepEqual(started, [1, 2]);
  release[0]!(); await new Promise((resolve) => setTimeout(resolve, 10));
  assert.deepEqual(started, [1, 2, 3]);
});

test('script-ready pings go to the login that shared and to that account, once per phone', () => {
  const sub = (username: string, role: 'admin' | 'member', workspaceId: string | undefined, endpoint: string): PushSubscriber =>
    ({ username, role, workspaceId, subscription: { endpoint, keys: { p256dh: 'k', auth: 'a' } }, createdAt: '' });
  const all = [sub('owner', 'admin', 'ananthu', 'https://p/1'), sub('pooja', 'member', 'smile-craft', 'https://p/2'), sub('nurse', 'member', 'smile-craft', 'https://p/3'), sub('jithu', 'member', 'jithu', 'https://p/4'), sub('owner', 'admin', 'ananthu', 'https://p/1')];
  assert.deepEqual(shareRecipients(all, 'owner', 'smile-craft').map((s) => s.subscription.endpoint), ['https://p/1', 'https://p/2', 'https://p/3']);
  assert.deepEqual(shareRecipients(all, 'pooja', 'smile-craft').map((s) => s.username), ['pooja', 'nurse']);
});

test('a member may set up their own share key', () => {
  assert.equal(memberRoute('GET', '/api/share/setup').allowed, true);
  assert.equal(memberRoute('POST', '/api/share/setup').allowed, true);
  assert.equal(memberRoute('DELETE', '/api/share/setup').allowed, false);
  assert.equal(memberRoute('DELETE', '/api/stick/ready-scripts/share-abc').allowed, true);
  assert.equal(memberRoute('POST', '/api/stick/shares/abc/remove').allowed, true);
});

test('a usage limit waits for the reset instead of failing', () => {
  const message = "claude-practireel exited 1: {\"result\":\"You've hit your 5-hour limit · resets 9:10pm (UTC)\"}";
  assert.equal(isUsageLimit(message), true);
  assert.equal(isUsageLimit('yt-dlp: ERROR: login required'), false);
  const now = Date.parse('2026-12-10T20:45:00Z');
  assert.equal(new Date(retryTime(message, now)).toISOString(), '2026-12-10T21:11:00.000Z');
  assert.equal(new Date(retryTime("resets 1am (UTC)", now)).toISOString(), '2026-12-11T01:01:00.000Z', 'after midnight: the next day');
  assert.equal(retryTime('limit reached', now), now + 15 * 60_000);
  assert.match(shareProblem('yt-dlp: ERROR: this reel is private', true), /Upload the video/);
  assert.doesNotMatch(shareProblem('claude exited 1: {"x":1}', true), /claude/);
});

test('a member sees her own mentor week and can start an approved reel or upload a filmed one (server keeps her account)', () => {
  assert.equal(memberRoute('GET', '/api/mentor-queue?as=smile-craft-pooja').allowed, true);
  assert.equal(memberRoute('POST', '/api/mentor-queue/mentor-49184c8b-f6e/make').allowed, true);
  assert.equal(memberRoute('POST', '/api/mentor-queue/mentor-49184c8b-f6e/filmed').allowed, true);
  assert.equal(memberRoute('POST', '/api/mentor-queue/mentor-49184c8b-f6e/post-now').allowed, false, 'posting and moving stay the owner\'s');
  assert.equal(memberRoute('POST', '/api/mentor-queue/mentor-49184c8b-f6e/move').allowed, false);
  assert.equal(memberRoute('POST', '/api/mentor-queue/add-reel').allowed, false);
});
