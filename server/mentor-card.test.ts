import assert from 'node:assert/strict';
import { test } from 'node:test';
import { byPlanDay, mentorCard, mentorFacts, planDay } from './mentor-card.js';

test('mentor card: keeps what the plan says, the adapted reel, and drops junk', () => {
  const card = mentorCard({
    topic: ' Kids toothpaste ', format: 'how-to demo', seconds: '45', trial: true, why: 'Hold at 3 s was low', first_frame: 'Pea-size blob on a brush',
    inspiration: "@dentalsocial.co's reel, 5.2x their usual plays, 31 s. Hook: says ...", inspired_by: 'https://www.instagram.com/reel/ABC123/',
  }, '2026-12-15', '2026-12-13T00:00');
  assert.deepEqual(card, { day: '2026-12-15', plan: '2026-12-13', topic: 'Kids toothpaste', format: 'how-to demo', seconds: 45, trial: true,
    why: 'Hold at 3 s was low', firstFrame: 'Pea-size blob on a brush', adapts: { creator: 'dentalsocial.co', times: 5.2, url: 'https://www.instagram.com/reel/ABC123/' } });
  assert.equal(mentorFacts(card), 'Trial reel · how-to demo · 45 s');
  const bare = mentorCard({ trial: 'yes', seconds: -3, inspired_by: 'javascript:alert(1)', inspiration: 'not a reel' }, 'soon', undefined);
  assert.deepEqual(bare, { day: '', plan: '' });
});

test('mentor card: day tile and posting order', () => {
  assert.deepEqual(planDay('2026-12-13', '2026-12-13'), { weekday: 'SUN', date: '13', label: 'Sun 13 Dec', when: 'today' });
  assert.equal(planDay('2026-12-12', '2026-12-13').when, 'past');
  assert.equal(planDay('', '2026-12-13').label, 'No day set');
  const rows = [{ id: 'b', createdAt: '2', mentor: { day: '2026-12-15', plan: '' } }, { id: 'none', createdAt: '9' }, { id: 'a', createdAt: '1', mentor: { day: '2026-12-13', plan: '' } }];
  assert.deepEqual(byPlanDay(rows).map((r) => r.id), ['a', 'b', 'none']);
});
