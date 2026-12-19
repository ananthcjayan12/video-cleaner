import { useEffect, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';

// Fonts ship with the templates so every machine renders the same glyphs.
// Latin falls through to Montserrat; Malayalam code points fall through to Noto Sans Malayalam.
const FONTS: Array<{ family: string; file: string; weight: string }> = [
  { family: 'VC Montserrat', file: 'fonts/Montserrat-VF.ttf', weight: '100 900' },
  { family: 'VC Malayalam Black', file: 'fonts/NotoSansMalayalam-Black.ttf', weight: '100 900' },
  { family: 'VC Malayalam Bold', file: 'fonts/NotoSansMalayalam-Bold.ttf', weight: '100 900' },
  { family: 'VC Jakarta', file: 'fonts/PlusJakartaSans-VF.ttf', weight: '200 800' },
  { family: 'VC Anek', file: 'fonts/AnekMalayalam-VF.ttf', weight: '100 800' },
  { family: 'VC Mono', file: 'fonts/NotoSansMono-ExtraBold.ttf', weight: '800' },
  // Niche packs: physio uses Montserrat (above), nutrition Poppins, optometry Sora.
  { family: 'VC Poppins', file: 'fonts/Poppins-Bold.ttf', weight: '700' },
  { family: 'VC Poppins', file: 'fonts/Poppins-ExtraBold.ttf', weight: '800' },
  { family: 'VC Sora', file: 'fonts/Sora-VF.ttf', weight: '100 800' },
  // Clinic brand themes (Graphics.tsx): rounded heavy Malayalam + Latin, and a script face for taglines.
  { family: 'VC Baloo Chettan', file: 'fonts/BalooChettan2.ttf', weight: '400 800' },
  { family: 'VC Dancing Script', file: 'fonts/DancingScript.ttf', weight: '400 700' },
  // Statement lines in hybrid reels (elegant italic serif, as in editorial creator reels); Malayalam falls to Noto Serif Malayalam.
  { family: 'VC Serif Italic', file: 'fonts/NotoSerifDisplay-Italic.ttf', weight: '100 900' },
  { family: 'VC Serif Malayalam', file: 'fonts/NotoSerifMalayalam-Medium.ttf', weight: '100 900' },
  // Doctor name strip (lower-third): Playfair Display for the name.
  { family: 'VC Playfair', file: 'fonts/PlayfairDisplay-VF.ttf', weight: '400 900' },
];
export const SERIF_STACK = "'VC Serif Italic', 'VC Serif Malayalam', serif";

export const HEAVY_STACK = "'VC Montserrat', 'VC Malayalam Black', sans-serif";
export const BOLD_STACK = "'VC Montserrat', 'VC Malayalam Bold', sans-serif";
// Modern pairing: Plus Jakarta Sans for English, Anek Malayalam for Malayalam (Jakarta has no Malayalam glyphs, so they fall through).
export const MODERN_STACK = "'VC Jakarta', 'VC Anek', sans-serif";
/** Font stack for a niche pack's font (Malayalam still falls through to Anek). Unknown fonts get the default. */
export function packStack(font?: string) {
  return font && /^VC [A-Za-z ]+$/.test(font) ? `'${font}', 'VC Anek', sans-serif` : MODERN_STACK;
}
export const MONO_STACK = "'VC Mono', 'VC Anek', monospace";

let ready: Promise<void> | null = null;
let isReady = false;
function loadFonts() {
  if (!ready) {
    const handle = delayRender('Loading caption fonts');
    ready = Promise.all(FONTS.map(async ({ family, file, weight }) => {
      const face = new FontFace(family, `url(${staticFile(file)})`, { weight });
      await face.load();
      document.fonts.add(face);
    })).then(() => {
      // A missing font would silently show tofu boxes; fail the render instead.
      for (const { family } of FONTS) if (!document.fonts.check(`700 40px '${family}'`)) throw new Error(`Font ${family} did not load`);
      isReady = true;
      continueRender(handle);
    });
  }
  return ready;
}

/** True once the bundled fonts are loaded; components render nothing until then so measurements are real. */
export function useBrandFonts() {
  const [loaded, setLoaded] = useState(isReady);
  useEffect(() => { if (!loaded) loadFonts().then(() => setLoaded(true)); }, [loaded]);
  if (!isReady && typeof document !== 'undefined') loadFonts();
  return loaded;
}

let canvas: HTMLCanvasElement | null = null;
/** Pixel width of text drawn with the given CSS font (uses the same fallback chain as the page). */
export function measure(text: string, font: string) {
  canvas ??= document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  ctx.font = font;
  return ctx.measureText(text).width;
}
