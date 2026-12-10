import assert from 'node:assert/strict';
import test from 'node:test';
import { needsYou, reelBucket, reelCounts, reelPage, type ListedReel } from './reel-list.js';
import { memberRoute } from './workspaces.js';

const NOW = Date.parse('2026-12-10T12:00:00Z');
const DAY = 86_400_000;
let n = 0;
function reel(state: NonNullable<ListedReel['reel']>['state'] | 'none' | 'stick-draft' | 'posted', daysAgo = 1): ListedReel {
  n += 1;
  const updatedAt = new Date(NOW - daysAgo * DAY).toISOString();
  const base = { id: `r${String(n).padStart(3, '0')}`, name: `Reel ${n}`, workspaceId: 'ananthu', createdAt: updatedAt, updatedAt };
  if (state === 'none') return { ...base, reel: null };
  if (state === 'stick-draft') return { ...base, reel: { kind: 'stick' } };
  if (state === 'posted') return { ...base, postedAt: updatedAt, reel: { state: 'completed', finishedAt: NOW - daysAgo * DAY } };
  return { ...base, reel: { state, finishedAt: NOW - daysAgo * DAY } };
}

test('reel list: each reel lands in the same bucket as the old phone list', () => {
  assert.equal(reelBucket(reel('posted')), 'posted');
  assert.equal(reelBucket(reel('none')), 'draft', 'not started');
  assert.equal(reelBucket(reel('stick-draft')), 'draft');
  assert.equal(reelBucket(reel('completed')), 'ready');
  assert.equal(reelBucket(reel('review')), 'turn');
  assert.equal(reelBucket(reel('running')), 'making');
  assert.equal(reelBucket(reel('stopped')), 'draft');
  assert.equal(reelBucket(reel('failed')), 'problem');
  assert.equal(reelBucket(reel('idle')), 'problem', 'the old list showed this as "Stopped with an error"');
});

test('reel list: "Needs you" is your turn, stopped reels and reels made in the last 14 days that are not posted', () => {
  assert.equal(needsYou(reel('review', 40), NOW), true);
  assert.equal(needsYou(reel('failed', 40), NOW), true);
  assert.equal(needsYou(reel('completed', 3), NOW), true);
  assert.equal(needsYou(reel('completed', 20), NOW), false, 'older ones wait under Ready');
  assert.equal(needsYou(reel('posted', 1), NOW), false);
  assert.equal(needsYou(reel('running', 1), NOW), false);
});

test('reel list: pages of 20 with a cursor, counts for every group', () => {
  const rows = [...Array.from({ length: 45 }, (_, i) => reel('posted', i + 2)), reel('review', 30), reel('completed', 2), reel('completed', 30), reel('running', 0), reel('stick-draft', 5)];
  const first = reelPage(rows, 'all', undefined, 20, NOW);
  assert.equal(first.items.length, 20);
  assert.equal(first.next, '20');
  assert.deepEqual(first.counts, { needs: 2, making: 1, ready: 2, drafts: 1, posted: 45, all: 50 });
  assert.equal(first.items[0].reel?.state, 'running', 'newest first');
  const second = reelPage(rows, 'all', first.next, 20, NOW);
  const third = reelPage(rows, 'all', second.next, 20, NOW);
  assert.equal(third.items.length, 10);
  assert.equal(third.next, undefined, 'no more pages');
  const ids = [...first.items, ...second.items, ...third.items].map((r) => r.id);
  assert.equal(new Set(ids).size, 50, 'every reel once');
  assert.deepEqual(reelPage(rows, 'needs', undefined, 20, NOW).items.map((r) => reelBucket(r)), ['turn', 'ready'], 'your turn first');
  assert.equal(reelPage(rows, 'posted', '40', 20, NOW).items.length, 5);
  assert.equal(reelPage(rows, 'all', 'junk', 500, NOW).items.length, 50, 'a bad cursor starts at the top; at most 50 a page');
});

test('reel list: counts of an empty account', () => {
  assert.deepEqual(reelCounts([], NOW), { needs: 0, making: 0, ready: 0, drafts: 0, posted: 0, all: 0 });
});

test('reel list: customer logins may read their own list in pages, not the counts of every account', () => {
  assert.equal(memberRoute('GET', '/api/reels?group=needs&limit=3').allowed, true);
  assert.equal(memberRoute('GET', '/api/reels/accounts').allowed, false);
});
