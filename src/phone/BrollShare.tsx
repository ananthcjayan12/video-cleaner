/**
 * "How much B-roll" (owner, 2026-12-05): a slider for the percent of the reel shown as B-roll (your own clips first,
 * then pictures). null = the usual amount (about 30%). Used on the new-reel screen and in "Redo a step → New pictures".
 */
export const USUAL_BROLL_SHARE = 30;
export function BrollShareSlider({ value, onChange }: { value: number | null; onChange: (share: number | null) => void }) {
  const shown = value ?? USUAL_BROLL_SHARE;
  return (
    <div className="pr-field">
      <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <span>B-roll on screen · <b>{shown}%</b>{value === null ? ' (usual)' : ''}</span>
        {value !== null && <button type="button" className="pr-btn text" style={{ padding: 0 }} onClick={() => onChange(null)}>Usual</button>}
      </span>
      <input type="range" min={10} max={80} step={5} value={shown} onChange={(e) => onChange(Number(e.target.value))} aria-label="How much of the reel shows B-roll" style={{ width: '100%' }} />
      <small>How much of the reel shows B-roll instead of you talking. Your own clips are used first, then pictures. Higher means longer and more B-roll moments.</small>
    </div>
  );
}
