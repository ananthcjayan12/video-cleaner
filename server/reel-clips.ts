/**
 * "Edit video" → Clips (owner, 2026-12-17: "like CapCut and the Edits app"): the finished reel on a clip timeline. The
 * made reel is cut into clips (at its picture changes); she splits, deletes, trims, moves, duplicates and replaces them,
 * adds her own clips and photos, sets speed, volume, looks, crop / zoom / flip, freeze frames and transitions, and puts
 * text, overlays (picture-in-picture) and music on top. The phone previews it at once; Save renders it from the made
 * reel in one or two minutes (nothing is made again by AI). The reel's ending and cover after the talk stay as they are.
 * Pure, and free of imports: the phone screen (src/phone/v2/TimelineV2.tsx) uses the same rules for its live preview.
 */

export const FPS = 30;
/** Clip speeds offered (1 = as made). */
export const CLIP_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3] as const;
export const MAX_CLIPS = 80;
export const MAX_TEXTS = 30;
export const MAX_OVERLAYS = 12;
export const MAX_MUSIC = 3;
/** Shortest clip kept (seconds on the reel). */
export const MIN_CLIP = 0.2;
/** Longest edited reel (Instagram takes up to 3 minutes). */
export const MAX_REEL = 180;
export const MAX_TEXT_CHARS = 140;

export type LookId = 'none' | 'warm' | 'cool' | 'vivid' | 'bw' | 'fade' | 'vintage';
export type TransitionId = 'none' | 'fade' | 'black' | 'flash' | 'slide' | 'up' | 'zoom' | 'wipe' | 'circle';
export type TextStyle = 'outline' | 'box' | 'shadow' | 'plain';
export type TextFont = 'sans' | 'serif' | 'display';
export type TextAnim = 'none' | 'fade' | 'pop' | 'slide';

/** -1..1 each; 0 = as made. */
export type ClipAdjust = { bright: number; contrast: number; sat: number; warmth: number };
/** One clip on the main track. src 'reel' = the made reel (from/to in reel seconds); else her photo or clip (media id). */
export type TimelineClip = {
  id: string; src: string;
  /** video: a part of a video; photo: a still for `hold` seconds; freeze: the frame at `from` held for `hold` seconds. */
  kind: 'video' | 'photo' | 'freeze';
  from: number; to: number; hold?: number;
  speed: number; volume: number;
  look?: LookId; adjust?: ClipAdjust;
  zoom?: number; panX?: number; panY?: number; flip?: boolean; rotate?: 0 | 90 | 180 | 270; fit?: 'fill' | 'fit';
  /** Into the next clip. */
  transition?: { kind: TransitionId; seconds: number };
  /** Her own clip with talk: captions in the reel's style (worked out when it is saved). */
  captions?: boolean;
};
export type TimelineText = {
  id: string; text: string; start: number; end: number;
  /** Centre of the text, 0..1 of the frame. */
  x: number; y: number; size: number; color: string; style: TextStyle; font: TextFont; anim: TextAnim;
};
/** A photo or clip over the reel (the talk goes on underneath): full screen or a small picture-in-picture. */
export type TimelineOverlay = {
  id: string; src: string; kind: 'video' | 'photo'; from: number; start: number; end: number;
  mode: 'full' | 'pip'; x: number; y: number; scale: number; volume: number;
};
/** Music under the reel: the reel's music bed ('bed') or her own audio / clip sound (media id). */
export type TimelineMusic = { id: string; src: string; from: number; start: number; end: number; volume: number; fade: boolean; duck: boolean };
export type ClipTimeline = { clips: TimelineClip[]; texts: TimelineText[]; overlays: TimelineOverlay[]; music: TimelineMusic[] };
/** What the checks need to know about her media: kind and length (videos and audio). */
export type MediaInfo = { kind: 'video' | 'image' | 'audio'; seconds?: number; hasAudio?: boolean };
export type TimedWord = { text: string; start: number; end: number };

export const LOOKS: Array<{ id: LookId; label: string; css: string; ff: string }> = [
  { id: 'none', label: 'Original', css: '', ff: '' },
  { id: 'warm', label: 'Warm', css: 'sepia(.18) saturate(1.15) hue-rotate(-6deg)', ff: 'colorbalance=rs=.06:gs=.01:bs=-.07:rm=.05:bm=-.05,eq=saturation=1.12' },
  { id: 'cool', label: 'Cool', css: 'saturate(1.05) hue-rotate(8deg) brightness(1.02)', ff: 'colorbalance=rs=-.06:bs=.08:rm=-.04:bm=.06' },
  { id: 'vivid', label: 'Vivid', css: 'saturate(1.4) contrast(1.08)', ff: 'eq=saturation=1.4:contrast=1.08' },
  { id: 'bw', label: 'B&W', css: 'grayscale(1) contrast(1.1)', ff: 'hue=s=0,eq=contrast=1.1' },
  { id: 'fade', label: 'Faded', css: 'contrast(.85) brightness(1.06) saturate(.8)', ff: 'eq=contrast=.85:brightness=.03:saturation=.8' },
  { id: 'vintage', label: 'Vintage', css: 'sepia(.45) contrast(.95) brightness(1.03)', ff: 'colorchannelmixer=rr=.727:rg=.346:rb=.085:gr=.157:gg=.859:gb=.076:br=.122:bg=.24:bb=.609,eq=contrast=.95:brightness=.015' },
];
export const TRANSITIONS: Array<{ id: TransitionId; label: string; ff: string }> = [
  { id: 'none', label: 'None', ff: '' },
  { id: 'fade', label: 'Fade', ff: 'fade' },
  { id: 'black', label: 'Dip to black', ff: 'fadeblack' },
  { id: 'flash', label: 'Flash', ff: 'fadewhite' },
  { id: 'slide', label: 'Slide', ff: 'slideleft' },
  { id: 'up', label: 'Slide up', ff: 'slideup' },
  { id: 'zoom', label: 'Zoom', ff: 'zoomin' },
  { id: 'wipe', label: 'Wipe', ff: 'wipeleft' },
  { id: 'circle', label: 'Circle', ff: 'circleopen' },
];
export const TEXT_COLORS = ['#FFFFFF', '#FFD400', '#111111', '#FF3B30', '#00C2A8', '#FF5FA2', '#3D7BFF'] as const;
export const TEXT_STYLES: Array<{ id: TextStyle; label: string }> = [{ id: 'outline', label: 'Outline' }, { id: 'box', label: 'Box' }, { id: 'shadow', label: 'Shadow' }, { id: 'plain', label: 'Plain' }];
export const TEXT_FONTS: Array<{ id: TextFont; label: string; family: string; css: string }> = [
  { id: 'sans', label: 'Classic', family: 'Noto Sans', css: '"Noto Sans", system-ui, sans-serif' },
  { id: 'serif', label: 'Serif', family: 'Noto Serif', css: '"Noto Serif", Georgia, serif' },
  { id: 'display', label: 'Bold', family: 'Noto Sans Display', css: '"Noto Sans Display", Impact, system-ui, sans-serif' },
];
export const TEXT_ANIMS: Array<{ id: TextAnim; label: string }> = [{ id: 'none', label: 'None' }, { id: 'fade', label: 'Fade' }, { id: 'pop', label: 'Pop' }, { id: 'slide', label: 'Slide up' }];
/** Text size 1 = this many pixels high on a 1920-pixel frame. */
export const TEXT_PX = 78;

const round3 = (n: number) => Math.round(n * 1000) / 1000;
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
export const onFrame = (t: number) => Math.round(t * FPS) / FPS;

/** How long a clip plays on the reel. */
export function clipLength(clip: Pick<TimelineClip, 'kind' | 'from' | 'to' | 'hold' | 'speed'>) {
  return clip.kind === 'video' ? Math.max(0, clip.to - clip.from) / (clip.speed || 1) : Math.max(0, clip.hold ?? 0);
}
/** The transition after clip i, no longer than a third of either clip it joins (0 = a cut). */
export function transitionSeconds(clips: TimelineClip[], i: number) {
  const t = clips[i]?.transition; const next = clips[i + 1];
  if (!t || t.kind === 'none' || !next) return 0;
  return round3(clamp(t.seconds, 0, Math.min(clipLength(clips[i]), clipLength(next)) / 3));
}
/** Where each clip starts on the edited reel, and the reel's length (transitions overlap the clips they join). */
export function layoutClips(clips: TimelineClip[]) {
  const starts: number[] = []; const lengths: number[] = []; let at = 0;
  clips.forEach((clip, i) => {
    starts.push(round3(at)); const length = clipLength(clip); lengths.push(round3(length));
    at += length - transitionSeconds(clips, i);
  });
  return { starts, lengths, total: round3(Math.max(0, at)) };
}
/** The clip under reel time t (the later one inside a transition), and how far into it. */
export function clipAt(clips: TimelineClip[], t: number) {
  const { starts, lengths } = layoutClips(clips);
  // 2 ms of slack: starts are rounded to the millisecond, a playhead on a frame can sit just before one
  for (let i = clips.length - 1; i >= 0; i -= 1) if (t >= starts[i] - 0.002) return { index: i, offset: clamp(t - starts[i], 0, lengths[i]) };
  return clips.length ? { index: 0, offset: 0 } : null;
}
/** The second of the clip's source shown `offset` seconds into it. */
export function sourceTime(clip: TimelineClip, offset: number) {
  return clip.kind === 'video' ? clip.from + offset * clip.speed : clip.from;
}

/** A word gap within `within` seconds of t (reel time), else t: a cut there never chops a word. */
export function snapToGap(t: number, words: TimedWord[], within = 0.25) {
  let best = t; let bestDistance = within;
  for (let i = 0; i <= words.length; i += 1) {
    const before = words[i - 1]; const after = words[i];
    const a = before ? before.end : -Infinity; const b = after ? after.start : Infinity;
    if (!before && !after) continue;
    // inside a gap already: stay
    if (t >= a && t <= b) return t;
    const edge = t < a ? a : b;
    const d = Math.abs(edge - t);
    if (d < bestDistance) { bestDistance = d; best = edge; }
  }
  return best;
}

/** Split the clip under reel time t into two (null when t is too near either end). The transition stays on the second part. */
export function splitAt(clips: TimelineClip[], t: number, newId: string): TimelineClip[] | null {
  const at = clipAt(clips, t); if (!at) return null;
  const clip = clips[at.index]; const length = clipLength(clip);
  if (at.offset < MIN_CLIP || length - at.offset < MIN_CLIP) return null;
  let first: TimelineClip; let second: TimelineClip;
  if (clip.kind === 'video') {
    const cut = round3(clip.from + at.offset * clip.speed);
    first = { ...clip, to: cut, transition: undefined }; second = { ...clip, id: newId, from: cut };
  } else {
    first = { ...clip, hold: round3(at.offset), transition: undefined }; second = { ...clip, id: newId, hold: round3(length - at.offset) };
  }
  return [...clips.slice(0, at.index), first, second, ...clips.slice(at.index + 1)];
}

/** The made reel cut into clips at its picture changes (reel seconds), dropping pieces shorter than `min`. */
export function initialClips(seconds: number, cuts: number[], min = 0.8): TimelineClip[] {
  const points = [...cuts].map(onFrame).filter((t) => t > min && t < seconds - min).sort((a, b) => a - b);
  const edges = [0]; for (const t of points) if (t - edges[edges.length - 1] >= min) edges.push(t);
  edges.push(round3(seconds));
  return edges.slice(0, -1).map((from, i) => ({ id: `c${i + 1}`, src: 'reel', kind: 'video', from: round3(from), to: edges[i + 1], speed: 1, volume: 1 }));
}

/** CSS filter for a clip's look and adjustments (the phone preview). */
export function lookCss(clip: Pick<TimelineClip, 'look' | 'adjust'>) {
  const parts = [LOOKS.find((look) => look.id === clip.look)?.css ?? ''];
  const a = clip.adjust;
  if (a) {
    if (a.bright) parts.push(`brightness(${round3(1 + a.bright * 0.4)})`);
    if (a.contrast) parts.push(`contrast(${round3(1 + a.contrast * 0.5)})`);
    if (a.sat) parts.push(`saturate(${round3(1 + a.sat)})`);
    if (a.warmth > 0) parts.push(`sepia(${round3(a.warmth * 0.3)})`);
    if (a.warmth < 0) parts.push(`hue-rotate(${round3(-a.warmth * 12)}deg)`);
  }
  return parts.filter(Boolean).join(' ');
}
/** FFmpeg filters for the same look ('' for none). */
export function lookFilter(clip: Pick<TimelineClip, 'look' | 'adjust'>) {
  const parts = [LOOKS.find((look) => look.id === clip.look)?.ff ?? ''];
  const a = clip.adjust;
  if (a && (a.bright || a.contrast || a.sat)) parts.push(`eq=brightness=${round3(a.bright * 0.15)}:contrast=${round3(1 + a.contrast * 0.5)}:saturation=${round3(1 + a.sat)}`);
  if (a?.warmth) parts.push(`colorbalance=rs=${round3(a.warmth * 0.08)}:bs=${round3(-a.warmth * 0.08)}:rm=${round3(a.warmth * 0.06)}:bm=${round3(-a.warmth * 0.06)}`);
  return parts.filter(Boolean).join(',');
}
/** CSS transform for zoom / pan / flip / rotate (the phone preview of a 9:16 frame). */
export function frameCss(clip: Pick<TimelineClip, 'zoom' | 'panX' | 'panY' | 'flip' | 'rotate' | 'fit'>) {
  const z = clip.zoom ?? 1; const parts: string[] = [];
  if (clip.rotate) parts.push(`rotate(${clip.rotate}deg)`, ...(clip.rotate % 180 ? [`scale(${clip.fit === 'fit' ? round3(9 / 16) : round3(16 / 9)})`] : []));
  if (z !== 1) parts.push(`scale(${z})`, `translate(${round3(((z - 1) / (2 * z)) * (clip.panX ?? 0) * 100)}%, ${round3(((z - 1) / (2 * z)) * (clip.panY ?? 0) * 100)}%)`);
  if (clip.flip) parts.push('scaleX(-1)');
  return parts.join(' ');
}

const num = (value: unknown, fallback: number) => { const n = Number(value ?? fallback); return Number.isFinite(n) ? n : fallback; };
const idOf = (value: unknown) => (typeof value === 'string' && /^[\w-]{1,40}$/.test(value) ? value : '');
const colorOf = (value: unknown) => (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toUpperCase() : '#FFFFFF');
const oneOf = <T extends string>(value: unknown, items: readonly T[], fallback: T): T => (items.includes(value as T) ? value as T : fallback);

/**
 * Check a timeline from the phone against the made reel (`reelSeconds` of talk) and her media. Clean values come back
 * (unknown fields dropped, numbers rounded and kept in range); anything that cannot be made is refused with a reason.
 */
export function checkTimeline(raw: unknown, ctx: { reelSeconds: number; media: Map<string, MediaInfo> }): { ok: true; timeline: ClipTimeline; seconds: number } | { ok: false; error: string } {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof ClipTimeline, unknown>>;
  const list = (value: unknown) => (Array.isArray(value) ? value as Array<Record<string, unknown>> : []);
  const rawClips = list(input.clips);
  if (!rawClips.length) return { ok: false, error: 'The reel needs at least one clip.' };
  if (rawClips.length > MAX_CLIPS) return { ok: false, error: `A reel can have up to ${MAX_CLIPS} clips.` };
  const ids = new Set<string>();
  const clips: TimelineClip[] = [];
  for (const c of rawClips) {
    const id = idOf(c.id); if (!id || ids.has(id)) return { ok: false, error: 'A clip has no id.' }; ids.add(id);
    const src = c.src === 'reel' ? 'reel' : idOf(c.src);
    const media = src === 'reel' ? null : ctx.media.get(src);
    if (src !== 'reel' && !media) return { ok: false, error: 'One of your clips or photos is missing. Add it again.' };
    if (media && media.kind === 'audio') return { ok: false, error: 'A sound cannot be a clip. Add it as music.' };
    const kind = media?.kind === 'image' ? 'photo' : c.kind === 'freeze' ? 'freeze' : 'video';
    const sourceSeconds = src === 'reel' ? ctx.reelSeconds : media?.seconds ?? 0;
    const speed = (CLIP_SPEEDS as readonly number[]).includes(num(c.speed, 1)) ? num(c.speed, 1) : 1;
    const clip: TimelineClip = { id, src, kind, from: 0, to: 0, speed: kind === 'video' ? speed : 1, volume: round3(clamp(num(c.volume, 1), 0, 2)) };
    if (kind === 'photo') { clip.hold = round3(clamp(num(c.hold, 3), MIN_CLIP, 30)); }
    else if (kind === 'freeze') { clip.from = clip.to = round3(clamp(num(c.from, 0), 0, Math.max(0, sourceSeconds - 1 / FPS))); clip.hold = round3(clamp(num(c.hold, 1.5), MIN_CLIP, 10)); clip.volume = 0; }
    else {
      clip.from = round3(clamp(num(c.from, 0), 0, sourceSeconds)); clip.to = round3(clamp(num(c.to, sourceSeconds), 0, sourceSeconds));
      if (clipLength(clip) < MIN_CLIP - 1e-6) return { ok: false, error: 'A clip is too short. Make it longer or delete it.' };
    }
    const look = oneOf(c.look, LOOKS.map((l) => l.id), 'none'); if (look !== 'none') clip.look = look;
    const a = (c.adjust && typeof c.adjust === 'object' ? c.adjust : {}) as Record<string, unknown>;
    const adjust = { bright: round3(clamp(num(a.bright, 0), -1, 1)), contrast: round3(clamp(num(a.contrast, 0), -1, 1)), sat: round3(clamp(num(a.sat, 0), -1, 1)), warmth: round3(clamp(num(a.warmth, 0), -1, 1)) };
    if (adjust.bright || adjust.contrast || adjust.sat || adjust.warmth) clip.adjust = adjust;
    const zoom = round3(clamp(num(c.zoom, 1), 1, 3)); if (zoom !== 1) { clip.zoom = zoom; clip.panX = round3(clamp(num(c.panX, 0), -1, 1)); clip.panY = round3(clamp(num(c.panY, 0), -1, 1)); }
    if (c.flip === true) clip.flip = true;
    const rotate = num(c.rotate, 0); if (rotate === 90 || rotate === 180 || rotate === 270) clip.rotate = rotate;
    if (c.fit === 'fit') clip.fit = 'fit';
    const t = (c.transition && typeof c.transition === 'object' ? c.transition : {}) as Record<string, unknown>;
    const tKind = oneOf(t.kind, TRANSITIONS.map((x) => x.id), 'none');
    if (tKind !== 'none') clip.transition = { kind: tKind, seconds: round3(clamp(num(t.seconds, 0.4), 0.1, 1.5)) };
    if (c.captions === true && kind === 'video' && src !== 'reel' && media?.hasAudio !== false) clip.captions = true;
    clips.push(clip);
  }
  if (clips.length) delete clips[clips.length - 1].transition;
  const { total } = layoutClips(clips);
  if (total < 1) return { ok: false, error: 'The reel is shorter than a second.' };
  if (total > MAX_REEL) return { ok: false, error: `The reel is longer than ${MAX_REEL / 60} minutes. Take some clips out.` };
  const within = (start: unknown, end: unknown) => {
    const a = round3(clamp(num(start, 0), 0, total)); const b = round3(clamp(num(end, a + 2), 0, total));
    return b - a >= 0.1 ? [a, b] as const : null;
  };
  const rawTexts = list(input.texts); if (rawTexts.length > MAX_TEXTS) return { ok: false, error: `A reel can have up to ${MAX_TEXTS} texts.` };
  const texts: TimelineText[] = [];
  for (const x of rawTexts) {
    const id = idOf(x.id); const text = String(x.text ?? '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();
    if (!id || ids.has(id)) return { ok: false, error: 'A text has no id.' }; ids.add(id);
    if (!text) continue;
    if (text.length > MAX_TEXT_CHARS) return { ok: false, error: `A text is longer than ${MAX_TEXT_CHARS} letters.` };
    const span = within(x.start, x.end); if (!span) continue;
    texts.push({ id, text, start: span[0], end: span[1], x: round3(clamp(num(x.x, 0.5), 0.05, 0.95)), y: round3(clamp(num(x.y, 0.3), 0.05, 0.95)), size: round3(clamp(num(x.size, 1), 0.5, 2.5)),
      color: colorOf(x.color), style: oneOf(x.style, TEXT_STYLES.map((s) => s.id), 'outline'), font: oneOf(x.font, TEXT_FONTS.map((f) => f.id), 'sans'), anim: oneOf(x.anim, TEXT_ANIMS.map((a) => a.id), 'fade') });
  }
  const rawOverlays = list(input.overlays); if (rawOverlays.length > MAX_OVERLAYS) return { ok: false, error: `A reel can have up to ${MAX_OVERLAYS} overlays.` };
  const overlays: TimelineOverlay[] = [];
  for (const o of rawOverlays) {
    const id = idOf(o.id); const src = idOf(o.src); const media = ctx.media.get(src);
    if (!id || ids.has(id)) return { ok: false, error: 'An overlay has no id.' }; ids.add(id);
    if (!media || media.kind === 'audio') return { ok: false, error: 'An overlay photo or clip is missing. Add it again.' };
    const span = within(o.start, o.end); if (!span) continue;
    const kind = media.kind === 'image' ? 'photo' : 'video';
    const from = kind === 'video' ? round3(clamp(num(o.from, 0), 0, Math.max(0, (media.seconds ?? 0) - 0.1))) : 0;
    const end = kind === 'video' ? Math.min(span[1], round3(span[0] + (media.seconds ?? 0) - from)) : span[1];
    if (end - span[0] < 0.1) continue;
    overlays.push({ id, src, kind, from, start: span[0], end, mode: o.mode === 'full' ? 'full' : 'pip', x: round3(clamp(num(o.x, 0.5), 0, 1)), y: round3(clamp(num(o.y, 0.3), 0, 1)),
      scale: round3(clamp(num(o.scale, 0.45), 0.2, 1)), volume: kind === 'video' && media.hasAudio !== false ? round3(clamp(num(o.volume, 0), 0, 2)) : 0 });
  }
  const rawMusic = list(input.music); if (rawMusic.length > MAX_MUSIC) return { ok: false, error: `A reel can have up to ${MAX_MUSIC} music tracks.` };
  const music: TimelineMusic[] = [];
  for (const m of rawMusic) {
    const id = idOf(m.id); const src = m.src === 'bed' ? 'bed' : idOf(m.src); const media = src === 'bed' ? { kind: 'audio' as const } : ctx.media.get(src);
    if (!id || ids.has(id)) return { ok: false, error: 'A music track has no id.' }; ids.add(id);
    if (!media || media.kind === 'image' || (media.kind === 'video' && media.hasAudio === false)) return { ok: false, error: 'A music track is missing. Add it again.' };
    const span = within(m.start, m.end); if (!span) continue;
    music.push({ id, src, from: round3(clamp(num(m.from, 0), 0, 3600)), start: span[0], end: span[1], volume: round3(clamp(num(m.volume, 0.5), 0, 1.5)), fade: m.fade !== false, duck: m.duck !== false });
  }
  return { ok: true, timeline: { clips, texts, overlays, music }, seconds: total };
}

/** Emoji and other pictographs (the reel's text renderer has no emoji font: they would show as boxes). */
export const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u{FE0F}\u{200D}\u{20E3}]/gu;
export const withoutEmoji = (text: string) => text.replace(EMOJI, '').replace(/[ \t]{2,}/g, ' ');

/**
 * Neighbouring clips that play straight on from each other in the same file, with nothing different about them, as
 * one clip: the made reel cut into clips and left alone renders as one piece (and its frames are not rounded per clip).
 */
export function mergeRuns(clips: TimelineClip[]): TimelineClip[] {
  const look = (c: TimelineClip) => JSON.stringify({ ...c, id: '', from: 0, to: 0, transition: undefined });
  const runs: TimelineClip[] = [];
  for (const clip of clips) {
    const last = runs[runs.length - 1];
    if (last && last.kind === 'video' && clip.kind === 'video' && last.src === clip.src && !last.transition && Math.abs(last.to - clip.from) < 0.0005 && look(last) === look(clip)) {
      runs[runs.length - 1] = { ...last, to: clip.to, transition: clip.transition };
    } else runs.push({ ...clip });
  }
  return runs;
}

/** True when the timeline is the made reel untouched (one clip or its pieces in order, nothing on top). */
export function isUntouched(timeline: ClipTimeline, reelSeconds: number) {
  if (timeline.texts.length || timeline.overlays.length || timeline.music.length) return false;
  let at = 0;
  for (const clip of timeline.clips) {
    if (clip.src !== 'reel' || clip.kind !== 'video' || clip.speed !== 1 || clip.volume !== 1 || clip.look || clip.adjust || clip.zoom || clip.flip || clip.rotate || clip.fit || clip.transition) return false;
    if (Math.abs(clip.from - at) > 0.02) return false; at = clip.to;
  }
  return Math.abs(at - reelSeconds) < 0.05;
}

/**
 * A saved timeline after the reel was sped up or slowed down (`factor` = new length / old length): its reel parts and
 * everything placed on the edited reel move with it. Check it again before use.
 */
export function scaleTimeline(timeline: ClipTimeline, factor: number): ClipTimeline {
  const s = (t: number) => round3(t * factor);
  return {
    clips: timeline.clips.map((clip) => (clip.src === 'reel' ? { ...clip, from: s(clip.from), to: s(clip.to) } : clip)),
    texts: timeline.texts.map((x) => ({ ...x, start: s(x.start), end: s(x.end) })),
    overlays: timeline.overlays.map((o) => ({ ...o, start: s(o.start), end: s(o.end) })),
    music: timeline.music.map((m) => ({ ...m, start: s(m.start), end: s(m.end) })),
  };
}

// ---------------------------------------------------------------- rendering (FFmpeg arguments; run by server/index.ts)

/** atempo takes 0.5..2 per step. */
export function atempoChain(speed: number) {
  const steps: string[] = []; let s = speed;
  while (s > 2 + 1e-9) { steps.push('atempo=2'); s /= 2; }
  while (s < 0.5 - 1e-9) { steps.push('atempo=0.5'); s /= 0.5; }
  if (Math.abs(s - 1) > 1e-9) steps.push(`atempo=${round3(s)}`);
  return steps.join(',');
}
const sec = (t: number) => t.toFixed(3);
/** Fill or fit a picture into W×H (fit: the picture whole, on a blurred copy of itself). `pre` names the input link. */
function frameChain(pre: string, clip: Pick<TimelineClip, 'zoom' | 'panX' | 'panY' | 'flip' | 'rotate' | 'fit'>, W: number, H: number, out: string) {
  const turn = clip.rotate === 90 ? 'transpose=1,' : clip.rotate === 270 ? 'transpose=2,' : clip.rotate === 180 ? 'hflip,vflip,' : '';
  const flip = clip.flip ? 'hflip,' : '';
  const z = clip.zoom ?? 1;
  const zoom = z !== 1 ? `,crop=w=iw/${z}:h=ih/${z}:x=(iw-iw/${z})*${round3((1 - (clip.panX ?? 0)) / 2)}:y=(ih-ih/${z})*${round3((1 - (clip.panY ?? 0)) / 2)},scale=${W}:${H}:flags=lanczos` : '';
  if (clip.fit === 'fit') {
    return `[${pre}]${turn}${flip}setsar=1,split[${out}a][${out}b];[${out}a]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},boxblur=24:2,eq=brightness=-0.06[${out}bg];` +
      `[${out}b]scale=${W}:${H}:force_original_aspect_ratio=decrease:flags=lanczos[${out}fg];[${out}bg][${out}fg]overlay=(W-w)/2:(H-h)/2${zoom}[${out}]`;
  }
  return `[${pre}]${turn}${flip}scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H},setsar=1${zoom}[${out}]`;
}

/**
 * FFmpeg arguments that turn one clip into a W×H, 30 fps segment of exactly its length with stereo 48 kHz sound
 * (silence when it has none). `input.file` is the made reel or her photo / clip.
 */
export function segmentArgs(clip: TimelineClip, input: { file: string; hasAudio: boolean }, W: number, H: number, output: string) {
  const length = clipLength(clip); const frames = Math.max(1, Math.round(length * FPS));
  const args = ['-hide_banner', '-v', 'error', '-y'];
  const look = lookFilter(clip);
  const filters: string[] = [];
  if (clip.kind === 'photo') {
    args.push('-loop', '1', '-framerate', String(FPS), '-t', sec(length + 0.2), '-i', input.file);
    filters.push(`[0:v]fps=${FPS},setpts=PTS-STARTPTS[raw]`);
  } else if (clip.kind === 'freeze') {
    args.push('-ss', sec(clip.from), '-t', '0.2', '-i', input.file);
    filters.push(`[0:v]trim=end_frame=1,setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=${sec(length + 0.2)},fps=${FPS}[raw]`);
  } else {
    args.push('-ss', sec(clip.from), '-t', sec(clip.to - clip.from + 0.05), '-i', input.file);
    filters.push(`[0:v]setpts=(PTS-STARTPTS)/${clip.speed},fps=${FPS}[raw]`);
  }
  filters.push(frameChain('raw', clip, W, H, 'framed'));
  filters.push(`[framed]${look ? `${look},` : ''}format=yuv420p,tpad=stop_mode=clone:stop_duration=0.3,trim=end_frame=${frames},setpts=PTS-STARTPTS[v]`); // never short at the reel's end
  const sound = clip.kind === 'video' && input.hasAudio && clip.volume > 0;
  if (sound) {
    const tempo = atempoChain(clip.speed);
    filters.push(`[0:a]asetpts=PTS-STARTPTS${tempo ? `,${tempo}` : ''},volume=${clip.volume},aformat=sample_rates=48000:channel_layouts=stereo,apad,atrim=duration=${sec(frames / FPS)}[a]`);
  } else {
    args.push('-f', 'lavfi', '-t', sec(frames / FPS + 0.1), '-i', 'anullsrc=r=48000:cl=stereo');
    filters.push(`[1:a]atrim=duration=${sec(frames / FPS)}[a]`);
  }
  args.push('-filter_complex', filters.join(';'), '-map', '[v]', '-map', '[a]', '-frames:v', String(frames), '-r', String(FPS),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', output);
  return args;
}

/** Text on the reel as an ASS subtitle file (libass draws every script, Malayalam too). */
export function textsAss(texts: TimelineText[], W: number, H: number) {
  const bgr = (hex: string, alpha = 0) => `&H${alpha.toString(16).padStart(2, '0').toUpperCase()}${hex.slice(5, 7)}${hex.slice(3, 5)}${hex.slice(1, 3)}`;
  const time = (t: number) => { const cs = Math.max(0, Math.round(t * 100)); const h = Math.floor(cs / 360000); const m = Math.floor(cs / 6000) % 60; const s = Math.floor(cs / 100) % 60; return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`; };
  const dark = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) < 110; };
  const lines = [
    '[Script Info]', 'ScriptType: v4.00+', `PlayResX: ${W}`, `PlayResY: ${H}`, 'WrapStyle: 0', 'ScaledBorderAndShadow: yes', '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    'Style: outline,Noto Sans,78,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,5,0,5,60,60,60,1',
    'Style: box,Noto Sans,78,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,3,18,0,5,60,60,60,1',
    'Style: shadow,Noto Sans,78,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,-1,0,0,0,100,100,0,0,1,0,6,5,60,60,60,1',
    'Style: plain,Noto Sans,78,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,5,60,60,60,1',
    '', '[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ];
  texts.forEach((text, i) => {
    const family = TEXT_FONTS.find((f) => f.id === text.font)?.family ?? 'Noto Sans';
    const x = Math.round(text.x * W); const y = Math.round(text.y * H); const size = Math.round(TEXT_PX * text.size * (H / 1920));
    const ink = bgr(text.color);
    // the box is the text's colour's opposite (black text on a white box); the outline is black unless the text is dark
    const edge = text.style === 'box' ? bgr(dark(text.color) ? '#FFFFFF' : '#000000', 0x30) : bgr(dark(text.color) ? '#FFFFFF' : '#000000');
    const length = Math.round((text.end - text.start) * 1000);
    const anim = text.anim === 'fade' ? `\\fad(${Math.min(250, length / 3 | 0)},${Math.min(200, length / 3 | 0)})`
      : text.anim === 'pop' ? `\\fad(80,${Math.min(150, length / 3 | 0)})\\fscx55\\fscy55\\t(0,180,\\fscx108\\fscy108)\\t(180,260,\\fscx100\\fscy100)`
      : text.anim === 'slide' ? `\\fad(${Math.min(200, length / 3 | 0)},${Math.min(150, length / 3 | 0)})\\move(${x},${y + Math.round(H * 0.04)},${x},${y},0,280)` : '';
    const pos = text.anim === 'slide' ? '' : `\\pos(${x},${y})`;
    const body = withoutEmoji(text.text).replace(/\\/g, '\\\\').replace(/\{/g, '(').replace(/\}/g, ')').replace(/\n/g, '\\N');
    lines.push(`Dialogue: ${i},${time(text.start)},${time(text.end)},${text.style},,0,0,0,,{\\an5${pos}\\fn${family}\\fs${size}\\c${ink}\\3c${edge}${text.style === 'outline' ? `\\bord${Math.max(2, Math.round(size * 0.07))}` : ''}${text.style === 'box' ? `\\bord${Math.round(size * 0.24)}` : ''}${anim}}${body}`);
  });
  return lines.join('\n') + '\n';
}

export type JoinInput = { file: string; length: number };
/**
 * One FFmpeg run that joins the segments (with their transitions), adds the reel's ending (`tail`, unchanged), the
 * overlays, the text (ASS file) and the music, and writes the reel. Overlay and music files are resolved by the caller.
 */
export function joinArgs(options: {
  segments: JoinInput[]; transitions: Array<{ kind: TransitionId; seconds: number } | null>; tail: JoinInput | null;
  overlays: Array<TimelineOverlay & { file: string; hasAudio: boolean }>; music: Array<TimelineMusic & { file: string }>;
  assFile: string | null; W: number; H: number; output: string; escape: (path: string) => string;
}) {
  const { segments, W, H } = options;
  const args = ['-hide_banner', '-v', 'error', '-y'];
  const filters: string[] = [];
  segments.forEach((seg) => args.push('-i', seg.file));
  // the joined talk: cuts are concatenated, transitions cross-fade picture and sound
  segments.forEach((_, i) => filters.push(`[${i}:v]fps=${FPS},format=yuv420p,setsar=1,settb=1/${FPS}[v${i}]`, `[${i}:a]aformat=sample_rates=48000:channel_layouts=stereo[a${i}]`));
  let v = 'v0'; let a = 'a0'; let length = segments[0].length;
  for (let i = 1; i < segments.length; i += 1) {
    const t = options.transitions[i - 1]; const nv = `jv${i}`; const na = `ja${i}`;
    if (t && t.kind !== 'none' && t.seconds > 0) {
      const ff = TRANSITIONS.find((x) => x.id === t.kind)?.ff || 'fade';
      filters.push(`[${v}][v${i}]xfade=transition=${ff}:duration=${sec(t.seconds)}:offset=${sec(Math.max(0, length - t.seconds))},settb=1/${FPS}[${nv}]`);
      filters.push(`[${a}][a${i}]acrossfade=d=${sec(t.seconds)}:c1=tri:c2=tri[${na}]`);
      length += segments[i].length - t.seconds;
    } else {
      filters.push(`[${v}][${a}][v${i}][a${i}]concat=n=2:v=1:a=1[${nv}c][${na}]`, `[${nv}c]settb=1/${FPS}[${nv}]`);
      length += segments[i].length;
    }
    v = nv; a = na;
  }
  let input = segments.length;
  // overlays: full screen (cover) or picture-in-picture with a white edge, at their times
  const sounds: string[] = [];
  options.overlays.forEach((o, k) => {
    const span = o.end - o.start;
    if (o.kind === 'photo') args.push('-loop', '1', '-framerate', String(FPS), '-t', sec(span + 0.1), '-i', o.file);
    else args.push('-ss', sec(o.from), '-t', sec(span + 0.1), '-i', o.file);
    const pw = Math.round((W * o.scale) / 2) * 2;
    const fit = o.mode === 'full'
      ? `scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H}`
      : `scale=${pw}:-2:flags=lanczos,pad=iw+12:ih+12:6:6:color=white`;
    filters.push(`[${input}:v]fps=${FPS},${fit},setsar=1,format=yuva420p,trim=duration=${sec(span)},setpts=PTS-STARTPTS+${sec(o.start)}/TB[ov${k}]`);
    const x = o.mode === 'full' ? '0' : `${Math.round(W * o.x)}-w/2`; const y = o.mode === 'full' ? '0' : `${Math.round(H * o.y)}-h/2`;
    filters.push(`[${v}][ov${k}]overlay=x=${x}:y=${y}:eof_action=pass:enable='between(t,${sec(o.start)},${sec(o.end)})'[ovl${k}]`);
    v = `ovl${k}`;
    if (o.kind === 'video' && o.hasAudio && o.volume > 0) {
      filters.push(`[${input}:a]atrim=duration=${sec(span)},asetpts=PTS-STARTPTS,volume=${o.volume},aformat=sample_rates=48000:channel_layouts=stereo,adelay=${Math.round(o.start * 1000)}:all=1[os${k}]`);
      sounds.push(`os${k}`);
    }
    input += 1;
  });
  if (options.assFile) { filters.push(`[${v}]ass=filename=${options.escape(options.assFile)}[vt]`); v = 'vt'; }
  // music: looped if shorter than its part, faded, and lowered under the talk (ducking) when asked
  const voiceTaps = options.music.filter((m) => m.duck).length;
  if (voiceTaps) { filters.push(`[${a}]asplit=${voiceTaps + 1}[voice]${options.music.filter((m) => m.duck).map((_, k) => `[sc${k}]`).join('')}`); a = 'voice'; }
  let tap = 0;
  options.music.forEach((m, k) => {
    const span = m.end - m.start;
    args.push('-stream_loop', '-1', '-i', m.file);
    const fade = m.fade ? `,afade=t=in:d=${sec(Math.min(0.8, span / 4))},afade=t=out:st=${sec(Math.max(0, span - Math.min(1.5, span / 3)))}:d=${sec(Math.min(1.5, span / 3))}` : '';
    filters.push(`[${input}:a]atrim=start=${sec(m.from)}:duration=${sec(span)},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo,volume=${m.volume}${fade},adelay=${Math.round(m.start * 1000)}:all=1,apad=whole_dur=${sec(length)}[mu${k}]`);
    if (m.duck) { filters.push(`[mu${k}][sc${tap}]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[md${k}]`); tap += 1; sounds.push(`md${k}`); }
    else sounds.push(`mu${k}`);
    input += 1;
  });
  if (sounds.length) { filters.push(`[${a}]${sounds.map((s) => `[${s}]`).join('')}amix=inputs=${sounds.length + 1}:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.97:level=false[mix]`); a = 'mix'; }
  // the reel's ending and cover after the talk, as they were
  if (options.tail) {
    args.push('-i', options.tail.file);
    filters.push(`[${input}:v]fps=${FPS},format=yuv420p,setsar=1,settb=1/${FPS}[tv]`, `[${input}:a]aformat=sample_rates=48000:channel_layouts=stereo[ta]`);
    filters.push(`[${v}][${a}][tv][ta]concat=n=2:v=1:a=1[fv][fa]`); v = 'fv'; a = 'fa';
    input += 1;
  }
  const total = length + (options.tail?.length ?? 0);
  args.push('-filter_complex', filters.join(';'), '-map', `[${v}]`, '-map', `[${a}]`, '-t', sec(total), '-r', String(FPS),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', options.output);
  return { args, talkSeconds: round3(length), total: round3(total) };
}
