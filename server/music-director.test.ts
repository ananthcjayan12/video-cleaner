import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { cleanMusicPlan, defaultMusic, directMusic, drawMusicBed, loadMusicLibrary, scaleBed, scoreReel, timeMusic, type MusicMood, type MusicTrack, type TimedMusic } from './music-director.js';
import { buildMotionPrompt, validateMotionPlan } from './reel-motion.js';
import { mixReelSound, scaleSoundPlan } from './reel-sound.js';

const track = (id: string, family: string, moods: MusicMood[], more: Partial<MusicTrack> = {}): MusicTrack => ({ id, title: id, artist: 'x', family, moods, bpm: 100, file: `${id}.mp3`, seconds: 60, firstBeat: 0.1, from: 0, to: 58, lifts: [20], energy: Array.from({ length: 60 }, (_, i) => (i < 18 ? -20 : i < 40 ? -12 : -16)), ...more });
const LIBRARY = [track('own-warm', 'own', ['warm', 'calm'], { ending: true }), track('own-funny', 'own', ['comedy', 'joy']), track('own-tense', 'own', ['tension', 'mystery']), track('own-curious', 'own', ['curious', 'wonder']),
  track('km-funny', 'km', ['comedy'], { bpm: 140 }), track('km-calm', 'km', ['calm', 'warm'], { bpm: 77 }), track('km-odd', 'km', ['mystery', 'curious'], { bpm: 87 }), track('km-sad', 'km', ['sad', 'drama'], { bpm: 47 })];
const music = (parts: Array<[number, MusicMood, 1 | 2 | 3]>, more: Partial<TimedMusic> = {}): TimedMusic => ({ serious: false, parts: parts.map(([at, mood, strength]) => ({ at, mood, strength })), silences: [], ...more });
const STORY = music([[0, 'comedy', 2], [12, 'tension', 3], [24, 'warm', 2]]);

test('the planner answer is cleaned: known words in order, known moods, no comedy in a serious reel', () => {
  const ids = ['a', 'b', 'c'];
  const plan = cleanMusicPlan({ serious: true, parts: [{ wordId: 'a', mood: 'comedy', strength: 9 }, { wordId: 'zz', mood: 'warm', strength: 1 }, { wordId: 'c', mood: 'warm', strength: 1 }, { wordId: 'b', mood: 'sad', strength: 1 }], silences: [{ wordId: 'b', seconds: 9 }, { wordId: 'q', seconds: 1 }], revealWordId: 'c' }, ids)!;
  assert.deepEqual(plan, { serious: true, parts: [{ wordId: 'a', mood: 'curious', strength: 2 }, { wordId: 'c', mood: 'warm', strength: 1 }], silences: [{ wordId: 'b', seconds: 1.5 }], reveal: 'c' });
  for (const bad of [null, {}, { parts: 'x' }, { parts: [{ wordId: 'a', mood: 'metal' }] }]) assert.equal(cleanMusicPlan(bad, ids), undefined);
});

test('parts whose word was cut are dropped, silences start just before their word', () => {
  const timed = timeMusic({ serious: false, parts: [{ wordId: 'a', mood: 'joy', strength: 2 }, { wordId: 'cut', mood: 'warm', strength: 2 }], silences: [{ wordId: 'b', seconds: 1 }], reveal: 'b' }, (id) => ({ a: 0, b: 7 } as Record<string, number>)[id])!;
  assert.deepEqual(timed, { serious: false, parts: [{ at: 0, mood: 'joy', strength: 2 }], silences: [{ start: 6.88, end: 7.88 }], reveal: 7 });
});

test('every part gets a different track that fits its mood and the reel is covered to its end', () => {
  for (const seed of ['a', 'b', 'c', 'd', 'e']) {
    const bed = scoreReel({ music: STORY, duration: 36, library: LIBRARY, seed })!;
    assert.equal(bed.segments.length, 3); assert.equal(new Set(bed.segments.map((s) => s.track)).size, 3);
    bed.segments.forEach((s, i) => assert.ok(LIBRARY.find((t) => t.id === s.track)!.moods.includes(STORY.parts[i].mood), `${s.track} for ${s.mood}`));
    assert.equal(bed.segments[0].start, 0); assert.equal(bed.segments.at(-1)!.end, 36);
    bed.segments.slice(1).forEach((s, i) => assert.ok(s.start - bed.segments[i].end <= 0.36 && bed.segments[i].end - s.start <= 0.61));
    for (const s of bed.segments) assert.ok(s.offset >= 0 && s.offset + s.end - s.start <= 60.6, JSON.stringify(s));
  }
});

test('tracks of one speed cross over on the beat; different speeds change through a breath', () => {
  const own = LIBRARY.filter((t) => t.family === 'own').map((t) => ({ ...t, lifts: [], ending: false, firstBeat: t.id === 'own-tense' ? 0.33 : 0.1 }));
  const [a, b] = scoreReel({ music: music([[0, 'comedy', 2], [12.17, 'tension', 2]]), duration: 30, library: own, seed: 's' })!.segments;
  assert.ok(a.end > b.start, 'they overlap');
  const phase = (at: number, first: number) => (((at - first) % 0.6) + 0.6) % 0.6;
  const drift = Math.abs(phase(a.offset + b.start, 0.1) - phase(b.offset, 0.33)); assert.ok(Math.min(drift, 0.6 - drift) < 0.01, `drift ${drift}`);
  const mixed = scoreReel({ music: music([[0, 'sad', 2], [12, 'comedy', 2]]), duration: 30, library: LIBRARY.filter((t) => t.family === 'km'), seed: 's' })!.segments;
  assert.equal(mixed[0].end, 11.65);
});

test("the track's lift lands on the reveal word, also when the reel is made faster", () => {
  const bed = scoreReel({ music: music([[0, 'curious', 2], [14, 'tension', 2]], { reveal: 21 }), duration: 32, library: LIBRARY.filter((t) => t.family === 'own'), seed: 'x' })!;
  const hit = bed.segments[1]; assert.equal(hit.land?.lift, 20); assert.ok(Math.abs(hit.offset + (21 - hit.start) - 20) < 0.002);
  const fast = scaleBed(bed, 1.2).segments[1]; assert.ok(Math.abs(fast.offset + (21 / 1.2 - fast.start) - 20) < 0.003);
  assert.equal(scaleSoundPlan({ cues: [], duration: 32, outro: null, bed }, 1.2).bed!.segments.at(-1)!.end, 26.667);
});

test("the last part ends on the track's own last note", () => {
  const last = scoreReel({ music: music([[0, 'curious', 2], [20, 'warm', 2]]), duration: 40, library: LIBRARY.filter((t) => t.family === 'own'), seed: 'x' })!.segments.at(-1)!;
  assert.equal(last.track, 'own-warm'); assert.equal(last.offset + last.end - last.start, 58);
});

test('a mood that comes back brings its recording back', () => {
  const [a, b, c] = scoreReel({ music: music([[0, 'comedy', 2], [12, 'tension', 2], [24, 'comedy', 2]]), duration: 36, library: LIBRARY, seed: 'x' })!.segments;
  assert.equal(a.track, c.track); assert.notEqual(a.track, b.track); assert.ok(c.offset > a.offset + 11);
});

test('short reels get fewer parts and very short parts join the one before', () => {
  assert.equal(scoreReel({ music: music([[0, 'comedy', 2], [6, 'tension', 2], [12, 'warm', 2]]), duration: 20, library: LIBRARY, seed: 'x' })!.segments.length, 2);
  assert.equal(scoreReel({ music: music([[0, 'comedy', 2], [2, 'tension', 2], [29, 'warm', 2]]), duration: 30, library: LIBRARY, seed: 'x' })!.segments.length, 1);
});

test("tracks of the account's last reels are avoided, both families are used in turn, a redo keeps its tracks", () => {
  const first = scoreReel({ music: STORY, duration: 36, library: LIBRARY, seed: 'x' })!.segments.map((s) => s.track);
  const next = scoreReel({ music: STORY, duration: 36, library: LIBRARY, seed: 'x', recent: first })!.segments.map((s) => s.track);
  assert.notEqual(next[0], first[0]);
  assert.deepEqual(scoreReel({ music: STORY, duration: 37, library: LIBRARY, seed: 'x', recent: first, keep: first })!.segments.map((s) => s.track), first);
  const families = { own: 0, km: 0 } as Record<string, number>; let recent: string[] = [];
  for (let i = 0; i < 20; i += 1) { const used = scoreReel({ music: music([[0, 'comedy', 2], [15, 'calm', 2]]), duration: 32, library: LIBRARY, seed: `r${i}`, recent })!.segments.map((s) => s.track); used.forEach((id) => { families[id.split('-')[0]] += 1; }); recent = [...used, ...recent].slice(0, 10); }
  assert.ok(Math.min(families.own, families.km) >= 14, JSON.stringify(families));
});

test('a plan without music still gets a score, and an empty library means the old loop', async () => {
  const words = [{ start: 0, end: 17 }, { start: 19.5, end: 28 }]; const plan = defaultMusic(30, words); assert.deepEqual(plan.parts.map((p) => p.at), [0, 19.5]);
  assert.equal(defaultMusic(15).parts.length, 1); assert.equal(scoreReel({ music: plan, duration: 30, library: [], seed: 'x' }), null);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'music-')); process.env.PRACTIREEL_MUSIC_DIR = dir;
  try { assert.equal(await directMusic({ music: plan, duration: 30, project: 'p', account: 'a' }), null); } finally { delete process.env.PRACTIREEL_MUSIC_DIR; await fs.rm(dir, { recursive: true }); }
});

test('the motion planner is asked for music and keeps it', () => {
  const words = [{ id: 'w1', text: 'Hello.', at: 0 }, { id: 'w2', text: 'There', at: 6 }];
  assert.match(buildMotionPrompt({ words, broll: [], duration: 30 }), /music\.parts: 2-4 parts/);
  const plan = validateMotionPlan({ music: { serious: false, parts: [{ wordId: 'w1', mood: 'joy', strength: 1 }], silences: [], revealWordId: '' } }, new Set(['w1', 'w2']), []);
  assert.deepEqual(plan.music, { serious: false, parts: [{ wordId: 'w1', mood: 'joy', strength: 1 }], silences: [] });
  assert.equal(validateMotionPlan({}, new Set(['w1']), []).music, undefined);
});

test('drawn and mixed: heard in pauses, lower under words, silent where asked; a missing track falls back to the loop', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'music-')); process.env.PRACTIREEL_MUSIC_DIR = dir; const ff = process.env.FFMPEG_BIN || 'ffmpeg';
  const make = (file: string, source: string) => execFileSync(ff, ['-v', 'error', '-y', '-f', 'lavfi', '-i', source, '-ar', '48000', path.join(dir, file)]);
  const level = (file: string, from: number, seconds: number, freq?: number) => { const raw = execFileSync(ff, ['-v', 'error', '-ss', String(from), '-t', String(seconds), '-i', file, ...(freq ? ['-af', `bandpass=f=${freq}:t=h:w=60,bandpass=f=${freq}:t=h:w=60,bandpass=f=${freq}:t=h:w=60`] : []), '-ac', '2', '-f', 'f32le', '-'], { maxBuffer: 1 << 26 }); const x = new Float32Array(new Uint8Array(raw).buffer); return 10 * Math.log10(x.reduce((s, v) => s + v * v, 0) / x.length + 1e-12); };
  try {
    make('one.mp3', 'sine=f=300:d=8'); make('two.mp3', 'sine=f=500:d=20');
    const list = [track('one', 'own', ['curious'], { seconds: 8, to: 8 }), track('two', 'own', ['warm'], { seconds: 20, to: 20 })];
    await fs.writeFile(path.join(dir, 'manifest.json'), JSON.stringify([...list, track('gone', 'own', ['joy'])])); assert.equal((await loadMusicLibrary()).length, 2);
    const seg = (id: string, start: number, end: number) => ({ track: id, mood: 'curious' as MusicMood, start, end, offset: 0, fadeIn: 0.02, fadeOut: 0 });
    const bed = { version: 1 as const, key: '', segments: [seg('one', 0, 12), seg('two', 12, 20)], silences: [{ start: 14, end: 15 }] }; const wav = path.join(dir, 'bed.wav');
    await drawMusicBed({ ffmpegBin: ff, bed, duration: 20, levelDb: -24, output: wav });
    for (const at of [1, 9, 17]) assert.ok(Math.abs(level(wav, at, 1) + 24) < 1.5, `level at ${at}: ${level(wav, at, 1)}`); // 9 s: past the end of an 8 s track
    assert.ok(level(wav, 14.05, 0.9) < -80, 'silence is silent');
    // A "voice" (1 kHz) in the first 6 s, then a pause.
    make('voice.wav', "aevalsrc='0.2*sin(2*PI*1000*t)*lt(t,6)':d=20"); const output = path.join(dir, 'mix.m4a'); const speech = path.join(dir, 'voice.wav');
    await mixReelSound({ ffmpegBin: ff, speech, cues: [], duration: 20, output, bed });
    assert.ok(level(output, 9, 2, 300) - level(output, 3, 2, 300) > 5, 'the music comes up in the pause'); assert.ok(level(output, 14.1, 0.7) < -60);
    await mixReelSound({ ffmpegBin: ff, speech, cues: [], duration: 20, output, bed: { ...bed, segments: [seg('gone', 0, 20)] } }); assert.ok((await fs.stat(output)).size > 1000);
    assert.deepEqual((await fs.readdir(dir)).filter((name) => name.includes('.bed.')), []);
  } finally { delete process.env.PRACTIREEL_MUSIC_DIR; await fs.rm(dir, { recursive: true }); }
});
