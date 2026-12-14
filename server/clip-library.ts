import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import type { OwnMedia } from './hybrid-reel.js';

const exec = promisify(execFile);

/**
 * The doctor's clip library (owner, 2026-12-14; Pooja first): short real clips of the doctor (reactions, gestures,
 * hands, specialty actions), filmed once from a scene list and reused across AI reels in place of AI face moments
 * and AI pictures. A scene with no clip yet is simply made by AI as before, so no reel ever waits for a clip.
 * The scene list is the "Doctor clip library" shot list given to doctors (scene codes C1-C30, H1-H12, D/P/A/M1-10, V1-V9).
 *
 * Files: brands/<account>/clip-library/index.json + <clip id>.mp4. Shared sample photos (one realistic AI-made doctor for
 * every account): clip-scenes/<code>.png under the config folder.
 */

export type ScenePack = 'core' | 'hands' | 'dental' | 'physio' | 'ayurveda' | 'general' | 'voice';
export type Scene = { code: string; pack: ScenePack; name: string; how: string; usedFor: string;
  /** hands: a close shot of hands/objects (the sample picture and the check know it is not a face shot). */
  shot?: 'hands';
  /** voice: a signature line said to camera with real sound (kept for a later step; never used as a silent clip). */
  voice?: boolean;
  /** empty: the scene has nobody in it (the sample photo shows the empty spot, not the doctor). */
  empty?: boolean };

const s = (code: string, pack: ScenePack, name: string, how: string, usedFor: string, extra: Partial<Scene> = {}): Scene => ({ code, pack, name, how, usedFor, ...extra });

export const SCENES: Scene[] = [
  // Core 30: reactions
  s('C1', 'core', 'The stare', 'Neutral, serious face into the lens. Hold 3 s, then a slight lean in.', 'the hook: "listen carefully"'),
  s('C2', 'core', 'Lean in', 'Start upright, lean toward the lens, eyebrows up a little.', '"here is the part nobody tells you"'),
  s('C3', 'core', 'Phone frown', 'Read your phone, frown, slow head shake, then look up at the lens.', 'a myth or a WhatsApp forward'),
  s('C4', 'core', 'Phone laugh', 'Read your phone, laugh, then look up at the lens.', 'a funny myth'),
  s('C5', 'core', 'Raised eyebrow', 'One eyebrow up, a slight head tilt, looking into the lens.', '"really?" moments'),
  s('C6', 'core', 'Thinking', 'Look off to the side, hand on chin, then back to the lens.', '"most people think..."'),
  s('C7', 'core', 'Surprise', 'Eyes widen, hand to chest.', 'the twist in the middle'),
  s('C8', 'core', 'Warm reassurance', 'A soft smile and a slow nod into the lens.', '"don\'t worry, this is common"'),
  s('C9', 'core', 'Gentle facepalm', 'Hand to forehead with a small smile.', 'a common mistake'),
  // Core 30: gestures
  ...[1, 2, 3, 4, 5].map((n) => s(`C${9 + n}`, 'core', `Counting ${n}`, `Raise ${n} finger${n > 1 ? 's' : ''} beside your face, hold, lower.`, `list item ${n}, "ranking your choices"`)),
  s('C15', 'core', 'Thumbs up', 'Thumbs up with a nod.', 'the right way'),
  s('C16', 'core', 'No', 'A head shake with a finger wag.', 'the wrong way'),
  s('C17', 'core', 'Point up', 'Point to the empty space above your head and look at it.', 'on-screen text appears'),
  s('C18', 'core', 'Point down', 'Point down to the bottom of the screen and smile.', '"comment PDF", the caption'),
  s('C19', 'core', 'Stop', 'Palm toward the lens.', '"stop doing this"'),
  s('C20', 'core', 'This or that', 'Open the left hand, then the right, like weighing two things.', 'comparing two options'),
  s('C21', 'core', 'Ranking levels', 'Flat hand high, then middle, then low, in one clip.', 'tiers: best, okay, worst'),
  s('C22', 'core', 'Secret', 'Finger to lips, then a small smile.', '"what doctors rarely say"'),
  s('C23', 'core', 'Show the phone', 'Hold your phone to the lens, screen facing out, a plain green picture on full screen.', 'a screenshot or forward shown inside the phone'),
  // Core 30: transitions and text space
  s('C24', 'core', 'Walk in', 'Step in from the side, stop on your mark, look at the lens.', 'the opening'),
  s('C25', 'core', 'Lens cover', 'Cover the lens with your palm, then pull it away.', 'a cut between two points'),
  s('C26', 'core', 'Look up', 'Writing at the desk, then look up at the lens.', 'starting a new point'),
  s('C27', 'core', 'Turn around', 'Start with your back to the camera, turn and face it.', 'a reveal'),
  s('C28', 'core', 'Walk out', 'Nod, then walk out of the frame.', 'the last second'),
  s('C29', 'core', 'Low in frame', 'Sit lower so your head is in the bottom half, look up at the empty space and nod.', 'long on-screen text over you'),
  s('C30', 'core', 'Empty spot', 'Your usual spot with nobody in it, 6 s.', 'title cards and the disclosure card', { empty: true }),
  // Hands and desk: any doctor
  s('H1', 'hands', 'Writing notes', 'Pen on a plain notepad, a few words, no names.', '"write this down"', { shot: 'hands' }),
  s('H2', 'hands', 'Washing hands', 'At the sink, 5 s, soap visible.', 'hygiene, start of the day', { shot: 'hands' }),
  s('H3', 'hands', 'Gloves on', 'Pull on gloves and snap the cuff.', '"let\'s look closer"', { shot: 'hands' }),
  s('H4', 'hands', 'Typing', 'Hands on a laptop keyboard, screen not visible.', 'research, "I looked it up"', { shot: 'hands' }),
  s('H5', 'hands', 'Checking the watch', 'Turn the wrist and look at the watch.', 'timing: "for 2 minutes", "every 6 months"', { shot: 'hands' }),
  s('H6', 'hands', 'Chai cup', 'Pick up a cup of tea, sip, put it down.', 'daily habits, the morning routine', { shot: 'hands' }),
  s('H7', 'hands', 'Sugar and sweets', 'Pick up a sweet, look at it, put it back.', 'diet and sugar', { shot: 'hands' }),
  s('H8', 'hands', 'Glass of water', 'Pour and hold up a glass of water.', 'drinking water, after meals', { shot: 'hands' }),
  s('H9', 'hands', 'Reading a report', 'Hold a blank sheet or folder and nod at it. No real report.', '"your report says..."', { shot: 'hands' }),
  s('H10', 'hands', 'Calendar', 'Flip a desk calendar or tick a date.', 'follow-ups, "once a year"', { shot: 'hands' }),
  s('H11', 'hands', 'Phone scroll', 'Thumb scrolling a phone, screen facing you.', 'Instagram and Google myths', { shot: 'hands' }),
  s('H12', 'hands', 'Two objects', 'Hold two everyday objects side by side, brands hidden.', 'comparing choices', { shot: 'hands' }),
  // Dental
  s('D1', 'dental', 'Brushing angle', 'On a teeth model, brush at 45 degrees along the gum line.', 'how to brush', { shot: 'hands' }),
  s('D2', 'dental', 'Flossing', 'Floss on the model in a C-shape around one tooth.', 'flossing', { shot: 'hands' }),
  s('D3', 'dental', 'Pea-size paste', 'Squeeze a pea-size amount onto a dry brush, close up.', 'how much toothpaste', { shot: 'hands' }),
  s('D4', 'dental', "Kids' brush", "Hold a small kids' brush next to an adult one.", "children's teeth", { shot: 'hands' }),
  s('D5', 'dental', 'Pointing on the model', 'Point with a probe to the gum line, then a back tooth.', 'where a problem starts', { shot: 'hands' }),
  s('D6', 'dental', 'Material samples', 'Hold up crown or filling samples one by one.', 'ranking your choices: crowns, fillings', { shot: 'hands' }),
  s('D7', 'dental', 'X-ray to the light', 'Hold a dental X-ray (a panoramic X-ray of the teeth and jaw) up to the window, no name visible, and look at it.', 'what the X-ray shows'),
  s('D8', 'dental', 'Mirror and probe', 'Hold the mirror and probe up to the lens.', 'a check-up'),
  s('D9', 'dental', 'Empty chair', 'The empty dental chair, the light switching on.', 'a visit to the dentist'),
  s('D10', 'dental', 'Brush change', 'Hold an old splayed brush next to a new one, drop the old one in the bin.', 'when to change your brush', { shot: 'hands' }),
  // Physiotherapy
  s('P1', 'physio', 'Phone neck', 'Sit hunched over a phone, then straighten up.', 'phone neck, posture'),
  s('P2', 'physio', 'Desk posture', 'Slumped at a desk, then the correct position.', 'sitting posture'),
  s('P3', 'physio', 'Lifting', 'Lift a box by bending the back (wrong), then with the knees (right).', 'lifting safely'),
  s('P4', 'physio', 'Neck stretch', 'A slow side neck stretch.', 'stretches'),
  s('P5', 'physio', 'Resistance band', 'One band exercise, 3 slow repetitions.', 'exercises'),
  s('P6', 'physio', 'Foam roller', 'Roll the calf or thigh for 5 s.', 'muscle tightness'),
  s('P7', 'physio', 'Spine model', 'Point to the lower back on a spine model.', 'back pain', { shot: 'hands' }),
  s('P8', 'physio', 'Knee model', 'Bend a knee model and point to the joint.', 'knee pain', { shot: 'hands' }),
  s('P9', 'physio', 'Ice and heat', 'Hold up an ice pack, then a hot pack.', 'ice or heat', { shot: 'hands' }),
  s('P10', 'physio', 'Sit to stand', 'Stand up from a chair without using the hands.', 'strength test'),
  // Ayurveda
  s('A1', 'ayurveda', 'Herbs on a tray', 'Arrange fresh leaves and roots on a steel tray.', 'herbs', { shot: 'hands' }),
  s('A2', 'ayurveda', 'Grinding', 'Grind with a mortar and pestle for 5 s.', 'preparing medicine', { shot: 'hands' }),
  s('A3', 'ayurveda', 'Pouring oil', 'Pour warm oil into a small bowl, close up.', 'oils, massage', { shot: 'hands' }),
  s('A4', 'ayurveda', 'Measuring powder', 'Measure a spoon of powder into a cup.', 'dosage', { shot: 'hands' }),
  s('A5', 'ayurveda', 'Copper vessel', 'Pour water from a copper vessel into a glass.', 'water, daily routine', { shot: 'hands' }),
  s('A6', 'ayurveda', 'Turmeric', 'Hold up fresh turmeric, then the powder.', 'kitchen remedies', { shot: 'hands' }),
  s('A7', 'ayurveda', 'Steaming kettle', 'A kettle steaming, a herbal tea poured.', 'herbal drinks', { shot: 'hands' }),
  s('A8', 'ayurveda', 'Picking a leaf', 'Pick a leaf from a plant in the garden.', 'plants and seasons', { shot: 'hands' }),
  s('A9', 'ayurveda', 'Banana leaf meal', 'A plain meal laid on a banana leaf, from above.', 'diet', { shot: 'hands' }),
  s('A10', 'ayurveda', 'Writing a herb list', 'Write herb names on a notepad.', 'remedies', { shot: 'hands' }),
  // General medicine
  s('M1', 'general', 'Stethoscope on', 'Put the stethoscope around the neck.', 'a check-up'),
  s('M2', 'general', 'BP cuff', 'Wrap a BP cuff on your own arm.', 'blood pressure', { shot: 'hands' }),
  s('M3', 'general', 'Glucometer', 'Hold up a glucometer, screen turned away.', 'sugar testing', { shot: 'hands' }),
  s('M4', 'general', 'Thermometer', 'Shake or press a thermometer and hold it up.', 'fever', { shot: 'hands' }),
  s('M5', 'general', 'Pill organiser', 'Open a weekly pill box, unbranded.', 'medicines on time', { shot: 'hands' }),
  s('M6', 'general', 'Reading a label', 'Turn a bottle in your hand, brand hidden, read the back.', 'reading labels', { shot: 'hands' }),
  s('M7', 'general', 'Weighing scale', 'Step onto a scale, number not shown.', 'weight'),
  s('M8', 'general', 'Walking outside', 'A brisk walk past the camera.', 'exercise'),
  s('M9', 'general', 'Plate portions', 'Point to portions on a plate (vegetables, rice, protein).', 'diet', { shot: 'hands' }),
  s('M10', 'general', 'Sleep', 'Switch off a bedside lamp.', 'sleep', { shot: 'hands' }),
  // Signature lines (real voice; a later step uses them with their sound)
  s('V1', 'voice', 'Your name and registration', '"I\'m Dr. [name], [degree], Reg. No. [number]."', 'the disclosure on every post', { voice: true }),
  s('V2', 'voice', 'Comment PDF', '"Comment PDF and I\'ll send you the guide."', 'the freebie ask', { voice: true }),
  s('V3', 'voice', 'Send this', '"Send this to someone who needs it."', 'the send moment', { voice: true }),
  s('V4', 'voice', 'Save this', '"Save this for later."', 'checklists', { voice: true }),
  s('V5', 'voice', 'Myth or fact', '"Myth or fact?"', 'the myth series opener', { voice: true }),
  s('V6', 'voice', 'Let me rank these', '"Let me rank these for you."', 'the ranking opener', { voice: true }),
  s('V7', 'voice', 'What I would do', '"Here\'s what I would do."', 'the advice turn', { voice: true }),
  s('V8', 'voice', 'The last one', '"Wait, the last one surprises most people."', 'the halfway beat', { voice: true }),
  s('V9', 'voice', 'Follow', '"Follow for one simple tip every day."', 'series intros and pinned reels', { voice: true }),
];

export const PACK_NAMES: Record<ScenePack, string> = {
  core: 'Core 30: face and gestures', hands: 'Hands and desk', dental: 'Dental', physio: 'Physiotherapy', ayurveda: 'Ayurveda',
  general: 'General medicine', voice: 'Signature lines (with your voice)',
};
export const sceneByCode = (code: string) => SCENES.find((scene) => scene.code === code);

/** The packs a doctor films: core, hands, their specialty, the signature lines. */
export function packsFor(niche: string | undefined): ScenePack[] {
  const n = String(niche ?? '').toLowerCase();
  const specialty: ScenePack = /dent/.test(n) ? 'dental' : /physio/.test(n) ? 'physio' : /ayur/.test(n) ? 'ayurveda' : 'general';
  return ['core', 'hands', specialty, 'voice'];
}

// ---------------------------------------------------------------- the library on disk
export type LibraryClip = { id: string; code: string; file: string; seconds: number; width: number; height: number; createdAt: string;
  /** ok = used in reels; retake = the check found a problem (reason says what); it is never used. */
  status: 'ok' | 'retake'; reason?: string;
  /** take n of the same upload (slow / normal / big). */
  take?: number; upload?: string };
export type ClipUse = { clipId: string; projectId: string; at: string };
export type ClipIndex = { clips: LibraryClip[]; uses: ClipUse[] };

export const libraryDir = (brandsDir: string, account: string) => path.join(brandsDir, account.replace(/[^a-zA-Z0-9_-]/g, ''), 'clip-library');
export async function loadIndex(dir: string): Promise<ClipIndex> {
  const raw = await fs.readFile(path.join(dir, 'index.json'), 'utf8').then((text) => JSON.parse(text) as Partial<ClipIndex>, () => ({}) as Partial<ClipIndex>);
  return { clips: Array.isArray(raw.clips) ? raw.clips : [], uses: Array.isArray(raw.uses) ? raw.uses : [] };
}
export async function saveIndex(dir: string, index: ClipIndex) {
  await fs.mkdir(dir, { recursive: true });
  const tmp = path.join(dir, 'index.json.tmp');
  await fs.writeFile(tmp, JSON.stringify({ clips: index.clips, uses: index.uses.slice(-2000) }, null, 1));
  await fs.rename(tmp, path.join(dir, 'index.json'));
}

// ---------------------------------------------------------------- choosing clips for a reel
const DAY = 86_400_000;
/** A clip is used at most once a week per account and never in two reels in a row. */
export const REUSE_DAYS = 7;
export const MAX_CANDIDATES = 12;

/**
 * Clips the director may use in the next reel: good silent clips, not used in the last 7 days nor in the account's
 * last reel, one per scene (the least used, then the newest), at most 12, core gestures first.
 */
export function pickCandidates(index: ClipIndex, now = Date.now(), packs?: ScenePack[]): LibraryClip[] {
  const recent = new Set(index.uses.filter((use) => now - Date.parse(use.at) < REUSE_DAYS * DAY).map((use) => use.clipId));
  const lastProject = [...index.uses].sort((a, b) => a.at.localeCompare(b.at)).at(-1)?.projectId;
  const inLast = new Set(index.uses.filter((use) => use.projectId === lastProject).map((use) => use.clipId));
  const count = (id: string) => index.uses.filter((use) => use.clipId === id).length;
  const order = new Map(SCENES.map((scene, i) => [scene.code, i]));
  const best = new Map<string, LibraryClip>();
  for (const clip of index.clips) {
    const scene = sceneByCode(clip.code);
    if (!scene || scene.voice || clip.status !== 'ok' || recent.has(clip.id) || inLast.has(clip.id)) continue;
    if (packs && !packs.includes(scene.pack)) continue;
    const have = best.get(clip.code);
    if (!have || count(clip.id) < count(have.id) || (count(clip.id) === count(have.id) && clip.createdAt > have.createdAt)) best.set(clip.code, clip);
  }
  return [...best.values()].sort((a, b) => (order.get(a.code) ?? 999) - (order.get(b.code) ?? 999)).slice(0, MAX_CANDIDATES);
}

/** A library clip as one of the director's own items (optional to use, at most once). */
export function asOwnMedia(clip: LibraryClip): OwnMedia {
  const scene = sceneByCode(clip.code)!;
  return { id: `L${clip.code}`, kind: 'video', file: clip.file, name: `${clip.code} ${scene.name}`, note: '', seconds: clip.seconds, width: clip.width, height: clip.height,
    shows: `the doctor herself, real footage, silent: ${scene.how} Fits: ${scene.usedFor}.`, library: true };
}

/** After a plan: which library clips the reel used (kept for the once-a-week rule). */
export function recordUses(index: ClipIndex, projectId: string, clipIds: string[], at = new Date().toISOString()) {
  index.uses = index.uses.filter((use) => use.projectId !== projectId); // a redo replaces that reel's uses
  for (const clipId of new Set(clipIds)) index.uses.push({ clipId, projectId, at });
  return index;
}

/** How many AI face moments a reel still gets when real clips can stand in for them. */
export function faceCountWithClips(count: number, candidates: number) {
  return candidates >= 6 ? Math.min(count, 1) : candidates >= 3 ? Math.max(1, count - 2) : count;
}

/**
 * What to film next (10 at most): scenes with no good clip, core first, then the doctor's specialty, hands, lines;
 * then a fresh version of the scenes used most in the last 4 weeks (they hit the once-a-week limit first).
 */
export function filmNext(index: ClipIndex, packs: ScenePack[], now = Date.now(), limit = 10) {
  const good = new Set(index.clips.filter((clip) => clip.status === 'ok').map((clip) => clip.code));
  const rank: ScenePack[] = ['core', ...packs.filter((p) => p !== 'core' && p !== 'hands' && p !== 'voice'), 'hands', 'voice'];
  const missing = SCENES.filter((scene) => packs.includes(scene.pack) && !good.has(scene.code))
    .sort((a, b) => rank.indexOf(a.pack) - rank.indexOf(b.pack));
  const byCode = new Map(index.clips.map((clip) => [clip.id, clip.code]));
  const used = new Map<string, number>();
  for (const use of index.uses) if (now - Date.parse(use.at) < 28 * DAY) { const code = byCode.get(use.clipId); if (code) used.set(code, (used.get(code) ?? 0) + 1); }
  const fresh = [...used.entries()].filter(([code]) => good.has(code)).sort((a, b) => b[1] - a[1]).map(([code]) => sceneByCode(code)!).filter(Boolean);
  return [...missing.map((scene) => ({ code: scene.code, why: 'not filmed yet' })), ...fresh.map((scene) => ({ code: scene.code, why: 'used most: film another version' }))].slice(0, limit);
}

// ---------------------------------------------------------------- adding a clip
export type ClipCheck = { matches: boolean; problems: string[]; takes: Array<{ start: number; end: number }> };

export function checkPrompt(scene: Scene, seconds: number) {
  return [
    `A doctor filmed this ${seconds.toFixed(1)} s clip for a reusable clip library. The scene asked for: "${scene.name}: ${scene.how}"${scene.shot === 'hands' ? ' (a close shot of hands and objects)' : ''}.`,
    scene.voice ? 'This scene is a line said to camera with real sound.' : 'This scene must be SILENT: the doctor is not talking (lips closed or a natural smile), because a voice-over plays over it later.',
    'Answer three things:',
    '1. matches: does the clip show this scene, done clearly?',
    '2. problems: list only real problems, each in a few plain words for the doctor: "filmed sideways", "too dark", "shaky", "blurry", '
      + '"a patient or another person is visible", "a logo, brand or clinic sign can be read", "a name or report can be read"'
      + `${scene.voice ? '' : ', "you are talking (this scene is silent)"'}. Empty when fine.`,
    '3. takes: the separate takes of the action in the clip (up to 3, e.g. slow, normal, big), each 2-6 s and including about half a second of stillness before and after. One take when the clip holds one.',
    'Answer JSON only: {"matches":true,"problems":[],"takes":[{"start":0.0,"end":4.0}]}',
  ].join('\n');
}

export function cleanCheck(raw: unknown, seconds: number): ClipCheck {
  const r = (raw ?? {}) as { matches?: unknown; problems?: unknown; takes?: unknown };
  const problems = Array.isArray(r.problems) ? r.problems.map((p) => String(p).trim().slice(0, 80)).filter(Boolean).slice(0, 4) : [];
  const takes = (Array.isArray(r.takes) ? r.takes : []).map((t) => ({ start: Math.max(0, Number((t as { start?: unknown }).start)), end: Math.min(seconds, Number((t as { end?: unknown }).end)) }))
    .filter((t) => Number.isFinite(t.start) && Number.isFinite(t.end) && t.end - t.start >= 1.5)
    .map((t) => ({ start: Math.round(t.start * 100) / 100, end: Math.round(Math.min(t.end, t.start + 8) * 100) / 100 }))
    .sort((a, b) => a.start - b.start)
    .filter((t, i, all) => i === 0 || t.start >= all[i - 1].end - 0.05)
    .slice(0, 3);
  return { matches: r.matches !== false, problems, takes };
}

type Probe = { seconds: number; width: number; height: number };
export async function probeClip(ffprobe: string, file: string): Promise<Probe> {
  const { stdout } = await exec(ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:stream_side_data=rotation:format=duration', '-of', 'json', file], { timeout: 60_000 });
  const j = JSON.parse(stdout) as { streams?: Array<{ width?: number; height?: number; side_data_list?: Array<{ rotation?: number }> }>; format?: { duration?: string } };
  const st = j.streams?.[0] ?? {}; const rot = Math.abs(Number(st.side_data_list?.find((d) => d.rotation !== undefined)?.rotation ?? 0)) % 180 === 90;
  const w = Number(st.width) || 0; const h = Number(st.height) || 0;
  return { seconds: Number(j.format?.duration) || 0, width: rot ? h : w, height: rot ? w : h };
}

/**
 * Adds an uploaded clip to the library: checks it (vertical; Gemini: the scene, the rules, the takes), cuts each take
 * into its own 1080x1920 clip (silent scenes lose their sound). Returns the clips added (status ok or retake).
 */
export async function addClip(options: {
  dir: string; code: string; source: string; uploadId: string; ffmpeg: string; ffprobe: string;
  check?: (scene: Scene, smallVideo: Buffer, seconds: number) => Promise<ClipCheck>; now?: Date;
}): Promise<LibraryClip[]> {
  const scene = sceneByCode(options.code); if (!scene) throw new Error(`Unknown scene ${options.code}.`);
  await fs.mkdir(options.dir, { recursive: true });
  const probe = await probeClip(options.ffprobe, options.source);
  if (!probe.seconds) throw new Error('This file has no video.');
  const createdAt = (options.now ?? new Date()).toISOString();
  const base = `${scene.code}-${createdAt.replace(/\D/g, '').slice(0, 14)}`;
  let problems: string[] = []; let takes: Array<{ start: number; end: number }> = [];
  if (probe.width > probe.height * 0.9) problems.push('filmed sideways: hold the phone upright');
  else if (options.check) {
    const small = path.join(options.dir, `${base}-check.mp4`);
    try {
      await exec(options.ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', options.source, '-t', '30', ...(scene.voice ? [] : ['-an']), '-vf', 'scale=-2:480,fps=6', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', small], { timeout: 180_000 });
      const result = await options.check(scene, await fs.readFile(small), Math.min(30, probe.seconds));
      problems = result.matches ? result.problems : [`this doesn't look like "${scene.name}"`, ...result.problems];
      takes = result.takes;
    } catch (error) {
      console.error(`[clip-library] check ${scene.code}:`, error); // no check: keep the clip as it is
    } finally { await fs.rm(small, { force: true }); }
  }
  if (!takes.length) takes = [{ start: 0, end: Math.min(probe.seconds, 8) }];
  const out: LibraryClip[] = [];
  for (const [i, take] of takes.entries()) {
    const id = `${base}${takes.length > 1 ? `-${i + 1}` : ''}`; const file = path.join(options.dir, `${id}.mp4`);
    const len = Math.max(0.5, take.end - take.start);
    await exec(options.ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', take.start.toFixed(2), '-i', options.source, '-t', len.toFixed(2),
      ...(scene.voice ? ['-c:a', 'aac', '-b:a', '160k'] : ['-an']),
      '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1', '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file], { timeout: 300_000 });
    out.push({ id, code: scene.code, file, seconds: Math.round(len * 100) / 100, width: 1080, height: 1920, createdAt, status: problems.length ? 'retake' : 'ok',
      ...(problems.length ? { reason: problems.join('; ') } : {}), ...(takes.length > 1 ? { take: i + 1 } : {}), upload: options.uploadId });
  }
  const index = await loadIndex(options.dir);
  index.clips.push(...out);
  await saveIndex(options.dir, index);
  return out;
}

export async function removeClip(dir: string, id: string) {
  const index = await loadIndex(dir);
  const clip = index.clips.find((item) => item.id === id); if (!clip) return false;
  index.clips = index.clips.filter((item) => item.id !== id);
  await saveIndex(dir, index);
  // A clip a reel already used stays on disk, so a redo of that reel still finds it.
  if (!index.uses.some((use) => use.clipId === id)) await fs.rm(clip.file, { force: true });
  return true;
}

// ---------------------------------------------------------------- shared sample pictures (one realistic doctor)
// Owner, 2026-12-14: realistic photos, not illustrations, so the pose is easy to copy; one shared doctor for every account
// (an AI-made person, the same in every picture: doctor.png is drawn first and attached to every sample). Guide only: never posted.
export const sampleFile = (configDir: string, code: string) => path.join(configDir, 'clip-scenes', `${code.replace(/[^A-Z0-9]/gi, '')}.png`);
export const referenceFile = (configDir: string) => path.join(configDir, 'clip-scenes', 'doctor.png');
const PHOTO = 'A realistic photo, like a sharp still from a phone video: a bright, clean clinic room with soft daylight and a plain light wall behind. Natural skin and hands, correct fingers.';
export function referencePrompt() {
  return [
    'A vertical 9:16 photo of one friendly South Indian woman doctor in her early thirties, from the waist up, looking into the camera with a calm smile.',
    'She wears a white doctor\'s coat over a plain saree, a stethoscope around her neck, her hair tied back.',
    PHOTO,
    'No text, no logos, no other people.',
  ].join('\n');
}
export function samplePrompt(scene: Scene) {
  if (scene.empty) return [
    'A vertical 9:16 photo for a doctors\' filming guide: the doctor\'s usual filming spot with NOBODY in it.',
    'The same clinic room as in the attached photo (same wall, window and chair), the phone camera on a stand pointing at it, the chair empty.',
    PHOTO,
    'No people at all. No text, no letters, no numbers, no logos.',
  ].join('\n');
  return [
    'A vertical 9:16 photo for a doctors\' filming guide that shows ONE pose to copy.',
    'The doctor is the SAME woman as in the attached photo: same face, hair, coat and saree.',
    PHOTO,
    scene.shot === 'hands'
      ? 'Frame it as a close shot from chest height or from above a desk: her hands (white coat sleeves) and the objects fill the middle of the frame.'
      : 'Frame it like a phone video on a stand: her head in the upper middle of the frame, from the waist up, some empty space above her head.',
    `The pose: ${scene.how}`,
    'Her face shows exactly the expression this pose describes (a frown is a frown, not a smile).',
    'If the pose has a movement, show the key moment of it and add one simple white curved arrow for the direction.',
    'No text, no letters, no numbers, no logos, no patients, no other people.',
  ].join('\n');
}
