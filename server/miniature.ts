import { execFile, spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanMusicPlan, defaultMusic, directMusic, drawMusicBed, MUSIC_SCHEMA, MUSIC_UNDER_VOICE, musicPrompt, timeMusic, voiceLevel, type MusicBed } from './music-director.js';

/**
 * "Miniature story" reels (owner, 2026-12-26: "the doctor as a miniature ... different poses ... Codex made backgrounds
 * changing with the scene"; two reels approved 2026-12-27). A conversation script becomes a finished reel:
 *  voices   the doctors speak in their own ElevenLabs clones (one take together), cartoon friends in Gemini voices
 *  timing   the lines are placed as a conversation, and every word gets its time
 *  plan     an AI director cuts it into 20-28 shots: toy sets with the characters, funny cutaway pictures, close-ups,
 *           big words, props, sounds and the moods of the music
 *  pictures new poses and pictures from Codex; everything already in the library is used again
 *  cut-outs head and body are two layers, so the head wobbles
 *  film     drawn by Remotion (remotion/miniature), scored by the music director
 * The doctor is one approved photo miniature: new poses are only ever edits of it, and a reel uses library poses for them.
 * Library: ~/.video-cleaner/miniature (cast.json, raw/, public/, refs/, sets) — private pictures of real people, never in git.
 */
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const miniatureLibrary = () => process.env.PRACTIREEL_MINIATURE_DIR || path.join(os.homedir(), '.video-cleaner', 'miniature');

export type CastMember = {
  name: string; kind: 'doctor' | 'friend'; label: string; color: string; woman?: boolean;
  /** The approved picture every new pose is an edit of, and real photos of a doctor that keep the face right. */
  base: string; refs?: string[]; look: string;
  voice: { eleven?: string; gemini?: string; style?: string };
  /** Hz: a clone that speaks lower than this is a bad take. */
  minPitch?: number;
  poses: Record<string, string>;
};
export type MiniatureCast = {
  accounts: Record<string, { doctors: string[]; signoff: string; place?: string }>;
  members: Record<string, CastMember>;
  sets: Record<string, { file: string; kind: 'stage' | 'cutaway'; what: string }>;
};
export async function loadCast(): Promise<MiniatureCast | null> {
  return fs.readFile(path.join(miniatureLibrary(), 'cast.json'), 'utf8').then((text) => JSON.parse(text) as MiniatureCast, () => null);
}

export type MiniLine = { who: string; text: string; how: string; see: string; big: string; silent?: boolean };
const SILENT = /^\(?\s*(silent|silence|no words|മൗനം)/i;
/** A script as the owner writes it: a table (No | Who | Line | How | What we see | Big words) or "Name (how): line". */
export function parseMiniScript(text: string): MiniLine[] {
  const lines: MiniLine[] = []; const who = (name: string) => name.replace(/\bDr\.?\s*/i, '').replace(/[*_]/g, '').trim();
  for (const row of text.split(/\r?\n/)) {
    const line = row.trim(); if (!line) continue;
    if (line.startsWith('|')) {
      const cell = line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      if (cell.length >= 3 && /^\d+$/.test(cell[0])) lines.push({ who: who(cell[1]), text: cell[2], how: cell[3] ?? '', see: cell[4] ?? '', big: cell[5] ?? '' });
      continue;
    }
    const talk = line.match(/^(?:\d+[.)]\s*)?([^:()]{1,30}?)\s*(?:\(([^)]*)\))?\s*:\s*(.+)$/);
    if (talk) lines.push({ who: who(talk[1]), text: talk[3].trim(), how: talk[2]?.trim() ?? '', see: '', big: '' });
  }
  for (const line of lines) if (SILENT.test(line.text)) line.silent = true;
  return lines;
}
/** How a line is said to the voice. Pooja's clone drops to a man's pitch on "dry", "flat" or "deadpan" (2026-12-27). */
export function direction(how: string): string {
  const kept = how.toLowerCase().split(/,|;| and /).map((part) => part.replace(/\b(very|quick(ly)?|short|totally)\b/g, '').trim())
    .filter((part) => part && !/dry|dead|flat|blank|straight face|unblinking|crystal|stern|to camera|matter.of.fact/.test(part));
  return kept.slice(0, 2).join(', ') || 'amused, gentle';
}
/** Written the way it is spoken: a name with a Malayalam ending, dashes and quotes the voices stumble on. */
export const spokenText = (text: string) => text.replace(/Doctor-േ/g, 'ഡോക്ടറേ').replace(/veneer-ന്/g, 'വെനീറിന്').replace(/\s*[—–]\s*/g, ', ').replace(/["“”]/g, '').replace(/,\s*,/g, ',').replace(/\s+/g, ' ').trim();
/** Quiet before a line (seconds): a new speaker answers fast, a doctor turning to the viewer takes a breath. */
export function lineGap(lines: MiniLine[], i: number): number {
  if (!i) return 0; const line = lines[i]; const before = lines[i - 1];
  if (line.silent) return 0.02; if (before.silent) return 0.04;
  if (/to (the )?camera/i.test(line.how) && !/to (the )?camera/i.test(before.how)) return 0.34;
  return line.who === before.who ? 0.18 : 0.07;
}
export type Place = { i: number; who: string; start: number; end: number; silent?: boolean };
export type MiniWord = { id: string; text: string; start: number; end: number; line: number };
/** Every word's time with its line; a word never leaves its own line, whatever the aligner says. */
export function wordsOfLines(lines: MiniLine[], place: Place[], aligned: Array<{ text: string; start: number; end: number }>): MiniWord[] {
  const out: MiniWord[] = []; let i = 0;
  lines.forEach((line, n) => {
    if (line.silent) return; const at = place.find((q) => q.i === n)!; const texts = line.text.split(/\s+/).filter(Boolean); const span = at.end - at.start; let last = at.start;
    texts.forEach((text, k) => {
      const word = aligned[i++]; const guess = at.start + (span * k) / texts.length;
      const start = word && word.start >= at.start - 0.12 && word.start <= at.end ? Math.max(last, word.start) : Math.max(last, guess);
      const end = Math.min(at.end + 0.05, Math.max(start + 0.05, word && word.end > start && word.end <= at.end + 0.3 ? word.end : start + span / texts.length));
      out.push({ id: `${n}.${k}`, text, start: +start.toFixed(3), end: +end.toFixed(3), line: n }); last = start;
    });
  });
  return out;
}

// ---- the director's plan --------------------------------------------------------------------------------------------
type PlanBig = { text: string; at: string; until: string; spot: 'top' | 'bottom'; color: 'white' | 'yellow' | 'blue'; slam: boolean };
type PlanProp = { kind: 'check' | 'stamp' | 'counter' | 'spark' | 'arrow' | 'hearts' | 'tag'; at: string; spot: 'left' | 'right' | 'middle' | 'low'; text: string; to: string; toAt: string; good: boolean; items: Array<{ text: string; at: string; ok: boolean }> };
type PlanShot = { at: string; kind: 'stage' | 'cutaway' | 'close' | 'stare'; into: 'cut' | 'whip' | 'zoom' | 'iris' | 'up'; picture: string; actors: Array<{ pose: string; side: 'center' | 'left' | 'right'; shake: boolean }>; big: PlanBig[]; props: PlanProp[]; zoomAt: string };
export type MiniPlan = {
  newPoses: Array<{ id: string; cast: string; what: string; who: string }>;
  newPictures: Array<{ id: string; kind: 'stage' | 'cutaway'; what: string }>;
  shots: PlanShot[]; sounds: Array<{ name: string; at: string }>; music: unknown;
  cover: { headline: string; picture: string; left: string; right: string };
};
const obj = (properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const str = { type: 'string' }; const yes = { type: 'boolean' }; const pick = (...values: string[]) => ({ type: 'string', enum: values }); const many = (items: unknown) => ({ type: 'array', items });
export const SOUND_NAMES = ['hit', 'ding', 'swish', 'deep', 'notify', 'shutter', 'buzz', 'low'];
export const MINI_PLAN_SCHEMA = obj({
  newPoses: many(obj({ id: str, cast: str, what: str, who: str })), newPictures: many(obj({ id: str, kind: pick('stage', 'cutaway'), what: str })),
  shots: many(obj({ at: str, kind: pick('stage', 'cutaway', 'close', 'stare'), into: pick('cut', 'whip', 'zoom', 'iris', 'up'), picture: str,
    actors: many(obj({ pose: str, side: pick('center', 'left', 'right'), shake: yes })),
    big: many(obj({ text: str, at: str, until: str, spot: pick('top', 'bottom'), color: pick('white', 'yellow', 'blue'), slam: yes })),
    props: many(obj({ kind: pick('check', 'stamp', 'counter', 'spark', 'hearts', 'tag'), at: str, spot: pick('left', 'right', 'middle', 'low'), text: str, to: str, toAt: str, good: yes, items: many(obj({ text: str, at: str, ok: yes })) })), zoomAt: str })),
  sounds: many(obj({ name: pick(...SOUND_NAMES), at: str })), music: MUSIC_SCHEMA, cover: obj({ headline: str, picture: str, left: str, right: str }),
}) as Record<string, unknown>;

export function miniPlanPrompt(input: { title: string; lines: MiniLine[]; words: MiniWord[]; place: Place[]; duration: number; cast: MiniatureCast; speakers: string[]; doctors: string[]; newPictures: number }): string {
  const { cast, lines, words, place } = input; const friends = input.speakers.filter((id) => cast.members[id].kind === 'friend');
  const poses = input.speakers.map((id) => `${cast.members[id].label} [cast "${id}"${cast.members[id].kind === 'friend' ? ', cartoon friend: new poses allowed' : ', real doctor: ONLY these poses'}]:\n${Object.entries(cast.members[id].poses).map(([pose, what]) => `  - ${pose}: ${what}`).join('\n') || '  (none yet)'}`).join('\n');
  const script = lines.map((line, n) => {
    const at = place.find((q) => q.i === n)!; const said = line.silent ? `(SILENT LOOK, ${(at.end - at.start).toFixed(1)} s) ${n}.0` : words.filter((w) => w.line === n).map((w) => `${w.id} ${w.text}`).join('  ');
    return `LINE ${n} · ${line.who} · ${at.start.toFixed(1)}-${at.end.toFixed(1)} s${line.how ? ` · ${line.how}` : ''}${line.see ? `\n   seen: ${line.see}` : ''}${line.big ? `\n   owner's screen words: ${line.big}` : ''}\n   ${said}`;
  }).join('\n');
  return `You are the director and editor of a very fast, funny Malayalam dental reel (vertical 9:16, ${input.duration.toFixed(1)} s) called "${input.title}".
STYLE (approved by the owner, keep it): miniature bobblehead characters stand on cheerful 3D toy sets; the picture changes about every 1.3-2 seconds; funny toy cutaway pictures show exactly the thing being said, often as a visual joke; huge comic words pop on the exact word; dead stops on punchlines. Never boring, never a slide show.

SCRIPT (every word has an id "line.word"; use these ids for every time):
${script}

CHARACTERS AND POSES
${poses}

PICTURES ALREADY MADE (use 3-6 of them where they truly fit; the rest must be new):
${Object.entries(cast.sets).map(([id, set]) => `  - ${id} (${set.kind}): ${set.what}`).join('\n')}

RULES
1. shots: ${Math.round(input.duration / 1.95)}-${Math.round(input.duration / 1.6)} shots in time order; the first is at "0.0". A shot starts on the word where its idea starts, at least 0.7 s after the one before, and never lasts more than 3.4 s. When the speaker changes, a shot starts.
   kind "stage": the speaking character on a toy set. "cutaway": a full-screen funny picture of what is said, no characters (actors empty). "close": the speaking character very large on a spinning colour background, for a strong short line (picture empty). "stare": only for a SILENT LOOK line, at its "n.0": the doctor frozen on the set of the line before.
   Mix: about 45% stage, 40% cutaway, 15% close. Never two "close" in a row, never more than two "stage" in a row with the same character on the same picture. The first shot is a stage with the first speaker (${friends.length ? 'the friend' : 'both doctors, left and right'}).
2. actors: use pose ids. Who speaks is who is seen (a doctor can stand beside the friend, sides left/right, when one answers the other or both talk to the viewer: at most 4 such shots). The pose fits the meaning of the line. Use many different poses; no pose more than ${friends.length ? 'three' : 'three'} times. shake = panic only.
3. newPoses: ${friends.length ? `4-5 for the cartoon friend (cast "${friends[0]}"): face acting (dead serious, proud, sudden panic...) plus the exact prop of the script in the hands` : 'at most 2, only for cast "extra": an ORIGINAL cartoon person for a patient the doctors quote (say age, clothes, feeling and pose; who = the name of the doctor whose voice is heard)'}. Ids: short lowercase letters and numbers. "what" is one English sentence. Hands and things stay below the shoulders, clear of the head.${friends.length ? ' who = empty.' : ''}
4. newPictures: ${input.newPictures - 2}-${input.newPictures}. A "stage" is an empty toy set with clear floor in the lower middle; a "cutaway" is ONE big clear funny idea readable in half a second (a tooth wearing running shoes, a phone locked with a chain...). Concrete English description: objects, colours, light. No people or faces, no text, letters, numbers or logos, no blood, no needles, no real brands. Teeth are clean toy models. Every new picture is used at least once.
5. big words: 1-2 per shot, on the exact word they say, short: at most 14 letters a line, "/" makes a second line. Malayalam in Malayalam script, English in CAPITALS, as people say it. Only words that are said or in the owner's screen words; never a promise ("best", "painless", "permanent", "100%"), price or brand. until = the id of the word where it goes away ("" = stays to the end of the shot). spot "top" by default; "bottom" in a close shot or as the second word of a cutaway. slam = a hard hit for the punchline (at most 8 in the reel). color: yellow for the key word, blue for the doctor's calm words, else white. A stare has "...".
6. props (at most one in most shots, none in half of them): check = a small list card (items ticked on their words, ok false = a red cross; at most 3 items of 1-2 words); stamp = a rubber stamp (good true = green, false = red); counter = a card whose text turns into "to" at toAt; tag = a small label for a thing; spark, hearts = small effects. Name tags, the DM bubble and the clinic name are added by the app: never add them. Unused fields are "" or [] or false.
7. zoomAt: in about half of the stage shots, the word on which the camera pushes in ("" = no push).
8. sounds (8-12 in the reel): hit, ding (right idea), swish, deep (shock), notify (phone), shutter (camera), buzz (wrong), low (awkward silence). On exact words.
9. The facts of the script are the doctor's: never add a dental claim of your own.
10. cover: headline = 2-4 words, max two lines with "/", that make a patient curious (a real phrase from the script or title); picture = a stage id; left and right = two pose ids (${friends.length ? 'the friend left, the doctor right' : 'one of each doctor'}).
${musicPrompt(input.duration)}
In music, wordId and revealWordId are the ids above ("3.0"). A SILENT LOOK is silent by itself. This is a comedy: open playful, turn with the story, warm for the advice.`;
}

/** The comic font has no emoji: they are left out of words on the screen. */
export const plainText = (text: string) => text.replace(/Doctor-േ/gi, 'ഡോക്ടറേ').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').replace(/\s*\/\s*/g, '/').replace(/^\/|\/$/g, '').trim();
const PALETTE: Array<[string, string]> = [['#ff9f1c', '#ffb84d'], ['#1f8fff', '#4aa8ff'], ['#e84a8a', '#f56ca3'], ['#12a7a0', '#2cc2ba'], ['#7b4dff', '#9a78ff'], ['#1fa87a', '#35bd8d']];
const COLOR = { white: '#fff', yellow: '#ffd83a', blue: '#7ff0ff' };
/** What is wrong with a plan (empty = fine); the director gets it back once. */
export function planProblems(plan: MiniPlan, input: { words: MiniWord[]; lines: MiniLine[]; place: Place[]; duration: number; cast: MiniatureCast; speakers: string[] }): string[] {
  const { cast } = input; const at = timeOf(input.words, input.lines, input.place); const wrong: string[] = [];
  const doctors = input.speakers.filter((id) => cast.members[id].kind === 'doctor'); const poses = new Set([...input.speakers.flatMap((id) => Object.keys(cast.members[id].poses)), ...(plan.newPoses ?? []).map((p) => p.id)]);
  const pictures = new Set([...Object.keys(cast.sets), ...(plan.newPictures ?? []).map((p) => p.id)]);
  for (const pose of plan.newPoses ?? []) {
    if (doctors.includes(pose.cast)) wrong.push(`newPoses "${pose.id}": the doctor only has the listed poses`);
    else if (pose.cast !== 'extra' && !input.speakers.includes(pose.cast)) wrong.push(`newPoses "${pose.id}": unknown cast "${pose.cast}"`);
  }
  for (const id of [...(plan.newPoses ?? []), ...(plan.newPictures ?? [])].map((q) => q.id)) if (!/^[a-z0-9][a-z0-9-]{0,24}$/.test(id)) wrong.push(`id "${id}": lowercase letters, numbers and - only`);
  let last = -1;
  (plan.shots ?? []).forEach((shot, i) => {
    const time = at(shot.at); if (time === undefined) return void wrong.push(`shot ${i}: unknown word id "${shot.at}"`);
    if (time <= last) wrong.push(`shot ${i} (${shot.at}) is not after the one before`); else if (last >= 0 && time - last > 4.2) wrong.push(`the shot before ${shot.at} lasts ${(time - last).toFixed(1)} s`); last = time;
    if (shot.kind !== 'close' && !pictures.has(shot.picture)) wrong.push(`shot ${i}: unknown picture "${shot.picture}"`);
    if (shot.kind !== 'cutaway' && !shot.actors?.length) wrong.push(`shot ${i}: a ${shot.kind} shot needs an actor`);
    for (const actor of shot.actors ?? []) if (!poses.has(actor.pose)) wrong.push(`shot ${i}: unknown pose "${actor.pose}"`);
  });
  if ((plan.shots ?? []).length < input.duration / 2.6) wrong.push(`only ${(plan.shots ?? []).length} shots: the reel needs at least ${Math.ceil(input.duration / 2.1)}`);
  input.lines.forEach((line, n) => { if (line.silent && !(plan.shots ?? []).some((s) => s.kind === 'stare' && s.at.startsWith(`${n}.`))) wrong.push(`line ${n} is a SILENT LOOK and needs a "stare" shot at "${n}.0"`); });
  for (const side of ['left', 'right'] as const) if (!poses.has(plan.cover?.[side])) wrong.push(`cover.${side}: unknown pose`);
  if (!pictures.has(plan.cover?.picture)) wrong.push('cover.picture: unknown picture');
  return wrong;
}
const timeOf = (words: MiniWord[], lines: MiniLine[], place: Place[]) => {
  const byId = new Map(words.map((w) => [w.id, w.start]));
  return (id: string): number | undefined => { if (byId.has(id)) return byId.get(id); const n = Number(id?.split('.')[0]); return lines[n]?.silent || /\.0$/.test(id ?? '') ? place.find((q) => q.i === n)?.start : undefined; };
};

type Actor = Record<string, unknown> & { cut: string; at: number };
type Shot = { at: number; into?: string; quiet?: boolean; bg?: string; rays?: [string, string]; drift?: number; actors: Actor[]; big: Array<Record<string, unknown> & { at: number }>; props: Array<Record<string, unknown> & { at: number }>; cam: Array<Record<string, unknown>> };
export type BuiltReel = { duration: number; shots: Shot[]; captions: unknown[]; levels: number[]; voices: Record<string, number[]>; sfx: Array<{ name: string; at: number }>; cutouts: string[]; pictures: string[] };
/** The plan with its layout: where everybody stands, how large the words are, the name tags and the DM bubble. Pure. */
export function buildReel(plan: MiniPlan, input: { words: MiniWord[]; lines: MiniLine[]; place: Place[]; duration: number; levels: number[]; cast: MiniatureCast; speakers: string[]; signoff: string }): BuiltReel {
  const { cast, words, lines, place, duration, levels } = input; const at = timeOf(words, lines, place); const last = lines.length - 1;
  const owner = new Map<string, string>(); for (const id of input.speakers) for (const pose of Object.keys(cast.members[id].poses)) owner.set(pose, id);
  for (const pose of plan.newPoses ?? []) owner.set(pose.id, pose.cast === 'extra' ? input.speakers.find((id) => cast.members[id].name.toLowerCase() === pose.who.replace(/^dr\.?\s*/i, '').trim().toLowerCase()) ?? '' : pose.cast);
  const extra = new Set((plan.newPoses ?? []).filter((pose) => pose.cast === 'extra').map((pose) => pose.id));
  const nameOf = (pose: string) => cast.members[owner.get(pose) ?? '']?.name ?? ''; const tagged = new Set<string>(); let ray = 0; const shots: Shot[] = []; const pictures = new Set<string>(); const cutouts = new Set<string>();
  const planned = (plan.shots ?? []).filter((shot) => at(shot.at) !== undefined);
  planned.forEach((shot, i) => {
    const silence = shot.kind === 'stare'; const word = at(shot.at)!; const start = i ? Math.max(0.1, word + (silence ? 0.03 : -0.09)) : 0; const next = planned[i + 1] ? at(planned[i + 1].at)! - 0.09 : duration;
    const before = shots.at(-1); const actors = (shot.actors ?? []).slice(0, 2).filter((a) => owner.has(a.pose)); const two = actors.length === 2; const tall = shot.kind === 'stage' && (shot.big ?? []).some((big) => big.text.includes('/')); const same = i > 0 && planned[i - 1].picture === shot.picture && before?.actors.length;
    const out: Shot = { at: +start.toFixed(3), into: i ? (silence ? undefined : shot.into) : undefined, actors: [], big: [], props: [], cam: [] };
    if (shot.kind === 'close') { out.rays = PALETTE[ray++ % PALETTE.length]; out.quiet = true; if (out.into === 'iris') out.into = 'cut'; } else { out.bg = `${shot.picture}.jpg`; pictures.add(shot.picture); }
    if (shot.kind === 'cutaway') out.drift = 0.15; if (silence) { out.drift = 0.02; out.quiet = true; }
    actors.forEach((a, k) => {
      cutouts.add(a.pose); const who = nameOf(a.pose); const base = { cut: a.pose, who };
      if (silence) out.actors.push({ ...base, at: start - 3, height: 1850, x: 540, bottom: 2180, still: true });
      else if (shot.kind === 'close') out.actors.push({ ...base, at: start - 0.5, height: 1760, x: 540, bottom: 2075, ...(a.shake ? { shake: 18 } : {}) });
      else {
        const left = two && (a.side === 'left' || (a.side === 'center' && k === 0)); const x = two ? (left ? 315 : 775) : 540;
        out.actors.push({ ...base, height: (two ? 1090 : 1130) - (tall ? 90 : 0), x, ...(i === 0 || same ? { at: start - 1 } : { enter: two ? (left ? 'left' : 'right') : 'pop', at: start - 0.2 }), ...(a.shake ? { shake: 22 } : {}) });
      }
    });
    const spoken = (time: number) => Math.max(i ? 0 : -1, Math.min(time - 0.03, next - 0.2)); let bottom = false;
    (shot.big ?? []).slice(0, 3).forEach((big, k) => {
      const text = plainText(big.text); if (!text) return; const lineCount = text.split('/').length; const low = shot.kind === 'close' || silence || (big.spot === 'bottom' && shot.kind === 'cutaway'); if (low) bottom = true;
      const time = i === 0 && k === 0 ? -1 : silence ? start + 0.5 : Math.max(start + 0.04, spoken(at(big.at) ?? start)); const until = big.until ? at(big.until) : undefined;
      const y = silence ? 1300 : shot.kind === 'close' ? (lineCount > 1 ? 1235 : 1300) : low ? (lineCount > 1 ? 1390 : 1500) : lineCount > 1 ? 62 : 150;
      // Two words in one place: the first leaves when the second comes.
      const rival = (shot.big ?? []).slice(k + 1).find((other) => other.spot === big.spot || shot.kind === 'close'); const leave = until !== undefined && until > time ? until : rival ? spoken(at(rival.at) ?? next) : undefined;
      out.big.push({ text, at: +time.toFixed(3), ...(leave !== undefined && leave < next && leave > time + 0.15 ? { until: +leave.toFixed(3) } : {}), size: lineCount > 1 ? 182 : 212, y, color: COLOR[big.color] ?? '#fff', enter: big.slam ? 'slam' : 'pop', ...(low ? { front: true } : {}), ...(silence ? { tilt: 0 } : {}) });
    });
    if (silence && !out.big.length) out.big.push({ text: '...', at: +(start + 0.5).toFixed(3), size: 260, y: 1300, front: true, tilt: 0 });
    if (shot.kind === 'cutaway' && bottom) out.quiet = true;
    const stage = shot.kind === 'stage'; const spots = { left: [two ? 540 : 225, stage ? 900 : 700], right: [two ? 540 : 855, stage ? 900 : 700], middle: [540, stage ? 1180 : 960], low: [540, stage ? 1400 : 1340] } as const;
    if (!silence) for (const prop of (shot.props ?? []).slice(0, 2)) {
      const time = Math.max(start + 0.05, spoken(at(prop.at) ?? start)); const [x, y] = spots[prop.spot] ?? spots.middle; const text = plainText(prop.text).replaceAll('/', ' '); const common = { kind: prop.kind, at: +time.toFixed(3), x, y, front: true };
      if (prop.kind === 'check') { const items = prop.items.slice(0, 3).filter((item) => item.text.trim()); if (items.length) { const long = Math.max(...items.map((item) => item.text.length)); const w = Math.min(760, 240 + long * 32); out.props.push({ ...common, x: stage ? (prop.spot === 'left' ? w / 2 + 40 : 1040 - w / 2) : 540, w, tilt: -3, ...(stage && items.length > 2 ? { y: 1010 } : {}), items: items.map((item) => ({ text: item.text, ok: item.ok, at: +Math.max(time + 0.1, spoken(at(item.at) ?? time)).toFixed(3) })) }); } }
      else if (prop.kind === 'stamp') { if (text) out.props.push({ ...common, x: 540, y: stage ? 1330 : bottom ? 1180 : 1340, text, w: Math.min(112, Math.floor(820 / Math.max(4, text.length) * 1.55)), tilt: -5, ...(prop.good ? { color: '#16a066' } : {}) }); }
      else if (prop.kind === 'counter') { if (text && prop.to) out.props.push({ ...common, x: 540, y: stage ? 1330 : bottom ? 1150 : 1330, text, to: prop.to.replaceAll('/', ' '), toAt: +Math.max(time + 0.3, spoken(at(prop.toAt) ?? time + 0.5)).toFixed(3), w: Math.min(130, Math.floor(760 / Math.max(5, Math.max(text.length, prop.to.length)) * 1.5)) }); }
      else if (prop.kind === 'tag') { if (text) out.props.push({ ...common, text, x: Math.max(260, Math.min(820, x)), w: Math.min(80, Math.floor(620 / Math.max(5, text.length) * 1.5)), tilt: prop.spot === 'left' ? -4 : 4 }); }
      else if (prop.kind === 'hearts') out.props.push({ ...common, x: 540, y: 1600, w: 420, front: false });
      else if (prop.kind === 'spark') out.props.push({ ...common, w: 170 }); // no arrows: nobody knows yet where the thing is in the picture
    }
    if (stage) for (const [k, a] of actors.entries()) { const id = owner.get(a.pose)!; if (!id || extra.has(a.pose) || tagged.has(id)) continue; tagged.add(id); out.props.push({ kind: 'tag', at: +(start + 0.35 + k * 0.2).toFixed(3), x: two ? (out.actors[k].x as number) : 540, y: 1425, text: cast.members[id].label, w: 64, tilt: k ? 3 : -3, color: '#fff', front: true }); }
    const zoom = shot.zoomAt ? at(shot.zoomAt) : undefined;
    if (silence) out.cam.push({ at: start, scale: 1, x: 540, y: 900, snap: true }, { at: start + 0.05, scale: 1.13, x: 540, y: 760, seconds: 1.2 });
    else if (stage && zoom !== undefined && zoom >= start && zoom < next) out.cam.push({ at: +zoom.toFixed(3), scale: two ? 1.1 : 1.17, x: 540, y: 790, seconds: 0.45 });
    shots.push(out);
  });
  // The last words to the viewer: a DM bubble when the script asks for one, and who it is from.
  const end = shots.at(-1); const dm = words.find((w) => w.line === last && /^DM\b/i.test(w.text));
  if (end) {
    if (dm) { const holder = shots.filter((s) => s.at <= dm.start).at(-1) ?? end; if (holder !== end) { /* the bubble stays with the closing shot */ } holder.props = holder.props.filter((p) => p.kind === 'tag'); holder.props.push({ kind: 'chat', at: +Math.max(holder.at + 0.12, dm.start - 0.55).toFixed(3), toAt: +Math.max(holder.at + 0.25, dm.start).toFixed(3), x: holder.actors.length === 2 || !holder.actors.length ? 540 : 815, y: holder.actors.length === 2 ? 1215 : 770, text: 'DM/ചെയ്യ്!', w: 88, float: true, front: true }); }
    end.props = end.props.filter((p) => !['tag', 'stamp', 'counter'].includes(String(p.kind)) || (p.y as number) < 1250); end.props.push({ kind: 'tag', at: +(end.at + 0.3).toFixed(3), x: 540, y: end.quiet ? 215 : 1430, text: input.signoff, w: input.signoff.length > 14 ? 60 : 70, tilt: -1, color: '#fff', front: true });
  }
  const voices: Record<string, number[]> = {}; for (const id of input.speakers) voices[cast.members[id].name] = levels.map(() => 0);
  for (const q of place) if (!q.silent) { const track = voices[cast.members[castId(cast, q.who)!]?.name]; for (let f = Math.max(0, Math.floor(q.start * 30) - 1); track && f < Math.min(levels.length, Math.floor(q.end * 30) + 3); f += 1) track[f] = levels[f]; }
  const quietStarts = place.filter((q) => q.silent).map((q) => ({ name: 'low', at: +(q.start + 0.08).toFixed(3) }));
  const sfx = [...quietStarts, ...(plan.sounds ?? []).slice(0, 14).flatMap((sound) => { const time = at(sound.at); return time !== undefined && SOUND_NAMES.includes(sound.name) && !place.some((q) => q.silent && time > q.start - 0.05 && time < q.end) ? [{ name: sound.name, at: +(time + 0.02).toFixed(3) }] : []; }), ...(dm ? [{ name: 'notify', at: +(dm.start + 0.02).toFixed(3) }] : [])];
  return { duration, shots, captions: captionsOf(words, lines, cast, duration), levels, voices, sfx, cutouts: [...cutouts], pictures: [...pictures] };
}
/** One short line of words at a time, coloured by who speaks. */
function captionsOf(words: MiniWord[], lines: MiniLine[], cast: MiniatureCast, duration: number) {
  const groups: Array<{ who: string; words: MiniWord[] }> = [];
  lines.forEach((line, n) => {
    const said = words.filter((w) => w.line === n); let now: MiniWord[] = [];
    for (const [k, word] of said.entries()) {
      if (now.length && now.map((w) => w.text).join(' ').length + word.text.length > 24 && !(k === said.length - 1 && word.text.length < 8)) { groups.push({ who: line.who, words: now }); now = []; }
      now.push(word); if (/[.!,?:]$/.test(word.text)) { groups.push({ who: line.who, words: now }); now = []; }
    }
    if (now.length) groups.push({ who: line.who, words: now });
  });
  return groups.map((group, i) => ({ from: +(group.words[0].start - 0.05).toFixed(3), to: +Math.min(group.words.at(-1)!.end + 0.35, groups[i + 1] ? groups[i + 1].words[0].start - 0.05 : duration).toFixed(3),
    color: cast.members[castId(cast, group.who)!]?.color, words: group.words.map((w) => ({ text: w.text.replace('Doctor-േ', 'ഡോക്ടറേ').replace(/["“”]/g, ''), at: w.start })) }));
}
export const castId = (cast: MiniatureCast, who: string) => Object.entries(cast.members).find(([, member]) => member.name.toLowerCase() === who.toLowerCase())?.[0];

// ---- making it ------------------------------------------------------------------------------------------------------
export type ImageRequest = { id: string; prompt: string; outputPath: string; references: string[] };
export type MiniatureTools = {
  elevenLabsKey: string; geminiKey: string; ffmpegBin: string; chromeBin?: string | null; python: string; account: string; project: string; music: boolean; signal?: AbortSignal;
  /** The AI director (Claude) and the eyes that find the neck in a new pose (Gemini), both with a schema. */
  ask: (task: 'plan' | 'caption', prompt: string, schema: Record<string, unknown>) => Promise<unknown>;
  look: (prompt: string, image: string, schema: Record<string, unknown>) => Promise<unknown>;
  images: (requests: ImageRequest[]) => Promise<string[]>;
  align: (audio: string, text: string) => Promise<Array<{ text: string; start: number; end: number }>>;
  heavy: <T>(label: string, work: () => Promise<T>) => Promise<T>;
  say: (detail: string) => void;
};
const readJson = async <T>(file: string) => fs.readFile(file, 'utf8').then((text) => JSON.parse(text) as T, () => null);
const saveJson = async (file: string, value: unknown) => { await fs.writeFile(`${file}.part`, JSON.stringify(value)); await fs.rename(`${file}.part`, file); };
const there = async (file: string) => ((await fs.stat(file).catch(() => null))?.size ?? 0) > 0;
const runTool = (bin: string, args: string[], tools: Pick<MiniatureTools, 'signal'>, onLine?: (line: string) => void, env?: NodeJS.ProcessEnv) => new Promise<void>((resolve, reject) => {
  const child = spawn(bin, args, { signal: tools.signal, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); let tail = '';
  child.stdout.on('data', (data) => String(data).split('\n').forEach((line) => line && onLine?.(line))); child.stderr.on('data', (data) => { tail = (tail + data).slice(-1500); });
  child.on('error', reject); child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`${path.basename(args[0] === '-I' ? args[1] : args[0])} failed: ${tail.trim().slice(-600)}`))));
});
async function post(url: string, headers: Record<string, string>, body: unknown, signal?: AbortSignal): Promise<any> {
  for (let attempt = 0; ; attempt += 1) {
    const answer = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.any([AbortSignal.timeout(170_000), ...(signal ? [signal] : [])]) }).catch((error) => { if (signal?.aborted || attempt >= 3) throw error; return null; });
    if (answer?.ok) return answer.json(); const text = answer ? (await answer.text()).slice(0, 300) : 'no answer';
    if ((answer && answer.status < 500 && answer.status !== 429) || attempt >= 3) throw new Error(`The voice service answered ${answer?.status ?? ''}: ${text}`);
    await new Promise((resolve) => setTimeout(resolve, 5000 * (attempt + 1)));
  }
}
async function savePcm(file: string, pcm: Buffer) {
  if (pcm.subarray(0, 4).toString() === 'RIFF') return fs.writeFile(file, pcm);
  const head = Buffer.alloc(44); head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22); head.writeUInt32LE(24000, 24); head.writeUInt32LE(48000, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(pcm.length, 40);
  await fs.writeFile(file, Buffer.concat([head, pcm]));
}

/** Who speaks in the script; a name the library does not know is an error the owner can act on. */
export function speakersOf(lines: MiniLine[], cast: MiniatureCast, account: string): { speakers: string[]; doctors: string[] } {
  const home = cast.accounts[account]; if (!home) throw new Error('This account has no miniature characters yet.');
  const names = [...new Set(lines.map((line) => line.who))]; const unknown = names.filter((name) => !castId(cast, name));
  if (unknown.length) throw new Error(`There is no character called ${unknown.join(' or ')}. Characters: ${Object.values(cast.members).filter((m) => m.kind === 'friend' || home.doctors.some((id) => cast.members[id] === m)).map((m) => m.name).join(', ')}.`);
  const speakers = names.map((name) => castId(cast, name)!); const strangers = speakers.filter((id) => cast.members[id].kind === 'doctor' && !home.doctors.includes(id));
  if (strangers.length) throw new Error(`${cast.members[strangers[0]].label} belongs to another account.`);
  if (!speakers.some((id) => home.doctors.includes(id))) throw new Error('The doctor has no line in this script.');
  return { speakers, doctors: home.doctors };
}

/** Step 1: the voices and the conversation. The doctors' lines are one ElevenLabs take, so they answer each other. */
export async function makeVoices(dir: string, lines: MiniLine[], cast: MiniatureCast, tools: MiniatureTools) {
  const placeFile = path.join(dir, 'place.json'); const voice = path.join(dir, 'voice.wav'); if (await there(placeFile) && await there(voice)) return;
  await fs.mkdir(path.join(dir, 'lines'), { recursive: true }); const member = (line: MiniLine) => cast.members[castId(cast, line.who)!];
  const mine = lines.map((line, i) => ({ line, i })).filter(({ line }) => !line.silent); const friends = mine.filter(({ line }) => member(line).voice.gemini); const doctors = mine.filter(({ line }) => member(line).voice.eleven);
  tools.say('The friend speaks…');
  for (const { line, i } of friends) {
    const file = path.join(dir, 'lines', `${i}.wav`); if (await there(file)) continue; const voiceOf = member(line).voice;
    const answer = await post('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent', { 'x-goog-api-key': tools.geminiKey }, { contents: [{ role: 'user', parts: [{ text: spokenText(line.text), speech_metadata: { style: `${voiceOf.style} This line: ${line.how || 'natural'}.` } }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { voice: voiceOf.gemini } } } }, tools.signal);
    const data = answer.candidates?.flatMap((c: any) => c.content?.parts ?? []).find((p: any) => p.inlineData)?.inlineData?.data; if (!data) throw new Error(`No voice came back for line ${i + 1}.`);
    await savePcm(file, Buffer.from(data, 'base64'));
  }
  let best: { take: number; low: number } | null = null;
  for (let take = 1; take <= 3 && !(best && !best.low); take += 1) {
    tools.say(take === 1 ? 'The doctor speaks…' : 'Recording the doctor again (the voice was too low)…'); const wav = path.join(dir, `doctors-${take}.wav`); const meta = path.join(dir, `doctors-${take}.json`);
    if (!await there(meta)) {
      const answer = await post('https://api.elevenlabs.io/v1/text-to-dialogue/with-timestamps?output_format=pcm_24000', { 'xi-api-key': tools.elevenLabsKey }, { inputs: doctors.map(({ line }) => ({ text: `[${direction(line.how)}] ${spokenText(line.text)}`, voice_id: member(line).voice.eleven })), model_id: 'eleven_v4', language_code: 'ml' }, tools.signal);
      await savePcm(wav, Buffer.from(answer.audio_base64, 'base64')); await saveJson(meta, { segments: answer.voice_segments });
    }
    const { segments } = (await readJson<{ segments: Array<{ dialogue_input_index: number; start_time_seconds: number; end_time_seconds: number }> }>(meta))!;
    const cut = new Map<number, { from: number; to: number }>(); for (const q of segments) { const i = doctors[q.dialogue_input_index].i; const had = cut.get(i); cut.set(i, { from: Math.min(had?.from ?? 1e9, q.start_time_seconds), to: Math.max(had?.to ?? 0, q.end_time_seconds) }); }
    const job = path.join(dir, `join-${take}.json`); const out = path.join(dir, `voice-${take}.wav`); const place = path.join(dir, `place-${take}.json`);
    await saveJson(job, { out, place, tail: 0.7, lines: lines.map((line, i) => ({ i, who: line.who, gap: lineGap(lines, i), ...(line.silent ? { silent: 1.25 } : cut.has(i) ? { file: wav, ...cut.get(i) } : { file: path.join(dir, 'lines', `${i}.wav`) }), ...(line.silent ? {} : { minPitch: member(line).minPitch }) })) });
    await runTool(tools.python, ['-I', path.join(repo, 'server', 'miniature_audio.py'), 'join', job], tools);
    const low = (await readJson<{ low: unknown[] }>(place))!.low.length; if (!best || low < best.low) best = { take, low };
  }
  await fs.copyFile(path.join(dir, `voice-${best!.take}.wav`), voice); await fs.copyFile(path.join(dir, `place-${best!.take}.json`), placeFile);
}

const STAGE = 'Vertical 9:16 background for an animated explainer reel: a charming miniature 3D toy world, clean matte clay-like 3D render, soft sunlight from the upper left, saturated friendly colours, rich little details at the sides and back. No people, no animals, no text, no letters, no numbers, no logos. Keep the lower middle as clear empty floor where a character will be placed later, and keep the top quarter simple for a title. Scene: ';
const CUTAWAY = 'Vertical 9:16 full-screen cutaway picture for a funny animated explainer reel, same charming miniature 3D toy world: clean matte clay-like 3D render, soft light from the upper left, saturated friendly colours, one big clear funny idea readable in half a second, the main object large in the middle, top quarter and bottom fifth simple. No people, no faces on objects, no text, no letters, no numbers, no logos. Picture: ';
const FIGURE = 'Whole body from hair to shoes visible with margin on every side, both hands and everything held stay below the shoulders and clear of the head. Plain flat mid-grey background (#8c8c8c), no shadow on the ground, no text, no logo, no brand marks, nobody else. Vertical 2:3.';
const EXTRA = `A single original fictional cartoon character for a comedy reel, polished 3D animated-film look: stylised, clearly a CARTOON and not a real person, OVERSIZED round head about one third of the total height, big expressive eyes and eyebrows, small neat fully clothed body in modest everyday clothes, short legs, warm brown Kerala skin tone, an adult. Soft key light from the upper left. ${FIGURE} Character: `;
const NECK_SCHEMA = obj({ neckX: { type: 'number' }, neckY: { type: 'number' }, above: many(obj({ x0: { type: 'number' }, y0: { type: 'number' }, x1: { type: 'number' }, y1: { type: 'number' } })) }) as Record<string, unknown>;

/** Where the head joins the body in a new pose, then the two layers (public/<id>-head.png, -body.png, .json). */
export async function cutPoses(jobs: Array<{ id: string; raw: string; publicDir: string; maskDir: string }>, tools: Pick<MiniatureTools, 'look' | 'python' | 'signal'>, dir: string) {
  const todo = []; for (const job of jobs) if (!await there(path.join(job.publicDir, `${job.id}.json`))) todo.push(job); if (!todo.length) return;
  const cuts = await Promise.all(todo.map(async (job) => {
    await fs.mkdir(job.publicDir, { recursive: true }); await fs.mkdir(job.maskDir, { recursive: true });
    const seen = await tools.look('One full-body figure with an oversized head on a grey background. Give fractions of the picture (0 = left/top, 1 = right/bottom). neckX, neckY = the middle of the neck, just under the chin and jaw, where the head would turn like a bobblehead; loose long hair may hang lower. above = a box for every hand, arm, sleeve or held object that is higher than neckY (not hair, ears or earrings); empty when there is none.', job.raw, NECK_SCHEMA)
      .catch((error) => { console.error(`[miniature] neck of ${job.id}:`, error); return null; }) as { neckX: number; neckY: number; above: Array<{ x0: number; y0: number; x1: number; y1: number }> } | null;
    const good = seen && seen.neckY > 0.15 && seen.neckY < 0.6 && seen.neckX > 0.2 && seen.neckX < 0.8;
    return { raw: job.raw, mask: path.join(job.maskDir, `${job.id}.png`), out: path.join(job.publicDir, job.id), neck: good ? [seen.neckX, seen.neckY + 0.006] : null, above: good ? seen.above.slice(0, 5).map((b) => [b.x0 - 0.008, b.y0 - 0.008, b.x1 + 0.008, b.y1 + 0.008]) : [] };
  }));
  const file = path.join(dir, `cuts-${Date.now()}.json`); await saveJson(file, cuts); await runTool(tools.python, ['-I', path.join(repo, 'server', 'miniature_cut.py'), file], tools);
}
const poseCheck = 'the head is as large against the body, and the hair and face the same, as in the reference; exactly one figure, whole body with shoes inside the picture, two hands with five fingers each, hands clear of the head, plain flat grey background, no text or logos.';
export const pictureCheck = (kind: 'stage' | 'cutaway') => `no text, letters, numbers or logos anywhere; no people or faces; ${kind === 'stage' ? 'the lower middle is clear empty floor' : 'one big idea that is understood in half a second'}; teeth look like clean toy models.`;
const withCheck = (prompt: string, check: string) => `${prompt}\n\nBefore you finish, open the picture and check it: ${check} If it fails, make it again once with the problem fixed and save only the final picture.`;

/** Step 3: what the plan needs and the library does not have. New friend poses are edits of the friend's own picture. */
export async function makePictures(dir: string, plan: MiniPlan, cast: MiniatureCast, tools: MiniatureTools) {
  const lib = miniatureLibrary(); const raw = path.join(dir, 'raw'); const publicDir = path.join(dir, 'public'); await fs.mkdir(raw, { recursive: true }); await fs.mkdir(publicDir, { recursive: true });
  if (!await there(path.join(publicDir, 'font.ttf'))) await fs.copyFile(path.join(lib, 'public', 'font.ttf'), path.join(publicDir, 'font.ttf'));
  const requests: ImageRequest[] = []; const isPose = new Set(plan.newPoses.map((pose) => pose.id));
  for (const pose of plan.newPoses) {
    const from = cast.members[pose.cast]; const outputPath = path.join(raw, `${pose.id}.png`);
    requests.push(from ? { id: pose.id, outputPath, references: [path.join(lib, 'raw', from.base)], prompt: withCheck(`Reference 1 is an original cartoon character named ${from.name}. Draw exactly the SAME character again: ${from.look}; same 3D cartoon style and lighting, facing the camera. KEEP the oversized head at the same size against the body as in reference 1 (about a third of the whole height), the same hair shape, wide face and short legs: only the pose, the expression and the thing in the hands change. ${FIGURE} New pose: ${pose.what}`, poseCheck) }
      : { id: pose.id, outputPath, references: [], prompt: withCheck(EXTRA + pose.what, poseCheck.replace(/^.*?reference; /, '')) });
  }
  for (const picture of plan.newPictures) requests.push({ id: picture.id, outputPath: path.join(raw, `${picture.id}.png`), references: [], prompt: withCheck((picture.kind === 'stage' ? STAGE : CUTAWAY) + picture.what, pictureCheck(picture.kind)) });
  const missing = async () => { const out = []; for (const request of requests) if (!await there(request.outputPath) && !await there(path.join(publicDir, `${request.id}.${isPose.has(request.id) ? 'json' : 'jpg'}`))) out.push(request); return out; };
  let todo = await missing(); if (todo.length) { tools.say(`Drawing ${todo.length} pictures…`); await tools.images(todo); todo = await missing(); }
  if (todo.length) throw new Error(`${todo.length} picture${todo.length === 1 ? '' : 's'} could not be drawn (${todo.map((q) => q.id).join(', ')}). Try again in a while.`);
  tools.say('Cutting out the characters…');
  for (const picture of plan.newPictures) { const out = path.join(publicDir, `${picture.id}.jpg`); if (!await there(out)) await runTool(tools.ffmpegBin, ['-nostdin', '-v', 'error', '-y', '-i', path.join(raw, `${picture.id}.png`), '-vf', 'scale=1188:2112:force_original_aspect_ratio=increase,crop=1188:2112', '-q:v', '2', out], tools); }
  await tools.heavy('miniature cut-outs', () => cutPoses(plan.newPoses.map((pose) => ({ id: pose.id, raw: path.join(raw, `${pose.id}.png`), publicDir, maskDir: path.join(dir, 'mask') })), tools, dir));
}

/** The finished reel keeps what a redo needs (voices, plan, cut-outs); the large drawings and takes go. */
export async function tidyMiniature(dir: string) {
  for (const name of await fs.readdir(dir).catch(() => [] as string[])) if (/^(raw|mask|lines|picture\.mp4|picture\.key|bed\.wav|mix\.wav|reel\.mp4|(voice|doctors)-\d+\.wav|cuts-\d+\.json)$/.test(name) || name.endsWith('.part')) await fs.rm(path.join(dir, name), { recursive: true, force: true });
}
/** The owner's note on a finished reel ("Fix something"): the last plan is changed, not thrown away. */
export type MiniFix = { note: string; plan: MiniPlan };
export const miniFixPrompt = (prompt: string, fix: MiniFix) => `${prompt}\n\nThis reel is already made. The owner looked at it and asks for this change:\n<note>${fix.note}</note>\nGive the whole plan again with ONLY that change. Copy everything else from the last plan letter by letter: shots, words, music, ids and descriptions. To draw a pose or picture again, keep its id and rewrite its description so the fault cannot come back. The spoken lines cannot change.\n\nLAST PLAN:\n${JSON.stringify(fix.plan)}`;
/** Pictures of the last plan that must be drawn again: the same id with another description. */
export const redrawn = (last: MiniPlan, now: MiniPlan) => { const was = new Map([...last.newPoses, ...last.newPictures].map((made) => [made.id, made.what])); return [...now.newPoses, ...now.newPictures].filter((made) => was.has(made.id) && was.get(made.id) !== made.what).map((made) => made.id); };
export type MiniatureResult = { video: string; cover: string; duration: number; words: MiniWord[]; bed: MusicBed | null; signoff: string };
export type MiniStep = 'voices' | 'plan' | 'pictures' | 'film' | 'sound';
/** The whole reel, step by step; a finished step is kept, so a stopped reel carries on where it was. */
export async function makeMiniature(dir: string, title: string, script: string, tools: MiniatureTools, onStep: (step: MiniStep) => Promise<void> | void = () => undefined, until?: MiniStep): Promise<MiniatureResult | null> {
  const cast = await loadCast(); if (!cast) throw new Error('The miniature character library is not on this computer.');
  const lines = parseMiniScript(script); if (lines.filter((line) => !line.silent).length < 4) throw new Error('Write the script as "Name: line", one line each, with at least four lines.');
  const { speakers, doctors } = speakersOf(lines, cast, tools.account); const home = cast.accounts[tools.account]; await fs.mkdir(dir, { recursive: true });
  await onStep('voices'); await makeVoices(dir, lines, cast, tools);
  const { place, duration, levels } = (await readJson<{ place: Place[]; duration: number; levels: number[] }>(path.join(dir, 'place.json')))!;
  let words = await readJson<MiniWord[]>(path.join(dir, 'words.json'));
  if (!words) { tools.say('Timing every word…'); words = wordsOfLines(lines, place, await tools.align(path.join(dir, 'voice.wav'), lines.filter((line) => !line.silent).map((line) => line.text).join(' '))); await saveJson(path.join(dir, 'words.json'), words); }
  if (until === 'voices') return null;
  await onStep('plan'); let plan = await readJson<MiniPlan>(path.join(dir, 'plan.json')); const facts = { words, lines, place, duration, cast, speakers };
  if (!plan) {
    const fixFile = path.join(dir, 'fix.json'); const fix = await readJson<MiniFix>(fixFile); tools.say(fix ? 'The director changes the plan…' : 'The director plans every shot…');
    const fresh = miniPlanPrompt({ title, ...facts, doctors, newPictures: Math.round(duration / 3.1) }); const prompt = fix ? miniFixPrompt(fresh, fix) : fresh; let wrong: string[] = [];
    for (let attempt = 0; attempt < 3; attempt += 1) {
      plan = await tools.ask('plan', wrong.length ? `${prompt}\n\nYour last plan had these problems. Give the whole plan again, fixed:\n- ${wrong.slice(0, 14).join('\n- ')}\n\nLAST PLAN:\n${JSON.stringify(plan)}` : prompt, MINI_PLAN_SCHEMA) as MiniPlan;
      // New ids never clash with the library's.
      const taken = new Set([...Object.keys(cast.sets), ...Object.values(cast.members).flatMap((m) => Object.keys(m.poses))]); for (const made of [...plan.newPoses, ...plan.newPictures]) if (taken.has(made.id)) { const id = `${made.id}-new`; const swap = (value: string) => (value === made.id ? id : value); plan.shots.forEach((shot) => { shot.picture = swap(shot.picture); shot.actors.forEach((a) => { a.pose = swap(a.pose); }); }); Object.assign(plan.cover, { picture: swap(plan.cover.picture), left: swap(plan.cover.left), right: swap(plan.cover.right) }); made.id = id; }
      wrong = planProblems(plan, facts); if (!wrong.length) break;
    }
    if (wrong.length) throw new Error(`The plan did not hold: ${wrong.slice(0, 3).join('; ')}`);
    const used = new Set([...plan!.shots.flatMap((shot) => [shot.picture, ...shot.actors.map((a) => a.pose)]), plan!.cover.picture, plan!.cover.left, plan!.cover.right]);
    plan!.newPoses = plan!.newPoses.filter((pose) => used.has(pose.id)); plan!.newPictures = plan!.newPictures.filter((picture) => used.has(picture.id));
    if (fix) for (const id of redrawn(fix.plan, plan!)) for (const file of [`raw/${id}.png`, `public/${id}.jpg`, `public/${id}.json`, `public/${id}-head.png`, `public/${id}-body.png`, `mask/${id}.png`]) await fs.rm(path.join(dir, file), { force: true });
    await saveJson(path.join(dir, 'plan.json'), plan); await fs.rm(fixFile, { force: true });
  }
  if (until === 'plan') return null;
  await onStep('pictures'); await makePictures(dir, plan!, cast, tools); if (until === 'pictures') return null;
  await onStep('film'); const reel = buildReel(plan!, { ...facts, levels, signoff: home.signoff }); const lib = miniatureLibrary();
  const cutout = async (id: string) => (await readJson<Record<string, unknown>>(path.join(dir, 'public', `${id}.json`))) ?? (await readJson<Record<string, unknown>>(path.join(lib, 'public', `${id}.json`))) ?? Promise.reject(new Error(`No cut-out of ${id}.`));
  const cutouts: Record<string, unknown> = {}; for (const id of new Set([...reel.cutouts, plan!.cover.left, plan!.cover.right])) cutouts[id] = await cutout(id);
  const { sfx, cutouts: _names, pictures: _pictures, ...drawn } = reel; const reelFile = path.join(dir, 'reel.json'); await saveJson(reelFile, { ...drawn, base: '', cutouts });
  const coverFile = path.join(dir, 'cover.json'); const lineCount = plan!.cover.headline.split('/').length; // the grid cuts the cover to 3:4: everything stays in the middle
  await saveJson(coverFile, { duration: 2, base: '', cutouts, captions: [], levels: Array(60).fill(0), voices: {}, shots: [{ at: 0, bg: `${plan!.cover.picture}.jpg`, drift: 0, quiet: true, actors: [{ cut: plan!.cover.left, at: -3, height: 1010, x: 315, bottom: 1655 }, { cut: plan!.cover.right, at: -3, height: 1030, x: 765, bottom: 1655 }],
    big: [{ text: plainText(plan!.cover.headline), at: -2, size: lineCount > 1 ? 200 : 230, y: lineCount > 1 ? 258 : 330, color: COLOR.yellow }] }] });
  const video = path.join(dir, 'picture.mp4'); const cover = path.join(dir, 'cover.jpg'); const stamp = path.join(dir, 'picture.key'); const key = `${JSON.stringify([reel.shots, reel.captions, cutouts])}`.length + ':' + (await import('node:crypto')).createHash('sha1').update(JSON.stringify([drawn, cutouts])).digest('hex');
  const env = { MINI_LIBRARY: lib, MINI_BUNDLE: path.join(lib, 'bundle'), ...(tools.chromeBin ? { MINI_CHROME: tools.chromeBin } : {}) }; const render = path.join(repo, 'remotion', 'miniature', 'render.mjs');
  if (await fs.readFile(stamp, 'utf8').catch(() => '') !== key || !await there(video)) {
    tools.say('Drawing the film…');
    await tools.heavy('miniature film', async () => {
      await runTool(process.execPath, [render, dir, 'still', coverFile, `1:${cover}`], tools, undefined, env);
      await runTool(process.execPath, [render, dir, 'video', reelFile, `${video}.part.mp4`], tools, (line) => { const done = Number(line.match(/^progress ([\d.]+)/)?.[1]); if (done) tools.say(`Drawing the film: ${Math.round(done * 100)}%`); }, env);
    });
    await fs.rename(`${video}.part.mp4`, video); await fs.writeFile(stamp, key);
  }
  if (until === 'film') return null;
  await onStep('sound'); tools.say('Music and sound effects…'); const at = timeOf(words, lines, place); let bed: MusicBed | null = null; const bedFile = path.join(dir, 'bed.wav'); await fs.rm(bedFile, { force: true });
  if (tools.music) {
    const score = cleanMusicPlan(plan!.music, words.map((w) => w.id)); const timed = (score && timeMusic(score, at)) ?? defaultMusic(duration, words);
    timed.silences = [...place.filter((q) => q.silent).map((q) => ({ start: +(q.start + 0.02).toFixed(3), end: +(q.end - 0.02).toFixed(3) })), ...timed.silences.filter((s) => !place.some((q) => q.silent && s.start < q.end + 1 && s.end > q.start - 1))].sort((a, b) => a.start - b.start);
    bed = await directMusic({ music: timed, duration, project: tools.project, account: tools.account, before: await readJson<MusicBed>(path.join(dir, 'bed.json')) });
    if (bed) { await saveJson(path.join(dir, 'bed.json'), bed); await drawMusicBed({ ffmpegBin: tools.ffmpegBin, bed, duration, levelDb: await voiceLevel(tools.ffmpegBin, path.join(dir, 'voice.wav')) - MUSIC_UNDER_VOICE, output: bedFile }); }
  }
  const mix = path.join(dir, 'mix.wav'); await saveJson(path.join(dir, 'mix.json'), { voice: path.join(dir, 'voice.wav'), bed: bed ? bedFile : null, duration, shots: reel.shots, sfx, assets: path.join(repo, 'assets', 'motion-sfx'), out: mix });
  await runTool(tools.python, ['-I', path.join(repo, 'server', 'miniature_audio.py'), 'mix', path.join(dir, 'mix.json')], tools);
  const output = path.join(dir, 'reel.mp4'); // the camera reels' loudness
  await runTool(tools.ffmpegBin, ['-nostdin', '-v', 'error', '-y', '-i', video, '-i', mix, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', `${output}.part.mp4`], tools); await fs.rename(`${output}.part.mp4`, output);
  return { video: output, cover, duration, words, bed, signoff: home.signoff };
}

export function miniatureCaptionPrompt(input: { title: string; lines: MiniLine[]; cast: MiniatureCast; doctors: string[]; notes?: string; field?: string }) {
  const names = input.doctors.map((id) => input.cast.members[id].label).join(' and ');
  return `You write the Instagram post caption for a finished comedy reel "${input.title}" on the page of ${names}, dentist${input.doctors.length > 1 ? 's' : ''} in Kerala. ${input.lines.some((line) => !input.doctors.some((id) => input.cast.members[id].name === line.who)) ? 'A cartoon friend (made up, not a patient) says funny wrong things about teeth and the doctor answers.' : 'The two doctors talk about what people often believe.'}

WHAT IS SAID:
"""${input.lines.filter((line) => !line.silent).map((line) => `${line.who}: ${line.text}`).join('\n')}"""

- caption: in the reel's language: Malayalam words in Malayalam script and English words in English letters, as people write them. The first line is a hook that plays on the joke. Then 2-4 short lines with the real point, only facts that are said in the reel. The last line asks a question or invites a share${input.lines.some((line) => /\bDM\b/.test(line.text)) ? ', and says they can DM a doubt' : ''}. Line breaks between lines, 0-3 emoji, no hashtags here.
- Never a price, a phone number, a promise ("best", "painless", "permanent", "guaranteed", "100%") or a brand name.
- hashtags: 7-10, each starting with #, English plus #malayalam and #kerala, about this topic.${input.field ? `\n${input.field}` : ''}${input.notes ? `\nTHE OWNER ASKS: ${input.notes}` : ''}`;
}

// ---- "Write it for me": the owner's own brief for these conversations (scripts pack, 2026-12-27) ---------------------
export type MiniScript = { title: string; lines: Array<{ who: string; line: string; how: string; see: string; big: string }> };
export const MINI_SCRIPT_SCHEMA = obj({ title: str, lines: many(obj({ who: str, line: str, how: str, see: str, big: str })) }) as Record<string, unknown>;
/** One line each, the way the owner edits it: "Name (how): line". */
export const miniScriptText = (script: MiniScript) => script.lines.map((l) => `${l.who.replace(/^Dr\.?\s*/i, '')}${l.how ? ` (${l.how.replace(/[():]/g, ' ').trim()})` : ''}: ${l.line.replace(/\s+/g, ' ').trim()}`).join('\n');
export function miniScriptPrompt(topic: string, cast: MiniatureCast, doctors: string[]) {
  const names = doctors.map((id) => cast.members[id].name); const couple = names.length > 1; const friends = Object.values(cast.members).filter((m) => m.kind === 'friend').map((m) => m.name);
  return `Write one funny, natural Malayalam Instagram reel as a real conversation ${couple ? `between Dr. ${names[0]} and Dr. ${names[1]}, a married couple who are both dentists in Kerala. They tease each other gently and laugh about what people believe; a patient is only quoted, never named` : `between Dr. ${names[0]}, a calm, polite young dentist in a small Kerala town, and ONE friend. Pick the friend who fits: ${friends.join(', ')}`}.

THE REEL IS ABOUT
${topic}

WHO TALKS
- Only these two, each in their own voice. No narrator; nobody tells the story from outside.
${couple ? '- Quick back and forth; one is sure of the funny belief people have, the other turns it round.' : `- The friend is completely sure of a wrong idea, for a reason that makes sense to them, and digs deeper with every answer. The friend says "Doctor-േ", never the first name; never "എടാ" or "എടീ".\n- ${names[0]}: calm, quick, gentle humour. The shortest replies are the funniest.`}
- One idea runs through the reel and the last joke brings it back in an unexpected way. No joke about how someone looks.
${couple ? '' : `- One place where ${names[0]} says nothing: line = "(silent look)".\n`}- Spoken central Kerala Malayalam as friends around 25-32 talk, mostly 2-8 words a line; English only for words people say in English, in English letters.

SHAPE: 40-48 seconds, 85-100 spoken words. The first line is the silliest, most confident sentence, in the middle of the talk. The one dental fact comes in one or two short lines. At the end the doctor turns to the viewer with one natural question and a warm low-pressure ending such as "check first, then decide; a doubt? DM ചെയ്യ്".

RULES: only well-known, careful dental facts; the doctor corrects anything wrong. No prices, brand names, patient stories, before/after or promised results. Never best, painless, permanent, guaranteed or 100%.

who = the first name only. how = 2-4 English words for how it is said (add "to camera" for lines to the viewer). see = one pose or prop. big = 1-3 words for the screen.`;
}
