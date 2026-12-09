import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { applyItemEdit, buildBrief, contentPlanFile, loadContentPlan, updatePlanItem, VIDEO_TYPES, type ContentPlan, type PlanItem } from './content-plan.js';

const item: PlanItem = { id: 'r15', n: 15, phase: 'p1', series: 'One inbox 1', tool: 'Chatwoot', hook: 'An Instagram DM waited 6 hours', business: 'boutique', signal: 'One inbox', say: ['AI agent is paid'], status: 'todo' };
const plan: ContentPlan = { title: 'Test plan', goal: 'g', sections: [], scriptRules: ['Open with the loss', 'End with comment PDF'], series: [], phases: [], items: [item] };

test('brief: hook, business, video type, honest lines and rules; corrections come before the rules', () => {
  const brief = buildBrief(plan, { ...item, notes: 'Use a saree shop in Thrissur' }, VIDEO_TYPES[0], 60);
  assert.match(brief, /^Reel 15 of Test plan\. Series: One inbox 1 \(Chatwoot\)\./);
  assert.match(brief, /Hook idea: An Instagram DM waited 6 hours/);
  assert.match(brief, /Video type: Owner story\..*About 60 seconds\./);
  assert.match(brief, /Say honestly on camera: AI agent is paid/);
  assert.ok(brief.indexOf("Owner's corrections") < brief.indexOf('Rules:'));
  assert.ok(brief.includes('- End with comment PDF'));
  assert.match(brief, /any business/); // never only shops
  assert.match(brief, /Example business \(only if it helps.*\): boutique/);
  assert.doesNotMatch(buildBrief(plan, { ...item, business: 'any' }, VIDEO_TYPES[0], 60), /Example business/);
});

test("brief: a plan's own audience and video-type wording replace the business defaults", () => {
  const doctor: ContentPlan = { ...plan, audience: 'Speak to patients and parents.', videoTypes: { demo: { label: 'Tier list', scriptHint: 'Rank 4 options C to S.' } } };
  const brief = buildBrief(doctor, item, VIDEO_TYPES.find((type) => type.id === 'demo')!, 60);
  assert.match(brief, /Video type: Tier list\. Rank 4 options C to S\. About 60 seconds\./);
  assert.match(brief, /Speak to patients and parents\./);
  assert.doesNotMatch(brief, /any business/);
  // A type the plan doesn't rename keeps the shared wording.
  assert.match(buildBrief(doctor, item, VIDEO_TYPES[0], 60), /Video type: Owner story\./);
});

test('brief: later parts of a series get the earlier scripts; other series only by title', () => {
  const part1: PlanItem = { ...item, id: 'r15', n: 15, series: 'One inbox 1', status: 'posted', updatedAt: '2026-12-01', script: { title: 'Rani lost a bride', lines: ['Rani of Nila Silks waited 6 hours.', 'One inbox fixed it.'] } };
  const other: PlanItem = { ...item, id: 'r14', n: 14, series: 'Deadline', status: 'posted', updatedAt: '2026-12-02', script: { title: 'WhatsApp rupee billing', lines: ['From 1 January…'] } };
  const later: PlanItem = { ...item, id: 'r17', n: 17, series: 'One inbox 3', status: 'posted', updatedAt: '2026-12-03', script: { title: 'Future part', lines: ['Not yet.'] } };
  const part2: PlanItem = { ...item, id: 'r16', n: 16, series: 'One inbox 2', status: 'todo' };
  const brief = buildBrief({ ...plan, items: [other, part1, part2, later] }, part2, VIDEO_TYPES[0], 60);
  assert.match(brief, /Earlier parts of this series.*same example, names and facts/);
  assert.match(brief, /Reel 15 "Rani lost a bride": Rani of Nila Silks waited 6 hours\./);
  assert.doesNotMatch(brief, /Not yet\./); // a later part is not "earlier"
  assert.match(brief, /other series.*"WhatsApp rupee billing"/);
  assert.doesNotMatch(brief, /From 1 January/); // other series: title only
  assert.ok(brief.indexOf('Earlier parts') < brief.indexOf('Rules:'));
  // Many long earlier scripts still fit in 3000 characters.
  const many = Array.from({ length: 12 }, (_, i): PlanItem => ({ ...part1, id: `x${i}`, n: i + 1, script: { title: `T${i}`, lines: Array(40).fill('word '.repeat(70)) } }));
  assert.ok(buildBrief({ ...plan, items: [...many, part2] }, part2, VIDEO_TYPES[0], 60).length <= 3000);
});

test('brief: never over 3000 characters, and long rules are cut before the corrections', () => {
  const long = { ...plan, scriptRules: Array.from({ length: 80 }, (_, i) => `Rule ${i} `.repeat(10)) };
  const brief = buildBrief(long, { ...item, notes: 'KEEP THIS NOTE' }, VIDEO_TYPES[1], 45);
  assert.ok(brief.length <= 3000);
  assert.ok(brief.includes('KEEP THIS NOTE'));
});

test('edits: only known video types, lengths and statuses are taken', () => {
  const next = applyItemEdit(item, { notes: 'x', videoType: 'nope', seconds: 33, status: 'posted', projectId: 'abc-1' });
  assert.equal(next.notes, 'x'); assert.equal(next.videoType, undefined); assert.equal(next.seconds, undefined);
  assert.equal(next.status, 'posted'); assert.equal(next.projectId, 'abc-1');
  const typed = applyItemEdit(item, { videoType: 'demo', seconds: 90, status: 'bogus', projectId: '../x' });
  assert.equal(typed.videoType, 'demo'); assert.equal(typed.seconds, 90); assert.equal(typed.status, 'todo'); assert.equal(typed.projectId, undefined);
  const scripted = applyItemEdit(item, { script: { title: 'T'.repeat(500), lines: ['a', 3, 'b'.repeat(900)] } });
  assert.equal(scripted.script!.title.length, 120); assert.deepEqual(scripted.script!.lines.map((line) => line.length), [1, 400]);
  assert.equal(applyItemEdit(item, { script: 'nope' }).script, undefined);
});

test('store: missing plan is null; quick edits in a row all stick', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'plan-'));
  process.env.VIDEO_CLEANER_BRANDS_DIR = dir;
  try {
    assert.equal(await loadContentPlan('acct'), null);
    await fs.mkdir(path.dirname(contentPlanFile('acct')), { recursive: true });
    await fs.writeFile(contentPlanFile('acct'), JSON.stringify(plan));
    await Promise.all([updatePlanItem('acct', 'r15', { notes: 'one' }), updatePlanItem('acct', 'r15', { videoType: 'talk' }), updatePlanItem('acct', 'r15', { status: 'scripting' })]);
    const saved = (await loadContentPlan('acct'))!.items[0];
    assert.deepEqual([saved.notes, saved.videoType, saved.status], ['one', 'talk', 'scripting']);
    assert.equal(await updatePlanItem('acct', 'missing', { notes: 'x' }), null);
  } finally { delete process.env.VIDEO_CLEANER_BRANDS_DIR; await fs.rm(dir, { recursive: true, force: true }); }
});
