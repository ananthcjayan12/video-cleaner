// Experiment: run the app's own transcription (server/stt.ts) and clean prompt (server/clean.ts) on a clip, outside the web app.
// Usage: GEMINI_API_KEY=... npx tsx experiments/pipeline/try-transcribe-clean.ts <audio> <workDir> [targetSeconds] [claude-cli|codex-cli]
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { transcribeAudio } from '../../server/stt.js';
import { buildCleanPrompt, keptDuration, targetFeedback } from '../../server/clean.js';
import { generateStructuredText, type TextProvider } from '../../server/text-models.js';

const [audio, workDir, targetArg, providerArg] = process.argv.slice(2);
const target = targetArg ? Number(targetArg) : undefined;
const provider = (providerArg || 'claude-cli') as TextProvider;
await fs.mkdir(workDir, { recursive: true });

let t = Date.now();
const transcript = await transcribeAudio(audio, { provider: 'gemini', ffmpegBin: 'ffmpeg', workDir, geminiApiKey: process.env.GEMINI_API_KEY, onProgress: (d, n) => process.stdout.write(`\rtranscribing ${d}/${n}`) });
console.log(`\n${transcript.words.length} words, ${transcript.language}, in ${((Date.now() - t) / 1000).toFixed(1)} s`);
await fs.writeFile(path.join(workDir, 'transcript.json'), JSON.stringify(transcript, null, 1));

const schema = { type: 'object', additionalProperties: false, required: ['keepRanges', 'notes'], properties: {
  keepRanges: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['startWordId', 'endWordId', 'reason'], properties: { startWordId: { type: 'string' }, endWordId: { type: 'string' }, reason: { type: 'string' } } } },
  notes: { type: 'array', items: { type: 'string' } } } };
const config = { claudeBin: process.env.CLAUDE_BIN || 'claude', codexBin: process.env.CODEX_BIN || 'codex' };
t = Date.now();
let edl = await generateStructuredText({ choice: { provider, model: '' }, config, workDir, prompt: buildCleanPrompt(transcript.words, 'aggressive', target), schema, outputName: 'clean-edl' }) as any;
let seconds = keptDuration(transcript.words, edl.keepRanges);
const feedback = targetFeedback(seconds, target);
if (feedback) {
  console.log('retrying:', feedback);
  edl = await generateStructuredText({ choice: { provider, model: '' }, config, workDir, prompt: buildCleanPrompt(transcript.words, 'aggressive', target, feedback), schema, outputName: 'clean-edl-retry' }) as any;
  seconds = keptDuration(transcript.words, edl.keepRanges);
}
console.log(`clean with ${provider} in ${((Date.now() - t) / 1000).toFixed(1)} s: kept ${seconds.toFixed(1)} s of ${(transcript.words.at(-1)!.end - transcript.words[0].start).toFixed(1)} s in ${edl.keepRanges.length} ranges`);
await fs.writeFile(path.join(workDir, 'edl.json'), JSON.stringify(edl, null, 1));
const index = new Map(transcript.words.map((w, i) => [w.id, i]));
for (const range of edl.keepRanges) {
  const a = index.get(range.startWordId)!; const b = index.get(range.endWordId)!;
  console.log(`KEEP ${a}-${b}: ${transcript.words.slice(a, b + 1).map((w) => w.text).join(' ')}`);
}
console.log('NOTES:', (edl.notes ?? []).join(' | '));
