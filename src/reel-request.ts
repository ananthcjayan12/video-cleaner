/**
 * What goes into a "my face + my voice" reel: the defaults and the request sent to api.startHybrid.
 *
 * This lives in one place so the old Stick Studio and the redesigned phone screens (docs/redesign-2026-12/v2) send
 * exactly the same thing. A new screen must never change how a reel is made (owner, 2026-12-10).
 * src/reel-request.test.ts pins the output.
 */
export type FaceLength = 'shortest' | 'short';
export type CardMix = 'few' | 'half' | 'many';

/** How the pictures are shown (owner, 2026-12-10): full screen, or a card floating over the blurred talking video. */
export const CARD_MIX: Record<CardMix, { share: number; label: string }> = {
  few: { share: 0.25, label: 'Mostly full screen' }, half: { share: 0.5, label: 'Half and half' }, many: { share: 0.75, label: 'Mostly cards' },
};

/** How long each AI face moment lasts. Photo-first accounts get a little longer "short" moments. */
export const FACE_SECONDS: Record<FaceLength, (photoFirst: boolean) => { minSec: number; maxSec: number }> = {
  shortest: () => ({ minSec: 1.2, maxSec: 2 }),
  short: (photoFirst) => (photoFirst ? { minSec: 2, maxSec: 3.2 } : { minSec: 1.5, maxSec: 2.6 }),
};

/** The person's choices for one reel. Anything left out uses the default. */
export type ReelChoices = { faces?: number; faceLength?: FaceLength; faceSize?: FaceSize; sticks?: number; pictures?: boolean; faceBg?: boolean; cards?: CardMix; guide?: boolean };

/** Face sharpness: the AI face's render size. 480p is the default (owner, 2026-12-14: "we should be using 480 only"; 720p took ~3x the Modal time). */
export type FaceSize = 480 | 720;
export const FACE_SIZE_DEFAULT: FaceSize = 480;

/** Photo-first accounts (Pooja): realistic photos, stick scenes rare. Owner, 2026-12-11: 2 short face moments
 *  (2-3.2 s), no stick scenes, pictures half full screen and half cards, PDF auto. Others are unchanged. */
export function reelDefaults(photoFirst: boolean): { faces: number; sticks: number; faceLength: FaceLength; cards: CardMix } {
  return photoFirst ? { faces: 2, sticks: 0, faceLength: 'short', cards: 'half' } : { faces: 4, sticks: 3, faceLength: 'shortest', cards: 'few' };
}

/** The `hybrid` and `guide` parts of the api.startHybrid body. */
export function hybridRequest(choices: ReelChoices, photoFirst: boolean) {
  const { faces: faceDefault, sticks: stickDefault, faceLength: lengthDefault, cards: cardsDefault } = reelDefaults(photoFirst);
  const faces = choices.faces ?? faceDefault; const sticks = choices.sticks ?? stickDefault;
  return {
    // "None" (owner, 2026-12-10, Jithu and Ananthu): no AI face at all / no stick scenes, so it opens on a strong photo.
    hybrid: {
      talking: { on: faces > 0, count: Math.max(1, faces), ...FACE_SECONDS[choices.faceLength ?? lengthDefault](photoFirst), size: choices.faceSize ?? FACE_SIZE_DEFAULT },
      broll: { on: choices.pictures ?? true, faceBg: choices.faceBg ?? true, cardShare: CARD_MIX[choices.cards ?? cardsDefault].share },
      stick: sticks === 0 && !photoFirst ? { on: false, hook: false, maxScenes: 0 } : { maxScenes: sticks },
    },
    guide: choices.guide === true ? true : choices.guide === false ? false : 'auto' as const,
  };
}
