import assert from 'node:assert/strict';
import test from 'node:test';
import type { PlanItem } from './content-plan.js';
import { planGroup, planTopicsPage, planVideoTypes, slimTopic } from './plan-topics.js';
import { memberRoute } from './workspaces.js';

const STATUSES: PlanItem['status'][] = ['posted', 'posted', 'making', 'scripting', 'skipped', 'todo'];
/** 50 numbered topics (first 6 in mixed states, the rest to do) + 3 in the topic bank (no number). */
function plan(): { items: PlanItem[] } {
  const items: PlanItem[] = [];
  for (let n = 1; n <= 50; n += 1) {
    items.push({ id: `r${n}`, n, phase: n <= 25 ? 'p1' : 'p2', series: `Series ${n}`, hook: `Hook ${n}`, status: STATUSES[n - 1] ?? 'todo',
      ...(n === 1 ? { script: { title: 'First reel', lines: ['one', 'two', 'three'] } } : {}) });
  }
  for (let b = 1; b <= 3; b += 1) items.push({ id: `b${b}`, phase: 'bank', series: 'Bank', hook: `Bank ${b}`, status: 'todo' });
  return { items };
}

test('plan topics: groups match the old plan page filters', () => {
  assert.equal(planGroup({ status: 'todo' }), 'todo');
  assert.equal(planGroup({ status: 'scripting' }), 'doing');
  assert.equal(planGroup({ status: 'making' }), 'doing');
  assert.equal(planGroup({ status: 'posted' }), 'posted');
  assert.equal(planGroup({ status: 'skipped' }), 'skipped', 'only under All');
});

test('plan topics: pages of 20 cover every topic once, in plan order, with the counts', () => {
  const all: string[] = []; let cursor: string | undefined; let pages = 0;
  do {
    const page = planTopicsPage(plan(), 'all', cursor, 20);
    all.push(...page.items.map((item) => item.id)); cursor = page.next; pages += 1;
    assert.deepEqual(page.counts, { todo: 48, doing: 2, posted: 2, all: 53 });
    assert.equal(page.posted, 2); assert.equal(page.total, 50, 'the topic bank has no number');
    assert.equal(page.nextId, 'r6', 'the first numbered topic still to do');
  } while (cursor);
  assert.equal(pages, 3);
  assert.deepEqual(all, plan().items.map((item) => item.id));
});

test('plan topics: To do starts with the next reel; a group with no more pages has no cursor', () => {
  const todo = planTopicsPage(plan(), 'todo');
  assert.equal(todo.items[0].id, 'r6'); assert.equal(todo.items.length, 20); assert.equal(todo.next, '20');
  const doing = planTopicsPage(plan(), 'doing');
  assert.deepEqual(doing.items.map((item) => item.id), ['r3', 'r4']); assert.equal(doing.next, undefined);
  assert.equal(planTopicsPage(plan(), 'all', '0', 500).items.length, 50, 'at most 50 a page');
  assert.equal(planTopicsPage(plan(), 'all', 'nonsense', 0).items[0].id, 'r1', 'a bad cursor or size falls back to the start and 20');
});

test('plan topics: the list carries no script text, only its title and length', () => {
  const first = planTopicsPage(plan(), 'posted').items[0];
  assert.deepEqual(first.script, { title: 'First reel', lines: 3 });
  assert.equal(JSON.stringify(slimTopic(plan().items[0])).includes('three'), false);
});

test('plan topics: a plan can rename the shared video types, same ids and mix', () => {
  const types = [{ id: 'story', label: 'Owner story', detail: 'd', scriptHint: 'h', faces: 3, sticks: 5, pictures: true }];
  assert.deepEqual(planVideoTypes({ videoTypes: { story: { label: 'Patient story' } } }, types)[0], { ...types[0], label: 'Patient story' });
  assert.deepEqual(planVideoTypes({}, types), types);
});

test('plan topics: customer logins may read their own plan a page at a time', () => {
  assert.equal(memberRoute('GET', '/api/content-plan/topics').allowed, true);
  assert.equal(memberRoute('GET', '/api/content-plan/about').allowed, true);
  assert.equal(memberRoute('GET', '/api/content-plan/items/r5').allowed, true);
  assert.equal(memberRoute('POST', '/api/content-plan/topics').allowed, false);
  assert.deepEqual(memberRoute('GET', '/api/projects/abc/row'), { allowed: true, projectId: 'abc' });
  assert.equal(memberRoute('POST', '/api/projects/abc/row').allowed, false);
});

test('planned reels: a doctor login may write the script, make it with her AI face, or film it after all (2026-12-20)', () => {
  assert.equal(memberRoute('POST', '/api/mentor-queue/mentor-abc-123/ai').allowed, true);
  assert.equal(memberRoute('POST', '/api/mentor-queue/mentor-abc-123/write').allowed, true);
  assert.equal(memberRoute('POST', '/api/mentor-queue/mentor-abc-123/film').allowed, true);
  assert.equal(memberRoute('POST', '/api/mentor-queue/mentor-abc-123/skip').allowed, false);
  assert.equal(memberRoute('POST', '/api/mentor-queue/mentor-abc-123/approve-script').allowed, false); // the owner approves a held script
  assert.equal(memberRoute('POST', '/api/mentor-queue/mentor-abc-123/post-now').allowed, false);
});
