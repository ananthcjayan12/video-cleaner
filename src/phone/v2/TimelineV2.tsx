import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { api, uploadFile, type AutoJob, type EditorMediaItem, type ReelClips } from '../../api';
import {
  CLIP_SPEEDS, LOOKS, MIN_CLIP, TEXT_ANIMS, TEXT_COLORS, TEXT_FONTS, TEXT_PX, TEXT_STYLES, TRANSITIONS, clipAt, clipLength, frameCss, initialClips,
  layoutClips, lookCss, snapToGap, sourceTime, splitAt, transitionSeconds, withoutEmoji, EMOJI,
  type ClipTimeline, type TimelineClip, type TimelineMusic, type TimelineOverlay, type TimelineText,
} from '../../../server/reel-clips';
import { Button, Chips, Confirm, Empty, IconTile, List, Notice, Row, Seg, Sheet, Spinner, Toggle, TopBar, cx } from '../ui/blocks';
import { Icon, type IconName } from '../ui/icons';
import { errorText, Loading } from './shared';
import './timeline.css';

/**
 * "Edit video" (owner, 2026-12-17: "all major features like CapCut, like the Edits app"): the made reel on a clip
 * timeline for every kind of reel. Split, delete, trim, move, duplicate, replace and add clips; speed, volume, looks,
 * crop / zoom / flip, freeze frames and transitions; text, overlays and music on top. The preview plays the edit at once
 * (the made reel and her files, skipped and sped up in the browser); Save renders it on the server from the made reel
 * (server/reel-clips.ts, the same rules). "Words" opens the line editor (EditV2), which makes the reel again.
 */
type Data = Extract<ReelClips, { editable: true }>;
type Media = EditorMediaItem & { url: string };
type What = 'clip' | 'text' | 'overlay' | 'music';
type Sel = { kind: What; id: string } | null;
type Tool = '' | 'speed' | 'volume' | 'look' | 'adjust' | 'crop' | 'transition' | 'text' | 'overlay' | 'music';
type Purpose = 'clip' | 'replace' | 'overlay' | 'music';
type Drag =
  | { kind: 'trim'; id: string; side: 'l' | 'r'; x0: number; orig: TimelineClip; moved: boolean }
  | { kind: 'item'; what: Exclude<What, 'clip'>; id: string; mode: 'move' | 'l' | 'r'; x0: number; orig: { start: number; end: number; from: number }; moved: boolean }
  | { kind: 'place'; what: 'text' | 'overlay'; id: string; x0: number; y0: number; orig: { x: number; y: number }; moved: boolean };

const ZOOMS = [14, 28, 56, 100];
const EMPTY: ClipTimeline = { clips: [], texts: [], overlays: [], music: [] };
let counter = Math.floor(Date.now() % 46656);
const newId = (prefix: string) => `${prefix}${(counter++).toString(36)}${Math.floor(Math.random() * 36 ** 2).toString(36)}`;
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const r3 = (n: number) => Math.round(n * 1000) / 1000;
const onFrame = (t: number) => Math.round(t * 30) / 30;
const stamp = (t: number) => `${Math.floor(Math.max(0, t) / 60)}:${(Math.max(0, t) % 60).toFixed(1).padStart(4, '0')}`;
const clock = (t: number) => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.round(Math.max(0, t)) % 60).padStart(2, '0')}`;
const readDraft = (key: string) => { try { const text = localStorage.getItem(key); return text ? JSON.parse(text) as ClipTimeline : null; } catch { return null; } };

export default function TimelinePage({ id, onBack, onJob, onToast, onWords }: { id: string; onBack: () => void; onJob: (job: AutoJob) => void; onToast: (text: string) => void; onWords?: () => void }) {
  const [data, setData] = useState<ReelClips | null>(null); const [error, setError] = useState('');
  useEffect(() => { void api.reelClips(id).then(setData, (err) => setError(errorText(err))); }, [id]);
  // the light editing copy is made the first time: until then the reel's preview plays, then the copy takes over
  const preparing = Boolean(data?.editable && data.reel.preparing);
  useEffect(() => {
    if (!preparing) return;
    let tries = 0; let stop = false;
    const look = () => { if (stop || tries++ > 40) return; void api.reelClips(id).then((next) => {
      if (stop) return;
      if (next.editable && !next.reel.preparing && next.reel.url) setData((d) => (d?.editable ? { ...d, reel: { ...d.reel, url: next.reel.url, preparing: false } } : d)); else timer = window.setTimeout(look, 4000);
    }, () => { timer = window.setTimeout(look, 6000); }); };
    let timer = window.setTimeout(look, 4000);
    return () => { stop = true; window.clearTimeout(timer); };
  }, [id, preparing]);
  const shell = (body: React.ReactNode) => <><TopBar className="is-back"><Button icon="back" onClick={onBack}>Your reel</Button></TopBar><div className="ui-content ui-frame-step">{body}</div></>;
  if (error) return shell(<Notice tone="error">{error}</Notice>);
  if (!data) return shell(<Loading text="Opening the editor…" />);
  if (!data.editable) return shell(<Empty icon="cut" title="This reel can't be edited now" text={data.why} />);
  return <Editor id={id} data={data} onBack={onBack} onJob={onJob} onToast={onToast} onWords={data.lines ? onWords : undefined} />;
}

function Editor({ id, data, onBack, onJob, onToast, onWords }: { id: string; data: Data; onBack: () => void; onJob: (job: AutoJob) => void; onToast: (text: string) => void; onWords?: () => void }) {
  const reelSeconds = data.reel.seconds;
  const made = useMemo<ClipTimeline>(() => ({ ...EMPTY, clips: initialClips(reelSeconds, data.cuts) }), [data, reelSeconds]);
  const start = data.timeline ?? made;
  const draftKey = `pr-clips:${id}:${data.version}:${data.clipVersion}`;
  const [history, setHistory] = useState(() => ({ past: [] as ClipTimeline[], now: readDraft(draftKey) ?? start, future: [] as ClipTimeline[] }));
  const tl = history.now;
  const change = (next: ClipTimeline, mode: 'push' | 'replace' = 'push') =>
    setHistory((h) => (mode === 'replace' ? { ...h, now: next } : { past: [...h.past, h.now].slice(-80), now: next, future: [] }));
  const undo = () => setHistory((h) => (h.past.length ? { past: h.past.slice(0, -1), now: h.past[h.past.length - 1], future: [h.now, ...h.future] } : h));
  const redo = () => setHistory((h) => (h.future.length ? { past: [...h.past, h.now], now: h.future[0], future: h.future.slice(1) } : h));
  const dirty = JSON.stringify(tl) !== JSON.stringify(start);
  useEffect(() => { if (readDraft(draftKey)) onToast('Your unsaved changes are back.'); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // an unsaved edit survives a closed tab or a phone call
    const timer = window.setTimeout(() => { try { if (dirty) localStorage.setItem(draftKey, JSON.stringify(tl)); else localStorage.removeItem(draftKey); } catch { /* full or private */ } }, 400);
    return () => window.clearTimeout(timer);
  }, [tl, dirty, draftKey]);
  const forget = () => { try { localStorage.removeItem(draftKey); } catch { /* ignore */ } };

  const [media, setMedia] = useState<Media[]>(data.media);
  const byId = useMemo(() => new Map(media.map((m) => [m.id, m])), [media]);
  const lay = useMemo(() => layoutClips(tl.clips), [tl.clips]);
  const total = lay.total;
  const [sel, setSel] = useState<Sel>(null); const [tool, setTool] = useState<Tool>('');
  const [sheet, setSheet] = useState<'' | 'save' | 'leave' | 'words' | 'reset' | Purpose>('');
  const [zoom, setZoom] = useState(1); const pps = ZOOMS[zoom];
  const select = (next: Sel) => { setSel(next); setTool(''); };

  // ---------------------------------------------------------------- preview engine (DOM, outside React's render)
  const v0 = useRef<HTMLVideoElement>(null); const v1 = useRef<HTMLVideoElement>(null); const img = useRef<HTMLImageElement>(null);
  const stage = useRef<HTMLDivElement>(null); const strip = useRef<HTMLDivElement>(null);
  const layers = useRef(new Map<string, HTMLMediaElement>()); const boxes = useRef(new Map<string, HTMLDivElement>());
  const lastDrag = useRef(0); const justDragged = () => Date.now() - lastDrag.current < 350;
  const eng = useRef({ t: 0, playing: false, last: 0, index: -1, el: 0, ui: 0, frame: 0, unlocked: false, silent: false, told: false });
  const live = useRef({ tl, lay, pps, total, byId }); live.current = { tl, lay, pps, total, byId };
  const [now, setNow] = useState(0); const [playing, setPlaying] = useState(false);
  const programmatic = useRef(false);
  const timeText = useRef<HTMLSpanElement>(null); const textBoxes = useRef(new Map<string, HTMLDivElement>());

  const urlOf = (src: string) => (src === 'reel' ? data.reel.url ?? '' : live.current.byId.get(src)?.url ?? '');
  const videoFor = (url: string) => {
    const els = [v0.current!, v1.current!]; const cur = els[eng.current.el]; const other = els[1 - eng.current.el];
    if (cur.dataset.src === url) return cur;
    if (other.dataset.src !== url) { other.dataset.src = url; other.src = url; }
    eng.current.el = 1 - eng.current.el; return other;
  };
  const showFrame = (t: number, play: boolean) => {
    const { tl: { clips } } = live.current; const at = clipAt(clips, t); const a = v0.current; const b = v1.current; const pic = img.current;
    if (!at || !a || !b || !pic) return;
    const clip = clips[at.index]; const changed = at.index !== eng.current.index;
    if (changed && eng.current.index >= 0 && play && clips[at.index - 1]?.transition && transitionSeconds(clips, at.index - 1) > 0) stage.current?.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 280 });
    eng.current.index = at.index;
    const style = (el: HTMLElement) => { el.style.filter = lookCss(clip); el.style.transform = frameCss(clip); el.style.objectFit = clip.fit === 'fit' ? 'contain' : 'cover'; };
    if (clip.kind === 'photo') {
      a.pause(); b.pause(); a.hidden = true; b.hidden = true; pic.hidden = false;
      const url = urlOf(clip.src); if (pic.dataset.src !== url) { pic.dataset.src = url; pic.src = url; }
      style(pic); return;
    }
    pic.hidden = true;
    const el = videoFor(urlOf(clip.src)); const other = el === a ? b : a;
    other.pause(); other.hidden = true; el.hidden = false; style(el);
    const want = sourceTime(clip, at.offset);
    el.playbackRate = clip.kind === 'video' ? clip.speed : 1;
    el.muted = eng.current.silent || clip.kind === 'freeze' || clip.volume === 0; el.volume = clamp(clip.volume, 0, 1);
    if (clip.kind === 'freeze' || !play) {
      el.pause(); if (Math.abs(el.currentTime - want) > 0.03) el.currentTime = want;
    } else {
      // a join that just goes on in the same video needs no seek (a phone stalls on each one)
      if (Math.abs(el.currentTime - want) > (changed ? 0.12 : 0.35)) el.currentTime = want;
      if (el.paused) void el.play().catch((err: unknown) => {
        // the phone would not start it with sound: play without (a picture that moves beats one that stands still)
        if ((err as Error)?.name !== 'NotAllowedError' || el.muted || !eng.current.playing) return;
        eng.current.silent = true; el.muted = true; void el.play().catch(() => undefined);
        if (!eng.current.told) { eng.current.told = true; onToast('Playing without sound. Tap pause, then play, for sound.'); }
      });
    }
  };
  const syncLayers = (t: number, play: boolean) => {
    const { tl: timeline } = live.current;
    for (const x of timeline.texts) { const el = textBoxes.current.get(x.id); if (el) el.style.display = t >= x.start && t < x.end ? '' : 'none'; }
    for (const o of timeline.overlays) {
      const on = t >= o.start && t < o.end; const want = o.from + (t - o.start);
      const box = boxes.current.get(o.id); if (box) box.hidden = !on;
      const el = layers.current.get(o.id); if (!el || o.kind !== 'video') continue;
      el.muted = o.volume === 0; el.volume = clamp(o.volume, 0, 1);
      if (!on) { el.pause(); continue; }
      if (Math.abs(el.currentTime - want) > (play ? 0.35 : 0.03)) el.currentTime = want;
      if (play && el.paused) void el.play().catch(() => undefined); else if (!play) el.pause();
    }
    for (const m of timeline.music) {
      const el = layers.current.get(m.id); if (!el) continue;
      const on = play && t >= m.start && t < m.end;
      if (!on) { el.pause(); continue; }
      const length = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : Infinity;
      const want = (m.from + (t - m.start)) % length;
      const fadeIn = m.fade ? clamp((t - m.start) / 0.8, 0, 1) : 1; const fadeOut = m.fade ? clamp((m.end - t) / 1.5, 0, 1) : 1;
      el.volume = clamp(m.volume * (m.duck ? 0.6 : 1) * Math.min(fadeIn, fadeOut), 0, 1);
      if (Math.abs(el.currentTime - want) > 0.4) el.currentTime = want;
      if (el.paused) void el.play().catch(() => undefined);
    }
  };
  const follow = (t: number) => {
    const el = strip.current; if (!el) return; const x = t * live.current.pps;
    if (Math.abs(el.scrollLeft - x) >= 1) { programmatic.current = true; el.scrollLeft = x; }
  };
  const seek = (t: number) => {
    const at = clamp(t, 0, live.current.total); eng.current.t = at;
    showFrame(at, false); syncLayers(at, false); setNow(at); follow(at);
  };
  const stopAll = () => { for (const el of [v0.current, v1.current, ...layers.current.values()]) el?.pause(); };
  const pause = () => { eng.current.playing = false; cancelAnimationFrame(eng.current.frame); stopAll(); setPlaying(false); setNow(eng.current.t); };
  const tick = (frameAt: number) => {
    const e = eng.current; if (!e.playing) return;
    const { tl: { clips }, lay: layout, total: end } = live.current;
    const at = clipAt(clips, e.t); const clip = at ? clips[at.index] : null;
    const els = [v0.current!, v1.current!]; const el = els[e.el];
    let t = e.t + (frameAt - e.last) / 1000;
    // while the video is still seeking or loading the clock waits for it (else the picture falls behind and it seeks again and again)
    if (at && clip?.kind === 'video' && e.index === at.index && el.dataset.src === urlOf(clip.src) && (el.seeking || el.readyState < 3 || el.paused)) t = e.t;
    else if (at && clip?.kind === 'video' && e.index === at.index && !el.paused && !el.seeking && el.dataset.src === urlOf(clip.src)) {
      const byVideo = layout.starts[at.index] + (el.currentTime - clip.from) / clip.speed;
      if (Math.abs(byVideo - e.t) < 1) t = byVideo; // the video is the clock while it plays (ahead or a little behind: never seek it to a clock of our own)
    }
    e.last = frameAt;
    if (t >= end) { e.t = end; pause(); seek(end); return; }
    e.t = t; showFrame(t, true); syncLayers(t, true); follow(t);
    if (frameAt - e.ui > 90) { e.ui = frameAt; if (timeText.current) timeText.current.textContent = `${stamp(t)} / ${stamp(end)}`; }
    e.frame = requestAnimationFrame(tick);
  };
  const play = () => {
    const e = eng.current; e.silent = false;
    // phones start a video with sound only from inside a tap: every element is started (and stopped) here once, and the
    // one under the playhead is started for real here too, not a frame later
    if (!e.unlocked) {
      e.unlocked = true;
      for (const el of [v0.current, v1.current, ...layers.current.values()]) if (el && el.getAttribute('src')) { void el.play().catch(() => undefined); el.pause(); }
    }
    if (e.t >= live.current.total - 0.05) seek(0);
    e.playing = true; e.last = performance.now(); e.index = -1; setPlaying(true);
    showFrame(e.t, true); syncLayers(e.t, true);
    cancelAnimationFrame(e.frame); e.frame = requestAnimationFrame(tick);
  };
  const toggle = () => (eng.current.playing ? pause() : play());
  useEffect(() => () => cancelAnimationFrame(eng.current.frame), []);
  // after any change the preview shows the frame under the playhead again
  useEffect(() => { if (!eng.current.playing) { const t = Math.min(eng.current.t, total); eng.current.t = t; showFrame(t, false); syncLayers(t, false); setNow(t); } }, [tl, media]); // eslint-disable-line react-hooks/exhaustive-deps
  // the time is written straight on the page (while playing too, without a React render)
  useLayoutEffect(() => { if (timeText.current) timeText.current.textContent = `${stamp(now)} / ${stamp(total)}`; }, [now, total]);
  useEffect(() => { follow(eng.current.t); }, [pps]); // eslint-disable-line react-hooks/exhaustive-deps
  const onScroll = () => {
    if (programmatic.current) { programmatic.current = false; return; }
    const el = strip.current; if (!el || drag.current) return;
    if (eng.current.playing) pause();
    const t = clamp(el.scrollLeft / pps, 0, total); eng.current.t = t; showFrame(t, false); syncLayers(t, false); setNow(t);
  };

  // ---------------------------------------------------------------- edits
  const clipIndex = sel?.kind === 'clip' ? tl.clips.findIndex((c) => c.id === sel.id) : -1;
  const clip = clipIndex >= 0 ? tl.clips[clipIndex] : undefined;
  const text = sel?.kind === 'text' ? tl.texts.find((x) => x.id === sel.id) : undefined;
  const overlay = sel?.kind === 'overlay' ? tl.overlays.find((x) => x.id === sel.id) : undefined;
  const music = sel?.kind === 'music' ? tl.music.find((x) => x.id === sel.id) : undefined;
  const setClip = (next: TimelineClip, mode: 'push' | 'replace' = 'push') => change({ ...tl, clips: tl.clips.map((c) => (c.id === next.id ? next : c)) }, mode);
  const setText = (next: TimelineText, mode: 'push' | 'replace' = 'push') => change({ ...tl, texts: tl.texts.map((x) => (x.id === next.id ? next : x)) }, mode);
  const setOverlay = (next: TimelineOverlay, mode: 'push' | 'replace' = 'push') => change({ ...tl, overlays: tl.overlays.map((x) => (x.id === next.id ? next : x)) }, mode);
  const setMusic = (next: TimelineMusic, mode: 'push' | 'replace' = 'push') => change({ ...tl, music: tl.music.map((x) => (x.id === next.id ? next : x)) }, mode);
  const sourceSeconds = (c: TimelineClip) => (c.src === 'reel' ? reelSeconds : byId.get(c.src)?.seconds ?? c.to);
  /** Everything on top keeps inside the reel when it gets shorter. */
  const fit = (next: ClipTimeline): ClipTimeline => {
    const end = layoutClips(next.clips).total;
    const keep = <T extends { start: number; end: number }>(items: T[]) => items.filter((x) => x.start < end - 0.1).map((x) => (x.end > end ? { ...x, end: r3(end) } : x));
    return { ...next, texts: keep(next.texts), overlays: keep(next.overlays), music: keep(next.music) };
  };
  const clipUnder = () => clipAt(tl.clips, eng.current.t);

  const split = () => {
    const at = clipUnder(); if (!at) return;
    const c = tl.clips[at.index];
    let t = eng.current.t;
    if (c.src === 'reel' && c.kind === 'video') { // on a word gap, so a word is never cut in half
      const s = snapToGap(sourceTime(c, at.offset), data.words, 0.25);
      t = lay.starts[at.index] + (s - c.from) / c.speed;
    }
    const next = splitAt(tl.clips, onFrame(t), newId('c'));
    if (!next) return onToast('Move the playhead into the clip, away from its ends.');
    change({ ...tl, clips: next }); select({ kind: 'clip', id: next[at.index + 1].id }); seek(layoutClips(next).starts[at.index + 1]);
  };
  const remove = () => {
    if (!clip) return;
    if (tl.clips.length === 1) return onToast('A reel needs at least one clip.');
    const next = fit({ ...tl, clips: tl.clips.filter((c) => c.id !== clip.id) });
    change(next); select(null); seek(Math.min(lay.starts[clipIndex], layoutClips(next.clips).total));
  };
  const duplicate = () => {
    if (!clip) return; const copy = { ...clip, id: newId('c') };
    change({ ...tl, clips: [...tl.clips.slice(0, clipIndex + 1), copy, ...tl.clips.slice(clipIndex + 1)] }); select({ kind: 'clip', id: copy.id });
  };
  const move = (by: -1 | 1) => {
    if (!clip) return; const to = clipIndex + by; if (to < 0 || to >= tl.clips.length) return;
    const clips = [...tl.clips]; [clips[clipIndex], clips[to]] = [clips[to], clips[clipIndex]];
    change({ ...tl, clips }); window.setTimeout(() => seek(layoutClips(clips).starts[to]), 0);
  };
  const freeze = () => {
    const at = clipUnder(); if (!at) return; const c = tl.clips[at.index];
    if (c.kind === 'photo') return onToast('A photo is already still. Make it longer instead.');
    const frame: TimelineClip = { id: newId('f'), src: c.src, kind: 'freeze', from: r3(sourceTime(c, at.offset)), to: r3(sourceTime(c, at.offset)), hold: 1.5, speed: 1, volume: 0,
      look: c.look, adjust: c.adjust, zoom: c.zoom, panX: c.panX, panY: c.panY, flip: c.flip, rotate: c.rotate, fit: c.fit };
    const length = clipLength(c); let clips: TimelineClip[]; let index: number;
    if (at.offset < MIN_CLIP) { index = at.index; clips = [...tl.clips.slice(0, index), frame, ...tl.clips.slice(index)]; }
    else if (length - at.offset < MIN_CLIP) { index = at.index + 1; clips = [...tl.clips.slice(0, index), frame, ...tl.clips.slice(index)]; }
    else { const cut = splitAt(tl.clips, eng.current.t, newId('c'))!; index = at.index + 1; clips = [...cut.slice(0, index), frame, ...cut.slice(index)]; }
    change({ ...tl, clips }); select({ kind: 'clip', id: frame.id }); onToast('Freeze frame added: 1.5 s. Drag its ends to change it.');
  };
  const insertAt = () => { const at = clipUnder(); if (!at) return tl.clips.length; return at.offset > clipLength(tl.clips[at.index]) / 2 ? at.index + 1 : at.index; };
  const addText = () => {
    const t = eng.current.t; const x: TimelineText = { id: newId('t'), text: '', start: r3(Math.min(t, Math.max(0, total - 1))), end: r3(Math.min(total, Math.max(t, 0) + 3)), x: 0.5, y: 0.32, size: 1, color: '#FFFFFF', style: 'box', font: 'sans', anim: 'pop' };
    change({ ...tl, texts: [...tl.texts, x] }); setSel({ kind: 'text', id: x.id }); setTool('text');
  };
  const closeTool = () => {
    if (tool === 'text' && text && !text.text.trim()) { change({ ...tl, texts: tl.texts.filter((x) => x.id !== text.id) }, 'replace'); select(null); return; }
    setTool('');
  };
  const removeItem = () => {
    if (!sel || sel.kind === 'clip') return;
    const key = sel.kind === 'text' ? 'texts' : sel.kind === 'overlay' ? 'overlays' : 'music';
    change({ ...tl, [key]: (tl[key] as Array<{ id: string }>).filter((x) => x.id !== sel.id) } as ClipTimeline); select(null);
  };
  const duplicateText = () => { if (!text) return; const copy = { ...text, id: newId('t'), y: clamp(text.y + 0.08, 0.05, 0.95) }; change({ ...tl, texts: [...tl.texts, copy] }); select({ kind: 'text', id: copy.id }); };

  /** A photo, clip or sound chosen in the add sheet. */
  const use = (purpose: Purpose, item: Media | 'bed', captions: boolean) => {
    setSheet('');
    const t = eng.current.t;
    if (purpose === 'music') {
      const seconds = item === 'bed' ? Infinity : item.seconds ?? 30; const begin = t < total - 1 ? r3(t) : 0;
      const m: TimelineMusic = { id: newId('m'), src: item === 'bed' ? 'bed' : item.id, from: 0, start: begin, end: r3(Math.min(total, begin + seconds)), volume: 0.5, fade: true, duck: true };
      change({ ...tl, music: [...tl.music, m] }); setSel({ kind: 'music', id: m.id }); setTool('music'); return;
    }
    if (item === 'bed') return;
    const photo = item.kind === 'image';
    if (purpose === 'overlay') {
      const begin = r3(Math.min(t, Math.max(0, total - 1))); const length = photo ? 3 : Math.min(item.seconds ?? 3, 5);
      const o: TimelineOverlay = { id: newId('o'), src: item.id, kind: photo ? 'photo' : 'video', from: 0, start: begin, end: r3(Math.min(total, begin + length)), mode: 'pip', x: 0.5, y: 0.3, scale: 0.5, volume: 0 };
      change({ ...tl, overlays: [...tl.overlays, o] }); setSel({ kind: 'overlay', id: o.id }); setTool('overlay'); return;
    }
    const body: Omit<TimelineClip, 'id'> = photo
      ? { src: item.id, kind: 'photo', from: 0, to: 0, hold: 3, speed: 1, volume: 1 }
      : { src: item.id, kind: 'video', from: 0, to: r3(Math.min(item.seconds ?? 5, 60)), speed: 1, volume: 1, ...(captions && item.hasAudio ? { captions: true } : {}) };
    if (purpose === 'replace' && clip) { // same place and length (a shorter clip makes it shorter)
      const length = clipLength(clip);
      const next: TimelineClip = photo ? { ...clip, ...body, hold: r3(length), captions: undefined } : { ...clip, ...body, to: r3(Math.min(item.seconds ?? 5, length * clip.speed)), kind: 'video' };
      change(fit({ ...tl, clips: tl.clips.map((c) => (c.id === clip.id ? next : c)) })); return;
    }
    const added: TimelineClip = { id: newId('c'), ...body }; const index = insertAt();
    const clips = [...tl.clips.slice(0, index), added, ...tl.clips.slice(index)];
    change({ ...tl, clips }); select({ kind: 'clip', id: added.id }); window.setTimeout(() => seek(layoutClips(clips).starts[index] + 0.05), 0);
  };

  // ---------------------------------------------------------------- dragging: clip ends, items, text and overlays on the picture
  const drag = useRef<Drag | null>(null);
  const begin = (event: React.PointerEvent, d: Drag) => { event.stopPropagation(); (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId); drag.current = d; if (eng.current.playing) pause(); };
  const onMove = (event: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    const mode = d.moved ? 'replace' : 'push'; d.moved = true;
    if (d.kind === 'trim') {
      const dt = (event.clientX - d.x0) / pps; const o = d.orig; let next: TimelineClip;
      if (o.kind !== 'video') next = { ...o, hold: r3(onFrame(clamp((o.hold ?? 1) + (d.side === 'r' ? dt : -dt), MIN_CLIP, 30))) };
      else if (d.side === 'l') next = { ...o, from: r3(onFrame(clamp(o.from + dt * o.speed, 0, o.to - MIN_CLIP * o.speed))) };
      else next = { ...o, to: r3(onFrame(clamp(o.to + dt * o.speed, o.from + MIN_CLIP * o.speed, sourceSeconds(o)))) };
      const clips = tl.clips.map((c) => (c.id === next.id ? next : c));
      change(fit({ ...tl, clips }), mode);
      const layout = layoutClips(clips); const i = clips.findIndex((c) => c.id === next.id);
      const t = d.side === 'l' ? layout.starts[i] : layout.starts[i] + layout.lengths[i] - 0.02;
      eng.current.t = t; showFrameSoon(t);
      return;
    }
    if (d.kind === 'item') {
      const dt = (event.clientX - d.x0) / pps; const o = d.orig; const item = d.what === 'text' ? tl.texts.find((x) => x.id === d.id) : d.what === 'overlay' ? tl.overlays.find((x) => x.id === d.id) : tl.music.find((x) => x.id === d.id);
      if (!item) return;
      const maxLength = d.what === 'overlay' && (item as TimelineOverlay).kind === 'video' ? (byId.get((item as TimelineOverlay).src)?.seconds ?? 60) - o.from : Infinity;
      let start = o.start; let end = o.end; let from = o.from;
      if (d.mode === 'move') { const shift = clamp(dt, -o.start, total - o.end); start = o.start + shift; end = o.end + shift; }
      else if (d.mode === 'l') { start = clamp(o.start + dt, d.what === 'text' ? 0 : Math.max(0, o.start - o.from), o.end - 0.3); if (d.what !== 'text') from = Math.max(0, o.from + (start - o.start)); }
      else end = clamp(o.end + dt, o.start + 0.3, Math.min(total, o.start + maxLength));
      const patch = { start: r3(start), end: r3(end), ...(d.what === 'text' ? {} : { from: r3(from) }) };
      if (d.what === 'text') setText({ ...(item as TimelineText), ...patch }, mode);
      else if (d.what === 'overlay') setOverlay({ ...(item as TimelineOverlay), ...patch }, mode);
      else setMusic({ ...(item as TimelineMusic), ...patch }, mode);
      return;
    }
    const box = stage.current?.getBoundingClientRect(); if (!box) return;
    const x = r3(clamp(d.orig.x + (event.clientX - d.x0) / box.width, 0.05, 0.95)); const y = r3(clamp(d.orig.y + (event.clientY - d.y0) / box.height, 0.05, 0.95));
    if (d.what === 'text' && text) setText({ ...text, x, y }, mode);
    if (d.what === 'overlay' && overlay) setOverlay({ ...overlay, x, y }, mode);
  };
  const onUp = () => { const d = drag.current; drag.current = null; if (d?.moved) lastDrag.current = Date.now(); if (d?.kind === 'trim') follow(eng.current.t); };
  const soon = useRef(0);
  const showFrameSoon = (t: number) => { cancelAnimationFrame(soon.current); soon.current = requestAnimationFrame(() => { showFrame(t, false); setNow(t); follow(t); }); };

  // ---------------------------------------------------------------- layout of the tracks
  const width = Math.max(1, total * pps);
  const thumbs = (c: TimelineClip, w: number) => {
    const n = Math.max(1, Math.min(24, Math.round(w / 52))); const length = clipLength(c);
    return Array.from({ length: n }, (_, k) => {
      const at = c.kind === 'video' ? c.from + ((k + 0.5) / n) * length * c.speed : c.from;
      return c.src === 'reel' ? api.editorFrameUrl(id, 'reel', at) : c.kind === 'photo' ? api.mediaFrameUrl(id, c.src, 0) : api.mediaFrameUrl(id, c.src, at);
    });
  };
  const marks = useMemo(() => { const step = pps >= 56 ? 1 : pps >= 28 ? 2 : 5; return Array.from({ length: Math.floor(total / step) + 1 }, (_, k) => k * step); }, [pps, total]);
  const leave = () => (dirty ? setSheet('leave') : onBack());
  const changedClips = tl.clips.filter((c) => c.src !== 'reel' || c.kind !== 'video' || c.speed !== 1 || c.volume !== 1 || c.look || c.adjust || c.zoom || c.flip || c.rotate || c.fit).length;

  const toolButton = (icon: IconName, label: string, onClick: () => void, on?: boolean, disabled?: boolean) =>
    <button key={label} type="button" className={cx('tl-tool', on && 'is-on')} disabled={disabled} onClick={onClick}><Icon name={icon} /><span>{label}</span></button>;

  return <div className="tl" onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
    <TopBar className="tl-top">
      <Button icon="close" label="Close the editor" onClick={leave} />
      <div className="tl-title"><strong>Edit video</strong><span>{clock(total)}{data.slot ? ` · Goes out ${slotLabel(data.slot.at)}` : ''}</span></div>
      <Button kind="primary" small disabled={!dirty && !data.timeline} onClick={() => { pause(); setSheet('save'); }}>Save</Button>
    </TopBar>
    {data.failed && <Notice tone="warning">Your last edit could not be saved: {data.failed}</Notice>}

    <div className="tl-stage" ref={stage} onClick={() => { if (!justDragged()) toggle(); }}>
      <video ref={v0} playsInline preload="auto" muted={false} />
      <video ref={v1} playsInline preload="auto" hidden />
      <img ref={img} alt="" hidden />
      {tl.overlays.map((o) => {
        const m = byId.get(o.src); const picked = sel?.kind === 'overlay' && sel.id === o.id;
        const box: React.CSSProperties = o.mode === 'full' ? { inset: 0 } : { left: `${o.x * 100}%`, top: `${o.y * 100}%`, width: `${o.scale * 100}%`, transform: 'translate(-50%, -50%)' };
        return <div key={o.id} ref={(el) => { if (el) boxes.current.set(o.id, el); else boxes.current.delete(o.id); }} className={cx('tl-overlay', `is-${o.mode}`, picked && 'is-picked')} style={box}
          onPointerDown={(e) => { if (picked && o.mode === 'pip') begin(e, { kind: 'place', what: 'overlay', id: o.id, x0: e.clientX, y0: e.clientY, orig: { x: o.x, y: o.y }, moved: false }); }}
          onClick={(e) => { e.stopPropagation(); if (!justDragged()) select({ kind: 'overlay', id: o.id }); }}>
          {o.kind === 'video'
            ? <video ref={(el) => { if (el) layers.current.set(o.id, el); else layers.current.delete(o.id); }} src={m?.url} playsInline preload="auto" muted />
            : <img src={m?.url} alt="" draggable={false} />}
        </div>;
      })}
      {tl.texts.map((x) => {
        const picked = sel?.kind === 'text' && sel.id === x.id;
        return <div key={x.id} ref={(el) => { if (!el) { textBoxes.current.delete(x.id); return; } textBoxes.current.set(x.id, el); el.style.display = eng.current.t >= x.start && eng.current.t < x.end ? '' : 'none'; }} className={cx('tl-text', `is-${x.style}`, `anim-${x.anim}`, picked && 'is-picked')}
          style={{ left: `${x.x * 100}%`, top: `${x.y * 100}%`, color: x.color, fontFamily: TEXT_FONTS.find((f) => f.id === x.font)?.css, fontSize: `calc(var(--tl-h) * ${(TEXT_PX * x.size) / 1920})`, ['--tl-edge' as string]: darkColor(x.color) ? '#fff' : '#000' }}
          onPointerDown={(e) => { if (picked) begin(e, { kind: 'place', what: 'text', id: x.id, x0: e.clientX, y0: e.clientY, orig: { x: x.x, y: x.y }, moved: false }); }}
          onClick={(e) => { e.stopPropagation(); if (justDragged()) return; if (picked) setTool('text'); else select({ kind: 'text', id: x.id }); }}>
          {x.text || 'Your text'}
        </div>;
      })}
      {tl.music.map((m) => <audio key={m.id} ref={(el) => { if (el) layers.current.set(m.id, el); else layers.current.delete(m.id); }} src={m.src === 'bed' ? bedUrl(id) : byId.get(m.src)?.url} preload="auto" />)}
      {!playing && <span className="tl-play" aria-hidden="true"><Icon name="play" /></span>}
    </div>

    <div className="tl-transport">
      <Button icon={playing ? 'pause' : 'play'} label={playing ? 'Pause' : 'Play'} onClick={toggle} />
      <span ref={timeText} />
      <Button icon="undo" label="Undo" disabled={!history.past.length} onClick={undo} />
      <Button icon="redo" label="Redo" disabled={!history.future.length} onClick={redo} />
      <Button icon="minus" label="Zoom out" disabled={zoom === 0} onClick={() => setZoom((z) => Math.max(0, z - 1))} />
      <Button icon="plus" label="Zoom in" disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom((z) => Math.min(ZOOMS.length - 1, z + 1))} />
    </div>

    <div className="tl-timeline">
      <div className="tl-strip" ref={strip} onScroll={onScroll}>
        <div className="tl-tracks" style={{ width }}>
          <div className="tl-ruler" aria-hidden="true">{marks.map((t) => <span key={t} style={{ left: t * pps }}>{clock(t)}</span>)}</div>
          <div className="tl-row tl-row-text" aria-label="Text">
            {tl.texts.map((x) => <Item key={x.id} blocked={justDragged} what="text" item={x} pps={pps} picked={sel?.kind === 'text' && sel.id === x.id} label={x.text || 'Text'} icon="text"
              onPick={() => select({ kind: 'text', id: x.id })} onDrag={(e, mode) => begin(e, { kind: 'item', what: 'text', id: x.id, mode, x0: e.clientX, orig: { start: x.start, end: x.end, from: 0 }, moved: false })} />)}
          </div>
          <div className="tl-row tl-row-main" aria-label="Clips">
            {tl.clips.map((c, i) => {
              const own = lay.lengths[i] - (i < tl.clips.length - 1 ? transitionSeconds(tl.clips, i) : 0);
              const w = Math.max(6, own * pps); const picked = sel?.kind === 'clip' && sel.id === c.id;
              return <React.Fragment key={c.id}>
                <div className={cx('tl-clip', picked && 'is-picked', c.kind !== 'video' && `is-${c.kind}`)} style={{ left: lay.starts[i] * pps, width: w }}
                  role="button" tabIndex={0} aria-label={`Clip ${i + 1}, ${lay.lengths[i].toFixed(1)} seconds`} onClick={() => { if (!justDragged()) select(picked ? null : { kind: 'clip', id: c.id }); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') select({ kind: 'clip', id: c.id }); }}>
                  <div className="tl-thumbs" style={{ filter: lookCss(c) || undefined }}>{thumbs(c, w).map((src, k) => <img key={k} src={src} alt="" loading="lazy" draggable={false} />)}</div>
                  <span className="tl-badges">
                    {c.kind === 'freeze' && <Icon name="freeze" />}{c.kind === 'photo' && <Icon name="image" />}
                    {c.speed !== 1 && <b>{c.speed}x</b>}{c.volume === 0 && c.kind === 'video' && <Icon name="mute" />}{c.captions && <Icon name="captions" />}
                    {(c.look || c.adjust) && <Icon name="look" />}{(c.zoom || c.flip || c.rotate) && <Icon name="crop" />}
                  </span>
                  {picked && <>
                    <span className="tl-handle is-l" onPointerDown={(e) => begin(e, { kind: 'trim', id: c.id, side: 'l', x0: e.clientX, orig: c, moved: false })} aria-hidden="true" />
                    <span className="tl-handle is-r" onPointerDown={(e) => begin(e, { kind: 'trim', id: c.id, side: 'r', x0: e.clientX, orig: c, moved: false })} aria-hidden="true" />
                  </>}
                </div>
                {i < tl.clips.length - 1 && <button type="button" className={cx('tl-join', c.transition && 'is-set')} style={{ left: (lay.starts[i] + own) * pps }}
                  aria-label={`Transition after clip ${i + 1}: ${TRANSITIONS.find((x) => x.id === (c.transition?.kind ?? 'none'))?.label}`}
                  onClick={(e) => { e.stopPropagation(); setSel({ kind: 'clip', id: c.id }); setTool('transition'); }}><Icon name={c.transition ? 'transition' : 'plus'} /></button>}
              </React.Fragment>;
            })}
          </div>
          <div className="tl-row tl-row-over" aria-label="Overlays">
            {tl.overlays.map((o) => <Item key={o.id} blocked={justDragged} what="overlay" item={o} pps={pps} picked={sel?.kind === 'overlay' && sel.id === o.id} label={byId.get(o.src)?.name ?? 'Overlay'} icon="layers"
              thumb={api.mediaFrameUrl(id, o.src, o.from)} onPick={() => select({ kind: 'overlay', id: o.id })}
              onDrag={(e, mode) => begin(e, { kind: 'item', what: 'overlay', id: o.id, mode, x0: e.clientX, orig: { start: o.start, end: o.end, from: o.from }, moved: false })} />)}
          </div>
          <div className="tl-row tl-row-music" aria-label="Music">
            {tl.music.map((m) => <Item key={m.id} blocked={justDragged} what="music" item={m} pps={pps} picked={sel?.kind === 'music' && sel.id === m.id} label={m.src === 'bed' ? 'Reel music' : byId.get(m.src)?.name ?? 'Music'} icon="music"
              onPick={() => select({ kind: 'music', id: m.id })} onDrag={(e, mode) => begin(e, { kind: 'item', what: 'music', id: m.id, mode, x0: e.clientX, orig: { start: m.start, end: m.end, from: m.from }, moved: false })} />)}
          </div>
        </div>
      </div>
      <span className="tl-playhead" aria-hidden="true" />
    </div>

    {tool && <div className="tl-panel">
      <div className="tl-panel-head"><strong>{TOOL_TITLE[tool]}</strong><Button small kind="secondary" icon="check" onClick={closeTool}>Done</Button></div>
      {tool === 'speed' && clip && <>
        <Chips label="Speed" value={String(clip.speed)} items={CLIP_SPEEDS.map((s) => ({ id: String(s), label: `${s}x` }))} onChange={(s) => setClip({ ...clip, speed: Number(s) })} />
        <p className="tl-note">{clip.src === 'reel' && clip.speed !== 1 ? 'The voice keeps its pitch.' : 'Faster clips get shorter, slower ones longer.'}</p>
      </>}
      {tool === 'volume' && clip && <>
        <Slider label="Volume" value={Math.round(clip.volume * 100)} min={0} max={200} unit="%" onChange={(v, mode) => setClip({ ...clip, volume: v / 100 }, mode)} />
        <Row title="Mute this clip" chevron={false} trail={<Toggle checked={clip.volume === 0} label="Mute this clip" onChange={(on) => setClip({ ...clip, volume: on ? 0 : 1 })} />} />
      </>}
      {tool === 'look' && clip && <div className="tl-looks">{LOOKS.map((look) => <button key={look.id} type="button" className={cx('tl-look', (clip.look ?? 'none') === look.id && 'is-on')} onClick={() => setClip({ ...clip, look: look.id === 'none' ? undefined : look.id })}>
        <img src={thumbs(clip, 52)[0]} alt="" style={{ filter: look.css || undefined }} /><span>{look.label}</span></button>)}</div>}
      {tool === 'adjust' && clip && <>
        {(['bright', 'contrast', 'sat', 'warmth'] as const).map((key) => <Slider key={key} label={{ bright: 'Brightness', contrast: 'Contrast', sat: 'Saturation', warmth: 'Warmth' }[key]} value={Math.round((clip.adjust?.[key] ?? 0) * 100)} min={-100} max={100}
          onChange={(v, mode) => { const adjust = { bright: 0, contrast: 0, sat: 0, warmth: 0, ...clip.adjust, [key]: v / 100 }; setClip({ ...clip, adjust: Object.values(adjust).some(Boolean) ? adjust : undefined }, mode); }} />)}
        <Button small kind="secondary" disabled={!clip.adjust} onClick={() => setClip({ ...clip, adjust: undefined })}>Reset</Button>
      </>}
      {tool === 'crop' && clip && <>
        <Seg label="Picture" value={clip.fit ?? 'fill'} items={[{ id: 'fill', label: 'Fill the screen' }, { id: 'fit', label: 'Fit (whole picture)' }]} onChange={(fit) => setClip({ ...clip, fit: fit === 'fit' ? 'fit' : undefined })} />
        <Slider label="Zoom" value={Math.round((clip.zoom ?? 1) * 100)} min={100} max={300} unit="%" onChange={(v, mode) => setClip({ ...clip, zoom: v === 100 ? undefined : v / 100, panX: v === 100 ? undefined : clip.panX ?? 0, panY: v === 100 ? undefined : clip.panY ?? 0 }, mode)} />
        {(clip.zoom ?? 1) > 1 && <>
          <Slider label="Left – right" value={Math.round((clip.panX ?? 0) * 100)} min={-100} max={100} onChange={(v, mode) => setClip({ ...clip, panX: v / 100 }, mode)} />
          <Slider label="Up – down" value={Math.round((clip.panY ?? 0) * 100)} min={-100} max={100} onChange={(v, mode) => setClip({ ...clip, panY: v / 100 }, mode)} />
        </>}
        <div className="ui-actions">
          <Button small kind="secondary" icon="flip" onClick={() => setClip({ ...clip, flip: clip.flip ? undefined : true })}>{clip.flip ? 'Unflip' : 'Flip'}</Button>
          <Button small kind="secondary" icon="redo" onClick={() => { const r = (((clip.rotate ?? 0) + 90) % 360) as 0 | 90 | 180 | 270; setClip({ ...clip, rotate: r || undefined }); }}>Rotate</Button>
        </div>
      </>}
      {tool === 'transition' && clip && clipIndex < tl.clips.length - 1 && <>
        <Chips label="Transition" value={clip.transition?.kind ?? 'none'} items={TRANSITIONS.map((x) => ({ id: x.id, label: x.label }))}
          onChange={(kind) => setClip({ ...clip, transition: kind === 'none' ? undefined : { kind, seconds: clip.transition?.seconds ?? 0.4 } })} />
        {clip.transition && <Slider label="Length" value={Math.round(clip.transition.seconds * 10)} min={1} max={15} unit=" s" scale={0.1} onChange={(v, mode) => setClip({ ...clip, transition: { ...clip.transition!, seconds: v / 10 } }, mode)} />}
        <Button small kind="secondary" disabled={tl.clips.length < 3} onClick={() => change({ ...tl, clips: tl.clips.map((c, i) => (i < tl.clips.length - 1 ? { ...c, transition: clip.transition } : c)) })}>Use on every join</Button>
        <p className="tl-note">You'll see the real effect after you save; the preview shows a quick fade.</p>
      </>}
      {tool === 'text' && text && <TextTool text={text} onChange={setText} />}
      {tool === 'overlay' && overlay && <>
        <Seg label="Size" value={overlay.mode} items={[{ id: 'pip', label: 'Small (drag it)' }, { id: 'full', label: 'Full screen' }]} onChange={(mode) => setOverlay({ ...overlay, mode })} />
        {overlay.mode === 'pip' && <Slider label="Size" value={Math.round(overlay.scale * 100)} min={20} max={100} unit="%" onChange={(v, mode) => setOverlay({ ...overlay, scale: v / 100 }, mode)} />}
        {overlay.kind === 'video' && byId.get(overlay.src)?.hasAudio && <Slider label="Its sound" value={Math.round(overlay.volume * 100)} min={0} max={200} unit="%" onChange={(v, mode) => setOverlay({ ...overlay, volume: v / 100 }, mode)} />}
        <p className="tl-note">Shows on top while the talk goes on. Drag its ends on the timeline to change when.</p>
      </>}
      {tool === 'music' && music && <>
        <Slider label="Music volume" value={Math.round(music.volume * 100)} min={0} max={150} unit="%" onChange={(v, mode) => setMusic({ ...music, volume: v / 100 }, mode)} />
        <Row title="Quieter while you talk" sub="Recommended" chevron={false} trail={<Toggle checked={music.duck} label="Quieter while you talk" onChange={(duck) => setMusic({ ...music, duck })} />} />
        <Row title="Fade in and out" chevron={false} trail={<Toggle checked={music.fade} label="Fade in and out" onChange={(fade) => setMusic({ ...music, fade })} />} />
        <p className="tl-note">The reel's own music stays. Turn a clip's volume down to hear only this.</p>
      </>}
    </div>}

    <nav className="tl-tools" aria-label="Edit tools">
      {!sel && <>
        {toolButton('plus', 'Add clip', () => setSheet('clip'))}
        {toolButton('split', 'Split', split)}
        {toolButton('text', 'Text', addText)}
        {toolButton('music', 'Music', () => setSheet('music'))}
        {toolButton('layers', 'Overlay', () => setSheet('overlay'))}
        {onWords && toolButton('captions', 'Words', () => setSheet('words'))}
        {toolButton('freeze', 'Freeze', freeze)}
        {(dirty || data.timeline) && toolButton('undo', 'Start over', () => setSheet('reset'))}
      </>}
      {clip && <>
        {toolButton('split', 'Split', split)}
        {toolButton('trash', 'Delete', remove)}
        {clip.kind === 'video' && toolButton('speed', 'Speed', () => setTool('speed'), tool === 'speed')}
        {clip.kind === 'video' && toolButton(clip.volume === 0 ? 'mute' : 'volume', 'Volume', () => setTool('volume'), tool === 'volume')}
        {toolButton('look', 'Filters', () => setTool('look'), tool === 'look')}
        {toolButton('sparkle', 'Adjust', () => setTool('adjust'), tool === 'adjust')}
        {toolButton('crop', 'Crop', () => setTool('crop'), tool === 'crop')}
        {clipIndex < tl.clips.length - 1 && toolButton('transition', 'Transition', () => setTool('transition'), tool === 'transition')}
        {clip.kind === 'video' && toolButton('freeze', 'Freeze', freeze)}
        {toolButton('copy', 'Duplicate', duplicate)}
        {toolButton('swap', 'Replace', () => setSheet('replace'))}
        {toolButton('left', 'Move left', () => move(-1), false, clipIndex === 0)}
        {toolButton('right', 'Move right', () => move(1), false, clipIndex === tl.clips.length - 1)}
        {clip.src !== 'reel' && clip.kind === 'video' && byId.get(clip.src)?.hasAudio && toolButton('captions', clip.captions ? 'Captions on' : 'Captions off', () => setClip({ ...clip, captions: clip.captions ? undefined : true }), clip.captions)}
        {toolButton('check', 'Done', () => select(null))}
      </>}
      {text && <>
        {toolButton('text', 'Edit', () => setTool('text'), tool === 'text')}
        {toolButton('copy', 'Duplicate', duplicateText)}
        {toolButton('trash', 'Delete', removeItem)}
        {toolButton('check', 'Done', () => { closeTool(); select(null); })}
      </>}
      {overlay && <>
        {toolButton('layers', 'Size', () => setTool('overlay'), tool === 'overlay')}
        {toolButton('trash', 'Delete', removeItem)}
        {toolButton('check', 'Done', () => select(null))}
      </>}
      {music && <>
        {toolButton('volume', 'Volume', () => setTool('music'), tool === 'music')}
        {toolButton('trash', 'Delete', removeItem)}
        {toolButton('check', 'Done', () => select(null))}
      </>}
    </nav>

    {(sheet === 'clip' || sheet === 'replace' || sheet === 'overlay' || sheet === 'music') && <AddSheet id={id} purpose={sheet} media={media} onClose={() => setSheet('')} onToast={onToast}
      onAdded={(item) => setMedia((list) => [...list, item])} onUse={(item, captions) => use(sheet, item, captions)} />}
    {sheet === 'save' && <SaveSheet id={id} data={data} timeline={tl} start={start} made={made} changedClips={changedClips} onClose={() => setSheet('')}
      onSaved={(job) => { forget(); onToast('Saving your edit: a minute or two'); onJob(job); }} />}
    {sheet === 'leave' && <Confirm title="Leave without saving?" text="Your changes are kept on this phone until you save or start over." confirm="Leave" cancel="Keep editing" onConfirm={onBack} onCancel={() => setSheet('')} />}
    {sheet === 'words' && onWords && <Confirm title="Cut words and lines?" text={<>The word editor cuts lines and words, fixes spelling and adds pictures; it makes the reel again (a few minutes){data.timeline || dirty ? ', and your clip edits are taken off' : ''}. {dirty ? 'Your clip changes stay on this phone if you come back.' : ''}</>}
      confirm="Open the word editor" cancel="Stay here" onConfirm={() => { pause(); onWords(); }} onCancel={() => setSheet('')} />}
    {sheet === 'reset' && <Confirm title="Start over?" text="Back to the reel as it was made: every clip change goes. You can undo this." confirm="Start over" danger
      onConfirm={() => { change(made); select(null); setSheet(''); seek(0); }} onCancel={() => setSheet('')} />}
  </div>;
}

const TOOL_TITLE: Record<Exclude<Tool, ''>, string> = { speed: 'Speed', volume: 'Volume', look: 'Filters', adjust: 'Adjust', crop: 'Crop & zoom', transition: 'Transition', text: 'Text', overlay: 'Overlay', music: 'Music' };
// The reel's own music, the same file the server mixes ('bed').
const bedUrl = (id: string) => `/api/projects/${encodeURIComponent(id)}/auto/clips/music`;
const darkColor = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) < 110; };

/** A text, overlay or music bar: tap to pick; once picked, drag it or its ends. */
function Item({ what, item, pps, picked, label, icon, thumb, onPick, onDrag, blocked }: {
  what: Exclude<What, 'clip'>; item: { start: number; end: number }; pps: number; picked: boolean; label: string; icon: IconName; thumb?: string;
  onPick: () => void; onDrag: (event: React.PointerEvent, mode: 'move' | 'l' | 'r') => void; blocked: () => boolean;
}) {
  return <div className={cx('tl-item', `is-${what}`, picked && 'is-picked')} style={{ left: item.start * pps, width: Math.max(18, (item.end - item.start) * pps) }}
    role="button" tabIndex={0} aria-label={`${label}, ${(item.end - item.start).toFixed(1)} seconds`} onClick={(e) => { e.stopPropagation(); if (!blocked()) onPick(); }}
    onPointerDown={(e) => { if (picked) onDrag(e, 'move'); }}>
    {thumb ? <img src={thumb} alt="" draggable={false} /> : <Icon name={icon} />}<span>{label}</span>
    {picked && <><span className="tl-handle is-l" onPointerDown={(e) => onDrag(e, 'l')} aria-hidden="true" /><span className="tl-handle is-r" onPointerDown={(e) => onDrag(e, 'r')} aria-hidden="true" /></>}
  </div>;
}

/** A range slider; a drag is one undo step (the first move adds it, the rest replace it). */
function Slider({ label, value, min, max, unit = '', scale = 1, onChange }: { label: string; value: number; min: number; max: number; unit?: string; scale?: number; onChange: (value: number, mode: 'push' | 'replace') => void }) {
  const first = useRef(true);
  const show = scale === 1 ? String(value) : (value * scale).toFixed(1);
  return <label className="tl-slider"><span>{label}</span>
    <input type="range" min={min} max={max} value={value} onPointerDown={() => { first.current = true; }} onKeyDown={() => { first.current = true; }}
      onChange={(e) => { onChange(Number(e.target.value), first.current ? 'push' : 'replace'); first.current = false; }} />
    <b>{show}{unit}</b></label>;
}

function TextTool({ text, onChange }: { text: TimelineText; onChange: (next: TimelineText, mode?: 'push' | 'replace') => void }) {
  const typing = useRef(false); const [emoji, setEmoji] = useState(false);
  return <>
    <textarea className="tl-text-input" rows={2} maxLength={140} autoFocus value={text.text} placeholder="Type your text"
      onFocus={() => { typing.current = false; }} onChange={(e) => {
        const typed = e.target.value; EMOJI.lastIndex = 0; if (EMOJI.test(typed)) setEmoji(true);
        onChange({ ...text, text: withoutEmoji(typed) }, typing.current ? 'replace' : 'push'); typing.current = true;
      }} />
    {emoji && <p className="tl-note">Emoji can't be shown in the reel, so they are left out.</p>}
    <div className="tl-swatches" role="group" aria-label="Colour">{TEXT_COLORS.map((color) => <button key={color} type="button" className={cx(text.color === color && 'is-on')} style={{ background: color }} aria-label={`Colour ${color}`} aria-pressed={text.color === color} onClick={() => onChange({ ...text, color })} />)}</div>
    <Chips label="Style" value={text.style} items={TEXT_STYLES} onChange={(style) => onChange({ ...text, style })} />
    <Chips label="Font" value={text.font} items={TEXT_FONTS.map((f) => ({ id: f.id, label: f.label }))} onChange={(font) => onChange({ ...text, font })} />
    <Chips label="Animation" value={text.anim} items={TEXT_ANIMS} onChange={(anim) => onChange({ ...text, anim })} />
    <Slider label="Size" value={Math.round(text.size * 100)} min={50} max={250} unit="%" onChange={(v, mode) => onChange({ ...text, size: v / 100 }, mode)} />
    <Chips label="Place" value={text.y < 0.3 ? 'top' : text.y > 0.65 ? 'bottom' : 'middle'} items={[{ id: 'top', label: 'Top' }, { id: 'middle', label: 'Middle' }, { id: 'bottom', label: 'Bottom' }]}
      onChange={(place) => onChange({ ...text, x: 0.5, y: place === 'top' ? 0.18 : place === 'middle' ? 0.45 : 0.72 })} />
    <p className="tl-note">Drag the text on the video to move it; drag its ends on the timeline to change when it shows.</p>
  </>;
}

/** Pick a photo, clip or sound: from the phone (uploaded now) or one added before; music can also be the reel's music. */
function AddSheet({ id, purpose, media, onClose, onToast, onAdded, onUse }: {
  id: string; purpose: Purpose; media: Media[]; onClose: () => void; onToast: (text: string) => void; onAdded: (item: Media) => void; onUse: (item: Media | 'bed', captions: boolean) => void;
}) {
  const [busy, setBusy] = useState(''); const [captions, setCaptions] = useState(true); const file = useRef<HTMLInputElement>(null);
  const kinds = purpose === 'music' ? ['audio', 'video'] : ['image', 'video'];
  const list = media.filter((m) => kinds.includes(m.kind) && (purpose !== 'music' || m.kind === 'audio' || m.hasAudio));
  const title = { clip: 'Add a clip', replace: 'Replace this clip', overlay: 'Add an overlay', music: 'Add music' }[purpose];
  async function pick(files: FileList | null) {
    const chosen = files?.[0]; if (!chosen) return;
    try {
      setBusy('Uploading… 0%');
      const uploadId = await uploadFile(chosen, ({ sent, size }) => setBusy(`Uploading… ${Math.round((sent / Math.max(1, size)) * 100)}%`));
      setBusy('Getting it ready…');
      const { item } = await api.addEditorMedia(id, uploadId);
      const ready = { ...item, url: item.url ?? '' } as Media; onAdded(ready);
      if (!kinds.includes(ready.kind) || (purpose === 'music' && ready.kind === 'video' && !ready.hasAudio)) { setBusy(''); onToast(purpose === 'music' ? 'That file has no sound.' : 'That is a sound: add it as music.'); return; }
      onUse(ready, captions);
    } catch (err) { onToast(errorText(err)); setBusy(''); }
  }
  return <Sheet title={title} onClose={() => { if (!busy) onClose(); }} footer={<Button block disabled={Boolean(busy)} onClick={onClose}>Cancel</Button>}>
    <List>
      <Row lead={<IconTile name="upload" />} title={purpose === 'music' ? 'A song or sound from your phone' : 'From your phone'} sub={busy || (purpose === 'music' ? 'MP3, M4A, or the sound of a video' : 'A photo or a video')}
        trail={busy ? <Spinner /> : undefined} onClick={() => { if (!busy) file.current?.click(); }} />
      {purpose === 'music' && <Row lead={<IconTile name="music" />} title="The reel's music" sub="The music this reel was made with" onClick={() => { if (!busy) onUse('bed', false); }} />}
    </List>
    {(purpose === 'clip' || purpose === 'replace') && <Row title="Captions for my talk in it" sub="Worked out when you save, in the reel's caption style" chevron={false} trail={<Toggle checked={captions} label="Captions for my talk in it" onChange={setCaptions} />} />}
    {list.length > 0 && <>
      <p className="tl-note">Added before</p>
      <div className="tl-media">{list.map((m) => <button key={m.id} type="button" disabled={Boolean(busy)} onClick={() => onUse(m, captions)} aria-label={m.name}>
        {m.kind === 'audio' ? <Icon name="music" /> : <img src={api.mediaFrameUrl(id, m.id, 0)} alt="" />}
        <span>{m.kind === 'image' ? 'Photo' : m.seconds ? `${Math.round(m.seconds)} s` : m.name}</span></button>)}</div>
    </>}
    <input ref={file} type="file" hidden accept={purpose === 'music' ? 'audio/*,video/*' : 'image/*,video/*'} onChange={(e) => void pick(e.target.files)} />
  </Sheet>;
}

function SaveSheet({ id, data, timeline, start, made, changedClips, onClose, onSaved }: {
  id: string; data: Data; timeline: ClipTimeline; start: ClipTimeline; made: ClipTimeline; changedClips: number; onClose: () => void; onSaved: (job: AutoJob) => void;
}) {
  const [normal, setNormal] = useState(!data.slot?.planTrial); // an edit means she checked it (owner, 2026-12-17)
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const untouched = JSON.stringify(timeline) === JSON.stringify(made);
  const unchanged = JSON.stringify(timeline) === JSON.stringify(start);
  const length = layoutClips(timeline.clips).total;
  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const joins = timeline.clips.filter((c) => c.transition).length;
  const heavy = joins || timeline.texts.length || timeline.overlays.length || timeline.music.length || timeline.clips.some((c) => c.captions);
  async function save(reset: boolean) {
    setBusy(true); setError('');
    try { onSaved(await api.saveReelClips(id, { version: data.version, clipVersion: data.clipVersion, ...(reset ? { reset: true } : { timeline }), ...(data.slot ? { normal } : {}) })); }
    catch (err) { setError(errorText(err)); setBusy(false); }
  }
  return <Sheet title={untouched ? 'Back to the reel as made?' : 'Save your edit?'} onClose={() => { if (!busy) onClose(); }} footer={<>
    {untouched
      ? <Button kind="primary" block disabled={busy || !data.timeline} onClick={() => void save(true)}>{busy ? 'Saving…' : 'Take off my clip edits'}</Button>
      : <Button kind="primary" block disabled={busy || unchanged} onClick={() => void save(false)}>{busy ? 'Starting…' : unchanged ? 'Nothing changed' : 'Save'}</Button>}
    <Button block disabled={busy} onClick={onClose}>Keep editing</Button>
  </>}>
    {!untouched && <List>
      <Row lead={<IconTile name="film" />} title={`${plural(timeline.clips.length, 'clip')} · ${clock(length)}`} sub={`As made: ${plural(made.clips.length, 'clip')} · ${clock(data.reel.seconds)}`} />
      {changedClips > 0 && <Row lead={<IconTile name="look" />} title={`${plural(changedClips, 'clip')} changed or added`} sub="Speed, sound, filters, crop or your own" />}
      {joins > 0 && <Row lead={<IconTile name="transition" />} title={plural(joins, 'transition')} />}
      {timeline.texts.length > 0 && <Row lead={<IconTile name="text" />} title={plural(timeline.texts.length, 'text')} />}
      {timeline.overlays.length > 0 && <Row lead={<IconTile name="layers" />} title={plural(timeline.overlays.length, 'overlay')} />}
      {timeline.music.length > 0 && <Row lead={<IconTile name="music" />} title={plural(timeline.music.length, 'music track')} />}
      {data.slot && <Row lead={<IconTile name="clock" />} title={`Goes out ${slotLabel(data.slot.at)}`} sub={data.slot.kept ? 'Waits for you to post it' : 'It waits for this edit if needed'} />}
      {data.slot && <Row title="Post as a normal reel" sub={normal ? 'You checked it. Off = trial reel' : 'Goes out as a trial reel'} chevron={false}
        trail={<Toggle checked={normal} label="Post as a normal reel" onChange={setNormal} />} />}
    </List>}
    {untouched && <p>The reel goes back to how it was made. Its captions, pictures and ending are not touched.</p>}
    {!untouched && <Notice>{heavy ? 'Takes a few minutes.' : 'Takes about a minute.'} Nothing is made again by AI: the edit is cut from your reel. {data.slot ? 'If it fails, your reel as it is now goes out instead.' : 'If it fails, the reel stays as it is now.'}</Notice>}
    {error && <Notice tone="error">{error}</Notice>}
  </Sheet>;
}

/** "today 7:00 pm", "tomorrow 9:00 am" or "Fri 7:00 pm" in this phone's time zone. */
function slotLabel(iso: string) {
  const at = new Date(iso); const day = (d: Date) => d.toDateString();
  const today = new Date(); const tomorrow = new Date(Date.now() + 86_400_000);
  const time = at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).toLowerCase();
  const when = day(at) === day(today) ? 'today' : day(at) === day(tomorrow) ? 'tomorrow' : at.toLocaleDateString([], { weekday: 'short' });
  return `${when} ${time}`;
}
