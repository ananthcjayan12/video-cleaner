import { promises as fs } from 'node:fs';
import path from 'node:path';
import { generateStructuredText, type TextModelChoice, type TextModelConfig } from './text-models.js';
import type { AutoStageId } from './auto-reel.js';

/**
 * "Tell us what to change" (owner, 2026-12-04): after a reel is finished the creator writes (or says) what they think of
 * it. One AI call maps that comment onto the cheapest fix the app already knows how to do: remake single scenes (a new
 * picture, a new animation, picture only, remove, put back) and/or run the reel again from the LATEST step that can make
 * the change (effects & captions, cover & caption, the cut, new pictures, new cartoon moments). The comment itself is
 * added to the reel's director notes, so every planner that runs again follows it. The plan is shown first; nothing
 * is remade until the creator taps Apply.
 */
export type FeedbackSceneAction = 'animate' | 'picture' | 'still' | 'remove' | 'restore' | 'photo';
/** "photo" (feedback only): a cartoon clip becomes a real B-roll picture on the same words. */
export const feedbackActions = (scene: FeedbackScene): FeedbackSceneAction[] => scene.kind === 'cartoon' && scene.state !== 'removed' ? [...scene.actions, 'photo'] : scene.actions;
export type FeedbackScene = { id: string; kind: 'cartoon' | 'stick' | 'picture'; start?: number; end?: number; line: string; state: string; actions: FeedbackSceneAction[]; shows?: string };
export type FeedbackChange = { sceneId: string; action: FeedbackSceneAction; note: string };
export type FeedbackPlan = { comment: string; summary: string; scenes: FeedbackChange[]; from?: AutoStageId; fromNote?: string; cannot?: string; createdAt: number };

/** Steps a comment may send the reel back to, latest (cheapest) first, with what each one remakes. */
export const FEEDBACK_STEPS: Array<[AutoStageId, string]> = [
  ['package', 'only the cover picture and the post caption'],
  ['motion', 'the on-screen titles, hook text, punch words, checklists, sound effects and the captions (same cut, same pictures, same cartoons)'],
  ['cutaways', 'fits the cartoon clips again and makes any that are missing (after scene changes it runs anyway)'],
  ['edit', 'the cut of the talk (zoom, jump cuts, pauses, voice level) and everything after it; same pictures and cartoons'],
  ['montage', 'a voice-over reel only: Gemini edits her clips onto her voice again (which clip and which seconds on which words; follows the comment); everything after it is made again'],
  ['broll-plan', 'plans and makes ALL B-roll pictures again (costly: use only when many pictures or the picture plan as a whole is wrong, or a picture must be ADDED on a line that has none)'],
  ['hybrid-make', 'remakes the face, pictures and stick parts of a hybrid reel with the same plan'],
  ['hybrid-plan', 'plans the hybrid reel again from scratch (costly)'],
  ['cutaway-plan', 'picks new cartoon moments and makes every cartoon clip again (most costly: Flow credits; use when the comment is about WHERE animation goes or that there is too much/too little animation)'],
];

const S = { type: 'string' } as const;
const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['summary', 'scenes', 'from', 'fromNote', 'cannot'],
  properties: {
    summary: S,
    scenes: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['sceneId', 'action', 'note'],
      properties: { sceneId: S, action: { type: 'string', enum: ['animate', 'picture', 'still', 'remove', 'restore', 'photo'] }, note: S } } },
    from: { type: 'string', enum: ['', ...FEEDBACK_STEPS.map(([id]) => id)] },
    fromNote: S,
    cannot: S,
  },
};

const clock = (t?: number) => t === undefined ? 'removed' : `${t.toFixed(1)} s`;

export function buildFeedbackPrompt(options: { comment: string; scenes: FeedbackScene[]; words: Array<{ text: string; start: number; end: number }>; steps: AutoStageId[]; hook?: string; titles?: string[]; directorNotes?: string }) {
  const lines: string[] = []; let line: string[] = []; let lineStart = 0;
  for (const word of options.words) { // the talk in ~3 s lines with times, so "the hook" or "when she says X" can be found
    if (!line.length) lineStart = word.start;
    line.push(word.text);
    if (word.end - lineStart > 3 || /[.?!]$/.test(word.text)) { lines.push(`${lineStart.toFixed(1)} s: ${line.join(' ')}`); line = []; }
  }
  if (line.length) lines.push(`${lineStart.toFixed(1)} s: ${line.join(' ')}`);
  const steps = FEEDBACK_STEPS.filter(([id]) => options.steps.includes(id));
  return [
    'A finished Instagram reel (a doctor or creator talking to camera, with B-roll pictures and cartoon cut-aways) was watched by its creator. Turn their comment into the SMALLEST set of edits that does exactly what they ask, so only that part is made again, never the whole reel.',
    `THE CREATOR'S COMMENT (any language; follow it exactly):\n${options.comment}`,
    options.directorNotes ? `What they told the director before the reel was made (still applies):\n${options.directorNotes}` : '',
    'HOW TO FIX THINGS, cheapest first:',
    '1. "scenes": change single scenes from the list below. action "picture" = a new picture for that scene (cartoon or B-roll; write in "note" exactly what the new picture must show, in English, concrete: subject, the exact condition as it really looks, style, what to avoid); "animate" = animate that cartoon again (same picture) or remake the stick scenes; "still" = keep the cartoon\'s picture but no animation; "remove" = take the scene out (her face shows there instead); "restore" = put a removed scene back. Only use actions listed for that scene.',
    '   action "photo" (cartoon scenes only) = replace the cartoon with a REAL B-roll picture on the same words (when they want a real picture / the real condition instead of animation); the note describes that real picture.',
    '2. "from": run the reel again from ONE step, only when no scene action can do it. Pick the LATEST step that can make the change (later = cheaper). Leave it "" when scene actions are enough. Steps of this reel:',
    ...steps.map(([id, what]) => `   - ${id}: ${what}`),
    '   Text on screen, hook title, captions, sound effects → motion. Cover or post caption → package. Adding a picture on a line that has none → broll-plan. Where animation goes / how much animation → cutaway-plan.',
    '   "fromNote": the instruction for the planners of that step, in English, specific (which line, what to show or not show). The creator\'s comment is passed on too.',
    '3. "cannot": anything in the comment the app cannot do this way (e.g. re-recording her voice, changing what she says, the speed (there are Speed buttons for that), cutting words out ("Redo a step → Change what stays" does that)). "" when everything can be done.',
    '"summary": 1-3 short plain-English sentences for the creator: what will be remade and what stays the same.',
    'SCENES OF THE REEL (id · kind · time on the reel · what she says then · what it shows · allowed actions):',
    ...options.scenes.map((s) => `- ${s.id} · ${s.kind}${s.state === 'still' ? ' (picture only)' : ''} · ${clock(s.start)}${s.end !== undefined ? `-${s.end.toFixed(1)} s` : ''} · "${s.line.slice(0, 160)}"${s.shows ? ` · shows: ${s.shows.slice(0, 220)}` : ''} · [${feedbackActions(s).join(', ')}]`),
    options.scenes.length ? '' : '(this reel has no scenes)',
    options.hook || options.titles?.length ? `ON-SCREEN TEXT NOW: ${[options.hook ? `hook "${options.hook}"` : '', ...(options.titles ?? []).map((t) => `"${t}"`)].filter(Boolean).join(', ')}` : '',
    `THE TALK (time on the reel: words):\n${lines.join('\n')}`,
  ].filter(Boolean).join('\n');
}

/** Keep only edits the reel can do; a planning step that remakes a kind of scene makes single changes to that kind pointless. */
export function cleanFeedbackPlan(raw: { summary?: unknown; scenes?: unknown; from?: unknown; fromNote?: unknown; cannot?: unknown } | null | undefined, comment: string, scenes: FeedbackScene[], steps: AutoStageId[]): FeedbackPlan {
  const byId = new Map(scenes.map((s) => [s.id, s]));
  const allowed = FEEDBACK_STEPS.map(([id]) => id);
  const from = typeof raw?.from === 'string' && allowed.includes(raw.from as AutoStageId) && steps.includes(raw.from as AutoStageId) ? raw.from as AutoStageId : undefined;
  const seen = new Set<string>(); const changes: FeedbackChange[] = [];
  for (const item of Array.isArray(raw?.scenes) ? raw.scenes as Array<Record<string, unknown>> : []) {
    const scene = byId.get(String(item?.sceneId ?? '')); const action = String(item?.action ?? '') as FeedbackSceneAction;
    if (!scene || seen.has(scene.id) || !feedbackActions(scene).includes(action)) continue;
    if (from === 'broll-plan' && (scene.kind === 'picture' || action === 'photo')) continue; // every picture is planned again anyway
    if ((from === 'cutaway-plan' || from === 'hybrid-plan') && scene.kind !== 'picture') continue; // every cartoon moment is picked again
    seen.add(scene.id); changes.push({ sceneId: scene.id, action, note: String(item?.note ?? '').trim().slice(0, 600) });
  }
  const text = (value: unknown, max: number) => typeof value === 'string' ? value.trim().slice(0, max) : '';
  return { comment, summary: text(raw?.summary, 600) || 'Nothing to change.', scenes: changes, ...(from ? { from, fromNote: text(raw?.fromNote, 1200) } : {}),
    ...(text(raw?.cannot, 600) ? { cannot: text(raw?.cannot, 600) } : {}), createdAt: Date.now() };
}

export async function planFeedback(options: { textConfig: TextModelConfig; choice: TextModelChoice; workDir: string; comment: string; scenes: FeedbackScene[];
  words: Array<{ text: string; start: number; end: number }>; steps: AutoStageId[]; hook?: string; titles?: string[]; directorNotes?: string }) {
  const prompt = buildFeedbackPrompt(options);
  const raw = await generateStructuredText({ choice: options.choice, config: options.textConfig, workDir: options.workDir, prompt, schema: SCHEMA, outputName: 'reel-feedback' }) as Parameters<typeof cleanFeedbackPlan>[0];
  const plan = cleanFeedbackPlan(raw, options.comment, options.scenes, options.steps);
  await fs.writeFile(feedbackFile(options.workDir), JSON.stringify(plan, null, 2));
  return plan;
}

export const feedbackFile = (workDir: string) => path.join(workDir, 'auto', 'feedback-plan.json');
export async function loadFeedbackPlan(workDir: string) {
  return fs.readFile(feedbackFile(workDir), 'utf8').then((text) => JSON.parse(text) as FeedbackPlan).catch(() => null);
}

/** The comment as a director note, so the planners that run again follow it (kept under the 3000-character cap). */
export function withFeedbackNote(notes: string, plan: FeedbackPlan) {
  const add = `After watching the reel, the creator asked: ${plan.comment}${plan.fromNote ? `\nWhat to do: ${plan.fromNote}` : ''}`;
  const joined = notes.trim() ? `${notes.trim()}\n\n${add}` : add;
  return joined.length <= 3000 ? joined : joined.slice(joined.length - 3000);
}
