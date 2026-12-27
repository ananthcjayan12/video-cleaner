/**
 * Motion graphics and sound plan for talking-head reels, drawn in the clinic's brand theme (brand-theme.ts,
 * remotion/captions/src/Graphics.tsx). One AI call reads the kept talk and places, on exact words:
 * - a hook headline for the first seconds,
 * - info graphics: myth vs fact, a counter, a checklist (content only from what the speaker says),
 * - punch boxes (1-4 words slammed in on the word) with a camera kick, and extra camera kicks on punchlines,
 * - a comment call-to-action when the speaker asks viewers to comment / follow / message, over the clinic's animated
 *   mascot clip (brands/<id>/mascots) when it has one,
 * - the clinic's free PDF scrolling on a phone while the speaker talks about it (brands/<id>/freebies),
 * - a transition for each B-roll picture (dissolve, slide, zoom, flash, or a split screen with a title),
 * - a sound for every moment from the local motion-sfx library (never the same sound twice in a row).
 * The top-left clinic badge (watermark) is gone for every account (owner, 2026-12-19: "looks unprofessional"); a
 * doctor's name strip (name, designation, clinic) shows once instead, at the bottom, the first time her face talks.
 *
 * The plan stores word ids; timeTheMotion() turns it into times on the edited reel once the cut is final.
 */
import { FREEBIE_KEYWORD } from './freebie.js';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { closingFollowAsk, editedTime, type EditRange } from './auto-reel.js';
import { EMOTIONS, type EmotionId } from './emotion-sfx.js';
import { MOTION_SOUNDS } from './motion-sfx.js';
import { cleanMusicPlan, MUSIC_SCHEMA, musicPrompt, type MusicPlan } from './music-director.js';
import { atomicWriteJson, type Word } from './project-store.js';
import type { ReelSoundCue } from './reel-sound.js';
import { generateStructuredText, type TextModelChoice, type TextModelConfig } from './text-models.js';

export type BrollTransition = 'dissolve' | 'slide' | 'zoom' | 'flash' | 'split';
export const BROLL_TRANSITIONS: BrollTransition[] = ['dissolve', 'slide', 'zoom', 'flash', 'split'];

type Sfx = { sfx: string };
export type PlannedGraphic =
  | ({ kind: 'mythfact'; wordId: string; factWordId: string; myth: string; fact: string } & Sfx)
  | ({ kind: 'counter'; wordId: string; value: number; from: number; prefix: string; suffix: string; label: string; sub: string } & Sfx)
  | ({ kind: 'checklist'; wordId: string; title: string; items: Array<{ text: string; wordId: string }> } & Sfx)
  // Hybrid reels only (owner, 2026-12-02): richer edit grammar, see buildMotionPrompt().
  | ({ kind: 'kinetic' | 'bubble' | 'statement'; wordId: string; words: Array<{ text: string; wordId: string }>; strong: number; sub: string } & Sfx)
  | ({ kind: 'bars'; wordId: string; title: string; bars: Array<{ label: string; value: number; shown: string }>; delta: string } & Sfx)
  | ({ kind: 'icons'; wordId: string; title: string; icons: Array<{ emoji: string; label: string; mark: 'x' | 'check' | ''; wordId: string }> } & Sfx)
  | ({ kind: 'focus'; wordId: string; label: string } & Sfx)
  | ({ kind: 'steps'; wordId: string; title: string; items: Array<{ text: string; wordId: string }> } & Sfx);
/** A hybrid reel's visual timeline (hybrid-reel.ts segments), for placing graphics where they fit. */
/** kind 'own' = the creator's own clip/photo (2026-12-03): real footage or a screen with its own text, so no graphics or punch boxes over it. */
export type HybridVisual = { id: string; kind: 'talking' | 'broll' | 'stick' | 'own'; mode?: string; start: number; end: number };
const HYBRID_KINDS = ['kinetic', 'bubble', 'statement', 'bars', 'icons', 'focus', 'steps'] as const;
/** Graphics drawn in the middle of the frame (over the chest / the picture); they replace the captions while shown. */
export const MID_GRAPHICS = new Set(['kinetic', 'statement']);
export type ReelMotionPlan = {
  version: 2;
  hook?: { tag: string; line: string; ribbon: string; emoji: string } & Sfx;
  graphics: PlannedGraphic[];
  punches: Array<{ wordId: string; text: string; emotion: EmotionId } & Sfx>;
  kicks: Array<{ wordId: string; emotion: EmotionId } & Sfx>;
  cta?: { wordId: string; keyword: string; line: string; mascot?: string } & Sfx;
  /** Where the speaker talks about one of the clinic's free PDFs (wordId to endWordId, both said). */
  pdf?: { keyword: string; wordId: string; endWordId: string };
  transitions: Array<{ sceneId: string; kind: BrollTransition; title?: string }>;
  /** Real-world sounds for what is said (Openverse search `query`; `sfx` = library fallback or ''), like stick reels (owner, 2026-12-08). */
  foley?: Array<{ wordId: string; query: string } & Sfx>;
  /** The mood of each part of the talk; music-director.ts picks and places the recordings (owner, 2026-12-27). */
  music?: MusicPlan;
  createdAt: string;
};

/** A timed graphic on the edited reel; mirrors ReelGraphic in Graphics.tsx (props are the template's props). */
/** A doctor's lower-third: name with degrees, designation, clinic and place; icon = eye | tooth | spine | leaf. */
export type DoctorStrip = { name: string; role?: string; clinic?: string; icon?: string };
export type ReelGraphic = { kind: 'headline' | 'mythfact' | 'counter' | 'checklist' | 'comment' | 'punch' | 'split' | 'watermark' | 'doctor' | 'viewer' | (typeof HYBRID_KINDS)[number]; start: number; end: number; [prop: string]: unknown };
export type TimedMotion = { graphics: ReelGraphic[]; kicks: number[]; /** Spans with no glass captions (stick scenes keep their own, kinetic/statement text replaces them). */ noCaptions?: Array<[number, number]>; sounds: ReelSoundCue[]; transitions: Record<string, BrollTransition>; /** The caricature end screen over her closing follow/subscribe line (clip id; '' = the clinic's default clip). */ mascot?: { id: string; start: number; end: number } };
/** Extra things a clinic can have in its reels (offered to the planner): free PDFs and mascot clips. */
export type MotionExtras = { freebies?: Array<{ keyword: string; title: string; about: string }>; mascots?: Array<{ id: string; useWhen: string }>;
  /** The account writes its scripts in English (Roniya, 2026-12-18): every on-screen text in English, never Malayalam. */
  english?: boolean;
  /** Who speaks, for accounts that are neither a clinic nor the business pack (e.g. "a landscape architect"). */
  speaker?: string };
const MALAYALAM_SCRIPT = /[\u0D00-\u0D7F]/;

const SOUND_IDS = new Set(MOTION_SOUNDS.map((sound) => sound.id));
const EMOTION = new Map(EMOTIONS.map((emotion) => [emotion.id, emotion]));
/** Sounds for each picture transition, and for coming back to the speaker. Used in turn, so neighbours differ. */
export const TRANSITION_SOUNDS: Record<BrollTransition | 'back', string[]> = {
  dissolve: ['whoosh-transitions-swish-2', 'whoosh-transitions-deep-whoosh-4', 'whoosh-transitions-simple-whoosh-2', 'whoosh-transitions-swish-3'],
  slide: ['whoosh-transitions-fast-whoosh', 'whoosh-transitions-swoosh-fast-1', 'whoosh-transitions-swoosh-quick-low', 'whoosh-transitions-swoosh'],
  zoom: ['whoosh-transitions-swoosh-sharp-hit', 'whoosh-transitions-swoosh-fast-with-thud', 'cinematic-cinematic-whoosh-reverse', 'whoosh-transitions-deep-whoosh-2'],
  flash: ['camera-fx-camera-6', 'camera-fx-vintage-flash', 'camera-fx-camera-3', 'camera-fx-analog-shutter'],
  split: ['whoosh-transitions-swoosh-quick-low', 'whoosh-transitions-fast-whoosh', 'whoosh-transitions-swoosh-fast-1'],
  back: ['whoosh-transitions-swish-1', 'whoosh-transitions-deep-whoosh-3', 'whoosh-transitions-swoosh-1', 'whoosh-transitions-simple-whoosh-1'],
};
const HOOK_SOUNDS = ['impacts-deep-hit-2', 'cinematic-inception-thump', 'impacts-impact-hit-3', 'buildups-dramatic-buildup-reveal'];
const CTA_SOUNDS = ['ui-notification-1', 'ui-success', 'ui-game-start', 'ui-chime'];
const GRAPHIC_SOUNDS = ['whoosh-transitions-swoosh-sharp-hit', 'ui-ui-sound-3', 'whoosh-transitions-whoosh-achievement', 'camera-fx-camera-6', 'ui-chime', 'impacts-impact-hit-3'];
const TICK_SOUNDS = ['ui-pop-sound', 'ui-ui-sound-4', 'ui-ui-sound-6'];
/** Sound level from the emotion's mix level (louder for shock/warning, softer for relief), like the editor's emotion cues. */
const gainFor = (emotion?: EmotionId) => Math.max(0.5, Math.min(1.3, 10 ** (((EMOTION.get(emotion!)?.mixDb ?? -26) + 26) / 20)));

const fileName = (workDir: string) => path.join(workDir, 'auto', 'motion-plan.json');
export const loadReelMotion = (workDir: string) => fs.readFile(fileName(workDir), 'utf8').then((text) => JSON.parse(text) as ReelMotionPlan, () => null).then((plan) => (plan?.version === 2 ? plan : null));
export const saveReelMotion = (workDir: string, plan: ReelMotionPlan) => atomicWriteJson(fileName(workDir), plan);

const S = { type: 'string' } as const; const N = { type: 'number' } as const;
const obj = (properties: Record<string, unknown>, required = Object.keys(properties)) => ({ type: 'object', additionalProperties: false, required, properties });
const SCHEMA = obj({
  hook: obj({ tag: S, line: S, ribbon: S, emoji: S, sfx: S }),
  graphics: { type: 'array', items: obj({ kind: { type: 'string', enum: ['mythfact', 'counter', 'checklist', ...HYBRID_KINDS] }, wordId: S, sfx: S,
    factWordId: S, myth: S, fact: S, value: N, from: N, prefix: S, suffix: S, label: S, sub: S, title: S,
    items: { type: 'array', items: obj({ text: S, wordId: S }) },
    words: { type: 'array', items: obj({ text: S, wordId: S }) }, strong: N, delta: S,
    bars: { type: 'array', items: obj({ label: S, value: N, shown: S }) },
    icons: { type: 'array', items: obj({ emoji: S, label: S, mark: { type: 'string', enum: ['x', 'check', ''] }, wordId: S }) } }, ['kind', 'wordId', 'sfx']) },
  punches: { type: 'array', items: obj({ wordId: S, text: S, emotion: S, sfx: S }) },
  kicks: { type: 'array', items: obj({ wordId: S, emotion: S, sfx: S }) },
  cta: obj({ wordId: S, keyword: S, line: S, sfx: S, mascot: S }, ['wordId', 'keyword', 'line', 'sfx']),
  pdf: obj({ keyword: S, wordId: S, endWordId: S }),
  transitions: { type: 'array', items: obj({ sceneId: S, kind: { type: 'string', enum: BROLL_TRANSITIONS }, title: S }, ['sceneId', 'kind']) },
  foley: { type: 'array', items: obj({ wordId: S, query: S, sfx: S }) },
  music: MUSIC_SCHEMA,
});

export function buildMotionPrompt(options: { words: Array<{ id: string; text: string; at: number }>; broll: Array<{ id: string; start: number; end: number; title?: string }>; duration: number; field?: string; clinic?: string; category?: 'healthcare' | 'business'; hybrid?: HybridVisual[]; notes?: string } & MotionExtras) {
  const freebies = options.freebies ?? []; const mascots = options.mascots ?? [];
  // One line per sentence (or 12 words), starting with the reel time of its first word.
  const lines: string[] = []; let line: string[] = []; let lineAt = 0;
  options.words.forEach((word, i) => {
    if (!line.length) lineAt = word.at;
    line.push(`${word.id}:${word.text}`);
    if (line.length >= 12 || /[.?!]$/.test(word.text) || i === options.words.length - 1) { lines.push(`@${lineAt.toFixed(1)}s  ${line.join(' ')}`); line = []; }
  });
  const isBusiness = options.category === 'business';
  const hybrid = options.hybrid?.length ? options.hybrid : undefined;
  const look = (v: HybridVisual) => v.kind === 'talking' ? (v.mode === 'split' ? 'SPLIT: AI face in the top panel, a picture in the bottom panel (put nothing here except a kick)' : 'AI FACE (full screen, face in the top half)') : v.kind === 'stick' ? 'STICK SCENE (has its own titles and captions: put NOTHING here)' : v.kind === 'own' ? "CREATOR'S OWN CLIP (real screen recording / footage with its own text and numbers: put NO graphic and NO punch box here; a kick is fine)" : v.mode === 'full' ? 'FULL-SCREEN PICTURE' : 'PICTURE CARD (middle of the frame, blurred face video behind)';
  const hybridRules = hybrid ? [
    '',
    'THIS IS A HYBRID AI REEL: no camera footage. The visual timeline below is fixed (AI face beats, pictures, stick scenes). Edit it like a top creator reel (fast, every 1.5-2.5 s something changes: a cut, a punch-in or a graphic building), with graphics that explain, never decorate.',
    'Extra graphics for this reel (use 6-10 graphics in total, at least 2 s apart, mixing kinds; each needs its own wordIds):',
    '  - kinetic: 2-4 huge words that slam in one by one on the chest area / middle of the frame, replacing the captions while shown. words: each {text (1 word, max 10 characters, Malayalam words in Malayalam script, never Malayalam in English letters), wordId where it is said}; strong: the index of the one word to invert (0-based). Best on AI FACE beats (the hook, a twist) and FULL-SCREEN PICTURES.',
    '  - statement: the one key sentence of a beat in elegant italic serif, words rising in as said, replacing the captions while shown. words: 3-7 words with their wordIds, written exactly as said (Malayalam words in Malayalam script, English words in English; never Malayalam in English letters); sub: "" or a tiny label. On AI FACE beats or FULL-SCREEN PICTURES only.',
    `  - bubble: a thought bubble filling word by word with what an owner thinks/says (e.g. "${options.english ? 'No time for this' : 'സമയം തികയുന്നില്ല'}"). words: 2-6 words with wordIds; strong: index of the last punch word. Not on AI FACE beats.`,
    '  - bars: a small bar chart that draws itself, ONLY from numbers the speaker says (e.g. hours before vs after). title max 22 characters; bars: 2-4 {label max 10, value, shown e.g. "12 hrs"}; delta: "" or the change e.g. "-80%". Not on AI FACE beats.',
    '  - icons: 2-3 app-style tiles that pop in, then get a cross (old way) or a tick (new way), e.g. 📝 Script ✗ → 🤖 AI ✓. icons: {emoji, label max 10, mark x|check|"", wordId}. title max 22 characters or "". Not on AI FACE beats.',
    '  - focus: corner brackets closing in on the middle of a FULL-SCREEN PICTURE with a label pill (max 24 characters) naming what we look at. Only on FULL-SCREEN PICTURES.',
    '  - steps: numbered cards stacking in as each step is said (2-4 steps). title max 20, items each max 22 characters with the wordId where said. Not on AI FACE beats.',
    'Placement: NOTHING over STICK SCENES (no graphic, punch box or kick). On AI FACE beats only kinetic or statement (the top of the frame is the face). Top-of-frame graphics (counter, checklist, bubble, icons, steps, punch) fit over pictures and picture cards; bars and mythfact are tall, so only over FULL-SCREEN PICTURES. A graphic stays inside its visual: it starts and ends in the same beat, so pick beats of 2+ s for it.',
    'kicks here: one on every AI FACE beat start word and on punchline words in pictures; never in stick scenes.',
    'VISUAL TIMELINE:',
    ...hybrid.map((v) => `- ${v.start.toFixed(1)}-${v.end.toFixed(1)} s: ${look(v)}`),
  ] : [];
  // Camera reels get the same rich graphics as the AI reels (owner, 2026-12-08: Pooja's reels like Ananthu's and Jithu's).
  const cameraRules = hybrid ? [] : [
    '',
    'Edit it like a top creator reel: every 2-3 s something changes on screen (a graphic building, a punch box or a kick), with graphics that explain, never decorate.',
    'Extra graphic kinds (together with mythfact, counter and checklist use 5-8 graphics in total, at least 3 s apart, mixing kinds, never the same kind twice in a row; each needs its own wordIds):',
    '  - kinetic: 2-4 huge words that slam in one by one on the chest area / middle of the frame, replacing the captions while shown. words: each {text (1 word, max 10 characters, Malayalam words in Malayalam script, never Malayalam in English letters), wordId where it is said}; strong: the index of the one word to invert (0-based). Best for the hook and a twist.',
    '  - statement: the one key sentence of a beat in elegant italic serif in the middle of the frame, words rising in as said, replacing the captions while shown. words: 3-7 words with their wordIds, written exactly as said (Malayalam words in Malayalam script, English words in English; never Malayalam in English letters); sub: "" or a tiny label.',
    `  - bubble: a thought bubble filling word by word with what ${isBusiness ? 'an owner' : 'a patient'} thinks/says (e.g. "${options.english ? 'It does not hurt, so it is fine' : isBusiness ? 'സമയം തികയുന്നില്ല' : 'വേദന ഇല്ലല്ലോ'}"). words: 2-6 words with wordIds; strong: index of the last punch word.`,
    '  - bars: a small bar chart that draws itself, ONLY from numbers the speaker says. title max 22 characters; bars: 2-4 {label max 10, value, shown e.g. "2 min"}; delta: "" or the change.',
    '  - icons: 2-3 app-style tiles that pop in, then get a cross (wrong way) or a tick (right way), e.g. 🪥 Hard ✗ → 🪥 Soft ✓. icons: {emoji, label max 10, mark x|check|"", wordId}. title max 22 characters or "".',
    '  - steps: numbered cards stacking in as each step is said (2-4 steps). title max 20, items each max 22 characters with the wordId where said.',
    'kinetic and statement sit in the middle of the frame; all other graphics and punch boxes at the top. Never two graphics on screen at once.',
  ];
  return [
    isBusiness
      ? 'You are the motion designer and sound designer for a vertical (9:16) talking-head Instagram reel by a Kerala AI engineer and business-automation creator, edited like a top creator reel (MrBeast / Malayalam tech & finance-creator style): something new on screen every few seconds, bold graphics that explain, never clutter.'
      : `You are the motion designer and sound designer for a vertical (9:16) talking-head Instagram reel by ${options.speaker ?? (options.field && /business/i.test(options.field) ? 'a business coach' : 'a healthcare practitioner')}, edited like a top creator reel (MrBeast / Malayalam finance-creator style): something new on screen every few seconds, bold graphics that explain, never clutter.`,
    `The reel is ${options.duration.toFixed(1)} s long.${options.field ? ` Field: ${options.field}.` : ''}${options.clinic ? ` ${isBusiness ? 'Brand' : 'Clinic'}: ${options.clinic}.` : ''}${options.english ? ' The talk is in English.' : ' The talk mixes Malayalam with English words.'}`,
    options.english
      ? 'All graphics sit at the top of the frame, above the speaker\'s head, in the brand\'s colours. Write every on-screen text in plain, natural English only (never Malayalam script, never Manglish), short and punchy. Only say what the speaker says; never add a claim, promise or number she did not say.'
      : isBusiness
      ? 'All graphics sit at the top of the frame, above the speaker\'s head, in the brand\'s colours. Write on-screen text in crisp Manglish or Malayalam with English tech/business terms in English letters (e.g. "AI Receptionist 24/7", "Missed Calls = Lost ₹"), short and punchy. Only say what the speaker says; never invent revenue promises or numbers the speaker did not say.'
      : 'All graphics sit at the top of the frame, above the speaker\'s head, in the clinic\'s brand colours. Write on-screen text the way the clinic writes its Instagram posts: Malayalam with English words in English letters (e.g. "പല്ല് Clean ചെയ്താൽ"), short and punchy. Only say what the speaker says; never add a medical claim, promise or number she did not say.',
    '',
    'Plan, on exact wordIds of the talk below:',
    isBusiness
      ? '- hook: the opening headline for the first ~3 s. tag: a short English label in capitals (e.g. "AI WORKFLOW", "BUSINESS FIX", "EP 1 · PART 1/3"). line: the main hook, max 22 characters. ribbon: a second line, max 18 characters. emoji: one fitting emoji or "". sfx: a hit or reveal.'
      : '- hook: the opening headline for the first ~3 s. tag: a short English label in capitals (e.g. "DENTAL TIPS", "MYTH BUSTER"). line: the main question, max 22 characters. ribbon: a second line, max 18 characters. emoji: one fitting emoji or "". sfx: a hit or reveal.',
    '- graphics: info graphics where they explain best (see the extra kinds for this reel below):',
    isBusiness
      ? '  - mythfact: when the speaker contrasts a broken manual habit vs the AI fix (or busts a business myth). wordId where the old way/myth is raised, factWordId where the fix/truth is given. myth and fact: max 34 characters each.'
      : '  - mythfact: when she busts a belief. wordId where the myth is raised, factWordId where she gives the truth. myth and fact: max 34 characters each.',
    '  - counter: when the speaker says a number (rupees, hours, percent, calls, days, branches). value: the number to count up to, from: 0 or a smaller start, prefix/suffix (e.g. "₹", "%", "x"), label: a unit in English capitals (e.g. "CALLS", "HOURS", "MONTHS"), sub: max 28 characters.',
    '  - checklist: when the speaker lists 2-4 things (steps, tools, leaks, tips). title max 20 characters; items: each max 24 characters with the wordId where it is said.',
    `- punches: 2-5 punch boxes, each 1-4 words or a number (English in capitals${options.english ? '' : ', or short Malayalam'}) slammed in on the wordId where that idea is said, at least 4 s apart and not near a graphic.`,
    '- kicks: 4-8 quick camera punch-ins on punchline words that have no graphic or punch box, at least 2 s apart. sfx may be "" for a silent kick.',
    isBusiness
      ? `- cta: when the speaker asks viewers to comment a keyword (our reels use "${FREEBIE_KEYWORD}" for the free PDF), follow, save or message: wordId where they ask, keyword in capitals (the word they say),`+' line: what they get, max 26 characters. If they do not ask, wordId "".'
      : `- cta: when she asks viewers to comment a word, follow, save, share or message: wordId where she asks, keyword (the word to comment, e.g. "${FREEBIE_KEYWORD}", or "FOLLOW"), line: what they get, max 26 characters. If she does not ask, wordId "".`,
    ...(mascots.length ? [`  mascot: the clinic's caricature end screen (the doctor's cartoon with the tooth mascot), shown over her closing follow/subscribe line at the very end, with nothing over it: the clip that fits the reel's ending best: ${mascots.map((m) => `"${m.id}" (${m.useWhen})`).join('; ')}. Never put it over her talk.`] : []),
    ...(freebies.length ? [
      `- pdf: the clinic's free PDFs: ${freebies.map((f) => `"${f.keyword}" = ${f.title} (${f.about})`).join('; ')}.`,
      '  When she talks about one of these PDFs/guides (e.g. "PDF", "guide", "after care set", "chart"), mark that stretch: keyword (which PDF: the keyword she asks viewers to comment, else the PDF that fits what she describes), wordId where she starts describing the PDF, endWordId the LAST word of her ask to comment for it (e.g. "...CLEAN എന്ന് കമന്റ് ചെയ്താൽ മതി"), or the last word describing it if she never asks. The whole stretch, description AND ask, shows only the PDF scrolling full screen (no speaker, no mascot), so keep it 2-10 s. If she does not talk about a PDF, keyword "".',
    ] : []),
    `- transitions: one per B-roll picture, from ${BROLL_TRANSITIONS.join(', ')}. split = the picture as a big card over the speaker's blurred video, with a title (max 22 characters), for a picture that explains a process; use it for at most 2 pictures. Mix the rest; never the same kind three times in a row.`,
    '',
    'Nothing (graphic, punch, kick) inside the B-roll windows below: the picture covers the speaker there.',
    'SOUND: every graphic, punch and kick has an sfx id. Punches and kicks name an emotion and pick from that emotion\'s list; vary them, never the same sfx twice in a row.',
    ...EMOTIONS.map((emotion) => `- ${emotion.id}: ${emotion.cue} sounds: ${emotion.sounds.join(', ')}`),
    `- hook sfx from: ${HOOK_SOUNDS.join(', ')}. graphics sfx from: ${GRAPHIC_SOUNDS.join(', ')}. cta sfx from: ${CTA_SOUNDS.join(', ')}.`,
    `- foley: 3-6 real-world sounds for things the speaker names or acts out, played on the word (e.g. ${isBusiness ? '"phone ringing", "cash register", "keyboard typing", "clock ticking", "door bell"' : '"dental drill", "toothbrush scrubbing", "water splash", "teeth crunch apple", "clock ticking"'}). Each: wordId where it is said, query: a 2-4 word English search for a sound library, sfx: "" or a fitting library sound from the lists above. At least 3 s apart; only sounds that clearly fit the words.`,
    musicPrompt(options.duration),
    '',
    'B-ROLL WINDOWS:',
    ...(options.broll.length ? options.broll.map((scene) => `- ${scene.id}: ${scene.start.toFixed(1)}-${scene.end.toFixed(1)} s${scene.title ? ` (${scene.title})` : ''}`) : ['- none']),
    '',
    ...cameraRules,
    ...hybridRules,
    ...(options.notes ? ['', `${options.notes}\n(For the on-screen text, titles, hook, punch words, checklists, sounds and captions: follow these directions over your own taste.)`] : []),
    ...(options.english ? ['', 'LANGUAGE: the speaker talks English and the channel is English only. Every on-screen text (hook tag, line and ribbon, titles, labels, items, punch words, cta line) is in English letters and English words; no Malayalam script and no Manglish, even where the examples above show Malayalam.'] : []),
    '',
    'TALK (wordId:word, with the reel time of each line). Every wordId you return must be copied exactly from here:',
    ...lines,
  ].join('\n');
}

const pickSound = (wanted: unknown, allowed: string[], previous?: string) => {
  const options = allowed.filter((id) => SOUND_IDS.has(id));
  const choice = typeof wanted === 'string' && SOUND_IDS.has(wanted) && wanted !== previous ? wanted : options.find((id) => id !== previous) ?? options[0];
  return choice ?? '';
};
const emotionOf = (value: unknown): EmotionId => (EMOTION.has(value as EmotionId) ? value as EmotionId : 'emphasis');
const cleanText = (value: unknown, max: number) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const num = (value: unknown, fallback = 0) => (Number.isFinite(Number(value)) ? Math.round(Number(value) * 100) / 100 : fallback);

/** Keep only what the reel can use: known word ids, known sounds, short texts, known transitions. */
export function validateMotionPlan(raw: any, wordIds: Set<string>, sceneIds: string[], extras: MotionExtras = {}): ReelMotionPlan {
  const list = (value: unknown) => (Array.isArray(value) ? value : []);
  const graphics: PlannedGraphic[] = list(raw?.graphics).filter((g: any) => wordIds.has(g?.wordId)).slice(0, 12).flatMap((g: any): PlannedGraphic[] => {
    const sfx = pickSound(g.sfx, GRAPHIC_SOUNDS);
    if (g.kind === 'mythfact' && cleanText(g.myth, 40) && cleanText(g.fact, 40)) return [{ kind: 'mythfact', wordId: g.wordId, factWordId: wordIds.has(g.factWordId) ? g.factWordId : '', myth: cleanText(g.myth, 40), fact: cleanText(g.fact, 40), sfx }];
    if (g.kind === 'counter' && num(g.value) > 0 && num(g.value) < 1e6) return [{ kind: 'counter', wordId: g.wordId, value: num(g.value), from: Math.min(num(g.from), num(g.value)), prefix: cleanText(g.prefix, 3), suffix: cleanText(g.suffix, 3), label: cleanText(g.label, 12), sub: cleanText(g.sub, 34), sfx }];
    const items = list(g.items).map((item: any) => ({ text: cleanText(item?.text, 28), wordId: wordIds.has(item?.wordId) ? item.wordId : '' })).filter((item) => item.text).slice(0, 4);
    if (g.kind === 'checklist' && items.length >= 2) return [{ kind: 'checklist', wordId: g.wordId, title: cleanText(g.title, 24), items, sfx }];
    if (g.kind === 'steps' && items.length >= 2) return [{ kind: 'steps', wordId: g.wordId, title: cleanText(g.title, 22), items: items.slice(0, 4).map((item) => ({ ...item, text: item.text.slice(0, 24) })), sfx }];
    const words = list(g.words).map((w: any) => ({ text: cleanText(w?.text, 16), wordId: wordIds.has(w?.wordId) ? w.wordId : '' })).filter((w) => w.text);
    const strong = Number.isInteger(g.strong) ? g.strong : -1;
    if (g.kind === 'kinetic' && words.length >= 1) return [{ kind: 'kinetic', wordId: g.wordId, words: words.slice(0, 4), strong: strong < 4 ? strong : -1, sub: '', sfx }];
    if (g.kind === 'statement' && words.length >= 2) return [{ kind: 'statement', wordId: g.wordId, words: words.slice(0, 8), strong: -1, sub: cleanText(g.sub, 30), sfx }];
    if (g.kind === 'bubble' && words.length >= 1) return [{ kind: 'bubble', wordId: g.wordId, words: words.slice(0, 7), strong: strong < 7 ? strong : -1, sub: '', sfx }];
    const bars = list(g.bars).map((b: any) => ({ label: cleanText(b?.label, 12), value: num(b?.value), shown: cleanText(b?.shown, 10) || String(num(b?.value)) })).filter((b) => b.label && b.value > 0).slice(0, 4);
    if (g.kind === 'bars' && bars.length >= 2) return [{ kind: 'bars', wordId: g.wordId, title: cleanText(g.title, 24), bars, delta: cleanText(g.delta, 8), sfx }];
    const icons = list(g.icons).map((i: any) => ({ emoji: cleanText(i?.emoji, 4), label: cleanText(i?.label, 12), mark: (i?.mark === 'x' || i?.mark === 'check' ? i.mark : '') as 'x' | 'check' | '', wordId: wordIds.has(i?.wordId) ? i.wordId : '' })).filter((i) => i.emoji).slice(0, 3);
    if (g.kind === 'icons' && icons.length >= 2) return [{ kind: 'icons', wordId: g.wordId, title: cleanText(g.title, 24), icons, sfx }];
    if (g.kind === 'focus' && cleanText(g.label, 26)) return [{ kind: 'focus', wordId: g.wordId, label: cleanText(g.label, 26), sfx }];
    return [];
  });
  const punches = list(raw?.punches).filter((p: any) => wordIds.has(p?.wordId) && cleanText(p?.text, 24)).slice(0, 8)
    .map((p: any) => { const emotion = emotionOf(p.emotion); return { wordId: p.wordId, text: cleanText(p.text, 24), emotion, sfx: pickSound(p.sfx, [p.sfx, ...EMOTION.get(emotion)!.sounds]) }; });
  const kicks = list(raw?.kicks).filter((k: any) => wordIds.has(k?.wordId)).slice(0, 12)
    .map((k: any) => { const emotion = emotionOf(k.emotion); return { wordId: k.wordId, emotion, sfx: k.sfx === '' ? '' : pickSound(k.sfx, [k.sfx, ...EMOTION.get(emotion)!.sounds]) }; });
  const given = new Map(list(raw?.transitions).map((t: any) => [t?.sceneId, t]));
  let splits = 0;
  const transitions = sceneIds.map((sceneId, i) => {
    const t: any = given.get(sceneId);
    let kind = (BROLL_TRANSITIONS.includes(t?.kind) ? t.kind : BROLL_TRANSITIONS[i % 4]) as BrollTransition;
    const title = cleanText(t?.title, 26);
    if (kind === 'split' && (splits >= 2 || !title)) kind = 'slide'; else if (kind === 'split') splits += 1;
    return kind === 'split' ? { sceneId, kind, title } : { sceneId, kind };
  });
  const hookLine = cleanText(raw?.hook?.line, 30);
  // A comment ask always shows the one freebie word (owner, 2026-12-07: a CRM reel showed "Comment CRM"); a follow, save
  // or share ask keeps its own word.
  const asked = cleanText(raw?.cta?.keyword, 16);
  // "Comment A, B or C" (Roniya, 2026-12-18: the card said "Comment PDF") is a pick between options, not the freebie word.
  const pick = /^[A-D](\s*(,|\/|OR)\s*[A-D])*$/i.test(asked);
  const keyword = !asked ? '' : /^(FOLLOW|SAVE|SHARE)$/i.test(asked) || pick ? asked.toUpperCase() : FREEBIE_KEYWORD;
  const mascotIds = (extras.mascots ?? []).map((m) => m.id);
  const pdfKeyword = cleanText(raw?.pdf?.keyword, 16).toUpperCase();
  const pdf = (extras.freebies ?? []).some((f) => f.keyword === pdfKeyword) && wordIds.has(raw?.pdf?.wordId) && wordIds.has(raw?.pdf?.endWordId)
    ? { keyword: pdfKeyword, wordId: raw.pdf.wordId as string, endWordId: raw.pdf.endWordId as string } : undefined;
  const foley = list(raw?.foley).filter((f: any) => wordIds.has(f?.wordId) && cleanText(f?.query, 40).length >= 3).slice(0, 8)
    .map((f: any) => ({ wordId: f.wordId as string, query: cleanText(f.query, 40), sfx: typeof f.sfx === 'string' && SOUND_IDS.has(f.sfx) ? f.sfx : '' }));
  const music = cleanMusicPlan(raw?.music, wordIds);
  const plan: ReelMotionPlan = {
    version: 2,
    hook: hookLine ? { tag: cleanText(raw.hook.tag, 16).toUpperCase(), line: hookLine, ribbon: cleanText(raw.hook.ribbon, 24), emoji: cleanText(raw.hook.emoji, 4), sfx: pickSound(raw.hook.sfx, HOOK_SOUNDS) } : undefined,
    graphics, punches, kicks,
    cta: keyword && wordIds.has(raw?.cta?.wordId) ? { wordId: raw.cta.wordId, keyword, line: cleanText(raw.cta.line, 30), sfx: pickSound(raw.cta.sfx, CTA_SOUNDS),
      ...(mascotIds.length ? { mascot: mascotIds.includes(raw.cta.mascot) ? raw.cta.mascot : mascotIds[0] } : {}) } : undefined,
    ...(pdf ? { pdf } : {}),
    transitions, ...(foley.length ? { foley } : {}), ...(music ? { music } : {}), createdAt: new Date().toISOString(),
  };
  return extras.english ? englishOnly(plan) : plan;
}

/** An English account's plan with every text that still has Malayalam script in it taken out (owner, 2026-12-18: Roniya's
 * reel opened on "Yard ആർക്ക് വേണ്ടി?"). A hook or cta loses only its Malayalam line; a graphic or punch box with any goes. */
export function englishOnly(plan: ReelMotionPlan): ReelMotionPlan {
  const ml = (value: unknown) => MALAYALAM_SCRIPT.test(JSON.stringify(value ?? ''));
  const hook = plan.hook && !ml(plan.hook.line) ? { ...plan.hook, ribbon: ml(plan.hook.ribbon) ? '' : plan.hook.ribbon, tag: ml(plan.hook.tag) ? '' : plan.hook.tag } : undefined;
  return { ...plan, hook, graphics: plan.graphics.filter((g) => !ml(g)), punches: plan.punches.filter((p) => !ml(p.text)),
    cta: plan.cta && ml(plan.cta.line) ? { ...plan.cta, line: '' } : plan.cta,
    transitions: plan.transitions.map((t) => ('title' in t && ml(t.title) ? { sceneId: t.sceneId, kind: 'slide' as BrollTransition } : t)) };
}

/** Ask the planning engine for the motion plan. Times in the prompt are on the edited reel. */
export async function planReelMotion(options: {
  textConfig: TextModelConfig; choice: TextModelChoice; workDir: string; words: Word[]; ranges: EditRange[];
  broll: Array<{ id: string; start: number; end: number; title?: string }>; duration: number; field?: string; clinic?: string; category?: 'healthcare' | 'business'; extras?: MotionExtras; hybrid?: HybridVisual[]; notes?: string;
}) {
  const kept = options.words.map((word, i) => ({ id: word.id, text: word.text, at: editedTime(options.words, options.ranges, i) }))
    .filter((word): word is { id: string; text: string; at: number } => word.at !== undefined);
  const prompt = buildMotionPrompt({ words: kept, broll: options.broll, duration: options.duration, field: options.field, clinic: options.clinic, category: options.category, hybrid: options.hybrid, notes: options.notes, ...options.extras });
  const raw = await generateStructuredText({ choice: options.choice, config: options.textConfig, workDir: options.workDir, prompt, schema: SCHEMA as unknown as Record<string, unknown>, outputName: 'reel-motion-plan' });
  const plan = validateMotionPlan(raw, new Set(kept.map((word) => word.id)), options.broll.map((scene) => scene.id), options.extras);
  await saveReelMotion(options.workDir, plan);
  return plan;
}

/** How long each graphic animates before it holds still (the motion layer draws held frames once). */
export function animatedFor(graphic: ReelGraphic) {
  switch (graphic.kind) {
    case 'watermark': return 0.35;
    case 'doctor': return 0.9;
    case 'punch': return 0.6;
    case 'headline': return 0.9;
    case 'viewer': return 0.6;
    case 'split': return 0.9;
    case 'counter': return 1.3;
    case 'mythfact': return Number(graphic.factAt ?? 1.2) + 0.6;
    case 'checklist': return Math.max(...((graphic.itemAt as number[] | undefined) ?? [1.5])) + 0.5;
    case 'comment': return Math.max(2.3, 0.35 + 0.08 * String(graphic.keyword ?? '').length + 1);
    case 'kinetic': case 'bubble': case 'statement': return Math.max(0.5, ...((graphic.wordAt as number[] | undefined) ?? [0])) + 0.7;
    case 'bars': { const n = (graphic.bars as unknown[] | undefined)?.length ?? 2; return 0.35 + (n - 1) * 0.45 + 0.55 + (graphic.delta ? 1.0 : 0.1); }
    case 'icons': return 0.15 + (((graphic.icons as unknown[] | undefined)?.length ?? 2) - 1) * 0.4 + 0.8;
    case 'focus': return 0.9;
    case 'steps': return Math.max(...((graphic.itemAt as number[] | undefined) ?? [1.5])) + 0.4;
  }
  return 0.5;
}

/**
 * Where the PDF cutaway goes on the edited reel: from the word where she starts describing the PDF to the end of the
 * stretch (2.5-8 s), or undefined. It replaces any B-roll picture it overlaps (see composeReel).
 */
/** The PDF scroll clip is 10 s long (renderPdfScroll). */
const PDF_MAX_SECONDS = 10;
export function pdfWindow(plan: ReelMotionPlan, words: Word[], ranges: EditRange[], duration: number) {
  if (!plan.pdf) return undefined;
  const index = new Map(words.map((word, i) => [word.id, i]));
  const at = (i: number | undefined) => (i === undefined ? undefined : editedTime(words, ranges, i));
  const first = index.get(plan.pdf.wordId); const last = index.get(plan.pdf.endWordId);
  const start = at(first); let lastAt = at(last);
  if (start === undefined || lastAt === undefined || last! < first!) return undefined;
  // The end of the last word: the next kept word's start, or its own length.
  let after: number | undefined; for (let i = last! + 1; i < words.length && after === undefined; i += 1) after = at(i);
  lastAt = Math.min(after ?? lastAt + (words[last!].end - words[last!].start), lastAt + 1.2);
  // The ask to comment for the PDF stays on the PDF too (user, 2026-11-29: no speaker or mascot while she asks for it):
  // when the comment ask starts within 3 s after the stretch, it runs to the end of the ask (the end of the talk).
  const askIndex = plan.cta?.wordId ? index.get(plan.cta.wordId) : undefined; const askAt = at(askIndex);
  if (askAt !== undefined && askIndex! >= first! && askAt - lastAt < 3) {
    let k = askIndex!; // the end of the ask sentence: the first word ending with . ? ! (or the last word)
    while (k + 1 < words.length && !/[.?!]["')\]]*$/.test(words[k].text.trim())) k += 1;
    let next: number | undefined; for (let n = k + 1; n < words.length && next === undefined; n += 1) next = at(n);
    const kAt = at(k); // a later kept word in play order can come before it (the follow line moved to the end): ignore that
    if (kAt !== undefined) lastAt = Math.max(lastAt, Math.min(next !== undefined && next > kAt ? next : duration - 0.05, kAt + (words[k].end - words[k].start) + 0.3));
  }
  const followAt = closingFollowAsk(words, ranges); // the caricature takes over at her closing follow line
  if (followAt !== undefined && followAt > start) lastAt = Math.min(lastAt, followAt - 0.1);
  const begin = Math.max(0.5, start - 0.1, lastAt - PDF_MAX_SECONDS); const end = Math.min(followAt !== undefined && followAt > start ? followAt - 0.1 : duration - 0.05, Math.max(lastAt, begin + 2.5), begin + PDF_MAX_SECONDS);
  return end - begin >= 2 ? { keyword: plan.pdf.keyword, start: Math.round(begin * 1000) / 1000, end: Math.round(end * 1000) / 1000 } : undefined;
}

const PUNCH_HOLD = 1.6;
/**
 * The plan on the edited reel: graphics, camera kicks, sounds and B-roll transitions. Anything that would land under
 * a B-roll picture, crowd another graphic at the top of the frame or run off the end is dropped here, so a sloppy
 * plan stays tidy. `broll` is the placed B-roll (edited times).
 */
export function timeTheMotion(plan: ReelMotionPlan, words: Word[], ranges: EditRange[], broll: Array<{ id: string; start: number; end: number; image?: string; video?: string }>, duration: number, options: { /** Ignored since 2026-12-19 (no badge). */ watermark?: boolean; hybrid?: HybridVisual[];
  /** The doctor's name strip (clinic.json nameStrip): shown once, ~3.6 s, the first time her face talks after the opening. */
  doctor?: DoctorStrip;
  /** A real viewer comment the reel answers (owner, 2026-12-15): its reply card opens the reel instead of the hook headline. */
  viewerComment?: string } = {}): TimedMotion {
  const index = new Map(words.map((word, i) => [word.id, i]));
  const at = (wordId: string) => { const i = index.get(wordId); return i === undefined ? undefined : editedTime(words, ranges, i); };
  const transitions: Record<string, BrollTransition> = {};
  for (const scene of broll) transitions[scene.id] = plan.transitions.find((t) => t.sceneId === scene.id)?.kind ?? 'dissolve';
  // The caricature end screen over her closing follow/subscribe line (the edit step puts that line last).
  let mascot: TimedMotion['mascot'];
  const followAt = closingFollowAsk(words, ranges);
  if (followAt !== undefined && duration - followAt >= 1 && duration - followAt <= 8) {
    const start = Math.max(0.3, followAt - 0.1);
    if (!broll.some((scene) => start < scene.end - 0.05 && duration > scene.start)) mascot = { id: plan.cta?.mascot ?? '', start: Math.round(start * 1000) / 1000, end: duration };
  }
  // Pictures, the PDF and the caricature cover the speaker: no graphics, punches or kicks there.
  // Hybrid reels: stick scenes carry their own titles, panels and captions, so nothing is drawn over them either.
  const hybrid = options.hybrid?.length ? options.hybrid : undefined;
  const sticks = (hybrid ?? []).filter((v) => v.kind === 'stick');
  const cutaways = [...broll, ...sticks, ...(mascot ? [{ start: mascot.start, end: mascot.end }] : [])];
  const visualAt = (t: number) => hybrid?.find((v) => t >= v.start - 0.05 && t < v.end);
  const covered = (start: number, end: number) => cutaways.some((scene) => start < scene.end + 0.15 && end > scene.start - 0.15);
  const nextPicture = (t: number) => cutaways.map((scene) => scene.start).filter((start) => start > t).sort((a, b) => a - b)[0] ?? Infinity;
  const graphics: ReelGraphic[] = []; const kicks: number[] = []; const sounds: ReelSoundCue[] = [];
  const sound = (time: number, sfx: string | undefined, gainScale: number) => { if (sfx && SOUND_IDS.has(sfx)) sounds.push({ at: Math.max(0, time), sfx, gainScale }); };
  const top: Array<[number, number]> = []; // time spans with something at the top of the frame
  const mid: Array<[number, number]> = []; // ...in the middle (kinetic words, statement lines; hybrid reels)
  const clear = (list: Array<[number, number]>, start: number, end: number) => list.every(([a, b]) => end + 0.3 <= a || start >= b + 0.3);
  // Hybrid: top-of-frame graphics never over the AI face (it fills the top half) and never two at once anywhere.
  const fitsTop = (start: number, end: number) => !hybrid || hybrid.every((v) => v.kind !== 'talking' || end <= v.start + 0.05 || start >= v.end - 0.05);
  const free = (start: number, end: number, kind?: string) => !covered(start, end) && clear(top, start, end) && clear(mid, start, end) && (MID_GRAPHICS.has(kind ?? '') || fitsTop(start, end));
  const place = (graphic: ReelGraphic) => { graphics.push(graphic); (MID_GRAPHICS.has(graphic.kind) ? mid : top).push([graphic.start, graphic.end]); };

  // Split screens replace their B-roll cutaway: picture on top with a title, the speaker below.
  for (const scene of broll) {
    const planned = plan.transitions.find((t) => t.sceneId === scene.id);
    if (planned?.kind === 'split' && scene.image) graphics.push({ kind: 'split', start: scene.start, end: scene.end, title: planned.title ?? '', pictureFile: scene.image });
  }
  const viewer = options.viewerComment?.replace(/\s+/g, ' ').trim().slice(0, 300);
  if (viewer && duration > 2) {
    // The comment is the proof and the hook: it shows over whatever opens the reel (picture, face), 0.1 s to ~3.6 s.
    place({ kind: 'viewer', start: 0.1, end: Math.min(3.6, duration - 1), text: viewer }); sound(0.1, 'ui-pop-sound', 1);
  } else if (plan.hook) {
    const end = Math.min(3.0, nextPicture(0) - 0.1, duration - 1);
    if (end >= 1.4) { place({ kind: 'headline', start: 0.1, end, tag: plan.hook.tag, lines: [plan.hook.line], ribbon: plan.hook.ribbon, emoji: plan.hook.emoji }); sound(0.1, plan.hook.sfx, 1); }
  }
  if (plan.cta) {
    const said = at(plan.cta.wordId);
    const until = mascot ? mascot.start : duration; // the card ends where the caricature end screen starts
    if (said !== undefined && said > duration * 0.4 && said < until) {
      // Comment stickers need ~2.5 s to read: start earlier when she asks at the very end, and after any picture.
      let start = Math.min(said, until - 2.5);
      // Straight after a PDF cutaway that ends just before she asks.
      const pdfEnd = broll.find((scene) => scene.video && scene.end <= start + 0.2 && start - scene.end < 3)?.end;
      if (pdfEnd !== undefined) start = pdfEnd + 0.16;
      for (const scene of broll) if (start < scene.end + 0.1 && start + 2.5 > scene.start) start = scene.end + 0.1;
      if (until - start >= 2 && free(start, until - (mascot ? 0.2 : 0))) { place({ kind: 'comment', start, end: until, keyword: plan.cta.keyword, line: plan.cta.line }); sound(start, plan.cta.sfx, 0.9); }
    }
  }
  for (const g of [...plan.graphics].sort((a, b) => (at(a.wordId) ?? 0) - (at(b.wordId) ?? 0))) {
    let start = at(g.wordId); if (start === undefined) continue;
    // Graphics end before the next picture (same margin as covered()), so a picture never cuts one off.
    // Hybrid: a graphic stays inside its own visual, and only kinds that fit that visual are drawn.
    const visual = visualAt(start);
    if (!hybrid && g.kind === 'focus') continue; // focus brackets are for full-screen pictures only
    if (hybrid) {
      if (!visual || visual.kind === 'stick' || visual.kind === 'own') continue;
      const midKind = MID_GRAPHICS.has(g.kind);
      if (visual.kind === 'talking' && (!midKind || visual.mode === 'split')) continue; // split face beat: picture + face fill the frame
      if (visual.kind === 'broll' && visual.mode !== 'full' && (midKind || g.kind === 'focus')) continue;
      if (g.kind === 'focus' && visual.kind !== 'broll') continue;
      if (visual.kind === 'broll' && visual.mode !== 'full' && (g.kind === 'bars' || g.kind === 'mythfact')) continue; // too tall above a picture card
      if (visual.kind === 'broll') start = Math.max(start, visual.start + 0.15); // let the cut land first
    }
    const room = Math.min(nextPicture(start) - 0.2, duration - 0.2, visual ? visual.end - 0.08 : Infinity) - start;
    let graphic: ReelGraphic | undefined;
    const wordTimes = (list: Array<{ wordId: string }>) => { let last = 0.1; return list.map((w, i) => { const said = w.wordId ? at(w.wordId) : undefined; last = Math.min(5, Math.max(last + (i ? 0.18 : 0), said !== undefined ? said - start! : 0.1 + i * 0.28)); return Math.round(last * 100) / 100; }); };
    if (g.kind === 'mythfact') {
      // The fact card lands when she gives the fact, or earlier when a picture would come first (it must be readable).
      const factSaid = g.factWordId ? at(g.factWordId) : undefined;
      const factAt = Math.max(1.2, Math.min(4, factSaid !== undefined ? factSaid - start : 1.6, room - 1.6));
      graphic = { kind: 'mythfact', start, end: start + factAt + 2.4, myth: g.myth, fact: g.fact, factAt: Math.round(factAt * 100) / 100 };
    } else if (g.kind === 'counter') {
      graphic = { kind: 'counter', start, end: start + 3.2, value: g.value, from: g.from, prefix: g.prefix, suffix: g.suffix, label: g.label, sub: g.sub };
    } else if (g.kind === 'checklist' || g.kind === 'steps') {
      let last = 0.35; const t0 = start;
      const itemAt = g.items.map((item, i) => { const said = item.wordId ? at(item.wordId) : undefined; last = Math.min(6, Math.max(last + (i ? 0.4 : 0), said !== undefined ? said - t0 : 0.35 + i * 0.45)); return Math.round(last * 100) / 100; });
      graphic = { kind: g.kind, start, end: start + Math.max(3.5, itemAt.at(-1)! + 1.8), title: g.title, items: g.items.map((item) => item.text), itemAt };
      itemAt.forEach((offset, i) => sound(t0 + offset + 0.15, TICK_SOUNDS[i % TICK_SOUNDS.length], 0.6));
    } else if (g.kind === 'kinetic' || g.kind === 'bubble' || g.kind === 'statement') {
      const wordAt = wordTimes(g.words);
      graphic = { kind: g.kind, start, end: start + Math.min(g.kind === 'bubble' ? 4 : 3.2, wordAt.at(-1)! + (g.kind === 'statement' ? 0.9 : 1.1)), words: g.words.map((w) => w.text), wordAt, strong: g.strong, sub: g.sub };
      if (g.kind === 'kinetic') wordAt.slice(1).forEach((offset, i) => sound(start! + offset, TICK_SOUNDS[i % TICK_SOUNDS.length], 0.55));
    } else if (g.kind === 'bars') {
      graphic = { kind: 'bars', start, end: start + 0.35 + (g.bars.length - 1) * 0.45 + 0.55 + (g.delta ? 1.1 : 0.2) + 1.2, title: g.title, bars: g.bars, delta: g.delta };
    } else if (g.kind === 'icons') {
      graphic = { kind: 'icons', start, end: start + 0.15 + (g.icons.length - 1) * 0.4 + 0.8 + 1.2, title: g.title, icons: g.icons.map(({ emoji, label, mark }) => ({ emoji, label, mark })) };
      g.icons.forEach((icon, i) => { if (icon.mark) sound(start! + 0.15 + i * 0.4 + 0.45, icon.mark === 'x' ? 'ui-ui-sound-4' : 'ui-success', 0.6); });
    } else if (g.kind === 'focus') {
      graphic = { kind: 'focus', start, end: start + 2.2, label: g.label };
    } else continue;
    graphic.end = Math.round((start + Math.min(graphic.end - start, room)) * 1000) / 1000;
    const minimum = g.kind === 'counter' || g.kind === 'focus' || g.kind === 'kinetic' ? 1.3 : g.kind === 'statement' || g.kind === 'icons' || g.kind === 'bubble' ? 1.6 : 2.4;
    if (graphic.end - start < minimum || !free(start, graphic.end, g.kind)) continue;
    place(graphic); sound(start, g.sfx, 1);
    if (g.kind === 'mythfact') sound(start + Number(graphic.factAt), 'ui-success', 0.8);
    if (g.kind === 'counter') sound(start + 1.1, 'ui-chime', 0.7);
  }
  let lastPunch = -Infinity;
  for (const punch of [...plan.punches].sort((a, b) => (at(a.wordId) ?? 0) - (at(b.wordId) ?? 0))) {
    const start = at(punch.wordId);
    if (start === undefined || start - lastPunch < 3.5 || start > duration - 1.2) continue;
    const end = Math.min(start + PUNCH_HOLD, nextPicture(start) - 0.2, duration - 0.2);
    if (end - start < 0.9 || !free(start, end)) continue;
    if (hybrid?.some((v) => v.kind === 'own' && start < v.end && end > v.start)) continue; // the creator's own clip shows its own text
    place({ kind: 'punch', start, end, text: punch.text });
    kicks.push(start); sound(start, punch.sfx, gainFor(punch.emotion)); lastPunch = start;
  }
  for (const kick of plan.kicks) {
    const time = at(kick.wordId);
    if (time === undefined || time < 0.5 || time > duration - 0.4 || covered(time, time + 0.5)) continue;
    if (kicks.some((other) => Math.abs(other - time) < 1.8)) continue;
    kicks.push(time); sound(time, kick.sfx, gainFor(kick.emotion) * 0.85);
  }
  if (hybrid) {
    // Every AI face beat lands with a punch-in; every cut between visuals gets its own sound (pictures: whoosh or
    // flash, face: a soft swish, stick scenes: a slide), each list used in turn so neighbours differ.
    const cutTurn: Record<string, number> = {};
    const cutSound = (list: BrollTransition | 'back') => { const all = TRANSITION_SOUNDS[list]; const i = cutTurn[list] ?? 0; cutTurn[list] = i + 1; return all[i % all.length]; };
    hybrid.forEach((v, i) => {
      if (v.kind === 'talking' && !kicks.some((k) => Math.abs(k - v.start) < 0.6)) kicks.push(v.start + 0.03);
      if (i === 0) return;
      sound(v.start, cutSound(v.kind === 'talking' ? 'back' : v.kind === 'stick' ? 'slide' : v.mode === 'full' ? (i % 2 ? 'flash' : 'zoom') : 'dissolve'), v.kind === 'talking' ? 0.55 : 0.8);
    });
  }
  kicks.sort((a, b) => a - b);

  // Foley: the real-world sound on its word (an Openverse search, the library sound as fallback); not under the outro.
  const foleyAt: number[] = [];
  for (const f of plan.foley ?? []) {
    const time = at(f.wordId);
    if (time === undefined || time > (mascot?.start ?? duration) - 0.3 || foleyAt.some((other) => Math.abs(other - time) < 2.5)) continue;
    foleyAt.push(time); sounds.push({ at: Math.max(0, time - 0.05), sfx: f.sfx, sfxQuery: f.query, gainScale: 0.9 });
  }

  // B-roll: the planned transition, with its own sound going in and a soft one coming back; each list used in turn.
  const turn: Record<string, number> = {};
  const next = (list: BrollTransition | 'back') => { const options = TRANSITION_SOUNDS[list]; const i = turn[list] ?? 0; turn[list] = i + 1; return options[i % options.length]; };
  for (const scene of broll) {
    sound(scene.start, next(transitions[scene.id]), 1);
    if (scene.end < duration - 0.5) sound(scene.end, next('back'), 0.55);
  }

  // Doctor's name strip (owner, 2026-12-19): once, bottom left in the caption band (captions step aside for it), the first
  // time her face is on screen and free for ~3.6 s after the opening (never over pictures, stick scenes, split cards,
  // the caricature or middle text). It replaces the old top-left badge.
  if (options.doctor?.name) {
    const opening = Math.max(2.4, ...graphics.filter((g) => g.kind === 'headline' || g.kind === 'viewer').map((g) => g.end + 0.2));
    // Camera reels: anywhere her face is free. Hybrid (AI) reels: inside one face beat; a full-face beat first, else a
    // split face beat (face on top, picture card below), where a compact strip sits between her subtitle and the card.
    const beat = (a: number, b: number, split: boolean) => hybrid?.some((v) => v.kind === 'talking' && (v.mode === 'split') === split && a >= v.start + 0.25 && b <= v.end - 0.1);
    const fits = (a: number, b: number, split: boolean) => b <= duration - 1 && (hybrid ? beat(a, b, split) : !split) && clear(mid, a, b) && (!split || clear(top, a, b))
      && (split || !covered(a, b)) && !graphics.some((g) => g.kind === 'split' && a < g.end + 0.15 && b > g.start - 0.15);
    placing: for (const split of [false, true]) for (const hold of [3.6, 2.8, 2.2]) {
      for (let t = opening; t <= Math.min(duration * 0.6, duration - hold - 1); t += 0.1) {
        if (!fits(t, t + hold, split)) continue;
        const { name, role, clinic, icon } = options.doctor;
        graphics.push({ kind: 'doctor', start: t, end: t + hold, name, ...(role ? { role } : {}), ...(clinic ? { clinic } : {}), ...(icon ? { icon } : {}), ...(split ? { placement: 'split' } : {}) });
        sound(t, 'ui-pop-sound', 0.45);
        break placing;
      }
    }
  }

  // Restraint, as in stick reels: at least 0.45 s apart, at most 48, and never the same sound twice in a row.
  sounds.sort((a, b) => a.at - b.at);
  const spaced: ReelSoundCue[] = [];
  for (const cue of sounds) {
    const prev = spaced.at(-1);
    if (spaced.length >= 48) continue;
    // A foley sound wins over a library sound right next to it (it is what the words are about).
    if (prev && cue.at - prev.at < 0.45) { if (cue.sfxQuery && !prev.sfxQuery) spaced[spaced.length - 1] = cue; continue; }
    if (prev && prev.sfx === cue.sfx && !cue.sfxQuery) {
      const family = EMOTIONS.find((emotion) => emotion.sounds.includes(cue.sfx))?.sounds ?? Object.values(TRANSITION_SOUNDS).find((list) => list.includes(cue.sfx)) ?? TICK_SOUNDS;
      const other = family.find((id) => id !== cue.sfx && SOUND_IDS.has(id));
      if (!other) continue;
      cue.sfx = other;
    }
    spaced.push(cue);
  }
  // The comment card's pop is the reel's first sound: nothing else in the 0.45 s around it.
  if (viewer && duration > 2) { for (let i = spaced.length - 1; i >= 0; i--) if (Math.abs(spaced[i].at - 0.1) < 0.45) spaced.splice(i, 1); spaced.unshift({ at: 0.1, sfx: 'ui-pop-sound', gainScale: 1 }); }
  for (const g of graphics) { g.start = Math.round(g.start * 1000) / 1000; g.end = Math.round(g.end * 1000) / 1000; }
  // Kinetic words and statement lines replace the captions while shown (camera reels too); stick scenes keep their own,
  // and split face beats have their subtitle drawn inside the face panel (hybrid_base.py, owner 2026-12-09).
  const splitFaces = (hybrid ?? []).filter((v) => v.kind === 'talking' && v.mode === 'split');
  const noCaptions: Array<[number, number]> = [...sticks.map((v) => [v.start, v.end] as [number, number]), ...splitFaces.map((v) => [v.start, v.end] as [number, number]), ...graphics.filter((g) => MID_GRAPHICS.has(g.kind) || g.kind === 'doctor').map((g) => [g.start, g.end] as [number, number])].sort((a, b) => a[0] - b[0]);
  return { graphics: graphics.sort((a, b) => a.start - b.start), kicks, sounds: spaced, transitions, ...(noCaptions.length ? { noCaptions } : {}), ...(mascot ? { mascot } : {}) };
}

/** Distinct looks of the motion layer (mirrors ReelGraphics in Graphics.tsx), like captionStates(). */
export const GRAPHIC_OUT = 0.2;
export function motionStates(graphics: ReelGraphic[], duration: number, fps = 30) {
  const total = Math.max(1, Math.round(duration * fps));
  const keys = new Map<string, number>([['blank', 0]]); const times: number[] = [-1];
  const runs: Array<{ state: number; frames: number }> = [];
  const moving = graphics.map(animatedFor);
  for (let frame = 0; frame < total; frame += 1) {
    const time = frame / fps;
    const parts = graphics.map((graphic, i) => {
      if (time < graphic.start || time >= graphic.end) return '';
      return time - graphic.start < moving[i] || graphic.end - time < GRAPHIC_OUT ? `${i}@${frame}` : `${i}`;
    }).filter(Boolean);
    const key = parts.length ? parts.join('|') : 'blank';
    let state = keys.get(key);
    if (state === undefined) { state = times.length; keys.set(key, state); times.push(time); }
    const last = runs.at(-1);
    if (last && last.state === state) last.frames += 1; else runs.push({ state, frames: 1 });
  }
  return { times, runs, totalFrames: total };
}
