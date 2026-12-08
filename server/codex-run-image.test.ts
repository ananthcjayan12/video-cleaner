import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { codexRunImage } from './broll.js';

// Frappe HR reel (2026-12-06): with three Codex runs at once, one run saved another run's picture and one saved a
// picture from hours earlier. The picture must come from the run's own generated_images/<session id>/ folder.
test('takes the picture from the run\'s own session folder, not another run\'s', async () => {
  const home = await fs.mkdtemp(path.join(os.tmpdir(), 'codex-home-'));
  const mine = path.join(home, 'generated_images', '01a24aa3-9618-73f3-8a85-6223effe9c6c');
  const other = path.join(home, 'generated_images', '01a24aa5-3295-7ee3-8cb6-8e8312a7fa87');
  await fs.mkdir(mine, { recursive: true }); await fs.mkdir(other, { recursive: true });
  await fs.writeFile(path.join(mine, 'exec-a.png'), Buffer.alloc(20_000, 1));
  await fs.writeFile(path.join(other, 'exec-b.png'), Buffer.alloc(20_000, 2)); // newer, but another run's
  const output = 'OpenAI Codex v0.170.0\n--------\nsession id: 01a24aa3-9618-73f3-8a85-6223effe9c6c\n--------';
  assert.equal(await codexRunImage(output, { CODEX_HOME: home }), path.join(mine, 'exec-a.png'));
});

test('a run that generated nothing is refused; no session id keeps the old behaviour', async () => {
  const home = await fs.mkdtemp(path.join(os.tmpdir(), 'codex-home-'));
  assert.equal(await codexRunImage('session id: 01a24b4c-f0f6-7c22-97cf-db7e6a0f079d', { CODEX_HOME: home }), null);
  assert.equal(await codexRunImage('no header here', { CODEX_HOME: home }), '');
});
