import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildCutawayPrompt, cutawayFlowPrompt, cutawaySwitchesFrom, fitClip, flowSeconds, keyframePrompt, flowMotion, loadCast, placeCutaways, timeCutawayBeats, type CutawayPlan } from './cutaways.js';
import { updateWorkspace, type WorkspaceFile } from './workspaces.js';

// 60 words, one every 0.5 s: w0 at 0.0 s … w59 at 29.5 s (a 30 s talk).
const words = Array.from({ length: 60 }, (_, i) => ({ id: `w${i}`, text: `word${i}`, start: i * 0.5, end: i * 0.5 + 0.4 }));
const on = cutawaySwitchesFrom({ pixar: { on: true, share: 0.4 }, stick: { on: true, maxScenes: 2 } })!;
const pixar = (a: number, b: number, extra = {}) => ({ kind: 'pixar' as const, startWordId: `w${a}`, endWordId: `w${b}`, frame: 'Pallu waves', motion: 'Pallu waves', cast: ['pallu', 'nobody'], ...extra });
const stick = (a: number, b: number) => ({ kind: 'stick' as const, startWordId: `w${a}`, endWordId: `w${b}` });

test('cut-away switches: defaults, limits, both off = none', () => {
  assert.deepEqual(cutawaySwitchesFrom({}), { pixar: { on: true, share: 0.4 }, stick: { on: true, maxScenes: 2 } });
  assert.deepEqual(cutawaySwitchesFrom({ pixar: { share: 5 }, stick: { maxScenes: 0 } }), { pixar: { on: true, share: 0.7 }, stick: { on: true, maxScenes: 1 } });
  assert.equal(cutawaySwitchesFrom({ pixar: { on: false }, stick: { on: false } }), undefined);
  assert.equal(cutawaySwitchesFrom(null), undefined);
});

test('accounts: the console switches cut-aways on and off', () => {
  const data: WorkspaceFile = { workspaces: [{ id: 'a', name: 'A', profile: 'in-house', createdAt: '' }], members: [] };
  assert.equal(updateWorkspace(data, 'a', { cutaways: { pixar: { on: true, share: 0.4 }, stick: { on: false } } }).cutaways?.pixar.share, 0.4);
  assert.equal(updateWorkspace(data, 'a', { cutaways: null }).cutaways, undefined);
});

test('cut-away director rules: a good plan passes', () => {
  // pixar 0-3.4, 6-9.4, 12-15.9 (≈ 11 s of 29.9 s ≈ 37%), stick 19-22.4
  const { beats, errors } = timeCutawayBeats([pixar(0, 6), pixar(12, 18), pixar(24, 31), stick(38, 44)], words, undefined, on, ['pallu']);
  assert.deepEqual(errors, []);
  assert.deepEqual(beats.map((b) => b.id), ['pixar-01', 'pixar-02', 'pixar-03', 'stick-04']);
  assert.deepEqual(beats[0].cast, ['pallu']); // unknown cast ids dropped
  assert.equal(beats[0].start, 0);
});

test('cut-away director rules: hook, share, gaps, closing ask, stick count', () => {
  const late = timeCutawayBeats([pixar(4, 10), stick(20, 26)], words, undefined, on).errors.join('\n');
  assert.match(late, /first beat must be a pixar beat/);
  assert.match(late, /pixar beats cover 3\.4 s; they must cover about 12 s/);
  const tight = timeCutawayBeats([pixar(0, 6), pixar(7, 13), stick(56, 59)], words, undefined, on).errors.join('\n');
  assert.match(tight, /keep at least 2 s of her face/);
  assert.match(tight, /keep the last 4 s on her face/);
  const sticks = timeCutawayBeats([pixar(0, 6), stick(12, 18), stick(24, 30), stick(36, 42)], words, undefined, on).errors.join('\n');
  assert.match(sticks, /at most 2 stick beats/);
  assert.match(timeCutawayBeats([pixar(0, 6)], words, undefined, { pixar: { on: false, share: 0.4 }, stick: { on: true, maxScenes: 1 } }).errors.join('\n'), /pixar beats are switched off/);
});

test("cut-away director rules: the creator's no-animation lines beat the hook rule", () => {
  const clear = [{ startWordId: 'w0', endWordId: 'w6', picture: true, why: 'show a picture on the hook' }];
  const ok = timeCutawayBeats([pixar(12, 18), pixar(24, 31), stick(38, 44)], words, undefined, on, ['pallu'], clear);
  assert.doesNotMatch(ok.errors.join('\n'), /first beat must be/); // no hook beat is fine when the hook is kept clear
  assert.equal(ok.clear[0].start, 0); assert.equal(ok.clear[0].picture, true);
  const bad = timeCutawayBeats([pixar(0, 6), pixar(12, 18)], words, undefined, on, ['pallu'], clear).errors.join('\n');
  assert.match(bad, /a line the creator keeps clear of animation/);
});

test('cut-away director prompt: share in seconds, cast, kept words only', () => {
  const keep = [{ startWordId: 'w0', endWordId: 'w19' }, { startWordId: 'w40', endWordId: 'w59' }];
  const prompt = buildCutawayPrompt({ words, keepRanges: keep, switches: on, cast: [{ id: 'pallu', name: 'Pallu the tooth', look: 'white molar', file: '/x.jpg' }], field: 'Dental', doctor: 'Dr. Pooja' });
  assert.match(prompt, /about 40% of the reel: 8 s in total/);
  assert.match(prompt, /pallu = Pallu the tooth \(white molar\)/);
  assert.match(prompt, /THE FIRST BEAT IS A PIXAR BEAT/);
  assert.doesNotMatch(prompt, /w25@/);
  assert.match(prompt, /w40@9\.90:word40/); // the kept talk's own clock
});

test('cut-aways land on the edited timeline (reordered and trimmed talk)', () => {
  // the cut played w30-w59 first (15 s), then w0-w29
  const ranges = [{ words: [30, 59] as [number, number], start: 15, end: 30 }, { words: [0, 29] as [number, number], start: 0, end: 15 }];
  const plan: CutawayPlan = { switches: on, keptSeconds: 30, beats: [
    { id: 'pixar-01', kind: 'pixar', startWordId: 'w30', endWordId: 'w36', start: 0, end: 3.4 },
    { id: 'stick-02', kind: 'stick', startWordId: 'w2', endWordId: 'w8', start: 0, end: 0 },
    { id: 'pixar-03', kind: 'pixar', startWordId: 'w50', endWordId: 'w59', start: 0, end: 0 }] };
  const placed = placeCutaways(plan, words, ranges, 30);
  assert.deepEqual(placed.map((p) => [p.beat.id, p.start, p.end]), [['pixar-01', 0, 3.52], ['pixar-03', 10, 15.02], ['stick-02', 16, 19.52]]);
});

test('Pixar keyframe and Flow prompts', () => {
  const beat = { id: 'pixar-01', kind: 'pixar' as const, startWordId: 'w0', endWordId: 'w6', start: 0, end: 3.4, frame: 'Germs attack Pallu', motion: 'germs charge', cast: ['pallu'] };
  const text = keyframePrompt(beat, [{ id: 'pallu', name: 'Pallu', look: '', file: '/a.jpg' }, { id: 'germ', name: 'Germ', look: '', file: '/b.jpg' }]);
  assert.match(text, /image 1 is Pallu/); assert.doesNotMatch(text, /Germ\b/); assert.match(text, /stylised 3D animated/); assert.match(text, /ONE WORLD SCALE/); assert.doesNotMatch(keyframePrompt({ ...beat, frame: 'A Pixar-style tooth' }, []), /Pixar/i);
  assert.equal(flowSeconds(beat), 4); assert.equal(flowSeconds({ start: 0, end: 6.8 }), 6);
  assert.match(flowMotion({ motion: 'germs charge', retake: 1 }), /^Very gentle.*germs charge Keep the start frame stable/);
  const flow = cutawayFlowPrompt({ clips: [{ id: 'pixar-01', upload: 'u.jpg', output: '/o.mp4', motion: 'germs charge', seconds: 4 }], account: 'me@example.com', downloads: '/d', resolution: '720p', host: 'Linux computer' });
  assert.match(flow, /Use ONLY me@example.com/); assert.match(flow, /about 8 credits/); assert.match(flow, /pixar-01: picture u\.jpg -> save as \/o\.mp4 · 4 s/);
});

test('cast: only listed members with a picture', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cast-'));
  const cast = path.join(dir, 'brands', 'c1', 'pixar-cast'); await fs.mkdir(cast, { recursive: true });
  await fs.writeFile(path.join(cast, 'pallu.jpg'), 'x');
  await fs.writeFile(path.join(cast, 'cast.json'), JSON.stringify({ cast: [{ id: 'pallu', name: 'Pallu', file: 'pallu.jpg' }, { id: 'ghost', name: 'Ghost', file: 'none.jpg' }, { id: 'bad id', file: 'pallu.jpg' }] }));
  assert.deepEqual((await loadCast('c1', dir)).map((c) => c.id), ['pallu']);
  assert.deepEqual(await loadCast('nobody', dir), []);
  await fs.rm(dir, { recursive: true, force: true });
});

test('a short Flow clip is slowed and held to fill its window; a long one is cut', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'fit-'));
  const src = path.join(dir, 'src.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=s=180x320:r=24:d=2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', src]);
  for (const [seconds, frames] of [[3.5, 105], [1, 30]] as const) {
    const out = path.join(dir, `out-${seconds}.mp4`);
    await fitClip({ ffmpegBin: 'ffmpeg', input: src, have: 2, seconds, output: out, w: 108, h: 192 });
    const probe = execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-select_streams', 'v', '-show_entries', 'stream=width,height,nb_read_frames', '-of', 'csv=p=0', out]).toString().trim();
    assert.equal(probe, `108,192,${frames}`);
  }
  await fs.rm(dir, { recursive: true, force: true });
});

test('new characters: clean ids, never a duplicate of the cast, at most 3; the prompt says the cast is no limit', async () => {
  const { cleanNewCast, addToCast, castReferencePrompt } = await import('./cutaways.js');
  const got = cleanNewCast([{ id: 'Nerve Guy', name: 'Nervy the nerve', look: 'yellow' }, { id: 'pallu', name: 'dup' }, { id: 'x', name: '' }, { id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }], ['pallu']);
  assert.deepEqual(got.map((c) => c.id), ['nerve_guy', 'a', 'b']);
  assert.match(castReferencePrompt(got[0]), /Nervy the nerve\. yellow/);
  const prompt = buildCutawayPrompt({ words, switches: on, cast: [], field: 'Dental' });
  assert.match(prompt, /The cast is NOT a limit/); assert.match(prompt, /MAKE EVERY FRAME INFORMATIVE/);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cast-add-'));
  await addToCast('c1', [{ ...got[0], file: '/x/nerve_guy.png' }], 'test', dir);
  await addToCast('c1', [{ ...got[0], file: '/x/nerve_guy.png' }], 'test', dir);
  const saved = JSON.parse(await fs.readFile(path.join(dir, 'brands', 'c1', 'pixar-cast', 'cast.json'), 'utf8'));
  assert.deepEqual(saved.cast.map((c: { id: string; file: string }) => [c.id, c.file]), [['nerve_guy', 'nerve_guy.png']]);
  await fs.rm(dir, { recursive: true, force: true });
});

test('cut-aways keep the FlossTales world: no humans, pictures check themselves', async () => {
  const { cleanNewCast, ANIMATABLE_FRAME, KEYFRAME_CHECK } = await import('./cutaways.js');
  const { codexRequestPrompt } = await import('./codex-first-images.js');
  const cast = cleanNewCast([{ id: 'baby_kunju', name: 'Kunju, the sleepy toddler', look: 'chubby cartoon toddler' }, { id: 'baby_tooth', name: 'Tiny, the first baby tooth', look: 'small white milk tooth' }, { id: 'kids_brush', name: "the kids' toothbrush", look: 'tiny hands' }], []);
  assert.deepEqual(cast.map((c) => c.id), ['baby_tooth', 'kids_brush']);
  assert.match(ANIMATABLE_FRAME, /NEVER humans/); assert.match(ANIMATABLE_FRAME, /Never tooth characters inside a face or mouth/);
  const text = codexRequestPrompt({ id: 'pixar-01', prompt: 'x', outputPath: '/o.png', aspect: '9:16', designed: true, check: KEYFRAME_CHECK });
  assert.match(text, /never photorealistic/); assert.doesNotMatch(text, /exact text and the logo/); assert.match(text, /open the picture you made and check it: no humans/);
});

test('scenes with a person, hand or inset are drawn again, not just re-animated', async () => {
  const { BREAKS_WORLD } = await import('./cutaways.js');
  assert.equal(BREAKS_WORLD('Kunju the toddler sits up sleepily'), true);
  assert.equal(BREAKS_WORLD('a cartoon hand holds a wet cloth wiping Tiny'), true);
  assert.equal(BREAKS_WORLD('Inset cross-section bubble shows germs'), true);
  assert.equal(BREAKS_WORLD('A row of baby front teeth: Tiny has brown stains, a germ sits in the hole'), false);
  assert.equal(BREAKS_WORLD('Tiny the baby tooth hugs Bottly in a tiny crib'), false);
});
