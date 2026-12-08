import { FREEBIE_KEYWORD } from './freebie.js';
import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { nicheValue, type Niche } from './ideas.js';
import { generateStructuredText, type TextModelChoice, type TextModelConfig } from './text-models.js';
import { recordUsage } from './usage.js';

/**
 * "Write it for me" stick-figure reels: concept -> AI script (approved by the owner) -> AI narration (Gemini TTS)
 * -> the normal stick pipeline (transcribe, plan, render) runs on the narration as if it were an uploaded voiceover.
 */

/** Gemini's male prebuilt voices with Google's one-word character for each. */
export const MALE_VOICES: Array<{ id: string; label: string }> = [
  { id: 'Sadaltager', label: 'Sadaltager · knowledgeable (default)' },
  { id: 'Charon', label: 'Charon · informative' },
  { id: 'Iapetus', label: 'Iapetus · clear' },
  { id: 'Orus', label: 'Orus · firm' },
  { id: 'Achird', label: 'Achird · friendly' },
  { id: 'Algieba', label: 'Algieba · smooth' },
  { id: 'Umbriel', label: 'Umbriel · easy-going' },
  { id: 'Alnilam', label: 'Alnilam · firm' },
  { id: 'Rasalgethi', label: 'Rasalgethi · informative' },
  { id: 'Schedar', label: 'Schedar · even' },
  { id: 'Puck', label: 'Puck · upbeat' },
  { id: 'Fenrir', label: 'Fenrir · excitable' },
  { id: 'Algenib', label: 'Algenib · gravelly' },
  { id: 'Enceladus', label: 'Enceladus · breathy' },
  { id: 'Zubenelgenubi', label: 'Zubenelgenubi · casual' },
  { id: 'Sadachbia', label: 'Sadachbia · lively' },
];

/** Script writer engine default: Claude CLI, Sonnet 5.5, high effort (owner's choice, 2026-11-26). */
export const DEFAULT_SCRIPT_ENGINE = { provider: 'claude-cli' as const, model: 'claude-sonnet-5-5', effort: 'high' };

export const DEFAULT_MALE_STYLE =
  'A Malayali man in his early thirties from Kerala, a friendly young doctor talking to people on Instagram. ' +
  'Native Malayalam speaker with a natural Kerala accent and intonation, warm, confident and clear. ' +
  'The English words in the text are said the way an educated Malayali says them in everyday Manglish, ' +
  'not with an American or British accent. Conversational and lively, like explaining to a friend, ' +
  'not a news reader, not dramatic. Steady, slightly brisk pace.';

export const BUSINESS_AI_STYLE =
  'An ordinary Malayali guy in his early thirties who builds AI tools, casually telling a friend on his phone how he does something. ' +
  'Everyday spoken Malayalam with natural Manglish for tech and business words (AI, WhatsApp, GST, research, setup), relaxed and warm, small natural pauses, a slight smile in the voice. ' +
  'Not a news reader, not an announcer, not a salesman, not an AI voice. Normal conversational speed.';
/** The previous default, so saved settings still holding it can be moved to the new one. */
export const OLD_BUSINESS_AI_STYLE =
  'A Malayali AI engineer and tech founder in his early thirties from Kerala, talking directly to Kerala business owners and shopkeepers on Instagram. ' +
  'Native Malayalam speaker with a crisp, energetic Kerala accent and natural Manglish pronunciation for tech and business terms (AI, agent, GST, WhatsApp, dashboard, ROI). ' +
  'Direct, practical, sharp, and conversational like a smart peer demoing a working tool — never a news reader, never salesy hype. Brisk, punchy pace.';

export type StickStudioSettings = {
  niche: Niche;
  voice: string;
  voiceStyle: string;
  ttsModel: string;
  /** 0.8-1.25: tempo applied after the voice is made (1 = as spoken). */
  speed: number;
  /** Silence between script lines, in milliseconds. */
  lineGapMs: number;
  scriptSeconds: number;
  scriptLanguage: 'malayalam' | 'english';
  /** Extra standing instructions for every script (audience, tone, words to avoid...). */
  scriptNotes: string;
  /** Closing call to action the script should end on (empty: the writer picks). */
  cta: string;
  /** Defaults applied to every new stick reel. */
  themeId: string;
  faces: string;
  badge: string;
  music: number;
  sfx: number;
  useOpenverse: boolean;
  /** 'cinematic' = photo set, moving camera, cast, punch boxes; 'classic' = the card layout. */
  look: 'cinematic' | 'classic';
  /** Who makes the set + photo sheet: ChatGPT in Chrome (falls back to Codex), Codex image generation, Gemini API, or none. */
  picturesEngine: 'chatgpt' | 'codex' | 'gemini' | 'none';
  /** ElevenLabs voice id of this account's own cloned voice ('' = none). Set: "My face + my voice" reels are offered. */
  cloneVoiceId: string;
  /** The talking-head portrait (file in ~/.video-cleaner/looks) for "My face + my voice" reels. */
  faceLook: string;
};

export const DEFAULT_STUDIO_SETTINGS: StickStudioSettings = {
  niche: 'dental',
  voice: 'Sadaltager',
  voiceStyle: DEFAULT_MALE_STYLE,
  ttsModel: process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-tts',
  speed: 1,
  lineGapMs: 220,
  scriptSeconds: 45,
  scriptLanguage: 'malayalam',
  scriptNotes: '',
  cta: '',
  themeId: 'dental',
  faces: 'stick-demo',
  badge: '',
  music: 0.12,
  sfx: 0.55,
  useOpenverse: false,
  look: 'cinematic',
  picturesEngine: 'chatgpt',
  cloneVoiceId: '',
  faceLook: '',
};

const settingsFile = () => process.env.VIDEO_CLEANER_STICK_SETTINGS || path.join(os.homedir(), '.video-cleaner', 'stick-studio.json');
const clamp = (value: unknown, min: number, max: number, fallback: number) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const text = (value: unknown, max: number, fallback: string) => (typeof value === 'string' ? value.trim().slice(0, max) : fallback);

export function normalizeStudioSettings(input: Partial<StickStudioSettings> | null | undefined): StickStudioSettings {
  const d = DEFAULT_STUDIO_SETTINGS;
  const raw = input ?? {};
  return {
    niche: raw.niche !== undefined ? nicheValue(raw.niche) : d.niche,
    voice: typeof raw.voice === 'string' && /^[A-Za-z]{2,30}$/.test(raw.voice) ? raw.voice : d.voice,
    voiceStyle: text(raw.voiceStyle, 1200, d.voiceStyle) || d.voiceStyle,
    ttsModel: typeof raw.ttsModel === 'string' && /^[a-z0-9.-]{3,60}$/.test(raw.ttsModel) ? raw.ttsModel : d.ttsModel,
    speed: clamp(raw.speed, 0.8, 1.25, d.speed),
    lineGapMs: Math.round(clamp(raw.lineGapMs, 0, 1200, d.lineGapMs)),
    scriptSeconds: Math.round(clamp(raw.scriptSeconds, 15, 120, d.scriptSeconds)),
    scriptLanguage: raw.scriptLanguage === 'english' ? 'english' : 'malayalam',
    scriptNotes: text(raw.scriptNotes, 1500, d.scriptNotes),
    cta: text(raw.cta, 200, d.cta),
    themeId: typeof raw.themeId === 'string' && /^[a-z0-9_-]{1,40}$/.test(raw.themeId) ? raw.themeId : d.themeId,
    faces: typeof raw.faces === 'string' && /^[a-z0-9_-]{1,40}$/i.test(raw.faces) ? raw.faces : d.faces,
    badge: text(raw.badge, 32, d.badge),
    music: clamp(raw.music, 0, 1, d.music),
    sfx: clamp(raw.sfx, 0, 1, d.sfx),
    useOpenverse: typeof raw.useOpenverse === 'boolean' ? raw.useOpenverse : d.useOpenverse,
    look: raw.look === 'classic' ? 'classic' : 'cinematic',
    picturesEngine: (['chatgpt', 'codex', 'gemini', 'none'] as const).find((e) => e === raw.picturesEngine) ?? d.picturesEngine,
    cloneVoiceId: typeof raw.cloneVoiceId === 'string' && /^[A-Za-z0-9]{10,40}$/.test(raw.cloneVoiceId) ? raw.cloneVoiceId : d.cloneVoiceId,
    faceLook: typeof raw.faceLook === 'string' && /^[\w.-]+\.(png|jpe?g|webp)$/i.test(raw.faceLook) ? raw.faceLook : d.faceLook,
  };
}

/**
 * Whose studio: the owner's own (undefined / 'personal': ~/.video-cleaner/stick-studio.json) or another account's
 * (user, 2026-11-30: stick reels for any account the owner allows), kept in brands/<id>/stick-studio.json with
 * defaults from that account's field: its speaker, theme and its own face pack (never the owner's face).
 */
export type StudioAccount = { id: string; niche?: string };
const SPEAKER: Record<string, string> = { dental: 'young dentist', physio: 'physiotherapist', nutrition: 'nutritionist', optometry: 'optometrist', business: 'marketing and business coach' };
export const accountFacePack = (workspaceId: string) => `a-${workspaceId}`.replace(/[^a-z0-9_-]/gi, '').slice(0, 40);
const isOwn = (account?: StudioAccount) => !account || account.id === 'personal';
const accountFile = (account: StudioAccount) => path.join(process.env.VIDEO_CLEANER_BRANDS_DIR || path.join(os.homedir(), '.video-cleaner', 'brands'), account.id.replace(/[^a-zA-Z0-9_-]/g, ''), 'stick-studio.json');
export function accountStudioDefaults(account: StudioAccount): Partial<StickStudioSettings> {
  const speaker = SPEAKER[account.niche ?? 'dental'] ?? 'young doctor';
  const niche = nicheValue(account.niche);
  const theme = niche === 'business' ? 'editorial' : niche;
  const voiceStyle = niche === 'business-ai' ? BUSINESS_AI_STYLE : DEFAULT_MALE_STYLE.replace('a friendly young doctor', `a friendly ${speaker}`);
  return { niche, voiceStyle, themeId: theme, faces: accountFacePack(account.id), badge: '', scriptNotes: '' };
}

export async function loadStudioSettings(account?: StudioAccount): Promise<StickStudioSettings> {
  const file = isOwn(account) ? settingsFile() : accountFile(account!);
  const raw = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
  const settings = normalizeStudioSettings(isOwn(account) ? raw : { ...accountStudioDefaults(account!), ...(raw ?? {}) });
  if (!isOwn(account)) settings.faces = accountFacePack(account!.id); // never another face pack
  if (settings.voiceStyle === OLD_BUSINESS_AI_STYLE) settings.voiceStyle = BUSINESS_AI_STYLE; // owner, 2026-12-03: normal Malayali, not a press voice
  return settings;
}

export async function saveStudioSettings(input: Partial<StickStudioSettings>, account?: StudioAccount): Promise<StickStudioSettings> {
  const next = normalizeStudioSettings({ ...await loadStudioSettings(account), ...input });
  if (!isOwn(account)) next.faces = accountFacePack(account!.id);
  const file = isOwn(account) ? settingsFile() : accountFile(account!);
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(next, null, 2), { mode: 0o600 });
  await fs.rename(tmp, file);
  return next;
}

/** The speaker the script writer imitates, from the voice description ("…, a friendly <speaker> talking…"). */
export const scriptSpeaker = (settings: StickStudioSettings) => settings.voiceStyle.match(/a friendly ([^,.]+?) talking/i)?.[1] ?? 'young doctor';

// ---------------------------------------------------------------- script

/** duo: a Jithu & Vackachan dialogue (lines then hold each line's text, for counts and lists). */
export type StickScript = { cinema?: boolean; title: string; lines: string[]; duo?: Array<{ speaker: 'jithu' | 'vackachan'; text: string; pose?: string; face?: string; card?: string; offscreen?: boolean }> };

const SCRIPT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'lines'],
  properties: {
    title: { type: 'string' },
    lines: { type: 'array', minItems: 3, maxItems: 30, items: { type: 'string' } },
  },
};

/** Measured with Gemini TTS (2026-11-26): Malayalam about 2.4 words a second, minus line gaps; English about 2.6. */
export const wordsPerSecond = (language: StickStudioSettings['scriptLanguage']) => (language === 'english' ? 2.5 : 2.2);

/** The owner's own studio is Jithu's (customer accounts narrate as their own doctors). */
export const isJithuStudio = (account?: StudioAccount) => isOwn(account);

/**
 * Owner's rule (2026-12-02): Jithu is a marketing consultant who helps clinic owners, never a doctor or a clinic owner,
 * so every Jithu script (solo and duo) is narrated that way. Clinic niches only.
 */
export function jithuPersona(settings: StickStudioSettings) {
  if (settings.niche === 'business-ai') return '';
  return [
    'WHO JITHU IS (always): a young Malayali marketing consultant who helps clinic owners (dental clinics first) get more patients and run a better clinic. He is NOT a doctor and NOT a clinic owner.',
    '- He speaks TO clinic owners and doctors, as their consultant: "നിങ്ങളുടെ clinic", "Doctor, ...". Never "my patients", "our clinic", "as a dentist" or treatment advice in his own voice.',
    '- He talks like someone who has worked with many clinics: what he sees working and failing ("ഞാൻ കണ്ട ഒരു clinic-ൽ..."), quick diagnoses of the mistake, and practical fixes for marketing, Google, Instagram, WhatsApp, the front desk and patient experience.',
    '- Tone: a friendly, confident, slightly cheeky expert on the clinic owner\'s side, not a salesman.',
  ].join('\n');
}

/**
 * Owner's rule (2026-12-02): a reel shared for inspiration is always retold from a clinic's point of view, even when
 * the reference is generic marketing advice, and it must be genuinely interesting, not a lecture. Clinic accounts only
 * (the business-ai niche keeps its own SME angle). Used by the solo and the Jithu & Vackachan script writers.
 */
export function clinicAngle(settings: StickStudioSettings) {
  if (settings.niche === 'business-ai') return '';
  return [
    "CLINIC ANGLE (always, even when the reference reel is generic marketing or business advice): retell the idea from a Kerala clinic's point of view, for clinic owners and doctors (dental clinics first).",
    '- Translate every generic example into a real clinic moment: patients searching "dentist near me", Google reviews and photos, WhatsApp appointment messages, missed calls at the front desk, empty chairs on a weekday, the clinic Instagram page, the receptionist, a festival season, a patient choosing the clinic down the road instead.',
    "- Keep the reference reel's core insight, but the problem, the stakes and the payoff must be the clinic's (more appointments, more trust, fewer no-shows), never a shop's or a brand's.",
    "MAKE IT INTERESTING AND COOL: a hook that a clinic owner instantly recognises as their own problem, a surprising twist or a funny-but-true observation, concrete specifics instead of vague advice, fast rhythm, and an ending that feels clever, not preachy. It should feel like a sharp creator's reel, not a marketing lecture. Never copy the reference reel's lines.",
  ].join('\n');
}

export function buildScriptPrompt(input: { concept: string; settings: StickStudioSettings; seconds?: number; feedback?: string; previous?: StickScript; sourceText?: string; jithu?: boolean }) {
  const { settings } = input;
  const persona = input.jithu ? jithuPersona(settings) : '';
  const isBusiness = settings.niche === 'business-ai';
  const seconds = Math.round(clamp(input.seconds, 15, 120, settings.scriptSeconds));
  const words = Math.round(seconds * wordsPerSecond(settings.scriptLanguage));
  const language = settings.scriptLanguage === 'english'
    ? 'Write in simple, spoken Indian English.'
    : isBusiness
      ? [
        'Write in everyday SPOKEN Malayalam (Malayalam script), the way a normal Malayali guy talks to a friend over tea, not a press release, news reader, teacher or AI voice.',
        'Use spoken forms, never written/bookish ones: "രീതിയിലാ" not "രീതിയിലാണ്", "ചെയ്താ മതി", "ആയിരുന്നപ്പോ", "എന്നാ", "അപ്പൊ", "എല്ലാർക്കും", "ചുമ്മാ", "തപ്പി"; never "ആകുന്നു", "ചെയ്യുന്നതാണ്", "ആയതിനാൽ", "മുഖേന". Short sentences. Talk about the AI like a helper ("അവൻ ചെയ്തോളും").',
        'English business and tech words that Malayalis normally say in English (AI, WhatsApp, GST, staff, salary, stock, research, setup, login, download, viral, prompt, comment...) stay in English letters inside the Malayalam sentence, with the Malayalam suffix joined by a hyphen: "AI-യെ", "WhatsApp-ൽ", "staff-ന്".',
        'Do not stamp "Kerala" on everything: say "business", "shop", "clinic"; use Kerala only when it adds real meaning.',
        'Numbers as digits.',
      ].join(' ')
      : [
        `Write in everyday spoken Kerala Malayalam (Malayalam script), the way a ${persona ? 'young marketing consultant talks to the clinic owners he helps' : `${scriptSpeaker(settings)} talks to friends`}, not bookish or formal Malayalam.`,
        'English words that Malayalis normally say in English (doctor, clinic, reel, appointment, follow, cavity, X-ray, brushing...) stay in English letters inside the Malayalam sentence, with the Malayalam suffix joined by a hyphen: "Doctors-നും", "reel-ൽ", "clinic-ലേക്ക്".',
        'Numbers as digits.',
      ].join(' ');
  return [
    'You write the voiceover for a short vertical reel (Instagram Reels / YouTube Shorts). A stick-figure version of the creator acts it out with on-screen cards, so the words must carry the whole story.',
    persona,
    ...(input.sourceText
      ? [
        'TOPIC: the reel is about the SAME topic as the reference reel below. Do not switch to a different subject.',
        input.sourceText,
        clinicAngle(settings),
        input.concept.trim() ? `CREATOR'S CHANGES FOR OUR VERSION (apply them, but stay on the reference reel's topic):\n${input.concept.trim()}` : '',
      ]
      : [`CONCEPT FROM THE CREATOR:\n${input.concept.trim()}`]),
    `LENGTH: about ${seconds} seconds spoken, roughly ${words} words in total.`,
    language,
    isBusiness
      ? [
        'SHAPE: pick the ONE pattern below that fits the concept best (from our study of 15 viral AI/business reels, Dec 2026), then tell it as one flowing story with "but / so" links. Numbered points ("മൂന്ന് കാര്യം. ഒന്ന്... രണ്ട്... മൂന്ന്...") are welcome when there are steps or tools, but each point must lead into the next.',
        'A. Salary replacement: "N jobs you pay a ₹X salary for that AI can do". One concrete local role per point (billing, WhatsApp replies, Instagram posts, Malayalam→Arabic for Gulf customers). Real rupee number in line 1.',
        'B. While you sleep / at 2 AM: a specific time, the shop is closed or you are busy, and the AI already did the job (booked the appointment, answered the chat, finished the research). Show the result, then how.',
        'C. Just dropped / X killed Y: a new AI feature from the last few days, framed around ONE business pain (GST invoices, bank reconciliation, Excel stock). Only use it if the concept is real news.',
        'D. Proof first, how second: line 1 is the finished result with its number ("22 creators, 15 viral reels, one report"), line 2 reveals AI made it while you did something else, then the steps.',
        'E. What NOT to do: a fear/safety list (e.g. customer data you must never paste into ChatGPT). Built for shares, so end with a share line, not a keyword.',
        'Every pattern: line 1 hooks in under 3 seconds with something concrete (a number, a time, a rupee amount, a finished result), never a vague question or "hello friends". Include one surprising, specific detail (a real number or observation) as the twist. Give real value inside the reel itself, so the viewer learns something even without commenting. End on a short, clever takeaway, not a lecture.',
      ].join('\n')
      : 'SHAPE: one continuous story, not a list of facts. Line 1 is the hook: a surprising fact, a question or a relatable moment that stops the scroll in under 3 seconds. Then the problem or common belief, the twist or the real reason (why), what to do instead, and a short payoff. End with one clear call to action.',
    settings.cta ? `CALL TO ACTION to end on (adapt the wording naturally): ${settings.cta}` : (isBusiness ? `CALL TO ACTION: either the comment word ${FREEBIE_KEYWORD} for a real freebie (a PDF, template or prompt the viewer actually gets, e.g. "${FREEBIE_KEYWORD} എന്ന് comment ചെയ്താ മതി, PDF അയച്ചു തരാം"; always the word ${FREEBIE_KEYWORD}, never another word),`+' or a share line naming who to send it to ("business തുടങ്ങാൻ ആലോചിക്കുന്ന friend-ന് send ചെയ്യ്"). Never pure comment-bait: Malayalam viewers now mock "comment ചെയ്യ്" with nothing behind it. A share line plus one keyword is fine when there is a freebie.' : `End with a natural call to action (follow, save, or book; when there is a freebie: comment ${FREEBIE_KEYWORD}, never another word).`),
    'LINES: each line is one spoken sentence or short phrase, 4-14 words, said in one breath. No stage directions, no speaker names, no emojis, no hashtags, no brackets, no markdown.',
    isBusiness
      ? 'BUSINESS RULES: zero hype or fake revenue/profit guarantees (never "guaranteed lakhs/crores", "get rich quick", "zero risk"); explain real, buildable AI workflows and practical steps for small businesses; every number must be true.'
      : 'HEALTH RULES: no outcome guarantees, never "painless", "best", "guaranteed", "100%" or similar promises; no patient names or identifiable details; general information only, not a diagnosis.',
    settings.scriptNotes ? `CREATOR'S STANDING NOTES:\n${settings.scriptNotes}` : '',
    input.previous ? `PREVIOUS DRAFT:\nTitle: ${input.previous.title}\n${input.previous.lines.map((line, i) => `${i + 1}. ${line}`).join('\n')}` : '',
    input.feedback ? `CHANGES THE CREATOR ASKED FOR (apply them, keep what they did not mention):\n${input.feedback.trim()}` : '',
    (isBusiness ? 'Before answering, also check: does it sound like a normal Malayali talking, not a press note or AI? Which pattern (A-E) did you use? ' : '') + 'Before answering, check: does line 1 hook? Is it one story with a twist and a payoff? Is the length right? Are English words in English letters? Then return JSON: title (short English working title, max 8 words) and lines.',
  ].filter(Boolean).join('\n\n');
}

export async function writeStickScript(options: {
  concept: string; seconds?: number; feedback?: string; previous?: StickScript; sourceText?: string; jithu?: boolean;
  settings: StickStudioSettings; textConfig: TextModelConfig; choice: TextModelChoice; workDir: string; signal?: AbortSignal;
}): Promise<StickScript> {
  if (!options.concept.trim() && !options.sourceText) throw new Error('Tell me what the reel is about first.');
  await fs.mkdir(options.workDir, { recursive: true });
  const raw = await generateStructuredText({
    config: options.textConfig,
    choice: options.choice,
    workDir: options.workDir,
    prompt: buildScriptPrompt(options),
    schema: SCRIPT_SCHEMA,
    outputName: 'stick-script',
    signal: options.signal,
  }) as { title?: unknown; lines?: unknown };
  return cleanScript(raw);
}

export function cleanScript(raw: { title?: unknown; lines?: unknown }): StickScript {
  const lines = (Array.isArray(raw?.lines) ? raw.lines : [])
    .map(line => String(line ?? '').replace(/[*_#`]/g, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .slice(0, 30)
    .map(line => line.slice(0, 300));
  if (lines.length < 2) throw new Error('The script came back empty. Try again or reword the concept.');
  return { title: String(raw?.title ?? '').trim().slice(0, 80) || 'Stick reel', lines };
}

// ---------------------------------------------------------------- narration (Gemini TTS)

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models/';
type Pcm = { samples: Int16Array; rate: number };

async function ttsLine(line: string, settings: StickStudioSettings, apiKey: string, signal?: AbortSignal): Promise<Pcm> {
  const body = {
    contents: [{ role: 'user', parts: [{ text: line, speech_metadata: { style: settings.voiceStyle } }] }],
    generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { voice: settings.voice } } },
  };
  let lastError = ''; let lastStatus = 0;
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt) await new Promise(resolve => setTimeout(resolve, lastStatus === 429 ? 8000 * attempt : 2000 * attempt));
    if (signal?.aborted) throw new Error('Stopped.');
    const response = await fetch(`${GEMINI_BASE}${settings.ttsModel}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey }, body: JSON.stringify(body), signal,
    }).catch(error => { lastError = error instanceof Error ? error.message : String(error); return null; });
    if (!response) continue;
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 400);
      lastError = `Gemini voice ${response.status}: ${detail}`; lastStatus = response.status;
      if (response.status === 429 && /PerDay/i.test(detail)) throw new Error('Gemini daily voice quota is used up. Try again tomorrow.');
      if (response.status === 429 || response.status >= 500) continue;
      throw new Error(lastError);
    }
    const json = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ inlineData?: { data: string; mimeType?: string } }> } }> };
    const part = json.candidates?.flatMap(c => c.content?.parts ?? []).find(p => p.inlineData)?.inlineData;
    if (!part) { lastError = 'Gemini returned no audio for a line.'; continue; }
    const bytes = Buffer.from(part.data, 'base64');
    if (bytes.subarray(0, 4).toString('latin1') === 'RIFF') return readWav(bytes);
    const rate = Number(/rate=(\d+)/i.exec(part.mimeType ?? '')?.[1] ?? 24000);
    return { samples: new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength - (bytes.byteLength % 2))), rate };
  }
  throw new Error(lastError || 'Gemini voice failed.');
}

function readWav(bytes: Buffer): Pcm {
  let offset = 12; let rate = 24000;
  while (offset + 8 <= bytes.length) {
    const id = bytes.toString('latin1', offset, offset + 4); const size = bytes.readUInt32LE(offset + 4);
    if (id === 'fmt ') rate = bytes.readUInt32LE(offset + 12);
    if (id === 'data') {
      const data = bytes.subarray(offset + 8, offset + 8 + size);
      return { samples: new Int16Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength - (data.byteLength % 2))), rate };
    }
    offset += 8 + size + (size % 2);
  }
  throw new Error('Gemini sent an unreadable WAV.');
}

/** Cut leading/trailing near-silence, keeping a short natural tail. */
export function trimSilence(samples: Int16Array, rate: number, threshold = 500, padMs = 60): Int16Array {
  const window = Math.max(1, Math.round(rate * 0.01));
  const loud = (i: number) => { let peak = 0; for (let j = i; j < Math.min(samples.length, i + window); j++) peak = Math.max(peak, Math.abs(samples[j])); return peak > threshold; };
  let start = 0; while (start < samples.length && !loud(start)) start += window;
  let end = samples.length; while (end > start && !loud(Math.max(start, end - window))) end -= window;
  const pad = Math.round((rate * padMs) / 1000);
  return samples.subarray(Math.max(0, start - pad), Math.min(samples.length, end + pad * 2));
}

export function wavBytes(samples: Int16Array, rate: number): Buffer {
  const data = Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength);
  const head = Buffer.alloc(44);
  head.write('RIFF', 0, 'latin1'); head.writeUInt32LE(36 + data.length, 4); head.write('WAVE', 8, 'latin1');
  head.write('fmt ', 12, 'latin1'); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22);
  head.writeUInt32LE(rate, 24); head.writeUInt32LE(rate * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34);
  head.write('data', 36, 'latin1'); head.writeUInt32LE(data.length, 40);
  return Buffer.concat([head, data]);
}

/** How the pause setting is said to the voice model (one request reads the whole script, so pauses are asked for). */
export function pauseInstruction(lineGapMs: number) {
  if (lineGapMs < 150) return 'Run the lines together with barely any pause at line breaks.';
  if (lineGapMs > 450) return 'Leave a clear, unhurried pause at each line break.';
  return 'Leave a short natural pause at each line break.';
}

/** Group lines into requests of at most ~1800 characters (about 2 minutes of speech), keeping whole lines. */
export function narrationChunks(lines: string[], maxChars = 700): string[] {
  const chunks: string[] = []; let current: string[] = [];
  for (const line of lines) {
    if (current.length && [...current, line].join('\n').length > maxChars) { chunks.push(current.join('\n')); current = []; }
    current.push(line);
  }
  if (current.length) chunks.push(current.join('\n'));
  return chunks;
}

/**
 * Gemini sometimes stops reading part-way and still answers OK (owner, 2026-12-06: ERPNext Part 2 came back with half its
 * lines missing, 28.8 characters a second where a full take is 14 to 16.5). A take faster than MAX_CHARS_PER_SECOND lost
 * words: try again, then read the halves separately; never hand back a short voice silently.
 */
export const MAX_CHARS_PER_SECOND = 22;
export const takeIsShort = (text: string, seconds: number) => text.length > 60 && text.length / Math.max(seconds, 0.1) > MAX_CHARS_PER_SECOND;
export async function speakWhole(text: string, speak: (text: string) => Promise<Pcm>, depth = 0): Promise<Pcm[]> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const pcm = await speak(text);
    const clip = { samples: trimSilence(pcm.samples, pcm.rate), rate: pcm.rate };
    if (!takeIsShort(text, clip.samples.length / clip.rate)) return [clip];
  }
  const lines = text.split('\n');
  if (lines.length < 2 || depth > 3) throw new Error('Gemini kept skipping part of the script, so the voice was not made. Try again, or shorten the long lines.');
  const half = Math.ceil(lines.length / 2);
  return [...await speakWhole(lines.slice(0, half).join('\n'), speak, depth + 1), ...await speakWhole(lines.slice(half).join('\n'), speak, depth + 1)];
}

/**
 * Read the whole script in ONE Gemini request (one continuous take, natural pacing, and far fewer requests than a
 * call per line, which ran into the per-minute limit). Since 2026-12-06 in parts of ~700 characters (about 45 s): long
 * single takes were cut short by Gemini.
 */
export async function narrateScript(options: {
  lines: string[]; settings: StickStudioSettings; apiKey: string; outWav: string;
  progress?: (done: number, total: number) => void; signal?: AbortSignal;
}): Promise<{ seconds: number }> {
  const { lines, settings } = options;
  if (!options.apiKey) throw new Error('Add a Gemini API key in Settings to make the AI voice.');
  if (!lines.length) throw new Error('The script has no lines.');
  const chunks = narrationChunks(lines);
  const voice = { ...settings, voiceStyle: `${settings.voiceStyle} ${pauseInstruction(settings.lineGapMs)}` };
  const clips: Pcm[] = [];
  for (const [index, chunk] of chunks.entries()) {
    options.progress?.(index, chunks.length);
    clips.push(...await speakWhole(chunk, (text) => ttsLine(text, voice, options.apiKey, options.signal)));
  }
  options.progress?.(chunks.length, chunks.length);
  const rate = clips[0].rate;
  const gap = new Int16Array(Math.round(rate * 0.35));
  const parts = [new Int16Array(Math.round(rate * 0.15)), ...clips.flatMap((clip, i) => (i < clips.length - 1 ? [clip.samples, gap] : [clip.samples])), new Int16Array(Math.round(rate * 0.4))];
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const joined = new Int16Array(total); let at = 0;
  for (const part of parts) { joined.set(part, at); at += part.length; }
  await fs.mkdir(path.dirname(options.outWav), { recursive: true });
  await fs.writeFile(options.outWav, wavBytes(joined, rate));
  const seconds = total / rate;
  await recordUsage({ kind: 'tts', provider: 'gemini', model: settings.ttsModel, audioSeconds: seconds, task: 'stick narration' });
  return { seconds };
}

/** One spoken sample line for the voice picker. */
export async function previewVoice(options: { settings: StickStudioSettings; apiKey: string; line?: string; outWav: string }) {
  const isBusiness = options.settings.niche === 'business-ai';
  const defaultLine = options.settings.scriptLanguage === 'english'
    ? (isBusiness
      ? 'Half your shop calls go missed after 7 PM. Here is the Malayalam AI receptionist that answers every single one.'
      : 'Most people brush twice a day. But here is the one mistake almost everyone makes.')
    : (isBusiness
      ? 'രാത്രി 7 മണി കഴിഞ്ഞാൽ നിങ്ങളുടെ shop-ലേക്ക് വരുന്ന calls miss ആവുന്നുണ്ടോ? അതിനുള്ള AI fix ഇതാണ്.'
      : 'ദിവസവും രണ്ടു നേരം brush ചെയ്തിട്ടും cavity വരുന്നുണ്ടോ? അതിന്റെ കാരണം ഇതാണ്.');
  const line = options.line?.trim() || defaultLine;
  if (!options.apiKey) throw new Error('Add a Gemini API key in Settings to hear the voice.');
  const pcm = await ttsLine(line.slice(0, 300), options.settings, options.apiKey);
  await fs.mkdir(path.dirname(options.outWav), { recursive: true });
  await fs.writeFile(options.outWav, wavBytes(trimSilence(pcm.samples, pcm.rate), pcm.rate));
  await recordUsage({ kind: 'tts', provider: 'gemini', model: options.settings.ttsModel, audioSeconds: pcm.samples.length / pcm.rate, task: 'voice preview' });
}

// ---------------------------------------------------------------- narration jobs

export type NarrationJob = {
  id: string; state: 'running' | 'ready' | 'failed'; progress: number; stage: string;
  uploadId?: string; seconds?: number; error?: string; startedAt: number; abort?: AbortController;
  /** Own-voice takes are sped to the reel speed right here (owner, 2026-12-03), so the reel is built at that speed. */
  reelSpeed?: number;
};
export const narrationJobs = new Map<string, NarrationJob>();
export const newNarrationJob = (): NarrationJob => {
  for (const [id, job] of narrationJobs) if (Date.now() - job.startedAt > 6 * 3600_000) narrationJobs.delete(id);
  const job: NarrationJob = { id: randomUUID(), state: 'running', progress: 0, stage: 'Starting the voice…', startedAt: Date.now(), abort: new AbortController() };
  narrationJobs.set(job.id, job);
  return job;
};
