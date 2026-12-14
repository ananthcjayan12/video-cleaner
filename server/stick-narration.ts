import { FREEBIE_KEYWORD } from './freebie.js';
import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { nicheValue, type Niche } from './ideas.js';
import { generateStructuredText, type TextModelChoice, type TextModelConfig } from './text-models.js';
import { recordUsage } from './usage.js';
import { mentorRulesBlock } from './mentor-rules.js';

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
  /** The talking-head portrait (file in ~/.video-cleaner/looks) for "My face + my voice" reels. */
  faceLook: string;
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
  };
}

/**
 * Whose studio: the owner's own (undefined / 'personal': ~/.video-cleaner/stick-studio.json) or another account's
 * (user, 2026-11-30: stick reels for any account the owner allows), kept in brands/<id>/stick-studio.json with
 * defaults from that account's field: its speaker, theme and its own face pack (never the owner's face).
 */
export type StudioAccount = { id: string; niche?: string };
const SPEAKER: Record<string, string> = { dental: 'young dentist', physio: 'physiotherapist', nutrition: 'nutritionist', optometry: 'optometrist', ayurveda: 'Ayurveda doctor', business: 'marketing and business coach' };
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
/** At or under this, the tight short-reel shape applies (hook = promise, answer, send line). */
export const SHORT_REEL_SECONDS = 20;

const REEL_KIND_INTRO: Record<ScriptReelKind, string> = {
  stick: 'You write the voiceover for a short vertical reel (Instagram Reels / YouTube Shorts). A stick-figure version of the creator acts it out with on-screen cards, so the words must carry the whole story.',
  face: 'You write the voiceover for a short vertical reel (Instagram Reels / YouTube Shorts). The creator\'s own voice speaks it; the screen shows short moments of the creator talking and, most of the time, a picture of what each line says. Write lines that are easy to picture.',
  pictures: 'You write the voiceover for a short vertical reel (Instagram Reels / YouTube Shorts) told with pictures only: the creator\'s own voice speaks over a picture for every line, no face on screen. Write for the pictures: each line is one picture, a new picture every 2-3 seconds, and the words point at what is on screen ("ഈ chart-ൽ…", "ഈ പല്ല് നോക്കൂ").',
};

/**
 * The 5-step story method for health / clinic accounts (owner, 2026-12-14: Pooja's scripts got one sentence of
 * guidance while Ananthu's got the full method), with the mentor app's rules for every PractiReel script
 * (~/phone-insights/mentor/playbook.md: promise clear by ~6 s, a fresh beat midway, end when the promise is paid off,
 * one send moment) and the health rules kept.
 */
const CLINIC_STORY_METHOD = [
  'STORY METHOD (the same 5 steps as every account we run, inside the health rules):',
  '1. STOP: line 1 stops the scroll with something specific: a fact the viewer can check in their own mouth or body, a patient\'s quoted words, or a number. No greeting, no "hello friends", no topic announcement.',
  '2. STAY: line 1 makes a promise the viewer only gets by watching (an open loop). Make the promise clear by about 6 seconds, then deliver it; not too early, never not at all.',
  '3. FEEL: every line paints something the viewer can see: a tooth, a mirror, a toothbrush, a moment at home, a number. If a line paints nothing, rewrite it.',
  '4. FINISH: every line adds something new and grows out of the line before it (but / so, never and-then). Around the middle, one fresh beat: a new detail or a "this one surprises people" turn.',
  '5. SEND: one line a Malayali viewer would forward to the family WhatsApp group. End the moment the promise is paid off: no recap, no outro.',
  'One idea per reel.',
].join('\n');

/** Owner, 2026-12-14 ("9 bite types" promised 9 and explained 1): whatever line 1 promises must be fully delivered. */
const PROMISE_RULE = 'PROMISE RULE: whatever line 1 promises must be fully delivered inside this reel. If it says "9 types", all 9 are named (or shown on a planned chart that the words point at); if it says "3 signs", all 3 are given. If the full answer cannot fit the length, promise less ("the 3 I see most often") instead of leaving it half done. A viewer who watches to the end must get everything the opening promised.';

export function buildScriptPrompt(input: { concept: string; settings: StickStudioSettings; seconds?: number; feedback?: string; previous?: StickScript; sourceText?: string; jithu?: boolean; accountRules?: string[];
  /** What the voice is laid over (default: a stick-figure skit). */
  reelKind?: ScriptReelKind }) {
  const { settings } = input;
  const persona = input.jithu ? jithuPersona(settings) : '';
  const isBusiness = settings.niche === 'business-ai';
  const seconds = Math.round(clamp(input.seconds, SCRIPT_MIN_SECONDS, 120, settings.scriptSeconds));
  const words = Math.round(seconds * wordsPerSecond(settings.scriptLanguage));
  const language = settings.scriptLanguage === 'english'
    ? 'Write in simple, spoken Indian English.'
    : isBusiness
      ? [
        'LANGUAGE: natural Manglish, the way a young Kochi guy who builds tech actually talks to a friend over a chaya, or the way top Malayali creators talk on Reels. Not a press note, a news reader, a teacher or an AI voice.',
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
        'Numbers as digits.',
      ].join(' ');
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
    `LENGTH: about ${seconds} seconds spoken, roughly ${words} words in total.`,
    language,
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
      : `${CLINIC_STORY_METHOD}\nSHAPE: one continuous story, not a list of facts. Line 1 is the hook: a surprising fact, a patient's words or a relatable moment that stops the scroll in under 3 seconds. Then the common belief, the twist or the real reason (why), what to do instead, and a short payoff. End with one clear call to action.`,
    PROMISE_RULE,
    seconds <= SHORT_REEL_SECONDS ? `SHORT REEL (about ${seconds} seconds): line 1 is the promise; the very next lines deliver it (the answer, the list, the check the viewer can do); the last line is the send line. No setup lines ("most people think…") unless that line is the twist itself. Every word earns its place.` : '',
    settings.cta ? `CALL TO ACTION to end on (adapt the wording naturally): ${settings.cta}` : (isBusiness ? `CALL TO ACTION: either the comment word ${FREEBIE_KEYWORD} for a real freebie (a PDF, template or prompt the viewer actually gets, e.g. "${FREEBIE_KEYWORD} എന്ന് comment ചെയ്താ മതി, PDF അയച്ചു തരാം"; always the word ${FREEBIE_KEYWORD}, never another word),`+' or a share line naming who to send it to ("business തുടങ്ങാൻ ആലോചിക്കുന്ന friend-ന് send ചെയ്യ്"). Never pure comment-bait: Malayalam viewers now mock "comment ചെയ്യ്" with nothing behind it. A share line plus one keyword is fine when there is a freebie.' : `End with a natural call to action (follow, save, or book; when there is a freebie: comment ${FREEBIE_KEYWORD}, never another word).`),
    isBusiness
      ? 'LINES: each line is one breath of the talk, 4-14 words: a sentence, or part of a longer sentence that the next line finishes. No stage directions, no speaker names, no emojis, no hashtags, no brackets, no markdown.'
      : 'LINES: each line is one spoken sentence or short phrase, 4-14 words, said in one breath. No stage directions, no speaker names, no emojis, no hashtags, no brackets, no markdown.',
    isBusiness
      ? 'BUSINESS RULES: zero hype or fake revenue/profit guarantees (never "guaranteed lakhs/crores", "get rich quick", "zero risk"); explain real, buildable AI workflows and practical steps for small businesses; every number must be true.'
      : 'HEALTH RULES: no outcome guarantees, never "painless", "best", "guaranteed", "100%" or similar promises; no patient names or identifiable details; general information only, not a diagnosis.',
    settings.scriptNotes ? `CREATOR'S STANDING NOTES:\n${settings.scriptNotes}` : '',
    mentorRulesBlock(input.accountRules, input.concept),
    input.previous ? `PREVIOUS DRAFT:\nTitle: ${input.previous.title}\n${input.previous.lines.map((line, i) => `${i + 1}. ${line}`).join('\n')}` : '',
    input.feedback ? `CHANGES THE CREATOR ASKED FOR (apply them, keep what they did not mention):\n${input.feedback.trim()}` : '',
    (isBusiness ? 'Before answering, quietly draft 3 different opening lines and keep the strongest. Then check the 5 steps: which familiar format, and where is the pattern break? Does line 1 open a question and say where we are, without the tool name? Can every line be pictured? Does the opening detail run through the middle and pay off at the end? Shuffle test: does every line depend on the one before it? Are beats joined by but/therefore, not and-then or a numbered list? Is there one line that makes people laugh or say "what?!"? Can it be retold in one sentence? Does it sound like a real Malayali talking natural Manglish, not a textbook? ' : '') + 'Before answering, check: does line 1 hook? Is everything line 1 promises delivered by the end? Is it one story with a twist and a payoff? Is the length right? Are English words in English letters? Then return JSON: title (short English working title, max 8 words) and lines.',
  ].filter(Boolean).join('\n\n');
}

export async function writeStickScript(options: {
  concept: string; seconds?: number; feedback?: string; previous?: StickScript; sourceText?: string; jithu?: boolean; reelKind?: ScriptReelKind;
  /** Rules approved in the Reels Mentor app for this account (server/mentor-rules.ts). */
  accountRules?: string[];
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

export type PromiseCheck = { promise: string; delivered: boolean; fits: boolean; missing: string };
const PROMISE_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['promise', 'delivered', 'fits', 'missing'],
  properties: { promise: { type: 'string' }, delivered: { type: 'boolean' }, fits: { type: 'boolean' }, missing: { type: 'string' } },
};
export function buildPromiseCheckPrompt(script: StickScript, seconds: number, plannedVisual: string, language: StickStudioSettings['scriptLanguage']) {
  const words = script.lines.join(' ').split(/\s+/).filter(Boolean).length;
  return [
    'You check a short reel script before it is voiced. Be strict and literal.',
    `SCRIPT (planned length about ${seconds} seconds; it has ${words} words, about ${Math.round(words / wordsPerSecond(language))} seconds spoken):`,
    script.lines.map((line, i) => `${i + 1}. ${line}`).join('\n'),
    plannedVisual ? `PICTURES PLANNED FOR IT (they may deliver part of the promise if the words point at them):\n${plannedVisual}` : '',
    'Answer in JSON: promise = what line 1 promises the viewer, in a few English words; delivered = true only if a viewer who watches to the end gets ALL of it (every item counted, in the words or on a planned picture the words point at); fits = true if the spoken length is within about 40% of the planned length; missing = what is promised but not delivered, in a few English words (empty when delivered).',
  ].filter(Boolean).join('\n\n');
}
/** Does the script deliver what its first line promises? (owner, 2026-12-14) */
export async function checkScriptPromise(options: { script: StickScript; seconds: number; plannedVisual?: string; settings: StickStudioSettings;
  textConfig: TextModelConfig; choice: TextModelChoice; workDir: string; signal?: AbortSignal }): Promise<PromiseCheck> {
  const raw = await generateStructuredText({ config: options.textConfig, choice: options.choice, workDir: options.workDir, schema: PROMISE_SCHEMA, outputName: 'script-promise', signal: options.signal,
    prompt: buildPromiseCheckPrompt(options.script, options.seconds, options.plannedVisual ?? '', options.settings.scriptLanguage) }) as Partial<PromiseCheck>;
  return { promise: String(raw.promise ?? '').slice(0, 200), delivered: raw.delivered !== false, fits: raw.fits !== false, missing: String(raw.missing ?? '').slice(0, 200) };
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
      body: JSON.stringify({ text, model_id: ELEVEN_TTS_MODEL, language_code: settings.scriptLanguage === 'english' ? 'en' : 'ml' }),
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
