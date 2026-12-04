/** Cut-away switches for camera reels (see server/cutaways.ts); kept apart so accounts code can read them without the video code. */
export type CutawaySwitches = { pixar: { on: boolean; share: number }; stick: { on: boolean; maxScenes: number } };
/** Owner's ask: about 40% of the reel in Pixar clips, with a stick scene or two. */
export const DEFAULT_CUTAWAYS: CutawaySwitches = { pixar: { on: true, share: 0.4 }, stick: { on: true, maxScenes: 2 } };

const num = (value: unknown, fallback: number, min: number, max: number) => {
  const n = Number(value); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
export function cutawaySwitchesFrom(input: unknown): CutawaySwitches | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const raw = input as { pixar?: Record<string, unknown>; stick?: Record<string, unknown> };
  const d = DEFAULT_CUTAWAYS; const p = raw.pixar ?? {}; const s = raw.stick ?? {};
  const switches: CutawaySwitches = {
    pixar: { on: p.on !== undefined ? Boolean(p.on) : d.pixar.on, share: Math.round(num(p.share, d.pixar.share, 0.1, 0.7) * 100) / 100 },
    stick: { on: s.on !== undefined ? Boolean(s.on) : d.stick.on, maxScenes: Math.round(num(s.maxScenes, d.stick.maxScenes, 1, 4)) },
  };
  return switches.pixar.on || switches.stick.on ? switches : undefined;
}

