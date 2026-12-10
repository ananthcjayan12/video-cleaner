import { useEffect, useState } from 'react';
import { api, type StickThumb, type ThumbHeadline } from '../api';
import { SaveFile } from '../phone/ReelScreen';

/**
 * A pose thumbnail with a Manglish headline (Jithu reels, and the owner's own AI reels since 2026-12-03): made with the
 * reel, never added to the video. Another headline (one of the options, or edited) is re-set on the same photo in seconds.
 */
export function ThumbCard({ projectId, initial, title, hint, onToast }: { projectId: string; initial: StickThumb | null; title: string; hint: string; onToast: (text: string) => void }) {
  // Jithu reels: a thumbnail image to share with Jithu (made with the render; never added to the video). Another headline
  // (one of the options, or edited) is re-set on the same photo in a few seconds.
  const [thumb, setThumb] = useState<StickThumb | null>(initial);
  const [thumbNotes, setThumbNotes] = useState('');
  const [headline, setHeadline] = useState('');
  const [badge, setBadge] = useState('');
  const [fresh, setFresh] = useState(false);
  const [picked, setPicked] = useState<ThumbHeadline | null>(null);
  const [changing, setChanging] = useState(false);
  const [setting, setSetting] = useState(false);
  const pick = (option: ThumbHeadline) => { setPicked(option); setHeadline(option.lines.join('\n')); setBadge(option.badge ?? ''); };
  useEffect(() => {
    if (thumb?.state !== 'writing') return;
    const timer = window.setTimeout(() => void api.stickThumbnailState(projectId).then((d) => setThumb(d.thumbnail)).catch(() => undefined), 4000);
    return () => clearTimeout(timer);
  }, [thumb, projectId]);
  const writeOptions = () => void api.stickThumbnail(projectId, thumbNotes.trim() || undefined)
    .then(({ thumbnail: next }) => { setThumb(next); setThumbNotes(''); setChanging(false); setFresh(false); }).catch((e) => onToast((e as Error).message));
  const draw = () => {
    const lines = headline.split('\n').map((l) => l.trim()).filter(Boolean);
    const same = picked && picked.lines.join('|') === lines.map((l) => l.toUpperCase()).join('|');
    setSetting(true);
    void api.drawStickThumbnail(projectId, { lines, highlight: same ? picked.highlight : [], badge: badge.trim() })
      .then(({ thumbnail: next }) => { setThumb(next); setChanging(false); }).catch((e) => onToast((e as Error).message)).finally(() => setSetting(false));
  };
  const startChange = () => { const current = thumb?.plan?.options.find((o) => o.lines.join('|') === thumb.text?.lines.join('|')) ?? thumb?.plan?.options[0]; if (current) pick(current); if (thumb?.text) { setHeadline(thumb.text.lines.join('\n')); setBadge(thumb.text.badge ?? ''); } setChanging(true); };
  const showOptions = Boolean(thumb?.plan && changing && thumb.state !== 'writing');
  if (!thumb) return null;
  return (
        <div className="st-thumb">
          <span className="pr-label">{title}</span>
          {thumb.state === 'none' && <button type="button" className="pr-btn" onClick={writeOptions}>Make the thumbnail</button>}
          {thumb.state === 'writing' && <p className="pr-info">Writing the headline and checking the Malayalam (two AI passes), then Codex draws the side icons… about a minute or two.</p>}
          {thumb.error && thumb.state !== 'writing' && <p className="pr-error">{thumb.error} {!thumb.url && <button type="button" className="pr-btn text" onClick={writeOptions}>Try again</button>}</p>}
          {thumb.url && (
            <img src={`${thumb.url}?inline=1`} alt="Reel thumbnail" style={{ display: 'block', width: '100%', maxWidth: 260, borderRadius: 14, margin: '6px 0', opacity: showOptions || setting ? 0.5 : 1 }} />
          )}
          {thumb.url && thumb.state !== 'writing' && !showOptions && (
            <>
              {thumb.iconError && <small className="muted" style={{ display: 'block' }}>{thumb.iconError} Tap ✨ New thumbnail to try again.</small>}
              {thumb.notes && <small className="muted" style={{ display: 'block' }}>Made for your request: “{thumb.notes}”</small>}
              <SaveFile url={thumb.url} type="image/jpeg" label="Save thumbnail" onToast={onToast} />
              <small className="muted">{hint}</small>
              <div className="pr-grid2">
                {thumb.plan ? <button type="button" className="pr-btn" onClick={startChange}>Change the headline</button> : <span />}
                <button type="button" className="pr-btn" onClick={() => setFresh((on) => !on)}>✨ New thumbnail</button>
              </div>
              {fresh && (
                <>
                  <small className="muted">New headlines, a new photo pose and the label, written again from the reel (about two minutes). Optional: tell it what you want.</small>
                  <textarea className="pr-caption" rows={2} value={thumbNotes} onChange={(e) => setThumbNotes(e.target.value)} placeholder="e.g. Say it replaces Tally. Use the pointing photo." />
                  <button type="button" className="pr-btn primary block" onClick={writeOptions}>Make a new thumbnail</button>
                </>
              )}
            </>
          )}
          {showOptions && (
            <>
              <small className="muted">Pick a headline (best first) or change the words, one line per row.</small>
              {thumb.plan!.options.map((option) => {
                const on = picked?.lines.join('|') === option.lines.join('|');
                return (
                  <button key={option.lines.join('|')} type="button" className={`pr-btn block${on ? ' primary' : ''}`} style={{ textAlign: 'left', whiteSpace: 'normal', height: 'auto', padding: '10px 14px' }} onClick={() => pick(option)}>
                    {option.badge && <small style={{ display: 'block', opacity: 0.7, letterSpacing: '.05em' }}>{option.badge}</small>}
                    <strong style={{ display: 'block', fontSize: 18, lineHeight: 1.25 }}>{option.lines.map((line) => <span key={line} style={{ display: 'block' }}>{line}</span>)}</strong>
                    {option.why && <small style={{ opacity: 0.75 }}>{option.why}</small>}
                  </button>
                );
              })}
              <textarea className="pr-caption" rows={2} value={headline} onChange={(e) => setHeadline(e.target.value)} aria-label="Headline, one line per row" />
              <input className="pr-caption" value={badge} onChange={(e) => setBadge(e.target.value)} maxLength={26} placeholder="Label above it, e.g. ERPNEXT · PART 2 (empty = none)" aria-label="Label above the headline" />
              <div className="pr-grid2">
                <button type="button" className="pr-btn primary" disabled={!headline.trim() || setting} onClick={draw}>{setting ? 'Making…' : 'Use this headline'}</button>
                <button type="button" className="pr-btn" onClick={() => setChanging(false)}>Keep the current one</button>
              </div>
              <details><summary style={{ cursor: 'pointer', minHeight: 28 }}>✨ Write new headlines</summary>
                <textarea className="pr-caption" rows={2} value={thumbNotes} onChange={(e) => setThumbNotes(e.target.value)} placeholder="e.g. Use the word പണി. Use the pointing photo." />
                <button type="button" className="pr-btn small" onClick={writeOptions}>Write again</button>
              </details>
            </>
          )}
        </div>
  );
}
