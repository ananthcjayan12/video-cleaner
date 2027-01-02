import { FREEBIE_KEYWORD } from './freebie.js';
import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { isExpertNiche, nicheValue, type Niche } from './ideas.js';
import { generateStructuredText, type TextModelChoice, type TextModelConfig } from './text-models.js';
import { recordUsage } from './usage.js';
import { mentorRulesBlock, TIMING_TOLERANCE } from './mentor-rules.js';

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

/** Gemini's female prebuilt voices (Dr. Pooja's AI reels, 2026-12-08: Sulafat; her clone is laid over it). */
export const FEMALE_VOICES: Array<{ id: string; label: string }> = [
  { id: 'Sulafat', label: 'Sulafat · warm (female)' },
  { id: 'Achernar', label: 'Achernar · soft (female)' },
  { id: 'Vindemiatrix', label: 'Vindemiatrix · gentle (female)' },
  { id: 'Despina', label: 'Despina · smooth (female)' },
  { id: 'Kore', label: 'Kore · firm (female)' },
  { id: 'Leda', label: 'Leda · youthful (female)' },
  { id: 'Aoede', label: 'Aoede · breezy (female)' },
  { id: 'Autonoe', label: 'Autonoe · bright (female)' },
  { id: 'Callirrhoe', label: 'Callirrhoe · easy-going (female)' },
  { id: 'Erinome', label: 'Erinome · clear (female)' },
  { id: 'Gacrux', label: 'Gacrux · mature (female)' },
  { id: 'Laomedeia', label: 'Laomedeia · upbeat (female)' },
  { id: 'Pulcherrima', label: 'Pulcherrima · forward (female)' },
  { id: 'Zephyr', label: 'Zephyr · bright (female)' },
];
/** Every voice the studio offers (male first, then female). */
export const STUDIO_VOICES = [...MALE_VOICES, ...FEMALE_VOICES];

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
  /** 'elevenlabs': the account's cloned voice reads the script itself (ElevenLabs v4, language set), no Gemini take
   *  underneath. The Voice Changer has no Malayalam, so it bent Gemini's Malayalam into a non-Malayali accent (Pooja, 2026-12-08). */
  voiceEngine: 'gemini' | 'elevenlabs';
  /** "My face + my voice" mix. 'stick' (Jithu, Ananthu): stick hook first, up to 3 stick scenes. 'photo' (Pooja, 2026-12-08):
   *  about 10-15 s of face in 2-3 s moments, realistic photos for the rest, stick scenes rare (0-1) and never the opening. */
  hybridStyle: 'stick' | 'photo';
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
  /** How steady that voice reads (ElevenLabs stability 0-1; 1 = steady). Unset: ElevenLabs' own default. */
  cloneStability?: number;
  /** The talking-head portrait (file in ~/.video-cleaner/looks) for "My face + my voice" reels. */
  faceLook: string;
  /** More portraits of the same person (same coat, other poses). With faceRotate on, each new AI reel takes the next
   *  one of [faceLook, ...faceLooks] in turn (owner, 2026-12-19, Dr Athira: "each time different poses"). */
  faceLooks?: string[]; faceRotate?: boolean;
};

export const DEFAULT_STUDIO_SETTINGS: StickStudioSettings = {
  niche: 'dental',
  voiceEngine: 'gemini',
  hybridStyle: 'stick',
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
    voiceEngine: raw.voiceEngine === 'elevenlabs' ? 'elevenlabs' : 'gemini',
    hybridStyle: raw.hybridStyle === 'photo' ? 'photo' : 'stick',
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
    ...(Array.isArray(raw.faceLooks) ? { faceLooks: (raw.faceLooks as unknown[]).filter((look): look is string => typeof look === 'string' && /^[\w.-]+\.(png|jpe?g|webp)$/i.test(look)).slice(0, 12) } : {}),
    ...(raw.faceRotate === true ? { faceRotate: true } : {}),
    ...(typeof raw.cloneStability === 'number' && Number.isFinite(raw.cloneStability) ? { cloneStability: clamp(raw.cloneStability, 0, 1, 0.5) } : {}),
  };
}

/**
 * Whose studio: the owner's own (undefined / 'personal': ~/.video-cleaner/stick-studio.json) or another account's
 * (user, 2026-11-30: stick reels for any account the owner allows), kept in brands/<id>/stick-studio.json with
 * defaults from that account's field: its speaker, theme and its own face pack (never the owner's face).
 */
export type StudioAccount = { id: string; niche?: string };
export const SPEAKER: Record<string, string> = { dental: 'young dentist', physio: 'physiotherapist', nutrition: 'nutritionist', optometry: 'optometrist', ayurveda: 'Ayurveda doctor', business: 'marketing and business coach', landscape: 'landscape architect' };
export const accountFacePack = (workspaceId: string) => `a-${workspaceId}`.replace(/[^a-z0-9_-]/gi, '').slice(0, 40);
const isOwn = (account?: StudioAccount) => !account || account.id === 'personal';
const accountFile = (account: StudioAccount) => path.join(process.env.VIDEO_CLEANER_BRANDS_DIR || path.join(os.homedir(), '.video-cleaner', 'brands'), account.id.replace(/[^a-zA-Z0-9_-]/g, ''), 'stick-studio.json');
export function accountStudioDefaults(account: StudioAccount): Partial<StickStudioSettings> {
  const speaker = SPEAKER[account.niche ?? 'dental'] ?? 'young doctor';
  const niche = nicheValue(account.niche);
  const theme = niche === 'business' || niche === 'landscape' ? 'editorial' : niche;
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
    lines: { type: 'array', minItems: 2, maxItems: 30, items: { type: 'string' } },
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

/**
 * A doctor's own account (Pooja, 2026-12-08): a reel shared for inspiration is retold by the doctor herself to patients
 * and families. Keep the reference's hook, story and retention tricks; never the clinic-owner marketing angle
 * (clinicAngle is Jithu's: he is a consultant talking TO clinic owners).
 */
export function doctorAngle(settings: StickStudioSettings) {
  if (settings.niche === 'business-ai') return '';
  if (isExpertNiche(settings.niche)) return expertAngle(settings);
  const speaker = scriptSpeaker(settings);
  return [
    `WHO IS TALKING (always): the ${speaker} herself or himself, in first person, talking straight to the viewers: patients, parents and families in Kerala who follow the clinic. It is a doctor's own health reel, not marketing advice.`,
    `- Speak as the doctor: "ഞാൻ", "എന്റെ അടുത്ത് വരുന്ന patients-ൽ", "clinic-ൽ ഞാൻ എപ്പോഴും കാണുന്നത്", "നിങ്ങളുടെ പല്ല്", "നിങ്ങളുടെ കുട്ടിക്ക്". Address the viewer as a patient or parent ("നിങ്ങൾ"), never as "Doctor" or a clinic owner.`,
    '- Never talk about getting patients, marketing, Google reviews, Instagram growth, WhatsApp campaigns, the front desk or competing clinics. The value is health knowledge the viewer can use: what causes it, what they are doing wrong, what to do instead, when to see a dentist.',
    "- Use the reference reel only for its topic, hook style, story shape and retention tricks (open loop, twist, pattern break, a surprising fact, a relatable everyday moment). Translate its examples into everyday Kerala life: chaya after food, kids and sweets, brushing habits, well water, a festival sadya.",
    '- Warm, confident, caring and a little playful, like a friendly young doctor explaining to a patient in the chair. Concrete, true details instead of vague advice. Never copy the reference reel\'s lines.',
  ].join('\n');
}

/** What the voice is laid over: a stick-figure skit (the default), the creator's face moments with pictures, or pictures only. */
export type ScriptReelKind = 'stick' | 'face' | 'pictures';
/** The shortest script the writer is asked for (owner, 2026-12-14: the mentor plans 8-s trial loops; it was 15). */
export const SCRIPT_MIN_SECONDS = 7;
/**
 * How long a script may run (owner, 2026-12-15: "our main priority is understanding … if 20 seconds is the mentor timing
 * even 5-10 seconds extended is fine"). The planned length is the aim; clarity may add up to 10 seconds, or 3 when the
 * mentor's trial is testing length itself (an 8 s loop vs a 58 s reel: a longer reel would spoil the test).
 */
export const CLARITY_EXTRA_SECONDS = 10;
export const LENGTH_TEST_EXTRA_SECONDS = 3;
export const isLengthTest = (concept = '') => /^This trial tests:.*(\blength\b|\bloop\b|\d+\s*-?\s*s(ec(ond)?s?)?\b.*\bvs\b)/im.test(concept);
export type LengthRange = { seconds: number; max: number; min: number; rate: number };
export function lengthRange(seconds: number, concept = '', rate = 2.2): LengthRange {
  return { seconds, max: seconds + (isLengthTest(concept) ? LENGTH_TEST_EXTRA_SECONDS : CLARITY_EXTRA_SECONDS), min: Math.round(seconds * 0.7), rate };
}
/** At or under this, the tight short-reel shape applies (hook = promise, answer, send line). */
export const SHORT_REEL_SECONDS = 20;

const REEL_KIND_INTRO: Record<ScriptReelKind, string> = {
  stick: 'You write the voiceover for a short vertical reel (Instagram Reels / YouTube Shorts). A stick-figure version of the creator acts it out with on-screen cards, so the words must carry the whole story.',
  face: 'You write the voiceover for a short vertical reel (Instagram Reels / YouTube Shorts). The creator\'s own voice speaks it; the screen shows short moments of the creator talking and, most of the time, a picture of what each line says. Write lines that are easy to picture.',
  pictures: 'You write the voiceover for a short vertical reel (Instagram Reels / YouTube Shorts) told with pictures only: the creator\'s own voice speaks over a picture for every line, no face on screen. Write for the pictures: each line is one picture (a 1-4 word reaction line stays on the picture before it), a new picture every 2-3 seconds, and the words point at what is on screen ("ഈ chart-ൽ…", "ഈ പല്ല് നോക്കൂ").',
};

/**
 * An expert's own account that is not a clinic (owner, 2026-12-18: Roniya, a landscape architect): she talks in first
 * person to the people her field serves; the value is knowledge they can use at home. No health or clinic wording.
 */
export function expertAngle(settings: StickStudioSettings) {
  const speaker = scriptSpeaker(settings);
  return [
    `WHO IS TALKING (always): the ${speaker} herself or himself, in first person, talking straight to the viewers: the people her or his work is for (see the creator's standing notes). It is an expert's own reel, not marketing advice and not a sales pitch.`,
    '- The value is knowledge the viewer can use: what goes wrong, why, what to do instead, and when to call a professional.',
    "- Use a reference reel only for its topic, hook style, story shape and retention tricks; translate its examples into the viewer's own home and everyday life. Never copy its lines.",
    "- Warm, confident and clear, like an expert friend standing with the viewer in their own space. Concrete, true details instead of vague advice; never invent prices, projects, clients or places worked on.",
  ].join('\n');
}

/** The same 5 steps for an expert who is not a clinic (isExpertNiche): no teeth, no health rules. */
const EXPERT_STORY_METHOD = [
  'STORY METHOD (the same 5 steps as every account we run):',
  "1. STOP: line 1 stops the scroll with something specific: a mistake the viewer can check in their own home, a cost, a belief it overturns or a surprising answer, and it makes clear what the reel is about. No greeting, no \"hi guys\".",
  '2. STAY: line 1 makes a promise the viewer only gets by watching (an open loop). Make the promise clear by about 6 seconds, then deliver it; not too early, never not at all.',
  '3. FEEL: every line paints something the viewer can see: their yard, a wall, the rain, a tree, the afternoon sun, a number. If a line paints nothing, rewrite it.',
  '4. FINISH: every line adds something new and grows out of the line before it (but / so, never and-then). Around the middle, one fresh beat: a detail or a turn the viewer did not expect.',
  '5. SEND: one line a viewer would forward to someone building or fixing a house. End the moment the promise is paid off: no recap, no outro.',
  'One idea per reel.',
].join('\n');

/** How the expert sounds in English (isExpertNiche with English scripts; the Malayali voice block is for Malayalam). */
const ENGLISH_EXPERT_VOICE = [
  'NATURAL SPOKEN VOICE (how she or he really talks on camera; habits only, never anyone\'s sentences):',
  '1. ONE person talking to ONE viewer, like explaining to a friend: calm, sure, a little playful. Never a lecture, a brochure or a list being read out.',
  '2. Simple, everyday Indian English: short spoken sentences, contractions ("it\'s", "you\'ll"), the words home owners use (sit-out, compound wall, interlock). Every technical word is explained in plain words the first time.',
  '3. Lines join like speech ("So…", "But…", "And here\'s the thing…") where a person naturally would, not on every line.',
  '4. When it helps, point at what is on screen in words ("look at this yard"), not on every picture.',
  '5. HONESTY: where it fits, say the catch or when to call a professional; not needed in every reel.',
  'Never: YouTube-style intros or outros ("hey guys", "watch till the end", "don\'t forget to subscribe"), greetings, recaps.',
  '6. NO LABELS IN THE VOICE: a format, series or segment name ("Part 2", the series name) and how a picture was made ("AI picture") go on screen and in the title, never in the voice.',
].join('\n');

/**
 * The 5-step story method for health / clinic accounts (owner, 2026-12-14: Pooja's scripts got one sentence of
 * guidance while Ananthu's got the full method), with the mentor app's rules for every PractiReel script
 * (~/phone-insights/mentor/playbook.md: promise clear by ~6 s, a fresh beat midway, end when the promise is paid off,
 * one send moment) and the health rules kept.
 */
const CLINIC_STORY_METHOD = [
  'STORY METHOD (the same 5 steps as every account we run, inside the health rules):',
  '1. STOP: line 1 stops the scroll with something specific: a fact the viewer can check in their own mouth or body, a patient\'s quoted words, or a number, and it makes clear what the reel is about. No greeting, no "hello friends".',
  '2. STAY: line 1 makes a promise the viewer only gets by watching (an open loop). Make the promise clear by about 6 seconds, then deliver it; not too early, never not at all.',
  '3. FEEL: every line paints something the viewer can see: a tooth, a mirror, a toothbrush, a moment at home, a number. If a line paints nothing, rewrite it.',
  '4. FINISH: every line adds something new and grows out of the line before it (but / so, never and-then). Around the middle, one fresh beat: a new detail or a turn the viewer did not expect, said in words this account has not used before.',
  '5. SEND: one line a Malayali viewer would forward to the family WhatsApp group. End the moment the promise is paid off: no recap, no outro.',
  'One idea per reel.',
].join('\n');

/**
 * How a native Malayali creator really talks (owner, 2026-12-15: mentor scripts "feel mechanical"). The reference is
 * Sharique Samsudheen: 8 of his solo videos transcribed (~/.video-cleaner/voice-refs/sharique). His lines run 1 to 18
 * words, 14% are 1-3 word reactions, and joining words (അപ്പൊ, അതായത്, പക്ഷേ, So, But) come about every 5th line; our
 * mentor scripts had 4-13 words a line, no short lines and almost no joining words. Habits only, never his sentences.
 * The mentor's rules still decide what is said and when; this decides how it sounds.
 */
/**
 * Understandable narration (owner, 2026-12-15, after the first native-voice samples: "the audience get cut off, they
 * will not understand what is talking, no connection"). Sharique speaks at the same 2-2.2 words a second as our
 * scripts; the difference is what the words do: he sets one picture the viewer can see ("line up every adult in India
 * by salary"), keeps every point inside it, explains each term with അതായത്, says what each fact means for the viewer,
 * and comes back to the opening. Above the voice: a script that sounds Malayali but cannot be followed has failed.
 */
export const CLARITY = [
  'UNDERSTANDABLE NARRATION (the most important part: a viewer who hears it ONCE, half-watching, without looking at the screen, must follow every line and feel it is about them):',
  '1. ONE PICTURE: in line 1-2 set one everyday picture or situation the viewer can see (a person, a place, a moment, a number from their life) and hang every point on it; come back to it at the end. Never a set of loose facts.',
  '2. CONTEXT FIRST: by the end of line 2 the viewer knows what this reel is about, who is talking to whom, and why it matters to them, in plain complete sentences. A quote is said the way a person retells it, with whose words they are in the same breath ("ഒരുപാട് പേര് എന്നോട് പറയും, ഈ കറുത്ത പാടിന് filling വേണമെന്ന്."); never a bare quote that sounds like the speaker is talking to someone else (owner, 2026-12-18: "Doctor, braces എന്നാ ഇരുമ്പ് കമ്പി." in her own voice).',
  '3. COMPLETE THOUGHTS: every line is a full sentence a viewer who joins at that line can understand. Name the thing instead of "ഇത് / അത്" unless it was named in the line just before. No fragments like "ഒന്ന്, X എന്ന്.". When pointing at something on screen, also say in words what it is.',
  '4. EVERY POINT IS EXPLAINED: what it is in kitchen words, a small example from the viewer\'s own life where it helps, and what it means for them. Every technical word is explained the first time in everyday words, in whatever way she would say it ("probe എന്ന് പറഞ്ഞാ ഒരു ചെറിയ കമ്പി", or just the plain word); not the same pattern for every point.',
  '5. CONNECT THE STEPS: the viewer always knows where we are and how each point links to the one before, the way a person naturally moves on in conversation.',
  '6. FEWER THINGS, FULLY SAID: deliver exactly the planned points, each one fully understood; drop side facts that need extra explaining. One point clearly understood beats three half-said.',
  '7. ONE CONTINUOUS FLOW: the reel never jumps. Each line picks up from the one before (അപ്പൊ, അതുകൊണ്ട്, പക്ഷേ, ഇനി), so a viewer is never left asking "what is this now?".',
  '8. GRANDMOTHER TEST: a 60-year-old in Kerala hearing it once on the phone speaker understands every line and could tell a neighbour what it said.',
].join('\n');

/**
 * Line 1 (owner, 2026-12-18): Pooja's views follow the share of viewers still there at 3 s (70% held: 18,400 views;
 * 17%: stuck at 131). "തണുത്ത വെള്ളത്തിൽ പല്ല് പുളിക്കാൻ 4 കാരണമുണ്ട്. Ranked." gave nobody a reason to stay.
 */
export const OPENING_LINE = 'LINE 1 (the first 3 seconds decide whether anyone stays): give the viewer a reason to stay: a belief it overturns, a mistake they are making, what it costs them, or a surprising answer, about a moment from their own life. A topic plus a count ("X-ന് 4 കാരണമുണ്ട്", "N things about X") is not enough on its own; the count can follow in line 2.';

export function nativeVoice(kind: 'business' | 'consultant' | 'doctor') {
  return [
    'NATIVE MALAYALI VOICE (how the best Malayalam explainers talk on camera; copy the habits, never anyone\'s sentences):',
    '1. ONE person talking to ONE viewer, like explaining to a friend across the table: calm, sure, a little playful. Never a lecture, a press note or a list being read out.',
    '2. RHYTHM: lines vary in length. A short reaction (1-3 words: "അതാണ് കാര്യം.", "മിക്കപ്പോഴും അല്ല.") only right after the fact it reacts to, when its meaning is obvious, at most twice a reel. Every other line is a complete sentence.',
    '3. GLUE: lines join like speech, not like bullet points: "അപ്പൊ…", "അതായത്…", "പക്ഷേ…", "ഇനി…", "എന്ന് വെച്ചാ…", "So…", "But wait…". Use them where a person naturally would, never the same one twice in a row, never as a quota.',
    '4. POINT AT IT: when it helps, point at what is on screen or in hand and name it in words ("ദാ ഈ പല്ലിന്റെ model"), so a viewer who only listens still follows; not on every picture, and not the same look-command every reel.',
    '5. A MOMENT, NOT A FACT LIST: where the topic allows, tell a small moment in the present tense with stakes that climb ("അപ്പോഴാണ് ദാ…", "അപ്പൊ അതും…"), then land the number.',
    '6. POINTS: when the reel has points, move through them the way a person talks (numbering them only when that is natural: "ഒന്ന്, …", "ഇനി…"), never as a label with a colon, and never the same sentence pattern for every point. Each point carries one concrete detail (a number, a time of day, an object, a habit) AND what it means for the viewer. Never read out "Plus:" / "Minus:"; say the trade-off as one sentence with പക്ഷേ. The count and the points themselves stay exactly as planned.',
    '7. HONESTY: where it fits, say the catch or what you are NOT saying ("പക്ഷേ എല്ലാർക്കും അങ്ങനെ ആകണമെന്നില്ല"). It builds trust; it is not needed in every reel.',
    '8. Rough numbers the Malayali way ("ഒരു 20% ഒക്കെ"). The ending may call back to the opening detail, then the send line.',
    '9. FRESH EVERY TIME: every quoted phrase in these instructions and in the account\'s rules shows a KIND of line; write your own words for this reel, and never reuse an opening, turn or send line from the account\'s recent reels (listed below when known).',
    'Never: YouTube-style intros or outros ("Let\'s start", "video മുഴുവൻ കാണണം", "എന്റെ കൂടെ നിൽക്കൂ"), greetings, recaps.',
    // Owner, 2026-12-18: "You asked", "Ranked", "Tier 1" in Pooja's scripts; no dentist ever talks like that.
    kind === 'doctor'
      ? '10. NO LABELS IN THE VOICE: a format, series or segment name ("Ranked", "You asked", "Patient says", "Tier 1", "S tier", "Part 2", the series name) and how a picture was made ("AI picture") go on screen and in the title, never in the voice. Say it the way a doctor really talks in the chair: a patient\'s words are retold ("ഒരുപാട് പേര് എന്നോട് പറയും, ഇതിന് filling വേണമെന്ന്."), a viewer\'s question is "reel-ന് താഴെ ഒരാൾ ചോദിച്ചു…", a ranking is the order she would choose them in ("ഇതാണ് ഞാൻ ഏറ്റവും അവസാനം പറയുന്നത്…", "എനിക്ക് ഏറ്റവും ഇഷ്ടം ഇതാണ്, കാരണം…"), and a picture is named by what it shows ("ദാ ഈ മുറിച്ച പല്ല് നോക്കിക്കേ").'
      : '10. NO LABELS IN THE VOICE: a format, series or segment name ("Ranked", "You asked", "Part 2", the series name) and how a picture was made go on screen and in the title, never in the voice; say it the way a person really talks.',
    kind === 'business' ? 'English carries the punch and the turns ("But wait", "In fact", "Seriously,"); Malayalam carries the story.'
      : kind === 'consultant' ? 'English carries the punch and the turns ("But wait", "In fact"); Malayalam carries the story. He talks to the clinic owner ("Doctor, …") like their sharp, cheeky consultant.'
        : 'A doctor talking to patients and parents: warm and reassuring first, then the "പക്ഷേ" ("ചെറിയ അളവിൽ ആണെങ്കിൽ വലിയ കുഴപ്പമില്ല. പക്ഷേ…"). English only for words Malayalis say in English (medical words, everyday English) and the odd short punch. A question to the viewer is fine where she would naturally ask one ("ചായ കുടിക്കുമ്പോ പല്ല് പുളിക്കാറുണ്ടോ?").',
  ].join('\n');
}

/** Spoken Kerala Malayalam for clinic accounts (owner, 2026-12-15: the same depth the business niche already had). */
const CLINIC_SPOKEN = [
  'Spoken forms, the way people really say them: "ചെയ്താ മതി", "അപ്പൊ", "നമുക്ക്", "ഒക്കെ" ("പല്ലിലൊക്കെ"), "വലിയ കുഴപ്പമില്ല", "chance ഉണ്ട്", "കേട്ടോ", "അല്ലേ"; "X എന്ന് പറഞ്ഞാ" or "X എന്ന് പറയുന്നത്" for "X means" (never a bare "എന്നാ", which sounds like "then").',
  'Never bookish or written Malayalam: no "ആകുന്നു", "ചെയ്യുന്നതാണ്", "ആയതിനാൽ", "മുഖേന", "ഉപയോഗിക്കാവുന്നതാണ്", "ഒന്നാമതായി", "ഇനി നമുക്ക് നോക്കാം", "അതുകൊണ്ട് തന്നെ", "സുഹൃത്തുക്കളേ", "-ന്റെ സൂചനയാണ്", "…ചിരിക്കുകയാണ്".',
  'Think in Malayalam, do not translate from English: verbs, not nouns ("അവിടെയാ തുടങ്ങുന്നത്", not "അതിന്റെ ആദ്യ സൂചനയാണ്"); the thing first, then what happens to it.',
  'Read every line aloud in your head: would a Malayali really say it like that to the person in front of them? If it sounds written, rewrite it.',
].join(' ');

/**
 * Which draft goes out (owner, 2026-12-15: "our main priority is understanding"): first, what a viewer cannot follow
 * (a promise left half done counts the same as a line they get lost at), then the account's approved rules (the mentor),
 * then it sounds native. Lower is better, compared in that order.
 */
export function draftScore(verdict: PromiseCheck | null): number[] {
  if (!verdict) return [99, 99, 99];
  return [(verdict.delivered ? 0 : 1) + verdict.unclear.length, verdict.breaks + (verdict.weakOpening ? 1 : 0), verdict.stiff.length];
}

/**
 * Format and series names said aloud (owner, 2026-12-18: Pooja said "You asked", "Ranked", "Tier 1"; "a dentist would
 * never say that") and naming how a picture was made ("ദാ ഈ AI picture-ൽ"). Checked in code for doctors' scripts, so a
 * checker that lets one through still sends it back for a rewrite.
 */
const SPOKEN_LABELS: Array<[RegExp, string]> = [
  [/\brank(ed|ing|s)?\b/i, '"rank" said aloud'],
  [/\btiers?\b/i, '"tier" said aloud'],
  [/\byou\s+asked\b/i, '"You asked" said aloud'],
  [/\bpatients?\s+says?\b/i, '"Patient says" said aloud'],
  [/\b(episode|ep\.?\s*\d+|part\s*\d+)\b/i, 'an episode or part number said aloud'],
  [/\bAI[\s-]*(picture|photo|image|chart|video|drawing|render)/i, 'says the picture is AI-made'],
];
export function spokenLabels(lines: string[], series = ''): StiffLine[] {
  const name = series.trim().toLowerCase();
  return lines.flatMap((line, i) => {
    const hits = SPOKEN_LABELS.filter(([pattern]) => pattern.test(line)).map(([, why]) => why);
    if (name.length >= 4 && line.toLowerCase().includes(name)) hits.push(`the series name "${series.trim()}" said aloud`);
    return hits.length ? [{ line: i + 1, why: `${hits.join(', ')}; a doctor never says that to a patient` }] : [];
  });
}
/** Last resort after the rewrites: a label in front of a line ("Patient says: '…'", "Ranked: …", "You asked, …") is cut off. */
export function dropLeadingLabels(lines: string[], series = ''): string[] {
  const names = ['ranked', 'you asked', 'patient says', 'patients say', series.trim()].filter((name) => name.length >= 4)
    .map((name) => name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'));
  const lead = new RegExp(`^\\s*(${names.join('|')})\\s*[:,\u2013\u2014-]\\s*`, 'i');
  return lines.map((line) => line.replace(lead, '').trim()).filter(Boolean);
}
export const betterScore = (a: number[], b: number[]) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; };
/** Lines a first-time viewer still gets lost at, after the rewrites, before the autopilot holds the reel for a look. */
export const CLARITY_HOLD_LINES = 2;
export type CheckedScript = { script: StickScript; verdict: PromiseCheck | null; log: string[] };
/**
 * Write, check, and rewrite up to `rounds` times with the reasons (owner, 2026-12-15; one rewrite since 2026-12-18:
 * 25 of 45 rewrites from 2026-12-15 to 12-18 were thrown away as no better, and a script took about 7 minutes). A rewrite may change the words,
 * never the plan: once a draft keeps its promise, a rewrite that drops its numbers, keyword or length (rewriteDrift) is
 * not used, and a rewrite only replaces the best draft when it scores better (draftScore). Shared by the mentor writer.
 */
export async function writeCheckedScript(options: { write: (feedback?: string, previous?: StickScript) => Promise<StickScript>; check: (script: StickScript) => Promise<PromiseCheck | null>;
  seconds: number; language: StickStudioSettings['scriptLanguage']; feedback?: string; previous?: StickScript; rounds?: number;
  /** Numbers from the mentor's planned opening (plannedNumbers): a rewrite never drops them. */
  planned?: string[];
  /** The allowed length and the speaker's pace (lengthRange). */
  range?: LengthRange }): Promise<CheckedScript> {
  const log: string[] = [];
  let best = await options.write(options.feedback, options.previous);
  let verdict = await options.check(best);
  for (let round = 0; round < (options.rounds ?? 1) && verdict; round++) {
    const reasons = rewriteReasons(verdict, options.seconds, best, options.range?.max);
    if (!reasons) break;
    log.push(`rewrite ${round + 1}: ${reasons.replace(/\s+/g, ' ').slice(0, 500)}`);
    const candidate = await options.write(`${reasons}\nFix exactly these, and do not make any other line less clear, less natural or off-plan. Keep everything else: ${verdict.weakOpening ? 'the same topic and its numbers (only line 1 gets a new reason to stay)' : 'the same opening idea and its numbers'}, the same count and points in the same order, the same ending and send line target, a length within the allowed seconds.`, best);
    const next = await options.check(candidate);
    const drift = verdict.delivered ? rewriteDrift(best, candidate, options.seconds, options.language, FREEBIE_KEYWORD, options.planned, options.range) : '';
    if (drift) { log.push(`rewrite ${round + 1} not used: ${drift}`); continue; }
    if (!betterScore(draftScore(next), draftScore(verdict))) { log.push(`rewrite ${round + 1} not used: not better (${draftScore(next)} vs ${draftScore(verdict)})`); continue; }
    best = candidate; verdict = next;
  }
  return { script: best, verdict, log };
}

/**
 * What the account's recent scripts already said (owner, 2026-12-15: 6 of Pooja's 9 scripts turned on "ഇത് പലരെയും
 * ഞെട്ടിക്കും", 4 ended "അച്ഛനോ അമ്മയ്ക്കോ അയക്കൂ"): each script's opening and send line, and any 3-word phrase that
 * shows up in 3 or more of them. Newest scripts first.
 */
export function recentVoiceLines(scripts: string[][], max = 8): string[] {
  const recent = scripts.filter((lines) => lines.length).slice(0, max);
  const out: string[] = [];
  for (const lines of recent) out.push(lines[0], ...(lines.length > 2 ? [lines[1]] : []), lines[lines.length - 1]);
  const seen = new Map<string, number>();
  for (const lines of recent) {
    const grams = new Set<string>();
    for (const line of lines) {
      const words = line.replace(/[.,!?:;"'‘’“”—–-]+/g, ' ').split(/\s+/).filter(Boolean);
      for (let i = 0; i + 3 <= words.length; i++) { const gram = words.slice(i, i + 3).join(' '); if (!/^\d/.test(gram)) grams.add(gram); }
    }
    for (const gram of grams) seen.set(gram, (seen.get(gram) ?? 0) + 1);
  }
  const repeated = [...seen.entries()].filter(([, count]) => count >= 3).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([gram]) => `(said in several reels) ${gram}`);
  return [...new Set([...repeated, ...out])];
}

/** Owner, 2026-12-14 ("9 bite types" promised 9 and explained 1): whatever line 1 promises must be fully delivered. */
const PROMISE_RULE = 'PROMISE RULE: whatever line 1 promises must be fully delivered inside this reel. If it says "9 types", all 9 are named (or shown on a planned chart that the words point at); if it says "3 signs", all 3 are given. If every item cannot be explained in the time, explain the most important fully and name the rest in one plain line that points at the list on screen; only if even that cannot fit, promise less ("the 3 I see most often") instead of leaving it half done. A viewer who watches to the end must get everything the opening promised.';

/** How this account's speaker talks, for the writer (owner, 2026-12-15): their own habits, and what recent reels already said. */
export type ScriptVoice = {
  /** brands/<id>/voice.md: the speaker's own words and habits, from their real recordings. */
  speaker?: string;
  /** Openings, turns and send lines of the account's recent scripts: never reused. */
  recent?: string[];
  /** This speaker's real pace (brands/<id>/voice.json, measured from their reels): Pooja ~1.9, the AI voices ~2.5. */
  wordsPerSecond?: number;
};
/** The speaker's words a second: measured for the account when known, else the language's estimate. */
export const speakerRate = (language: StickStudioSettings['scriptLanguage'], voice?: ScriptVoice) =>
  voice?.wordsPerSecond && voice.wordsPerSecond > 1 && voice.wordsPerSecond < 4 ? voice.wordsPerSecond : wordsPerSecond(language);
export function buildScriptPrompt(input: { concept: string; settings: StickStudioSettings; seconds?: number; feedback?: string; previous?: StickScript; sourceText?: string; jithu?: boolean; accountRules?: string[];
  /** What the voice is laid over (default: a stick-figure skit). */
  reelKind?: ScriptReelKind; voice?: ScriptVoice }) {
  const { settings } = input;
  const persona = input.jithu ? jithuPersona(settings) : '';
  const isBusiness = settings.niche === 'business-ai';
  const expert = isExpertNiche(settings.niche);
  const seconds = Math.round(clamp(input.seconds, SCRIPT_MIN_SECONDS, 120, settings.scriptSeconds));
  const rate = speakerRate(settings.scriptLanguage, input.voice);
  const words = Math.round(seconds * rate);
  const range = lengthRange(seconds, input.concept, rate);
  const language = settings.scriptLanguage === 'english'
    ? 'Write in simple, spoken Indian English.'
    : isBusiness
      ? [
        'LANGUAGE: SPOKEN Malayalam with natural Manglish, the way a young Kochi guy who builds tech actually talks to a friend over a chaya, or the way top Malayali creators talk on Reels. Not a press note, a news reader, a teacher or an AI voice.',
        'Malayalam is the base, but switch freely into English words AND short English phrases wherever a Malayali naturally would ("Simple ആണ്.", "Seriously, ഇത് free ആണ്.", "That\'s it.", "Game changer ഒന്നും അല്ല, pure common sense.", "Plot twist:"). Malayalam parts in Malayalam script, English parts in English letters. Mix, but do not write whole lines in English back to back: the voice is still a Malayali talking.',
        'Never translate a word Malayalis say in English (software, bill, free, setup, customer, staff, salary, month, lakh, stock, WhatsApp, AI, GST, login, server, open source, owner...); join Malayalam suffixes with a hyphen: "AI-യെ", "WhatsApp-ൽ", "staff-ന്".',
        'Spoken forms only: "രീതിയിലാ", "ചെയ്താ മതി", "ആയിരുന്നപ്പോ", "എന്നാ", "അപ്പൊ", "എല്ലാർക്കും", "ചുമ്മാ", "തപ്പി", "പണി", "സംഭവം", "പോരേ". Never bookish or teacher Malayalam: no "ആകുന്നു", "ചെയ്യുന്നതാണ്", "ആയതിനാൽ", "മുഖേന", "ഉപയോഗിക്കാവുന്നതാണ്", "ഒന്നാമതായി", "ഇനി നമുക്ക് നോക്കാം", "അതുകൊണ്ട് തന്നെ", "സുഹൃത്തുക്കളേ". Talk about the AI or the software like a helper ("അവൻ ചെയ്തോളും").',
        'Read every line aloud in your head: would a friend really say it like that across the table? If it sounds written, rewrite it.',
        'Do not stamp "Kerala" on everything; use it only when it adds real meaning.',
        'Numbers as digits.',
      ].join(' ')
      : [
        `Write in everyday spoken Kerala Malayalam (Malayalam script), the way a ${persona ? 'young marketing consultant talks to the clinic owners he helps' : `${scriptSpeaker(settings)} talks to her or his patients and followers`}, not bookish or formal Malayalam.`,
        'English words that Malayalis normally say in English (doctor, clinic, reel, appointment, follow, cavity, X-ray, brushing...) stay in English letters inside the Malayalam sentence, with the Malayalam suffix joined by a hyphen: "Doctors-നും", "reel-ൽ", "clinic-ലേക്ക്".',
        CLINIC_SPOKEN,
        'Numbers as digits.',
      ].join(' ');
  const voiceKind = isBusiness ? 'business' as const : persona ? 'consultant' as const : 'doctor' as const;
  const speaker = input.voice?.speaker?.trim();
  const recent = (input.voice?.recent ?? []).map((line) => line.trim()).filter(Boolean).slice(0, 40);
  return [
    REEL_KIND_INTRO[input.reelKind ?? 'stick'],
    persona,
    ...(input.sourceText
      ? [
        'TOPIC: the reel is about the SAME topic as the reference reel below. Do not switch to a different subject.',
        input.sourceText,
        persona ? clinicAngle(settings) : doctorAngle(settings),
        input.concept.trim() ? `CREATOR'S CHANGES FOR OUR VERSION (apply them, but stay on the reference reel's topic):\n${input.concept.trim()}` : '',
      ]
      : [`CONCEPT FROM THE CREATOR:\n${input.concept.trim()}`, persona || isBusiness ? '' : doctorAngle(settings)]),
    `LENGTH: planned ${seconds} seconds, roughly ${words} words at this speaker's pace (${rate} words a second). Understanding comes first: if the plan cannot be said clearly in ${seconds} seconds, it may run up to ${range.max} seconds (about ${Math.round(range.max * rate)} words), never longer, and never add words just to fill.`,
    `TIME PLAN (do this before writing): about 6-8 seconds to set the scene, then the points, then 3-4 seconds to end. Work out the seconds each point gets. Each point is one complete thought: what it is AND why it matters to the viewer. If the planned count still leaves under about 5 seconds a point at ${range.max} seconds, keep the count: the full list is on screen, the voice explains the most important points fully and names the rest together in one plain line that points at the screen.`,
    language,
    CLARITY,
    OPENING_LINE,
    expert && settings.scriptLanguage === 'english' ? ENGLISH_EXPERT_VOICE : nativeVoice(voiceKind),
    speaker ? `HOW THIS SPEAKER REALLY TALKS (from their own recordings; this comes FIRST: no rule in this prompt, the account's included, may make a line sound unlike this person; sound like them, use their habits and words, never copy whole sentences):\n${speaker.slice(0, 2500)}` : '',
    recent.length ? `THIS ACCOUNT'S RECENT REELS ALREADY SAID THESE (do not reuse these openings, turns or send lines, or their wording; find a new way):\n- ${recent.join('\n- ')}` : '',
    isBusiness
      ? [
        'STORY METHOD (owner, 2026-12-09, from Tuan Le\'s "psychology behind addictive storytelling": the 5 steps every viral video gets people through). Use all five:',
        '1. STOP (format + pattern break): use a familiar Reels format the viewer already likes (pick ONE from the list below), then break their prediction once with something they cannot guess. Familiar shape, unpredictable inside.',
        '2. STAY (open a question in the first 2 seconds, answer it at the end): line 1 opens a curiosity gap, disbelief or a "that\'s me" moment AND tells the viewer where we are and who this is (a kind of business, a moment, a rupee figure), e.g. a receptionist with 3 phones at 9 PM, an owner in Dubai who cannot see today\'s dues. Hold the real answer until near the end; answer too early and they leave. Never lead with the tool or product name in the first 3 lines: the moment it looks like a product, the brain files it as an ad. Give one quick authority cue early, shown not claimed (what I set up, what I saw, what I tested), never a title.',
        '3. FEEL (words you can picture, about their life): every line must be something the viewer can see in their head: a person, a place, an object, a time, a number. Close-your-eyes test: if a line paints nothing, rewrite it. Make it about the owner\'s life, not features: ask "why does the owner care?" twice and talk at that level (sleeping without worry, a Sunday off, staff who cannot hold the business hostage, money saved for their kid\'s fees), not "it has a dashboard".',
        '4. FINISH (every setup pays off): anything you show early must matter later (Chekhov\'s gun): the 3 phones, the ₹ figure, the 9 PM moment come back at the end. Every line gives NEW information; cut filler and repetition. Join beats with "but" or "therefore" ("പക്ഷേ...", "അപ്പൊ...", "അതോടെ..."), never "and then" ("പിന്നെ... പിന്നെ..."). No flat numbered list of tools: if several tools appear, each must be the answer to the problem the previous line opened.',
        '5. SEND (worth sending to a friend): the whole reel must be easy to retell in one sentence, carry a strong emotion (surprise or a laugh, at least one genuinely funny or cheeky line), and make the person who shares it look smart or caring. Ask yourself: what does the sharer get to say about themselves by sending this?',
        'FLOW (owner, 2026-12-09: "sentences look like points"): it must sound like ONE person telling ONE story in one go, not a list read out line by line. Every line grows out of the line before it: it answers the question that line raised, shows what happened because of it, reacts to it ("ഹ, അവിടെയാ കളി", "സത്യം പറഞ്ഞാ...", "എന്ന് വെച്ചാ..."), or calls back to something from earlier. A sentence may run across two lines, with the next line finishing it. Carry the opening detail (the person, the moment, the number) through the middle, so the middle is still that story. Tools are never introduced one by one in a row: each tool appears because of what just happened in the story ("അപ്പൊ ചോദ്യം, GST bill ആര് ഉണ്ടാക്കും? അവിടെയാ ERPNext."). Shuffle test: if lines 3 to the end could be swapped around and nobody would notice, it is a list; rewrite it as cause and effect.',
        'FAMILIAR FORMATS (from our study of 15 viral AI/business reels, Dec 2026), pick the one that fits:',
        'A. Salary replacement: "N jobs you pay a ₹X salary for that AI or free software can do". One concrete role per beat.',
        'B. While you sleep / at 2 AM: a specific time, the business is closed or you are busy, and the system already did the job. Result first, then how.',
        'C. Just dropped / X killed Y: a new feature or rule change from the last few days, framed around ONE business pain. Only if the concept is real news.',
        'D. Proof first, how second: line 1 is the finished result with its number, line 2 reveals how, then the steps.',
        'E. What NOT to do: a fear or safety list. Built for shares, so end with a share line.',
        'F. Owner story: one owner, one painful moment, the twist, the fix on real screens, the payoff.',
        'G. Paid vs free / myth vs truth: what they pay now vs what it really costs, with the honest catch.',
        'NAMES: picture details come from roles, times, objects and numbers ("the receptionist", "the owner\'s brother-in-law who does the accounts", "9:40 PM", "₹3,000 every month"), not invented proper names. Only use a business name, a person\'s name or a town if the concept or the earlier parts give one.',
        'Every number must be real, and give real value inside the reel itself, so a viewer learns something even without commenting. Be bold and playful, never preachy. End on a short, clever line that pays off the opening, not a lecture.',
      ].join('\n')
      : expert ? `${EXPERT_STORY_METHOD}\nSHAPE: one continuous story, not a list of facts. Line 1 is the hook: a mistake, a cost or a surprising answer about the viewer's own home that stops the scroll in under 3 seconds. Then the common belief, the twist or the real reason (why), what to do instead, and a short payoff. End with one natural closing line.`
      : `${CLINIC_STORY_METHOD}\nSHAPE: one continuous story, not a list of facts. Line 1 is the hook: a surprising fact, a patient's words or a relatable moment that stops the scroll in under 3 seconds. Then the common belief, the twist or the real reason (why), what to do instead, and a short payoff. End with one clear call to action.`,
    PROMISE_RULE,
    seconds <= SHORT_REEL_SECONDS ? `SHORT REEL (about ${seconds} seconds): aim for about ${seconds} seconds spoken; line 1 is the promise and says what it is about; the very next lines deliver it (the answer, the list, the check the viewer can do), each in a complete, plain sentence; the last line is the send line. No extra setup lines beyond that. Every word earns its place.` : '',
    settings.cta ? `CALL TO ACTION to end on (adapt the wording naturally): ${settings.cta}` : (isBusiness ? `CALL TO ACTION: either the comment word ${FREEBIE_KEYWORD} for a real freebie (a PDF, template or prompt the viewer actually gets, e.g. "${FREEBIE_KEYWORD} എന്ന് comment ചെയ്താ മതി, PDF അയച്ചു തരാം"; always the word ${FREEBIE_KEYWORD}, never another word),`+' or a share line naming who to send it to ("business തുടങ്ങാൻ ആലോചിക്കുന്ന friend-ന് send ചെയ്യ്"). Never pure comment-bait: Malayalam viewers now mock "comment ചെയ്യ്" with nothing behind it. A share line plus one keyword is fine when there is a freebie.' : `End with one natural closing line, the way she would really say it: a send, save or follow line (the account\'s rules may say which; when there is a freebie: comment ${FREEBIE_KEYWORD}, never another word, as its own short sentence that says nothing else, after the sentence that says what the PDF has).`),
    isBusiness
      ? 'LINES: each line is one breath of the talk, 1-18 words: a sentence, part of a longer sentence that the next line finishes, or a short reaction. No stage directions, no speaker names, no emojis, no hashtags, no brackets, no markdown.'
      : 'LINES: each line is one breath of the talk, 1-18 words: a sentence, part of a longer sentence that the next line finishes, or a short reaction. No stage directions, no speaker names, no emojis, no hashtags, no brackets, no markdown.',
    isBusiness
      ? 'BUSINESS RULES: zero hype or fake revenue/profit guarantees (never "guaranteed lakhs/crores", "get rich quick", "zero risk"); explain real, buildable AI workflows and practical steps for small businesses; every number must be true.'
      : expert ? 'HONEST EXPERT RULES: no guarantees ("never floods again", "zero maintenance", "100%"); no invented prices, projects, clients or places; general advice only: say when soil, slope, structure or local rules need a professional to check.'
      : 'HEALTH RULES: no outcome guarantees, never "painless", "best", "guaranteed", "100%" or similar promises; no patient names or identifiable details; general information only, not a diagnosis.',
    settings.scriptNotes ? `CREATOR'S STANDING NOTES:\n${settings.scriptNotes}` : '',
    mentorRulesBlock(input.accountRules, input.concept),
    input.previous ? `PREVIOUS DRAFT:\nTitle: ${input.previous.title}\n${input.previous.lines.map((line, i) => `${i + 1}. ${line}`).join('\n')}` : '',
    input.feedback ? `CHANGES THE CREATOR ASKED FOR (apply them, keep what they did not mention):\n${input.feedback.trim()}` : '',
    (isBusiness ? 'Before answering, quietly draft 3 different opening lines and keep the strongest. Then check the 5 steps: which familiar format, and where is the pattern break? Does line 1 open a question and say where we are, without the tool name? Can every line be pictured? Does the opening detail run through the middle and pay off at the end? Shuffle test: does every line depend on the one before it? Are beats joined by but/therefore, not and-then or a numbered list? Is there one line that makes people laugh or say "what?!"? Can it be retold in one sentence? Does it sound like a real Malayali talking natural Manglish, not a textbook? ' : '') + 'Before answering, check: does line 1 hook? Is everything line 1 promises delivered by the end? Is it one story with a twist and a payoff? Is it within the allowed length, with no padding? Are English words in English letters? Does it follow every rule the account approved, at the time it gives? Now listen to it once as a first-time viewer who knows nothing and is not looking at the screen: by line 2, do they know what it is about and why it matters to them? Is every line a complete thought they can follow? Is every term explained? Does each point say how it links to the topic? Is there one picture that runs through it? Then read it aloud as a native Malayali: does it sound like one person talking (joining words, varied lines), or like a list being read out? Is any line bookish or translated? Does it reuse a phrase from the recent reels? Fix those lines. Then return JSON: title (short English working title, max 8 words) and lines.',
  ].filter(Boolean).join('\n\n');
}

export async function writeStickScript(options: {
  concept: string; seconds?: number; feedback?: string; previous?: StickScript; sourceText?: string; jithu?: boolean; reelKind?: ScriptReelKind;
  /** Rules approved in the Reels Mentor app for this account (server/mentor-rules.ts). */
  accountRules?: string[];
  /** The speaker's own way of talking and the account's recent lines (owner, 2026-12-15). */
  voice?: ScriptVoice;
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

export type StiffLine = { line: number; why: string };
export type PromiseCheck = { promise: string; delivered: boolean; fits: boolean; missing: string;
  /** Approved account rules this script breaks, with where (owner, 2026-12-15), and how many. */
  ruleBreaks: string; breaks: number;
  /** Lines a native Malayali would not say like that: bookish, translated, or read like a list item. */
  stiff: StiffLine[];
  /** Lines a first-time listener would not follow: missing context, an unexplained word, a jump, a fragment (owner, 2026-12-15). */
  unclear: StiffLine[];
  /** Line 1 gives no reason to stay (a topic plus a count), with why (owner, 2026-12-18); empty or absent when it is fine. */
  weakOpening?: string;
  /** Rule points the words cannot fix (the first frame, pictures, on-screen text, the topic) or timings off by under 3 s:
   * kept with the script, never a reason to rewrite (owner, 2026-12-18). */
  notes?: string };
const PROMISE_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['promise', 'delivered', 'fits', 'missing', 'rule_breaks', 'stiff_lines', 'unclear_lines', 'weak_opening', 'other_notes'],
  properties: { promise: { type: 'string' }, weak_opening: { type: 'string' }, other_notes: { type: 'array', items: { type: 'string' } }, delivered: { type: 'boolean' }, fits: { type: 'boolean' }, missing: { type: 'string' }, rule_breaks: { type: 'array', items: { type: 'string' } },
    stiff_lines: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['line', 'why'], properties: { line: { type: 'integer' }, why: { type: 'string' } } } },
    unclear_lines: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['line', 'why'], properties: { line: { type: 'integer' }, why: { type: 'string' } } } } },
};
/** When each line starts, in seconds, at the language's speaking speed (for rules with timings: "point 1 by 6 s"). */
export function lineStarts(lines: string[], language: StickStudioSettings['scriptLanguage'], pace?: number) {
  const rate = pace ?? wordsPerSecond(language); let words = 0;
  return lines.map((line) => { const at = words / rate; words += line.split(/\s+/).filter(Boolean).length; return Math.round(at * 10) / 10; });
}
export function buildPromiseCheckPrompt(script: StickScript, seconds: number, plannedVisual: string, language: StickStudioSettings['scriptLanguage'], accountRules: string[] = [], range?: LengthRange) {
  const words = script.lines.join(' ').split(/\s+/).filter(Boolean).length;
  const rate = range?.rate ?? wordsPerSecond(language); const max = range?.max ?? Math.round(seconds * 1.4); const min = range?.min ?? Math.round(seconds * 0.6);
  const starts = lineStarts(script.lines, language, rate);
  return [
    `You check a short reel script before it is voiced. Be strict and literal about the promise and the rules; listen like ${language === 'english' ? 'a native Indian English speaker' : 'a native Malayali'} for the voice.`,
    `SCRIPT (planned length about ${seconds} seconds, allowed ${min}-${max} seconds so it can be clear; it has ${words} words, about ${Math.round(words / rate)} seconds spoken at this speaker's pace; each line shows roughly when it starts):`,
    script.lines.map((line, i) => `${i + 1}. [${starts[i]}s] ${line}`).join('\n'),
    plannedVisual ? `PICTURES PLANNED FOR IT (they may deliver part of the promise if the words point at them):\n${plannedVisual}` : '',
    accountRules.length ? `RULES THIS ACCOUNT APPROVED (every script must follow them; timings use the line start times above):\n- ${accountRules.join('\n- ')}\n${TIMING_TOLERANCE}` : '',
    'Answer in JSON: promise = what line 1 promises the viewer, in a few English words; delivered = true only if a viewer who watches to the end gets ALL of it (every item counted, in the words or on a planned picture the words point at); fits = true if the spoken length is within the allowed seconds; missing = what is promised but not delivered, in a few English words (empty when delivered);',
    'rule_breaks = one entry per approved rule the SCRIPT\'S WORDS clearly break and a rewrite of the words can fix, saying where, in a few English words (empty list when they follow them all; a quoted example phrase in a rule is only an example, other words that do the same job follow the rule). NOT here: a timing that is off by 3 seconds or less (the times are estimates from word counts), and anything the words do not decide (the first frame, pictures, on-screen text, the cover, the topic chosen); put those in other_notes instead;',
    'other_notes = those other rule points, in a few English words each (empty list when none);',
    'unclear_lines = listen ONCE as a first-time viewer who knows nothing about the topic and is not looking at the screen: the lines where they would get lost: what the reel is about or whose words a quote are is not clear by line 2, a word or term not explained, "ഇത് / അത്" with nothing named before it, a fragment, a jump with no link to the topic or the point before, something only the screen explains, a point with no "what it means for me", or a point rushed so fast it is only named, not understood. Line number and why in a few English words. Empty when a first-time listener follows every line.',
    'weak_opening = listen to line 1 (and line 2) as a stranger scrolling past: if they give no reason to stay (no belief overturned, no mistake the viewer is making, no cost to them, no surprising answer; only a topic plus a count such as "X-ന് 4 കാരണമുണ്ട്", or a format name like "Ranked"), say why in a few English words; empty when line 1 gives a real reason to stay.',
    `stiff_lines = the lines ${language === 'english' ? 'a native Indian English speaker would not say like that out loud: written or brochure English, stiff formal wording, a point read out like a label ("One:", "Plus:")' : 'a native Kerala Malayali would not say like that out loud: bookish or written Malayalam, translated-from-English word order, a point read out like a label ("ഒന്ന്:", "Plus:")'}, a format or series name said aloud ("Ranked", "You asked", "Patient says", "Tier 1", "S tier"), naming how a picture was made ("AI picture"), or a stock phrase; line number and why in a few English words. Empty when every line sounds like a real person talking. Only lines that clearly need it.`,
  ].filter(Boolean).join('\n\n');
}
/** Does the script deliver what its first line promises, follow the account's rules, and sound spoken? (owner, 2026-12-14 / 12-15) */
export async function checkScriptPromise(options: { script: StickScript; seconds: number; plannedVisual?: string; settings: StickStudioSettings; accountRules?: string[]; range?: LengthRange;
  /** A doctor's script: format and series names said aloud are also found in code (spokenLabels), with the reel's series. */
  labels?: { series?: string };
  textConfig: TextModelConfig; choice: TextModelChoice; workDir: string; signal?: AbortSignal }): Promise<PromiseCheck> {
  const raw = await generateStructuredText({ config: options.textConfig, choice: options.choice, workDir: options.workDir, schema: PROMISE_SCHEMA, outputName: 'script-promise', signal: options.signal,
    prompt: buildPromiseCheckPrompt(options.script, options.seconds, options.plannedVisual ?? '', options.settings.scriptLanguage, options.accountRules, options.range) }) as Partial<{ promise: string; delivered: boolean; fits: boolean; missing: string; rule_breaks: string[] | string; stiff_lines: StiffLine[]; unclear_lines: StiffLine[]; weak_opening: string; other_notes: string[] | string }>;
  const breaks = (Array.isArray(raw.rule_breaks) ? raw.rule_breaks : raw.rule_breaks ? [raw.rule_breaks] : []).map((item) => String(item).trim()).filter(Boolean).slice(0, 10);
  const lines = (list: unknown) => (Array.isArray(list) ? list as StiffLine[] : []).map((item) => ({ line: Math.round(Number(item?.line)), why: String(item?.why ?? '').slice(0, 160) }))
    .filter((item) => item.line >= 1 && item.line <= options.script.lines.length).slice(0, 12);
  const stiff = lines(raw.stiff_lines);
  for (const label of options.labels ? spokenLabels(options.script.lines, options.labels.series) : []) {
    const seen = stiff.find((item) => item.line === label.line);
    if (seen) seen.why = `${seen.why}; ${label.why}`.slice(0, 200); else stiff.push(label);
  }
  stiff.sort((a, b) => a.line - b.line);
  const weakOpening = String(raw.weak_opening ?? '').trim().slice(0, 200);
  const notes = (Array.isArray(raw.other_notes) ? raw.other_notes : raw.other_notes ? [raw.other_notes] : []).map((item) => String(item).trim()).filter(Boolean).slice(0, 8).join('; ').slice(0, 500);
  return { promise: String(raw.promise ?? '').slice(0, 200), delivered: raw.delivered !== false, fits: raw.fits !== false, missing: String(raw.missing ?? '').slice(0, 200),
    ruleBreaks: breaks.join('; ').slice(0, 600), breaks: breaks.length, stiff, unclear: lines(raw.unclear_lines), ...(weakOpening ? { weakOpening } : {}), ...(notes ? { notes } : {}) };
}
/** What the one rewrite is asked to fix: the promise, the length, the account's rules and the stiff lines. Empty: nothing to fix. */
export function rewriteReasons(verdict: PromiseCheck, seconds: number, script: StickScript, max = seconds) {
  const parts: string[] = [];
  const within = max > seconds ? `${seconds}-${max} seconds` : `about ${seconds} seconds`;
  if (!verdict.delivered) parts.push(`The first line promises "${verdict.promise}". This is promised but not delivered: ${verdict.missing}. Deliver everything line 1 promises within ${within}; if it cannot fit, promise less.`);
  if (!verdict.fits) parts.push(`It is not within ${within}; make it fit.`);
  if (verdict.ruleBreaks) parts.push(`It breaks the account's approved rules: ${verdict.ruleBreaks}. Follow every rule.`);
  if (verdict.weakOpening) parts.push(`Line 1 gives a stranger no reason to stay (${verdict.weakOpening}): open on a belief it overturns, a mistake the viewer is making, what it costs them or a surprising answer, keeping the same topic, count and points; the count may follow in line 2.`);
  if (verdict.unclear.length) parts.push(`A first-time viewer, listening once without the screen, gets lost at these lines; make them clear and connected (complete sentences, the context said, every term explained, each point linked to the topic and to what it means for the viewer), using up to ${max} seconds if that is what it takes and dropping side facts, never a planned point: ${verdict.unclear.map((item) => `line ${item.line} "${script.lines[item.line - 1]}" (${item.why})`).join('; ')}.`);
  if (verdict.stiff.length) parts.push(`These lines do not sound like a native Malayali talking; say them the way a person really would (keep what they say): ${verdict.stiff.map((item) => `line ${item.line} "${script.lines[item.line - 1]}" (${item.why})`).join('; ')}.`);
  return parts.join('\n');
}
const NUMBER = /\d[\d,.]*%?/g;
const numbersIn = (text: string) => new Set((text.match(NUMBER) ?? []).map((n) => n.replace(/[,.]$/, '').replace(/,/g, '')));
const CLAIM_WORDS = /\b(best|no\.?\s?1|painless|guarantee[ds]?|100\s?%|miracle)\b|ഗ്യാരണ്ടി|വേദനയില്ലാത്ത/i;
/** The numbers in the mentor's planned opening line (the concept's "Opening idea", earlier "Opening line to start with"): a rewrite keeps them. */
export function plannedNumbers(concept: string): string[] {
  const hook = /Opening (?:line to start with|idea)[^:]*:\s*(.*)/.exec(concept)?.[1] ?? '';
  return [...numbersIn(hook)];
}
/**
 * A rewrite may change the words, never the plan (owner, 2026-12-15: "respect the mentor"). Compared with the draft it
 * replaces: the opening's numbers (the count) stay in the opening, the numbers of the mentor's planned opening line are
 * still said, the comment keyword stays, no claim words appear, and the length stays near the plan. Numbers the writer
 * added itself may go (a rule may ask to move or drop them). Returns why the rewrite drifted, or ''.
 */
export function rewriteDrift(before: StickScript, after: StickScript, seconds: number, language: StickStudioSettings['scriptLanguage'], keyword = FREEBIE_KEYWORD, planned: string[] = [], range?: LengthRange) {
  const reasons: string[] = [];
  const head = (script: StickScript) => script.lines.slice(0, 3).join(' ');
  const lostOpening = [...numbersIn(head(before))].filter((n) => !numbersIn(head(after)).has(n));
  if (lostOpening.length) reasons.push(`opening lost ${lostOpening.join(', ')}`);
  const lost = planned.map((n) => n.replace(/,/g, '')).filter((n) => numbersIn(before.lines.join(' ')).has(n) && !numbersIn(after.lines.join(' ')).has(n));
  if (lost.length) reasons.push(`planned numbers lost: ${lost.join(', ')}`);
  const has = (script: StickScript) => new RegExp(`\\b${keyword}\\b`).test(script.lines.join(' '));
  if (has(before) && !has(after)) reasons.push(`comment keyword ${keyword} lost`);
  if (CLAIM_WORDS.test(after.lines.join(' ')) && !CLAIM_WORDS.test(before.lines.join(' '))) reasons.push('a claim word appeared');
  const spoken = after.lines.join(' ').split(/\s+/).filter(Boolean).length / (range?.rate ?? wordsPerSecond(language));
  if (spoken > (range ? range.max + 2 : seconds * 1.4) || spoken < seconds * 0.6) reasons.push(`about ${Math.round(spoken)} s instead of ${seconds} s`);
  return reasons.join('; ');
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

/** ElevenLabs model that reads Malayalam itself in a cloned voice (v4: 94 languages; the Voice Changer models have no Malayalam). */
export const ELEVEN_TTS_MODEL = 'eleven_v4';
/** Speak through ElevenLabs instead of Gemini: this account has its own voice and chose it as the engine. */
export const speaksWithEleven = (settings: StickStudioSettings) => settings.voiceEngine === 'elevenlabs' && Boolean(settings.cloneVoiceId);
async function elevenLine(text: string, settings: StickStudioSettings, apiKey: string, signal?: AbortSignal): Promise<Pcm> {
  if (!apiKey) throw new Error('No ElevenLabs API key is set (Settings → API keys), so this voice cannot be made.');
  let lastError = '';
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt) await new Promise(resolve => setTimeout(resolve, 3000 * attempt));
    if (signal?.aborted) throw new Error('Stopped.');
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${settings.cloneVoiceId}?output_format=pcm_24000`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'xi-api-key': apiKey }, signal,
      body: JSON.stringify({ text, model_id: ELEVEN_TTS_MODEL, language_code: settings.scriptLanguage === 'english' ? 'en' : 'ml',
        ...(settings.cloneStability !== undefined ? { voice_settings: { stability: settings.cloneStability } } : {}) }),
    }).catch(error => { lastError = error instanceof Error ? error.message : String(error); return null; });
    if (!response) continue;
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);
      lastError = `ElevenLabs voice ${response.status}: ${detail}`;
      if (response.status === 401 && /payment/i.test(detail)) throw new Error('ElevenLabs refused: there is a payment issue on the ElevenLabs account. Pay the open invoice there, then try again.');
      if (response.status === 429 || response.status >= 500) continue;
      throw new Error(lastError);
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    return { samples: new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength - (bytes.byteLength % 2))), rate: 24000 };
  }
  throw new Error(lastError || 'ElevenLabs voice failed.');
}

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
  if (lineGapMs > 450) return 'Leave a clear, unhurried pause where a sentence ends; where a line carries on the same sentence, run on into it.';
  return 'Leave a short natural pause where a sentence ends; where a line carries on the same sentence, run on into it without a pause.';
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
  lines: string[]; settings: StickStudioSettings; apiKey: string; outWav: string; elevenLabsApiKey?: string;
  progress?: (done: number, total: number) => void; signal?: AbortSignal;
}): Promise<{ seconds: number }> {
  const { lines, settings } = options;
  const eleven = speaksWithEleven(settings);
  if (!eleven && !options.apiKey) throw new Error('Add a Gemini API key in Settings to make the AI voice.');
  if (!lines.length) throw new Error('The script has no lines.');
  const chunks = narrationChunks(lines);
  const voice = { ...settings, voiceStyle: `${settings.voiceStyle} ${pauseInstruction(settings.lineGapMs)}` };
  const clips: Pcm[] = [];
  for (const [index, chunk] of chunks.entries()) {
    options.progress?.(index, chunks.length);
    clips.push(...await speakWhole(chunk, (text) => (eleven ? elevenLine(text, settings, options.elevenLabsApiKey ?? '', options.signal) : ttsLine(text, voice, options.apiKey, options.signal))));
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
  await recordUsage({ kind: 'tts', provider: eleven ? 'elevenlabs' : 'gemini', model: eleven ? ELEVEN_TTS_MODEL : settings.ttsModel, audioSeconds: seconds, task: 'stick narration' });
  return { seconds };
}

/** One spoken sample line for the voice picker. */
export async function previewVoice(options: { settings: StickStudioSettings; apiKey: string; line?: string; outWav: string; elevenLabsApiKey?: string }) {
  const isBusiness = options.settings.niche === 'business-ai';
  const defaultLine = options.settings.scriptLanguage === 'english'
    ? (isBusiness
      ? 'Half your shop calls go missed after 7 PM. Here is the Malayalam AI receptionist that answers every single one.'
      : isExpertNiche(options.settings.niche) ? 'You paved your whole front yard for the car. That is exactly why the water stays there every monsoon.'
      : 'Most people brush twice a day. But here is the one mistake almost everyone makes.')
    : (isBusiness
      ? 'രാത്രി 7 മണി കഴിഞ്ഞാൽ നിങ്ങളുടെ shop-ലേക്ക് വരുന്ന calls miss ആവുന്നുണ്ടോ? അതിനുള്ള AI fix ഇതാണ്.'
      : 'ദിവസവും രണ്ടു നേരം brush ചെയ്തിട്ടും cavity വരുന്നുണ്ടോ? അതിന്റെ കാരണം ഇതാണ്.');
  const line = options.line?.trim() || defaultLine;
  const eleven = speaksWithEleven(options.settings);
  if (!eleven && !options.apiKey) throw new Error('Add a Gemini API key in Settings to hear the voice.');
  const pcm = eleven ? await elevenLine(line.slice(0, 300), options.settings, options.elevenLabsApiKey ?? '') : await ttsLine(line.slice(0, 300), options.settings, options.apiKey);
  await fs.mkdir(path.dirname(options.outWav), { recursive: true });
  await fs.writeFile(options.outWav, wavBytes(trimSilence(pcm.samples, pcm.rate), pcm.rate));
  await recordUsage({ kind: 'tts', provider: eleven ? 'elevenlabs' : 'gemini', model: eleven ? ELEVEN_TTS_MODEL : options.settings.ttsModel, audioSeconds: pcm.samples.length / pcm.rate, task: 'voice preview' });
}

// ---------------------------------------------------------------- narration jobs

export type NarrationJob = {
  id: string; state: 'running' | 'ready' | 'failed'; progress: number; stage: string;
  uploadId?: string; seconds?: number; error?: string; startedAt: number; abort?: AbortController;
  /** Own-voice takes are sped to the reel speed right here (owner, 2026-12-03), so the reel is built at that speed. */
  reelSpeed?: number;
  /** "Approve & make the reel": the reel starts by itself when the voice is ready; projectId is that reel. */
  thenReel?: boolean; projectId?: string;
};
export const narrationJobs = new Map<string, NarrationJob>();
export const newNarrationJob = (): NarrationJob => {
  for (const [id, job] of narrationJobs) if (Date.now() - job.startedAt > 6 * 3600_000) narrationJobs.delete(id);
  const job: NarrationJob = { id: randomUUID(), state: 'running', progress: 0, stage: 'Starting the voice…', startedAt: Date.now(), abort: new AbortController() };
  narrationJobs.set(job.id, job);
  return job;
};
