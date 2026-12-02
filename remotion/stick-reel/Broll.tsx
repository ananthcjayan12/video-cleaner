import React from 'react';
import { Easing, Img, interpolate, spring } from 'remotion';

/**
 * B-roll pictures in stick reels, in a current film look (2026-12-02: the white polaroid frames read as 2017).
 *  - plate:   a borderless widescreen film plate across the top, fading into the set, with grain and a slow push-in.
 *  - float:   a large rounded window with a deep soft shadow, tilting in from 3D to flat.
 *  - cutaway: the picture fills the screen for a beat (a real cutaway), then settles into a rounded window.
 * Screenshots always sit in a phone (a screen capture on its own looks like a slide).
 */
/** mix (default, owner's pick 2026-12-02): pictures alternate float and plate. */
export type BrollLook = 'mix' | 'plate' | 'float' | 'cutaway';
const FPS = 30;
const ease = Easing.bezier(0.22, 1, 0.36, 1);

function Grain({ seed }: { seed: number }) {
  // Cheap animated film grain: an SVG noise tile that jumps every two frames.
  return (
    <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', mixBlendMode: 'overlay', opacity: 0.22, pointerEvents: 'none' }}>
      <filter id={`g${seed}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed} /><feColorMatrix type="saturate" values="0" /></filter>
      <rect width="100%" height="100%" filter={`url(#g${seed})`} />
    </svg>
  );
}

function Phone({ src, local }: { src: string; local: number }) {
  const t = Math.min(1, local / 150);
  return (
    <div style={{ width: 470, height: 960, margin: '0 auto', borderRadius: 64, padding: 14, background: 'linear-gradient(145deg,#3a3d42,#121315)', boxShadow: '0 50px 120px rgba(0,0,0,0.7), inset 0 0 0 2px rgba(255,255,255,0.12)' }}>
      <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 52, overflow: 'hidden', background: '#f2f2f4' }}>
        <Img src={src} style={{ display: 'block', width: '100%', height: 'auto', marginTop: 56, transform: `translateY(${(-t * 3).toFixed(2)}%)` }} />
        <div style={{ position: 'absolute', top: 14, left: '50%', width: 120, height: 34, marginLeft: -60, borderRadius: 20, background: '#000' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(115deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 32%)' }} />
      </div>
    </div>
  );
}

export function Broll({ src, kind = 'photo', local, look: wanted, seed = 1, variant = 0 }: { src: string; kind?: string; local: number; look: BrollLook; seed?: number; variant?: number }) {
  const look = wanted === 'mix' ? (variant % 2 ? 'plate' : 'float') : wanted;
  const inP = interpolate(local, [0, 16], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });
  const push = 1.04 + Math.min(1, local / 180) * 0.07;
  if (kind === 'screenshot') {
    const s = spring({ frame: local, fps: FPS, config: { damping: 18, stiffness: 140 } });
    return (
      <div style={{ position: 'absolute', top: 205, left: 0, right: 0, transform: `perspective(1600px) translateY(${((1 - s) * 140).toFixed(1)}px) rotateX(${((1 - s) * 18).toFixed(2)}deg) rotateY(${(-8 + s * 4).toFixed(2)}deg) scale(0.76)`, transformOrigin: '50% 0%', opacity: Math.min(1, s * 1.6) }}>
        <Phone src={src} local={local} />
      </div>
    );
  }
  const picture = (
    <>
      <Img src={src} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${push.toFixed(4)})`, filter: 'contrast(1.06) saturate(0.95)' }} />
      <Grain seed={seed} />
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)' }} />
    </>
  );
  if (look === 'plate') {
    return (
      <div style={{ position: 'absolute', left: 0, right: 0, top: 150, height: 900, overflow: 'hidden', opacity: inP,
        WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, #000 9%, #000 70%, transparent 100%)', maskImage: 'linear-gradient(180deg, transparent 0%, #000 9%, #000 70%, transparent 100%)' }}>
        <div style={{ position: 'absolute', inset: 0, transform: `translateY(${((1 - inP) * 30).toFixed(1)}px)` }}>{picture}</div>
      </div>
    );
  }
  if (look === 'float') {
    return (
      <div style={{ position: 'absolute', left: 70, right: 70, top: 300, height: 620, borderRadius: 40, overflow: 'hidden', opacity: inP,
        transform: `perspective(1800px) translateY(${((1 - inP) * 90).toFixed(1)}px) rotateX(${((1 - inP) * 14).toFixed(2)}deg) scale(${(0.94 + inP * 0.06).toFixed(4)})`,
        boxShadow: '0 60px 120px rgba(0,0,0,0.7), 0 0 0 1.5px rgba(255,255,255,0.14)' }}>
        {picture}
      </div>
    );
  }
  // cutaway: full screen for ~1.1 s, then into a rounded window above the characters.
  const settle = interpolate(local, [30, 48], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });
  const box = { left: 70 * settle, right: 70 * settle, top: 300 * settle, height: 1920 + (620 - 1920) * settle, radius: 40 * settle };
  return (
    <div style={{ position: 'absolute', left: box.left, right: box.right, top: box.top, height: box.height, borderRadius: box.radius, overflow: 'hidden', opacity: Math.min(1, local / 3),
      boxShadow: settle > 0.02 ? `0 60px 120px rgba(0,0,0,${(0.7 * settle).toFixed(2)})` : undefined }}>
      {picture}
    </div>
  );
}
