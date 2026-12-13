import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clockLabel, nextStep, postMoment, type AutopilotRecord } from './mentor-autopilot.js';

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
