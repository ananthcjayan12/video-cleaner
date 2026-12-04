import React from 'react';
import { AbsoluteFill, Img, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { useBrandFonts, MODERN_STACK } from './fonts';
import { SMILE_CRAFT, type BrandTheme } from './Graphics';

/**
 * A free PDF shown off in the reel, to make people comment: its best pages, big enough to read, swipe past like an
 * Instagram carousel (the next page peeks in from the right), then a blurred "+N more pages" teaser. A "Comment KEYWORD"
 * sticker pulses over the page the whole time. Rendered once per PDF (server/auto-reel.ts renderPdfScroll) and cut into
 * the reel where the speaker talks about it. Everything stays above y 1210: the reel's captions sit from y 1250.
 *
 * pages: the page images to show (pageNumbers says which pages they are); when `teaser` is true the last image is
 * shown blurred behind the "+N more pages" card instead of as a page.
 */
export type PdfScrollProps = {
  pages: string[]; title: string; keyword: string; fileName: string; pageCount: number; theme?: BrandTheme;
  aspect?: number; pageNumbers?: number[]; teaser?: boolean;
};

const CARD_W = 760; const GAP = 46; const TOP = 222; const MAX_H = 945;
const ease = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const out = (x: number) => 1 - (1 - x) ** 3;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const PdfScroll: React.FC<PdfScrollProps> = ({ pages, title, keyword, pageCount, theme = SMILE_CRAFT, aspect = 0.8, pageNumbers, teaser = false }) => {
  const ready = useBrandFonts();
  const frame = useCurrentFrame(); const { fps, durationInFrames } = useVideoConfig();
  if (!ready || !pages.length) return null;
  const t = frame / fps; const total = durationInFrames / fps;
  const cardH = Math.min(MAX_H, CARD_W / aspect); const cardW = cardH * aspect; const left = (1080 - cardW) / 2;
  const slides = pages.length; // the teaser counts as the last slide
  const shown = teaser ? slides - 1 : slides;
  const numbers = pageNumbers ?? pages.map((_, i) => i + 1);
  // One swipe per slide; the teaser is held longest.
  const start = 1.1; const hold = Math.max(0.9, (total - start - 1.9) / Math.max(1, slides - 1));
  let pos = 0;
  for (let i = 1; i < slides; i++) pos += ease(interpolate(t, [start + (i - 1) * hold, start + (i - 1) * hold + 0.42], [0, 1], clamp));
  const current = Math.min(slides - 1, Math.round(pos));
  const enter = out(interpolate(t, [0, 0.5], [0, 1], clamp));
  const sticker = out(interpolate(t, [0.55, 0.9], [0, 1], clamp));
  const pulse = 1 + 0.045 * Math.max(0, Math.sin((t - 0.9) * Math.PI * 1.6));
  const onTeaser = teaser && pos > slides - 1.5;
  const label = onTeaser ? `${pageCount} PAGES` : `PAGE ${numbers[Math.min(current, shown - 1)]} / ${pageCount}`;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(110% 65% at 50% 38%, ${theme.ribbon}66 0%, ${theme.deep} 48%, ${theme.dark} 100%)`, fontFamily: MODERN_STACK, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 90, top: 260, width: 900, height: 950, borderRadius: '50%', background: theme.glow, filter: 'blur(170px)', opacity: 0.22 }} />
      {/* top: what it is */}
      <div style={{ position: 'absolute', top: 112, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 14, opacity: enter, transform: `translateY(${((1 - enter) * -30).toFixed(1)}px)` }}>
        <span style={{ background: theme.ribbon, color: theme.onRibbon ?? theme.onDark, fontWeight: 800, fontSize: 34, letterSpacing: 2, padding: '16px 30px', borderRadius: 44, whiteSpace: 'nowrap', maxWidth: 960, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          FREE {pageCount}-PAGE GUIDE{title ? ` · ${title.toUpperCase()}` : ''}
        </span>
      </div>
      {/* the slides */}
      {pages.map((page, i) => {
        const x = left + (i - pos) * (cardW + GAP);
        if (x > 1080 + 20 || x + cardW < -20) return null;
        const d = Math.abs(i - pos); const isTeaser = teaser && i === slides - 1;
        const scale = (1 - Math.min(1, d) * 0.07) * (0.86 + 0.14 * enter) * (i === current && !isTeaser ? 1 + 0.025 * interpolate(t - (start + (i - 1) * hold), [0, hold], [0, 1], clamp) : 1);
        return (
          <div key={i} style={{ position: 'absolute', left: x, top: TOP, width: cardW, height: cardH, transform: `scale(${scale.toFixed(4)}) rotate(${((i - pos) * 2.2).toFixed(2)}deg)`,
            transformOrigin: '50% 60%', borderRadius: 30, overflow: 'hidden', opacity: i === 0 ? enter : 1, boxShadow: '0 40px 90px rgba(0,0,0,.5), 0 0 0 4px rgba(255,255,255,.9)', background: '#fff' }}>
            <Img src={page} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', filter: isTeaser ? 'blur(14px) brightness(.8)' : undefined, transform: isTeaser ? 'scale(1.1)' : undefined }} />
            {isTeaser && (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18, color: '#fff', textAlign: 'center', padding: 60 }}>
                <div style={{ fontWeight: 800, fontSize: 150, lineHeight: 0.9, letterSpacing: -6, textShadow: '0 8px 30px rgba(0,0,0,.45)' }}>+{Math.max(1, pageCount - shown)}</div>
                <div style={{ fontWeight: 800, fontSize: 58, lineHeight: 1, textShadow: '0 6px 24px rgba(0,0,0,.5)' }}>more pages inside</div>
                <div style={{ marginTop: 18, background: '#111', color: '#fff', fontWeight: 800, fontSize: 36, padding: '16px 30px', borderRadius: 24 }}>Steps · prompt · examples · checklist</div>
              </div>
            )}
          </div>
        );
      })}
      {/* page counter + swipe dots */}
      <div style={{ position: 'absolute', top: TOP + 26, left: left + cardW - 26, transform: 'translateX(-100%)', background: 'rgba(17,17,17,.82)', color: '#fff', fontWeight: 800, fontSize: 26, padding: '10px 18px', borderRadius: 18, opacity: enter, letterSpacing: 1, whiteSpace: 'nowrap' }}>{label}</div>
      <div style={{ position: 'absolute', top: TOP + cardH + 16, left: left + 10, display: 'flex', gap: 10, opacity: enter }}>
        {pages.map((_, i) => <span key={i} style={{ width: i === current ? 34 : 12, height: 12, borderRadius: 8, background: i === current ? '#fff' : 'rgba(255,255,255,.45)' }} />)}
      </div>
      {/* the ask */}
      <div style={{ position: 'absolute', right: 52, top: TOP + cardH - 125, display: 'flex', alignItems: 'center', gap: 18, background: '#fff', border: '5px solid #111', borderRadius: 30, padding: '18px 26px 18px 18px',
        boxShadow: '9px 9px 0 #111', opacity: sticker, transform: `rotate(-4deg) scale(${((0.55 + 0.45 * sticker) * pulse).toFixed(4)})`, transformOrigin: '80% 50%' }}>
        <span style={{ background: '#ff4d8d', color: '#fff', width: 92, height: 92, borderRadius: 24, display: 'grid', placeItems: 'center' }}>
          <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><path d="M4 5h16v11H9l-5 4z" /></svg>
        </span>
        <div>
          <div style={{ fontWeight: 800, fontSize: 30, color: '#555', lineHeight: 1 }}>Comment</div>
          <div style={{ fontWeight: 800, fontSize: 74, color: '#111', lineHeight: 1, letterSpacing: -2 }}>“{keyword}”</div>
          <div style={{ fontWeight: 800, fontSize: 26, color: '#ff4d8d', marginTop: 4 }}>I'll DM you the full PDF</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
