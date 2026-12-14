import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mentorCard } from './mentor-card.js';
import { nextStep, requeue } from './mentor-autopilot.js';
import { filmAlert, filmAlertText, filmDueText, filmOverdue, filmsIt, filmUrgency, quietHours, sortWeek, type WeekItem } from './mentor-week.js';

const at = (iso: string) => new Date(iso);
// Mon 21 Dec 2026, 1 pm India = 07:30 UTC
const slot = at('2026-12-21T07:30:00Z');

test('film: the mentor flag, or a real-camera format, makes a reel she films herself', () => {
  assert.equal(filmsIt({ film: true }), true);
  assert.equal(filmsIt({ format: 'real-camera talking head' }), true);
  assert.equal(filmsIt({ format: 'Real camera Q&A' }), true);
  assert.equal(filmsIt({ format: 'talking head listicle (AI face + voice, labelled)' }), false);
  assert.equal(filmsIt({ format: 'how it works (2D animation)' }), false);
  assert.equal(mentorCard({ format: 'real-camera talking head' }, '2026-12-21', '2026-12-14').film, true);
  assert.equal(mentorCard({ format: 'ranking', film: true }, '2026-12-21', '2026-12-14').film, true);
  assert.equal(mentorCard({ format: 'ranking' }, '2026-12-21', '2026-12-14').film, undefined);
});

test('film: the autopilot never makes a reel she films herself', () => {
  const card = { day: '2026-12-21', plan: '2026-12-14', time: '13:00', film: true };
  assert.equal(nextStep(card, undefined, at('2026-12-21T07:31:00Z')), 'none');
  assert.equal(nextStep({ ...card, film: undefined, format: 'real-camera talking head' }, undefined, at('2026-12-21T07:31:00Z')), 'none');
});

test('film: reminders when it arrives, 2 days before, 9 am on the day and 3 hours before; one at a time', () => {
  // arrives Mon 14 Dec 10 am India
  const mon = at('2026-12-14T04:30:00Z');
  const first = filmAlert(slot, [], mon);
  assert.equal(first?.kind, 'new');
  assert.equal(filmAlert(slot, first!.mark, at('2026-12-15T04:30:00Z')), null); // nothing until 2 days before
  const fri = at('2026-12-19T08:00:00Z'); // 48 h before minus 30 min
  const soon = filmAlert(slot, first!.mark, fri);
  assert.equal(soon?.kind, 'soon');
  const sent = [...first!.mark, ...soon!.mark];
  assert.equal(filmAlert(slot, sent, at('2026-12-20T05:00:00Z')), null);
  const morning = filmAlert(slot, sent, at('2026-12-21T03:35:00Z')); // 9:05 am on the day
  assert.equal(morning?.kind, 'morning');
  const sent2 = [...sent, ...morning!.mark];
  assert.equal(filmAlert(slot, sent2, at('2026-12-21T04:00:00Z')), null);
  const last = filmAlert(slot, sent2, at('2026-12-21T04:31:00Z')); // 2 h 59 before
  assert.equal(last?.kind, 'last');
  assert.equal(filmAlert(slot, [...sent2, ...last!.mark], at('2026-12-21T05:00:00Z')), null);
  assert.equal(filmAlert(slot, [], at('2026-12-21T07:31:00Z')), null); // its time is gone
});

test('film: a script that arrives late sends only the latest reminder, and none at night', () => {
  const late = filmAlert(slot, [], at('2026-12-21T05:00:00Z')); // 2.5 h before
  assert.equal(late?.kind, 'last');
  assert.deepEqual(late?.mark.sort(), ['last@2026-12-21T07:30:00.000Z', 'new'].sort());
  assert.equal(quietHours(at('2026-12-20T17:00:00Z')), true); // 10:30 pm India
  assert.equal(quietHours(at('2026-12-20T01:00:00Z')), true); // 6:30 am
  assert.equal(quietHours(at('2026-12-20T02:00:00Z')), false); // 7:30 am
  assert.equal(filmAlert(slot, [], at('2026-12-20T17:00:00Z')), null);
});

test('film: a moved reel is reminded again for its new slot', () => {
  const moved = at('2026-12-22T13:30:00Z'); // Tue 7 pm
  const old = ['new', 'soon@2026-12-21T07:30:00.000Z', 'morning@2026-12-21T07:30:00.000Z', 'last@2026-12-21T07:30:00.000Z'];
  assert.equal(filmAlert(moved, old, at('2026-12-21T08:00:00Z'))?.kind, 'soon');
});

test('film: colours and words as the time comes closer', () => {
  assert.equal(filmUrgency(slot, at('2026-12-17T04:30:00Z')), 'later');
  assert.equal(filmDueText(slot, at('2026-12-17T04:30:00Z')), 'Film by Sun');
  assert.equal(filmUrgency(slot, at('2026-12-20T04:30:00Z')), 'soon');
  assert.equal(filmDueText(slot, at('2026-12-20T04:30:00Z')), 'Film by tomorrow');
  assert.equal(filmUrgency(slot, at('2026-12-21T02:30:00Z')), 'due'); // 8 am on the day
  assert.equal(filmDueText(slot, at('2026-12-21T02:30:00Z')), 'Due in 5 h');
  assert.equal(filmDueText(slot, at('2026-12-21T07:00:00Z')), 'Due in 30 min');
  assert.equal(filmUrgency(slot, at('2026-12-21T08:00:00Z')), 'late');
});

test('film: not filmed by its time, it moves to the next slot even with auto posting on', () => {
  const now = at('2026-12-21T08:00:00Z');
  const moves = requeue([{ id: 'f', day: '2026-12-21', time: '13:00', film: true }, { id: 'ai', day: '2026-12-21', time: '13:00' }], ['09:00', '13:00', '19:00'], now, false);
  assert.deepEqual(moves, [{ id: 'f', day: '2026-12-21', time: '19:00', missed: true }]);
});

test('film: 2 days after its first time it stops moving and waits for her', () => {
  const card = { day: '2026-12-22', time: '19:00', movedFrom: '2026-12-21 13:00' };
  assert.equal(filmOverdue(card, at('2026-12-23T07:00:00Z')), false);
  assert.equal(filmOverdue(card, at('2026-12-23T08:00:00Z')), true);
  assert.equal(filmOverdue({ day: '2026-12-21', time: '13:00' }, at('2026-12-22T08:00:00Z')), false);
});

test('film: reminder words', () => {
  const text = filmAlertText('morning', 'Real-camera talking head', slot, at('2026-12-21T03:35:00Z'));
  assert.equal(text.title, "Today's 1 pm reel needs your video");
  assert.match(filmAlertText('new', 'X', slot, at('2026-12-14T04:30:00Z')).body, /^X: for Mon 21 Dec at 1 pm\./);
});

test('week: needs you, to film, ready, making, coming up, then posted (newest first)', () => {
  const item = (id: string, stage: WeekItem['stage'], day: string): WeekItem => ({ id, title: id, day, time: '13:00', stage });
  const order = sortWeek([item('p1', 'posted', '2026-12-14'), item('s', 'script', '2026-12-16'), item('p2', 'posted', '2026-12-15'), item('f2', 'film', '2026-12-21'), item('f1', 'film', '2026-12-18'), item('n', 'needs', '2026-12-20')]).map((x) => x.id);
  assert.deepEqual(order, ['n', 'f1', 'f2', 's', 'p2', 'p1']);
});
