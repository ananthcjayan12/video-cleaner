import { brandDir } from './brand-theme.js';
import { FREEBIE_KEYWORD } from './freebie.js';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { generateStructuredText, type TextModelChoice, type TextModelConfig } from './text-models.js';
import { atomicWriteJson, type Word } from './project-store.js';
import { clinicAngle, jithuPersona, narrateScript, previewVoice, type StickStudioSettings } from './stick-narration.js';
import { stickDuoActions, stickFaces, stickPoses, type StickDuoAction, type StickFace, type StickPose, type StickSceneV2 } from './stick-reel.js';
import { mentorRulesBlock } from './mentor-rules.js';

/**
 * Jithu & Vackachan duo reels: the dialogue script and its two voices.
 * Fixed voice engines (owner, 2026-12-02):
 *  - Jithu: Gemini, recorded exactly like his Stick Studio marketing reels (saved studio voice, style, model, speed; all
 *    his lines in ONE take, then cut back into lines).
 *  - Vackachan: ElevenLabs eleven_v3 (the personal voice named "Jithu", the achayan mimicry clone), fixed seed, v3 tags
 *    like [shouting] for exact expressions, played 1.3x faster (approved over 1.2x).
 */

export type DuoSpeaker = 'jithu' | 'vackachan';
export type DuoLine = { duoAction?: StickDuoAction; pauseBefore?: number; speaker: DuoSpeaker; text: string; pose?: StickPose; face?: StickFace; card?: string; offscreen?: boolean };
export type DuoVoiceOptions = { jithuElevenVoiceId?: string; vackachanVoice?: string; jithuVoice?: string; stability?: number; vackachanSpeed?: number };
export async function loadCinemaCast(workspace: string): Promise<DuoVoiceOptions | undefined> {
  try {
    const cast = await json(path.join(brandDir(workspace), 'cinema-cast.json'));
    if (!cast.jithuElevenVoiceId || !cast.vackachanVoice) throw new Error('The cinema cast needs two ElevenLabs voices.');
    return cast;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

type Timed = { text: string; start: number; end: number };
type Take = { audio: string; words: Timed[] };

const run = promisify(execFile);
const ffmpeg = (args: string[]) => run('ffmpeg', args, { maxBuffer: 8 * 1024 * 1024 });
const json = async (file: string) => JSON.parse(await fs.readFile(file, 'utf8'));
const ELEVEN = 'https://api.elevenlabs.io';
const SEED = 1977;
export const DEFAULT_VACKACHAN_SPEED = 1.3;

/** v3 acting tags like [shouting] steer the voice; they are not spoken, so they never reach the captions. */
export const spokenText = (text: string) => text.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();

export function cleanDuoLines(value: unknown): DuoLine[] {
  const raw = Array.isArray(value) ? value : [];
  return raw.flatMap((item): DuoLine[] => {
    const line = item as Record<string, unknown>;
    const speaker = line?.speaker === 'vackachan' ? 'vackachan' : line?.speaker === 'jithu' ? 'jithu' : null;
    const text = String(line?.text ?? '').replace(/[*_#`]/g, '').replace(/\s+/g, ' ').trim().slice(0, speaker === 'jithu' ? 300 : 600);
    if (!speaker || !spokenText(text)) return [];
    const card = String(line.card ?? '').trim().slice(0, 40);
    return [{
      speaker, text,
      ...(stickDuoActions.includes(line.duoAction as StickDuoAction) ? { duoAction: line.duoAction as StickDuoAction } : {}),
      ...(typeof line.pauseBefore === 'number' && line.pauseBefore > 0 && line.pauseBefore <= 4 ? { pauseBefore: line.pauseBefore } : {}),
      ...(stickPoses.includes(line.pose as StickPose) ? { pose: line.pose as StickPose } : {}),
      ...(stickFaces.includes(line.face as StickFace) ? { face: line.face as StickFace } : {}),
      ...(card ? { card } : {}),
      ...(line.offscreen === true && speaker === 'vackachan' ? { offscreen: true } : {}),
    }];
  }).slice(0, 40);
}

// ---------------------------------------------------------------- script

const DUO_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['title', 'lines'],
  properties: {
    title: { type: 'string' },
    lines: {
      type: 'array', minItems: 6, maxItems: 30,
      items: {
        type: 'object', additionalProperties: false, required: ['speaker', 'text', 'pose', 'face', 'card', 'offscreen'],
        properties: {
          speaker: { type: 'string', enum: ['jithu', 'vackachan'] },
          text: { type: 'string' },
          pose: { type: 'string', enum: [...stickPoses] },
          face: { type: 'string', enum: [...stickFaces] },
          card: { type: 'string' },
          offscreen: { type: 'boolean' },
        },
      },
    },
  },
};

export function buildDuoPrompt(input: { concept: string; seconds: number; settings: StickStudioSettings; sourceText?: string; cinemaClinic?: string; previous?: { title: string; duo: DuoLine[] }; feedback?: string; accountRules?: string[] }) {
  // Vackachan is played 1.3x faster, so the dialogue can hold a few more words than a solo voiceover.
  const words = Math.round(input.seconds * 2.4);
  if (input.cinemaClinic) {
    return [
      'Write a Malayalam comedy for two animated stick figures. Jithu takes something literally. Vackachan tries to explain and makes it funnier. Borrow the rhythm of the reference, using original lines.',
      'Teach one practical detail about this clinic. Use only supplied facts. Put the exact contact on a card. Finish with a callback to the opening misunderstanding.',
      'Use a short hook, interruptions, reactions and a reveal. Give each line a matching face and pose. An offscreen interruption is optional. Return title and lines following the schema.',
      `Length: about ${input.seconds} seconds. Clinic: ${input.cinemaClinic}`,
      `Reference: ${input.sourceText || ''}\nCreator brief: ${input.concept}`,
      input.previous && JSON.stringify(input.previous), input.feedback,
    ].filter(Boolean).join('\n\n');
  }
  return [
    'You write a short Malayalam comedy dialogue for a vertical reel (Instagram Reels). Two stick-figure characters act it out on a set, with B-roll pictures between.',
    'CHARACTERS:',
    '- JITHU: a young Malayali marketing consultant, the straight man. Starts the reel calmly explaining a tip to the owners he consults for, in everyday Manglish, gets cut off, reacts in short lines (1-8 words): confused, defensive, then convinced.',
    '- VACKACHAN: a loud, boastful, 60-year-old Kottayam/Central Travancore achayan (estate-owner patriarch). He hijacks the reel ("ഹാ! മാറി നിക്കെടാ… കണ്ടു പഠിക്കെടാ!"), mock-scolds Jithu, and gives the real advice like an uncle at a tea shop: rustic comparisons, swagger, endings like "…ടാ", "ഉവ്വേ", "പൊന്നേ". English tech/business words stay in English letters with Malayalam suffixes ("Google-ൽ").',
    input.sourceText
      ? `TOPIC: the same topic as this reference reel (our own words, nothing copied):\n${input.sourceText}${input.concept.trim() ? `\nCREATOR'S CHANGES: ${input.concept.trim()}` : ''}`
      : `CONCEPT FROM THE CREATOR:\n${input.concept.trim()}`,
    jithuPersona(input.settings),
    input.sourceText ? clinicAngle(input.settings) : '',
    `LENGTH: about ${input.seconds} seconds spoken, roughly ${words} words in total, 10-18 lines.`,
    'SHAPE: (1) Jithu hook line (a relatable problem). (2) Vackachan interrupts, often off-screen first (offscreen: true on his first line only), then walks in and takes over. (3) One or two funny exchanges that show the mistake. (4) Vackachan barks the fix as 3 numbered steps (ഒന്ന്… രണ്ട്… മൂന്ന്…), each its own line with a card. (5) Short payoff and a boastful call to action from Vackachan (follow / for a freebie: comment ' + FREEBIE_KEYWORD + ', never another word).',
    'VACKACHAN EXPRESSIONS: his lines go to ElevenLabs v3, so put 1 acting tag in most of his lines where the delivery changes, in square brackets before the words: [shouting], [laughs], [sarcastic], [mischievously], [proudly], [scoffs], [whispers], [sighs]. Never tags in Jithu lines. No other brackets anywhere.',
    'PER LINE: pose acts out the line (point_stage when teaching, present_both for a list, hands_on_hips when scolding, phone_call when on the phone, shrug for excuses, think_chin for questions, facepalm for a mistake, thumbs_up when agreeing, wave at the end); face fits the feeling; card is an on-screen tag of 2-5 words (use it for the 3 steps as "01 · …", "02 · …", "03 · …", and for 2-3 key moments; otherwise an empty string).',
    input.settings.niche === 'business-ai'
      ? 'RULES: no fake revenue or profit guarantees.'
      : 'RULES: no outcome guarantees, never "painless", "best", "guaranteed", "100%"; no patient names; general information only.',
    input.settings.scriptNotes ? `CREATOR'S STANDING NOTES:\n${input.settings.scriptNotes}` : '',
    mentorRulesBlock(input.accountRules, input.concept),
    input.previous ? `PREVIOUS DRAFT:\nTitle: ${input.previous.title}\n${input.previous.duo.map((l, i) => `${i + 1}. ${l.speaker.toUpperCase()}${l.offscreen ? ' (off-screen)' : ''}: ${l.text}`).join('\n')}` : '',
    input.feedback ? `CHANGES THE CREATOR ASKED FOR (apply them, keep the rest):\n${input.feedback.trim()}` : '',
    'Before answering check: is it funny, one story, the right length, Vackachan unmistakably an achayan? Return JSON: title (short English working title, max 8 words) and lines.',
  ].filter(Boolean).join('\n\n');
}

export async function writeDuoScript(options: {
  concept: string; seconds: number; settings: StickStudioSettings; sourceText?: string; cinemaClinic?: string; previous?: { title: string; duo: DuoLine[] }; feedback?: string; accountRules?: string[];
  textConfig: TextModelConfig; choice: TextModelChoice; workDir: string; signal?: AbortSignal;
}): Promise<{ title: string; lines: string[]; duo: DuoLine[] }> {
  if (!options.concept.trim() && !options.sourceText) throw new Error('Tell me what the reel is about first.');
  await fs.mkdir(options.workDir, { recursive: true });
  const raw = await generateStructuredText({ config: options.textConfig, choice: options.choice, workDir: options.workDir, prompt: buildDuoPrompt(options), schema: DUO_SCHEMA, outputName: 'stick-duo-script', signal: options.signal }) as { title?: unknown; lines?: unknown };
  const duo = cleanDuoLines(raw?.lines);
  if (duo.length < 4 || !duo.some((l) => l.speaker === 'vackachan')) throw new Error('The dialogue came back empty. Try again or reword the concept.');
  return { title: String(raw?.title ?? '').trim().slice(0, 80) || 'Jithu & Vackachan', lines: duo.map((l) => l.text), duo };
}

// ---------------------------------------------------------------- voices

/**
 * Record the dialogue: returns the WAV path written, caption words, one stick scene per line and the length.
 * Takes are cached in cacheDir by everything that changes the sound, so rerunning only pays for changed lines.
 */
/**
 * Cut one take's aligned words into lines of the given word counts. When the aligner split or merged words differently
 * (hyphens, numbers), each line boundary goes to the longest pause within a few words of where it should fall.
 */
export function splitTake<W extends { start: number; end: number }>(words: W[], counts: number[]): W[][] | undefined {
  if (words.length < counts.length) return undefined;
  const expected = counts.reduce((a, b) => a + b, 0);
  if (expected === words.length) { let n = 0; return counts.map((count) => words.slice(n, (n += count))); }
  const starts = [0]; let cumulative = 0;
  for (let k = 0; k < counts.length - 1; k++) {
    cumulative += counts[k];
    const target = Math.round((cumulative * words.length) / expected);
    const low = Math.max(starts[k] + 1, target - 4); const high = Math.min(words.length - (counts.length - 1 - k), target + 4);
    let best = Math.min(Math.max(target, low), high); let gap = -Infinity;
    for (let i = low; i <= high; i++) { const g = words[i].start - words[i - 1].end; if (g > gap) { gap = g; best = i; } }
    starts.push(best);
  }
  return starts.map((from, k) => words.slice(from, starts[k + 1] ?? words.length));
}

export async function makeDuoDialogue(options: {
  lines: DuoLine[]; endCard?: { title: string; subtitle: string }; studio: StickStudioSettings; geminiApiKey: string; elevenLabsApiKey: string; cacheDir: string; outWav: string;
  voices?: DuoVoiceOptions; progress?: (stage: string, done: number) => void; log?: (message: string) => void;
}): Promise<{ words: Word[]; scenes: StickSceneV2[]; seconds: number }> {
  const { lines, cacheDir } = options;
  const studio = { ...options.studio, scriptLanguage: 'malayalam' as const };
  if (!lines.length) throw new Error('The dialogue has no lines.');
  if (!options.elevenLabsApiKey) throw new Error('Add an ElevenLabs API key in Settings: Vackachan speaks with ElevenLabs v3.');
  const jithuEleven = options.voices?.jithuElevenVoiceId;
  if (!jithuEleven && !options.geminiApiKey) throw new Error('Add a Gemini API key in Settings: Jithu speaks with Gemini.');
  const stability = [0, 0.5, 1].includes(options.voices?.stability as number) ? options.voices!.stability! : 0.5;
  const vackachanSpeed = Math.min(1.4, Math.max(0.9, Number(options.voices?.vackachanSpeed) || DEFAULT_VACKACHAN_SPEED));
  const headers = { 'xi-api-key': options.elevenLabsApiKey };
  await fs.mkdir(cacheDir, { recursive: true });
  const api = async (url: string, init: RequestInit) => {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(180000) });
    if (!response.ok) throw new Error('Voice provider ' + response.status + ' ' + (await response.text()).slice(0, 400));
    return response.json();
  };

  const jithuVoice = (options.voices?.jithuVoice || studio.voice).replace(/^gemini:/, '');
  let vackachanId = '';
  if (lines.some((l) => l.speaker === 'vackachan')) {
    const want = options.voices?.vackachanVoice || 'Jithu';
    const personal = (await api(ELEVEN + '/v2/voices?page_size=100&voice_type=personal', { headers })).voices as Array<{ name: string; voice_id: string }>;
    const matches = personal.filter((v) => v.voice_id === want || v.name === want);
    if (matches.length !== 1) throw new Error(`ElevenLabs voice "${want}": ${matches.length} matches. Voices: ${personal.map((v) => v.name).join(', ')}`);
    vackachanId = matches[0].voice_id;
  }
  options.log?.(`Voices: jithu = ${jithuEleven ? 'eleven_v3 ' + jithuEleven : 'gemini ' + jithuVoice}, vackachan = eleven_v3 ${vackachanId} | stability ${stability} | Vackachan speed ${vackachanSpeed}`);

  const tempo = () => (Math.abs(studio.speed - 1) > 0.005 ? ['-af', `atempo=${studio.speed.toFixed(3)}`] : []);
  const align = async (file: string, text: string): Promise<Timed[]> => {
    const form = new FormData();
    form.append('file', new Blob([new Uint8Array(await fs.readFile(file))], { type: 'audio/wav' }), 'voice.wav');
    form.append('text', text);
    const aligned = await api(ELEVEN + '/v1/forced-alignment', { method: 'POST', headers, body: form });
    return aligned.words.filter((w: Timed) => w.text.trim());
  };
  const cached = async (key: unknown, make: () => Promise<Take>): Promise<Take> => {
    const file = path.join(cacheDir, createHash('sha256').update(JSON.stringify(key)).digest('hex') + '.json');
    try { return await json(file); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
    const take = await make();
    await atomicWriteJson(file, take);
    return take;
  };
  const withTemp = async <T>(fn: (dir: string) => Promise<T>) => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'duo-'));
    try { return await fn(dir); } finally { await fs.rm(dir, { recursive: true, force: true }); }
  };
  const pcmOf = async (file: string, dir: string) => { const raw = path.join(dir, 'audio.pcm'); await ffmpeg(['-v', 'error', '-i', file, '-ar', '24000', '-ac', '1', '-f', 's16le', raw]); return (await fs.readFile(raw)).toString('base64'); };

  /** One line alone (Vackachan always; Jithu only when he has a single line, which is then one request anyway). */
  const take = (line: DuoLine): Promise<Take> => line.speaker === 'jithu' && !jithuEleven
    ? cached([studio.ttsModel, jithuVoice, studio.voiceStyle, studio.speed, line.text], () => withTemp(async (dir) => {
      const wav = path.join(dir, 'voice.wav'); const paced = path.join(dir, 'paced.wav');
      await previewVoice({ settings: { ...studio, voice: jithuVoice, voiceEngine: 'gemini' }, apiKey: options.geminiApiKey, line: spokenText(line.text), outWav: wav });
      await ffmpeg(['-v', 'error', '-i', wav, ...tempo(), paced]);
      return { audio: await pcmOf(paced, dir), words: await align(paced, spokenText(line.text)) };
    }))
    : elevenTake(line, line.speaker === 'jithu' ? jithuEleven! : vackachanId);

  const elevenTake = (line: DuoLine, voiceId: string) => cached(['eleven_v3', voiceId, 'ml', stability, 'seed', SEED, line.text], () => withTemp(async (dir) => {
      const voiceUrl = ELEVEN + '/v1/text-to-speech/' + encodeURIComponent(voiceId) + '/with-timestamps?output_format=mp3_44100_128';
      const synthesize = (text: string) => api(voiceUrl, {
        method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model_id: 'eleven_v3', text, language_code: 'ml', seed: SEED, voice_settings: { stability } }),
      });
      let response = await synthesize(line.text);
      let firstTakeOnly = false;
      // V3 can return zero speech for a one-syllable interjection. Give it a longer take and keep the first interjection.
      if (Buffer.from(response.audio_base64, 'base64').length < 1000 && spokenText(line.text).split(' ').length === 1) {
        response = await synthesize(`${line.text} ${line.text} എന്താ?`);
        firstTakeOnly = true;
      }
      const mp3 = path.join(dir, 'voice.mp3');
      await fs.writeFile(mp3, Buffer.from(response.audio_base64, 'base64'));
      const a = response.alignment; const words: Timed[] = [];
      let current: Timed | undefined; let inTag = false;
      a.characters.forEach((c: string, n: number) => {
        if (c === '[') inTag = true;
        const skip = inTag || !c.trim();
        if (c === ']') inTag = false;
        if (skip) { current = undefined; return; }
        if (!current) { current = { text: '', start: a.character_start_times_seconds[n], end: 0 }; words.push(current); }
        current.text += c; current.end = a.character_end_times_seconds[n];
      });
      if (!words.length) throw new Error('Missing dialogue timings');
      const audio = await pcmOf(mp3, dir);
      if (!firstTakeOnly) return { audio, words };
      const cut = Math.min(words[0].end + 0.08, words[1]?.start ?? Infinity);
      return { audio: Buffer.from(audio, 'base64').subarray(0, Math.round(cut * 24000) * 2).toString('base64'), words: [{ ...words[0], text: spokenText(line.text) }] };
    }));

  /** Jithu: all his lines in one narration take (as in his solo reels), aligned and cut back into lines. */
  const oneTake = async (indexes: number[]): Promise<Map<number, Take> | undefined> => {
    if (indexes.length < 2) return undefined;
    const texts = indexes.map((i) => spokenText(lines[i].text));
    const whole = await cached(['one-take', studio.ttsModel, jithuVoice, studio.voiceStyle, studio.lineGapMs, studio.speed, texts], () => withTemp(async (dir) => {
      const wav = path.join(dir, 'narration.wav'); const paced = path.join(dir, 'paced.wav');
      await narrateScript({ lines: texts, settings: { ...studio, voice: jithuVoice, voiceEngine: 'gemini' }, apiKey: options.geminiApiKey, outWav: wav });
      await ffmpeg(['-v', 'error', '-i', wav, ...tempo(), '-ar', '24000', '-ac', '1', paced]);
      return { audio: await pcmOf(paced, dir), words: await align(paced, texts.join('\n')) };
    }));
    const counts = texts.map((t) => t.split(/\s+/).filter(Boolean).length);
    // Never record his lines again (owner, 2026-12-02: the Gemini voice quota is ~100 requests a day): the one take is
    // always cut, at the pauses nearest to where each line should end when the aligner counted words differently.
    const groups = splitTake(whole.words, counts);
    if (!groups) throw new Error(`Jithu's take came back with only ${whole.words.length} words for ${counts.length} lines. Make the voice again.`);
    if (counts.reduce((a, b) => a + b, 0) !== whole.words.length) options.log?.(`Jithu one take: ${whole.words.length} aligned words for ${counts.reduce((a, b) => a + b, 0)} script words; cut at the pauses.`);
    const pcm = Buffer.from(whole.audio, 'base64'); const total = pcm.length / 2 / 24000;
    const out = new Map<number, Take>();
    groups.forEach((group, k) => {
      // Cut halfway through the pause between lines, with a little air before and after the words.
      const prevEnd = groups[k - 1]?.at(-1)?.end ?? 0; const nextStart = groups[k + 1]?.[0]?.start ?? total;
      const from = Math.max((prevEnd + group[0].start) / 2, group[0].start - 0.08, 0);
      const to = Math.min((group.at(-1)!.end + nextStart) / 2, group.at(-1)!.end + 0.15, total);
      out.set(indexes[k], { audio: pcm.subarray(Math.round(from * 24000) * 2, Math.round(to * 24000) * 2).toString('base64'), words: group.map((w) => ({ text: w.text, start: w.start - from, end: w.end - from })) });
    });
    return out;
  };

  /** Both voices at -16 LUFS (and Vackachan's tempo), so neither speaker sounds far away. */
  const level = (pcm: Buffer, speed: number) => withTemp(async (dir) => {
    const input = path.join(dir, 'in.pcm'); const output = path.join(dir, 'out.pcm');
    await fs.writeFile(input, pcm);
    const pcmIn = ['-f', 's16le', '-ar', '24000', '-ac', '1', '-i', input];
    const { stderr } = await run('ffmpeg', ['-hide_banner', '-nostats', ...pcmIn, '-af', 'ebur128', '-f', 'null', '-'], { maxBuffer: 8 * 1024 * 1024 });
    const measured = Number(stderr.match(/I:\s+(-?[\d.]+) LUFS\s*\n\s*Threshold[\s\S]*$/)?.[1]);
    const gain = Number.isFinite(measured) && measured > -70 ? Math.max(-12, Math.min(12, -16 - measured)) : 0;
    await ffmpeg(['-v', 'error', ...pcmIn, '-af', `${Math.abs(speed - 1) > 0.005 ? `atempo=${speed.toFixed(3)},` : ''}volume=${gain.toFixed(2)}dB,alimiter=limit=0.89:level=false`, '-ar', '24000', '-f', 's16le', output]);
    return fs.readFile(output);
  });

  options.progress?.('Recording dialogue…', 0.05);
  const jithuTakes = jithuEleven ? undefined : await oneTake(lines.flatMap((l, i) => (l.speaker === 'jithu' ? [i] : [])));
  const words: Word[] = []; const scenes: StickSceneV2[] = []; const tracks: Buffer[] = [];
  let samples = 0; let vackachanOn = false;
  for (const [i, line] of lines.entries()) {
    options.progress?.(line.speaker === 'vackachan' ? `Recording Vackachan (ElevenLabs v3), line ${i + 1} of ${lines.length}…` : `Jithu, line ${i + 1} of ${lines.length}…`, 0.1 + 0.85 * (i / lines.length));
    const result = jithuTakes?.get(i) ?? await take(line);
    const at = samples / 24000;
    const speed = line.speaker === 'vackachan' ? vackachanSpeed : 1; // Jithu's speed is already in his take
    const lead = Buffer.alloc(Math.round((line.pauseBefore ?? 0) * 24000) * 2);
    const pcm = await level(Buffer.from(result.audio, 'base64'), speed);
    // A whoosh only where something changes on screen: a new card, or Vackachan walking on.
    const entrance = line.speaker === 'vackachan' && !line.offscreen && !vackachanOn;
    if (entrance) vackachanOn = true;
    scenes.push({ duoAction: line.duoAction, id: 'line-' + i, at: Math.round(at * 1000) / 1000, headline: line.card || line.speaker, note: '', speaker: line.speaker, ...(line.offscreen ? { offscreen: true } : {}),
      face: line.face || 'neutral', pose: line.pose || 'lean_in', energy: line.speaker === 'jithu' ? 'normal' : 'hype', side: line.speaker === 'jithu' ? 'left' : 'right', enter: 'slide',
      template: 'key_idea', data: { title: line.card }, ...(i > 0 && (line.card || entrance) ? { sfx: 'whoosh-transitions-simple-whoosh-1' } : {}) } as StickSceneV2);
    const voiceAt = at + lead.length / 48000;
    for (const w of result.words) words.push({ id: String(words.length), text: w.text, start: voiceAt + w.start / speed, end: voiceAt + w.end / speed });
    const pause = Buffer.alloc(i === lines.length - 1 ? 12000 : 3840);
    tracks.push(lead, pcm, pause); samples += (lead.length + pcm.length + pause.length) / 2;
  }
  if (options.endCard) {
    scenes.push({ ...scenes.at(-1)!, id: 'clinic-end-card', at: samples / 24000, duoAction: 'end-card', sfx: undefined, data: options.endCard });
    tracks.push(Buffer.alloc(24000 * 2 * 3));
    samples += 24000 * 3;
  }
  await fs.mkdir(path.dirname(options.outWav), { recursive: true });
  const raw = options.outWav + '.pcm';
  await fs.writeFile(raw, Buffer.concat(tracks));
  await ffmpeg(['-v', 'error', '-y', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', raw, options.outWav]);
  await fs.rm(raw, { force: true });
  options.progress?.('Voices ready', 1);
  return { words, scenes, seconds: samples / 24000 };
}
