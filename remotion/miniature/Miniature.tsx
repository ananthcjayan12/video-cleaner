import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Easing, Img, continueRender, delayRender, interpolate, spring, useCurrentFrame } from 'remotion';
import type { Actor, Big, Cam, Caption, Cutout, MiniatureProps, Prop, Shot } from './types';

const FPS = 30; const W = 1080; const H = 1920;
const INK = '#14213d'; const YELLOW = '#ffd83a';
const FONT = "'Mini Baloo', sans-serif";
const GROUND = 1500;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const out = Easing.bezier(0.16, 1, 0.3, 1);

/** Biggest size up to `size` at which the text fits `max` px (Malayalam words are long: nothing may run off the picture). */
const pen = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
function fit(text: string, size: number, max: number) {
  if (!pen) return size;
  pen.font = `800 ${size}px 'Mini Baloo'`; const width = Math.max(...text.split('/').map((line) => pen.measureText(line).width)) + size * 0.16;
  return width > max ? Math.floor(size * max / width) : size;
}

function useFont(url: string) {
  const [handle] = useState(() => delayRender('font')); const [ready, setReady] = useState(false);
  useEffect(() => {
    const face = new FontFace('Mini Baloo', `url(${url})`, { weight: '400 800' });
    face.load().then((loaded) => { document.fonts.add(loaded); }).finally(() => { setReady(true); continueRender(handle); });
  }, [handle, url]);
  return ready;
}
const live = (item: { at: number; until?: number }, time: number) => time >= item.at - 0.001 && (item.until === undefined || time < item.until);
const pop = (time: number, at: number, damping = 11, stiffness = 210) => spring({ frame: Math.max(0, (time - at) * FPS), fps: FPS, config: { damping, stiffness, mass: 0.7 } });

/** One character: body and head are two layers, and the head swings on the neck like a bobblehead. */
function Figure({ actor, cut, base, time, level }: { actor: Actor; cut: Cutout; base: string; time: number; level: number }) {
  const since = time - actor.at; const height = actor.height; const width = (cut.w / cut.h) * height;
  const seed = actor.x * 0.013;
  const enter = actor.enter ?? 'none'; const arrive = enter === 'none' ? 1 : pop(time, actor.at, 13, 150);
  let dx = 0; let dy = 0; let scale = 1; let lean = actor.tilt ?? 0;
  if (enter === 'left') dx = (arrive - 1) * (actor.x + width);
  if (enter === 'right') dx = (1 - arrive) * (W - actor.x + width);
  if (enter === 'up') dy = (1 - arrive) * (height + 300);
  if (enter === 'pop') scale = Math.max(0.001, arrive);
  if (enter === 'march') {
    // Already on screen in the first frame, then stomps forward step by step.
    const walk = interpolate(since, [0, 1.7], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
    dx = (walk - 1) * 250; const step = Math.abs(Math.sin(since * Math.PI * 2.4)) * (1 - walk * 0.92);
    dy = -step * 46; lean += Math.sin(since * Math.PI * 2.4) * 4 * (1 - walk);
  }
  const alive = actor.still ? 0 : 1; const talk = actor.talks || actor.who ? level : level * 0.12;
  const settle = enter === 'none' && since < 0 ? 0 : 10 * Math.exp(-4.2 * Math.max(0, since)) * Math.sin(17 * Math.max(0, since));
  const shake = actor.shake ? Math.sin(time * 58) * actor.shake * Math.exp(-2.6 * Math.max(0, since)) : 0;
  const swing = alive * (settle + Math.sin(time * 1.9 + seed) * 1.1 + Math.sin(time * 7.4 + seed) * 4.2 * talk);
  const nod = alive * talk * -height * 0.011;
  const breathe = 1 + alive * (Math.sin(time * 2.3 + seed) * 0.004 + talk * 0.012);
  const layer: React.CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%' };
  const bottom = actor.bottom ?? GROUND; const air = Math.min(1, Math.abs(dy) / 260);
  return (
    <>
      <div style={{ position: 'absolute', left: actor.x + dx - width * 0.36, top: bottom - 34, width: width * 0.72, height: 56, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(10,16,40,.5), rgba(10,16,40,0))', opacity: 1 - air, transform: `scale(${scale})` }} />
      <div style={{ position: 'absolute', left: actor.x - width / 2, top: bottom - height, width, height, transformOrigin: '50% 100%', transform: `translate(${dx + shake}px, ${dy}px) rotate(${lean}deg) scale(${(actor.flip ? -1 : 1) * scale}, ${scale * breathe})` }}>
        {!cut.headBehind && <Img src={`${base}/${cut.body}`} style={layer} />}
        <Img src={`${base}/${cut.head}`} style={{ ...layer, transformOrigin: `${cut.neck[0] * 100}% ${cut.neck[1] * 100}%`, transform: `translateY(${nod}px) rotate(${swing}deg)` }} />
        {cut.headBehind && <Img src={`${base}/${cut.body}`} style={layer} />}
      </div>
    </>
  );
}

const extrude = (depth: number, color: string) => Array.from({ length: depth }, (_, i) => `0 ${i + 1}px 0 ${color}`).join(',');
function BigWord({ big, time }: { big: Big; time: number }) {
  const size = fit(big.text, big.size ?? 176, 960); const p = pop(time, big.at, 15, 230); const since = time - big.at;
  const scale = big.enter === 'slam' ? interpolate(p, [0, 1], [2.3, 1]) : big.enter === 'drop' ? 1 : p;
  const y = big.enter === 'drop' ? (p - 1) * 520 : 0;
  return (
    <div style={{ position: 'absolute', left: (big.x ?? W / 2) - 700, width: 1400, top: big.y ?? 210, textAlign: 'center', opacity: big.enter === 'slam' ? Math.min(1, p * 2.5) : 1,
      transform: `translateY(${y + Math.sin(since * 2) * 4}px) rotate(${big.tilt ?? -3}deg) scale(${Math.max(0.001, scale)})` }}>
      {big.text.split('/').map((line, i) => (
        <div key={i} style={{ font: `800 ${size}px/1.0 ${FONT}`, letterSpacing: -2, color: big.color ?? '#fff', WebkitTextStroke: `${Math.round(size * 0.13)}px ${INK}`, paintOrder: 'stroke fill', textShadow: extrude(Math.round(size * 0.075), INK), whiteSpace: 'nowrap', marginTop: i ? -size * 0.04 : 0 }}>{line}</div>
      ))}
    </div>
  );
}

const card: React.CSSProperties = { background: '#fff', border: `8px solid ${INK}`, borderRadius: 38, boxShadow: `0 14px 0 ${INK}` };
function Thing({ prop, base, time }: { prop: Prop; base: string; time: number }) {
  const p = prop.instant ? 1 : pop(time, prop.at); const since = time - prop.at;
  let { x, y } = prop; let tilt = prop.tilt ?? 0;
  if (prop.path) {
    const go = interpolate(time, [prop.path.at, prop.path.at + (prop.path.seconds ?? 0.6)], [0, 1], { ...clamp, easing: out });
    x += (prop.path.x - x) * go; y += (prop.path.y - y) * go; tilt += ((prop.path.tilt ?? tilt) - tilt) * go;
  }
  if (prop.float) { y += Math.sin(since * 2.6) * 16; tilt += Math.sin(since * 1.9) * 4; }
  const at = (extra = ''): React.CSSProperties => ({ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) rotate(${tilt}deg) scale(${Math.max(0.001, p)}) ${extra}` });
  switch (prop.kind) {
    case 'img': return <Img src={`${base}/${prop.src}`} style={{ ...at(), width: prop.w ?? 300 }} />;
    case 'tag': return <div style={{ ...at(), ...card, background: prop.color ?? YELLOW, color: INK, font: `800 ${prop.w ?? 66}px/1 ${FONT}`, padding: '22px 34px 14px', whiteSpace: 'nowrap' }}>{prop.text}</div>;
    case 'stamp': { const s = interpolate(pop(time, prop.at, 16, 260), [0, 1], [2.6, 1]);
      return <div style={{ ...at(), transform: `translate(-50%,-50%) rotate(${tilt}deg) scale(${s})`, opacity: Math.min(1, p * 3), border: `16px solid ${prop.color ?? '#e01e37'}`, color: prop.color ?? '#e01e37', background: '#fff', borderRadius: 30, font: `800 ${prop.w ?? 110}px/1 ${FONT}`, padding: '30px 40px 16px', whiteSpace: 'nowrap', boxShadow: '0 14px 30px rgba(0,0,0,.35)' }}>{prop.text}</div>; }
    case 'check': return (
      <div style={{ ...at(), ...card, width: prop.w ?? 520, padding: '34px 34px 22px' }}>
        {(prop.items ?? []).map((item, i) => { const on = time >= item.at; const q = pop(time, item.at, 9, 260);
          return <div key={i} style={{ display: 'flex', gap: 22, alignItems: 'center', height: 104, font: `700 52px/1 ${FONT}`, color: INK, whiteSpace: 'nowrap' }}>
            <div style={{ width: 70, height: 70, flex: 'none', borderRadius: 18, border: `7px solid ${INK}`, background: on ? (item.ok ? '#22b573' : '#ff4d4d') : '#eef1f7', display: 'grid', placeItems: 'center' }}>
              {on && <svg width="52" height="52" viewBox="0 0 24 24" style={{ transform: `scale(${q})` }}><path d={item.ok ? 'M4 13l5 5L20 6' : 'M5 5l14 14M19 5L5 19'} stroke="#fff" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>}
            </div><span style={{ paddingTop: 10 }}>{item.text}</span></div>; })}
      </div>);
    case 'hearts': return <>{Array.from({ length: 12 }, (_, i) => { const life = ((since * 0.55 + i * 0.137) % 1); const left = x + Math.sin(i * 2.4) * (prop.w ?? 380) + Math.sin(since * 3 + i) * 22;
      return <svg key={i} width={70 + (i % 3) * 26} viewBox="0 0 24 24" style={{ position: 'absolute', left, top: y - life * 1250, opacity: since < life / 0.55 - 0.2 ? 0 : Math.min(1, (1 - life) * 3) }}><path d="M12 21C5 15 2 11.500 2 7.800 2 4.800 4.300 3 6.800 3 9 3 11 4.300 12 6.200 13 4.300 15 3 17.200 3 19.700 3 22 4.800 22 7.800 22 11.500 19 15 12 21z" fill="#ff3b6b" stroke="#fff" strokeWidth="1.600" /></svg>; })}</>;
    case 'spark': { const s = Math.sin(Math.min(1, since / 0.55) * Math.PI); return <svg width={prop.w ?? 170} viewBox="-12 -12 24 24" style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) rotate(${since * 160}deg) scale(${s})` }}><path d="M0-12C1.200-2.500 2.500-1.200 12 0 2.500 1.200 1.200 2.500 0 12-1.200 2.500-2.500 1.200-12 0-2.500-1.200-1.200-2.500 0-12z" fill="#fff" /></svg>; }
    case 'arrow': return <svg width={prop.w ?? 230} viewBox="0 0 120 100" style={at()}><path d="M8 10C40 4 84 20 92 72M70 58l23 20 16-26" fill="none" stroke={INK} strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" /><path d="M8 10C40 4 84 20 92 72M70 58l23 20 16-26" fill="none" stroke={prop.color ?? '#fff'} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" /></svg>;
    case 'counter': { const flipped = prop.toAt !== undefined && time >= prop.toAt; const q = flipped ? pop(time, prop.toAt!, 9, 260) : 1;
      return <div style={{ ...at(), ...card, background: INK, borderColor: '#fff', boxShadow: '0 16px 30px rgba(0,0,0,.4)', color: flipped ? YELLOW : '#fff', font: `800 ${prop.w ?? 130}px/1 ${FONT}`, padding: '34px 46px 14px', whiteSpace: 'nowrap' }}><div style={{ transform: `scale(${0.6 + 0.4 * q})` }}>{flipped ? prop.to : prop.text}</div></div>; }
    case 'chat': { const typed = prop.toAt !== undefined && time >= prop.toAt;
      return <div style={{ ...at(), background: 'linear-gradient(135deg,#7b3ff2,#e0407b)', border: '8px solid #fff', borderRadius: '56px 56px 56px 12px', boxShadow: '0 18px 40px rgba(20,20,60,.35)', color: '#fff', font: `800 ${prop.w ?? 74}px/1.08 ${FONT}`, padding: '36px 46px 22px', whiteSpace: 'nowrap', minWidth: 250, textAlign: 'center' }}>
        {typed ? (prop.text ?? '').split('/').map((line, i) => <div key={i}>{line}</div>) : <div style={{ display: 'flex', gap: 18, justifyContent: 'center', height: 70, alignItems: 'center' }}>{[0, 1, 2].map((i) => <i key={i} style={{ width: 28, height: 28, borderRadius: 20, background: '#fff', transform: `translateY(${Math.sin(time * 11 - i) * 10}px)` }} />)}</div>}</div>; }
  }
}

/** Where the camera is: the last move that has started, eased from the one before it. */
function camera(cams: Cam[], time: number) {
  let now = { scale: 1, x: W / 2, y: H / 2 };
  for (const cam of cams) {
    if (time < cam.at) break;
    const go = cam.snap ? 1 : interpolate(time, [cam.at, cam.at + (cam.seconds ?? 0.45)], [0, 1], { ...clamp, easing: out });
    now = { scale: now.scale + (cam.scale - now.scale) * go, x: now.x + (cam.x - now.x) * go, y: now.y + (cam.y - now.y) * go };
  }
  return now;
}
function Scene({ shot, end, props, time, level }: { shot: Shot; end: number; props: MiniatureProps; time: number; level: number }) {
  const cam = camera(shot.cam ?? [], time); const { base } = props;
  // The point (x, y) moves to the middle of the picture as the zoom grows; the edges never show.
  const limit = (c: number, size: number) => Math.min(size - size / (2 * cam.scale), Math.max(size / (2 * cam.scale), c));
  const tx = W / 2 - limit(cam.x, W) * cam.scale; const ty = H / 2 - limit(cam.y, H) * cam.scale;
  const drift = 1.02 + ((time - shot.at) / Math.max(0.5, end - shot.at)) * (shot.drift ?? 0.05);
  const zoom: React.CSSProperties = { transformOrigin: '0 0', transform: `translate(${tx}px, ${ty}px) scale(${cam.scale})` };
  // Words and cards stay where they are when the camera moves, so nothing is cut off; pictures belong to the scene.
  const pinned = (p: Prop) => ['tag', 'stamp', 'check', 'chat', 'counter'].includes(p.kind);
  const things = (front: boolean, fixed: boolean) => (shot.props ?? []).filter((b) => Boolean(b.front) === front && pinned(b) === fixed && live(b, time)).map((b, i) => <Thing key={`p${i}`} prop={b} base={base} time={time} />);
  const words = (front: boolean) => (shot.big ?? []).filter((b) => Boolean(b.front) === front && live(b, time)).map((b, i) => <BigWord key={`b${i}`} big={b} time={time} />);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={zoom}>
        {shot.rays
          ? <AbsoluteFill style={{ background: shot.rays[0] }}><div style={{ position: 'absolute', left: W / 2 - 1500, top: 900 - 1500, width: 3000, height: 3000, transform: `rotate(${time * 14}deg)`, background: `repeating-conic-gradient(${shot.rays[1]} 0 10deg, transparent 10deg 20deg)` }} /><AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 47%, rgba(255,255,255,.45), rgba(255,255,255,0) 60%)' }} /></AbsoluteFill>
          : shot.bg ? <Img src={`${base}/${shot.bg}`} style={{ width: W, height: H, objectFit: 'cover', transform: `scale(${drift})`, transformOrigin: '50% 60%' }} /> : null}
      </AbsoluteFill>
      {words(false)}
      <AbsoluteFill style={zoom}>{things(false, false)}</AbsoluteFill>
      {things(false, true)}
      <AbsoluteFill style={zoom}>
        {shot.actors.filter((a) => live(a, time)).map((a, i) => <Figure key={i} actor={a} cut={props.cutouts[a.cut]} base={base} time={time} level={a.who ? props.voices?.[a.who]?.[Math.round(time * FPS)] ?? 0 : level} />)}
        {things(true, false)}
      </AbsoluteFill>
      {words(true)}{things(true, true)}
    </AbsoluteFill>
  );
}

function Captions({ captions, time }: { captions: Caption[]; time: number }) {
  const line = captions.find((c) => time >= c.from && time < c.to); if (!line) return null;
  const size = fit(line.words.map((w) => w.text).join('  '), 66, 990); const p = pop(time, line.from, 14, 260); const now = line.words.reduce((last, w, i) => (time >= w.at - 0.03 ? i : last), 0);
  return (
    <div style={{ position: 'absolute', left: 40, right: 40, top: 1530, textAlign: 'center', transform: `scale(${0.88 + 0.12 * p})`, font: `800 ${size}px/1.12 ${FONT}`, whiteSpace: 'nowrap' }}>
      {line.words.map((w, i) => <span key={i} style={{ color: i === now ? line.color ?? YELLOW : '#fff', WebkitTextStroke: `16px ${INK}`, paintOrder: 'stroke fill', textShadow: `0 7px 0 ${INK}`, marginRight: i < line.words.length - 1 ? 18 : 0 }}>{w.text}</span>)}
    </div>
  );
}

export function Miniature(props: MiniatureProps) {
  const ready = useFont(`${props.base}/font.ttf`);
  const frame = useCurrentFrame(); const time = frame / FPS; const level = props.levels[frame] ?? 0;
  const index = props.shots.reduce((last, s, i) => (time >= s.at - 0.001 ? i : last), 0);
  const shot = props.shots[index]; if (!shot || !ready) return null;
  const end = props.shots[index + 1]?.at ?? props.duration; const since = time - shot.at; const before = index > 0 ? props.shots[index - 1] : undefined;
  const LONG = 0.24; const go = interpolate(since, [0, LONG], [0, 1], { ...clamp, easing: out }); const moving = Boolean(before && shot.into && shot.into !== 'cut' && since < LONG);
  const style: React.CSSProperties = !moving ? {} : shot.into === 'whip' ? { transform: `translateX(${(1 - go) * 100}%)` } : shot.into === 'up' ? { transform: `translateY(${(1 - go) * 100}%)` }
    : shot.into === 'zoom' ? { transform: `scale(${1.5 - 0.5 * go})`, opacity: Math.min(1, go * 1.8) } : { clipPath: `circle(${go * 125}% at 50% 45%)` };
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      {moving && before && <AbsoluteFill style={shot.into === 'whip' ? { transform: `translateX(${-go * 60}%)` } : undefined}><Scene shot={before} end={shot.at} props={props} time={Math.min(time, shot.at + LONG)} level={0} /></AbsoluteFill>}
      <AbsoluteFill style={style}><Scene shot={shot} end={end} props={props} time={time} level={level} /></AbsoluteFill>
      {!shot.quiet && <Captions captions={props.captions} time={time} />}
    </AbsoluteFill>
  );
}
