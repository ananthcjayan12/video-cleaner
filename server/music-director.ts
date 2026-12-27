/**
 * The music director (owner, 2026-12-27: "make all our practireels sound section handled like a professional music
 * director"). Every reel had the same quiet 16 s loop. Now the planner names the mood of each part of the talk, and this
 * module scores the reel from a library of real recordings, the way Story Studio did (studio/music.py):
 *
 * - 1-4 parts per reel, each with a track that fits its mood, never one the account's last reels used;
 * - each part starts at a calm or a big passage to match its strength, and the track's own lift lands on the reveal word;
 * - tracks of the same speed change over on the beat; any other change is a short breath of silence, never a clash;
 * - a mood that comes back brings its recording back, like a theme;
 * - complete silence where the planner asks for it (a punchline, a shock line);
 * - the last part ends on the track's own last note when it has one.
 *
 * Levels follow the voice: about 9 dB under it in pauses, pushed down to about 17 dB under it while someone talks (the
 * sidechain in reel-sound.ts). The tracks live in ~/.video-cleaner/music (scripts/analyze-music.py writes manifest.json);
 * they are never in the repo, which is public. Without the library a reel gets the old loop, so music never stops a reel.
 */
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const MUSIC_MOODS = {
  comedy: 'jokes, silly ideas, cheeky moments',
  curious: 'light explaining, a question, how something works',
  joy: 'weddings, celebrations, a happy smile',
  wonder: 'a new idea, technology, a transformation',
  triumph: 'a win, a big reveal, a confident answer',
  warm: 'caring advice, reassurance, the invitation at the end',
  calm: 'quiet reflection, a gentle explanation',
  sad: 'pain, worry, regret, a problem that hurts',
  tension: 'a warning, a countdown, a reveal coming',
  mystery: 'a myth, a hidden cause, a suspicious look',
  drama: 'a serious turning point, a costly mistake',
  action: 'panic, a rush, fast steps',
} as const;
export type MusicMood = keyof typeof MUSIC_MOODS;
export type MusicStrength = 1 | 2 | 3;
/** What the planner returns; word ids, so a cut or a speed change never moves it off its word. */
export type MusicPlan = { serious: boolean; parts: Array<{ wordId: string; mood: MusicMood; strength: MusicStrength }>; silences: Array<{ wordId: string; seconds: number }>; reveal?: string };
/** The same on the reel's clock. */
export type TimedMusic = { serious: boolean; parts: Array<{ at: number; mood: MusicMood; strength: MusicStrength }>; silences: Array<{ start: number; end: number }>; reveal?: number };
export type MusicTrack = { id: string; title: string; artist: string; family: string; moods: MusicMood[]; bpm: number; file: string; seconds: number; firstBeat: number; from: number; to: number; ending?: boolean; lifts: number[]; energy: number[] };
/** One stretch of one track. `land`: a moment in the track that must fall on a moment of the reel. */
export type MusicSegment = { track: string; mood: MusicMood; start: number; end: number; offset: number; fadeIn: number; fadeOut: number; land?: { at: number; lift: number } };
export type MusicBed = { version: 1; segments: MusicSegment[]; silences: Array<{ start: number; end: number }>; /** What the bed was scored from: the same key keeps the same tracks on a redo. */ key: string };

const MOOD_IDS = Object.keys(MUSIC_MOODS) as MusicMood[];
/** Where to look when a mood has no free track. */
const NEAR: Record<MusicMood, MusicMood[]> = {
  comedy: ['joy', 'curious'], curious: ['wonder', 'calm'], joy: ['triumph', 'warm'], wonder: ['curious', 'triumph'], triumph: ['joy', 'wonder'], warm: ['calm', 'joy'],
  calm: ['warm', 'curious'], sad: ['calm', 'warm'], tension: ['mystery', 'drama'], mystery: ['tension', 'curious'], drama: ['tension', 'action'], action: ['tension', 'drama'],
};
const MAX_PARTS = 4; const MIN_PART = 5; const SHORTEST = 4; // asked for / accepted (seconds)
const MAX_SILENCES = 3;
const BREATH = 0.35; // quiet before a change between tracks that do not share a speed
const HISTORY = 5; // reels of the account whose tracks are avoided
const round = (n: number) => Math.round(n * 1000) / 1000;
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/* ------------------------------------------------------------------ what the planner is asked */
export const MUSIC_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['serious', 'parts', 'silences', 'revealWordId'],
  properties: {
    serious: { type: 'boolean' },
    parts: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['wordId', 'mood', 'strength'], properties: { wordId: { type: 'string' }, mood: { type: 'string', enum: MOOD_IDS }, strength: { type: 'integer', enum: [1, 2, 3] } } } },
    silences: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['wordId', 'seconds'], properties: { wordId: { type: 'string' }, seconds: { type: 'number' } } } },
    revealWordId: { type: 'string' },
  },
} as const;
export const musicPrompt = (duration: number) => [
  'MUSIC: you are also the music director. Real recordings are picked from your plan; you only say what the viewer should feel. Never write track names or volumes.',
  `- music.parts: ${duration < 25 ? '1-2' : '2-4'} parts that follow the story (for example a problem, the turn, the advice, the invitation). Each: wordId where it starts (the first part starts on the first word; put a change on the first word of a sentence where the story really turns; at least ${MIN_PART} s each), mood, and strength 1 = gentle, 2 = normal, 3 = the peak (at most one part).`,
  `  moods: ${MOOD_IDS.map((id) => `${id} (${MUSIC_MOODS[id]})`).join('; ')}.`,
  '- music.serious: true when the reel is about pain, illness, loss or a frightening problem. Then never use comedy.',
  `- music.silences: 0-${MAX_SILENCES} moments where ALL music stops so one line hits hard (a punchline, a shocking number, a one-word answer): the wordId where the line starts and seconds 0.4-1.5. Only when the line earns it; [] is fine.`,
  '- music.revealWordId: the one word where the big answer or result lands, so the music can open up exactly there; "" if there is none.',
].join('\n');

/** Keep what can be used: known words in order, known moods; undefined when nothing is left. */
export function cleanMusicPlan(raw: any, wordIds: Iterable<string>): MusicPlan | undefined {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.parts)) return undefined;
  const order = new Map([...wordIds].map((id, i) => [id, i])); const serious = raw.serious === true; let last = -1;
  const parts: MusicPlan['parts'] = [];
  for (const part of raw.parts) {
    const at = order.get(part?.wordId); if (at === undefined || at <= last || !MOOD_IDS.includes(part.mood)) continue;
    const mood: MusicMood = serious && part.mood === 'comedy' ? 'curious' : part.mood; last = at;
    parts.push({ wordId: part.wordId, mood, strength: [1, 2, 3].includes(part.strength) ? part.strength : 2 });
    if (parts.length >= MAX_PARTS) break;
  }
  if (!parts.length) return undefined;
  const silences = (Array.isArray(raw.silences) ? raw.silences : []).filter((s: any) => order.has(s?.wordId) && Number(s.seconds) > 0)
    .slice(0, MAX_SILENCES).map((s: any) => ({ wordId: s.wordId as string, seconds: clamp(Number(s.seconds), 0.4, 1.5) }));
  return { serious, parts, silences, ...(order.has(raw.revealWordId) ? { reveal: raw.revealWordId as string } : {}) };
}

/** The plan on the edited reel. `at` gives a word's time there, or undefined when the word was cut. */
export function timeMusic(plan: MusicPlan, at: (wordId: string) => number | undefined): TimedMusic | undefined {
  const parts = plan.parts.flatMap((part) => { const time = at(part.wordId); return time === undefined ? [] : [{ at: time, mood: part.mood, strength: part.strength }]; }).sort((a, b) => a.at - b.at);
  if (!parts.length) return undefined;
  const silences = plan.silences.flatMap((s) => { const time = at(s.wordId); return time === undefined ? [] : [{ start: round(Math.max(0, time - 0.12)), end: round(time - 0.12 + s.seconds) }]; });
  const reveal = plan.reveal ? at(plan.reveal) : undefined;
  return { serious: plan.serious, parts, silences, ...(reveal !== undefined ? { reveal } : {}) };
}

/** Reels planned before the music director, or whose plan came without music: a curious start, warm from two thirds on. */
export function defaultMusic(duration: number, words: Array<{ start: number; end: number }> = []): TimedMusic {
  const start: TimedMusic['parts'] = [{ at: 0, mood: 'curious', strength: 2 }];
  if (duration >= 25) {
    const wanted = duration * 0.62; // on the longest pause near there, so it does not change in the middle of a sentence
    const near = words.slice(1).map((word, i) => ({ at: word.start, gap: word.start - words[i].end })).filter((w) => Math.abs(w.at - wanted) < 5);
    start.push({ at: near.sort((a, b) => b.gap - a.gap)[0]?.at ?? wanted, mood: 'warm', strength: 2 });
  }
  return { serious: false, parts: start, silences: [] };
}

/* ------------------------------------------------------------------ choosing tracks and where they start */
/** Small stable number from a text (a reel's id), so a redo picks the same way. */
const hash = (text: string) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const mean = (list: number[]) => list.reduce((sum, n) => sum + n, 0) / Math.max(1, list.length);

/** Parts that are too short join the one before; the first starts at 0; at most what fits the length. */
function tidyParts(parts: TimedMusic['parts'], duration: number) {
  const most = duration < 25 ? 2 : MAX_PARTS; const out: TimedMusic['parts'] = [];
  for (const part of parts) {
    const prev = out.at(-1); const at = out.length ? part.at : 0;
    if (prev && (at - prev.at < SHORTEST || duration - at < SHORTEST || out.length >= most || prev.mood === part.mood)) { if (prev.mood === part.mood) prev.strength = Math.max(prev.strength, part.strength) as MusicStrength; continue; }
    out.push({ ...part, at });
  }
  return out;
}

/** Where in the track a part of `length` seconds starts (seconds into the file). */
function startIn(track: MusicTrack, length: number, strength: MusicStrength, closing: boolean) {
  const last = Math.max(track.from, track.to - length);
  if (closing && track.ending) return Math.max(track.from, track.to - length); // its own last note ends the reel
  if (strength === 2 || last - track.from < 2) return track.from;
  const windows: Array<{ at: number; level: number }> = [];
  for (let at = Math.ceil(track.from); at <= last; at += 1) windows.push({ at, level: mean(track.energy.slice(at, at + 8)) });
  if (!windows.length) return track.from;
  if (strength === 3) return Math.max(track.from, windows.reduce((best, w) => (w.level > best.level ? w : best)).at - 1);
  const sorted = windows.map((w) => w.level).sort((a, b) => a - b); const calm = sorted[Math.floor(sorted.length / 3)];
  return (windows.find((w) => w.level <= calm && w.level > -45) ?? windows[0]).at;
}
/** Move a start to the nearest beat of the track (`beat` = position inside the beat it must have, 0 = on it). */
function onBeat(track: MusicTrack, offset: number, beat = 0) {
  const length = 60 / track.bpm; const base = track.firstBeat + beat;
  let at = base + Math.round((offset - base) / length) * length; if (at < Math.max(0, track.from - length)) at += length;
  return round(Math.max(0, at));
}

/**
 * Score a reel. Pure: the same input gives the same bed.
 * `recent`: track ids of the account's last reels, newest first. `keep`: the tracks this reel already has, part by part.
 */
export function scoreReel(input: { music: TimedMusic; duration: number; library: MusicTrack[]; seed: string; recent?: string[]; keep?: string[]; key?: string }): MusicBed | null {
  const { duration, library } = input; if (!library.length || !(duration > 0)) return null;
  const byId = new Map(library.map((track) => [track.id, track])); const recent = input.recent ?? []; const parts = tidyParts(input.music.parts, duration);
  if (!parts.length) return null;
  const used = new Set<string>(); const segments: MusicSegment[] = []; const seed = hash(input.seed);
  const families = [...new Set(library.map((track) => track.family))].sort();
  // Both families in turn over an account's reels: the one its last reels used less goes first.
  const uses = (family: string) => recent.filter((id) => byId.get(id)?.family === family).length;
  const lead = [...families].sort((a, b) => uses(a) - uses(b) || ((seed + families.indexOf(a)) % families.length) - ((seed + families.indexOf(b)) % families.length))[0];
  const pick = (mood: MusicMood, index: number, length: number, prev?: MusicTrack) => {
    const kept = input.keep?.[index] ? byId.get(input.keep[index]) : undefined; if (kept && !used.has(kept.id)) return kept;
    const moods: MusicMood[] = [mood, ...NEAR[mood]]; const last = index === parts.length - 1;
    const scored = library.filter((track) => !used.has(track.id) && track.moods.some((m) => moods.includes(m)) && !(input.music.serious && track.moods.includes('comedy') && mood !== 'comedy'))
      .map((track) => {
        const place = track.moods.indexOf(mood); const seen = recent.indexOf(track.id);
        return { track, score: (place === 0 ? 10 : place > 0 ? 7 : 0) - (seen >= 0 ? 6 : 0) + (track.family === (prev?.family ?? lead) ? 2 : 0)
          + (track.to - track.from >= length ? 2 : -4) + (last && track.ending ? 1 : 0) + (hash(`${input.seed}:${track.id}`) % 100) / 50 };
      }).sort((a, b) => b.score - a.score || a.track.id.localeCompare(b.track.id));
    return scored[0]?.track ?? library.find((track) => !used.has(track.id)) ?? library[0];
  };
  parts.forEach((part, i) => {
    const end = parts[i + 1]?.at ?? duration; const prev = segments.at(-1); const prevTrack = prev && byId.get(prev.track);
    // A mood that comes back brings its recording back, like a theme in a film, and carries on where it stopped.
    const theme = segments.find((segment) => segment.mood === part.mood && segment !== prev);
    const track = theme ? byId.get(theme.track)! : pick(part.mood, i, end - part.at, prevTrack); used.add(track.id);
    const closing = i === parts.length - 1; const length = end - part.at;
    let offset = startIn(track, length, part.strength, closing); let land: MusicSegment['land'];
    if (theme && !(closing && track.ending)) { const stopped = theme.offset + theme.end - theme.start; if (stopped + length <= track.to) offset = stopped; }
    // The track opens up exactly on the reveal: the lift nearest to where this part would start anyway.
    const reveal = input.music.reveal;
    if (reveal !== undefined && reveal >= part.at + 1.5 && reveal < end - 1) {
      const into = reveal - part.at;
      const lift = track.lifts.filter((at) => at - into >= track.from && at - into + length <= track.seconds).sort((a, b) => Math.abs(a - into - offset) - Math.abs(b - into - offset))[0];
      if (lift !== undefined) { land = { at: round(reveal), lift }; offset = round(lift - into); }
    }
    // Two tracks of the same speed: the new one joins on the old one's beat and they cross over for one beat.
    const sameSpeed = Boolean(prev && prevTrack && Math.abs(prevTrack.bpm - track.bpm) < 0.5); const beat = 60 / track.bpm;
    if (!land && !(closing && track.ending && length <= track.to - track.from)) {
      const inBeat = sameSpeed ? (((prev!.offset + part.at - prev!.start - prevTrack!.firstBeat) % beat) + beat) % beat : 0;
      offset = onBeat(track, offset, inBeat);
    } else if (sameSpeed && prev) {
      // The new track cannot move (it lands on a word or a last note): the change becomes a breath instead.
      const drift = Math.abs((((offset - track.firstBeat) - (prev.offset + part.at - prev.start - prevTrack!.firstBeat)) % beat + beat) % beat);
      if (Math.min(drift, beat - drift) > 0.06) { prev.end = round(part.at - BREATH); prev.fadeOut = 0.3; }
    }
    if (prev && prev.end === part.at) {
      if (sameSpeed) { prev.end = round(Math.min(duration, part.at + beat)); prev.fadeOut = round(beat); }
      else { prev.end = round(part.at - BREATH); prev.fadeOut = 0.3; }
    }
    const joined = Boolean(prev && prev.end > part.at);
    segments.push({ track: track.id, mood: part.mood, start: round(part.at), end: round(end), offset: round(offset), fadeIn: joined ? round(beat / 2) : i ? 0.02 : 0.05, fadeOut: 0, ...(land ? { land } : {}) });
  });
  const last = segments.at(-1)!; const rings = byId.get(last.track)!; // a track that closes on its own last note is only cut clean
  last.fadeOut = rings.ending && Math.abs(last.offset + last.end - last.start - rings.to) < 0.1 ? 0.4 : Math.min(1.4, (last.end - last.start) / 3);
  const silences = input.music.silences.filter((s) => s.start < duration - 1).map((s) => ({ start: round(s.start), end: round(Math.min(duration, s.end)) }));
  return { version: 1, segments, silences, key: input.key ?? '' };
}

/** The bed for a reel played `speed` times faster: the changes come earlier, the music keeps its own speed. */
export function scaleBed(bed: MusicBed, speed: number): MusicBed {
  const t = (n: number) => round(n / speed);
  return { ...bed, silences: bed.silences.map((s) => ({ start: t(s.start), end: t(s.end) })), segments: bed.segments.map((s) => {
    const start = t(s.start); const land = s.land && { at: t(s.land.at), lift: s.land.lift };
    return { ...s, start, end: t(s.end), ...(land ? { land, offset: round(Math.max(0, land.lift - (land.at - start))) } : {}) };
  }) };
}

/* ------------------------------------------------------------------ the library on disk */
export const musicDir = () => process.env.PRACTIREEL_MUSIC_DIR || path.join(process.env.VIDEO_CLEANER_CONFIG_DIR || path.join(os.homedir(), '.video-cleaner'), 'music');
export async function loadMusicLibrary(dir = musicDir()): Promise<MusicTrack[]> {
  const list = await fs.readFile(path.join(dir, 'manifest.json'), 'utf8').then((text) => JSON.parse(text) as MusicTrack[], () => []);
  if (!Array.isArray(list)) return [];
  const there = await Promise.all(list.map((track) => /^[\w-]+\.mp3$/.test(track.file) ? fs.stat(path.join(dir, track.file)).then((stat) => stat.size > 0, () => false) : false));
  return list.filter((_, i) => there[i]);
}

/** Which tracks each account's reels used, newest first (also the private record for a credit or a swap). */
type History = Record<string, Array<{ project: string; tracks: string[]; at: string }>>;
const historyFile = () => path.join(musicDir(), 'used.json');
const loadHistory = () => fs.readFile(historyFile(), 'utf8').then((text) => JSON.parse(text) as History, () => ({} as History));
let writing: Promise<unknown> = Promise.resolve();
export async function recentTracks(account: string, exceptProject: string) {
  return ((await loadHistory())[account] ?? []).filter((item) => item.project !== exceptProject).slice(0, HISTORY).flatMap((item) => item.tracks);
}
export function rememberTracks(account: string, project: string, tracks: string[]) {
  const next = writing.then(async () => {
    const all = await loadHistory();
    all[account] = [{ project, tracks, at: new Date().toISOString() }, ...(all[account] ?? []).filter((item) => item.project !== project)].slice(0, 400);
    await fs.writeFile(`${historyFile()}.tmp`, JSON.stringify(all, null, 1)); await fs.rename(`${historyFile()}.tmp`, historyFile());
  });
  writing = next.catch(() => undefined); return next;
}

/** Score a reel from the library, keeping its tracks when it was scored from the same plan before. Null: use the old loop. */
export async function directMusic(input: { music: TimedMusic; duration: number; project: string; account: string; before?: MusicBed | null }): Promise<MusicBed | null> {
  try {
    const library = await loadMusicLibrary(); if (!library.length) return null;
    const key = input.music.parts.map((part) => `${part.mood}${part.strength}`).join(' ');
    const keep = input.before?.key === key ? input.before.segments.map((segment) => segment.track) : undefined;
    const bed = scoreReel({ music: input.music, duration: input.duration, library, seed: input.project, recent: await recentTracks(input.account, input.project), keep, key });
    if (bed) await rememberTracks(input.account, input.project, bed.segments.map((segment) => segment.track)).catch((error) => console.error('[music] saving the used tracks failed:', error));
    return bed;
  } catch (error) { console.error('[music] scoring failed (the old music bed is used):', error); return null; }
}

/* ------------------------------------------------------------------ drawing the bed */
const RATE = 48000;
/** Decode a stretch of a track to 48 kHz stereo floats: rumble off, a small dip where speech is clearest. */
function decode(ffmpegBin: string, file: string, from: number, seconds: number) {
  return new Promise<Float32Array>((resolve, reject) => {
    execFile(ffmpegBin, ['-nostdin', '-hide_banner', '-loglevel', 'error', '-ss', from.toFixed(3), '-i', file, '-t', seconds.toFixed(3), '-map', '0:a:0', '-af', 'highpass=f=45,equalizer=f=2200:t=q:w=1.2:g=-3', '-ac', '2', '-ar', String(RATE), '-f', 'f32le', 'pipe:1'],
      { encoding: 'buffer', maxBuffer: 256 * 1024 * 1024 }, (error, stdout) => {
        if (error) return reject(error);
        const bytes = new Uint8Array(stdout.byteLength - (stdout.byteLength % 4)); bytes.set(stdout.subarray(0, bytes.length)); resolve(new Float32Array(bytes.buffer));
      });
  });
}
/** Average level (dB) of what is heard: the quiet half-seconds do not count. */
function levelOf(samples: Float32Array) {
  const block = RATE; const powers: number[] = [];
  for (let i = 0; i + block <= samples.length; i += block) { let sum = 0; for (let j = i; j < i + block; j += 1) sum += samples[j] * samples[j]; powers.push(sum / block); }
  if (!powers.length) return -20;
  const top = Math.max(...powers); const heard = powers.filter((p) => p > top / 100);
  return 10 * Math.log10(Math.max(1e-9, heard.reduce((sum, p) => sum + p, 0) / heard.length));
}

/**
 * Write the bed as a 48 kHz stereo WAV, `levelDb` loud (average, dBFS). Each part is brought to the same level, so a loud
 * recording never follows a whisper, but a quiet passage is lifted by at most 9 dB: its own build-up stays.
 */
export async function drawMusicBed(options: { ffmpegBin: string; bed: MusicBed; duration: number; levelDb: number; output: string; dir?: string }) {
  const { bed, duration } = options; const dir = options.dir ?? musicDir(); const library = new Map((await loadMusicLibrary(dir)).map((track) => [track.id, track]));
  const frames = Math.ceil(duration * RATE); const mix = new Float32Array(frames * 2);
  await Promise.all(bed.segments.map(async (segment) => {
    const track = library.get(segment.track); if (!track) throw new Error(`Music track ${segment.track} is missing`);
    const length = Math.min(segment.end, duration) - segment.start; if (length <= 0) return;
    let samples = await decode(options.ffmpegBin, path.join(dir, track.file), segment.offset, length);
    const wanted = Math.floor(length * RATE) * 2;
    if (samples.length < wanted) { // the recording ends first: carry on from its start, crossed over for half a second
      const cross = Math.min(RATE, samples.length); const joined = new Float32Array(wanted); joined.set(samples.subarray(0, wanted)); let at = samples.length;
      while (at < wanted) {
        const more = await decode(options.ffmpegBin, path.join(dir, track.file), track.from, Math.min(track.to - track.from, (wanted - at + cross) / 2 / RATE)); if (more.length <= cross) break;
        const begin = Math.max(0, at - cross); for (let i = 0; i < at - begin; i += 1) { const k = i / (at - begin); joined[begin + i] = joined[begin + i] * Math.cos(k * Math.PI / 2) + more[i] * Math.sin(k * Math.PI / 2); }
        const rest = more.subarray(at - begin, at - begin + wanted - at); joined.set(rest, at); at += rest.length;
      }
      samples = joined;
    }
    const gain = 10 ** (Math.min(options.levelDb - levelOf(samples), options.levelDb + 20 + 9) / 20); // +20: a mastered track is about -20 dB on average here
    const count = Math.min(samples.length / 2, wanted / 2); const first = Math.round(segment.start * RATE); const fadeIn = segment.fadeIn * RATE; const fadeOut = segment.fadeOut * RATE;
    for (let i = 0; i < count && first + i < frames; i += 1) {
      const up = fadeIn && i < fadeIn ? Math.sin(i / fadeIn * Math.PI / 2) : 1; const left = count - i; const down = fadeOut && left < fadeOut ? Math.sin(left / fadeOut * Math.PI / 2) : 1;
      const g = gain * up * down; mix[(first + i) * 2] += samples[i * 2] * g; mix[(first + i) * 2 + 1] += samples[i * 2 + 1] * g;
    }
  }));
  // Silences are complete: 30 ms out, 60 ms back in.
  for (const silence of bed.silences) {
    const out = 0.03 * RATE; const back = 0.06 * RATE; const from = Math.max(0, Math.round(silence.start * RATE - out)); const to = Math.min(frames, Math.round(silence.end * RATE + back));
    for (let i = from; i < to; i += 1) {
      const a = clamp((silence.start * RATE - i) / out, 0, 1); const b = clamp((i - silence.end * RATE) / back, 0, 1); const g = Math.max(a, b);
      mix[i * 2] *= g; mix[i * 2 + 1] *= g;
    }
  }
  const data = Buffer.alloc(44 + mix.length * 2); data.write('RIFF', 0); data.writeUInt32LE(36 + mix.length * 2, 4); data.write('WAVEfmt ', 8); data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(2, 22);
  data.writeUInt32LE(RATE, 24); data.writeUInt32LE(RATE * 4, 28); data.writeUInt16LE(4, 32); data.writeUInt16LE(16, 34); data.write('data', 36); data.writeUInt32LE(mix.length * 2, 40);
  for (let i = 0; i < mix.length; i += 1) data.writeInt16LE(Math.round(clamp(mix[i], -0.98, 0.98) * 32767), 44 + i * 2);
  await fs.writeFile(options.output, data);
}
/** How far under the voice the music sits in a pause (dB); the voice pushes it further down while someone talks. */
export const MUSIC_UNDER_VOICE = 9;
/** Loudness of the voice (LUFS), to set the music from. */
export async function voiceLevel(ffmpegBin: string, file: string) {
  const text = await new Promise<string>((resolve) => execFile(ffmpegBin, ['-nostdin', '-hide_banner', '-i', file, '-af', 'ebur128', '-f', 'null', '-'], { maxBuffer: 64 * 1024 * 1024 }, (_error, _out, stderr) => resolve(String(stderr))));
  const found = [...text.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1); const level = found ? Number(found[1]) : NaN;
  return Number.isFinite(level) && level > -45 ? level : -16;
}
