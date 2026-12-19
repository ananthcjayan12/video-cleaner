import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, useCurrentFrame } from 'remotion';
import { Calendar, Check, Heart, Sparkles, X } from 'lucide-react';
import { SERIF_STACK, useBrandFonts } from './fonts';

/**
 * Motion graphics for talking-head reels, drawn in each clinic's own brand theme (colours, fonts, logo, decorations)
 * so the reels match the clinic's Instagram posts. Templates: headline stack, myth vs fact, counter, checklist,
 * split screen, comment call-to-action. Each graphic is drawn from `t` = seconds since it started, so the same
 * component serves still previews, "states" rendering and video.
 */
const FPS = 30;

/** A clinic's look. Colours are sampled from its posts; fonts are bundled faces (see fonts.ts). */
export type BrandTheme = {
  /** Darkest background (card shadows, split-screen ground). */ dark: string;
  /** Main brand colour: headline text on light cards, dark cards. */ deep: string;
  /** Ribbon / label fill. */ ribbon: string;
  /** Bright highlight for words and rings on dark backgrounds. */ glow: string;
  /** Soft highlight (light aqua). */ soft: string;
  /** Light card background. */ card: string;
  /** Text on ribbons and dark cards. */ onDark: string;
  /** Heavy display face (Malayalam + Latin) and the script face for taglines. */ display: string; script: string;
  /** Logo lockup: small line above, clinic name, line below (e.g. "Dr. Pooja's" / "Smile Craft" / "DENTAL CLINIC"). */
  logo?: { above?: string; name: string; below?: string; image?: string };
  tagline?: string;
  /** Text colour on ribbons when the ribbon is light (defaults to onDark). */ onRibbon?: string;
  /** The clinic's face/avatar badge (a data: URI of a round transparent PNG): watermark, split screen, comment. */ avatar?: string;
  /** Small mark where there is no logo image: the clinic tooth (default, dental) or a neutral spark (other fields). */ mark?: 'tooth' | 'spark';
};

export const SMILE_CRAFT: BrandTheme = {
  dark: '#04252B', deep: '#033E49', ribbon: '#2A8C8A', glow: '#6DEDF3', soft: '#BDFBFC', card: '#FDFFFC', onDark: '#FFFFFF',
  display: "'VC Baloo Chettan', 'Noto Color Emoji', sans-serif", script: "'VC Dancing Script', cursive",
  logo: { above: "Dr. Pooja's", name: 'Smile Craft', below: 'DENTAL CLINIC' }, tagline: 'A confident smile changes everything',
};

export type GraphicKind = 'headline' | 'mythfact' | 'counter' | 'checklist' | 'split' | 'comment' | 'punch' | 'watermark' | 'doctor'
  | 'kinetic' | 'bars' | 'bubble' | 'icons' | 'focus' | 'statement' | 'steps' | 'viewer';
export type GraphicProps = {
  kind: GraphicKind; t: number; theme?: BrandTheme;
  tag?: string; lines?: string[]; ribbon?: string; emoji?: string;
  myth?: string; fact?: string; factAt?: number;
  value?: number; from?: number; prefix?: string; suffix?: string; label?: string; sub?: string;
  title?: string; items?: string[]; itemAt?: number[];
  text?: string;
  speaker?: string; picture?: string;
  keyword?: string; line?: string;
  /** comment: 'bottom' over the mascot end screen (its blacked-out strip below the doctor), else at the top. */ placement?: 'top' | 'bottom' | 'split';
  /** kinetic / bubble / statement: words and when each lands (seconds from the start); strong = the inverted word. */
  words?: string[]; wordAt?: number[]; strong?: number;
  /** bars: a small chart drawn on; delta = the change label on the arrow (e.g. "-80%"). */
  bars?: Array<{ label: string; value: number; shown: string }>; delta?: string;
  /** icons: app-style tiles that pop, then get a cross or a tick. */
  icons?: Array<{ emoji: string; label: string; mark: 'x' | 'check' | '' }>;
  /** doctor: the name strip (lower-third): name with degrees, designation, clinic and place, a small line icon. */
  name?: string; role?: string; clinic?: string; icon?: string;
};

const pop = (t: number, delay = 0, config = { damping: 10, stiffness: 210, mass: 0.6 }) => spring({ frame: (t - delay) * FPS, fps: FPS, config });
const ease = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (x) => 1 - (1 - x) ** 3 });

/** The tooth mark from the clinic's logo, as a line drawing. */
function ToothIcon({ size, color, stroke = 5 }: { size: number; color: string; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 8c-8 0-13 6-13 15 0 7 3 11 5 17 2 7 3 16 8 16 4 0 4-8 6-14 1-3 2-5 6-5s5 2 6 5c2 6 2 14 6 14 5 0 6-9 8-16 2-6 5-10 5-17 0-9-5-15-13-15-6 0-8 3-12 3s-6-3-12-3z" />
    </svg>
  );
}

/** The brand's small mark: the clinic tooth (dental) or a neutral spark (other fields). */
function BrandMark({ theme, size, color, stroke = 5 }: { theme: BrandTheme; size: number; color: string; stroke?: number }) {
  return theme.mark === 'spark' ? <Sparkles size={size} color={color} strokeWidth={stroke * 0.5} /> : <ToothIcon size={size} color={color} stroke={stroke} />;
}

/** The little "\ | /" accent marks the clinic's posts put beside headlines; they draw in. */
function Burst({ x, y, color, t, flip = false, size = 70 }: { x: number; y: number; color: string; t: number; flip?: boolean; size?: number }) {
  const d = ease(t, 0.15, 0.45);
  return (
    <svg width={size} height={size} viewBox="0 0 70 70" style={{ position: 'absolute', left: x, top: y, transform: flip ? 'scaleX(-1)' : undefined }}>
      {[[10, 60, 4, 34], [30, 54, 30, 22], [50, 60, 62, 38]].map(([x1, y1, x2, y2], i) => (
        <line key={i} x1={x1} y1={y1} x2={x1 + (x2 - x1) * d} y2={y1 + (y2 - y1) * d} stroke={color} strokeWidth={7} strokeLinecap="round" />
      ))}
    </svg>
  );
}

/** The teal wave the clinic's posts sit on. */
function Wave({ top, color, t, height = 140 }: { top: number; color: string; t: number; height?: number }) {
  const shift = Math.sin(t * 1.6) * 18;
  return (
    <svg width={1080} height={height} viewBox={`0 0 1080 ${height}`} style={{ position: 'absolute', left: 0, top }}>
      <path d={`M0 ${height * 0.45} C 270 ${height * 0.1 + shift}, 640 ${height * 0.85 - shift}, 1080 ${height * 0.3} L1080 ${height} L0 ${height} Z`} fill={color} />
    </svg>
  );
}

function Logo({ theme, x, y, scale = 1, light = false }: { theme: BrandTheme; x: number; y: number; scale?: number; light?: boolean }) {
  if (!theme.logo) return null;
  const color = light ? theme.onDark : theme.deep;
  return (
    <div style={{ position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'center', gap: 12 * scale, transform: `scale(${scale})`, transformOrigin: 'left top' }}>
      {theme.avatar ? <Img src={theme.avatar} style={{ width: 92, height: 92, borderRadius: 46, border: `4px solid ${theme.card}` }} />
        : theme.logo.image ? <Img src={theme.logo.image} style={{ height: 70 }} /> : <BrandMark theme={theme} size={66} color={color} stroke={4.5} />}
      <div style={{ color, display: 'grid', lineHeight: 1, fontFamily: theme.display }}>
        {theme.logo.above && <span style={{ fontSize: 18, fontWeight: 600, letterSpacing: 1 }}>{theme.logo.above}</span>}
        <span style={{ fontSize: 38, fontWeight: 800 }}>{theme.logo.name}</span>
        {theme.logo.below && <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: 3 }}>{theme.logo.below}</span>}
      </div>
    </div>
  );
}

/** Headline stack, as on the clinic's post tiles: a small tag pill, a white card with the question, a teal ribbon. */
function Headline({ t, theme, tag, lines = [], ribbon, emoji }: GraphicProps & { theme: BrandTheme }) {
  const card = pop(t); const band = pop(t, 0.18); const pill = pop(t, 0.05);
  return (
    <div style={{ position: 'absolute', top: 150, left: 60, right: 60, display: 'grid', justifyItems: 'center', gap: 0, fontFamily: theme.display }}>
      {tag && <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: theme.ribbon, color: theme.onRibbon ?? theme.onDark, borderRadius: 999, padding: '8px 24px 6px 12px', fontSize: 30, fontWeight: 800, letterSpacing: 2,
        transform: `scale(${pill.toFixed(3)})`, marginBottom: 18, border: `3px solid ${theme.card}` }}>
        <div style={{ width: 44, height: 44, borderRadius: 22, background: theme.card, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><BrandMark theme={theme} size={30} color={theme.deep} stroke={6} /></div>{tag}
      </div>}
      <div style={{ position: 'relative', background: theme.card, borderRadius: 40, padding: '26px 46px 18px', boxShadow: `0 14px 0 ${theme.dark}55`, transform: `rotate(-2.5deg) scale(${(0.3 + 0.7 * card).toFixed(3)})`, opacity: Math.min(1, card * 3), textAlign: 'center' }}>
        {lines.map((line, i) => <div key={i} style={{ color: theme.deep, fontWeight: 800, fontSize: i === 0 ? 92 : 74, lineHeight: 1.08 }}>{line}</div>)}
        {emoji && <div style={{ position: 'absolute', right: -40, top: -70, fontSize: 110, transform: `rotate(14deg) scale(${pop(t, 0.3).toFixed(3)})` }}>{emoji}</div>}
      </div>
      {ribbon && <div style={{ marginTop: -14, background: theme.ribbon, color: theme.onRibbon ?? theme.onDark, borderRadius: 26, padding: '14px 40px 8px', fontWeight: 800, fontSize: 76, lineHeight: 1.05, border: `5px solid ${theme.card}`,
        boxShadow: `0 12px 0 ${theme.dark}55`, transform: `rotate(-2.5deg) translateX(${((1 - band) * 900).toFixed(1)}px)`, textAlign: 'center' }}>{ribbon}</div>}
      <Burst x={-30} y={70} color={theme.glow} t={t} flip />
      <Burst x={900} y={60} color={theme.glow} t={t} />
    </div>
  );
}

function MythFact({ t, theme, myth = '', fact = '', factAt = 1.2 }: GraphicProps & { theme: BrandTheme }) {
  const a = ease(t, 0, 0.35); const strike = ease(t, factAt - 0.35, factAt); const b = ease(t, factAt, factAt + 0.35);
  const card = (label: string, fill: string, icon: React.ReactNode, text: string, shift: number, dim = 0, line = 0): React.ReactNode => (
    <div style={{ background: theme.card, borderRadius: 34, padding: '18px 30px 22px', boxShadow: `0 14px 0 ${theme.dark}55`, display: 'grid', gap: 8,
      transform: `translateX(${shift.toFixed(1)}px) rotate(${label === 'Myth' ? -1.5 : 1.5}deg)`, opacity: 1 - dim * 0.4 }}>
      <div style={{ justifySelf: 'start', background: fill, color: theme.onDark, borderRadius: 999, padding: '4px 22px 0 10px', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: 40 }}>{icon}{label}</div>
      <div style={{ position: 'relative', fontWeight: 800, fontSize: 56, lineHeight: 1.08, color: theme.deep }}>
        {text}
        {line > 0 && <div style={{ position: 'absolute', left: -6, top: '46%', height: 9, borderRadius: 5, background: '#E5484D', width: `${(line * 104).toFixed(1)}%` }} />}
      </div>
    </div>
  );
  return (
    <div style={{ position: 'absolute', top: 110, left: 60, right: 60, display: 'grid', gap: 22, fontFamily: theme.display }}>
      <div style={{ justifySelf: 'center', display: 'flex', alignItems: 'center', gap: 10, fontWeight: 800, fontSize: 36, color: theme.deep, background: theme.card, borderRadius: 999, padding: '6px 26px 2px 26px', opacity: a, border: `3px solid ${theme.ribbon}` }}>
        Myth <span style={{ background: theme.ribbon, color: theme.onRibbon ?? theme.onDark, borderRadius: 999, padding: '0 14px', fontSize: 28 }}>vs</span> Fact
      </div>
      {card('Myth', theme.deep, <X size={40} strokeWidth={4} color="#FF6B6B" />, myth, (1 - a) * -1100, strike, strike)}
      {t >= factAt && card('Fact', theme.ribbon, <Check size={40} strokeWidth={4} color={theme.soft} />, fact, (1 - b) * 1100)}
    </div>
  );
}

function Counter({ t, theme, value = 0, from = 0, prefix = '', suffix = '', label = '', sub = '' }: GraphicProps & { theme: BrandTheme }) {
  const s = pop(t, 0, { damping: 12, stiffness: 180, mass: 0.8 }); const run = ease(t, 0.15, 1.1);
  const shown = Math.round(from + (value - from) * run);
  const r = 140; const c = 2 * Math.PI * r;
  return (
    <div style={{ position: 'absolute', top: 150, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${(0.5 + 0.5 * s).toFixed(3)})`, opacity: Math.min(1, s * 2), fontFamily: theme.display }}>
      <div style={{ position: 'relative', background: theme.deep, borderRadius: 48, padding: '34px 50px 38px', display: 'flex', alignItems: 'center', gap: 36, border: `5px solid ${theme.card}`, boxShadow: `0 14px 0 ${theme.dark}66` }}>
        <div style={{ position: 'relative', width: 2 * r + 40, height: 2 * r + 40 }}>
          <svg width={2 * r + 40} height={2 * r + 40} style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
            <circle cx={r + 20} cy={r + 20} r={r} fill="none" stroke={`${theme.glow}2E`} strokeWidth={24} />
            <circle cx={r + 20} cy={r + 20} r={r} fill="none" stroke={theme.glow} strokeWidth={24} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - run)} />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: theme.onDark, fontWeight: 800 }}>
            {/* Sized from the final text (e.g. "130+", "₹2500"), so the number always fits inside the ring. */}
            <div style={{ fontSize: Math.min(150, Math.floor(2 * r * 0.78 / (0.62 * Math.max(1, `${prefix}${Math.round(value)}${suffix}`.length)))), lineHeight: 0.9, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{prefix}{shown}{suffix}</div>
            <div style={{ fontSize: Math.min(36, Math.floor(2 * r * 0.7 / (0.78 * Math.max(1, label.length)))), letterSpacing: 3, color: theme.glow, whiteSpace: 'nowrap' }}>{label}</div>
          </div>
        </div>
        <div style={{ display: 'grid', gap: 16, maxWidth: 330 }}>
          <div style={{ width: 92, height: 92, borderRadius: 26, background: theme.ribbon, color: theme.onRibbon ?? theme.onDark, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `rotate(${(-8 + 8 * pop(t, 0.3)).toFixed(1)}deg)` }}><Calendar size={54} strokeWidth={2.6} /></div>
          <div style={{ color: theme.onDark, fontWeight: 700, fontSize: 48, lineHeight: 1.1, opacity: ease(t, 0.5, 0.9) }}>{sub}</div>
        </div>
        <Burst x={-46} y={-46} color={theme.glow} t={t} flip size={80} />
      </div>
    </div>
  );
}

function Checklist({ t, theme, title = '', items = [], itemAt }: GraphicProps & { theme: BrandTheme }) {
  const s = ease(t, 0, 0.3);
  return (
    <div style={{ position: 'absolute', top: 140, left: 70, right: 70, transform: `translateY(${((1 - s) * -80).toFixed(1)}px)`, opacity: s, fontFamily: theme.display }}>
      <div style={{ background: theme.card, borderRadius: 40, overflow: 'hidden', boxShadow: `0 14px 0 ${theme.dark}55` }}>
        <div style={{ background: theme.deep, color: theme.onDark, fontWeight: 800, fontSize: 56, padding: '18px 34px 10px', display: 'flex', alignItems: 'center', gap: 16 }}><BrandMark theme={theme} size={50} color={theme.glow} stroke={5} />{title}</div>
        <div style={{ display: 'grid', gap: 16, padding: '24px 34px 28px' }}>
          {items.map((item, i) => {
            const at = itemAt?.[i] ?? 0.35 + i * 0.45; const a = ease(t, at, at + 0.25); const tick = ease(t, at + 0.15, at + 0.4);
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 20, opacity: a, transform: `translateX(${((1 - a) * 60).toFixed(1)}px)` }}>
                <svg width={64} height={64} viewBox="0 0 70 70" style={{ flex: 'none' }}>
                  <circle cx={35} cy={35} r={33} fill={theme.ribbon} />
                  <path d="M20 36 L31 47 L51 25" fill="none" stroke="white" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={50} strokeDashoffset={50 * (1 - tick)} />
                </svg>
                <div style={{ fontWeight: 700, fontSize: 52, color: theme.deep, lineHeight: 1.05, paddingTop: 6 }}>{item}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Kept for motion.json (older reels); the speaker is no longer boxed: FFmpeg blurs the whole frame under the card. */
export const SPLIT_BOX = { x: 40, y: 942, w: 1000, h: 828, r: 44 };
/** Where the picture card sits: above the caption band (captions start ~1250), below the watermark (ends ~290). */
export const SPLIT_CARD = { x: 80, y: 340, w: 920, h: 880, r: 44 };

/**
 * Split screen ("picture card"): the speaker stays on screen but blurred and dimmed (FFmpeg does that under the
 * layer), and the picture floats over her as a big rounded card with a white rim and a soft shadow, with its title
 * on a label at the card's top-left corner. In still previews `speaker` is drawn blurred behind the card.
 */
function Split({ t, theme, speaker, picture, title = '' }: GraphicProps & { theme: BrandTheme }) {
  const s = ease(t, 0, 0.45); const c = SPLIT_CARD;
  return (
    <AbsoluteFill style={{ fontFamily: theme.display }}>
      {speaker && <Img src={speaker} style={{ position: 'absolute', inset: -60, width: 1200, height: 2040, objectFit: 'cover', filter: 'blur(30px) brightness(.55)' }} />}
      <div style={{ position: 'absolute', left: c.x, top: c.y, width: c.w, height: c.h, borderRadius: c.r, overflow: 'hidden', border: `6px solid ${theme.card}`,
        boxShadow: '0 40px 90px rgba(0,0,0,.55)', background: theme.deep, opacity: Math.min(1, s * 1.6),
        transform: `translateY(${((1 - s) * 70).toFixed(1)}px) scale(${(0.94 + 0.06 * s).toFixed(3)})` }}>
        {picture && <Img src={picture} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
      </div>
      {title && <div style={{ position: 'absolute', left: c.x, top: c.y - 48, background: theme.card, color: theme.dark, fontWeight: 800, fontSize: 44, padding: '10px 28px 4px', borderRadius: 20,
        boxShadow: '0 10px 30px rgba(0,0,0,.3)', display: 'flex', alignItems: 'center', gap: 14, maxWidth: c.w, transform: `scale(${pop(t, 0.2).toFixed(3)})`, transformOrigin: 'left center' }}>
        <span style={{ width: 16, height: 16, borderRadius: 8, background: theme.ribbon, flex: 'none', marginTop: -6 }} />{title}
      </div>}
    </AbsoluteFill>
  );
}

/** Punch box: 1-4 words slammed in on the word, on the brand ribbon with a white rim. */
function Punch({ t, theme, text = '' }: GraphicProps & { theme: BrandTheme }) {
  const f = t * FPS; const s = spring({ frame: f, fps: FPS, config: { damping: 10, stiffness: 260, mass: 0.7 } });
  const shake = f < 10 ? Math.sin(f * 2.4) * (10 - f) * 0.9 : 0;
  return (
    <div style={{ position: 'absolute', top: 300, left: 60, right: 60, display: 'flex', justifyContent: 'center', opacity: Math.min(1, s * 2) }}>
      <div style={{ position: 'relative', background: theme.ribbon, color: theme.onRibbon ?? theme.onDark, fontFamily: theme.display, fontWeight: 800, fontSize: text.length > 16 ? 70 : 92, lineHeight: 1.05, textAlign: 'center',
        padding: '18px 40px 8px', borderRadius: 26, border: `6px solid ${theme.card}`, boxShadow: `0 14px 0 ${theme.dark}66`, transform: `translateX(${shake.toFixed(1)}px) rotate(-2.5deg) scale(${(1.6 - 0.6 * s).toFixed(3)})` }}>
        {text}
        <Burst x={-62} y={-50} color={theme.glow} t={t} flip size={64} />
      </div>
    </div>
  );
}

/** Brand watermark: the clinic's avatar badge with its name, small, top left. */
function Watermark({ t, theme }: GraphicProps & { theme: BrandTheme }) {
  const s = ease(t, 0, 0.3);
  return (
    <div style={{ position: 'absolute', left: 36, top: 170, display: 'flex', alignItems: 'center', opacity: 0.96 * s, transform: `translateX(${((1 - s) * -40).toFixed(1)}px)`, fontFamily: theme.display }}>
      {theme.avatar ? <Img src={theme.avatar} style={{ width: 118, height: 118, borderRadius: 59, border: `5px solid ${theme.card}`, position: 'relative', zIndex: 1, boxShadow: `0 6px 0 ${theme.dark}55` }} />
        : <div style={{ width: 118, height: 118, borderRadius: 59, background: theme.deep, border: `5px solid ${theme.card}`, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', zIndex: 1 }}><BrandMark theme={theme} size={64} color={theme.onDark} /></div>}
      {theme.logo && <div style={{ marginLeft: -24, background: theme.deep, color: theme.onDark, borderRadius: '0 22px 22px 0', padding: '8px 22px 4px 36px', display: 'grid', lineHeight: 1 }}>
        {theme.logo.above && <span style={{ fontSize: 20, fontWeight: 600, color: theme.soft }}>{theme.logo.above}</span>}
        <span style={{ fontSize: 34, fontWeight: 800 }}>{theme.logo.name}</span>
      </div>}
    </div>
  );
}

/** Small line icons for the doctor's name strip. */
function StripIcon({ icon, color }: { icon?: string; color: string }) {
  const p = { fill: 'none', stroke: color, strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (icon === 'none') return null;
  return (
    <svg width={64} height={64} viewBox="0 0 32 32" style={{ flex: 'none' }}>
      {icon === 'tooth' ? <path {...p} d="M10 5c-3 0-5 2.5-5 6 0 3 1.5 5 2.3 8.5.8 3.5 1.2 7.5 3.2 7.5 2.4 0 2-6 5.5-6s3.1 6 5.5 6c2 0 2.4-4 3.2-7.5C25.5 16 27 14 27 11c0-3.5-2-6-5-6-2.5 0-3.6 1.6-6 1.6S12.5 5 10 5z" />
        : icon === 'spine' ? <g {...p}><rect x="12" y="3" width="8" height="4.4" rx="2" /><rect x="11.4" y="9.6" width="9.2" height="4.4" rx="2" /><rect x="11" y="16.2" width="10" height="4.4" rx="2" /><rect x="11.4" y="22.8" width="9.2" height="4.4" rx="2" /></g>
        : icon === 'leaf' ? <g {...p}><path d="M6 26C6 13 14 6 27 5c0 13-7 21-21 21z" /><path d="M6 26 19 13" /></g>
        : <g {...p}><path d="M2.5 16S8 7 16 7s13.5 9 13.5 9S24 25 16 25 2.5 16 2.5 16z" /><circle cx="16" cy="16" r="4.6" /></g>}
    </svg>
  );
}

/**
 * Doctor's name strip (owner, 2026-12-19, replaces the top-left badge): a frosted-glass card at the bottom left with a
 * glowing accent bar, a line icon, the name with degrees (serif), the designation (spaced capitals in the glow colour)
 * and the clinic with its place. It slides in from the left once, the first time her face talks.
 */
function DoctorName({ t, theme, name = '', role, clinic, icon, placement }: GraphicProps & { theme: BrandTheme }) {
  const s = ease(t, 0, 0.55); const text = ease(t, 0.18, 0.75);
  // AI reels' split face beats: compact, at the very top above her head (her subtitle can wrap to two lines, so the
  // gap between it and the picture card is not safe).
  const split = placement === 'split';
  const size = name.length > 24 ? 50 : name.length > 18 ? 54 : 60;
  return (
    <div style={{ position: 'absolute', left: 54, top: split ? 40 : 1330, maxWidth: 972, opacity: Math.min(1, s * 1.4), transformOrigin: 'left top', transform: `translateX(${((1 - s) * -70).toFixed(1)}px)${split ? ' scale(0.8)' : ''}` }}>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 26, padding: '26px 44px 26px 34px', borderRadius: 30, overflow: 'hidden',
        background: 'linear-gradient(115deg, rgba(16,22,24,.74), rgba(26,34,36,.58) 60%, rgba(255,255,255,.16))', backdropFilter: 'blur(18px)',
        border: '1.5px solid rgba(255,255,255,.28)', boxShadow: '0 18px 50px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.25)' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 9, background: theme.ribbon, boxShadow: `0 0 18px ${theme.ribbon}` }} />
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(100deg, transparent ${(20 + 70 * s).toFixed(0)}%, rgba(255,255,255,.10) ${(30 + 70 * s).toFixed(0)}%, transparent ${(42 + 70 * s).toFixed(0)}%)` }} />
        {icon !== 'none' && <><StripIcon icon={icon} color={theme.glow} /><div style={{ width: 2, alignSelf: 'stretch', margin: '6px 0', background: 'rgba(255,255,255,.35)' }} /></>}
        <div style={{ display: 'grid', gap: 6, opacity: text, transform: `translateY(${((1 - text) * 10).toFixed(1)}px)` }}>
          <div style={{ fontFamily: "'VC Playfair', serif", fontWeight: 700, fontSize: size, lineHeight: 1.08, color: '#FFFFFF', whiteSpace: 'nowrap' }}>{name}</div>
          {role && <div style={{ fontFamily: "'VC Montserrat', sans-serif", fontWeight: 700, fontSize: 29, letterSpacing: 4.5, lineHeight: 1.2, color: theme.glow, whiteSpace: 'nowrap' }}>{role.toUpperCase()}</div>}
          {clinic && <div style={{ fontFamily: "'VC Montserrat', sans-serif", fontWeight: 500, fontSize: 31, lineHeight: 1.25, color: 'rgba(255,255,255,.86)', whiteSpace: 'nowrap' }}>{clinic}</div>}
        </div>
      </div>
    </div>
  );
}

/** Comment call-to-action: the clinic's logo comments the keyword, a heart pops, the line sits on a ribbon. */
function Comment({ t, theme, keyword = '', line = '', placement }: GraphicProps & { theme: BrandTheme }) {
  const s = pop(t); const bottom = placement === 'bottom'; const typed = Math.round(keyword.length * ease(t, 0.35, 0.35 + 0.08 * keyword.length));
  const heart = pop(t, 0.4 + 0.08 * keyword.length + 0.2);
  return (
    <div style={{ position: 'absolute', ...(bottom ? { top: 1460 } : { top: 210 }), left: 60, right: 60, display: 'grid', gap: 0, justifyItems: 'center', transformOrigin: bottom ? 'top center' : undefined, transform: `scale(${((0.4 + 0.6 * s) * (bottom ? 0.82 : 1)).toFixed(3)})`, opacity: Math.min(1, s * 2), fontFamily: theme.display }}>
      <div style={{ width: '100%', background: theme.card, borderRadius: 36, padding: '24px 30px', display: 'flex', alignItems: 'center', gap: 22, boxShadow: `0 14px 0 ${theme.dark}55` }}>
        <div style={{ width: 96, height: 96, borderRadius: 48, background: theme.deep, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', border: `4px solid ${theme.glow}` }}><BrandMark theme={theme} size={56} color={theme.onDark} stroke={5} /></div>
        <div style={{ flex: 1, display: 'grid' }}>
          <div style={{ fontWeight: 600, fontSize: 32, color: `${theme.deep}99` }}>you · now</div>
          <div style={{ fontWeight: 800, fontSize: 80, color: theme.deep, letterSpacing: 2, lineHeight: 1 }}>{keyword.slice(0, typed)}<span style={{ opacity: t < 0.6 + 0.08 * keyword.length && Math.floor(t * 3) % 2 === 0 ? 1 : 0, color: theme.ribbon }}>|</span></div>
        </div>
        <Heart size={70} strokeWidth={2.6} color="#E5484D" fill={heart > 0.5 ? '#E5484D' : 'none'} style={{ transform: `scale(${(0.6 + 0.6 * heart).toFixed(3)})` }} />
      </div>
      {line && <div style={{ marginTop: -10, background: theme.ribbon, color: theme.onRibbon ?? theme.onDark, borderRadius: 24, padding: '14px 34px 6px', fontWeight: 800, fontSize: 56, border: `5px solid ${theme.card}`, transform: `rotate(-2deg) scale(${pop(t, 0.5).toFixed(3)})`, textAlign: 'center' }}>{line}</div>}
      {!bottom && <div style={{ fontSize: 110, marginTop: 10, transform: `translateY(${(Math.sin(t * 8) * 14 * Math.max(0, 1 - t / 2.2)).toFixed(1)}px)` }}>👇</div>}
    </div>
  );
}

/* ---------- Hybrid-reel graphics (owner, 2026-12-02), after the editing in top creator reels: big kinetic words,
   charts that draw themselves, a thought bubble filling word by word, app tiles with a cross or tick, focus brackets
   on a picture, an italic serif statement line and numbered step cards. All in the brand's colours. ---------- */
const at = (list: number[] | undefined, i: number, step = 0.28) => list?.[i] ?? 0.1 + i * step;

/** 2-4 huge words stacked, each slamming in on its word; the strong word sits inverted on a card. Mid-frame. */
function Kinetic({ t, theme, words = [], wordAt, strong = -1 }: GraphicProps & { theme: BrandTheme }) {
  const size = Math.max(...words.map((w) => w.length)) > 9 ? 118 : 150;
  return (
    <div style={{ position: 'absolute', top: 1090, left: 70, right: 70, display: 'grid', justifyItems: 'start', gap: 6, fontFamily: theme.display, transform: 'rotate(-3deg)' }}>
      {words.map((word, i) => {
        const w0 = at(wordAt, i); if (t < w0) return null;
        const f = (t - w0) * FPS; const s = spring({ frame: f, fps: FPS, config: { damping: 11, stiffness: 240, mass: 0.6 } });
        const inv = i === strong;
        return (
          <div key={i} style={{ fontWeight: 800, fontSize: size, lineHeight: 1.0, padding: '10px 26px 0', borderRadius: 14, marginLeft: (i % 2) * 60,
            background: inv ? theme.card : 'rgba(11,11,12,0.72)', color: inv ? theme.deep : theme.onDark,
            textShadow: inv ? 'none' : '0 6px 30px rgba(0,0,0,.75), 0 2px 4px rgba(0,0,0,.6)', boxShadow: inv ? `0 14px 0 ${theme.dark}88` : 'none',
            transform: `scale(${(1.7 - 0.7 * s).toFixed(3)})`, transformOrigin: 'left center', opacity: Math.min(1, s * 2.5) }}>{word}</div>
        );
      })}
    </div>
  );
}

/** A small bar chart: bars grow one by one, value pills pop, then an arrow with the change (delta). Top zone. */
function Bars({ t, theme, title = '', bars = [], delta = '' }: GraphicProps & { theme: BrandTheme }) {
  const box = ease(t, 0, 0.3); const max = Math.max(1, ...bars.map((b) => b.value)); const H = 330; const n = bars.length;
  const bw = Math.min(190, 640 / Math.max(1, n)); const gap = (800 - bw * n) / Math.max(1, n + 1);
  const last = 0.35 + (n - 1) * 0.45 + 0.55; const arrow = ease(t, last, last + 0.45);
  const top = (i: number) => H - (bars[i].value / max) * H;
  const x = (i: number) => gap + i * (bw + gap) + bw / 2;
  return (
    <div style={{ position: 'absolute', top: 150, left: 70, right: 70, opacity: box, transform: `translateY(${((1 - box) * -60).toFixed(1)}px)`, fontFamily: theme.display }}>
      <div style={{ background: 'rgba(11,11,12,0.92)', border: `3px solid ${theme.card}`, borderRadius: 40, padding: '26px 40px 18px', boxShadow: '0 30px 80px rgba(0,0,0,.5)' }}>
        <div style={{ color: theme.onDark, fontWeight: 800, fontSize: 52, display: 'flex', alignItems: 'center', gap: 14 }}><BrandMark theme={theme} size={44} color={theme.glow} />{title}</div>
        <svg width={800} height={H + (delta ? 250 : 130)} viewBox={`0 ${delta ? -180 : -60} 800 ${H + (delta ? 250 : 130)}`} style={{ display: 'block', marginTop: 10 }}>
          {[0.25, 0.5, 0.75].map((g) => <line key={g} x1={0} x2={800} y1={H * g} y2={H * g} stroke={`${theme.onDark}22`} strokeDasharray="6 10" strokeWidth={2} />)}
          <line x1={0} x2={800} y1={H} y2={H} stroke={`${theme.onDark}66`} strokeWidth={3} />
          {bars.map((b, i) => {
            const g = ease(t, 0.35 + i * 0.45, 0.35 + i * 0.45 + 0.5); const y = H - (H - top(i)) * g; const strong = i === n - 1;
            const pill = pop(t, 0.35 + i * 0.45 + 0.45);
            return (
              <g key={i}>
                <rect x={x(i) - bw / 2} y={y} width={bw} height={H - y} rx={14} fill={strong ? theme.card : '#6B6B70'} />
                <g transform={`translate(${x(i)} ${y - 34}) scale(${pill.toFixed(3)})`}>
                  <rect x={-90} y={-30} width={180} height={52} rx={26} fill={strong ? theme.card : 'rgba(255,255,255,.14)'} stroke={theme.card} strokeWidth={2} />
                  <text x={0} y={10} textAnchor="middle" fontSize={36} fontWeight={800} fill={strong ? theme.deep : theme.onDark}>{b.shown}</text>
                </g>
                <text x={x(i)} y={H + 54} textAnchor="middle" fontSize={40} fontWeight={800} fill={theme.onDark}>{b.label}</text>
              </g>
            );
          })}
          {delta && n >= 2 && arrow > 0 && (() => {
            const x1 = x(0) + bw / 2 + 6; const y1 = top(0) - 40; const x2 = x(n - 1) - bw / 2 - 6; const y2 = top(n - 1) - 70; const mx = (x1 + x2) / 2; const my = Math.max(-140, Math.min(y1, y2) - 60);
            const len = 900;
            return (
              <g>
                <path d={`M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`} fill="none" stroke={theme.card} strokeWidth={6} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - arrow)} />
                {arrow > 0.95 && <path d={`M${x2 - 22} ${y2 - 18} L${x2} ${y2} L${x2 - 26} ${y2 + 8}`} fill="none" stroke={theme.card} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />}
                <g transform={`translate(${mx} ${my - 6}) scale(${pop(t, last + 0.35).toFixed(3)})`}>
                  <rect x={-95} y={-40} width={190} height={64} rx={18} fill={theme.card} />
                  <text x={0} y={8} textAnchor="middle" fontSize={42} fontWeight={800} fill={theme.deep}>{delta}</text>
                </g>
              </g>
            );
          })()}
        </svg>
      </div>
    </div>
  );
}

/** Thought bubble whose words appear as they are said (the last word bold). Top zone, over the face or a picture. */
function Bubble({ t, theme, words = [], wordAt, strong = -1 }: GraphicProps & { theme: BrandTheme }) {
  const s = pop(t, 0, { damping: 13, stiffness: 200, mass: 0.7 });
  return (
    <div style={{ position: 'absolute', top: 170, left: 90, right: 90, display: 'grid', justifyItems: 'center', fontFamily: theme.display, transform: `scale(${(0.5 + 0.5 * s).toFixed(3)})`, transformOrigin: '30% 100%', opacity: Math.min(1, s * 2) }}>
      <div style={{ background: theme.card, borderRadius: 60, padding: '40px 50px 30px', minHeight: 160, width: '100%', boxSizing: 'border-box', boxShadow: '0 30px 70px rgba(0,0,0,.45)', display: 'flex', flexWrap: 'wrap', gap: '4px 18px', alignItems: 'baseline' }}>
        {words.map((word, i) => {
          const w0 = at(wordAt, i, 0.22); const a = ease(t, w0, w0 + 0.18);
          return <span key={i} style={{ fontSize: i === strong ? 84 : 66, fontWeight: 800, color: i === strong ? theme.deep : `${theme.deep}B3`, opacity: a, transform: `translateY(${((1 - a) * 18).toFixed(1)}px)`, display: 'inline-block', lineHeight: 1.1 }}>{word}</span>;
        })}
      </div>
      <div style={{ justifySelf: 'start', marginLeft: 120, marginTop: 14, width: 50, height: 50, borderRadius: 25, background: theme.card }} />
      <div style={{ justifySelf: 'start', marginLeft: 90, marginTop: 8, width: 26, height: 26, borderRadius: 13, background: theme.card }} />
    </div>
  );
}

/**
 * A real viewer comment as Instagram's "reply to comment" card (owner, 2026-12-15, mock-up approved): white card, plain
 * avatar, a neutral label and the comment's exact words. NEVER the commenter's name or photo. Pops in, holds, slides up.
 */
function ViewerComment({ t, text = '', label = "Reply to a viewer's comment" }: GraphicProps & { theme: BrandTheme }) {
  const s = pop(t, 0, { damping: 12, stiffness: 220, mass: 0.6 });
  const size = text.length > 90 ? 44 : text.length > 50 ? 50 : 56;
  return (
    <div style={{ position: 'absolute', top: 250, left: 70, right: 130, transform: `scale(${(0.6 + 0.4 * s).toFixed(3)}) rotate(-1.5deg)`, transformOrigin: '20% 100%', opacity: Math.min(1, s * 2),
      fontFamily: "'VC Jakarta', 'VC Anek', sans-serif" }}>
      <div style={{ position: 'relative', background: '#FFFFFF', borderRadius: 44, padding: '30px 36px 34px', boxShadow: '0 26px 70px rgba(0,0,0,.32)' }}>
        <svg width={40} height={40} viewBox="0 0 24 24" fill="none" stroke="#737373" strokeWidth={2} style={{ position: 'absolute', right: 30, top: 30 }}>
          <path d="M12 21s-7-4.4-9.3-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.3 6C19 16.6 12 21 12 21z" />
        </svg>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 14 }}>
          <svg width={66} height={66} viewBox="0 0 66 66"><circle cx={33} cy={33} r={33} fill="#DFE3E8" /><circle cx={33} cy={26} r={12} fill="#AAB2BD" /><path d="M11 58c4-12 13-17 22-17s18 5 22 17" fill="#AAB2BD" /></svg>
          <div style={{ fontSize: 32, fontWeight: 600, color: '#737373' }}>{label}</div>
        </div>
        <div style={{ fontSize: size, fontWeight: 700, color: '#111111', lineHeight: 1.28, paddingRight: 30 }}>{text}</div>
        <div style={{ position: 'absolute', left: 76, bottom: -20, width: 44, height: 44, background: '#FFFFFF', transform: 'rotate(45deg)', borderRadius: 8 }} />
      </div>
    </div>
  );
}

/** App-style tiles that pop in one by one, then get a cross (old way) or a tick (new way). Top zone. */
function Icons({ t, theme, title = '', icons = [] }: GraphicProps & { theme: BrandTheme }) {
  return (
    <div style={{ position: 'absolute', top: 190, left: 40, right: 40, display: 'grid', justifyItems: 'center', gap: 26, fontFamily: theme.display }}>
      {title && <div style={{ color: theme.onDark, fontWeight: 800, fontSize: 56, textShadow: '0 4px 20px rgba(0,0,0,.7)', opacity: ease(t, 0, 0.25) }}>{title}</div>}
      <div style={{ display: 'flex', gap: 46, justifyContent: 'center' }}>
        {icons.map((icon, i) => {
          const s = pop(t, 0.15 + i * 0.4); const m = ease(t, 0.15 + i * 0.4 + 0.45, 0.15 + i * 0.4 + 0.75);
          return (
            <div key={i} style={{ display: 'grid', justifyItems: 'center', gap: 14, transform: `scale(${s.toFixed(3)})` }}>
              <div style={{ position: 'relative', width: 210, height: 210, borderRadius: 52, background: theme.card, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 22px 50px rgba(0,0,0,.5)', fontSize: 120 }}>
                <span style={{ opacity: icon.mark === 'x' ? 1 - 0.45 * m : 1 }}>{icon.emoji}</span>
                {icon.mark === 'x' && <svg width={210} height={210} viewBox="0 0 210 210" style={{ position: 'absolute', inset: 0 }}>
                  <path d="M40 40 L170 170" stroke="#E5484D" strokeWidth={20} strokeLinecap="round" strokeDasharray={190} strokeDashoffset={190 * (1 - Math.min(1, m * 2))} />
                  <path d="M170 40 L40 170" stroke="#E5484D" strokeWidth={20} strokeLinecap="round" strokeDasharray={190} strokeDashoffset={190 * (1 - Math.max(0, m * 2 - 1))} />
                </svg>}
                {icon.mark === 'check' && <div style={{ position: 'absolute', right: -18, top: -18, width: 78, height: 78, borderRadius: 39, background: theme.deep, border: `5px solid ${theme.card}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${m.toFixed(3)})` }}><Check size={46} strokeWidth={4} color={theme.onDark} /></div>}
              </div>
              <div style={{ color: theme.onDark, fontWeight: 800, fontSize: 40, textShadow: '0 3px 14px rgba(0,0,0,.8)' }}>{icon.label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Corner brackets closing in on the middle of a picture, with a label pill and a hand-drawn arrow. */
function Focus({ t, theme, label = '' }: GraphicProps & { theme: BrandTheme }) {
  const c = ease(t, 0, 0.45); const pad = 140 * (1 - c); const L = 70; const box = { x: 230 - pad, y: 620 - pad, w: 620 + 2 * pad, h: 560 + 2 * pad };
  const corner = (cx: number, cy: number, dx: number, dy: number) => <path d={`M${cx} ${cy + dy * L} L${cx} ${cy} L${cx + dx * L} ${cy}`} fill="none" stroke={theme.card} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />;
  const arrow = ease(t, 0.4, 0.8);
  return (
    <AbsoluteFill style={{ fontFamily: theme.display, opacity: Math.min(1, c * 2) }}>
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        {corner(box.x, box.y, 1, 1)}{corner(box.x + box.w, box.y, -1, 1)}{corner(box.x, box.y + box.h, 1, -1)}{corner(box.x + box.w, box.y + box.h, -1, -1)}
        <path d="M640 470 C 700 520, 690 570, 640 600" fill="none" stroke={theme.card} strokeWidth={6} strokeLinecap="round" strokeDasharray="4 14" strokeDashoffset={0} opacity={arrow} />
      </svg>
      <div style={{ position: 'absolute', top: 380, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
        <div style={{ background: theme.card, color: theme.deep, fontWeight: 800, fontSize: 50, padding: '14px 34px 6px', borderRadius: 18, boxShadow: '0 16px 40px rgba(0,0,0,.45)', transform: `scale(${pop(t, 0.25).toFixed(3)})` }}>{label}</div>
      </div>
    </AbsoluteFill>
  );
}

/** One key sentence in an elegant italic serif, words rising in as said (shown instead of the captions). Mid-frame. */
function Statement({ t, theme, words = [], wordAt, sub = '' }: GraphicProps & { theme: BrandTheme }) {
  // Long lines shrink and Malayalam gets room between lines (owner, 2026-12-03: a 4-line statement ran into its own label).
  const chars = words.join(' ').length; const size = chars > 40 ? 58 : chars > 28 ? 68 : 84;
  const malayalam = words.some((word) => /[\u0D00-\u0D7F]/.test(word));
  return (
    <div style={{ position: 'absolute', top: 1060, left: 80, right: 80, textAlign: 'center' }}>
      <div style={{ fontFamily: SERIF_STACK, fontStyle: 'italic', fontSize: size, lineHeight: malayalam ? 1.42 : 1.15, color: theme.onDark, textShadow: '0 4px 30px rgba(0,0,0,.85), 0 1px 3px rgba(0,0,0,.6)' }}>
        {words.map((word, i) => { const w0 = at(wordAt, i, 0.2); const a = ease(t, w0, w0 + 0.25); return <span key={i} style={{ display: 'inline-block', opacity: a, transform: `translateY(${((1 - a) * 26).toFixed(1)}px)`, marginRight: 22 }}>{word}</span>; })}
      </div>
      {sub && <div style={{ fontFamily: theme.display, fontWeight: 700, fontSize: 36, letterSpacing: 2, color: `${theme.onDark}CC`, marginTop: 22, opacity: ease(t, 0.6, 0.9) }}>{sub}</div>}
    </div>
  );
}

/** Numbered step cards stacking in as each step is said. Top zone. */
function Steps({ t, theme, title = '', items = [], itemAt }: GraphicProps & { theme: BrandTheme }) {
  return (
    <div style={{ position: 'absolute', top: 150, left: 70, right: 70, display: 'grid', gap: 18, fontFamily: theme.display }}>
      {title && <div style={{ color: theme.onDark, fontWeight: 800, fontSize: 54, textShadow: '0 4px 20px rgba(0,0,0,.7)', opacity: ease(t, 0, 0.25), display: 'flex', alignItems: 'center', gap: 14 }}><BrandMark theme={theme} size={46} color={theme.glow} />{title}</div>}
      {items.map((item, i) => {
        const w0 = itemAt?.[i] ?? 0.3 + i * 0.5; const a = ease(t, w0, w0 + 0.3);
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 24, background: theme.card, borderRadius: 30, padding: '18px 28px 14px', boxShadow: '0 16px 40px rgba(0,0,0,.45)',
            opacity: a, transform: `translateX(${((1 - a) * (i % 2 ? 140 : -140)).toFixed(1)}px) rotate(${i % 2 ? 0.8 : -0.8}deg)` }}>
            <div style={{ width: 74, height: 74, borderRadius: 37, background: theme.deep, color: theme.onDark, fontWeight: 800, fontSize: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none', paddingTop: 6 }}>{i + 1}</div>
            <div style={{ fontWeight: 800, fontSize: 52, color: theme.deep, lineHeight: 1.05, paddingTop: 6 }}>{item}</div>
          </div>
        );
      })}
    </div>
  );
}

function Graphic(p: GraphicProps & { theme: BrandTheme }) {
  switch (p.kind) {
    case 'headline': return <Headline {...p} />;
    case 'mythfact': return <MythFact {...p} />;
    case 'counter': return <Counter {...p} />;
    case 'checklist': return <Checklist {...p} />;
    case 'comment': return <Comment {...p} />;
    case 'punch': return <Punch {...p} />;
    case 'watermark': return <Watermark {...p} />;
    case 'doctor': return <DoctorName {...p} />;
    case 'kinetic': return <Kinetic {...p} />;
    case 'bars': return <Bars {...p} />;
    case 'bubble': return <Bubble {...p} />;
    case 'icons': return <Icons {...p} />;
    case 'focus': return <Focus {...p} />;
    case 'statement': return <Statement {...p} />;
    case 'steps': return <Steps {...p} />;
    case 'viewer': return <ViewerComment {...p} />;
    default: return <Split {...p} />;
  }
}

export const GraphicStill: React.FC<GraphicProps & { background?: string }> = (props) => {
  const ready = useBrandFonts();
  if (!ready) return null;
  const theme = props.theme ?? SMILE_CRAFT;
  return (
    <AbsoluteFill>
      {props.background && props.kind !== 'split' && <Img src={props.background} style={{ width: 1080, height: 1920 }} />}
      <Graphic {...props} theme={theme} />
    </AbsoluteFill>
  );
};

/** One timed graphic on the reel. Times are seconds on the edited reel. */
export type ReelGraphic = Omit<GraphicProps, 't' | 'theme'> & { start: number; end: number };
export const GRAPHIC_OUT = 0.2;

/**
 * The whole motion layer of a reel, "states" mode: frame N shows the reel at frameTimes[N] (the server draws each
 * distinct look once). Graphics scale/fade out over their last GRAPHIC_OUT seconds.
 */
export const ReelGraphics: React.FC<{ graphics: ReelGraphic[]; frameTimes: number[]; theme: BrandTheme }> = ({ graphics, frameTimes, theme }) => {
  const ready = useBrandFonts();
  const frame = useCurrentFrame();
  if (!ready) return null;
  const time = frameTimes[frame] ?? -1;
  return (
    <AbsoluteFill>
      {graphics.filter((g) => time >= g.start && time < g.end).map((g, i) => {
        const out = interpolate(time, [g.end - GRAPHIC_OUT, g.end], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        return <AbsoluteFill key={i} style={{ opacity: out, transform: g.kind === 'split' || g.kind === 'watermark' || g.kind === 'doctor' ? undefined : `scale(${(0.92 + 0.08 * out).toFixed(3)})` }}><Graphic {...g} t={time - g.start} theme={theme} /></AbsoluteFill>;
      })}
    </AbsoluteFill>
  );
};
