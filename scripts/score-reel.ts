/**
 * Hear the music director on a finished reel without changing it: asks the planner for the moods of its talk (as a new
 * reel does), scores it, and writes a copy with the new sound. Usage: tsx scripts/score-reel.ts <projectId> <out.mp4> [plan.json]
 * With plan.json: that file is used when it exists, else the planner's answer is saved there.
 */
import { execFileSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { editedTime } from '../server/auto-reel.js';
import { cleanMusicPlan, loadMusicLibrary, MUSIC_SCHEMA, musicPrompt, scaleBed, scoreReel, timeMusic, type MusicPlan } from '../server/music-director.js';
import { mixReelSound, scaleSoundPlan, type ReelSoundPlan } from '../server/reel-sound.js';
import { generateStructuredText } from '../server/text-models.js';

const [id, out, planFile] = process.argv.slice(2); const dir = path.join(os.homedir(), 'VideoCleaner/projects', id); const auto = path.join(dir, 'auto');
const read = async (file: string) => JSON.parse(await fs.readFile(file, 'utf8'));
const project = await read(path.join(dir, 'project.json')); const job = await read(path.join(auto, 'job.json')).catch(() => ({})); const plan = await read(path.join(auto, 'sound-plan.json')) as ReelSoundPlan;
const words = (project.transcript ?? await read(path.join(dir, 'transcript.json'))).words as Array<{ id: string; text: string; start: number; end: number }>; const { ranges } = await read(path.join(auto, 'edit.json'));
const at = (wordId: string) => { const i = words.findIndex((word) => word.id === wordId); return i < 0 ? undefined : editedTime(words as never, ranges, i); };
const kept = words.map((word) => ({ ...word, at: at(word.id) })).filter((word) => word.at !== undefined);
let music = planFile ? await read(planFile).catch(() => null) as MusicPlan | null : null;
if (!music) {
  const work = await fs.mkdtemp(path.join(os.tmpdir(), 'score-'));
  const raw = await generateStructuredText({ choice: { provider: 'claude-cli', model: 'claude-opus-5-5', effort: 'medium' } as never, config: { claudeBin: 'claude' } as never, workDir: work, outputName: 'music', schema: { type: 'object', additionalProperties: false, required: ['music'], properties: { music: MUSIC_SCHEMA } } as never,
    prompt: `Plan the music for a vertical Instagram reel (${plan.duration.toFixed(1)} s) in Malayalam and English.\n${musicPrompt(plan.duration)}\n\nTALK (wordId:word @seconds):\n${kept.map((word) => `${word.id}:${word.text}@${word.at!.toFixed(1)}`).join(' ')}` }) as { music: unknown };
  music = cleanMusicPlan(raw.music, kept.map((word) => word.id)) ?? null; await fs.rm(work, { recursive: true, force: true }); if (!music) throw new Error('The planner gave no usable music plan');
  if (planFile) await fs.writeFile(planFile, JSON.stringify(music, null, 1));
}
const bed = scoreReel({ music: timeMusic(music, at)!, duration: plan.duration, library: await loadMusicLibrary(), seed: id })!;
const speed = Number(process.env.SPEED ?? job.speed ?? 1); const scaled = { ...scaleSoundPlan(plan, speed), bed: scaleBed(bed, speed) }; const audio = `${out}.m4a`;
await mixReelSound({ ffmpegBin: 'ffmpeg', speech: path.join(auto, 'speech-master.wav'), ...scaled, output: audio, voiceTempo: speed });
execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', process.env.VIDEO ?? job.outputPath, '-i', audio, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-movflags', '+faststart', out]);
console.log(JSON.stringify({ speed, seconds: scaled.duration, music, bed: scaled.bed }, null, 1));
