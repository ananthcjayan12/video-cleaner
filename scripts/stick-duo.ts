// npm run stick:duo -- examples/clinic-onam.json [projects-directory] [--voice-only]
// --voice-only: make and save the dialogue audio and the stick draft, but skip the video render (listen first).
import { execFile } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, promises as fs } from 'node:fs';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { atomicWriteJson, saveProject, type Project, type Word } from '../server/project-store.js';
import { loadStudioSettings, narrateScript, previewVoice } from '../server/stick-narration.js';
import { renderStickReel, saveStickDraft, stickAssetsDir, stickFaces, stickPoses, type StickFace, type StickPose } from '../server/stick-reel.js';

type Speaker = 'jithu' | 'vackachan';
type Line = { speaker: Speaker; text: string; pose?: StickPose; face?: StickFace; card?: string; offscreen?: boolean };
/**
 * Optional episode settings:
 * - voices.vackachan: an ElevenLabs personal voice name or ID; always spoken with eleven_v3 (default "Jithu", the
 *   achayan mimicry clone). Write v3 tags in his lines ([shouting], [laughs], [sarcastic]...) for exact expressions.
 * - voices.jithu: a Gemini prebuilt voice name (default: the Stick Studio voice). Jithu is always Gemini.
 *   A Gemini Jithu is recorded exactly like his solo stick reels: the Stick Studio settings (voice, style, model,
 *   speed), all his lines read in one take, then cut back into lines.
 * - vackachanSpeed: tempo for Vackachan's lines after they are made, 0.9–1.4, pitch kept (default 1.3, approved 2026-12-02: v3 reads
 *   him slower than his quick achayan style).
 * - stability: ElevenLabs v3 stability, 0 (creative, most acted), 0.5 (natural) or 1 (robust). Default 0.5.
 * - tracker: up to three chapter labels shown on top, as in Cinematic reels.
 * - set: path to a background picture (1720x2140 or similar portrait), as in Cinematic reels.
 */
type Episode = { title: string; lines: Line[]; voices?: Partial<Record<Speaker, string>>; stability?: number; vackachanSpeed?: number; tracker?: string[]; set?: string };
type Timed = { text: string; start: number; end: number };
const run = promisify(execFile);
const ffmpeg = (args: string[]) => run('ffmpeg', args, { maxBuffer: 8 * 1024 * 1024 });
const json = async (file: string) => JSON.parse(await fs.readFile(file, 'utf8'));
async function api(url: string, init: RequestInit) {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(180000) });
  if (!response.ok) throw new Error('Voice provider ' + response.status + ' ' + (await response.text()).slice(0, 400));
  return response.json();
}
const home = os.homedir();
const voiceOnly = process.argv.includes('--voice-only');
const args = process.argv.slice(2).filter((a) => a !== '--voice-only');
if (!args[0]) throw new Error('Pass an episode JSON with title and lines. See examples/clinic-onam.json.');
const episode = await json(args[0]) as Episode;
if (!episode.title || !Array.isArray(episode.lines) || !episode.lines.length || episode.lines.length > 100) throw new Error('Expected title and 1–100 dialogue lines');
for (const line of episode.lines) {
  if (!['jithu', 'vackachan'].includes(line.speaker) || !line.text?.trim() || line.text.length > 600 || (line.speaker === 'jithu' && line.text.length > 300) ||
      (line.pose && !stickPoses.includes(line.pose)) || (line.face && !stickFaces.includes(line.face))) throw new Error('Invalid dialogue line: ' + JSON.stringify(line));
}
const vackachanSpeed = Math.min(1.4, Math.max(0.9, Number(episode.vackachanSpeed) || 1.3));
const stability = [0, 0.5, 1].includes(episode.stability as number) ? episode.stability as number : 0.5;
const config = await json(path.join(home, '.video-cleaner/config.json'));
/** Jithu's solo reels come from Stick Studio with these saved settings (~/.video-cleaner/stick-studio.json). */
const studio = { ...await loadStudioSettings(), scriptLanguage: 'malayalam' as const };
const root = path.resolve(args[1] ?? path.join(home, 'VideoCleaner/projects'));
const id = randomUUID();
const dir = path.join(root, id);
const cache = path.join(home, '.video-cleaner/stick-studio/duo-takes');
await fs.mkdir(cache, { recursive: true });
await fs.mkdir(dir, { recursive: true });
const eleven = 'https://api.elevenlabs.io';
const headers = { 'xi-api-key': config.elevenLabsApiKey };

// Who speaks with which voice. ElevenLabs voices are looked up by name among the account's personal voices.
const wanted: Record<Speaker, string> = {
  vackachan: process.env.VACKACHAN_VOICE_ID || episode.voices?.vackachan || 'Jithu',
  jithu: process.env.JITHU_VOICE || episode.voices?.jithu || 'gemini:' + studio.voice,
};
type Voice = { engine: 'gemini'; name: string } | { engine: 'elevenlabs'; id: string; name: string };
let personal: Array<{ name: string; voice_id: string }> | undefined;
async function resolveVoice(speaker: Speaker, want: string): Promise<Voice> {
  // Fixed engines (owner, 2026-12-02): Jithu always Gemini, recorded like his marketing reels; Vackachan always
  // ElevenLabs v3, because his comedy needs the exact acted expressions ([shouting], [laughs]...).
  if (speaker === 'jithu') return { engine: 'gemini', name: want.replace(/^gemini:/, '') };
  if (want.startsWith('gemini:')) throw new Error('Vackachan always speaks with ElevenLabs v3: set voices.vackachan to an ElevenLabs voice name or ID.');
  personal ??= (await api(eleven + '/v2/voices?page_size=100&voice_type=personal', { headers })).voices;
  const matches = personal!.filter((v) => v.voice_id === want || v.name === want);
  if (matches.length !== 1) throw new Error(`ElevenLabs voice "${want}": ${matches.length} matches. Use its voice ID. Voices: ${personal!.map((v) => v.name).join(', ')}`);
  return { engine: 'elevenlabs', id: matches[0].voice_id, name: matches[0].name };
}
const voices = {} as Record<Speaker, Voice>;
for (const speaker of ['jithu', 'vackachan'] as const) {
  if (episode.lines.some((l) => l.speaker === speaker)) voices[speaker] = await resolveVoice(speaker, wanted[speaker]);
}
console.log('Voices:', Object.entries(voices).map(([s, v]) => `${s} = ${v.engine} ${v.name}`).join(', '), '| stability', stability, '| Vackachan speed', vackachanSpeed);

/** v3 acting tags like [shouting] steer the voice; they are not spoken, so they never reach the captions. */
const spokenText = (text: string) => text.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();

/** One take, cached by everything that changes the sound. Returns 24 kHz mono PCM and word timings. */
async function take(line: Line): Promise<{ audio: string; words: Timed[] }> {
  const voice = voices[line.speaker];
  // One fixed seed for every ElevenLabs line keeps the clone sounding like the same man from line to line.
  const routing = voice.engine === 'gemini' ? [studio.ttsModel, voice.name, studio.voiceStyle, studio.speed] : ['eleven_v3', voice.id, 'ml', stability, 'seed', 1977];
  const file = path.join(cache, createHash('sha256').update(JSON.stringify([routing, line.text])).digest('hex') + '.json');
  try { return await json(file); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'duo-take-'));
  try {
    const audio = path.join(temp, 'voice.audio');
    let timings: Timed[] = [];
    if (voice.engine === 'gemini') {
      const wav = path.join(temp, 'voice.wav');
      await previewVoice({ settings: { ...studio, voice: voice.name }, apiKey: config.geminiApiKey, line: spokenText(line.text), outWav: wav });
      await ffmpeg(['-v', 'error', '-i', wav, ...tempo(), audio + '.wav']);
      await fs.rename(audio + '.wav', audio);
      timings = await align(audio, spokenText(line.text));
    } else {
      const response = await api(eleven + '/v1/text-to-speech/' + voice.id + '/with-timestamps?output_format=mp3_44100_128', {
        method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model_id: 'eleven_v3', text: line.text, language_code: 'ml', seed: 1977, voice_settings: { stability } }),
      });
      await fs.writeFile(audio, Buffer.from(response.audio_base64, 'base64'));
      const a = response.alignment;
      let current: Timed | undefined;
      let inTag = false;
      a.characters.forEach((c: string, n: number) => {
        if (c === '[') inTag = true;
        const skip = inTag || !c.trim();
        if (c === ']') inTag = false;
        if (skip) { current = undefined; return; }
        if (!current) { current = { text: '', start: a.character_start_times_seconds[n], end: 0 }; timings.push(current); }
        current.text += c; current.end = a.character_end_times_seconds[n];
      });
    }
    const raw = path.join(temp, 'audio.pcm');
    await ffmpeg(['-v', 'error', '-i', audio, '-ar', '24000', '-ac', '1', '-f', 's16le', raw]);
    if (!timings.length) throw new Error('Missing dialogue timings');
    const result = { audio: (await fs.readFile(raw)).toString('base64'), words: timings };
    await atomicWriteJson(file, result);
    return result;
  } finally { await fs.rm(temp, { recursive: true, force: true }); }
}

/** Both voices at the same loudness (-16 LUFS), so neither speaker sounds far away. */
async function level(pcm: Buffer, speed = 1) {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'duo-level-'));
  try {
    const input = path.join(temp, 'in.pcm'); const output = path.join(temp, 'out.pcm');
    await fs.writeFile(input, pcm);
    const pcmIn = ['-f', 's16le', '-ar', '24000', '-ac', '1', '-i', input];
    const { stderr } = await run('ffmpeg', ['-hide_banner', '-nostats', ...pcmIn, '-af', 'ebur128', '-f', 'null', '-'], { maxBuffer: 8 * 1024 * 1024 });
    const measured = Number(stderr.match(/I:\s+(-?[\d.]+) LUFS\s*\n\s*Threshold[\s\S]*$/)?.[1]);
    const gain = Number.isFinite(measured) && measured > -70 ? Math.max(-12, Math.min(12, -16 - measured)) : 0;
    await ffmpeg(['-v', 'error', ...pcmIn, '-af', `${Math.abs(speed - 1) > 0.005 ? `atempo=${speed.toFixed(3)},` : ''}volume=${gain.toFixed(2)}dB,alimiter=limit=0.89:level=false`, '-ar', '24000', '-f', 's16le', output]);
    return await fs.readFile(output);
  } finally { await fs.rm(temp, { recursive: true, force: true }); }
}

/** Same tempo as Stick Studio applies to Jithu's solo narration. */
function tempo() { return Math.abs(studio.speed - 1) > 0.005 ? ['-af', `atempo=${studio.speed.toFixed(3)}`] : []; }
async function align(file: string, text: string): Promise<Timed[]> {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(await fs.readFile(file))], { type: 'audio/wav' }), 'voice.wav');
  form.append('text', text);
  const aligned = await api(eleven + '/v1/forced-alignment', { method: 'POST', headers, body: form });
  return aligned.words.filter((w: Timed) => w.text.trim());
}

/**
 * Jithu (Gemini): every line of his in ONE narration take, as Stick Studio records his solo reels, so his voice keeps
 * the same timbre and pace all through instead of changing from one short request to the next. The take is aligned
 * and cut back into lines. Returns undefined if the cut cannot be matched to the lines (then each line is recorded alone).
 */
async function oneTake(indexes: number[]): Promise<Map<number, { audio: string; words: Timed[] }> | undefined> {
  const voice = voices.jithu;
  if (voice?.engine !== 'gemini' || indexes.length < 2) return undefined;
  const texts = indexes.map((i) => spokenText(episode.lines[i].text));
  const file = path.join(cache, createHash('sha256').update(JSON.stringify(['one-take', studio.ttsModel, voice.name, studio.voiceStyle, studio.lineGapMs, studio.speed, texts])).digest('hex') + '.json');
  let take: { audio: string; words: Timed[] };
  try { take = await json(file); } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'duo-onetake-'));
    try {
      const wav = path.join(temp, 'narration.wav'); const paced = path.join(temp, 'paced.wav'); const raw = path.join(temp, 'paced.pcm');
      await narrateScript({ lines: texts, settings: { ...studio, voice: voice.name }, apiKey: config.geminiApiKey, outWav: wav });
      await ffmpeg(['-v', 'error', '-i', wav, ...tempo(), '-ar', '24000', '-ac', '1', paced]);
      const words = await align(paced, texts.join('\n'));
      await ffmpeg(['-v', 'error', '-i', paced, '-f', 's16le', raw]);
      take = { audio: (await fs.readFile(raw)).toString('base64'), words };
      await atomicWriteJson(file, take);
    } finally { await fs.rm(temp, { recursive: true, force: true }); }
  }
  const counts = texts.map((t) => t.split(/\s+/).filter(Boolean).length);
  if (counts.reduce((a, b) => a + b, 0) !== take.words.length) {
    console.log(`Jithu one-take: ${take.words.length} aligned words for ${counts.reduce((a, b) => a + b, 0)} script words; recording his lines one by one instead.`);
    return undefined;
  }
  const pcm = Buffer.from(take.audio, 'base64');
  const total = pcm.length / 2 / 24000;
  const groups: Timed[][] = []; let n = 0;
  for (const count of counts) { groups.push(take.words.slice(n, n + count)); n += count; }
  const out = new Map<number, { audio: string; words: Timed[] }>();
  groups.forEach((group, k) => {
    // Cut halfway through the pause between lines, with a little air before and after the words.
    const prevEnd = groups[k - 1]?.at(-1)?.end ?? 0; const nextStart = groups[k + 1]?.[0]?.start ?? total;
    const from = Math.max((prevEnd + group[0].start) / 2, group[0].start - 0.08, 0);
    const to = Math.min((group.at(-1)!.end + nextStart) / 2, group.at(-1)!.end + 0.15, total);
    const slice = pcm.subarray(Math.round(from * 24000) * 2, Math.round(to * 24000) * 2);
    out.set(indexes[k], { audio: slice.toString('base64'), words: group.map((w) => ({ text: w.text, start: w.start - from, end: w.end - from })) });
  });
  return out;
}
const jithuTakes = await oneTake(episode.lines.flatMap((l, i) => (l.speaker === 'jithu' ? [i] : [])));

const words: Word[] = [];
const scenes = [];
const tracks: Buffer[] = [];
let samples = 0;
let vackachanOnStage = false;
for (const [i, line] of episode.lines.entries()) {
  const result = jithuTakes?.get(i) ?? await take(line);
  const at = samples / 24000;
  // Jithu's speed is already in his one take (Stick Studio speed); Vackachan's is applied here, timings scaled to match.
  const speed = line.speaker === 'vackachan' ? vackachanSpeed : 1;
  const pcm = await level(Buffer.from(result.audio, 'base64'), speed);
  // A whoosh only where something changes on screen: a new card, or Vackachan walking on.
  const entrance = line.speaker === 'vackachan' && !line.offscreen && !vackachanOnStage;
  if (entrance) vackachanOnStage = true;
  scenes.push({ id: 'line-' + i, at, headline: line.card || line.speaker, note: '', speaker: line.speaker, offscreen: line.offscreen, face: line.face || 'neutral', pose: line.pose || 'lean_in',
    energy: line.speaker === 'jithu' ? 'normal' : 'hype', data: { title: line.card }, ...(i > 0 && (line.card || entrance) ? { sfx: 'whoosh-transitions-simple-whoosh-1' } : {}) });
  for (const w of result.words) words.push({ id: String(words.length), text: w.text, start: at + w.start / speed, end: at + w.end / speed });
  const pause = Buffer.alloc(i === episode.lines.length - 1 ? 12000 : 3840);
  tracks.push(pcm, pause); samples += (pcm.length + pause.length) / 2;
  console.log('Dialogue', i + 1, '/', episode.lines.length, line.speaker);
}
const sourcePath = path.join(dir, 'dialogue.wav');
const raw = path.join(dir, 'dialogue.pcm');
await fs.writeFile(raw, Buffer.concat(tracks));
await ffmpeg(['-v', 'error', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', raw, sourcePath]);
await fs.unlink(raw);
const now = new Date().toISOString();
const project: Project = { id, workDir: dir, name: episode.title, createdAt: now, updatedAt: now, sourcePath, sourceName: 'dialogue.wav', media: { duration: samples / 24000, size: (await fs.stat(sourcePath)).size, hdr: false }, transcript: { text: episode.lines.map((l) => spokenText(l.text)).join(' '), words } };
await saveProject(project);

// The set picture lives in the project's stick-assets folder, like a Cinematic reel's set.
let set: string | undefined;
if (episode.set) {
  set = 'set' + (path.extname(episode.set).toLowerCase() || '.jpg');
  await fs.mkdir(stickAssetsDir(project), { recursive: true });
  await fs.copyFile(path.resolve(path.dirname(args[0]), episode.set), path.join(stickAssetsDir(project), set));
}
const draft = await saveStickDraft(project, { version: 2, style: 'vackachan-jithu', faces: 'stick-demo', scenes, words, music: 0.25, sfx: 0.75, useOpenverse: false,
  ...(episode.tracker?.length ? { tracker: episode.tracker } : {}), ...(set ? { set } : {}) });
if (voiceOnly) { console.log('Voice only. Listen to:', sourcePath); process.exit(0); }
const exportsDir = path.join(dir, 'exports');
await fs.mkdir(exportsDir, { recursive: true });
const output = path.join(exportsDir, 'vackachan-jithu.mp4');
const visual = path.join(dir, 'visual.mp4');
let progress = -1;
const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => existsSync(p));

// The renderer's browser loads the set over HTTP: serve this project's stick-assets folder on a local port while rendering.
const assets = stickAssetsDir(project);
const server = createServer(async (req, res) => {
  const name = path.basename(decodeURIComponent(req.url ?? ''));
  try { res.end(await fs.readFile(path.join(assets, name))); } catch { res.statusCode = 404; res.end(); }
});
await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
const assetBase = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
console.log('Rendering', dir);
try {
  await renderStickReel({ project, draft, output, visual, chromeBin: chrome, ffmpeg, assetBase, progress: (n, stage) => { const step = Math.floor(n * 10); if (step !== progress) { console.log(stage); progress = step; } } });
} finally { server.close(); }
await atomicWriteJson(path.join(dir, 'stick-render.json'), { state: 'ready', progress: 1, url: '/api/projects/' + id + '/exports/vackachan-jithu.mp4' });
await fs.rm(visual, { force: true });
console.log(output);
