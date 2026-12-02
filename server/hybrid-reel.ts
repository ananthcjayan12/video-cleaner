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
  talking: { on: boolean; count: number; minSec: number; maxSec: number; notBeforeSec: number; look: string };
  broll: { on: boolean; modes: HybridBrollMode[] };
  stick: { on: boolean; maxScenes: number };
};

/** The owner's defaults: the face only 4 short times, never at the very start (so viewers don't spot the AI). */
export const DEFAULT_HYBRID: HybridSwitches = {
  talking: { on: true, count: 4, minSec: 1.5, maxSec: 2.6, notBeforeSec: 3, look: 'ananthu-studio-v4.png' },
  broll: { on: true, modes: ['full', 'blur', 'card'] },
  stick: { on: true, maxScenes: 3 },
};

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
      maxSec: num(t.maxSec, d.talking.maxSec, 1.2, 8), notBeforeSec: num(t.notBeforeSec, d.talking.notBeforeSec, 0, 20), look },
    broll: { on: b.on !== undefined ? Boolean(b.on) : d.broll.on, modes: modes.length ? modes : d.broll.modes },
    stick: { on: s.on !== undefined ? Boolean(s.on) : d.stick.on, maxScenes: Math.round(num(s.maxScenes, d.stick.maxScenes, 0, 12)) },
  };
  if (switches.talking.maxSec < switches.talking.minSec) switches.talking.maxSec = switches.talking.minSec;
  if (!switches.broll.on && !switches.stick.on && !switches.talking.on) switches.broll.on = true; // something has to fill the screen
  return switches;
}

export type HybridKind = 'talking' | 'broll' | 'stick';
export type HybridBeat = { startWordId: string; kind: HybridKind; mode?: HybridBrollMode | 'split'; prompt?: string; why?: string };
/** mode: B-roll layout, or 'split' for a talking beat shown as picture on top + face below (picture = that picture). */
export type HybridSegment = { id: string; kind: HybridKind; mode?: HybridBrollMode | 'split'; prompt?: string; start: number; end: number; file?: string; picture?: string };
export type HybridPlan = { beats: HybridBeat[]; segments: HybridSegment[]; stickBrief?: string };

const S = { type: 'string' } as const;
const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['beats', 'stickBrief'],
  properties: {
    stickBrief: S,
    beats: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['startWordId', 'kind', 'mode', 'prompt', 'why'],
      properties: { startWordId: S, kind: { type: 'string', enum: ['talking', 'broll', 'stick'] }, mode: { type: 'string', enum: ['full', 'blur', 'card', 'split', 'none'] }, prompt: S, why: S } } },
  },
};

function buildDirectorPrompt(options: { words: Word[]; duration: number; switches: HybridSwitches; artDirection: string; field: string; notes?: string }) {
  const { switches: sw } = options;
  const allowed = [sw.talking.on && 'talking', sw.broll.on && 'broll', sw.stick.on && 'stick'].filter(Boolean).join(', ');
  const lines = options.words.map((word) => `${word.id}@${word.start.toFixed(2)}:${word.text}`).join(' ');
  return [
    'You are the director of a short vertical (9:16) Instagram reel. The voice-over is finished; you decide what the viewer SEES at every moment.',
    `Field: ${options.field}. Total length: ${options.duration.toFixed(1)} s.`,
    `Visual kinds you may use: ${allowed}. Use nothing else.`,
    sw.talking.on ? `- talking: the creator's own face talking to camera (it is an AI twin, so keep it short so nobody notices). EXACTLY ${sw.talking.count} talking beats, each ${sw.talking.minSec}-${sw.talking.maxSec} s long, spread across the reel at intervals, NONE before ${sw.talking.notBeforeSec} s, never two in a row. Put them on punchy personal lines (a confession, a twist, a direct question, the call to action), not on lists or facts. mode "none" = the face full screen; mode "split" = a picture on the top half and the face on the bottom half (write that picture's prompt), which hides the AI face better: use split for 1-2 of the talking beats.` : '',
    sw.broll.on ? `- broll: one AI picture that SHOWS exactly what is being said. mode = ${sw.broll.modes.join(' | ')} (full = full screen photo; blur and card = the photo on a white-edged card in the middle, over the creator's face video blurred behind it). Mix the modes. 1.5-3.5 s each. Write "prompt": a photorealistic picture description in English (who, what, where, light, camera angle), Indian people and places, no text, no logos, no brand names, vertical 9:16.` : '',
    sw.stick.on ? `- stick: an animated stick-figure explainer scene with the creator's cartoon head (good for a small story moment, a process, an owner juggling tasks, a before/after). The FIRST beat is ALWAYS a stick beat: the hook (owner rule), 2.5-6 s, an eye-catching moment that stops the scroll. Besides that opening hook, at most ${sw.stick.maxScenes} more stick beats, 2.5-6 s each. Also write "stickBrief": 2-3 sentences telling the stick-figure animator the story and the scenes you want, starting with the opening hook scene.` : 'Write "stickBrief" as an empty string.',
    'RULES:',
    '- Beats run back to back: each beat starts at its startWordId and lasts until the next beat starts; the last beat runs to the end. The FIRST beat must start at the first word.',
    '- Edit fast, like a top creator reel: change the picture every 1.5-3 s (stick may run up to 6 s); graphics and punch-ins are added later inside each beat. The opening beat must stop the scroll (the stick hook when stick is on, else a strong picture; never the face).',
    '- startWordId must be copied exactly from the transcript.',
    '- For stick beats and full-screen talking beats set mode to "none" and prompt to "". "why" = a few words on why this visual fits.',
    options.notes ? `CREATOR NOTES:\n${options.notes}` : '',
    `ART DIRECTION FOR PICTURES: ${options.artDirection}`,
    `TRANSCRIPT (wordId@seconds:text):\n${lines}`,
  ].filter(Boolean).join('\n');
}

/** Beats -> timed segments, and the rule breaks the director must fix. */
export function timeHybridBeats(beats: HybridBeat[], words: Word[], duration: number, switches: HybridSwitches) {
  const index = new Map(words.map((word, i) => [word.id, i]));
  const errors: string[] = [];
  const known = beats.filter((beat) => { if (!index.has(beat.startWordId)) { errors.push(`unknown startWordId ${beat.startWordId}`); return false; } return true; })
    .sort((a, b) => index.get(a.startWordId)! - index.get(b.startWordId)!);
  const unique = known.filter((beat, i) => i === 0 || beat.startWordId !== known[i - 1].startWordId);
  if (unique.length && index.get(unique[0].startWordId) !== 0) { errors.push('the first beat must start at the first word'); unique[0] = { ...unique[0], startWordId: words[0].id }; }
  const segments: HybridSegment[] = unique.map((beat, i) => {
    const start = i === 0 ? 0 : words[index.get(beat.startWordId)!].start;
    const end = i + 1 < unique.length ? words[index.get(unique[i + 1].startWordId)!].start : duration;
    const split = beat.kind === 'talking' && beat.mode === 'split' && Boolean(beat.prompt?.trim());
    return { id: `seg-${String(i + 1).padStart(2, '0')}`, kind: beat.kind, mode: beat.kind === 'broll' ? beat.mode : split ? 'split' : undefined, prompt: beat.kind === 'broll' || split ? beat.prompt?.trim() : undefined, start, end };
  });
  const sw = switches; const tol = 0.45;
  for (const seg of segments) {
    const len = seg.end - seg.start; const at = `${seg.id} (${seg.kind}, ${seg.start.toFixed(1)}-${seg.end.toFixed(1)} s)`;
    if (seg.kind === 'talking' && !sw.talking.on || seg.kind === 'broll' && !sw.broll.on || seg.kind === 'stick' && !sw.stick.on) errors.push(`${at}: ${seg.kind} is switched off`);
    if (seg.kind === 'talking') {
      if (len < sw.talking.minSec - tol || len > sw.talking.maxSec + tol) errors.push(`${at}: talking must be ${sw.talking.minSec}-${sw.talking.maxSec} s, it is ${len.toFixed(1)} s`);
      if (seg.start < sw.talking.notBeforeSec) errors.push(`${at}: no talking before ${sw.talking.notBeforeSec} s`);
    }
    if (seg.kind === 'broll') {
      if (!seg.prompt) errors.push(`${at}: broll needs a picture prompt`);
      if (!seg.mode || !sw.broll.modes.includes(seg.mode as HybridBrollMode)) errors.push(`${at}: broll mode must be one of ${sw.broll.modes.join(', ')}`);
      if (len > 4.1) errors.push(`${at}: broll is ${len.toFixed(1)} s, split it (max 3.5 s)`);
    }
    if (seg.kind === 'stick' && len > 6.6) errors.push(`${at}: stick is ${len.toFixed(1)} s, max 6 s`);
  }
  segments.forEach((seg, i) => { if (i && seg.kind === 'talking' && segments[i - 1].kind === 'talking') errors.push(`${seg.id}: two talking beats in a row`); });
  const talking = segments.filter((seg) => seg.kind === 'talking').length;
  if (sw.talking.on && talking !== sw.talking.count) errors.push(`use exactly ${sw.talking.count} talking beats (now ${talking})`);
  // owner, 2026-12-02: "always add stick animation as first scene as a hook"; the hook is on top of the stick limit
  const hook = sw.stick.on && segments[0]?.kind === 'stick';
  if (sw.stick.on && segments.length && !hook) errors.push(`${segments[0].id}: the first beat must be a stick beat (the hook)`);
  const stick = segments.filter((seg) => seg.kind === 'stick').length - (hook ? 1 : 0);
  if (stick > sw.stick.maxScenes) errors.push(`at most ${sw.stick.maxScenes} stick beats after the opening hook (now ${stick})`);
  return { segments, errors };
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
