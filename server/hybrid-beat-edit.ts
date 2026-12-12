import path from 'node:path';
import { NO_PEOPLE_HERE, type HybridPlan, type HybridSegment, type OwnMedia } from './hybrid-reel.js';
import { LONG_CLIP } from './own-media-prep.js';
import { mentionsAny } from './real-people.js';

/**
 * "Change pictures" on a finished AI reel (owner, 2026-12-12: "there's no option to change it by hand"): every beat
 * of the director's plan, and the creator's own choice for one: a new AI picture (optionally of what they say), one of
 * their photos or clips, or their face. Only the changed beats are made again (hybrid-make keeps the rest).
 */
export type BeatTo = 'ai' | 'own' | 'face';
export type BeatChange = { id: string; to: BeatTo; note?: string; ownId?: string };
export type BeatShows = 'stick' | 'ai' | 'own' | 'face' | 'split';
export type BeatRow = { id: string; shows: BeatShows; start: number; end: number; line: string; ownId?: string; can: BeatTo[] };

type Word = { text: string; start: number; end: number };
export const beatLine = (words: Word[], seg: { start: number; end: number }) =>
  words.filter((word) => word.end > seg.start + 0.05 && word.start < seg.end - 0.05).map((word) => word.text).join(' ');

export function beatShows(seg: HybridSegment): BeatShows {
  if (seg.kind === 'talking') return seg.mode === 'split' && seg.prompt ? 'split' : 'face';
  return seg.kind === 'broll' ? 'ai' : seg.kind;
}

export function beatRows(plan: HybridPlan, words: Word[]): BeatRow[] {
  return plan.segments.map((seg) => {
    const shows = beatShows(seg);
    // A plain face beat has no "face" choice; every other beat can become any of the three.
    const can: BeatTo[] = shows === 'face' ? ['ai', 'own'] : ['ai', 'own', 'face'];
    return { id: seg.id, shows, start: seg.start, end: seg.end, line: beatLine(words, seg), ...(seg.ownId ? { ownId: seg.ownId } : {}), can };
  });
}

const CHANGE_HEAD = '\n\nTHE CREATOR ASKED FOR THIS PICTURE:';
/** The picture prompt for a beat: what the creator said it should show, else the director's prompt again (a new take), else the line. */
export function beatPrompt(seg: HybridSegment, line: string, note?: string) {
  const base = (seg.prompt ?? '').split(CHANGE_HEAD)[0].trim();
  if (note) return `A picture for this line of the reel: "${line}".${CHANGE_HEAD} ${note}\nShow exactly that; it overrides anything else about the subject.`;
  if (base && (seg.kind === 'broll' || seg.mode === 'split')) return base;
  return `A hyper-realistic photo that shows what this line of the reel is about: "${line}". Anonymous people only, natural light, Kerala setting when a place shows.`;
}

/**
 * Applies the creator's choices to the plan. Returns the files to delete (old pictures and face clips of those beats,
 * so they are made again), whether any beat changed what it is (the motion plan then runs again), and the long clips
 * whose start Gemini should pick for their new beats.
 */
export function applyBeatChanges(plan: HybridPlan, changes: BeatChange[], own: OwnMedia[], options: { words: Word[]; dir: string; names?: string[] }) {
  const remove = new Set<string>(); const longClips = new Map<string, OwnMedia>(); let kinds = false;
  const done: BeatChange[] = [];
  for (const change of changes) {
    const seg = plan.segments.find((item) => item.id === change.id); if (!seg) continue;
    const before = beatShows(seg);
    const line = beatLine(options.words, seg);
    const note = change.note?.trim().slice(0, 400) || undefined;
    const pictureOf = path.join(options.dir, 'hybrid-broll', `${seg.id}.png`);
    if (change.to === 'ai') {
      let prompt = beatPrompt(seg, line, note);
      // A line about a protected real person or clinic: the new picture still shows no people and no names.
      if (options.names?.length && mentionsAny(line, options.names) && !prompt.includes(NO_PEOPLE_HERE)) prompt = `${prompt}\n${NO_PEOPLE_HERE}`;
      if (before === 'split') { if (seg.picture) remove.add(seg.picture); seg.picture = undefined; seg.prompt = prompt; }
      else {
        if (seg.kind === 'broll' && seg.file) remove.add(seg.file);
        const mode = seg.kind === 'broll' && seg.mode !== 'split' ? seg.mode ?? 'full' : 'full';
        Object.assign(seg, { kind: 'broll', mode, prompt, file: undefined, picture: undefined, ownId: undefined, ownVideo: undefined, clipStart: undefined, label: undefined });
      }
      remove.add(pictureOf);
    } else if (change.to === 'own') {
      const item = own.find((m) => m.id === change.ownId); if (!item) continue;
      const mode = (seg.kind === 'broll' || seg.kind === 'own') && (seg.mode === 'card' || seg.mode === 'blur') ? seg.mode : 'full';
      Object.assign(seg, { kind: 'own', mode, ownId: item.id, file: item.file, ownVideo: item.kind === 'video', clipStart: 0, prompt: undefined, picture: undefined, label: undefined });
      if (item.kind === 'video' && (item.seconds ?? 0) > LONG_CLIP) longClips.set(item.id, item);
    } else if (change.to === 'face') {
      if (before === 'face') continue;
      if (seg.kind === 'broll' && seg.file) remove.add(seg.file);
      // A face clip left from an earlier plan with this beat id may be for other seconds: made again.
      if (seg.kind !== 'talking') for (const ext of ['.mp4', '.window.mp4', '.wav']) remove.add(path.join(options.dir, 'hybrid-talking', `${seg.id}${ext}`));
      Object.assign(seg, { kind: 'talking', mode: undefined, prompt: undefined, picture: undefined, ownId: undefined, ownVideo: undefined, clipStart: undefined, label: undefined, mood: seg.mood ?? 'calm',
        file: seg.kind === 'talking' ? seg.file : undefined });
    } else continue;
    // Its old picture goes too, whatever it became (a picture left on disk would be put back on the beat).
    if (change.to !== 'ai' && (before === 'ai' || before === 'split')) remove.add(pictureOf);
    if (beatShows(seg) !== before) kinds = true;
    done.push({ ...change, ...(note ? { note } : {}) });
  }
  return { done, remove: [...remove], kinds, longClips: [...longClips.values()] };
}
