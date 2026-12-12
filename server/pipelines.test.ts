import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const configDir = await fs.mkdtemp(path.join(os.tmpdir(), 'pl-'));
process.env.VIDEO_CLEANER_CONFIG_DIR = configDir;
const { STEPS, STEP_DEFAULTS, claudeFreeSetting, stillNeedsClaude, swapClaude, healthState, isLimitError, loadStepHealth, modelFacts, reportStep, stepById } = await import('./pipelines.js');
const { generateImagesCodexFirst } = await import('./codex-first-images.js');
type Req = import('./chatgpt-images.js').ChatGptImageRequest;

test('pipeline map: every step is unique, belongs to a pipeline, and editable steps have a default', () => {
  assert.equal(new Set(STEPS.map((s) => s.id)).size, STEPS.length);
  for (const step of STEPS) {
    assert.ok(['camera', 'hybrid', 'stick', 'brand'].includes(step.pipeline), step.id);
    if (step.kind === 'text') assert.ok(step.legacy, `${step.id} follows an older shared setting`);
    if (step.kind === 'image' || step.kind === 'video') assert.ok(!step.providers.length || STEP_DEFAULTS[step.id]?.main, `${step.id} has today's engine as default`);
    if (!step.providers.length) assert.ok(step.fixed, `${step.id} says why it is fixed`);
  }
  assert.equal(STEP_DEFAULTS['cutaway-animate'].main?.resolution, '360p');
  assert.equal(stepById('cutaway-plan')?.legacy, 'planning');
});

test('backup only on "cannot run" errors, never on a bad answer', () => {
  for (const text of ['Claude CLI: You have hit your usage limit', '429 Too Many Requests', 'Gemini: RESOURCE_EXHAUSTED quota', 'codex exited 1: Not logged in', 'Flow refused the prompt', 'overloaded_error 529'])
    assert.equal(isLimitError(new Error(text)), true, text);
  for (const text of ['Model returned invalid JSON', 'keepRanges must not be empty'])
    assert.equal(isLimitError(new Error(text)), false, text);
});

test('health: amber after a failure or backup in the last 3 days, green when it worked since', async () => {
  const now = Date.now();
  assert.equal(healthState(undefined), 'idle');
  assert.equal(healthState({ lastOk: now }), 'good');
  assert.equal(healthState({ lastOk: now - 1000, lastErrorAt: now }), 'warn');
  assert.equal(healthState({ lastOk: now, lastErrorAt: now - 1000 }), 'good');
  assert.equal(healthState({ lastOk: now, backupAt: now - 5 * 86400_000 }), 'good');
  await reportStep('clean', { ok: false, error: new Error('usage limit') });
  await reportStep('clean', { ok: true, backup: 'codex-cli · gpt-5' });
  const saved = JSON.parse(await fs.readFile(path.join(configDir, 'step-health.json'), 'utf8'));
  assert.equal(saved.clean.backupEngine, 'codex-cli · gpt-5'); assert.match(saved.clean.lastError, /usage limit/);
  assert.equal(healthState((await loadStepHealth()).clean), 'warn');
});

test('model ratings: known families rated, unknown ones left unrated', () => {
  assert.equal(modelFacts('claude-opus-5-5')?.intelligence, 5);
  assert.equal(modelFacts('claude-haiku-5-5')?.cost, 1);
  assert.equal(modelFacts('Omni 1.2 Flash')?.makes, 'video');
  assert.equal(modelFacts('gemini-3.8-flash')?.variant, 'Flash');
  assert.equal(modelFacts('some-new-model-x'), null);
});

test('pictures step: ChatGPT first with Codex backup; no backup leaves the missing ones', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'plimg-'));
  const req = (id: string): Req => ({ id, prompt: id, aspect: '9:16', outputPath: path.join(dir, `${id}.png`) });
  const order: string[] = [];
  const makeChatGpt = async (o: { requests: Req[] }) => { for (const r of o.requests) { order.push(`chat:${r.id}`); if (r.id === 'a') await fs.writeFile(r.outputPath, Buffer.alloc(20_000)); } return Object.assign(o.requests.filter((r) => r.id === 'a'), { lastMessage: '', logPath: '' }); };
  const makeCodex = async (r: Req) => { order.push(`codex:${r.id}`); await fs.writeFile(r.outputPath, Buffer.alloc(20_000)); };
  const made = await generateImagesCodexFirst({ engine: { provider: 'claude' }, workDir: dir, requests: [req('a'), req('b')], codex: { codexBin: 'codex' }, order: ['chatgpt', 'codex'], step: 'cover-picture', makeChatGpt, makeCodex });
  assert.deepEqual(order, ['chat:a', 'chat:b', 'codex:b']); assert.deepEqual(made.map((r) => r.id), ['a', 'b']);
  assert.equal((await loadStepHealth())['cover-picture'].backupEngine, 'Codex image gen');
  order.length = 0;
  const solo = await generateImagesCodexFirst({ engine: { provider: 'claude' }, workDir: dir, requests: [req('c')], codex: { codexBin: 'codex' }, order: ['codex'], makeCodex: async (r) => { order.push(`codex:${r.id}`); }, makeChatGpt: async () => { throw new Error('ChatGPT must not run without a backup'); } });
  assert.equal(solo.length, 0); assert.deepEqual(order, ['codex:c', 'codex:c']);
  await fs.rm(dir, { recursive: true, force: true });
});

test('writing step: main engine hits its limit -> backup runs once; a bad answer does not switch', async () => {
  const { generateStructuredText } = await import('./text-models.js');
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'pltext-'));
  const fake = (name: string, body: string) => { const file = path.join(dir, name); return fs.writeFile(file, `#!/usr/bin/env node\n${body}`).then(() => fs.chmod(file, 0o755)).then(() => file); };
  const limited = await fake('claude', `process.stderr.write('You have hit your usage limit'); process.exit(1);`);
  const codex = await fake('codex', `const fs = require('node:fs'); const a = process.argv.slice(2); fs.writeFileSync(a[a.indexOf('--output-last-message') + 1], JSON.stringify({ ok: 'backup' }));`);
  const schema = { type: 'object', properties: { ok: { type: 'string' } } };
  const out = await generateStructuredText({ choice: { provider: 'claude-cli', model: '', step: 'package', backup: { provider: 'codex-cli', model: '' } }, config: { claudeBin: limited, codexBin: codex }, workDir: dir, prompt: 'x', schema, outputName: 't1' });
  assert.deepEqual(out, { ok: 'backup' });
  assert.match((await loadStepHealth()).package.backupEngine ?? '', /codex-cli/);
  const broken = await fake('claude2', `process.stderr.write('Model returned invalid JSON'); process.exit(1);`);
  await assert.rejects(generateStructuredText({ choice: { provider: 'claude-cli', model: '', backup: { provider: 'codex-cli', model: '' } }, config: { claudeBin: broken, codexBin: codex }, workDir: dir, prompt: 'x', schema, outputName: 't2' }), /invalid JSON/);
  await fs.rm(dir, { recursive: true, force: true });
});

test('"Claude is out" switch: Claude steps move to Codex, everything else stays, and off changes nothing', () => {
  const on = { on: true, model: 'gpt-6.2-sol' }; const off = { on: false, model: '' };
  const text = stepById('package')!.providers; const image = stepById('cover-picture')!.providers; const flow = stepById('cutaway-animate')!.providers;
  const opus = { provider: 'claude-cli', model: 'claude-opus-5-5', effort: 'max' };
  assert.deepEqual(swapClaude(opus, on, text), { provider: 'codex-cli', model: 'gpt-6.2-sol', effort: 'xhigh' }, 'Codex has no max effort');
  assert.equal(swapClaude(opus, off, text), opus);
  const gemini = { provider: 'gemini', model: 'gemini-4-neon', effort: 'medium' };
  assert.equal(swapClaude(gemini, on, text), gemini, 'non-Claude engines untouched');
  assert.equal(swapClaude({ provider: 'anthropic', model: 'claude-opus-5-5' }, on, text).provider, 'anthropic', 'the paid Claude API is not the plan limit');
  // picture step: Claude driving ChatGPT becomes Codex driving it; Codex image gen untouched
  const pic = claudeFreeSetting(STEP_DEFAULTS['cover-picture'], on, image);
  assert.equal(pic.main?.provider, 'codex-imagegen'); assert.equal(pic.backup?.provider, 'chatgpt-codex'); assert.equal(pic.backup?.model, 'gpt-6.2-sol'); assert.equal(pic.swapped, true);
  // a backup that lands on the main's engine is dropped (the same limit would stop both)
  const both = claudeFreeSetting({ main: opus, backup: { provider: 'codex-cli', model: 'gpt-6.2-astra' } }, on, text);
  assert.equal(both.main?.provider, 'codex-cli'); assert.equal(both.backup, null);
  // Flow: only Claude can drive it
  const anim = claudeFreeSetting(STEP_DEFAULTS['cutaway-animate'], on, flow);
  assert.equal(anim.swapped, false); assert.equal(stillNeedsClaude(anim.main, flow), true);
  assert.equal(stillNeedsClaude(swapClaude(opus, on, text), text), false);
  assert.equal(claudeFreeSetting({ main: gemini }, on, text).swapped, false);
});

test('writing step defaults (owner, 2026-12-12): planners on Opus 5.5 medium, the PDF guide on Sonnet 5.5 medium', () => {
  for (const id of ['broll-plan', 'reel-motion', 'stick-plan']) assert.deepEqual(STEP_DEFAULTS[id].main, { provider: 'claude-cli', model: 'claude-opus-5-5', effort: 'medium' }, id);
  assert.deepEqual(STEP_DEFAULTS['reel-guide'].main, { provider: 'claude-cli', model: 'claude-sonnet-5-5', effort: 'medium' });
  for (const id of ['broll-plan', 'reel-motion', 'stick-plan', 'reel-guide']) assert.ok(stepById(id)?.providers.includes('claude-cli'), `${id} can be changed in the console`);
});
