import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GEMINI_STT_PROMPT, parseSilences, placeChunkWords, planChunks, sttProviderValue } from './stt.js';

test('silencedetect output becomes start/end pairs', () => {
  const stderr = '[silencedetect @ 0x1] silence_start: 0.96\n[silencedetect @ 0x1] silence_end: 1.6 | silence_duration: 0.64\n'
    + '[silencedetect @ 0x1] silence_start: 15.38\n[silencedetect @ 0x1] silence_end: 15.77 | silence_duration: 0.39\n[silencedetect @ 0x1] silence_start: 99.9\n';
  assert.deepEqual(parseSilences(stderr), [[0.96, 1.6], [15.38, 15.77]]);
});

test('chunks cut in the middle of pauses near the target length and cover the whole audio', () => {
  const silences: Array<[number, number]> = [[5.4, 5.8], [15.38, 15.77], [21.16, 21.7], [32.14, 32.62], [52.02, 52.44], [56.17, 56.76], [68.75, 69.32], [82.4, 83.23], [97.94, 98.89]];
  const chunks = planChunks(silences, 100.33);
  assert.equal(chunks[0][0], 0);
  assert.equal(chunks.at(-1)![1], 100.33);
  for (let i = 1; i < chunks.length; i += 1) assert.equal(chunks[i][0], chunks[i - 1][1], 'chunks are contiguous');
  for (const [a, b] of chunks.slice(0, -1)) {
    assert.ok(b - a >= 8 && b - a <= 28, `chunk ${a}-${b} has a usable length`);
    assert.ok(silences.some(([s, e]) => Math.abs((s + e) / 2 - b) < 1e-9), `cut at ${b} is inside a pause`);
  }
});

test('with no pauses the audio is still split into bounded chunks', () => {
  const chunks = planChunks([], 70);
  assert.ok(chunks.length >= 3);
  assert.ok(chunks.every(([a, b]) => b - a <= 28));
});

test('short audio is one chunk', () => {
  assert.deepEqual(planChunks([[3, 4]], 20), [[0, 20]]);
});

test('chunk words move onto the source timeline, stay in order and inside the chunk', () => {
  const words = placeChunkWords([
    { text: 'ഈ', start: 0.2, end: 0.4 }, { text: 'video', start: 0.1, end: 0.5 }, { text: ' ', start: 1, end: 2 },
    { text: 'late', start: 30, end: 31 }, { text: 'noend', start: 2 },
  ], 15.6, 32.4);
  assert.deepEqual(words.map((w) => w.text), ['ഈ', 'video', 'late', 'noend']);
  assert.equal(words[0].start, 15.8);
  assert.ok(words[1].start >= words[0].start, 'never moves backwards');
  assert.equal(words[2].end, 32.4, 'clamped to the chunk end');
  assert.ok(words.every((w) => w.end > w.start));
});

test('provider values fall back safely and the prompt keeps English in English letters', () => {
  assert.equal(sttProviderValue('gemini', 'elevenlabs'), 'gemini');
  assert.equal(sttProviderValue('whisper', 'elevenlabs'), 'elevenlabs');
  assert.match(GEMINI_STT_PROMPT, /English letters/);
  assert.match(GEMINI_STT_PROMPT, /Doctors-നും/);
});

test('a busy Gemini chunk waits, then moves to the fallback model', async () => {
  const { geminiChunk, geminiRetry, FALLBACK_GEMINI_STT_MODEL } = await import('./stt.js');
  const fs = await import('node:fs/promises'); const os = await import('node:os'); const path = await import('node:path');
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'stt-busy-')); const file = path.join(dir, 'c.mp3'); await fs.writeFile(file, 'x');
  const saved = { waits: geminiRetry.busyWaitsMs, fetch: globalThis.fetch };
  geminiRetry.busyWaitsMs = [1, 1, 1, 1];
  const calls: string[] = [];
  const ok = { candidates: [{ content: { parts: [{ text: JSON.stringify({ words: [{ text: 'hi', start: 0, end: 0.5 }] }) }] } }] };
  try {
    // Main model busy twice, fallback busy once, then fine.
    let n = 0;
    globalThis.fetch = (async (url: string) => { calls.push(String(url)); n += 1; return n <= 3 ? new Response('{"error":{"code":503}}', { status: 503 }) : Response.json(ok); }) as typeof fetch;
    const result = await geminiChunk('key', 'gemini-3.8-flash', file);
    assert.equal(result.words[0].text, 'hi');
    assert.equal(calls.length, 4);
    assert.ok(calls[0].includes('gemini-3.8-flash') && calls[1].includes('gemini-3.8-flash'));
    assert.ok(calls[2].includes(FALLBACK_GEMINI_STT_MODEL) && calls[3].includes(FALLBACK_GEMINI_STT_MODEL));
    // Always busy: gives up after 5 tries with the last error.
    calls.length = 0;
    globalThis.fetch = (async (url: string) => { calls.push(String(url)); return new Response('busy', { status: 503 }); }) as typeof fetch;
    await assert.rejects(geminiChunk('key', 'gemini-3.8-flash', file), /503/);
    assert.equal(calls.length, 5);
    // A bad key is not busy: no waiting ladder, three quick tries on the chosen model only.
    calls.length = 0;
    globalThis.fetch = (async (url: string) => { calls.push(String(url)); return new Response('bad key', { status: 400 }); }) as typeof fetch;
    await assert.rejects(geminiChunk('key', 'gemini-3.8-flash', file), /400/);
    assert.equal(calls.length, 3);
    assert.ok(calls.every((url) => url.includes('gemini-3.8-flash')));
  } finally {
    geminiRetry.busyWaitsMs = saved.waits; globalThis.fetch = saved.fetch; await fs.rm(dir, { recursive: true, force: true });
  }
});
