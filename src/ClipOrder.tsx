import { useMemo, useState } from 'react';
import { api, type AutoReview } from './api';

/**
 * Review: the reel's clips in their order, each with its first words, with up/down buttons. "Use this order" moves
 * the transcript with the clips and cuts the talk again (about a minute); nothing is rendered before the review.
 */
export function ClipOrder({ projectId, review, compact }: { projectId: string; review: AutoReview; compact?: boolean }) {
  const clips = review.clips ?? [];
  const [order, setOrder] = useState(clips.map((clip) => clip.id));
  const [sending, setSending] = useState(false); const [error, setError] = useState('');
  const index = useMemo(() => new Map(review.words.map((word, i) => [word.id, i])), [review.words]);
  if (clips.length < 2) return null;
  const byId = new Map(clips.map((clip) => [clip.id, clip]));
  const changed = order.some((id, i) => id !== clips[i].id);
  const opening = (id: string) => {
    const clip = byId.get(id)!; const from = index.get(clip.firstWordId) ?? 0; const to = index.get(clip.lastWordId) ?? from;
    const text = review.words.slice(from, Math.min(to + 1, from + 9)).map((word) => word.text).join(' ');
    return to - from >= 9 ? `${text}…` : text;
  };
  const move = (i: number, by: number) => setOrder((current) => { const next = [...current]; [next[i], next[i + by]] = [next[i + by], next[i]]; return next; });
  async function apply() {
    try { setSending(true); setError(''); await api.reviewAuto(projectId, { action: 'reorder', clipIds: order }); }
    catch (err) { setError(err instanceof Error ? err.message : String(err)); setSending(false); }
  }
  const card = compact ? 'pr-card' : 'review clipOrder';
  return (
    <div className={card}>
      <strong>Clip order</strong>
      <small>The reel plays your clips in this order. Move a clip if it is in the wrong place.</small>
      {(review.orderNotes ?? []).map((note) => <p key={note} className="pr-flag" style={{ margin: '6px 0' }}>{note.replace(/^Order:\s*/, '⚠ ')}</p>)}
      <ol style={{ listStyle: 'none', padding: 0, margin: '8px 0', display: 'grid', gap: 8 }}>
        {order.map((id, i) => {
          const clip = byId.get(id)!;
          return (
            <li key={id} style={{ display: 'flex', gap: 10, alignItems: 'center', border: '1px solid rgba(127,127,127,.35)', borderRadius: 10, padding: '8px 10px' }}>
              <span style={{ fontWeight: 700, minWidth: 18 }}>{i + 1}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontWeight: 600 }}>{clip.name} · {Math.round(clip.seconds)} s</span>
                <small style={{ display: 'block', opacity: 0.8, overflow: 'hidden', textOverflow: 'ellipsis' }}>“{opening(id)}”</small>
              </span>
              <span style={{ display: 'grid', gap: 4 }}>
                <button type="button" className={compact ? 'pr-btn small' : ''} aria-label={`Move ${clip.name} up`} disabled={sending || i === 0} onClick={() => move(i, -1)}>↑</button>
                <button type="button" className={compact ? 'pr-btn small' : ''} aria-label={`Move ${clip.name} down`} disabled={sending || i === order.length - 1} onClick={() => move(i, 1)}>↓</button>
              </span>
            </li>
          );
        })}
      </ol>
      {error && <p className="autoError">{error}</p>}
      {changed && (
        <div className={compact ? 'pr-grid2' : 'autoActions'}>
          <button type="button" className={compact ? 'pr-btn primary' : 'primary'} disabled={sending} onClick={() => void apply()}>{sending ? 'Sending…' : 'Use this order'}</button>
          <button type="button" className={compact ? 'pr-btn' : ''} disabled={sending} onClick={() => setOrder(clips.map((clip) => clip.id))}>Undo</button>
        </div>
      )}
      {changed && <small>The talk is cut again in the new order (about a minute). You check it again before anything is made.</small>}
    </div>
  );
}

/** Index of each clip's first word, for "Clip 2 · IMG_9598" labels in the transcript. */
export function clipStarts(review: AutoReview) {
  if (!review.clips || review.clips.length < 2) return new Map<number, string>();
  const index = new Map(review.words.map((word, i) => [word.id, i]));
  return new Map(review.clips.map((clip, i) => [index.get(clip.firstWordId) ?? -1, `Clip ${i + 1} · ${clip.name}`]));
}
