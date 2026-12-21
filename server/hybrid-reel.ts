import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { Word } from './project-store.js';
import { generateStructuredText, type TextModelChoice, type TextModelConfig } from './text-models.js';
import { mentionsAny, protectedNames } from './real-people.js';

/**
 * Hybrid AI reel (owner, 2026-12-02): one narration (no camera footage) becomes a reel that mixes short AI
 * talking-head moments, B-roll pictures (full screen / blurred background / picture card) and stick-figure scenes.
 * The owner switches ingredients on or off; an AI director decides, beat by beat, which one shows. Motion graphics,
 * captions, sound effects and music are added afterwards by the normal Auto Reel steps.
 */

export type HybridBrollMode = 'full' | 'blur' | 'card';
export type HybridSwitches = {
  /** real/share (owner, 2026-12-10): her own camera recording, not an AI face. Nothing to hide, so her face is full
   *  screen and comes back often between the pictures, about `share` of the reel (count/notBeforeSec/pause rules are AI-only). */
  talking: { on: boolean; count: number; minSec: number; maxSec: number; notBeforeSec: number; look: string; real?: boolean; share?: number;
    /** Face sharpness: the AI face's render size, 480p by default (owner, 2026-12-14); 720p only when picked for a reel. */
    size?: 480 | 720 };
  /** faceBg: picture cards float over a blurred video of the creator's face (owner, 2026-12-10: optional; with no face
   *  moments in the reel, a saved face clip from an earlier reel is used). Off: the picture itself, blurred. */
  /** buildUps (owner, 2026-12-18, Roniya: like architecture channels): a run of full-screen pictures where each is the
   *  previous picture with only what that line says added or changed, plus the "drawing" look (plans, sections). */
  broll: { on: boolean; modes: HybridBrollMode[]; faceBg?: boolean; buildUps?: boolean;
    /** Share of the pictures shown as a card over the blurred video, the rest full screen (owner, 2026-12-10:
     *  half and half for camera reels so the doctor stays seen; fewer for AI reels). A setting: 0.25 / 0.5 / 0.75. */
    cardShare?: number };
  /** hook: the first beat is a stick scene (Jithu, Ananthu). Off for photo-first reels (Pooja, 2026-12-08): they open on a photo. */
  stick: { on: boolean; maxScenes: number; hook: boolean };
  /** The owner's own clips and photos (2026-12-03), set by the server from uploads; the director must use each one. */
  own?: OwnMedia[];
};
/** One of the owner's own clips/photos. note = where to use it ("" = the director decides). File lives in the reel's folder.
 *  shows: what Gemini saw in it (server/own-media-prep.ts); parent: the long clip a short piece was cut from. */
export type OwnMedia = { id: string; kind: 'video' | 'image'; file: string; name: string; note: string; seconds?: number; width?: number; height?: number; shows?: string; parent?: string;
  /** From the doctor's clip library (server/clip-library.ts): optional, at most once per reel, used in place of AI. */
  library?: boolean };

/** The owner's defaults: the face only 4 short times, never at the very start (so viewers don't spot the AI). */
export const DEFAULT_HYBRID: HybridSwitches = {
  talking: { on: true, count: 4, minSec: 1.5, maxSec: 2.6, notBeforeSec: 3, look: 'ananthu-studio-v4.png', size: 480 },
  broll: { on: true, modes: ['full', 'blur', 'card'], faceBg: true },
  stick: { on: true, maxScenes: 3, hook: true },
};

/** AI reels: cards only now and then (owner, 2026-12-10); camera reels ask for 0.5 themselves. */
export const DEFAULT_CARD_SHARE = 0.25;
const num = (value: unknown, fallback: number, min: number, max: number) => {
  const n = Number(value); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
export function hybridSwitchesFrom(input: unknown): HybridSwitches {
  const raw = (input && typeof input === 'object' ? input : {}) as Partial<Record<keyof HybridSwitches, Record<string, unknown>>>;
  const d = DEFAULT_HYBRID; const t = raw.talking ?? {}; const b = raw.broll ?? {}; const s = raw.stick ?? {};
  const modes = Array.isArray(b.modes) ? (b.modes as unknown[]).filter((m): m is HybridBrollMode => m === 'full' || m === 'blur' || m === 'card') : d.broll.modes;
  const look = typeof t.look === 'string' && /^[\w.-]+\.(png|jpe?g|webp)$/i.test(t.look) ? t.look : d.talking.look;
  const switches: HybridSwitches = {
    talking: { on: t.on !== undefined ? Boolean(t.on) : d.talking.on, count: Math.round(num(t.count, d.talking.count, 1, 8)), minSec: num(t.minSec, d.talking.minSec, 1, 6),
      maxSec: num(t.maxSec, d.talking.maxSec, 1.2, 8), notBeforeSec: num(t.notBeforeSec, d.talking.notBeforeSec, 0, 20), look, size: Number(t.size) === 720 ? 720 : 480,
      ...(t.real ? { real: true, share: num(t.share, 0.5, 0.15, 0.8) } : {}) },
    broll: { on: b.on !== undefined ? Boolean(b.on) : d.broll.on, modes: modes.length ? modes : d.broll.modes, faceBg: b.faceBg !== undefined ? Boolean(b.faceBg) : d.broll.faceBg,
      cardShare: num(b.cardShare, DEFAULT_CARD_SHARE, 0, 0.8), ...(b.buildUps === true ? { buildUps: true } : {}) },
    stick: { on: s.on !== undefined ? Boolean(s.on) : d.stick.on, maxScenes: Math.round(num(s.maxScenes, d.stick.maxScenes, 0, 12)), hook: s.hook !== undefined ? Boolean(s.hook) : d.stick.hook },
  };
  if (switches.talking.maxSec < switches.talking.minSec) switches.talking.maxSec = switches.talking.minSec;
  if (!switches.stick.hook && switches.stick.maxScenes === 0) switches.stick.on = false; // photo-first with no stick scenes
  if (!switches.broll.on && !switches.stick.on && !switches.talking.on) switches.broll.on = true; // something has to fill the screen
  return switches;
}

/** A silence this long inside a talking beat makes the AI face look frozen (owner, 2026-12-03: face only on natural lines). */
export const PAUSE = 0.6;
export type HybridKind = 'talking' | 'broll' | 'stick' | 'own';
export type HybridLook = 'photo' | 'screenshot' | 'drawing';
/** The face's expression on a talking beat (the picture it starts from, when the look has an expression set). */
export type HybridMood = 'calm' | 'smile' | 'serious' | 'concerned' | 'excited';
const MOODS: HybridMood[] = ['calm', 'smile', 'serious', 'concerned', 'excited'];
export type HybridBeat = { startWordId: string; kind: HybridKind; builds?: boolean; mode?: HybridBrollMode | 'split'; prompt?: string; look?: HybridLook; why?: string; ownId?: string; clipStart?: number; label?: string; mood?: string;
  /** The real, named person/clinic/account this line is about ("" = nobody real): such a line never gets an AI picture. */
  realPerson?: string };
/** mode: B-roll layout, or 'split' for a talking beat shown as picture on top + face below (picture = that picture). */
export type HybridSegment = { id: string; kind: HybridKind;
  /** A build-up step: this picture is the picture of segment `buildsOn` with only this line's change (made from it, and
   *  shown fading in over it). */
  buildsOn?: string; mode?: HybridBrollMode | 'split'; prompt?: string; look?: HybridLook; start: number; end: number; file?: string; picture?: string;
  /** Split face beats: a 1-3 word tag on the picture (e.g. "ZIRCONIA CROWN"); some split designs show it. */
  label?: string;
  /** kind 'own': which of the owner's items, whether it is a video, and where in the clip to start (seconds). */
  ownId?: string; ownVideo?: boolean; clipStart?: number;
  /** Talking beats (AI face): the expression the face starts from. */
  mood?: HybridMood;
  /** Set when the director said this line is about a real, named person or clinic (server/real-people.ts). */
  realPerson?: string;
  /** Picture beats: first and last word id they show (server/picture-library.ts keeps the picture for a later plan). */
  wordIds?: string[];
  /** Picture beats: the words they show, with a few words either side, so a later plan finds the line again by its
   *  words: word ids are renumbered when the talk is transcribed again (server/picture-library.ts). */
  said?: SaidLine };
/** A line of the talk by its words: what is said, and up to 6 words before and after it. */
export type SaidLine = { text: string; before: string; after: string };
export type HybridPlan = { beats: HybridBeat[]; segments: HybridSegment[]; stickBrief?: string;
  /** What the creator's rules came to (server/real-people.ts): the real names protected, and "no AI pictures at all". */
  realNames?: string[];
  /** "Change pictures" (hybrid-beat-edit.ts): only these beats are made in the next hybrid-make; cleared after it. */
  remake?: string[];
  /** Face moments Modal could not make, shown as a picture instead (owner, 2026-12-14: never a black gap). Such a reel
   * needs a look before it goes out, so the autopilot never posts it by itself. */
  faceFailed?: string[];
  /** Picture beats left on the plain background after the retries (owner, 2026-12-21): such a reel needs a look too. */
  picturesMissing?: string[] };
/** Waits before the missing pictures are tried again (an image-making block at OpenAI usually lifts within minutes). */
export const PICTURE_RETRY_WAITS = [5 * 60_000, 10 * 60_000];
/** Picture beats that have no picture (they would show the plain background). */
export const missingPictures = (segments: HybridSegment[]) => segments.filter((seg) => seg.kind === 'broll' && seg.prompt && !seg.file);
/** Why a made reel must be looked at before it goes out; null when it can go out by itself. */
export function reelNeedsLook(plan: Pick<HybridPlan, 'faceFailed' | 'picturesMissing'> | null | undefined) {
  if (plan?.faceFailed?.length) return { short: 'an AI face could not be made', error: 'an AI face could not be made, so a picture shows there' };
  const n = plan?.picturesMissing?.length ?? 0;
  if (n) return { short: `${n} picture${n === 1 ? '' : 's'} could not be made`, error: `${n} picture${n === 1 ? '' : 's'} could not be made, so the plain background shows there` };
  return null;
}
/**
 * The creator's rules the code holds the director to (owner, 2026-12-11/12), not just asks for: `names` = real people
 * and institutions (doctors, clinics, hospitals, their pages; not places) that no AI picture may show.
 */
export type CreatorRules = { names: string[] };
/** The creator's own item that shows this person or institution (by its file name, note or what Gemini saw in it). */
export const ownAbout = (who: string, own: OwnMedia[] = []) => who ? own.find((item) => !item.library && mentionsAny(`${item.name} ${item.note} ${item.shows ?? ''}`, [who])) : undefined;

const S = { type: 'string' } as const;
const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['realNames', 'beats', 'stickBrief'],
  properties: {
    realNames: { type: 'array', items: S },
    stickBrief: S,
    beats: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['startWordId', 'kind', 'mode', 'prompt', 'look', 'builds', 'why', 'ownId', 'clipStart', 'label', 'mood', 'realPerson'],
      properties: { startWordId: S, kind: { type: 'string', enum: ['talking', 'broll', 'stick', 'own'] }, mode: { type: 'string', enum: ['full', 'blur', 'card', 'split', 'none'] }, prompt: S, look: { type: 'string', enum: ['photo', 'screenshot', 'drawing', 'none'] }, builds: { type: 'boolean' }, why: S, ownId: S, clipStart: { type: 'number' }, label: S, mood: { type: 'string', enum: [...MOODS, 'none'] }, realPerson: S } } },
  },
};

function cardRule(sw: HybridSwitches) {
  const small = sw.broll.modes.some((m) => m !== 'full');
  if (!sw.broll.modes.includes('full') || !small) return '';
  const share = sw.broll.cardShare ?? DEFAULT_CARD_SHARE; const pct = Math.round(share * 100);
  return share <= 0 ? 'every picture is "full" (full screen).'
    : `about ${pct}% of the pictures are "card" / "blur" (the picture floating over the creator's blurred video, so the speaker stays felt) and the rest "full" (a full-screen cutaway). Mix them through the reel, ${share <= 0.5 ? 'never two cards in a row' : 'at most two cards in a row'}; give "full" to the strongest, most visual moments and cards to personal, reassuring or explaining lines.`;
}

function buildDirectorPrompt(options: { words: Word[]; duration: number; switches: HybridSwitches; artDirection: string; field: string; notes?: string; ready?: string; rules: CreatorRules }) {
  const { switches: sw, rules } = options;
  const own = (sw.own ?? []).filter((m) => !m.library);
  const library = (sw.own ?? []).filter((m) => m.library);
  const allowed = [sw.talking.on && 'talking', sw.broll.on && 'broll', sw.stick.on && 'stick', (own.length || library.length) && 'own'].filter(Boolean).join(', ');
  // "||" marks a pause of 0.6 s or more before a word (talking beats must not span one: the AI face looks frozen there).
  const lines = options.words.map((word, i) => `${i && word.start - options.words[i - 1].end >= PAUSE ? '|| ' : ''}${word.id}@${word.start.toFixed(2)}:${word.text}`).join(' ');
  return [
    'You are the director of a short vertical (9:16) Instagram reel. The voice-over is finished; you decide what the viewer SEES at every moment.',
    // The creator's own words come first (owner, 2026-12-11): at the end of a long prompt they lost to the rules above them.
    options.notes ? `${options.notes}\nThese directions are HARD RULES. Where a rule below disagrees with them, the directions win. A ban on AI images in them is about the people and institutions it names (REAL PEOPLE below), not about every picture in the reel (owner, 2026-12-12).` : '',
    `Field: ${options.field}. Total length: ${options.duration.toFixed(1)} s.`,
    `Visual kinds you may use: ${allowed}. Use nothing else.`,
    sw.talking.on && sw.talking.real ? `- talking: the creator's REAL camera recording, full screen (mode "none", prompt "", look "none"). It is real footage, so there is nothing to hide: show her face OFTEN, cutting back to her between pictures like a creator cutting between herself and B-roll. About ${Math.round((sw.talking.share ?? 0.5) * 100)}% of the reel is her face, in talking beats of ${sw.talking.minSec}-${sw.talking.maxSec} s. Never more than 3 picture beats in a row without coming back to her face. Her face fits best on personal remarks, direct questions to the viewer, advice and the call to action (the LAST beat is her face); pictures fit the facts, things and places she describes. Never use mode "split".`
      : sw.talking.on ? `- talking: the creator's own face talking to camera (it is an AI twin, so keep it short so nobody notices). EXACTLY ${sw.talking.count} talking beats, each ${sw.talking.minSec}-${sw.talking.maxSec} s long, spread across the reel at intervals, NONE before ${sw.talking.notBeforeSec} s, never two in a row. Pick the lines where an AI face will look MOST NATURAL (owner rule): calm, conversational lines a person says straight to camera at an even pace, such as a short personal remark, a simple direct question to the viewer, the call to action. Avoid lines with numbers, lists or long English technical terms, big emotions (shouting, laughing, shock), and any line with a pause inside it (marked \"||\" in the transcript): a pause freezes the AI face and gives it away. mode "split" = the face in a rounded panel on the top half and a picture in a panel below it (write that picture's prompt: a photo that shows what the line is about), which hides the AI face better; mode "none" = the face full screen. ${sw.talking.count <= 3 ? `With only ${sw.talking.count} face moments, spend each on the single most natural line in the reel (a warm personal remark, a direct question to the viewer, the call to action), never on an ordinary line. ` : ''}EVERY talking beat is split except the LAST talking beat (best on the call to action), which is the face full screen (owner, 2026-12-09). On a line about a real person or institution (REAL PEOPLE below) the split picture shows no people and no names, or the beat is mode "none". The split picture fills a LANDSCAPE 3:2 card under the face (about 1000 x 680 px; it is made as a horizontal 3:2 image), never a tall picture: write its prompt for a wide 3:2 frame, with the subject centred and filling the middle, nothing important near the edges (the card has rounded corners and a label in its top-left corner), and no text in the picture. For split beats also give "label": 1-3 English words naming what the picture shows or the point being made (e.g. "ZIRCONIA CROWN", "A TIER", "GUM LINE"); "" for every other beat.` : '',
    sw.broll.on ? `- broll: one AI picture that SHOWS exactly what is being said. mode = ${sw.broll.modes.join(' | ')} (full = full screen photo, made in high resolution; blur and card = the photo on a white-edged 4:5 card in the middle, over the creator's face video blurred behind it). Present them like a professional short-form editor, NOT a slideshow (owner, 2026-12-10): ${cardRule(sw)} Vary the rhythm: short 1.5-2 s cuts on fast lists, 2.5-3.5 s on a picture that needs reading. 1.5-3.5 s each. Set "look": "photo" = a hyper-realistic, original photograph (a real moment, real Indian people and places, real light, never stock or AI-looking); "screenshot" = a real-looking screenshot of the very latest phone or computer app (current 2026 interface, dark or light mode, sharp readable text written out in the prompt) for anything about apps, chats, dashboards, Instagram stats, reports or AI tools. When the line names a real tool or app (ElevenLabs, Gemini, Google Flow, Claude, Codex, Instagram, iPhone Shortcuts…), the screenshot shows THAT product's real, latest interface: name the product in the prompt and describe its actual screen (which page, what is on it), never a made-up look-alike; screens of no particular product use a made-up app name. Write "prompt" in English: for a photo who, what, where, light, camera angle; for a screenshot the product, the screen, its exact text and numbers. Photos have no logos or brand names.` : '',
    sw.stick.on && sw.stick.hook ? `- stick: an animated stick-figure explainer scene with the creator's cartoon head (good for a small story moment, a process, an owner juggling tasks, a before/after). The FIRST beat is ALWAYS a stick beat: the hook (owner rule), 2.5-6 s, an eye-catching moment that stops the scroll. Besides that opening hook, at most ${sw.stick.maxScenes} more stick beats, 2.5-6 s each. Also write "stickBrief": 2-3 sentences telling the stick-figure animator the story and the scenes you want, starting with the opening hook scene.`
      : sw.stick.on ? `- stick: an animated stick-figure scene with the creator's cartoon head. RARE: at most ${sw.stick.maxScenes}, 2.5-6 s, never the first beat, only when a small story moment cannot be shown as a real photo; otherwise use none. This reel is photo-first. Write "stickBrief" (2-3 sentences for the animator) if you use one, else an empty string.`
      : 'Write "stickBrief" as an empty string.',
    !sw.stick.hook && sw.broll.on ? '- PHOTO-FIRST REEL: apart from the short talking beats, the whole reel is realistic photos (broll). Open on the strongest, most scroll-stopping photo of the reel.' : '',
    sw.broll.on && sw.broll.buildUps ? BUILD_UPS : '- "builds" is always false.',
    own.length ? [
      `- own: the creator's OWN real clips and photos (real footage beats any AI picture, so use them as much as the story allows; owner, 2026-12-12). Every photo at least once${own.some((m) => m.parent) ? '; long clips were cut into short PIECES (ids like M2-1, M2-2) by watching them against this voice-over: use at least one piece of every clip, and every piece that fits a line' : own.some((m) => m.kind === 'video') ? '; every clip at least once' : ''}. Any item may be shown again in later beats, and MUST be shown again each time the voice-over comes back to the person, clinic or page it shows (a screenshot of a doctor's profile: on every line about that doctor). SHOWS says what is in each item: match items to lines by it. Set "ownId" to the item id. When an item has a NOTE, place it exactly where the note says (on the words it names); without a note, put it on the line it shows best.`,
      '  A photo beat: 1.5-3.5 s, mode full | card | blur like a broll picture. A video beat: 1.5-6 s and never longer than the clip from clipStart; mode "full" (the layout is automatic; its sound is muted under the voice-over). "clipStart" = seconds into the clip to start from (0 unless the note names a moment). For own beats prompt "" and look "none".',
      ...own.map((m) => `  ${m.id}: ${m.kind}${m.kind === 'video' && m.seconds ? `, ${m.seconds.toFixed(1)} s long` : ''}${m.width && m.height ? `, ${m.width > m.height * 1.1 ? 'landscape' : m.height > m.width * 1.1 ? 'portrait' : 'square'}` : ''}, file "${m.name}".${m.shows ? ` SHOWS: ${m.shows}.` : ''} NOTE: ${m.note.trim() || '(none: you decide where)'}`),
    ].join('\n') : '',
    // The doctor's clip library (owner, 2026-12-14): short real clips of her filmed once and reused, in place of AI.
    library.length ? [
      `- own (her CLIP LIBRARY): short, silent, REAL clips of the creator herself doing one action (a reaction, a gesture, counting on her fingers, her hands with an object). Real footage of her beats an AI picture or the AI face, so put them on every line one of them fits${sw.talking.on && !sw.talking.real ? ', especially the personal, reacting and pointing moments the AI face would otherwise take' : ''}: a list item on the matching counting clip, a myth on the phone-frown clip, the call to action on the point-down clip. They are OPTIONAL (skip any that fits no line) and each is used AT MOST ONCE. A library beat: kind "own", ownId = the item id, mode "full", clipStart 0, 1.5 s up to the clip's length (max 6 s), prompt "" and look "none". Her lips do not match the voice-over, so never put a library clip where the viewer would expect to see her saying the words for more than a moment.`,
      ...library.map((m) => `  ${m.id}: ${(m.seconds ?? 0).toFixed(1)} s. SHOWS: ${m.shows ?? m.name}`),
    ].join('\n') : '',
    'RULES:',
    `- REAL PEOPLE AND INSTITUTIONS (always, owner 2026-12-11/12): a real, named person or institution (a doctor the reel features, a clinic, a hospital, a company, their Instagram page or reel) is never SHOWN by an AI picture: no AI photo or screenshot of them, their face, their building or name board, or their profile. A made-up doctor, clinic name or profile in their place is a lie. Places (a town, a district, a street) are fine. On every line that names or is about them: when an own item shows them (see SHOWS / NOTE), show THAT item, again every time they come up; otherwise the broll or split picture on that line shows no people and no names (objects, hands, a generic phone screen, the place) or use a stick beat. Every other picture in the reel stays as usual. Put the person or institution in that beat's "realPerson" ("" on every other beat), and list every real person and institution named in the voice-over (not places) in "realNames", written as in the transcript and also in English letters.${rules.names.length ? ` Real names the creator named: ${rules.names.join(', ')}.` : ''} All AI pictures show anonymous people only, with no names, @handles, profiles, clinic names or sign boards.`,
    '- NO MADE-UP PEOPLE\'S POSTS (owner, 2026-12-18): never a picture or screenshot of a social media comment, reply, DM, review or profile showing a username, @handle or name, or made-up likes on someone\'s words: it fakes a real person\'s words. A real viewer comment is shown by the app\'s own comment card, so on that line show the topic itself (the tooth, the object, the moment).',
    '- Beats run back to back: each beat starts at its startWordId and lasts until the next beat starts; the last beat runs to the end. The FIRST beat must start at the first word.',
    '- Edit fast, like a top creator reel: change the picture every 1.5-3 s (stick may run up to 6 s); graphics and punch-ins are added later inside each beat. The opening beat must stop the scroll (the stick hook when stick is on, else a strong picture; never the face).',
    '- startWordId must be copied exactly from the transcript.',
    '- For every beat that is not "own" set ownId to "" and clipStart to 0.',
    sw.talking.on && !sw.talking.real ? '- "mood" on each talking beat: the expression the face should have for that line, the way the creator would look saying it: "calm" (plain explaining, the default), "smile" (warm, friendly, reassuring, a greeting or the call to action), "serious" (a firm fact, a warning, a rule), "concerned" (a problem, pain, a worry the viewer has), "excited" (good news, a result, something easy or surprising). Every other beat: "none".' : '- "mood": always "none".',
    '- For stick beats and full-screen talking beats set mode to "none", prompt to "" and look to "none". Split talking beats and broll beats set look to photo or screenshot. "why" = a few words on why this visual fits.',
    options.notes ? 'Before you answer, check every beat against THE CREATOR\'S DIRECTIONS at the top.' : '',
    options.ready ?? '',
    `ART DIRECTION FOR PICTURES: ${options.artDirection}`,
    `TRANSCRIPT (wordId@seconds:text):\n${lines}`,
  ].filter(Boolean).join('\n');
}

/** Build-up runs and drawings (owner, 2026-12-18: Roniya's reels, like professional architecture channels). */
const BUILD_UPS = [
  '- BUILD-UPS (use them, this account\'s signature): a run of 3-6 back-to-back broll beats, all mode "full", where the picture is ONE design taking shape: the first beat sets the scene (an empty plot, a bare yard, the problem as it is), and every next beat is that SAME picture, same camera angle, framing and style, with ONLY what its line says added, removed or changed (paving goes in, then the planting, then the trees, then the people). Set "builds": true on every beat of the run except the first, and write its "prompt" as just the change ("add a 1.2 m gravel drain along the left edge"), not the whole scene. Plan 1-2 runs per reel, on the lines that explain a design or a fix; the other pictures stand alone ("builds": false).',
  '- "look": "drawing" = a clean architectural presentation drawing: a top-down site or garden plan (soft coloured plan view, trees as soft round canopies with shadows, paving joints, lawn stripes, water, a few dimension lines with short numbers such as "5.0 m"), a section through the ground, or a sketch-style axonometric. Use drawings for layouts, sizes, levels and water flow; "photo" for real places and photoreal design renders. Mix both: drawings and realistic renders in the same reel, like a professional architecture channel. A run keeps one look.',
].join('\n');

/** Beats -> timed segments, and the rule breaks the director must fix. */
/** What is said during a segment (for the real-names check). */
const spokenIn = (seg: Pick<HybridSegment, 'start' | 'end'>, words: Word[]) => words.filter((word) => word.start >= seg.start - 0.01 && word.start < seg.end).map((word) => word.text).join(' ');
/** An AI picture beat (B-roll, or the picture of a split face beat). */
const aiPicture = (seg: HybridSegment) => seg.kind === 'broll' || (seg.kind === 'talking' && seg.mode === 'split');
/**
 * A picture prompt that makes up a person's social post (owner, 2026-12-18): Pooja's root canal reel opened on an AI
 * "Instagram comments" screenshot from "@anu_kottayam" with 48 likes. Any made-up @handle in a picture (a commenter, a
 * stand-in profile for a real clinic) is someone's invented identity.
 */
export function fakeSocialPost(prompt = '') {
  // Only a person's handle: keyword-comment demos ("many comments saying 'PDF'") and login screens stay allowed.
  return /(^|[\s'"(\[])@[A-Za-z0-9_.]{3,}/.test(prompt) || /\bcommenter'?s?\s+(name|handle)\b/i.test(prompt);
}
/** The real person/clinic a beat is about: the director's own flag, or a protected name in its words or picture prompt. */
export function realSubject(seg: HybridSegment, words: Word[], names: string[]) {
  if (seg.realPerson) return seg.realPerson;
  const hit = names.find((name) => mentionsAny(`${spokenIn(seg, words)} ${seg.prompt ?? ''}`, [name]));
  return hit ?? '';
}

export function timeHybridBeats(beats: HybridBeat[], words: Word[], duration: number, switches: HybridSwitches, rules: CreatorRules = { names: [] }) {
  const index = new Map(words.map((word, i) => [word.id, i]));
  const ownItems = new Map((switches.own ?? []).map((item) => [item.id, item]));
  const errors: string[] = [];
  const known = beats.filter((beat) => { if (!index.has(beat.startWordId)) { errors.push(`unknown startWordId ${beat.startWordId}`); return false; } return true; })
    .sort((a, b) => index.get(a.startWordId)! - index.get(b.startWordId)!);
  const unique = known.filter((beat, i) => i === 0 || beat.startWordId !== known[i - 1].startWordId);
  if (unique.length && index.get(unique[0].startWordId) !== 0) { errors.push('the first beat must start at the first word'); unique[0] = { ...unique[0], startWordId: words[0].id }; }
  const segments: HybridSegment[] = unique.map((beat, i) => {
    const start = i === 0 ? 0 : words[index.get(beat.startWordId)!].start;
    const end = i + 1 < unique.length ? words[index.get(unique[i + 1].startWordId)!].start : duration;
    const split = beat.kind === 'talking' && beat.mode === 'split' && Boolean(beat.prompt?.trim());
    if (beat.kind === 'own') {
      const item = ownItems.get(beat.ownId ?? '');
      const video = item?.kind === 'video';
      const clipStart = video ? Math.max(0, Math.min(Number(beat.clipStart) || 0, Math.max(0, (item!.seconds ?? 0) - 1))) : 0;
      const mode: HybridBrollMode = video ? 'full' : beat.mode === 'card' || beat.mode === 'blur' ? beat.mode : 'full';
      return { id: `seg-${String(i + 1).padStart(2, '0')}`, kind: 'own' as const, mode, start, end, ownId: beat.ownId, ownVideo: video, clipStart, ...(item ? { file: item.file } : {}) };
    }
    const mood = beat.kind === 'talking' && MOODS.includes(beat.mood as HybridMood) ? { mood: beat.mood as HybridMood } : {};
    const real = beat.realPerson?.trim() ? { realPerson: beat.realPerson.trim().slice(0, 80) } : {};
    return { id: `seg-${String(i + 1).padStart(2, '0')}`, kind: beat.kind, ...mood, ...real, mode: beat.kind === 'broll' ? beat.mode : split ? 'split' : undefined, prompt: beat.kind === 'broll' || split ? beat.prompt?.trim() : undefined, ...(beat.kind === 'broll' || split ? { look: beat.look === 'screenshot' ? 'screenshot' as const : beat.look === 'drawing' ? 'drawing' as const : 'photo' as const } : {}), ...(split && beat.label?.trim() ? { label: beat.label.trim().toUpperCase().slice(0, 22) } : {}), start, end };
  });
  if (switches.broll.buildUps) linkBuildUps(segments, unique);
  spreadBrollModes(segments, switches.broll.modes, switches.broll.cardShare);
  const sw = switches; const tol = 0.45;
  for (const seg of segments) {
    const len = seg.end - seg.start; const at = `${seg.id} (${seg.kind}, ${seg.start.toFixed(1)}-${seg.end.toFixed(1)} s)`;
    if (seg.kind === 'talking' && !sw.talking.on || seg.kind === 'broll' && !sw.broll.on || seg.kind === 'stick' && !sw.stick.on) errors.push(`${at}: ${seg.kind} is switched off`);
    // The creator's rules (owner, 2026-12-11/12): checked here, so a plan that ignores them goes back to the director.
    if (aiPicture(seg)) {
      if (fakeSocialPost(seg.prompt)) errors.push(`${at}: the picture makes up someone's social post (a comment, reply, review, profile or @username): show the topic itself instead (the object, the tooth, the moment); a real comment gets the app's comment card`);
      const who = realSubject(seg, words, rules.names); const item = ownAbout(who, switches.own);
      if (who && item && seg.kind === 'broll') errors.push(`${at}: this line is about ${who}: show ${item.id} (the creator's own ${item.kind} of them) here, not an AI picture`);
      else if (who && mentionsAny(seg.prompt ?? '', [who])) errors.push(`${at}: the picture prompt names ${who}, a real person/institution an AI picture must not show: describe a picture with no people and no names, or use a stick beat`);
    }
    if (seg.kind === 'talking') {
      if (len < sw.talking.minSec - tol || len > sw.talking.maxSec + tol) errors.push(`${at}: talking must be ${sw.talking.minSec}-${sw.talking.maxSec} s, it is ${len.toFixed(1)} s`);
      if (sw.talking.real) continue; // her real recording: no AI-face rules (start, pauses)
      if (seg.start < sw.talking.notBeforeSec) errors.push(`${at}: no talking before ${sw.talking.notBeforeSec} s`);
      const inside = words.filter((word) => word.start > seg.start + 0.05 && word.start < seg.end - 0.05);
      const gap = inside.findIndex((word) => { const prev = words[index.get(word.id)! - 1]; return prev && prev.end > seg.start && word.start - prev.end >= PAUSE; });
      if (gap >= 0) errors.push(`${at}: there is a pause inside this talking beat (before ${inside[gap].id}); the AI face freezes there, move the face to a line without a pause`);
    }
    if (seg.kind === 'broll') {
      if (!seg.prompt) errors.push(`${at}: broll needs a picture prompt`);
      if (!seg.mode || !sw.broll.modes.includes(seg.mode as HybridBrollMode)) errors.push(`${at}: broll mode must be one of ${sw.broll.modes.join(', ')}`);
      if (len > 4.1) errors.push(`${at}: broll is ${len.toFixed(1)} s, split it (max 3.5 s)`);
    }
    if (seg.kind === 'stick' && len > 6.6) errors.push(`${at}: stick is ${len.toFixed(1)} s, max 6 s`);
    if (seg.kind === 'own') {
      const item = ownItems.get(seg.ownId ?? '');
      if (!item) errors.push(`${at}: ownId "${seg.ownId ?? ''}" is not one of ${[...ownItems.keys()].join(', ') || '(no own items)'}`);
      else if (item.kind === 'image' && len > 4.1) errors.push(`${at}: own photo is ${len.toFixed(1)} s, max 3.5 s`);
      else if (item.kind === 'video') {
        const left = (item.seconds ?? 0) - (seg.clipStart ?? 0);
        if (len > 6.6) errors.push(`${at}: own video beat is ${len.toFixed(1)} s, max 6 s`);
        if (item.seconds && len > left + 0.5) errors.push(`${at}: ${item.id} has only ${left.toFixed(1)} s from clipStart ${(seg.clipStart ?? 0).toFixed(1)}, the beat is ${len.toFixed(1)} s: shorten it or start earlier`);
      }
    }
  }
  for (const item of ownItems.values()) {
    const uses = segments.filter((seg) => seg.kind === 'own' && seg.ownId === item.id).length;
    if (item.library) { if (uses > 1) errors.push(`${item.id} (a library clip) is used ${uses} times: use it at most once`); continue; }
    // Photos and clips may come back as often as they fit (owner, 2026-12-11/12): "show the screenshot every time her
    // name comes" was refused as "used too many times", and AI pictures of a made-up doctor filled those lines.
    // Pieces of a long clip: at least one piece of each clip (checked below), not every piece.
    if (!uses && !item.parent) errors.push(`${item.id} (the creator's own ${item.kind}) is not used: use it${item.note.trim() ? ` where the note says: ${item.note.trim()}` : ''}`);
  }
  for (const parent of new Set([...ownItems.values()].map((item) => item.parent).filter(Boolean))) {
    const pieces = [...ownItems.values()].filter((item) => item.parent === parent);
    if (!segments.some((seg) => seg.kind === 'own' && pieces.some((piece) => piece.id === seg.ownId))) errors.push(`no piece of the creator's clip ${parent} is used: use the piece that fits best (${pieces.map((piece) => piece.id).join(', ')})`);
  }
  segments.forEach((seg, i) => { if (i && seg.kind === 'talking' && segments[i - 1].kind === 'talking') errors.push(`${seg.id}: two talking beats in a row`); });
  // owner, 2026-12-09: the face is small (split screen) every time except the last talking beat, the call to action
  const faces = segments.filter((seg) => seg.kind === 'talking');
  if (sw.talking.on && sw.talking.real) {
    // Her real face (owner, 2026-12-10): full screen, often, about `share` of the reel, and the reel ends on her.
    faces.forEach((seg) => { if (seg.mode === 'split') errors.push(`${seg.id}: her real face is full screen: mode "none", no split`); });
    const share = sw.talking.share ?? 0.5; const seconds = faces.reduce((n, seg) => n + seg.end - seg.start, 0) / Math.max(1, duration);
    if (seconds < share - 0.12 || seconds > share + 0.15) errors.push(`her face is ${Math.round(seconds * 100)}% of the reel; make it about ${Math.round(share * 100)}%`);
    let run = 0; segments.forEach((seg, i) => { run = seg.kind === 'talking' ? 0 : run + 1; if (run > 3 && i > 3) errors.push(`${seg.id}: ${run} picture beats in a row; come back to her face`); });
    if (segments.length && segments.at(-1)!.kind !== 'talking') errors.push('the last beat (the call to action) must be her face');
  } else {
    // A face beat on a line about a real person may go without its split picture.
    faces.slice(0, -1).forEach((seg) => { if (seg.mode !== 'split' && !realSubject(seg, words, rules.names)) errors.push(`${seg.id}: talking beats before the last one must be mode "split" with a picture prompt`); });
    const talking = faces.length;
    if (sw.talking.on && talking !== sw.talking.count) errors.push(`use exactly ${sw.talking.count} talking beats (now ${talking})`);
  }
  // owner, 2026-12-02: "always add stick animation as first scene as a hook"; the hook is on top of the stick limit
  const hook = sw.stick.on && sw.stick.hook && segments[0]?.kind === 'stick';
  if (sw.stick.on && sw.stick.hook && segments.length && !hook) errors.push(`${segments[0].id}: the first beat must be a stick beat (the hook)`);
  const stick = segments.filter((seg) => seg.kind === 'stick').length - (hook ? 1 : 0);
  if (stick > sw.stick.maxScenes) errors.push(sw.stick.hook ? `at most ${sw.stick.maxScenes} stick beats after the opening hook (now ${stick})` : `at most ${sw.stick.maxScenes} stick beats (now ${stick})`);
  if (!sw.stick.hook && segments[0]?.kind === 'stick') errors.push(`${segments[0].id}: open on a photo, not a stick beat`);
  return { segments, errors };
}

/**
 * B-roll presentation like a professional editor (owner, 2026-12-10): about `cardShare` of the pictures are a card over
 * the blurred video, the rest full-screen cutaways, mixed through the reel (no long runs of cards). The director's
 * plan is corrected in place: extra cards become full screen, missing ones are spread evenly over the full pictures.
 */
/**
 * Links each build-up step to the picture it continues (the beat right before it, also a picture) and keeps the whole
 * run full screen in one look. A step with no picture before it starts a new picture instead.
 */
export function linkBuildUps(segments: HybridSegment[], beats: Array<Pick<HybridBeat, 'builds'>>) {
  segments.forEach((seg, i) => {
    const prev = segments[i - 1];
    if (!beats[i]?.builds || i === 0 || seg.kind !== 'broll' || prev?.kind !== 'broll' || !prev.prompt) return;
    seg.buildsOn = prev.id; seg.mode = 'full'; prev.mode = 'full'; seg.look = prev.look;
  });
  return segments;
}
/** In a build-up run (the start or a step): always full screen. */
const inBuildUp = (segments: HybridSegment[], seg: HybridSegment) => Boolean(seg.buildsOn) || segments.some((other) => other.buildsOn === seg.id);

export function spreadBrollModes(segments: HybridSegment[], modes: HybridBrollMode[], cardShare = DEFAULT_CARD_SHARE) {
  const small: HybridBrollMode | undefined = modes.includes('card') ? 'card' : modes.includes('blur') ? 'blur' : undefined;
  if (!modes.includes('full') || !small) return segments;
  const isCard = (seg?: HybridSegment) => Boolean(seg && (seg.kind === 'broll' || seg.kind === 'own') && (seg.mode === 'card' || seg.mode === 'blur'));
  const pictures = segments.filter((seg) => seg.kind === 'broll');
  const target = Math.round(pictures.length * Math.max(0, Math.min(0.8, cardShare)));
  const maxRun = cardShare > 0.5 ? 2 : 1;
  const run = (i: number) => { let n = 0; for (let j = i - 1; j >= 0 && isCard(segments[j]); j--) n++; return n; };
  let used = 0;
  segments.forEach((seg, i) => {
    if (seg.kind !== 'broll' || !isCard(seg)) return;
    if (inBuildUp(segments, seg)) { seg.mode = 'full'; return; }
    if (used >= target || run(i) >= maxRun) seg.mode = 'full'; else used++;
  });
  // Too few cards: turn full pictures into cards, spread evenly (never the opening beat, no long runs).
  const runAfter = (i: number) => { let n = 0; for (let j = i + 1; j < segments.length && isCard(segments[j]); j++) n++; return n; };
  const free = segments.map((seg, i) => ({ seg, i })).filter(({ seg, i }) => i > 0 && seg.kind === 'broll' && seg.mode === 'full' && !inBuildUp(segments, seg));
  const need = target - used; const step = free.length / Math.max(1, need);
  const order = [...Array.from({ length: Math.min(need, free.length) }, (_, k) => Math.floor(k * step + step / 2)), ...free.keys()];
  for (const k of order) {
    if (used >= target) break;
    const { seg, i } = free[Math.min(k, free.length - 1)] ?? {};
    if (!seg || seg.mode !== 'full' || run(i!) + runAfter(i!) + 1 > maxRun) continue;
    seg.mode = small; used++;
  }
  return segments;
}

/** Added to a picture on a line about a real person or institution that has no photo/clip of the creator's for it. */
export const NO_PEOPLE_HERE = 'THIS PICTURE SHOWS NO PEOPLE AND NO NAMES: only objects, hands, a generic phone screen or the place. The line is about a real person or clinic, who must not be shown or invented.';

/**
 * Last word on the creator's rules (owner, 2026-12-11/12), after the director's repair passes, so no AI picture is
 * ever drawn of a real person or institution. On a line about one: the creator's own photo/clip of them replaces the
 * B-roll (it fits the beat's length); a picture prompt that names them becomes a stick beat (or the face alone); any
 * other picture there is drawn with no people and no names. Returns what was changed.
 */
export function enforceCreatorRules(segments: HybridSegment[], words: Word[], switches: HybridSwitches, rules: CreatorRules) {
  const fixes: string[] = [];
  for (const seg of segments) {
    if (!aiPicture(seg)) continue;
    if (fakeSocialPost(seg.prompt)) { // still there after the repair passes: a plain photo of what the line is about
      seg.prompt = `A realistic photo that shows what these words are about, with no phone or app screen, no comments, no names and no usernames: "${spokenIn(seg, words).slice(0, 300)}"`;
      seg.look = 'photo'; delete seg.file;
      fixes.push(`${seg.id}: a photo of the topic instead of a made-up social post`);
    }
    const who = realSubject(seg, words, rules.names); if (!who) continue;
    const item = ownAbout(who, switches.own); const len = seg.end - seg.start;
    const fits = item && (item.kind === 'image' ? len <= 4.1 : len <= 6.6 && len <= (item.seconds ?? 0) + 0.5);
    if (seg.kind === 'broll' && item && fits) {
      delete seg.prompt; delete seg.look; delete seg.file;
      Object.assign(seg, { kind: 'own' as const, mode: item.kind === 'video' ? 'full' : seg.mode === 'card' || seg.mode === 'blur' ? seg.mode : 'full', ownId: item.id, ownVideo: item.kind === 'video', clipStart: 0, file: item.file });
      fixes.push(`${seg.id}: your ${item.id} for ${who}`);
    } else if (mentionsAny(seg.prompt ?? '', [who])) {
      delete seg.prompt; delete seg.look; delete seg.file;
      if (seg.kind === 'talking') { delete seg.label; delete seg.picture; seg.mode = undefined; fixes.push(`${seg.id}: face without the picture of ${who}`); }
      else { Object.assign(seg, { kind: 'stick' as const, mode: undefined }); fixes.push(`${seg.id}: a stick scene instead of an AI picture of ${who}`); }
    } else if (!seg.prompt?.includes(NO_PEOPLE_HERE)) {
      seg.prompt = `${seg.prompt ?? ''}\n${NO_PEOPLE_HERE}`.trim();
      fixes.push(`${seg.id}: no people or names in the picture (about ${who})`);
    }
  }
  return fixes;
}

/** The director: one AI call, plus up to 3 repair passes when it breaks the owner's limits or the creator's rules. */
export async function planHybridReel(options: {
  textConfig: TextModelConfig; choice: TextModelChoice; workDir: string; words: Word[]; duration: number;
  switches: HybridSwitches; artDirection: string; field: string; notes?: string; onLine?: (line: string) => void;
  /** Lines that already have a picture (server/picture-library.ts libraryForDirector). */
  ready?: string;
}): Promise<HybridPlan> {
  // Names the creator's note protects, read in code (server/real-people.ts); the director's own list is added below.
  const rules: CreatorRules = { names: protectedNames(options.notes ?? '') };
  const base = buildDirectorPrompt({ ...options, rules });
  let prompt = base; let last: { beats: HybridBeat[]; stickBrief: string; segments: HybridSegment[]; errors: string[]; rules: CreatorRules } | undefined;
  for (let attempt = 0; attempt < 4; attempt++) {
    const raw = await generateStructuredText({ choice: options.choice, config: options.textConfig, workDir: options.workDir, prompt, schema: SCHEMA, outputName: 'hybrid-plan' }) as { beats?: HybridBeat[]; stickBrief?: string; realNames?: unknown };
    const beats = (Array.isArray(raw?.beats) ? raw.beats : []).map((beat) => ({ ...beat, mode: beat.mode && beat.mode !== ('none' as string) ? beat.mode : undefined }));
    // The director hears names the note does not spell out (Malayalam script, other spellings): both lists count.
    const named = Array.isArray(raw?.realNames) ? raw.realNames.map(String).map((name) => name.trim()).filter((name) => name && name.length <= 60) : [];
    const now: CreatorRules = { names: [...new Set([...rules.names, ...named])] };
    const { segments, errors } = timeHybridBeats(beats, options.words, options.duration, options.switches, now);
    last = { beats, stickBrief: String(raw?.stickBrief ?? ''), segments, errors, rules: now };
    if (!errors.length && segments.length) break;
    options.onLine?.(`director pass ${attempt + 1}: ${errors.length} problems, fixing…`);
    prompt = `${base}\n\nYOUR PREVIOUS PLAN BROKE THESE RULES, fix every one and return the whole plan again:\n- ${errors.slice(0, 20).join('\n- ')}\n\nPREVIOUS PLAN:\n${JSON.stringify({ realNames: named, beats, stickBrief: raw?.stickBrief ?? '' })}`;
  }
  if (!last || !last.segments.length) throw new Error('The director returned no plan.');
  const fixes = enforceCreatorRules(last.segments, options.words, options.switches, last.rules);
  if (fixes.length) options.onLine?.(`creator rules kept in the pictures: ${fixes.slice(0, 4).join('; ')}${fixes.length > 4 ? ` (+${fixes.length - 4} more)` : ''}`);
  const left = last.errors.filter((error) => !/an AI picture must not show|not an AI picture|made-up social post|makes up someone's social post/.test(error));
  if (left.length) options.onLine?.(`director: kept the plan with ${left.length} small problems: ${left.slice(0, 3).join('; ')}`);
  const sticks = last.segments.some((seg) => seg.kind === 'stick');
  const plan: HybridPlan = { beats: last.beats, segments: last.segments, stickBrief: options.switches.stick.on || sticks ? last.stickBrief : undefined,
    ...(last.rules.names.length ? { realNames: last.rules.names } : {}) };
  await fs.writeFile(path.join(options.workDir, 'hybrid-plan.json'), JSON.stringify(plan, null, 2));
  return plan;
}

export async function loadHybridPlan(workDir: string) {
  return JSON.parse(await fs.readFile(path.join(workDir, 'hybrid-plan.json'), 'utf8').catch(() => 'null')) as HybridPlan | null;
}
export async function saveHybridPlan(workDir: string, plan: HybridPlan) {
  await fs.writeFile(path.join(workDir, 'hybrid-plan.json'), JSON.stringify(plan, null, 2));
}

/**
 * Hybrid reels draw ONLY the seconds the stick beats use (owner, 2026-12-03), one after another in one video.
 * Back-to-back stick beats share a range. `from`/`to` are inclusive frame numbers; `offset` = where the range starts
 * in the compact stick video, in seconds.
 */
export type StickRange = { ids: string[]; from: number; to: number; offset: number };
export function stickRenderRanges(segments: HybridSegment[], fps = 30): StickRange[] {
  const ranges: StickRange[] = [];
  for (const seg of segments.filter((s) => s.kind === 'stick').sort((a, b) => a.start - b.start)) {
    const from = Math.round(seg.start * fps); const to = Math.max(from, Math.round(seg.end * fps) - 1);
    const last = ranges.at(-1);
    if (last && from <= last.to + 1) { last.to = Math.max(last.to, to); last.ids.push(seg.id); continue; }
    ranges.push({ ids: [seg.id], from, to, offset: 0 });
  }
  let at = 0;
  for (const range of ranges) { range.offset = at / fps; at += range.to - range.from + 1; }
  return ranges;
}
/** Seconds into the compact stick video where this stick segment's picture is. */
export function stickOffset(ranges: StickRange[], seg: HybridSegment, fps = 30) {
  const range = ranges.find((r) => r.ids.includes(seg.id));
  return range ? range.offset + (Math.round(seg.start * fps) - range.from) / fps : seg.start;
}
