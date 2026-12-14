import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clockLabel, indiaSlot, nextSlot, nextStep, postMoment, queueOrder, requeue, type AutopilotRecord } from './mentor-autopilot.js';

const card = { day: '2026-12-14', plan: '2026-12-14', time: '09:00' };
const at = (iso: string) => new Date(iso);

test('autopilot: the planned time is India time; no time means the evening slot', () => {
  assert.equal(postMoment(card)?.toISOString(), '2026-12-14T03:30:00.000Z');
  assert.equal(postMoment({ day: '2026-12-14' })?.toISOString(), '2026-12-14T13:30:00.000Z');
  assert.equal(postMoment({ day: 'soon' }), null);
});

test('autopilot: wait, notify at the time, make 10 minutes after the notification', () => {
  assert.equal(nextStep(card, undefined, at('2026-12-14T03:29:00Z')), 'wait');
  assert.equal(nextStep(card, undefined, at('2026-12-14T03:30:00Z')), 'notify');
  const notified: AutopilotRecord = { id: 'mentor-x', account: 'personal', title: 't', day: card.day, time: '09:00', notifiedAt: '2026-12-14T03:30:20Z', state: 'notified', updatedAt: '' };
  assert.equal(nextStep(card, notified, at('2026-12-14T03:39:00Z')), 'wait');
  assert.equal(nextStep(card, notified, at('2026-12-14T03:40:20Z')), 'make');
  assert.equal(nextStep(card, { ...notified, state: 'making' }, at('2026-12-14T04:00:00Z')), 'none');
});

test('autopilot: asked-about scripts, unplanned scripts and long-gone times are left to the owner', () => {
  assert.equal(nextStep({ ...card, asked: true }, undefined, at('2026-12-14T04:00:00Z')), 'none');
  assert.equal(nextStep(undefined, undefined, at('2026-12-14T04:00:00Z')), 'none');
  assert.equal(nextStep(card, undefined, at('2026-12-14T10:00:00Z')), 'none');
});

test('autopilot: clock labels', () => {
  assert.equal(clockLabel('09:00'), '9 am');
  assert.equal(clockLabel('13:00'), '1 pm');
  assert.equal(clockLabel('19:30'), '7:30 pm');
});

test('queue: paused, a missed reel moves to the next slot and pushes the later ones on', () => {
  const times = ['09:00', '13:00', '19:00'];
  const now = at('2026-12-14T07:45:00Z'); // 1:15 pm India
  const items = [
    { id: 'a', day: '2026-12-14', time: '09:00' }, { id: 'b', day: '2026-12-14', time: '13:00' },
    { id: 'c', day: '2026-12-14', time: '19:00' }, { id: 'd', day: '2026-12-16', time: '09:00' },
  ];
  assert.deepEqual(requeue(items, times, now, true), [
    { id: 'a', day: '2026-12-14', time: '19:00', missed: true },
    { id: 'b', day: '2026-12-15', time: '09:00', missed: true },
    { id: 'c', day: '2026-12-15', time: '13:00', missed: false },
  ]);
  // already queued: nothing moves again until the next slot passes
  assert.deepEqual(requeue([{ id: 'a', day: '2026-12-14', time: '19:00' }, { id: 'b', day: '2026-12-15', time: '09:00' }], times, now, true), []);
});

test('queue: on, missed reels are left to the autopilot, but two reels never share a slot', () => {
  const times = ['09:00', '13:00', '19:00'];
  const now = at('2026-12-14T07:45:00Z');
  const items = [{ id: 'a', day: '2026-12-14', time: '09:00' }, { id: 'b', day: '2026-12-15', time: '09:00' }, { id: 'c', day: '2026-12-15', time: '09:00' }];
  assert.deepEqual(requeue(items, times, now, false), [{ id: 'c', day: '2026-12-15', time: '13:00', missed: false }]);
});

test('queue: a reel the owner placed keeps its slot; the reel there and the ones after it move one slot on', () => {
  const times = ['09:00', '13:00', '19:00'];
  const now = at('2026-12-14T17:00:00Z'); // 10:30 pm India
  const items = [
    { id: 'mentor-a', day: '2026-12-15', time: '09:00', movedFrom: '2026-12-14 19:00' }, // moved here earlier
    { id: 'mentor-b', day: '2026-12-15', time: '09:00' }, { id: 'mentor-c', day: '2026-12-15', time: '13:00' },
    { id: 'mentor-reel-x', day: '2026-12-15', time: '09:00', placedAt: '2026-12-14T16:55:00Z' }, // the owner squeezed it in
  ];
  assert.deepEqual(requeue(items, times, now, false), [
    { id: 'mentor-a', day: '2026-12-15', time: '13:00', missed: false },
    { id: 'mentor-b', day: '2026-12-15', time: '19:00', missed: false },
    { id: 'mentor-c', day: '2026-12-16', time: '09:00', missed: false },
  ]);
});

test('queue: same slot, the latest owner pick first, then the reel planned first, then by id', () => {
  const slot = { day: '2026-12-15', time: '09:00' };
  assert.ok(queueOrder({ id: 'z', ...slot, placedAt: '2026-12-14T10:00:00Z' }, { id: 'a', ...slot }) < 0);
  assert.ok(queueOrder({ id: 'z', ...slot, placedAt: '2026-12-14T12:00:00Z' }, { id: 'a', ...slot, placedAt: '2026-12-14T10:00:00Z' }) < 0);
  assert.ok(queueOrder({ id: 'z', ...slot, movedFrom: '2026-12-14 19:00' }, { id: 'a', ...slot }) < 0);
  assert.ok(queueOrder({ id: 'a', ...slot }, { id: 'b', ...slot }) < 0);
});

test('queue: no posting times means one evening slot a day; slots roll over to the next day', () => {
  assert.equal(nextSlot(at('2026-12-14T14:00:00Z'), []).toISOString(), '2026-12-15T13:30:00.000Z');
  assert.equal(nextSlot(at('2026-12-14T19:00:00Z'), ['09:00']).toISOString(), '2026-12-15T03:30:00.000Z');
  assert.deepEqual(indiaSlot(at('2026-12-14T19:00:00Z')), { day: '2026-12-15', time: '00:30' });
});
