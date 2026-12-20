import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { Word } from './project-store.js';
import { recordUsage } from './usage.js';

/** Speech-to-text returns the project's transcript.json word schema: { id, text, start, end } in source seconds. */
export type SttProvider = 'gemini' | 'elevenlabs';
export type Transcript = { text: string; words: Word[]; language?: string; provider: SttProvider; model: string;
  /** Word times from ElevenLabs forced alignment (Gemini's own times are only ~±0.3-0.8 s). */
  aligned?: 'elevenlabs' };
export type SttConfig = {
  provider: SttProvider; ffmpegBin: string; workDir: string;
  geminiApiKey?: string; geminiModel?: string; elevenLabsApiKey?: string;
  onProgress?: (done: number, total: number) => void;
};

export const DEFAULT_GEMINI_STT_MODEL = 'gemini-3.8-flash';

export function sttProviderValue(value: unknown, fallback: SttProvider): SttProvider {
  return value === 'gemini' || value === 'elevenlabs' ? value : fallback;
}

// Captions show English as English: Malayalam (or Hindi, Tamil…) in its own script, every English word in Latin letters.
export const GEMINI_STT_PROMPT = [
  'Transcribe this talking-head audio word for word for on-screen captions.',
  'Write words in the language spoken, in its own script (Malayalam in Malayalam script).',
  'EVERY English word the speaker says (including everyday loanwords like social media, video, doctors, clinic, digital marketing,',
  'reach, views, series, tips, tricks, okay) must be written in English letters with normal English spelling, never in another script.',
  "When a Malayalam suffix is attached to an English word, write the English word in English and the suffix in Malayalam joined with",
  "a hyphen, e.g. 'Doctors-നും', 'Clinic-ൽ', 'Video-യിൽ'. Keep fillers, repeats and false starts exactly as spoken; do not clean up.",
  'Give EVERY word with its start and end time in seconds from the start of this audio, as precise as you can (to 0.05 s).',
  'Return JSON only: {"language": string, "words": [{"text": string, "start": number, "end": number}]}',
].join(' ');

function run(command: string, args: string[]) {
  return new Promise<{ stdout: Buffer; stderr: string }>((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    const out: Buffer[] = []; let stderr = '';
    child.stdout.on('data', (chunk: Buffer) => out.push(chunk));
    child.stderr.on('data', (chunk) => { stderr += String(chunk); });
    child.on('error', reject);
    child.on('close', (code) => code === 0 ? resolve({ stdout: Buffer.concat(out), stderr }) : reject(new Error(`${path.basename(command)} failed (${code}): ${stderr.slice(-600)}`)));
  });
}

/** Parse FFmpeg silencedetect output into [start, end] pairs. */
export function parseSilences(stderr: string): Array<[number, number]> {
  const silences: Array<[number, number]> = []; let open: number | null = null;
  for (const match of stderr.matchAll(/silence_(start|end): (-?[\d.]+)/g)) {
    const value = Math.max(0, Number(match[2]));
    if (match[1] === 'start') open = value; else if (open !== null) { silences.push([open, value]); open = null; }
  }
  return silences;
}

/**
 * Choose chunk boundaries for transcription. Long audio makes word timestamps drift, so audio is cut into
 * ~target-second pieces, always in the middle of a pause so no word is split.
 */
export function planChunks(silences: Array<[number, number]>, duration: number, target = 18, min = 8, max = 28): Array<[number, number]> {
  const chunks: Array<[number, number]> = [];
  let start = 0;
  while (duration - start > max) {
    const candidates = silences.map(([a, b]) => (a + b) / 2).filter((mid) => mid - start >= min && mid - start <= max);
    const cut = candidates.length ? candidates.reduce((best, mid) => Math.abs(mid - start - target) < Math.abs(best - start - target) ? mid : best) : start + target;
    chunks.push([start, cut]); start = cut;
  }
  chunks.push([start, duration]);
  return chunks.filter(([a, b]) => b - a > 0.05);
}

type RawWord = { text?: unknown; start?: unknown; end?: unknown };
/** Shift chunk-relative words onto the source timeline, keep them inside the chunk and in order. */
export function placeChunkWords(raw: RawWord[], chunkStart: number, chunkEnd: number) {
  const words: Array<{ text: string; start: number; end: number }> = [];
  let floor = chunkStart;
  for (const item of raw) {
    const text = String(item.text ?? '').trim();
    const start = Number(item.start); const end = Number(item.end);
    if (!text || !Number.isFinite(start)) continue;
    // A word placed past the chunk end still keeps 50 ms so it never collapses to zero length.
    const s = Math.min(chunkEnd - 0.05, Math.max(floor, chunkStart + start));
    const e = Math.min(chunkEnd, Math.max(s + 0.05, chunkStart + (Number.isFinite(end) ? end : start + 0.3)));
    words.push({ text, start: round(s), end: round(e) }); floor = s;
  }
  return words;
}
const round = (value: number) => Math.round(value * 1000) / 1000;

async function audioDuration(ffmpegBin: string, file: string) {
  const { stderr } = await run(ffmpegBin, ['-hide_banner', '-i', file, '-f', 'null', '-']).catch((error) => ({ stderr: String(error), stdout: Buffer.alloc(0) }));
  const match = [...stderr.matchAll(/time=(\d+):(\d+):([\d.]+)/g)].at(-1);
  if (!match) throw new Error('Could not read the analysis audio duration');
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

/** Second model for a chunk when the chosen one keeps saying it is busy (503/429/500): a different capacity pool. */
export const FALLBACK_GEMINI_STT_MODEL = 'gemini-3.7-flash';
/** Waits before each retry of one chunk (ms). Busy errors wait; other errors (bad JSON, no words) retry at once. Tests shrink these. */
export const geminiRetry = { busyWaitsMs: [2_000, 5_000, 15_000, 30_000] };
const isBusy = (status: number) => status === 503 || status === 429 || status === 500 || status === 502 || status === 504;

export async function geminiChunk(apiKey: string, model: string, file: string, seconds = 0) {
  const body = JSON.stringify({
    contents: [{ parts: [{ inline_data: { mime_type: 'audio/mpeg', data: (await fs.readFile(file)).toString('base64') } }, { text: GEMINI_STT_PROMPT }] }],
    generationConfig: { temperature: 0, responseMimeType: 'application/json' },
  });
  const fallback = model === FALLBACK_GEMINI_STT_MODEL ? undefined : FALLBACK_GEMINI_STT_MODEL;
  // Busy spikes (2026-12-07: one 503 sank a whole reel after three instant retries) get waits, then the fallback model.
  const waits = geminiRetry.busyWaitsMs;
  let lastError: unknown; let busyCount = 0; let otherCount = 0;
  while (busyCount <= waits.length && otherCount < 3) {
    const useModel = fallback && busyCount >= 2 ? fallback : model;
    let busy = false;
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(useModel)}:generateContent`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey }, body,
      });
      if (!response.ok) { busy = isBusy(response.status); throw new Error(`Gemini transcription failed (${useModel}): ${response.status} ${(await response.text()).slice(0, 400)}`); }
      const data: any = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((part: any) => part.text ?? '').join('') ?? '';
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed?.words)) throw new Error('Gemini returned no words array');
      await recordUsage({ kind: 'stt', provider: 'gemini', model: useModel, audioSeconds: seconds, inputTokens: data?.usageMetadata?.promptTokenCount, outputTokens: (data?.usageMetadata?.candidatesTokenCount ?? 0) + (data?.usageMetadata?.thoughtsTokenCount ?? 0) });
      return parsed as { language?: string; words: RawWord[] };
    } catch (error) {
      lastError = error;
      if (!busy) { otherCount += 1; continue; }
      if (busyCount >= waits.length) break;
      await new Promise((resolve) => setTimeout(resolve, waits[busyCount]));
      busyCount += 1;
    }
  }
  throw lastError;
}

async function transcribeGemini(audioPath: string, config: SttConfig): Promise<Transcript> {
  if (!config.geminiApiKey) throw new Error('Gemini API key is not configured (Settings → Gemini API key)');
  const model = config.geminiModel || DEFAULT_GEMINI_STT_MODEL;
  const { stderr } = await run(config.ffmpegBin, ['-hide_banner', '-i', audioPath, '-af', 'silencedetect=noise=-35dB:d=0.3', '-f', 'null', '-']);
  const duration = await audioDuration(config.ffmpegBin, audioPath);
  const chunks = planChunks(parseSilences(stderr), duration);
  const dir = path.join(config.workDir, 'stt-chunks');
  await fs.rm(dir, { recursive: true, force: true }); await fs.mkdir(dir, { recursive: true });
  const results: Array<{ language?: string; words: Array<{ text: string; start: number; end: number }> }> = new Array(chunks.length);
  let done = 0; config.onProgress?.(0, chunks.length);
  // Three chunks at a time: fast, and well inside API rate limits.
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(3, chunks.length) }, async () => {
    while (next < chunks.length) {
      const index = next++; const [start, end] = chunks[index];
      const file = path.join(dir, `chunk-${String(index).padStart(3, '0')}.mp3`);
      await run(config.ffmpegBin, ['-v', 'error', '-y', '-ss', start.toFixed(3), '-to', end.toFixed(3), '-i', audioPath, '-ac', '1', '-ar', '16000', '-b:a', '48k', file]);
      const raw = await geminiChunk(config.geminiApiKey!, model, file, end - start);
      results[index] = { language: raw.language, words: placeChunkWords(raw.words, start, end) };
      config.onProgress?.(++done, chunks.length);
    }
  }));
  await fs.rm(dir, { recursive: true, force: true });
  const words: Word[] = results.flatMap((chunk) => chunk.words).map((word, index) => ({ id: `w${String(index + 1).padStart(6, '0')}`, ...word }));
  if (!words.length) throw new Error('Gemini returned no words for this audio');
  return { text: words.map((word) => word.text).join(' '), words, language: results.find((chunk) => chunk.language)?.language, provider: 'gemini', model };
}

async function transcribeElevenLabs(audioPath: string, config: SttConfig): Promise<Transcript> {
  if (!config.elevenLabsApiKey) throw new Error('ElevenLabs API key is not configured');
  const form = new FormData();
  form.append('model_id', 'scribe_v2'); form.append('timestamps_granularity', 'word');
  form.append('file', new Blob([await fs.readFile(audioPath)]), path.basename(audioPath));
  const response = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': config.elevenLabsApiKey }, body: form });
  if (!response.ok) throw new Error(`ElevenLabs failed: ${response.status} ${await response.text()}`);
  const raw: any = await response.json();
  const words: Word[] = (raw.words ?? []).filter((word: any) => word.type === 'word' && Number.isFinite(word.start) && Number.isFinite(word.end))
    .map((word: any, index: number) => ({ id: `w${String(index + 1).padStart(6, '0')}`, text: word.text, start: word.start, end: word.end }));
  if (!words.length) throw new Error('No timestamped words returned by ElevenLabs');
  return { text: raw.text ?? words.map((word) => word.text).join(' '), words, language: raw.language_code, provider: 'elevenlabs', model: 'scribe_v2' };
}

/**
 * Gemini writes the words (English words stay in English letters), ElevenLabs forced alignment times them (owner, 2026-12-03).
 * Gemini's times ran up to 0.8 s early, so the cutter ended kept sentences before their last syllables; ElevenLabs'
 * alignment and its own Scribe agreed on every word within 0.02 s. If the alignment fails, Gemini's times stay.
 */
export async function transcribeAudio(audioPath: string, config: SttConfig & { onNote?: (line: string) => void }) {
  if (config.provider !== 'gemini') return transcribeElevenLabs(audioPath, config);
  const transcript = await transcribeGemini(audioPath, config);
  if (!config.elevenLabsApiKey) return transcript;
  try {
    const timed = await alignWords(audioPath, transcript.words, { apiKey: config.elevenLabsApiKey, ffmpegBin: config.ffmpegBin, workDir: config.workDir });
    config.onNote?.(`ElevenLabs timed ${timed.matched} of ${transcript.words.length} words`);
    return { ...transcript, words: timed.words, aligned: 'elevenlabs' as const };
  } catch (error) {
    const why = error instanceof Error ? error.message.slice(0, 200) : String(error);
    config.onNote?.(`ElevenLabs word timing failed, using Gemini's times: ${why}`);
    return { ...transcript, alignFailed: why };
  }
}

/**
 * A voice whose exact script is known (an AI voice read from an approved script): the script's own words, timed by
 * ElevenLabs forced alignment, no transcriber at all (owner, 2026-12-19: Gemini, told to write Malayalam in Malayalam
 * script, wrote half of an English reel about a Wayanad clinic as Malayalam captions). Throws when the words do not
 * line up, so the caller can transcribe as before.
 */
export async function alignKnownScript(audioPath: string, script: string, config: { apiKey: string; ffmpegBin: string; workDir: string }): Promise<Transcript> {
  const words: Word[] = script.split(/\s+/).filter(Boolean).map((text, index) => ({ id: `w${String(index + 1).padStart(6, '0')}`, text, start: 0, end: 0 }));
  if (!words.length) throw new Error('The script has no words.');
  const timed = await alignWords(audioPath, words, config);
  // A word the aligner did not place (punctuation-only token) keeps the time of the word before it.
  let last = 0; for (const word of timed.words) { if (word.end <= 0) { word.start = last; word.end = last; } last = Math.max(last, word.end); }
  return { text: script, words: timed.words, language: 'en', provider: 'elevenlabs', model: 'script + forced-alignment', aligned: 'elevenlabs' };
}

const normWord = (text: string) => text.toLowerCase().normalize('NFC').replace(/[\s.,!?;:"'“”‘’()\[\]…-]+/g, '');

/**
 * Pairs Gemini's words with the aligner's words. The aligner is given Gemini's own text, so their letters (without
 * spaces and punctuation) are almost always the same and only the word breaks differ: Gemini sometimes returns two
 * words as one ("അവസ്ഥ എന്ന്"), the aligner splits them. Then every Gemini word takes the times of the aligner words
 * that cover its letters (exact, whatever the word breaks). Otherwise the words are paired in order (a Gemini word may
 * match up to 3 aligner words in a row); a word that matches nothing keeps its Gemini times.
 * Athira's IMG_1598 (2026-12-17): 7 joined words and the in-order pairing lost its place at the 4th word, so only 3 of
 * 272 words lined up and the reel was cut and pictured on Gemini's rougher times.
 */
export function mergeAlignedTimes(words: Word[], aligned: Array<{ text: string; start: number; end: number }>) {
  const out: Word[] = words.map((word) => ({ ...word })); let matched = 0;
  const mine = words.map((word) => normWord(word.text)); const theirs = aligned.map((word) => normWord(word.text));
  if (aligned.length === words.length) {
    aligned.forEach((a, i) => { out[i].start = a.start; out[i].end = a.end; }); matched = words.length;
  } else if (mine.join('') && mine.join('') === theirs.join('')) {
    // Letter by letter: the aligner word each letter is in, then each Gemini word spans its letters' aligner words.
    const owner: number[] = []; const firstLetter: number[] = [];
    theirs.forEach((text, k) => { firstLetter.push(owner.length); for (let c = 0; c < text.length; c += 1) owner.push(k); });
    let at = 0;
    mine.forEach((text, i) => {
      if (!text) return; // punctuation only: keeps its times (made to run forward below)
      const from = at; at += text.length;
      const first = owner[from]; const last = owner[at - 1]; const a = aligned[first];
      let start = a.start; let end = aligned[last].end;
      // Inside one aligner word that also holds the next or previous Gemini word (the aligner joined them): its time is
      // shared out by letters.
      if (first === last && theirs[first].length > text.length) {
        const span = a.end - a.start; const total = theirs[first].length; const before = from - firstLetter[first];
        start = a.start + (span * before) / total; end = a.start + (span * (before + text.length)) / total;
      }
      out[i].start = start; out[i].end = end; matched += 1;
    });
  } else {
    let j = 0;
    for (let i = 0; i < words.length && j < aligned.length; i += 1) {
      const want = mine[i]; if (!want) continue;
      let found = -1; let through = -1;
      for (let k = j; k < Math.min(aligned.length, j + 8) && found < 0; k += 1) {
        let joined = '';
        for (let m = k; m < Math.min(aligned.length, k + 3); m += 1) {
          joined += theirs[m];
          if (joined === want) { found = k; through = m; break; }
          if (!want.startsWith(joined)) break;
        }
      }
      if (found >= 0) { out[i].start = aligned[found].start; out[i].end = aligned[through].end; matched += 1; j = through + 1; }
    }
  }
  // Times must run forward and every word must have some length.
  for (let i = 0; i < out.length; i += 1) {
    if (i && out[i].start < out[i - 1].start) out[i].start = out[i - 1].start;
    if (out[i].end < out[i].start + 0.02) out[i].end = out[i].start + 0.02;
  }
  return { words: out, matched };
}

export async function alignWords(audioPath: string, words: Word[], config: { apiKey: string; ffmpegBin: string; workDir: string }) {
  if (!words.length) return { words, matched: 0 };
  const file = path.join(config.workDir, 'align-audio.mp3');
  await run(config.ffmpegBin, ['-v', 'error', '-y', '-i', audioPath, '-ac', '1', '-ar', '16000', '-b:a', '64k', file]);
  try {
    const seconds = await audioDuration(config.ffmpegBin, file);
    const form = new FormData();
    form.append('file', new Blob([await fs.readFile(file)]), 'audio.mp3');
    form.append('text', words.map((word) => word.text).join(' '));
    let raw: any; let lastError: unknown;
    for (let attempt = 0; attempt < 2 && !raw; attempt += 1) {
      try {
        const response = await fetch('https://api.elevenlabs.io/v1/forced-alignment', { method: 'POST', headers: { 'xi-api-key': config.apiKey }, body: form, signal: AbortSignal.timeout(120_000) });
        if (!response.ok) throw new Error(`ElevenLabs alignment failed: ${response.status} ${(await response.text()).slice(0, 300)}`);
        raw = await response.json();
      } catch (error) { lastError = error; }
    }
    if (!raw) throw lastError;
    await recordUsage({ kind: 'stt', provider: 'elevenlabs', model: 'forced-alignment', audioSeconds: seconds });
    const aligned = (raw.words ?? []).filter((w: any) => String(w.text ?? '').trim() && Number.isFinite(w.start) && Number.isFinite(w.end));
    const merged = mergeAlignedTimes(words, aligned);
    if (merged.matched < words.length * 0.8) throw new Error(`only ${merged.matched} of ${words.length} words lined up`);
    return merged;
  } finally { await fs.rm(file, { force: true }); }
}
