/**
 * Several clips in one reel are planned sections in the order the owner chose (user, 2026-11-29: the reel IMG_9599
 * came out with her "next video… follow" clip first, and the clean step deleted it as "an off-topic outro").
 * - clipSections: which transcript words belong to which clip (by word midpoint on the joined timeline).
 * - reorderWords: move the transcript with the clips when their order changes (no new transcription).
 * - keepEveryClip: put back a clip the clean step removed completely.
 */
import type { KeepRange, Word } from './project-store.js';

export type TimedClip = { id: string; sourceName?: string; timelineStart: number; timelineEnd: number };
export type ClipSection = { id: string; name: string; first: number; last: number; seconds: number };

function clipAt(clips: TimedClip[], time: number) {
  return clips.find((clip) => time >= clip.timelineStart && time < clip.timelineEnd) ?? (time < (clips[0]?.timelineStart ?? 0) ? clips[0] : clips.at(-1));
}

/** Word index range of each clip (clips without words are left out). */
export function clipSections(words: Word[], clips: TimedClip[]): ClipSection[] {
  const sections: ClipSection[] = [];
  words.forEach((word, i) => {
    const clip = clipAt(clips, (word.start + word.end) / 2); if (!clip) return;
    const last = sections.at(-1);
    if (last?.id === clip.id) last.last = i;
    else sections.push({ id: clip.id, name: (clip.sourceName ?? clip.id).replace(/\.[^.]+$/, ''), first: i, last: i, seconds: Math.round((clip.timelineEnd - clip.timelineStart) * 10) / 10 });
  });
  return sections;
}

/** The transcript on the new clip order: each word shifted with its clip, sorted, ids renumbered. */
export function reorderWords(words: Word[], before: TimedClip[], after: TimedClip[]): Word[] {
  const moved = after.map((clip) => ({ clip, old: before.find((item) => item.id === clip.id) }));
  if (moved.some((item) => !item.old)) throw new Error('The new clip order does not match the project clips');
  const shifted = words.map((word) => {
    const old = clipAt(before, (word.start + word.end) / 2)!; const next = after.find((clip) => clip.id === old.id)!;
    const shift = next.timelineStart - old.timelineStart;
    return { ...word, start: Math.round((word.start + shift) * 1000) / 1000, end: Math.round((word.end + shift) * 1000) / 1000 };
  });
  shifted.sort((a, b) => a.start - b.start || a.end - b.end);
  return shifted.map((word, i) => ({ ...word, id: `w${String(i + 1).padStart(6, '0')}` }));
}

/** Put back any clip (of 3+ words) that has no kept word at all; returns the ranges and what was put back. */
export function keepEveryClip(words: Word[], sections: ClipSection[], ranges: KeepRange[]) {
  if (sections.length < 2) return { ranges, restored: [] as ClipSection[] };
  const index = new Map(words.map((word, i) => [word.id, i]));
  const spans = ranges.map((range) => ({ range, a: index.get(range.startWordId)!, b: index.get(range.endWordId)! }));
  const restored = sections.filter((section) => section.last - section.first >= 2 && !spans.some(({ a, b }) => a <= section.last && b >= section.first));
  for (const section of restored) spans.push({ range: { startWordId: words[section.first].id, endWordId: words[section.last].id, reason: `Clip ${section.name} (put back: every clip stays)` }, a: section.first, b: section.last });
  spans.sort((x, y) => x.a - y.a);
  return { ranges: spans.map((span) => span.range), restored };
}

/** The clip list for the clean prompt. */
export function clipSectionsPrompt(words: Word[], sections: ClipSection[]) {
  if (sections.length < 2) return '';
  return [
    `CLIPS: the speaker recorded this as ${sections.length} separate clips and put them in this order on purpose (for example a hook first, the explanation, then the offer, then a teaser for the next video and a follow ask at the end):`,
    ...sections.map((section, i) => `  Clip ${i + 1} (${section.name}): ${words[section.first].id} to ${words[section.last].id}`),
    'Treat each clip as a planned section in that place. Trim inside a clip (retakes, stumbles, fillers, repeats), but never remove a whole clip: keep at least its main sentence. A clip that sounds like an ending or a teaser for another video is intentional when it is the last clip.',
    'If a clip seems to be in the wrong place (for example an ending that comes first), still keep it, and add a note that starts with "Order:" saying which clip and where it seems to belong.',
  ].join('\n');
}
