/**
 * Music and sound effects for talking-head reels, the same way stick reels do them: the music bed ducks under the
 * voice (sidechain), and short effects from the local motion-sfx library mark what happens on screen.
 *
 * - a low hit when the talk starts,
 * - a whoosh into each B-roll picture and a soft swish back to the face,
 * - a light pop on some highlighted caption words (at most one every few seconds).
 *
 * Built from the mastered voice (auto/speech-master.wav), so it can be run again on a finished reel: only the sound
 * track is rebuilt and the picture is copied, never re-encoded.
 */
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import type { CaptionPhrase } from './captions.js';
import { drawMusicBed, MUSIC_UNDER_VOICE, scaleBed, voiceLevel, type MusicBed } from './music-director.js';
import { resolveSingleSfx, type ResolvedSfxCue } from './stick-reel.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const REEL_MUSIC = path.join(repoRoot, 'assets', 'stick-reel', 'tech-bed.mp3');
const exec = promisify(execFile);

/** sfxQuery: an Openverse foley search (cached in assets/sfx-cache), tried before the library sound `sfx`. */
export type ReelSoundCue = { at: number; sfx: string; sfxQuery?: string; gainScale: number };
const WHOOSHES = ['whoosh-transitions-swoosh-quick-low', 'whoosh-transitions-simple-whoosh-1', 'whoosh-transitions-swoosh-fast-1'];

/** Where the effects go, on the edited timeline. Same restraint as stick reels: at least 0.45 s apart, at most 48. */
export function reelSoundCues(broll: Array<{ start: number; end: number }>, phrases: CaptionPhrase[], duration: number): ReelSoundCue[] {
  const cues: ReelSoundCue[] = [];
  if (phrases[0]) cues.push({ at: Math.max(0, phrases[0].start), sfx: 'impacts-deep-hit-2', gainScale: 0.9 });
  broll.forEach((scene, i) => {
    cues.push({ at: scene.start, sfx: WHOOSHES[i % WHOOSHES.length], gainScale: 1 });
    if (scene.end < duration - 0.5) cues.push({ at: scene.end, sfx: 'whoosh-transitions-swish-1', gainScale: 0.55 });
  });
  let lastPop = -Infinity;
  for (const phrase of phrases) {
    const word = phrase.words.find((item) => item.key);
    if (!word || word.at - lastPop < 4.5 || word.at > duration - 0.3) continue;
    if (cues.some((cue) => Math.abs(cue.at - word.at) < 1.5)) continue;
    cues.push({ at: word.at, sfx: 'ui-pop-sound', gainScale: 0.6 }); lastPop = word.at;
  }
  cues.sort((a, b) => a.at - b.at);
  const spaced: ReelSoundCue[] = [];
  for (const cue of cues) {
    if (spaced.length >= 48) break;
    const prev = spaced.at(-1);
    if (prev && cue.at - prev.at < 0.45) continue;
    spaced.push(cue);
  }
  return spaced;
}

/** Voice + ducked music + effects, loudness-matched, written as an AAC file. */
/**
 * `outro`: the caricature end screen over her closing follow line (user, 2026-11-29: "increase the sound there, add
 * music too"). Her voice is OUTRO_VOICE_DB louder there and the music comes up under it (not ducked away), fading out
 * only over the last OUTRO_FADE seconds instead of the usual long fade.
 */
// The music bed is quiet (tech-bed ~-23 LUFS at full gain): 5.5 x musicGain puts it ~12 dB under her boosted voice.
/** How the sound effects duck under the voice (sidechain): fast in so a word is never covered, quick back in the gaps. */
export const FX_DUCK = { threshold: 0.04, ratio: 3.5, attack: 5, release: 220 }; // ~7 dB under soft speech, ~11 dB under loud
export const OUTRO_VOICE_DB = 3; export const OUTRO_MUSIC = 5.5; const OUTRO_FADE = 0.7;
/** The same for a scored bed (music-director.ts), which already sits just under her voice. */
const OUTRO_BED = 0.8;
export async function mixReelSound(options: { /** Online foley (Openverse); default on. */ onlineSounds?: boolean; ffmpegBin: string; speech: string; cues: ReelSoundCue[]; duration: number; output: string; music?: string; /** The scored music (music-director.ts); without it, or when it cannot be drawn, the old loop plays. */ bed?: MusicBed | null; musicGain?: number; sfxGain?: number; outro?: { start: number; end: number } | null; extraVoice?: { file: string; at: number }; voiceTempo?: number }) {
  const { ffmpegBin, speech, duration } = options;
  // voiceTempo: a faster reel (scaleSoundPlan) speeds up only the voices; music and effects play as they are.
  const tempo = options.voiceTempo && Math.abs(options.voiceTempo - 1) > 0.001 ? `atempo=${options.voiceTempo.toFixed(4)},` : '';
  const bedFile = `${options.output}.bed.wav`;
  const scored = options.bed && options.musicGain !== 0 ? await voiceLevel(ffmpegBin, speech).then((voice) => drawMusicBed({ ffmpegBin, bed: options.bed!, duration, levelDb: voice - MUSIC_UNDER_VOICE, output: bedFile })).then(() => true, (error) => { console.error('[music] drawing the bed failed (the old loop is used):', error); return false; }) : false;
  const musicGain = scored ? 1 : options.musicGain ?? 0.2; const sfxGain = options.sfxGain ?? 0.75;
  const track = scored ? bedFile : options.music ?? REEL_MUSIC;
  const hasMusic = musicGain > 0 && await fs.access(track).then(() => true, () => false);
  const resolved: ResolvedSfxCue[] = [];
  const runFfmpeg = (args: string[]) => exec(ffmpegBin, args, { maxBuffer: 16 * 1024 * 1024 });
  for (const cue of options.cues) {
    // Online foley (Openverse) for cues that ask for it, unless switched off in Settings; else the local library sound.
    const sound = await resolveSingleSfx(cue, { useOpenverse: options.onlineSounds !== false && Boolean(cue.sfxQuery), runFfmpeg });
    if (sound) resolved.push(sound);
  }
  const files = [...new Set(resolved.map((cue) => cue.filePath))];
  const inputs = ['-i', speech, ...(hasMusic ? [...(scored ? [] : ['-stream_loop', '-1']), '-i', track] : []), ...files.flatMap((file) => ['-i', file]), ...(options.extraVoice ? ['-i', options.extraVoice.file] : [])];
  const extraIn = 1 + (hasMusic ? 1 : 0) + files.length; // extraVoice: the clinic's saved ending line, played from `at`
  const sfxBase = hasMusic ? 2 : 1;
  const d = duration.toFixed(3); const outro = options.outro && options.outro.end - options.outro.start >= 0.5 ? options.outro : null;
  const fade = outro ? OUTRO_FADE : Math.min(1.4, duration / 4);
  const louder = outro ? `,volume=${Math.pow(10, OUTRO_VOICE_DB / 20).toFixed(3)}:enable='between(t,${outro.start.toFixed(3)},${(outro.end + 0.5).toFixed(3)})'` : '';
  // The sidechain key is the voice before the outro boost, so the music ducks the same as elsewhere.
  const extra = options.extraVoice
    ? `[${extraIn}:a]${tempo}aformat=sample_rates=48000:channel_layouts=stereo,adelay=${Math.round(options.extraVoice.at * 1000)}:all=1[xv];[0:a]${tempo}aformat=sample_rates=48000:channel_layouts=stereo,apad,atrim=duration=${d}[sp];[sp][xv]amix=inputs=2:duration=first:normalize=0`
    : `[0:a]${tempo}aformat=sample_rates=48000:channel_layouts=stereo,apad,atrim=duration=${d}`;
  // Keys from the voice (before the outro boost): [key] ducks the music, [fxkey] the sound effects.
  const ducked = resolved.length > 0;
  const keys = [...(hasMusic ? ['[key]'] : []), ...(ducked ? ['[fxkey]'] : [])];
  const filter = [`${extra}${keys.length ? `,asplit=${keys.length + 1}[vraw]${keys.join('')};[vraw]anull${louder}[voice]` : `${louder}[voice]`}`];
  const fadeOut = `afade=t=out:st=${Math.max(0, duration - fade).toFixed(3)}:d=${fade.toFixed(3)}`;
  if (hasMusic) filter.push(
    `[1:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${musicGain},${scored ? 'apad,' : ''}atrim=duration=${d},${scored ? '' : `afade=t=in:d=${(Math.min(1.4, duration / 4) / 3).toFixed(3)},`}${fadeOut}${outro ? ',asplit=2[bed][lift0]' : '[bed]'}`,
    // A scored bed is loud enough to hear, so it lets go slowly: it breathes in real pauses, not between words.
    `[bed][key]sidechaincompress=threshold=.035:ratio=5:${scored ? 'attack=35:release=600' : 'attack=22:release=320'}[music]`,
  );
  // Under the caricature: the same music, not ducked, rising over 0.4 s from the start of her closing line.
  if (hasMusic && outro) filter.push(`[lift0]volume=eval=frame:volume='${scored ? OUTRO_BED : OUTRO_MUSIC}*clip((t-${outro.start.toFixed(3)})/0.4,0,1)'[lift]`);
  files.forEach((file, f) => {
    const uses = resolved.map((cue, i) => ({ cue, i })).filter(({ cue }) => cue.filePath === file);
    filter.push(`[${sfxBase + f}:a]aformat=sample_rates=48000:channel_layouts=stereo${uses.length > 1 ? `,asplit=${uses.length}` : ''}${uses.map(({ i }) => `[s${i}]`).join('')}`);
    for (const { cue, i } of uses) {
      const gain = Math.max(0.01, Math.min(1, cue.gain * sfxGain));
      filter.push(`[s${i}]atrim=start=${cue.sourceOffset.toFixed(3)}:end=${(cue.sourceOffset + cue.clipDuration).toFixed(3)},asetpts=PTS-STARTPTS,`
        + `afade=t=out:st=${(cue.clipDuration * 0.75).toFixed(3)}:d=${Math.max(0.02, cue.clipDuration * 0.25).toFixed(3)},volume=${gain.toFixed(4)},`
        + `adelay=${Math.max(0, Math.round((cue.at - cue.lead) * 1000))}:all=1[e${i}]`);
    }
  });
  // Sound effects duck under the voice (owner, 2026-12-07: a hit on a spoken word must never hide the word): they are
  // mixed to one bus that the voice pushes down ~7-11 dB while she talks, and comes back within a quarter second in gaps.
  if (ducked) filter.push(`${resolved.map((_, i) => `[e${i}]`).join('')}amix=inputs=${resolved.length}:duration=longest:normalize=0[fxbus]`,
    `[fxbus][fxkey]sidechaincompress=threshold=${FX_DUCK.threshold}:ratio=${FX_DUCK.ratio}:attack=${FX_DUCK.attack}:release=${FX_DUCK.release}[fx]`);
  const mix = ['[voice]', ...(hasMusic ? ['[music]'] : []), ...(hasMusic && outro ? ['[lift]'] : []), ...(ducked ? ['[fx]'] : [])];
  filter.push(`${mix.join('')}amix=inputs=${mix.length}:duration=first:normalize=0,loudnorm=I=-13:TP=-1:LRA=11,aresample=48000,alimiter=limit=.95:level=0:latency=1,atrim=duration=${d}[a]`);
  await exec(ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', ...inputs, '-filter_complex', filter.join(';'), '-map', '[a]', '-c:a', 'aac', '-b:a', '192k', options.output], { maxBuffer: 16 * 1024 * 1024 })
    .finally(() => fs.rm(bedFile, { force: true }));
  return { effects: resolved.length, music: hasMusic };
}

/**
 * Swap a video's sound for `audio`, copying the picture. Written next to it, then renamed over it. No -shortest: with a
 * copied picture it dropped the last 3 frames (the end of the caricature); the mix is already cut to the reel's length.
 */
export async function replaceSound(ffmpegBin: string, video: string, audio: string) {
  const temporary = video.replace(/\.mp4$/, '.sound.part.mp4');
  await exec(ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-i', video, '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'copy', '-movflags', '+faststart', temporary], { maxBuffer: 16 * 1024 * 1024 });
  await fs.rename(temporary, video);
}

/** Everything a reel's sound mix is made from (saved as auto/sound-plan.json, so a faster copy can be mixed again). */
export type ReelSoundPlan = { cues: ReelSoundCue[]; duration: number; outro: { start: number; end: number } | null; extraVoice?: { file: string; at: number }; bed?: MusicBed | null };
export type ReelSoundInputs = { autoDir: string; phrases: CaptionPhrase[]; duration: number; cues?: ReelSoundCue[]; /** Added on top of cues (a hybrid reel's stick-scene sounds); a planned cue within 0.45 s of one gives way. */ extraCues?: ReelSoundCue[]; outro?: { start: number; end: number } | null; extraVoice?: { file: string; at: number }; bed?: MusicBed | null };
export const soundPlanPath = (autoDir: string) => path.join(autoDir, 'sound-plan.json');

export async function reelSoundPlan(options: ReelSoundInputs): Promise<ReelSoundPlan> {
  const placed = JSON.parse(await fs.readFile(path.join(options.autoDir, 'broll-placed.json'), 'utf8').catch(() => '{"scenes":[]}')) as { scenes: Array<{ start: number; end: number }> };
  // Planned sounds (reel-motion.ts) when there is a motion plan; otherwise the simple fixed set below.
  const base = options.cues ?? reelSoundCues(placed.scenes ?? [], options.phrases, options.duration);
  const extra = (options.extraCues ?? []).filter((cue) => cue.at < options.duration - 0.2);
  const cues = [...base.filter((cue) => !extra.some((x) => Math.abs(x.at - cue.at) < 0.45)), ...extra].sort((a, b) => a.at - b.at);
  return { cues, duration: options.duration, outro: options.outro ?? null, ...(options.extraVoice ? { extraVoice: options.extraVoice } : {}), ...(options.bed ? { bed: options.bed } : {}) };
}

/**
 * The same plan for a reel played `speed` times faster (owner, 2026-12-03: effects felt off on a sped-up reel): every
 * moment comes earlier, the voices are sped up (voiceTempo), effects and music keep their own speed so hits stay sharp.
 */
export function scaleSoundPlan(plan: ReelSoundPlan, speed: number): ReelSoundPlan {
  const at = (t: number) => Math.round(t / speed * 1000) / 1000;
  return {
    cues: plan.cues.map((cue) => ({ ...cue, at: at(cue.at) })), duration: at(plan.duration),
    outro: plan.outro ? { start: at(plan.outro.start), end: at(plan.outro.end) } : null,
    ...(plan.extraVoice ? { extraVoice: { file: plan.extraVoice.file, at: at(plan.extraVoice.at) } } : {}),
    ...(plan.bed ? { bed: scaleBed(plan.bed, speed) } : {}),
  };
}

/** Music and effects for a reel made by the auto pipeline (its auto/ folder), on the final reel and its phone preview. */
export async function addReelSound(options: ReelSoundInputs & { ffmpegBin: string; videos: string[]; onlineSounds?: boolean }) {
  const plan = await reelSoundPlan(options);
  await fs.writeFile(soundPlanPath(options.autoDir), JSON.stringify(plan));
  const audio = path.join(options.autoDir, 'sound-mix.m4a');
  const result = await mixReelSound({ ffmpegBin: options.ffmpegBin, speech: path.join(options.autoDir, 'speech-master.wav'), ...plan, output: audio, onlineSounds: options.onlineSounds });
  for (const video of options.videos) if (await fs.access(video).then(() => true, () => false)) await replaceSound(options.ffmpegBin, video, audio);
  return result;
}
