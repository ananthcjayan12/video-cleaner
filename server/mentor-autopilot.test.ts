import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLARITY_REPAIR_TRIES, clarityRepairDue, clarityRepairNote, clockLabel, mentorWriteDecision, indiaSlot, lateAlertDue, LIMIT_TRIES, limitWait, nextSlot, nextStep, postMoment, queueOrder, requeue, type AutopilotRecord } from './mentor-autopilot.js';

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

test('queue (R7): a reel that already moved once for a missed time stops and waits in Needs you; the next reels keep their slots', () => {
  const times = ['09:00', '13:00', '19:00'];
  const now = at('2026-12-14T07:45:00Z'); // 1:15 pm India
  const items = [{ id: 'a', day: '2026-12-14', time: '09:00', missedOnce: true }, { id: 'b', day: '2026-12-14', time: '19:00' }, { id: 'f', day: '2026-12-14', time: '13:00', film: true, missedOnce: true }];
  assert.deepEqual(requeue(items, times, now, true), [
    { id: 'a', day: '2026-12-14', time: '09:00', missed: true, needs: true },
    { id: 'f', day: '2026-12-14', time: '19:00', missed: true }, // her own video keeps moving (2-day grace)
    { id: 'b', day: '2026-12-15', time: '09:00', missed: false },
  ]);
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

// ---- New rules reach the reels still to come (owner, 2026-12-15)
test('rewriteWait: the autopilot waits for a script being written again, up to 15 minutes past its slot', async () => {
  const { rewriteWait } = await import('./mentor-autopilot.js');
  const slot = new Date('2026-12-15T13:30:00Z'); // 7 pm India
  const since = '2026-12-15T13:20:00Z';
  assert.equal(rewriteWait(undefined, slot, new Date('2026-12-15T13:31:00Z')), false, 'no hold: nothing to wait for');
  assert.equal(rewriteWait(since, slot, new Date('2026-12-15T13:25:00Z')), true, 'before the slot');
  assert.equal(rewriteWait(since, slot, new Date('2026-12-15T13:44:00Z')), true, '14 min past the slot: still waits');
  assert.equal(rewriteWait(since, slot, new Date('2026-12-15T13:46:00Z')), false, '16 min past: the old script goes');
  assert.equal(rewriteWait('2026-12-15T10:00:00Z', slot, new Date('2026-12-15T13:00:00Z')), false, 'a hold left over for hours is ignored');
});

test('canRemake: only a reel the autopilot made, waiting for a slot more than 3 hours away (the owner: any time)', async () => {
  const { canRemake } = await import('./mentor-autopilot.js');
  const now = new Date('2026-12-15T04:00:00Z'); // 9:30 am India
  const base = { id: 'mentor-a', account: 'p', title: 't', day: '2026-12-15', time: '19:00', state: 'held' as const, narrationId: 'n1', projectId: 'p1', updatedAt: '' };
  assert.equal(canRemake(base, now), true, '7 pm is 9.5 hours away');
  assert.equal(canRemake({ ...base, time: '13:00' }, now), true, '1 pm is 3.5 hours away');
  assert.equal(canRemake({ ...base, time: '12:00' }, now), false, '12 pm is 2.5 hours away: keeps the old one');
  assert.equal(canRemake({ ...base, time: '12:00' }, now, true), true, 'the owner can still ask');
  assert.equal(canRemake({ ...base, kept: true }, now), false, 'kept by the owner');
  assert.equal(canRemake({ ...base, kept: true }, now, true), true);
  assert.equal(canRemake({ ...base, film: true }, now, true), false, 'her own video is never made again');
  assert.equal(canRemake({ ...base, narrationId: undefined }, now, true), false, 'a reel the owner added is not remade');
  assert.equal(canRemake({ ...base, state: 'making' }, now, true), false);
  assert.equal(canRemake(undefined, now, true), false);
});

test('oldRules: lower version than the account list; no list yet means nothing is old', async () => {
  const { oldRules } = await import('./mentor-autopilot.js');
  assert.equal(oldRules(undefined, 0), false);
  assert.equal(oldRules(undefined, 1), true);
  assert.equal(oldRules(3, 3), false);
  assert.equal(oldRules(2, 3), true);
});

// Owner, 2026-12-15: Pooja's 1 pm reel was approved "voice first", the screen was closed, and it vanished. An approved
// reel keeps its record and slot; the autopilot starts it 40 min before the slot (never sooner than 10 min after the approval).
test('approved reel: started 40 min before its slot, at least 10 min after the approval; late moves on', async () => {
  const { approvedStep, approvedStartAt } = await import('./mentor-autopilot.js');
  const base: AutopilotRecord = { id: 'mentor-g', account: 'smile-craft-pooja', title: 'Night grinding', day: '2026-12-15', time: '13:00', state: 'approved',
    approved: { at: '2026-12-15T04:00:00Z', reel: false }, narrationId: 'n', updatedAt: '' }; // approved 9:30 am for 1 pm
  assert.equal(approvedStartAt(base)?.toISOString(), '2026-12-15T06:50:00.000Z', '12:20 pm India');
  assert.equal(approvedStep(base, at('2026-12-15T06:49:00Z')), 'wait');
  assert.equal(approvedStep(base, at('2026-12-15T06:50:00Z')), 'make');
  // approved at 12:54 pm for 1 pm (what happened): she may still be listening, so not before 1:04 pm
  const late = { ...base, approved: { at: '2026-12-15T07:24:00Z', reel: false } };
  assert.equal(approvedStartAt(late)?.toISOString(), '2026-12-15T07:34:00.000Z');
  assert.equal(approvedStep(late, at('2026-12-15T07:30:00Z')), 'wait');
  assert.equal(approvedStep(late, at('2026-12-15T07:34:00Z')), 'make');
  assert.equal(approvedStep(base, at('2026-12-15T14:00:00Z')), 'late', 'more than 6 hours past its slot: moved, not posted hours late');
  assert.equal(approvedStep({ ...base, state: 'making' }, at('2026-12-15T07:00:00Z')), 'none');
});

test('approved reel: posted as the plan says, never remade with new rules by itself (the owner can)', async () => {
  const { canRemake, postsAsTrial } = await import('./mentor-autopilot.js');
  assert.equal(postsAsTrial({}), 'performance', 'an unchecked automatic reel is a trial');
  assert.equal(postsAsTrial({ approved: { at: '', reel: true } }), undefined, 'approved: a normal post');
  assert.equal(postsAsTrial({ approved: { at: '', reel: true }, trial: true }), 'performance', 'approved, planned as a trial reel');
  assert.equal(postsAsTrial({ film: true }), undefined);
  assert.equal(postsAsTrial({ checked: { at: '', normal: true } }), undefined, 'edited and checked on the phone: a normal post');
  assert.equal(postsAsTrial({ checked: { at: '', normal: true }, trial: true }), undefined, 'the Save screen\'s choice wins over the plan');
  assert.equal(postsAsTrial({ checked: { at: '', normal: false }, approved: { at: '', reel: true } }), 'performance', 'edited, kept as a trial');
  const held: AutopilotRecord = { id: 'mentor-h', account: 'personal', title: 't', day: '2026-12-15', time: '19:00', state: 'held', narrationId: 'n', projectId: 'p',
    approved: { at: '2026-12-15T03:00:00Z', reel: true }, updatedAt: '' };
  assert.equal(canRemake(held, at('2026-12-15T04:00:00Z')), false);
  assert.equal(canRemake(held, at('2026-12-15T04:00:00Z'), true), true);
});

test('approved reel: keeps its slot in the queue and moves on like the others', () => {
  // your own reel placed at 9 am: the approved 9 am reel moves to 1 pm, the 1 pm script to 7 pm
  const items = [
    { id: 'mentor-reel-own', day: '2026-12-15', time: '09:00', placedAt: '2026-12-14T17:14:44Z' },
    { id: 'mentor-approved', day: '2026-12-15', time: '09:00' },
    { id: 'mentor-script', day: '2026-12-15', time: '13:00' },
  ];
  const moves = requeue(items, ['09:00', '13:00', '19:00'], at('2026-12-14T18:00:00Z'), false);
  assert.deepEqual(moves.map((m) => `${m.id} ${m.time}`), ['mentor-approved 13:00', 'mentor-script 19:00']);
});

test('overnight making: 10 pm to 6 am India time, for slots 2-32 hours away; batches stop at 6:30 am', async () => {
  const { isNight, nightCandidate, nightBatchUntil, nightSummary } = await import('./mentor-autopilot.js');
  const ist = (s: string) => new Date(`${s}+05:30`);
  assert.equal(isNight(ist('2026-12-15T21:59:00')), false);
  assert.equal(isNight(ist('2026-12-15T22:00:00')), true);
  assert.equal(isNight(ist('2026-12-16T05:59:00')), true);
  assert.equal(isNight(ist('2026-12-16T06:00:00')), false);
  const night = ist('2026-12-15T23:00:00');
  assert.equal(nightCandidate(ist('2026-12-16T09:00:00'), night), true); // tomorrow 9 am
  assert.equal(nightCandidate(ist('2026-12-16T19:00:00'), night), true); // tomorrow 7 pm
  assert.equal(nightCandidate(ist('2026-12-17T09:00:00'), night), false); // the day after: next night
  assert.equal(nightCandidate(ist('2026-12-16T00:30:00'), night), false); // too soon: the normal way
  assert.equal(nightCandidate(ist('2026-12-16T09:00:00'), ist('2026-12-15T15:00:00')), false); // daytime
  assert.equal(nightBatchUntil(ist('2026-12-16T19:00:00'), night), ist('2026-12-16T06:30:00').getTime());
  assert.equal(nightBatchUntil(ist('2026-12-16T19:00:00'), ist('2026-12-16T02:00:00')), ist('2026-12-16T06:30:00').getTime());
  assert.equal(nightBatchUntil(ist('2026-12-16T07:00:00'), night), ist('2026-12-16T05:00:00').getTime()); // 2 h before an early slot
  assert.deepEqual(nightSummary([{ title: 'Gum care', time: '19:00', state: 'held' }, { title: 'Braces', time: '09:00', state: 'held' }, { title: 'X', time: '13:00', state: 'failed' }]),
    { title: "Today's 2 reels are ready", body: '9 am Braces, 7 pm Gum care. 1 needs you: open Needs you.' });
  assert.equal(nightSummary([{ title: 'A', time: '09:00', state: 'making' }]), null);
});

test('R3: a made reel is never written a second time; a new version stops it; unmade scripts are rewritten in place', () => {
  const base = { replaces: true, old: true, inPlace: false, remake: false, rulesOnly: false, newTopic: false };
  // retry or rewrite of a reel made and waiting for its slot: no second script
  assert.deepEqual(mentorWriteDecision({ ...base, record: { state: 'held' } }), { made: 'It is made and waits for its slot: use "Make again" to change it.' });
  assert.deepEqual(mentorWriteDecision({ ...base, old: false, record: { state: 'making' } }), { made: 'It is being made or posted already.' });
  // a new topic for it: the made reel is stopped and a new script written
  assert.deepEqual(mentorWriteDecision({ ...base, newTopic: true, record: { state: 'held' } }), { write: 'new-topic' });
  assert.deepEqual(mentorWriteDecision({ ...base, newTopic: true, record: { state: 'approved' } }), { write: 'new-topic' });
  // never: her own video, a kept reel, one made by hand, one posting or posted
  assert.ok('made' in mentorWriteDecision({ ...base, newTopic: true, record: { state: 'held', film: true } }));
  assert.ok('made' in mentorWriteDecision({ ...base, newTopic: true, record: { state: 'held', kept: true } }));
  assert.ok('made' in mentorWriteDecision({ ...base, newTopic: true, record: { state: 'posting' } }));
  assert.deepEqual(mentorWriteDecision({ ...base, newTopic: true }), { made: 'It was made by hand.' });
  // not made yet: in place; a script that is gone with no record: a fresh one; rules refresh of a hand-made reel: left
  assert.deepEqual(mentorWriteDecision({ ...base, inPlace: true, record: { state: 'notified' } }), { write: 'in-place' });
  assert.deepEqual(mentorWriteDecision({ ...base, old: false }), { write: 'fresh' });
  assert.deepEqual(mentorWriteDecision({ ...base, old: false, replaces: false, rulesOnly: true }), { made: 'It was made by hand.' });
  assert.deepEqual(mentorWriteDecision({ ...base, remake: true, old: false, record: { state: 'held' } }), { write: 'remake' });
});

test('autopilot: an unfilmed reel switches to the AI face 90 min before its slot, never after it', async () => {
  const { filmAiDue } = await import('./mentor-autopilot.js');
  const slot = postMoment({ day: '2026-12-20', time: '13:00' })!; // 07:30 UTC
  assert.equal(filmAiDue(slot, at('2026-12-20T05:59:00Z')), false, '11:29 am: she can still film');
  assert.equal(filmAiDue(slot, at('2026-12-20T06:00:00Z')), true, '11:30 am');
  assert.equal(filmAiDue(slot, at('2026-12-20T07:29:00Z')), true);
  assert.equal(filmAiDue(slot, at('2026-12-20T07:30:00Z')), false, 'the slot is gone: the queue moves it');
});

test('autopilot: an unfilmed reel made with her AI face is a normal post, even where the old plan said trial', async () => {
  const { postsAsTrial } = await import('./mentor-autopilot.js');
  assert.equal(postsAsTrial({ filmAi: true }), undefined);
  assert.equal(postsAsTrial({ filmAi: true, trial: true }), undefined);
  assert.equal(postsAsTrial({}), 'performance', 'an unchecked automatic reel stays a trial');
});

test('autopilot: a script held only as hard to follow is written again by itself, twice at most, with time to make it', () => {
  const slot = at('2026-12-22T13:30:00Z'); const now = at('2026-12-21T13:30:00Z');
  assert.equal(clarityRepairDue({ clarityOnly: true, tries: 0, at: slot, now }), true);
  assert.equal(clarityRepairDue({ clarityOnly: true, tries: 1, at: slot, now }), true);
  assert.equal(clarityRepairDue({ clarityOnly: true, tries: CLARITY_REPAIR_TRIES, at: slot, now }), false);
  assert.equal(clarityRepairDue({ clarityOnly: false, tries: 0, at: slot, now }), false); // proof or promise: the owner's
  assert.equal(clarityRepairDue({ clarityOnly: true, tries: 0, at: slot, now: at('2026-12-22T12:30:00Z') }), false); // 60 min left
  assert.equal(clarityRepairDue({ clarityOnly: true, tries: 0, at: slot, now, rewriting: '2026-12-21T13:28:00Z' }), false); // being written
  assert.equal(clarityRepairDue({ clarityOnly: true, tries: 0, at: null, now }), false);
  assert.match(clarityRepairNote('A first-time viewer gets lost at line 2 (only makes sense on screen)'), /gets lost in this script\. The check said: line 2 \(only makes sense on screen\)\. .*say in words what it shows/);
});

test('autopilot: a reel stopped at the Claude usage limit waits for the reset; other errors are real failures', () => {
  const error = 'claude-practireel exited 1: {"api_error_status":429,"result":"You\'ve hit your 5-hour limit · resets 6:30pm (UTC)"}';
  const failedAt = Date.parse('2026-12-21T17:05:55Z'); const slot = postMoment({ day: '2026-12-22', time: '19:00' });
  assert.equal(limitWait({ error, failedAt, tries: 0, slot })?.toISOString(), '2026-12-21T18:31:00.000Z');
  assert.equal(limitWait({ error: 'ffmpeg exited 1', failedAt, tries: 0, slot }), null);
  assert.equal(limitWait({ error, failedAt, tries: LIMIT_TRIES, slot }), null);
  assert.equal(limitWait({ error, failedAt, tries: 0, slot: at('2026-12-21T12:00:00Z') }), null, 'more than 6 hours after its slot');
});

test('autopilot: a reel that is not ready is told once, 2 hours before its slot', () => {
  const limit = { until: '2026-12-22T12:31:00Z', tries: 1 };
  const base = { day: '2026-12-22', time: '19:00', state: 'making' as const, limit };
  assert.equal(lateAlertDue(base, at('2026-12-22T11:29:00Z')), false);
  assert.equal(lateAlertDue(base, at('2026-12-22T11:30:00Z')), true);
  assert.equal(lateAlertDue({ ...base, lateToldAt: 'x' }, at('2026-12-22T11:30:00Z')), false);
  assert.equal(lateAlertDue({ ...base, limit: undefined }, at('2026-12-22T11:30:00Z')), false, 'being made normally');
  assert.equal(lateAlertDue({ ...base, state: 'failed', limit: undefined, night: true }, at('2026-12-22T11:30:00Z')), true);
  assert.equal(lateAlertDue({ ...base, state: 'held' }, at('2026-12-22T11:30:00Z')), false);
});
