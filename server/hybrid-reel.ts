import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { Word } from './project-store.js';
import { generateStructuredText, type TextModelChoice, type TextModelConfig } from './text-models.js';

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
    /** Face sharpness (owner, 2026-12-11): the AI face's render size, 720p by default (480p is quicker and cheaper). */
    size?: 480 | 720 };
  /** faceBg: picture cards float over a blurred video of the creator's face (owner, 2026-12-10: optional; with no face
   *  moments in the reel, a saved face clip from an earlier reel is used). Off: the picture itself, blurred. */
  broll: { on: boolean; modes: HybridBrollMode[]; faceBg?: boolean;
    /** Share of the pictures shown as a card over the blurred video, the rest full screen (owner, 2026-12-10:
     *  half and half for camera reels so the doctor stays seen; fewer for AI reels). A setting: 0.25 / 0.5 / 0.75. */
    cardShare?: number };
  /** hook: the first beat is a stick scene (Jithu, Ananthu). Off for photo-first reels (Pooja, 2026-12-08): they open on a photo. */
  stick: { on: boolean; maxScenes: number; hook: boolean };
  /** The owner's own clips and photos (2026-12-03), set by the server from uploads; the director must use each one. */
  own?: OwnMedia[];
};
/** One of the owner's own clips/photos. note = where to use it ("" = the director decides). File lives in the reel's folder. */
export type OwnMedia = { id: string; kind: 'video' | 'image'; file: string; name: string; note: string; seconds?: number; width?: number; height?: number };

/** The owner's defaults: the face only 4 short times, never at the very start (so viewers don't spot the AI). */
export const DEFAULT_HYBRID: HybridSwitches = {
  talking: { on: true, count: 4, minSec: 1.5, maxSec: 2.6, notBeforeSec: 3, look: 'ananthu-studio-v4.png', size: 720 },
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
      maxSec: num(t.maxSec, d.talking.maxSec, 1.2, 8), notBeforeSec: num(t.notBeforeSec, d.talking.notBeforeSec, 0, 20), look, size: Number(t.size) === 480 ? 480 : 720,
      ...(t.real ? { real: true, share: num(t.share, 0.5, 0.15, 0.8) } : {}) },
    broll: { on: b.on !== undefined ? Boolean(b.on) : d.broll.on, modes: modes.length ? modes : d.broll.modes, faceBg: b.faceBg !== undefined ? Boolean(b.faceBg) : d.broll.faceBg,
      cardShare: num(b.cardShare, DEFAULT_CARD_SHARE, 0, 0.8) },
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
export type HybridLook = 'photo' | 'screenshot';
/** The face's expression on a talking beat (the picture it starts from, when the look has an expression set). */
export type HybridMood = 'calm' | 'smile' | 'serious' | 'concerned' | 'excited';
const MOODS: HybridMood[] = ['calm', 'smile', 'serious', 'concerned', 'excited'];
export type HybridBeat = { startWordId: string; kind: HybridKind; mode?: HybridBrollMode | 'split'; prompt?: string; look?: HybridLook; why?: string; ownId?: string; clipStart?: number; label?: string; mood?: string };
/** mode: B-roll layout, or 'split' for a talking beat shown as picture on top + face below (picture = that picture). */
export type HybridSegment = { id: string; kind: HybridKind; mode?: HybridBrollMode | 'split'; prompt?: string; look?: HybridLook; start: number; end: number; file?: string; picture?: string;
  /** Split face beats: a 1-3 word tag on the picture (e.g. "ZIRCONIA CROWN"); some split designs show it. */
  label?: string;
  /** kind 'own': which of the owner's items, whether it is a video, and where in the clip to start (seconds). */
  ownId?: string; ownVideo?: boolean; clipStart?: number;
  /** Talking beats (AI face): the expression the face starts from. */
  mood?: HybridMood };
export type HybridPlan = { beats: HybridBeat[]; segments: HybridSegment[]; stickBrief?: string };

const S = { type: 'string' } as const;
const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['beats', 'stickBrief'],
  properties: {
    stickBrief: S,
    beats: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['startWordId', 'kind', 'mode', 'prompt', 'look', 'why', 'ownId', 'clipStart', 'label', 'mood'],
      properties: { startWordId: S, kind: { type: 'string', enum: ['talking', 'broll', 'stick', 'own'] }, mode: { type: 'string', enum: ['full', 'blur', 'card', 'split', 'none'] }, prompt: S, look: { type: 'string', enum: ['photo', 'screenshot', 'none'] }, why: S, ownId: S, clipStart: { type: 'number' }, label: S, mood: { type: 'string', enum: [...MOODS, 'none'] } } } },
  },
};

function cardRule(sw: HybridSwitches) {
  const small = sw.broll.modes.some((m) => m !== 'full');
  if (!sw.broll.modes.includes('full') || !small) return '';
  const share = sw.broll.cardShare ?? DEFAULT_CARD_SHARE; const pct = Math.round(share * 100);
  return share <= 0 ? 'every picture is "full" (full screen).'
    : `about ${pct}% of the pictures are "card" / "blur" (the picture floating over the creator's blurred video, so the speaker stays felt) and the rest "full" (a full-screen cutaway). Mix them through the reel, ${share <= 0.5 ? 'never two cards in a row' : 'at most two cards in a row'}; give "full" to the strongest, most visual moments and cards to personal, reassuring or explaining lines.`;
}

function buildDirectorPrompt(options: { words: Word[]; duration: number; switches: HybridSwitches; artDirection: string; field: string; notes?: string }) {
  const { switches: sw } = options;
  const own = sw.own ?? [];
  const allowed = [sw.talking.on && 'talking', sw.broll.on && 'broll', sw.stick.on && 'stick', own.length && 'own'].filter(Boolean).join(', ');
  // "||" marks a pause of 0.6 s or more before a word (talking beats must not span one: the AI face looks frozen there).
  const lines = options.words.map((word, i) => `${i && word.start - options.words[i - 1].end >= PAUSE ? '|| ' : ''}${word.id}@${word.start.toFixed(2)}:${word.text}`).join(' ');
  return [
    'You are the director of a short vertical (9:16) Instagram reel. The voice-over is finished; you decide what the viewer SEES at every moment.',
    `Field: ${options.field}. Total length: ${options.duration.toFixed(1)} s.`,
    `Visual kinds you may use: ${allowed}. Use nothing else.`,
    sw.talking.on && sw.talking.real ? `- talking: the creator's REAL camera recording, full screen (mode "none", prompt "", look "none"). It is real footage, so there is nothing to hide: show her face OFTEN, cutting back to her between pictures like a creator cutting between herself and B-roll. About ${Math.round((sw.talking.share ?? 0.5) * 100)}% of the reel is her face, in talking beats of ${sw.talking.minSec}-${sw.talking.maxSec} s. Never more than 3 picture beats in a row without coming back to her face. Her face fits best on personal remarks, direct questions to the viewer, advice and the call to action (the LAST beat is her face); pictures fit the facts, things and places she describes. Never use mode "split".`
      : sw.talking.on ? `- talking: the creator's own face talking to camera (it is an AI twin, so keep it short so nobody notices). EXACTLY ${sw.talking.count} talking beats, each ${sw.talking.minSec}-${sw.talking.maxSec} s long, spread across the reel at intervals, NONE before ${sw.talking.notBeforeSec} s, never two in a row. Pick the lines where an AI face will look MOST NATURAL (owner rule): calm, conversational lines a person says straight to camera at an even pace, such as a short personal remark, a simple direct question to the viewer, the call to action. Avoid lines with numbers, lists or long English technical terms, big emotions (shouting, laughing, shock), and any line with a pause inside it (marked \"||\" in the transcript): a pause freezes the AI face and gives it away. mode "split" = the face in a rounded panel on the top half and a picture in a panel below it (write that picture's prompt: a photo that shows what the line is about), which hides the AI face better; mode "none" = the face full screen. ${sw.talking.count <= 3 ? `With only ${sw.talking.count} face moments, spend each on the single most natural line in the reel (a warm personal remark, a direct question to the viewer, the call to action), never on an ordinary line. ` : ''}EVERY talking beat is split except the LAST talking beat (best on the call to action), which is the face full screen (owner, 2026-12-09). The split picture fills a LANDSCAPE 3:2 card under the face (about 1000 x 680 px; it is made as a horizontal 3:2 image), never a tall picture: write its prompt for a wide 3:2 frame, with the subject centred and filling the middle, nothing important near the edges (the card has rounded corners and a label in its top-left corner), and no text in the picture. For split beats also give "label": 1-3 English words naming what the picture shows or the point being made (e.g. "ZIRCONIA CROWN", "A TIER", "GUM LINE"); "" for every other beat.` : '',
    sw.broll.on ? `- broll: one AI picture that SHOWS exactly what is being said. mode = ${sw.broll.modes.join(' | ')} (full = full screen photo, made in high resolution; blur and card = the photo on a white-edged 4:5 card in the middle, over the creator's face video blurred behind it). Present them like a professional short-form editor, NOT a slideshow (owner, 2026-12-10): ${cardRule(sw)} Vary the rhythm: short 1.5-2 s cuts on fast lists, 2.5-3.5 s on a picture that needs reading. 1.5-3.5 s each. Set "look": "photo" = a hyper-realistic, original photograph (a real moment, real Indian people and places, real light, never stock or AI-looking); "screenshot" = a real-looking screenshot of the very latest phone or computer app (current 2026 interface, dark or light mode, sharp readable text written out in the prompt) for anything about apps, chats, dashboards, Instagram stats, reports or AI tools. When the line names a real tool or app (ElevenLabs, Gemini, Google Flow, Claude, Codex, Instagram, iPhone Shortcuts…), the screenshot shows THAT product's real, latest interface: name the product in the prompt and describe its actual screen (which page, what is on it), never a made-up look-alike; screens of no particular product use a made-up app name. Write "prompt" in English: for a photo who, what, where, light, camera angle; for a screenshot the product, the screen, its exact text and numbers. Photos have no logos or brand names.` : '',
    sw.stick.on && sw.stick.hook ? `- stick: an animated stick-figure explainer scene with the creator's cartoon head (good for a small story moment, a process, an owner juggling tasks, a before/after). The FIRST beat is ALWAYS a stick beat: the hook (owner rule), 2.5-6 s, an eye-catching moment that stops the scroll. Besides that opening hook, at most ${sw.stick.maxScenes} more stick beats, 2.5-6 s each. Also write "stickBrief": 2-3 sentences telling the stick-figure animator the story and the scenes you want, starting with the opening hook scene.`
      : sw.stick.on ? `- stick: an animated stick-figure scene with the creator's cartoon head. RARE: at most ${sw.stick.maxScenes}, 2.5-6 s, never the first beat, only when a small story moment cannot be shown as a real photo; otherwise use none. This reel is photo-first. Write "stickBrief" (2-3 sentences for the animator) if you use one, else an empty string.`
      : 'Write "stickBrief" as an empty string.',
    !sw.stick.hook && sw.broll.on ? '- PHOTO-FIRST REEL: apart from the short talking beats, the whole reel is realistic photos (broll). Open on the strongest, most scroll-stopping photo of the reel.' : '',
    own.length ? [
      `- own: the creator's OWN real clips and photos (real footage beats any AI picture, so they matter most). Use EVERY item below at least once${own.some((m) => m.kind === 'video') ? '; a video longer than 8 s may be used twice (different clipStart)' : ''}; photos once. Set "ownId" to the item id. When an item has a NOTE, place it exactly where the note says (on the words it names); without a note, put it on the line it shows best.`,
      '  A photo beat: 1.5-3.5 s, mode full | card | blur like a broll picture. A video beat: 1.5-6 s and never longer than the clip from clipStart; mode "full" (the layout is automatic; its sound is muted under the voice-over). "clipStart" = seconds into the clip to start from (0 unless the note names a moment). For own beats prompt "" and look "none".',
      ...own.map((m) => `  ${m.id}: ${m.kind}${m.kind === 'video' && m.seconds ? `, ${m.seconds.toFixed(1)} s long` : ''}${m.width && m.height ? `, ${m.width > m.height * 1.1 ? 'landscape' : m.height > m.width * 1.1 ? 'portrait' : 'square'}` : ''}, file "${m.name}". NOTE: ${m.note.trim() || '(none: you decide where)'}`),
    ].join('\n') : '',
    'RULES:',
    '- Beats run back to back: each beat starts at its startWordId and lasts until the next beat starts; the last beat runs to the end. The FIRST beat must start at the first word.',
    '- Edit fast, like a top creator reel: change the picture every 1.5-3 s (stick may run up to 6 s); graphics and punch-ins are added later inside each beat. The opening beat must stop the scroll (the stick hook when stick is on, else a strong picture; never the face).',
    '- startWordId must be copied exactly from the transcript.',
    '- For every beat that is not "own" set ownId to "" and clipStart to 0.',
    sw.talking.on && !sw.talking.real ? '- "mood" on each talking beat: the expression the face should have for that line, the way the creator would look saying it: "calm" (plain explaining, the default), "smile" (warm, friendly, reassuring, a greeting or the call to action), "serious" (a firm fact, a warning, a rule), "concerned" (a problem, pain, a worry the viewer has), "excited" (good news, a result, something easy or surprising). Every other beat: "none".' : '- "mood": always "none".',
    '- For stick beats and full-screen talking beats set mode to "none", prompt to "" and look to "none". Split talking beats and broll beats set look to photo or screenshot. "why" = a few words on why this visual fits.',
    options.notes ? `CREATOR NOTES:\n${options.notes}` : '',
    `ART DIRECTION FOR PICTURES: ${options.artDirection}`,
    `TRANSCRIPT (wordId@seconds:text):\n${lines}`,
  ].filter(Boolean).join('\n');
}

/** Beats -> timed segments, and the rule breaks the director must fix. */
export function timeHybridBeats(beats: HybridBeat[], words: Word[], duration: number, switches: HybridSwitches) {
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
    return { id: `seg-${String(i + 1).padStart(2, '0')}`, kind: beat.kind, ...mood, mode: beat.kind === 'broll' ? beat.mode : split ? 'split' : undefined, prompt: beat.kind === 'broll' || split ? beat.prompt?.trim() : undefined, ...(beat.kind === 'broll' || split ? { look: beat.look === 'screenshot' ? 'screenshot' as const : 'photo' as const } : {}), ...(split && beat.label?.trim() ? { label: beat.label.trim().toUpperCase().slice(0, 22) } : {}), start, end };
  });
  spreadBrollModes(segments, switches.broll.modes, switches.broll.cardShare);
  const sw = switches; const tol = 0.45;
  for (const seg of segments) {
    const len = seg.end - seg.start; const at = `${seg.id} (${seg.kind}, ${seg.start.toFixed(1)}-${seg.end.toFixed(1)} s)`;
    if (seg.kind === 'talking' && !sw.talking.on || seg.kind === 'broll' && !sw.broll.on || seg.kind === 'stick' && !sw.stick.on) errors.push(`${at}: ${seg.kind} is switched off`);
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
    if (!uses) errors.push(`${item.id} (the creator's own ${item.kind}) is not used: use it${item.note.trim() ? ` where the note says: ${item.note.trim()}` : ''}`);
    else if (uses > (item.kind === 'video' && (item.seconds ?? 0) > 8 ? 2 : 1)) errors.push(`${item.id} is used ${uses} times, too many`);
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
    faces.slice(0, -1).forEach((seg) => { if (seg.mode !== 'split') errors.push(`${seg.id}: talking beats before the last one must be mode "split" with a picture prompt`); });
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
    if (used >= target || run(i) >= maxRun) seg.mode = 'full'; else used++;
  });
  // Too few cards: turn full pictures into cards, spread evenly (never the opening beat, no long runs).
  const runAfter = (i: number) => { let n = 0; for (let j = i + 1; j < segments.length && isCard(segments[j]); j++) n++; return n; };
  const free = segments.map((seg, i) => ({ seg, i })).filter(({ seg, i }) => i > 0 && seg.kind === 'broll' && seg.mode === 'full');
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

/** The director: one AI call, plus up to 3 repair passes when it breaks the owner's limits. */
export async function planHybridReel(options: {
  textConfig: TextModelConfig; choice: TextModelChoice; workDir: string; words: Word[]; duration: number;
  switches: HybridSwitches; artDirection: string; field: string; notes?: string; onLine?: (line: string) => void;
}): Promise<HybridPlan> {
  const base = buildDirectorPrompt(options);
  let prompt = base; let last: { beats: HybridBeat[]; stickBrief: string; segments: HybridSegment[]; errors: string[] } | undefined;
  for (let attempt = 0; attempt < 4; attempt++) {
    const raw = await generateStructuredText({ choice: options.choice, config: options.textConfig, workDir: options.workDir, prompt, schema: SCHEMA, outputName: 'hybrid-plan' }) as { beats?: HybridBeat[]; stickBrief?: string };
    const beats = (Array.isArray(raw?.beats) ? raw.beats : []).map((beat) => ({ ...beat, mode: beat.mode && beat.mode !== ('none' as string) ? beat.mode : undefined }));
    const { segments, errors } = timeHybridBeats(beats, options.words, options.duration, options.switches);
    last = { beats, stickBrief: String(raw?.stickBrief ?? ''), segments, errors };
    if (!errors.length && segments.length) break;
    options.onLine?.(`director pass ${attempt + 1}: ${errors.length} problems, fixing…`);
    prompt = `${base}\n\nYOUR PREVIOUS PLAN BROKE THESE RULES, fix every one and return the whole plan again:\n- ${errors.slice(0, 20).join('\n- ')}\n\nPREVIOUS PLAN:\n${JSON.stringify({ beats, stickBrief: raw?.stickBrief ?? '' })}`;
  }
  if (!last || !last.segments.length) throw new Error('The director returned no plan.');
  if (last.errors.length) options.onLine?.(`director: kept the plan with ${last.errors.length} small problems: ${last.errors.slice(0, 3).join('; ')}`);
  const plan: HybridPlan = { beats: last.beats, segments: last.segments, stickBrief: options.switches.stick.on ? last.stickBrief : undefined };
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
