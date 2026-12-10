/**
 * "Face + pictures" for a camera reel (owner, 2026-12-10): her talk is cleaned and checked as usual, then edited with
 * lots of pictures (no Pixar) and her real face full screen coming back often between them. Nothing is hidden: it is
 * her own recording (the short, split-screen face moments are only for the AI face).
 */
export type CardMix = 'few' | 'half' | 'many';
export type FaceStyle = { face: 'none' | 'less' | 'half' | 'more'; sticks: number; faceBg: boolean; cards: CardMix };
export const DEFAULT_FACE_STYLE: FaceStyle = { face: 'half', sticks: 0, faceBg: true, cards: 'half' };
/** How the pictures are shown (owner, 2026-12-10): full screen, or a card floating over the blurred talking video. */
export const CARD_MIX: Record<CardMix, { share: number; label: string }> = {
  few: { share: 0.25, label: 'Mostly full screen' }, half: { share: 0.5, label: 'Half and half' }, many: { share: 0.75, label: 'Mostly cards' },
};
export function CardMixField({ value, onChange, who = 'you' }: { value: CardMix; onChange: (next: CardMix) => void; who?: string }) {
  return (
    <div className="pr-field">How the pictures show<div className="pr-chips">
      {(['few', 'half', 'many'] as const).map((id) => <button key={id} type="button" className={`pr-chip${value === id ? ' on' : ''}`} onClick={() => onChange(id)}>{CARD_MIX[id].label}</button>)}
    </div><small className="muted">{value === 'few' ? 'Most pictures fill the screen; a few float as cards.' : value === 'half' ? `Half fill the screen, half float as cards with ${who} talking, blurred, behind them.` : `Most pictures float as cards with ${who} talking, blurred, behind them.`}</small></div>
  );
}
const FACE_LABEL = { none: 'None', less: 'Less · ~30%', half: 'Half · ~50%', more: 'More · ~65%' } as const;
/** What the server takes (POST /auto "faceStyle", POST /auto/face-style). */
export const faceStyleBody = (style: FaceStyle) => ({ face: style.face, sticks: style.sticks, faceBg: style.faceBg, cards: style.cards ?? 'half' });

export function FaceStyleFields({ value, onChange }: { value: FaceStyle; onChange: (next: FaceStyle) => void }) {
  const set = (patch: Partial<FaceStyle>) => onChange({ ...value, ...patch });
  return (
    <>
      <div className="pr-field">How much of you<div className="pr-chips">
        {(['none', 'less', 'half', 'more'] as const).map((id) => <button key={id} type="button" className={`pr-chip${value.face === id ? ' on' : ''}`} onClick={() => set({ face: id })}>{FACE_LABEL[id]}</button>)}
      </div><small>{value.face === 'none' ? 'Only pictures; your voice plays all through.' : 'You, full screen, coming back again and again between the pictures. It ends on you.'}</small></div>
      <CardMixField value={value.cards ?? 'half'} onChange={(cards) => set({ cards })} />
      <div className="pr-field">Stick-figure scenes<div className="pr-chips">
        {[0, 1].map((n) => <button key={n} type="button" className={`pr-chip${value.sticks === n ? ' on' : ''}`} onClick={() => set({ sticks: n })}>{n ? '1 (rare)' : 'None'}</button>)}
      </div></div>
      <div className="pr-field">Blurred face behind picture cards<div className="pr-chips">
        <button type="button" className={`pr-chip${value.faceBg ? ' on' : ''}`} onClick={() => set({ faceBg: true })}>On</button>
        <button type="button" className={`pr-chip${value.faceBg ? '' : ' on'}`} onClick={() => set({ faceBg: false })}>Off</button>
      </div><small>{value.faceBg ? 'Smaller pictures float over your video, blurred, saying the same words.' : 'Smaller pictures float over a blurred copy of the picture.'}</small></div>
    </>
  );
}
