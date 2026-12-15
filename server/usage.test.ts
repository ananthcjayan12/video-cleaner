import assert from 'node:assert/strict';
import test from 'node:test';
import { priceUsage } from './usage.js';

test('Codex $imagegen pictures are on the ChatGPT plan: nothing really paid, API price kept for comparison', () => {
  const priced = priceUsage({ kind: 'image', provider: 'codex-imagegen', images: 2 });
  assert.equal(priced.costUsd, 0); assert.ok(priced.apiUsd > 0.1);
  assert.ok(priceUsage({ kind: 'image', provider: 'gemini', images: 1 }).costUsd > 0);
});

test('ElevenLabs voice is priced as ElevenLabs, not Gemini TTS (owner, 2026-12-15)', async () => {
  const { priceUsage, ELEVENLABS_VOICE_USD_PER_SECOND, TTS_USD_PER_SECOND } = await import('./usage.js');
  assert.equal(priceUsage({ kind: 'tts', provider: 'elevenlabs', audioSeconds: 50 }).costUsd, 50 * ELEVENLABS_VOICE_USD_PER_SECOND);
  assert.equal(priceUsage({ kind: 'tts', provider: 'gemini', audioSeconds: 50 }).costUsd, 50 * TTS_USD_PER_SECOND);
});

test('usage metered before a reel exists moves into the reel (script -> voice -> reel)', async () => {
  const { moveUsage, sidecarUsageFile, readUsage } = await import('./usage.js');
  const os = await import('node:os'); const { promises: fsp } = await import('node:fs'); const pathMod = await import('node:path');
  const dir = await fsp.mkdtemp(pathMod.join(os.tmpdir(), 'usage-move-'));
  const ready = pathMod.join(dir, 'mentor-1.json'); const voice = pathMod.join(dir, 'voice.m4a'); const reel = pathMod.join(dir, 'reel', 'usage.jsonl');
  assert.equal(sidecarUsageFile(ready), pathMod.join(dir, 'mentor-1.usage.jsonl'));
  assert.equal(sidecarUsageFile(voice), `${voice}.usage.jsonl`);
  await fsp.writeFile(sidecarUsageFile(ready), JSON.stringify({ kind: 'text', provider: 'anthropic', task: 'script', at: 'x', profile: 'in-house', costUsd: 0.1, apiUsd: 0.1 }) + '\n');
  assert.equal(await moveUsage(sidecarUsageFile(ready), sidecarUsageFile(voice)), 1);
  await fsp.appendFile(sidecarUsageFile(voice), JSON.stringify({ kind: 'tts', provider: 'gemini', task: 'voice', at: 'y', profile: 'in-house', costUsd: 0.01, apiUsd: 0.01 }) + '\n');
  assert.equal(await moveUsage(sidecarUsageFile(voice), reel), 2);
  assert.deepEqual((await readUsage(reel)).map((entry) => entry.task), ['script', 'voice']);
  assert.equal(await moveUsage(sidecarUsageFile(voice), reel), 0); // already moved: nothing happens
  await fsp.rm(dir, { recursive: true, force: true });
});
