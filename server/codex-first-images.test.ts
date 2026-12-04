import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { codexRequestPrompt, generateImagesCodexFirst } from './codex-first-images.js';
import type { ChatGptImageRequest } from './chatgpt-images.js';

test('pictures: Codex first, ChatGPT only for what Codex missed, order kept', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cf-'));
  const req = (id: string): ChatGptImageRequest => ({ id, prompt: `picture ${id}`, aspect: '9:16', outputPath: path.join(dir, `${id}.png`) });
  const requests = [req('a'), req('b'), req('c')];
  const codexTried: string[] = []; let chatAsked: string[] = [];
  const made = await generateImagesCodexFirst({ engine: { provider: 'claude' }, workDir: dir, requests, codex: { codexBin: 'codex' },
    makeCodex: async (r) => { codexTried.push(r.id); if (r.id !== 'b') await fs.writeFile(r.outputPath, Buffer.alloc(20_000)); },
    makeChatGpt: async (o) => { chatAsked = o.requests.map((r) => r.id); for (const r of o.requests) await fs.writeFile(r.outputPath, Buffer.alloc(20_000)); return Object.assign([...o.requests], { lastMessage: 'ok', logPath: '' }); } });
  assert.deepEqual(chatAsked, ['b']);
  assert.deepEqual(codexTried.filter((id) => id === 'b').length, 2, 'Codex tries a missed picture twice');
  assert.deepEqual(made.map((r) => r.id), ['a', 'b', 'c']); assert.equal(made.byCodex, 2);
  await fs.rm(dir, { recursive: true, force: true });
});

test('pictures: no Codex CLI -> straight to ChatGPT; prompt carries aspect and design notes', async () => {
  let asked = 0;
  const made = await generateImagesCodexFirst({ engine: { provider: 'claude' }, workDir: os.tmpdir(), requests: [{ id: 'x', prompt: 'p', aspect: '9:16', outputPath: '/nonexistent/x.png' }], codex: {},
    makeChatGpt: async (o) => { asked = o.requests.length; return Object.assign([] as ChatGptImageRequest[], { lastMessage: 'signed out', logPath: '' }); } });
  assert.equal(asked, 1); assert.equal(made.length, 0); assert.equal(made.lastMessage, 'signed out');
  assert.match(codexRequestPrompt({ id: 'c', prompt: 'Cover', aspect: '9:16', outputPath: '', designed: true, references: ['/r.png'] }), /vertical 9:16[\s\S]*DESIGNED[\s\S]*reference/);
});
