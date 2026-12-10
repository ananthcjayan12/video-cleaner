/**
 * "Face + pictures" for a camera reel (owner, 2026-12-10): her talk is cleaned and checked as usual, then edited like
 * a "my face + my voice" reel: her real face only a few short times (or never), pictures for the rest, no Pixar.
 */
export type FaceStyle = { faces: number; length: 'short' | 'long'; sticks: number; faceBg: boolean };
export const DEFAULT_FACE_STYLE: FaceStyle = { faces: 5, length: 'short', sticks: 0, faceBg: true };
const SECONDS = { short: { minSec: 2, maxSec: 3.2 }, long: { minSec: 3, maxSec: 5 } } as const;
/** What the server takes (POST /auto "faceStyle", POST /auto/face-style). */
export const faceStyleBody = (style: FaceStyle) => ({ faces: style.faces, ...SECONDS[style.length], sticks: style.sticks, faceBg: style.faceBg });

export function FaceStyleFields({ value, onChange }: { value: FaceStyle; onChange: (next: FaceStyle) => void }) {
  const set = (patch: Partial<FaceStyle>) => onChange({ ...value, ...patch });
  return (
    <>
      <div className="pr-field">Your face<div className="pr-chips">
        {[0, 2, 3, 4, 5, 6].map((n) => <button key={n} type="button" className={`pr-chip${value.faces === n ? ' on' : ''}`} onClick={() => set({ faces: n })}>{n === 0 ? 'None' : `${n} times`}</button>)}
      </div><small>{value.faces ? 'Short moments of you talking (from your video); pictures the rest of the time. Your voice plays all through.' : 'Only pictures; your voice plays all through.'}</small></div>
      {value.faces > 0 && <div className="pr-field">Each face moment<div className="pr-chips">
        {(['short', 'long'] as const).map((id) => <button key={id} type="button" className={`pr-chip${value.length === id ? ' on' : ''}`} onClick={() => set({ length: id })}>{id === 'short' ? 'Short' : 'Longer'} · {SECONDS[id].minSec}–{SECONDS[id].maxSec} s</button>)}
      </div></div>}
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
