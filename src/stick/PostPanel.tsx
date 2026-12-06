import { useEffect, useState } from 'react';
import { api, type StickCaption, type StickThumb } from '../api';
import { ThumbCard } from './ThumbCard';
import { GuideCard } from '../GuideCard';
import { SaveFile } from '../phone/ReelScreen';
import { useVerifiedFile } from '../useVerifiedFile';

/**
 * Posting a finished stick reel, like clinic reels: the AI post caption + hashtags (editable), Copy caption,
 * Share to Instagram (copies the caption, then opens the phone's share sheet with the video: pick Instagram there),
 * Save video, and "I've posted it".
 */
export function PostPanel({ projectId, videoUrl, initial, thumbnail, postedAt: initialPosted }: {
  projectId: string; videoUrl: string; initial: StickCaption | null; thumbnail?: StickThumb | null; postedAt: string | null;
}) {
  const [toast, onToast] = useState('');
  const [cap, setCap] = useState<StickCaption | null>(initial);
  const [caption, setCaption] = useState(initial?.caption ?? '');
  const [tags, setTags] = useState((initial?.hashtags ?? []).join(' '));
  const [notes, setNotes] = useState('');
  const [postedAt, setPostedAt] = useState(initialPosted);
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


  // Fetch the video once so the share sheet opens straight away on tap (iPhone needs the file ready).
  const canShare = typeof navigator !== 'undefined' && typeof navigator.canShare === 'function'
    && (() => { try { return navigator.canShare({ files: [new File([], 'reel.mp4', { type: 'video/mp4' })] }); } catch { return false; } })();
  const { file, failed: fileProblem, retry: refetch, status: progress, percent } = useVerifiedFile(canShare ? videoUrl : null, 'reel.mp4', 'video/mp4');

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
          ? fileProblem ? <button type="button" className="pr-btn primary" title={fileProblem} onClick={refetch}>Retry download</button>
            : <button type="button" className="pr-btn primary" disabled={!file} onClick={share} style={file ? undefined : { backgroundImage: `linear-gradient(90deg, rgba(255,255,255,.28) ${percent}%, transparent ${percent}%)` }}>{file ? 'Share to Instagram' : progress}</button>
          : <SaveFile url={videoUrl} type="video/mp4" label="Download video" primary onToast={onToast} />}
        <button type="button" className="pr-btn" disabled={!cap?.caption} onClick={() => void copy()}>Copy caption</button>
      </div>
      {canShare && <small className="muted">Share to Instagram copies the caption and opens the share menu: pick Instagram, then Reels, and paste the caption.</small>}
      {toast && <p className="pr-info">{toast}</p>}
      {thumbnail !== undefined && thumbnail !== null && <ThumbCard projectId={projectId} initial={thumbnail} title="Thumbnail for Jithu" hint="A separate image (it is not in the video): send it to Jithu, or pick it as the cover when posting." onToast={onToast} />}
      <GuideCard projectId={projectId} onToast={onToast} compact />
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
