import { MOTION_SOUNDS } from './motion-sfx.js';
import { cleanMusicPlan, MUSIC_SCHEMA, musicPrompt } from './music-director.js';
import {
  STICK_THEMES,
  stickEnergies,
  stickEnters,
  stickFaces,
  stickPoses,
  stickSides,
  stickTemplates,
  validateStickDraft,
  type StickDraft,
  type StickSceneV2,
} from './stick-reel.js';
import type { Niche } from './ideas.js';
import type { Word } from './project-store.js';
import { generateStructuredText, type TextModelChoice, type TextModelConfig } from './text-models.js';

/** Owner, 2026-12-11 (Doctor Files): an AI picture never stands in for a real person, clinic or page the reel names. */
const REAL_PEOPLE_PICTURES = '  REAL PEOPLE: no picture is ever meant to show a real, named person or institution the narration talks about (a doctor the reel features, their clinic, their profile or reel): a made-up doctor, clinic name or profile is a lie. On those lines use the creator\'s own picture of them when the notes give one, else a picture with no people and no names (or none). Places (a town, Kerala) are fine. Every picture shows anonymous people only, with no names, @handles, profiles, clinic names or sign boards.';

const CURATED_SFX_IDS = [
  'whoosh-transitions-simple-whoosh-1',
  'whoosh-transitions-fast-whoosh',
  'whoosh-transitions-swish-1',
  'whoosh-transitions-swoosh-fast-with-thud',
  'ui-pop-sound',
  'ui-chime',
  'ui-success',
  'ui-notification-1',
  'ui-button-pressed',
  'ui-swipe',
  'impacts-impact-hit-2',
  'impacts-impact-hit-3',
  'impacts-deep-hit-2',
  'camera-fx-camera-6',
  'buildups-dramatic-buildup-reveal',
  'risers-riser-1',
].filter(id => MOTION_SOUNDS.some(s => s.id === id));

/**
 * Codex (OpenAI strict structured output) demands that every object lists all of its properties in `required`.
 * Keep the readable schema above with optional fields, and derive the strict one: every key becomes required and
 * the formerly optional ones accept null. `dropNulls` turns those nulls back into missing fields.
 */
function strictSchema(node: any): any {
  if (Array.isArray(node)) return node.map(strictSchema);
  if (!node || typeof node !== 'object') return node;
  const out: any = Object.fromEntries(Object.entries(node).map(([key, value]) => [key, strictSchema(value)]));
  if (out.type === 'object' && out.properties) {
    const required = new Set<string>(Array.isArray(node.required) ? node.required : []);
    for (const [key, value] of Object.entries<any>(out.properties)) {
      if (required.has(key)) continue;
      const nullable: any = { ...value, type: [value.type, 'null'] };
      if (Array.isArray(value.enum)) nullable.enum = [...value.enum, null];
      out.properties[key] = nullable;
    }
    out.required = Object.keys(out.properties);
  }
  return out;
}
export function dropNulls(value: any): any {
  if (Array.isArray(value)) return value.map(dropNulls);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== null).map(([key, item]) => [key, dropNulls(item)]));
}

const LOOSE_PLANNER_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['badge', 'marquee', 'themeId', 'scenes', 'notes', 'tracker', 'cast', 'setPrompt', 'photoPrompts', 'music'],
  properties: {
    music: MUSIC_SCHEMA,
    tracker: { type: 'array', minItems: 3, maxItems: 3, items: { type: 'string' } },
    cast: { type: 'array', maxItems: 3, items: { type: 'object', additionalProperties: false, required: ['id', 'label'], properties: { id: { type: 'string' }, label: { type: 'string' } } } },
    setPrompt: { type: 'string' },
    photoPrompts: { type: 'array', minItems: 6, maxItems: 6, items: { type: 'object', additionalProperties: false, required: ['kind', 'prompt'], properties: { kind: { type: 'string', enum: ['photo', 'screenshot', 'article'] }, prompt: { type: 'string' } } } },
    badge: { type: 'string' },
    marquee: { type: 'string' },
    themeId: { type: 'string', enum: STICK_THEMES.map(t => t.id) },
    notes: { type: 'array', items: { type: 'string' } },
    scenes: {
      type: 'array',
      minItems: 1,
      maxItems: 40,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['startWordId', 'headline', 'note', 'template', 'data', 'side', 'enter', 'pose', 'face', 'energy'],
        properties: {
          startWordId: { type: 'string' },
          headline: { type: 'string' },
          note: { type: 'string' },
          template: { type: 'string', enum: [...stickTemplates] },
          side: { type: 'string', enum: [...stickSides] },
          enter: { type: 'string', enum: [...stickEnters] },
          pose: { type: 'string', enum: [...stickPoses] },
          face: { type: 'string', enum: [...stickFaces] },
          energy: { type: 'string', enum: [...stickEnergies] },
          sfx: { type: 'string' },
          sfxQuery: { type: 'string' },
          chapter: { type: 'integer' },
          camera: { type: 'number' },
          photo: { type: 'integer' },
          punchText: { type: 'object', additionalProperties: false, required: ['text', 'wordId'], properties: { text: { type: 'string' }, wordId: { type: 'string' } } },
          myBubble: { type: 'object', additionalProperties: false, required: ['text', 'wordId'], properties: { text: { type: 'string' }, wordId: { type: 'string' } } },
          actors: {
            type: 'array', maxItems: 3,
            items: { type: 'object', additionalProperties: false, required: ['castId', 'pose'], properties: {
              castId: { type: 'string' }, pose: { type: 'string', enum: [...stickPoses] },
              bubble: { type: 'object', additionalProperties: false, required: ['text', 'wordId'], properties: { text: { type: 'string' }, wordId: { type: 'string' } } },
            } },
          },
          data: {
            type: 'object',
            additionalProperties: false,
            properties: {
              title: { type: 'string' },
              subtitle: { type: 'string' },
              icon: { type: 'string' },
              badge: { type: 'string' },
              from: { type: 'string' },
              to: { type: 'string' },
              prompt: { type: 'string' },
              button: { type: 'string' },
              doneLabel: { type: 'string' },
              leftTitle: { type: 'string' },
              rightTitle: { type: 'string' },
              leftItems: { type: 'array', items: { type: 'string' } },
              rightItems: { type: 'array', items: { type: 'string' } },
              items: { type: 'array', items: { type: 'string' } },
              rows: { type: 'array', items: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 2 } },
              messages: {
                type: 'array',
                items: {
                  type: 'object',
                  additionalProperties: false,
                  required: ['sender', 'text'],
                  properties: {
                    sender: { type: 'string', enum: ['them', 'me'] },
                    text: { type: 'string' },
                  },
                },
              },
            },
          },
          beats: {
            type: 'array',
            maxItems: 3,
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['wordId'],
              properties: {
                wordId: { type: 'string' },
                pose: { type: 'string', enum: [...stickPoses] },
                face: { type: 'string', enum: [...stickFaces] },
                sfx: { type: 'string' },
                sfxQuery: { type: 'string' },
                punch: { type: 'boolean' },
              },
            },
          },
        },
      },
    },
  },
};
export const PLANNER_SCHEMA = strictSchema(LOOSE_PLANNER_SCHEMA);

function formatTranscript(words: Word[]) {
  const lines: string[] = [];
  let line: string[] = [];
  let lineStart = 0;
  let lastEnd = -1;
  let lastText = '';
  const flush = () => {
    if (line.length) lines.push(`[${lineStart.toFixed(1)}s] ${line.join(' ')}`);
    line = [];
  };
  for (const word of words) {
    const gap = lastEnd < 0 ? 0 : word.start - lastEnd;
    if (line.length && (gap >= 0.45 || /[.!?…।]$/.test(lastText) || line.length >= 14)) flush();
    if (!line.length) lineStart = word.start;
    line.push(`${word.id}:${word.text}`);
    lastEnd = word.end;
    lastText = word.text;
  }
  flush();
  return lines.join('\n');
}

export function buildDirectorPrompt(words: Word[], duration: number, brief?: string, themeId?: string, niche?: Niche) {
  const isBusiness = niche === 'business-ai';
  const targetScenes = Math.max(5, Math.min(28, Math.round(duration / 3.2)));
  return [
    'You are the creative director & motion choreographer for a punchy vertical (9:16) stick-figure explainer reel.',
    'The speaker is represented by an expressive cutout head on a dynamic 2D stick-figure body, acting the story out with other plain stick characters.',
    'Read the timestamped narration (which may be English, Malayalam, or Manglish) and design a dynamic, visually varied storyboard.',
    '',
    `TARGET PACING: Plan roughly ${targetScenes} scenes across ${duration.toFixed(1)} seconds (every 2.5–4.5 seconds, cutting on natural narrative beats — never mid-phrase).`,
    brief ? `CREATIVE BRIEF / NOTES: ${brief}` : '',
    themeId ? `PREFERRED THEME: ${themeId}` : `THEMES: ${STICK_THEMES.map(t => `${t.id} (${t.label})`).join(', ')}. Pick the best fit.`,
    '',
    'STAGE TEMPLATES (vary them — never use the same template 3 times in a row):',
    '- key_idea: { icon, title, subtitle } — bold punchy takeaway with animated progress underline.',
    '- hero_icon: { icon, title, subtitle, badge } — big centered symbol/emoji hero card.',
    '- metric: { title, badge, from, to, rows: [[label, value], ...] } — animated before→after stat or counter with 2–3 rows.',
    '- checklist: { title, items: ["...", ...] } — 3–4 items ticking off sequentially.',
    '- compare: { leftTitle, rightTitle, leftItems: [...], rightItems: [...] } — Before vs After / Myth vs Reality split.',
    '- flow: { title, items: ["Step A", "Step B", "Step C"] } — 2–4 connected pipeline boxes with animated arrows.',
    '- prompt_box: { title, prompt, badge } — typewriter terminal / AI prompt card.',
    '- chat_bubble: { title, messages: [{ sender: "them"|"me", text }] } — 2–3 quick back-and-forth messages.',
    '- steps: { title, items: ["...", ...] } — numbered 1-2-3 guide.',
    '- cta_click: { title, subtitle, button, doneLabel } — interactive cursor click CTA (use for final call-to-action).',
    '',
    'CINEMATIC LOOK (this reel is a short film, not slides):',
    isBusiness
      ? '- The figures stand inside ONE photo-real set that the camera glides across. Write setPrompt: a photorealistic, empty Kerala SME business or tech studio location that fits the topic (e.g. a modern Kerala retail shop counter, office workspace, warehouse aisle or dark-slate tech studio), described as a real photograph of a real Indian place (Kerala when the reel is in Malayalam): natural light, real materials, slightly dark and cinematic, wide shot at eye level, lots of empty floor in the lower half, no people, no text, no logos.'
      : '- The figures stand inside ONE photo-real set that the camera glides across. Write setPrompt: a photorealistic, empty location that fits the topic (for dental: e.g. a modern dental clinic reception or treatment room), described as a real photograph of a real Indian place (Kerala when the reel is in Malayalam): natural light, real materials, slightly dark and cinematic, wide shot at eye level, lots of empty floor in the lower half, no people, no text, no logos.',
    '- camera: 0 = left part of the set, 1 = right part. Move it every scene (big moves between chapters, small moves within one).',
    isBusiness
      ? '- tracker: exactly 3 short UPPERCASE chapter labels for the story arc in English (e.g. "PROBLEM", "BUILD", "RESULT"); give every scene its chapter 0, 1 or 2 in order.'
      : '- tracker: exactly 3 short UPPERCASE chapter labels for the story arc in English (e.g. "MYTH", "WHY", "FIX"); give every scene its chapter 0, 1 or 2 in order.',
    isBusiness
      ? '- cast: 0-3 plain stick characters the story needs (id like "founder", label in English UPPERCASE like "FOUNDER", "CUSTOMER", "MANAGER", "AI AGENT"). Put them in scenes via actors (0-2 per scene, most scenes should have at least one) with a pose and, when they speak in the story, a short bubble (<= 7 words, same language as the narration) anchored to the wordId where it should pop.'
      : '- cast: 0-3 plain stick characters the story needs (id like "patient", label in English UPPERCASE like "PATIENT", "RECEPTIONIST", "KID"). Put them in scenes via actors (0-2 per scene, most scenes should have at least one) with a pose and, when they speak in the story, a short bubble (<= 7 words, same language as the narration) anchored to the wordId where it should pop.',
    '- myBubble: an occasional short line the main figure says out loud (<= 7 words), anchored to a wordId.',
    '- punchText: in about half the scenes, a 1-4 word punch box (UPPERCASE English or a number like "6 MONTHS", "NOT NORMAL", "60% → 90%") slammed in exactly on the wordId where it is said. Never a full sentence.',
    '- photoPrompts: exactly 6 pictures that SHOW exactly what the narration says at that moment, so the viewer believes they are real. Each has a kind:',
    '  * photo: a candid real photograph (phone or DSLR look, natural light, real skin texture). People are Indian (in Kerala / South Indian settings when the reel is in Malayalam): Indian faces, skin tones, clothes, homes, clinics, offices, streets. Describe who, what they are doing, where, the light and the camera angle. Landscape framing, subject in the middle.',
    '  * screenshot: a real-looking phone or computer screen capture of exactly what is being talked about: a chat with the actual messages said in the story, a search results page for the exact query, a notifications list, an app or dashboard with the actual numbers, a spreadsheet, a calendar. Write every word that must appear on it (short, English or Manglish in English letters; Indian names, ₹ prices, IST times). When the line names a real tool or app (ElevenLabs, Gemini, Google Flow, Claude, Instagram…), name it and describe its real, latest interface; otherwise a generic app with a made-up name.',
    isBusiness
      ? '  * article: a cropped editorial screenshot: a business report, printed invoice/bill, handwritten stock sheet, WhatsApp broadcast note, or highlighted playbook page. Write the exact headline and lines. Use a made-up business name, never a real company or person.'
      : '  * article: a cropped editorial screenshot: a news article or blog headline with its first lines, a printed report, a handwritten note or doctor\'s note, a highlighted page. Write the exact headline and lines. Use a made-up publication name, never a real newspaper, website or person; the claim must match the narration and follow the health rules.',
    '  Mix the kinds to fit the story (stories about apps, messages or online things need screenshots; facts and news need articles). Use photo (0-5) on the scenes where that picture explains best (about a third of the scenes); other scenes use a stage template, which builds up on screen step by step.',
    REAL_PEOPLE_PICTURES,
    '- Every 1-2 seconds something new should happen: a bubble, a punch box, a beat, a list item. Keep the scene headline short (it shows as a yellow tag).',
    '',
    'STICK-FIGURE CHOREOGRAPHY:',
    `- poses: ${stickPoses.join(', ')}. Poses are ACTIONS: pick the one that acts out what is being said, for the main figure and for every actor. phone_call when calling, texting or waiting for a reply; typing when working at a computer or using an app; facepalm for a mistake or "oops"; thumbs_up for approval or a good result; hands_on_hips for impatience or "seriously?"; think_chin for questions; shrug for problems; arms_crossed for doubt; lean_in for a secret or tip; point_stage/present_both for reveals; celebrate or wave for opener/closer. Change the main figure's pose almost every scene and use beats to change it again mid-scene; never the same pose three scenes in a row.`,
    '- BLOCKING (cinematic): characters stay in the room between scenes and never re-enter. Changing side makes the main figure WALK there; a new actor walks in, an actor you drop walks out. So keep the same actor in consecutive scenes while their part of the story continues, change side only when it means something (moving to a new person or topic), and give actors a different pose each scene so they react (e.g. phone_call → facepalm → thumbs_up).',
    `- faces: ${stickFaces.join(', ')}.`,
    `- side: left, right, or center (vary naturally, don't robotically flip every single cut).`,
    `- enter: slide, pop, or peek (classic look only; in the cinematic look people walk).`,
    `- energy: calm, normal, or hype.`,
    '- beats: attach 0–2 mid-scene beats to exact punchline wordIds to switch pose/face, trigger a micro camera punch (punch: true), and fire a sound effect right on the word.',
    '',
    'SOUND DESIGN:',
    `- For standard UI/transitions/impacts, set sfx to one of: ${CURATED_SFX_IDS.join(', ')}.`,
    '- When a scene calls for a specific real-world foley sound not in that list (e.g. "cash register bell", "mechanical keyboard typing", "camera shutter"), set sfxQuery to a 2–4 word English search phrase for Openverse Freesound AND still set sfx as a safe local fallback.',
    musicPrompt(duration),
    '- Keep headlines crisp (<= 55 chars, in the same language/script as the narration or clean English) and card items concise so nothing wraps awkwardly.',
    isBusiness
      ? '- BUSINESS RULES for every headline, note and card item: keep claims grounded in the spoken workflow; never promise guaranteed profits, instant crores/lakhs, or zero-risk returns.'
      : '- HEALTH RULES for every headline, note and card item: no outcome guarantees and never the words painless, pain-free, best, guaranteed, 100%, permanent or cure; say "may", "can", "often" instead. No patient names or identifiable details.',
    '- Scene 1 MUST start on the first wordId. Every startWordId and beat.wordId MUST come verbatim from the transcript below.',
    '',
    'TRANSCRIPT (wordId:text):',
    formatTranscript(words),
  ].filter(Boolean).join('\n');
}

export async function planStickReelWithAi(options: {
  textConfig: TextModelConfig;
  choice: TextModelChoice;
  workDir: string;
  words: Word[];
  duration: number;
  existing: StickDraft;
  brief?: string;
  themeId?: string;
  niche?: Niche;
  signal?: AbortSignal;
}): Promise<StickDraft> {
  const { words, duration, existing } = options;
  if (!words.length) throw new Error('Transcribe the recording first so the AI Director has word timestamps.');

  const wordById = new Map(words.map(word => [word.id, word]));
  const prompt = buildDirectorPrompt(words, duration, options.brief, options.themeId, options.niche);

  let raw: any = null;
  let lastError = '';
  for (let attempt = 1; attempt <= 2; attempt++) {
    const attemptPrompt = attempt === 1
      ? prompt
      : `${prompt}\n\nPREVIOUS ATTEMPT FAILED (${lastError}). Fix the JSON and ensure every startWordId exists in the transcript and scenes are in strictly increasing chronological order.`;
    try {
      raw = await generateStructuredText({
        config: options.textConfig,
        choice: options.choice,
        workDir: options.workDir,
        prompt: attemptPrompt,
        schema: PLANNER_SCHEMA,
        outputName: 'stick-reel-plan',
        signal: options.signal,
      });
      raw = dropNulls(raw);
    } catch (error) {
      if (options.signal?.aborted) throw new Error('Stopped.');
      lastError = error instanceof Error ? error.message : String(error);
      continue;
    }

    const rawScenes = Array.isArray(raw?.scenes) ? raw.scenes : [];
    const mapped: StickSceneV2[] = [];
    for (let i = 0; i < rawScenes.length; i++) {
      const item = rawScenes[i];
      const anchor = wordById.get(String(item?.startWordId ?? ''));
      const at = i === 0 ? 0 : (anchor ? anchor.start : -1);
      if (at < 0 || at >= duration) continue;
      if (mapped.length && at <= mapped.at(-1)!.at + 0.4) continue;

      const timed = (value: any, sceneAt: number) => {
        if (!value || typeof value.text !== 'string' || !value.text.trim()) return undefined;
        const word = wordById.get(String(value.wordId ?? ''));
        return { text: value.text.trim(), at: word && word.start >= sceneAt ? word.start : sceneAt + 0.6, wordId: word?.id };
      };
      const beats = Array.isArray(item?.beats)
        ? item.beats
          .map((beat: any) => {
            const bw = wordById.get(String(beat?.wordId ?? ''));
            if (!bw || bw.start <= at || bw.start >= duration) return null;
            return {
              at: bw.start,
              wordId: bw.id,
              pose: beat.pose,
              face: beat.face,
              sfx: beat.sfx,
              sfxQuery: beat.sfxQuery,
              punch: Boolean(beat.punch),
            };
          })
          .filter(Boolean)
        : undefined;

      mapped.push({
        id: `sc-${mapped.length + 1}`,
        at,
        startWordId: anchor?.id ?? words[0].id,
        headline: String(item.headline || '').trim().slice(0, 80) || 'Key point',
        note: String(item.note || '').trim().slice(0, 140),
        template: item.template,
        data: item.data ?? {},
        side: item.side,
        enter: item.enter,
        pose: item.pose,
        face: item.face,
        energy: item.energy,
        sfx: item.sfx,
        sfxQuery: item.sfxQuery,
        beats,
        chapter: Number.isInteger(item.chapter) ? item.chapter : undefined,
        camera: typeof item.camera === 'number' ? item.camera : undefined,
        photo: Number.isInteger(item.photo) ? item.photo : undefined,
        punchText: timed(item.punchText, at),
        myBubble: timed(item.myBubble, at),
        actors: Array.isArray(item.actors) ? item.actors.map((a: any) => ({ castId: String(a?.castId ?? ''), pose: a?.pose, bubble: timed(a?.bubble, at) })) : undefined,
      });
    }

    if (mapped.length) {
      return validateStickDraft({
        ...existing,
        version: 2,
        badge: raw.badge || existing.badge,
        marquee: raw.marquee || existing.marquee,
        themeId: options.themeId || raw.themeId || existing.themeId,
        scenes: mapped,
        words,
        score: cleanMusicPlan(raw.music, words.map((word) => word.id)),
        notes: Array.isArray(raw.notes) ? raw.notes : [],
        style: existing.style ?? 'cinematic',
        tracker: Array.isArray(raw.tracker) ? raw.tracker : existing.tracker,
        cast: Array.isArray(raw.cast) ? raw.cast : existing.cast,
        setPrompt: typeof raw.setPrompt === 'string' ? raw.setPrompt : existing.setPrompt,
        photoPrompts: Array.isArray(raw.photoPrompts) ? raw.photoPrompts.map((p: any) => (typeof p === 'string' ? p : String(p?.prompt ?? ''))) : existing.photoPrompts,
        photoKinds: Array.isArray(raw.photoPrompts) ? raw.photoPrompts.map((p: any) => (typeof p === 'string' ? 'photo' : p?.kind)) : existing.photoKinds,
      }, duration);
    }
    lastError = 'No scenes matched valid wordIds in the transcript.';
  }

  throw new Error(`AI Director could not build a valid stick-figure plan: ${lastError}`);
}

// ---------------------------------------------------------------- duo reels (Jithu & Vackachan)

const DUO_PLAN_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['tracker', 'setPrompt', 'photoPrompts', 'lines', 'music'],
  properties: {
    music: MUSIC_SCHEMA,
    tracker: { type: 'array', minItems: 3, maxItems: 3, items: { type: 'string' } },
    setPrompt: { type: 'string' },
    photoPrompts: { type: 'array', minItems: 6, maxItems: 6, items: { type: 'object', additionalProperties: false, required: ['kind', 'prompt'], properties: { kind: { type: 'string', enum: ['photo', 'screenshot', 'article'] }, prompt: { type: 'string' } } } },
    lines: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['line', 'chapter', 'photo'], properties: { line: { type: 'integer' }, chapter: { type: 'integer' }, photo: { type: 'integer' }, sfx: { type: 'string' }, sfxQuery: { type: 'string' } } } },
  },
};

/** The dialogue as the director sees it: one row per line with its speaker and time. */
export function duoPlanPrompt(scenes: StickSceneV2[], words: Word[], niche?: Niche, brief?: string) {
  const rows = scenes.map((scene, i) => {
    const end = scenes[i + 1]?.at ?? Infinity;
    const text = words.filter((w) => w.start >= scene.at - 0.001 && w.start < end - 0.001).map((w) => w.text).join(' ');
    return `${i}. [${scene.at.toFixed(1)}s] ${scene.speaker === 'vackachan' ? 'VACKACHAN' : 'JITHU'}${scene.offscreen ? ' (off-screen)' : ''}: ${text}${scene.data?.title ? `   [card: ${scene.data.title}]` : ''}`;
  });
  return [
    'You are the director of a Malayalam comedy reel: two stick figures (JITHU, a young marketing guy, and VACKACHAN, a loud Kottayam achayan) argue on a photo-real set, and B-roll pictures cut in to show what they talk about.',
    'The dialogue is fixed. Plan only the visuals around it.',
    brief ? `NOTES: ${brief}` : '',
    niche === 'business-ai'
      ? '- setPrompt: ONE photo-real, empty Kerala business location that fits the topic (shop, office, studio), described as a real photograph: natural and practical light, slightly dark and cinematic, wide shot at eye level, open floor in the lower half, no people, no text.'
      : '- setPrompt: ONE photo-real, empty location that fits the topic (for clinics: a Kerala dental clinic reception or treatment room), described as a real photograph: natural and practical light, slightly dark and cinematic, wide shot at eye level, open floor in the lower half, no people, no text.',
    '- tracker: exactly 3 short UPPERCASE English chapter labels for the arc (e.g. "MISTAKE", "FIX", "RESULT"); give every line a chapter 0, 1 or 2 in order.',
    '- photoPrompts: exactly 6 B-roll pictures, each SHOWING what is said on one line, so the viewer sees the situation instead of hearing it. They must feel like stills from a modern Malayalam film, not stock photos and not old-fashioned: describe one specific story moment with Indian (Kerala) people in real places, the action, the light source and the shot size (close-up, over-the-shoulder, insert detail, wide). Make the 6 different from each other in shot size and place. Kinds:',
    '  * photo: a film-still moment (most pictures).',
    '  * screenshot: a portrait phone screen of exactly what is talked about (a Google listing with the wrong hours, a chat, a review, an Instagram post), every word that must appear written out, Indian names, ₹ prices, IST times, generic app look, no real brand logos.',
    '  * article: a cropped page or note (a printed notice, a handwritten sign on a shutter, a headline). Made-up names only.',
    REAL_PEOPLE_PICTURES,
    '- lines: for EVERY line give its chapter and photo: the index (0-5) of the picture shown on that line, or -1 for none. Use each picture exactly once, on the line it illustrates best. Never on line 0, never on two lines in a row, and prefer Jithu/Vackachan lines that describe a situation or a step (the numbered steps are good places).',
    'SOUND DESIGN (same as our solo reels):',
    `- sfx: a sound on the line's first word, one of: ${CURATED_SFX_IDS.join(', ')}. Use impacts on Vackachan's loud or shouted lines and on punchlines, swishes or pops on reactions; leave it out on plain lines so the sounds stay meaningful (roughly a third to half of the lines).`,
    '- sfxQuery: when a line talks about a real-world sound not in that list (e.g. "phone notification", "shutter rolling down", "crowd laughing", "cash register bell"), give a 2-4 word English search phrase for Openverse Freesound AND still set sfx as a safe local fallback.',
    `${musicPrompt(scenes.at(-1)?.at ?? 40)}\n  In music, write the LINE NUMBER from the dialogue below as the wordId (e.g. "0", "7").`,
    niche === 'business-ai' ? '- No fake revenue claims.' : '- No outcome guarantees, no patient names; no gore or dental close-ups of real mouths.',
    '',
    'DIALOGUE:',
    ...rows,
  ].filter(Boolean).join('\n');
}

/** Add the set, tracker, chapters and B-roll pictures to a duo draft without touching its dialogue scenes. */
export async function planDuoReelWithAi(options: {
  textConfig: TextModelConfig; choice: TextModelChoice; workDir: string; existing: StickDraft; duration: number; brief?: string; niche?: Niche; signal?: AbortSignal;
}): Promise<StickDraft> {
  const { existing } = options;
  const raw = dropNulls(await generateStructuredText({
    config: options.textConfig, choice: options.choice, workDir: options.workDir, schema: DUO_PLAN_SCHEMA, outputName: 'stick-duo-plan', signal: options.signal,
    prompt: duoPlanPrompt(existing.scenes, existing.words, options.niche, options.brief),
  })) as { tracker?: string[]; setPrompt?: string; photoPrompts?: Array<{ kind: string; prompt: string }>; lines?: Array<{ line: number; chapter: number; photo: number; sfx?: string; sfxQuery?: string }> };
  const prompts = (raw.photoPrompts ?? []).slice(0, 6);
  const byLine = new Map((raw.lines ?? []).map((l) => [l.line, l]));
  const used = new Set<number>();
  let lastPhotoLine = -2;
  const scenes = existing.scenes.map((scene, i) => {
    const plan = byLine.get(i);
    const photo = plan && plan.photo >= 0 && plan.photo < prompts.length && i > 0 && !used.has(plan.photo) && i - lastPhotoLine > 1 ? plan.photo : undefined;
    if (photo !== undefined) { used.add(photo); lastPhotoLine = i; }
    const { photo: _old, ...rest } = scene;
    // Sounds: the director's pick, else the dialogue's own (card / entrance whoosh), else a whoosh as a B-roll picture cuts in.
    const sfx = plan?.sfx?.trim() || scene.sfx || (photo !== undefined ? 'whoosh-transitions-swish-1' : undefined);
    const sfxQuery = plan?.sfxQuery?.trim() || scene.sfxQuery;
    return { ...rest, ...(photo !== undefined ? { photo } : {}), ...(plan && Number.isInteger(plan.chapter) ? { chapter: Math.max(0, Math.min(2, plan.chapter)) } : {}),
      ...(sfx ? { sfx } : {}), ...(sfxQuery ? { sfxQuery } : {}) };
  });
  // The director names dialogue lines; the score is kept on the first word of each line.
  const lineWord = new Map(scenes.map((scene, i) => [String(i), existing.words.find((word) => word.start >= scene.at - 0.05)?.id]));
  const byLineScore = cleanMusicPlan((raw as { music?: unknown }).music, lineWord.keys()); const wordOf = <T extends { wordId: string }>(items: T[]) => items.flatMap((item) => { const wordId = lineWord.get(item.wordId); return wordId ? [{ ...item, wordId }] : []; });
  const reveal = byLineScore?.reveal && lineWord.get(byLineScore.reveal);
  const score = byLineScore && { serious: byLineScore.serious, parts: wordOf(byLineScore.parts), silences: wordOf(byLineScore.silences), ...(reveal ? { reveal } : {}) };
  return validateStickDraft({
    ...existing, scenes, ...(score?.parts.length ? { score } : {}), style: 'vackachan-jithu',
    tracker: Array.isArray(raw.tracker) ? raw.tracker : existing.tracker,
    setPrompt: typeof raw.setPrompt === 'string' ? raw.setPrompt : existing.setPrompt,
    photoPrompts: prompts.map((p) => String(p.prompt ?? '')),
    photoKinds: prompts.map((p) => p.kind),
  }, options.duration);
}
