import React from 'react';
import { AbsoluteFill, Img, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { useBrandFonts, MODERN_STACK } from './fonts';
import { SMILE_CRAFT, type BrandTheme } from './Graphics';

/**
 * A clinic's free PDF "screen recording": the PDF scrolls on a tilted phone over a studio background in the clinic's
 * colours, with a "Comment KEYWORD" chip. Rendered once per PDF (server/auto-reel.ts renderPdfScroll) and cut into
 * the reel where the speaker talks about it. The lower part of the frame stays calm, for the reel's captions.
 */
export type PdfScrollProps = { pages: string[]; title: string; keyword: string; fileName: string; pageCount: number; theme?: BrandTheme };

const PHONE = { left: 285, top: 330, w: 510, h: 1020, pad: 18, r: 76 };
const BAR = 84;
const smooth = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);

export const PdfScroll: React.FC<PdfScrollProps> = ({ pages, title, keyword, fileName, pageCount, theme = SMILE_CRAFT }) => {
  const ready = useBrandFonts();
  const frame = useCurrentFrame(); const { fps, durationInFrames } = useVideoConfig();
  if (!ready) return null;
  const t = frame / fps; const total = durationInFrames / fps;
  const inner = PHONE.w - 2 * PHONE.pad; const pageW = inner - 28; const pageH = pageW * 1.414; const gap = 16;
  const contentH = pages.length * (pageH + gap) + 14; const viewH = PHONE.h - 2 * PHONE.pad - BAR;
  const maxScroll = Math.max(0, contentH - viewH);
  // Thumb-like scrolling: a flick every 1.5 s (eased), with short rests to show each page.
  const flicks = Math.max(1, Math.floor((total - 1.2) / 1.5));
  const step = (Math.min(Math.max(t - 0.8, 0), flicks * 1.5)) / 1.5;
  const scroll = maxScroll * Math.min(1, (Math.floor(step) + smooth(Math.min(1, (step % 1) / 0.7))) / flicks);
  const enter = interpolate(t, [0, 0.45], [0, 1], { extrapolateRight: 'clamp', easing: (x) => 1 - (1 - x) ** 3 });
  const chip = interpolate(t, [0.5, 0.85], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (x) => 1 - (1 - x) ** 3 });
  const thumbH = Math.max(60, (viewH * viewH) / contentH); const thumbY = maxScroll ? ((viewH - thumbH) * scroll) / maxScroll : 0;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(120% 70% at 50% 35%, ${theme.ribbon}55 0%, ${theme.deep} 45%, ${theme.dark} 100%)`, fontFamily: MODERN_STACK, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 140, top: 300, width: 800, height: 1100, borderRadius: '50%', background: theme.glow, filter: 'blur(160px)', opacity: 0.2 }} />
      <div style={{ position: 'absolute', top: 150, width: '100%', textAlign: 'center', opacity: enter }}>
        <span style={{ display: 'inline-block', background: theme.ribbon, color: theme.onRibbon ?? theme.onDark, fontWeight: 800, fontSize: 32, letterSpacing: 3, padding: '14px 32px', borderRadius: 40 }}>FREE · {title.toUpperCase()}</span>
      </div>
      <div style={{ position: 'absolute', top: 232, width: '100%', textAlign: 'center', color: theme.onDark, fontWeight: 800, fontSize: 60, opacity: enter }}>{pageCount}-page PDF</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: PHONE.top, height: PHONE.h, perspective: 2200 }}>
        <div style={{ position: 'absolute', left: PHONE.left, top: 0, width: PHONE.w, height: PHONE.h, borderRadius: PHONE.r, background: '#0d0f12', padding: PHONE.pad,
          transform: `translateY(${((1 - enter) * 120).toFixed(1)}px) rotateY(-12deg) rotateX(6deg) rotateZ(2deg)`, opacity: enter,
          boxShadow: '40px 60px 90px rgba(0,0,0,.55), inset 0 0 0 3px #3a3f46' }}>
          <div style={{ width: '100%', height: '100%', borderRadius: PHONE.r - PHONE.pad, overflow: 'hidden', background: '#eef2f2', position: 'relative' }}>
            <div style={{ position: 'absolute', top: 18, left: '50%', marginLeft: -70, width: 140, height: 40, background: '#000', borderRadius: 28, zIndex: 3 }} />
            <div style={{ height: BAR, background: '#fff', borderBottom: '1px solid #dde', display: 'flex', alignItems: 'flex-end', padding: '0 26px 12px', gap: 10, fontWeight: 700, fontSize: 19, color: theme.dark, position: 'relative', zIndex: 2 }}>
              <span style={{ width: 26, height: 32, background: '#e24b4b', borderRadius: 4, color: '#fff', fontWeight: 800, fontSize: 10, textAlign: 'center', lineHeight: '32px', flex: 'none' }}>PDF</span>
              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{fileName}</span>
            </div>
            <div style={{ position: 'absolute', top: BAR, left: 0, right: 0, padding: '14px 14px', transform: `translateY(${(-scroll).toFixed(1)}px)` }}>
              {pages.map((page, i) => <Img key={i} src={page} style={{ width: pageW, height: pageH, display: 'block', marginBottom: gap, boxShadow: '0 4px 14px rgba(0,0,0,.18)', borderRadius: 6 }} />)}
            </div>
            <div style={{ position: 'absolute', right: 6, top: BAR + 6 + thumbY, width: 6, height: thumbH - 12, borderRadius: 4, background: 'rgba(0,0,0,.35)' }} />
          </div>
        </div>
      </div>
      <div style={{ position: 'absolute', right: 60, top: 1010, background: theme.card, borderRadius: 28, padding: '20px 28px', display: 'flex', gap: 16, alignItems: 'center',
        boxShadow: '0 20px 50px rgba(0,0,0,.4)', transform: `rotate(-3deg) scale(${(0.6 + 0.4 * chip).toFixed(3)})`, opacity: chip }}>
        <span style={{ background: theme.ribbon, color: theme.onRibbon ?? theme.onDark, fontWeight: 800, fontSize: 22, padding: '8px 14px', borderRadius: 12 }}>Comment</span>
        <div><div style={{ fontWeight: 800, fontSize: 34, color: theme.dark, lineHeight: 1.1 }}>{keyword}</div><div style={{ fontWeight: 600, fontSize: 22, color: theme.ribbon }}>to get it on DM</div></div>
      </div>
    </AbsoluteFill>
  );
};
