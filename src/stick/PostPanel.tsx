import { useEffect, useState } from 'react';
import { api, type StickCaption, type StickThumb, type ThumbHeadline } from '../api';
import { SaveFile } from '../phone/ReelScreen';

/**
 * Posting a finished stick reel, like clinic reels: the AI post caption + hashtags (editable), Copy caption,
 * Share to Instagram (copies the caption, then opens the phone's share sheet with the video: pick Instagram there),
 * Save video, and "I've posted it".
 */
export function PostPanel({ projectId, videoUrl, initial, thumbnail, onVideoChanged, postedAt: initialPosted }: {
  projectId: string; videoUrl: string; initial: StickCaption | null; thumbnail?: StickThumb | null; onVideoChanged?: () => void; postedAt: string | null;
}) {
  const [toast, onToast] = useState('');
  const [cap, setCap] = useState<StickCaption | null>(initial);
  const [caption, setCaption] = useState(initial?.caption ?? '');
  const [tags, setTags] = useState((initial?.hashtags ?? []).join(' '));
  const [notes, setNotes] = useState('');
  const [postedAt, setPostedAt] = useState(initialPosted);
  const [file, setFile] = useState<File | null>(null);
  const hashtags = () => tags.split(/[\s,]+/).filter(Boolean);
  const fullText = () => [caption.trim(), hashtags().join(' '), cap?.credits ?? ''].filter(Boolean).join('\n\n');

  const take = (next: StickCaption | null) => { setCap(next); setCaption(next?.caption ?? ''); setTags((next?.hashtags ?? []).join(' ')); };
  useEffect(() => { take(initial); }, [initial?.state, initial?.caption]); // eslint-disable-line react-hooks/exhaustive-deps

  // No caption yet (an older reel): write one. The server joins a caption already being written after the render.
  useEffect(() => { if (!initial) void remake().catch(() => undefined); }, [projectId]); // eslint-disable-line react-hooks/exhaustive-deps
  // Writing takes about a minute: poll until it is done.
  useEffect(() => {
    if (cap?.state !== 'running') return;
    const timer = window.setTimeout(() => void api.stick(projectId).then((d) => take(d.caption)).catch(() => undefined), 3000);
    return () => clearTimeout(timer);
  }, [cap, projectId]);

  // Jithu reels: headline options → the owner picks or edits one → Codex draws it → the owner approves → added to the video.
  const [thumb, setThumb] = useState<StickThumb | null>(thumbnail ?? null);
  const [thumbNotes, setThumbNotes] = useState('');
  const [thumbPolls, setThumbPolls] = useState(0);
  const [headline, setHeadline] = useState('');
  const [picked, setPicked] = useState<ThumbHeadline | null>(null);
  const [changing, setChanging] = useState(false);
  const busyThumb = thumb?.state === 'writing' || thumb?.state === 'drawing';
  const waitingThumb = busyThumb || (thumb?.state === 'ready' && thumb.approved && !thumb.appendedAt && thumbPolls < 40);
  const pick = (option: ThumbHeadline) => { setPicked(option); setHeadline(option.lines.join('\n')); };
  useEffect(() => { if (thumb?.state === 'choosing' && thumb.plan?.options[0] && !picked) pick(thumb.plan.options[0]); }, [thumb?.state, thumb?.plan]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!waitingThumb) return;
    const timer = window.setTimeout(() => void api.stick(projectId).then((d) => {
      setThumbPolls((n) => n + 1);
      if (d.thumbnail?.state === 'choosing' && thumb?.state === 'writing') setPicked(null); // new options: preselect the best one
      setThumb(d.thumbnail);
      if (d.thumbnail?.appendedAt && d.thumbnail.appendedAt !== thumbnail?.appendedAt) onVideoChanged?.(); // the video now ends with it
    }).catch(() => undefined), 4000);
    return () => clearTimeout(timer);
  }, [thumb, waitingThumb, projectId]); // eslint-disable-line react-hooks/exhaustive-deps
  const thumbAct = (work: () => Promise<{ thumbnail: StickThumb }>) => void work().then(({ thumbnail: next }) => { setThumbPolls(0); setThumb(next); }).catch((e) => onToast((e as Error).message));
  const writeOptions = () => thumbAct(async () => { const result = await api.stickThumbnail(projectId, thumbNotes.trim() || undefined); setThumbNotes(''); setPicked(null); setChanging(true); return result; });
  const draw = () => thumbAct(async () => { setChanging(false); const lines = headline.split('\n').map((l) => l.trim()).filter(Boolean); return api.drawStickThumbnail(projectId, { lines, highlight: picked?.highlight ?? [] }); });
  const approve = () => thumbAct(async () => { const result = await api.approveStickThumbnail(projectId); onToast('Approved. Adding it to the end of the video…'); return result; });
  const showOptions = thumb?.plan && (thumb.state === 'choosing' || (thumb.state === 'ready' && changing));

  // Fetch the video once so the share sheet opens straight away on tap (iPhone needs the file ready).
  const canShare = typeof navigator !== 'undefined' && typeof navigator.canShare === 'function'
    && (() => { try { return navigator.canShare({ files: [new File([], 'reel.mp4', { type: 'video/mp4' })] }); } catch { return false; } })();
  useEffect(() => {
    if (!canShare) return; let cancelled = false;
    fetch(videoUrl, { credentials: 'same-origin' }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); })
      .then((blob) => { if (!cancelled) setFile(new File([blob], 'reel.mp4', { type: 'video/mp4' })); }).catch(() => undefined);
    return () => { cancelled = true; };
  }, [videoUrl, canShare]);

  const dirty = cap?.state === 'ready' && (caption !== cap.caption || hashtags().join(' ') !== cap.hashtags.join(' '));
  async function save() { if (dirty) { const { caption: next } = await api.editStickCaption(projectId, { caption, hashtags: hashtags() }); setCap(next); } }
  async function copy() {
    try { await navigator.clipboard.writeText(fullText()); onToast('Caption copied. Paste it in Instagram.'); } catch { onToast('Press and hold the caption to copy it.'); }
    void save().catch(() => undefined);
  }
  function share() {
    if (!file) return;
    // Instagram ignores text from the share sheet, so the caption goes on the clipboard to paste there.
    void navigator.clipboard?.writeText(fullText()).catch(() => undefined);
    navigator.share({ files: [file] }).then(() => onToast('Caption copied: paste it in Instagram.'))
      .catch((err) => { if ((err as Error)?.name !== 'AbortError') onToast('Could not open the share menu. Use Save video, then post from Instagram.'); });
    void save().catch(() => undefined);
  }
  async function remake() { const { caption: next } = await api.stickCaption(projectId, notes.trim() || undefined); setCap(next); setNotes(''); }
  async function posted(value: boolean) { const result = await api.markPosted(projectId, value); setPostedAt(result.postedAt); onToast(value ? 'Marked as posted' : 'Moved back to Ready'); }

  return (
    <section className="pr-card">
      <div className="pr-row" style={{ justifyContent: 'space-between' }}><h2>Post on Instagram</h2>{postedAt && <span className="pr-pill posted">✓ Posted</span>}</div>
      <div className="pr-grid2">
        {canShare
          ? <button type="button" className="pr-btn primary" disabled={!file} onClick={share}>{file ? 'Share to Instagram' : 'Preparing…'}</button>
          : <SaveFile url={videoUrl} type="video/mp4" label="Download video" primary onToast={onToast} />}
        <button type="button" className="pr-btn" disabled={!cap?.caption} onClick={() => void copy()}>Copy caption</button>
      </div>
      {canShare && <small className="muted">Share to Instagram copies the caption and opens the share menu: pick Instagram, then Reels, and paste the caption.</small>}
      {toast && <p className="pr-info">{toast}</p>}
      {thumb && (
        <div className="st-thumb">
          <span className="pr-label">Thumbnail</span>
          {thumb.state === 'none' && <button type="button" className="pr-btn" onClick={writeOptions}>Write thumbnail headlines</button>}
          {thumb.state === 'writing' && <p className="pr-info">Writing headline options and checking the Malayalam (two AI passes)… about a minute.</p>}
          {thumb.state === 'failed' && <p className="pr-error">{thumb.error ?? 'The headlines could not be written.'} <button type="button" className="pr-btn text" onClick={writeOptions}>Try again</button></p>}
          {thumb.error && thumb.state === 'choosing' && <p className="pr-error">{thumb.error}</p>}
          {thumb.url && thumb.state !== 'drawing' && (
            <img src={`${thumb.url}?inline=1`} alt="Reel thumbnail" style={{ display: 'block', width: '100%', maxWidth: 260, borderRadius: 14, margin: '6px 0', opacity: showOptions ? 0.5 : 1 }} />
          )}
          {thumb.state === 'drawing' && <p className="pr-info">Drawing “{thumb.text?.lines.join(' / ')}”… about three minutes.</p>}
          {showOptions && (
            <>
              <small className="muted">Pick a headline (best first), change the words if you like, then draw it.</small>
              {thumb.plan!.options.map((option) => {
                const on = picked?.lines.join('|') === option.lines.join('|');
                return (
                  <button key={option.lines.join('|')} type="button" className={`pr-btn block${on ? ' primary' : ''}`} style={{ textAlign: 'left', whiteSpace: 'normal', height: 'auto', padding: '10px 14px' }} onClick={() => pick(option)}>
                    <strong style={{ display: 'block', fontSize: 18, lineHeight: 1.25 }}>{option.lines.map((line) => <span key={line} style={{ display: 'block' }}>{line}</span>)}</strong>
                    {option.why && <small style={{ opacity: 0.75 }}>{option.why}</small>}
                  </button>
                );
              })}
              <textarea className="pr-caption" rows={3} value={headline} onChange={(e) => setHeadline(e.target.value)} aria-label="Headline, one line per row" />
              <div className="pr-grid2">
                <button type="button" className="pr-btn primary" disabled={!headline.trim()} onClick={draw}>Draw this thumbnail</button>
                {thumb.state === 'ready' && <button type="button" className="pr-btn" onClick={() => setChanging(false)}>Keep the current one</button>}
              </div>
              <details><summary style={{ cursor: 'pointer', minHeight: 28 }}>✨ Write new headline options</summary>
                <textarea className="pr-caption" rows={2} value={thumbNotes} onChange={(e) => setThumbNotes(e.target.value)} placeholder="e.g. Use the word പണി. Use the shocked pose. Add a WhatsApp icon." />
                <button type="button" className="pr-btn small" onClick={writeOptions}>Write again</button>
              </details>
            </>
          )}
          {thumb.state === 'ready' && thumb.url && !showOptions && (
            thumb.approved ? (
              <>
                <span className="pr-pill posted">✓ Approved</span>
                <SaveFile url={thumb.url} type="image/jpeg" label="Save thumbnail" onToast={onToast} />
                <small className="muted">{thumb.appendedAt ? 'It is also the last second of the video: in Instagram tap Edit cover and slide to the end, or add this image from your photos.' : 'Adding it to the end of the video…'}</small>
                {thumb.plan && <button type="button" className="pr-btn text" onClick={() => setChanging(true)}>Change the headline</button>}
              </>
            ) : (
              <div className="pr-grid2">
                <button type="button" className="pr-btn primary" onClick={approve}>Approve &amp; add to video</button>
                <button type="button" className="pr-btn" onClick={() => setChanging(true)}>Change the headline</button>
              </div>
            )
          )}
        </div>
      )}
      {(!cap || cap.state === 'running') && <p className="pr-info">Writing the post caption… about a minute.</p>}
      {cap?.state === 'failed' && <p className="pr-error">The caption could not be written. <button type="button" className="pr-btn text" onClick={() => void remake()}>Try again</button></p>}
      {cap?.state === 'ready' && (
        <>
          <span className="pr-label">Post caption</span>
          <textarea className="pr-caption" rows={6} value={caption} onChange={(e) => setCaption(e.target.value)} onBlur={() => void save()} aria-label="Post caption" />
          <textarea className="pr-caption tags" rows={2} value={tags} onChange={(e) => setTags(e.target.value)} onBlur={() => void save()} aria-label="Hashtags" />
          {cap.credits && <small className="muted">Added under the caption (sound licences need it): {cap.credits}</small>}
          <details><summary style={{ cursor: 'pointer', minHeight: 28 }}>✨ Ask AI for a new caption</summary>
            <textarea className="pr-caption" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Shorter. Start with Vackachan's line. Caption in English." />
            <button type="button" className="pr-btn small" onClick={() => void remake()}>Write again</button>
          </details>
        </>
      )}
      {postedAt ? <button type="button" className="pr-btn text" onClick={() => void posted(false)}>Not posted yet? Undo</button>
        : <button type="button" className="pr-btn block" onClick={() => void posted(true)}>I've posted it</button>}
    </section>
  );
}
