import { useEffect, useRef, useState } from 'react';
import { api, type ReelGuide } from './api';
import { SaveFile } from './phone/ReelScreen';

/**
 * The reel's free PDF: share it, and its page on catalogue.srshti.co.in (the link to paste in Meta's comment auto-DM;
 * the page shows the reel's cover and the comment word, so people know which reel it is for). A reel without one can
 * take your own PDF. Used on the reel screen (Auto reels) and in the stick studio's Post panel.
 */
export function GuideCard({ projectId, fileName, onToast, compact }: { projectId: string; fileName?: string; onToast: (text: string) => void; compact?: boolean }) {
  const [guide, setGuide] = useState<ReelGuide | null>(null);
  const [busy, setBusy] = useState('');
  const [adding, setAdding] = useState(false);
  const [keyword, setKeyword] = useState('');
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { void api.reelGuide(projectId).then(setGuide).catch(() => setGuide({ hasPdf: false })); }, [projectId]);
  // Being made (a few minutes): check again every 6 s.
  useEffect(() => {
    if (guide?.status !== 'making') return;
    const timer = window.setTimeout(() => { void api.reelGuide(projectId).then((next) => { setGuide(next); if (next.status === 'ready') onToast(next.link ? 'Your PDF is ready and on its page. Copy the link.' : 'Your PDF is ready.'); }).catch(() => undefined); }, 6000);
    return () => window.clearTimeout(timer);
  }, [guide, projectId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const word = guide?.keyword || guide?.commonKeyword; if (word) setKeyword(word); }, [guide?.keyword, guide?.commonKeyword]);

  async function copy(text: string, what: string) {
    try { await navigator.clipboard.writeText(text); onToast(`${what} copied.`); } catch { onToast('Press and hold the link to copy it.'); }
  }
  async function publish() {
    setBusy('publish');
    try { setGuide(await api.publishReelGuide(projectId, keyword.trim() || undefined)); onToast('The PDF page is updated. The link stays the same.'); }
    catch (error) { onToast(error instanceof Error ? error.message : 'Could not put the PDF on the catalogue.'); }
    finally { setBusy(''); }
  }
  async function upload(chosen: File) {
    setBusy('upload');
    try {
      const next = await api.uploadReelGuide(projectId, chosen, keyword.trim());
      setGuide(next); setAdding(false);
      onToast('Got it. Laying it out in our design and putting it on its page… a few minutes.');
    } catch (error) { onToast(error instanceof Error ? error.message : 'Could not add the PDF.'); }
    finally { setBusy(''); if (file.current) file.current.value = ''; }
  }

  async function redesign() {
    setBusy('redesign');
    try { setGuide(await api.redesignReelGuide(projectId)); onToast('Making it again in our design… a few minutes.'); }
    catch (error) { onToast(error instanceof Error ? error.message : 'Could not start it.'); }
    finally { setBusy(''); }
  }

  if (!guide) return null;
  const making = guide.status === 'making';
  const notice = making
    ? <p className="pr-info">⏳ Making the PDF in our carousel design and putting it on its page with this reel's cover… a few minutes. You can leave this screen.</p>
    : guide.error ? <p className="pr-error">{guide.error} <button type="button" className="pr-btn text" disabled={Boolean(busy)} onClick={() => void redesign()}>Try again</button></p> : null;
  const picker = (
    <>
      <label className="pr-field" style={{ marginTop: 8 }}>The word people comment
        <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="PDF" maxLength={24} />
      </label>
      <input ref={file} type="file" accept="application/pdf" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); }} />
      <button type="button" className="pr-btn primary block" style={{ marginTop: 8 }} disabled={Boolean(busy)} onClick={() => file.current?.click()}>{busy === 'upload' ? 'Adding the PDF…' : 'Choose the PDF'}</button>
    </>
  );
  if (!guide.hasPdf) {
    if (making || guide.error) return <div className="pr-card"><span className="pr-label">📄 PDF for this reel</span>{notice}</div>;
    if (!adding) return <button type="button" className="pr-btn text" onClick={() => setAdding(true)}>📄 Promised a PDF in this reel? Add it here</button>;
    return (
      <div className="pr-card">
        <span className="pr-label">📄 PDF for this reel</span>
        <small>Add the PDF you promise in the reel. It gets its own page with this reel's cover, and a link to send in the DM.</small>
        {picker}
        <button type="button" className="pr-btn text" onClick={() => setAdding(false)}>Cancel</button>
      </div>
    );
  }
  const name = fileName || `${(guide.title || 'guide').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'guide'}.pdf`;
  return (
    <div className="pr-card">
      <span className="pr-label">📄 Your PDF guide{guide.keyword ? ` · comment “${guide.keyword.toUpperCase()}”` : ''}</span>
      {!compact && <small>The PDF you promise in the reel. Send it to everyone who comments.</small>}
      {notice}
      <div className="pr-grid2" style={{ marginTop: 10 }}>
        <SaveFile key={guide.pdfUrl} url={guide.pdfUrl!} type="application/pdf" fileName={name} label="Share PDF" primary onToast={onToast} />
        <a className="pr-btn" href={`${guide.pdfUrl}&inline=1`} target="_blank" rel="noreferrer">Open PDF</a>
      </div>
      {guide.link ? (
        <div style={{ marginTop: 12 }}>
          <span className="pr-label">Link to send in the DM</span>
          <label className="pr-field" style={{ marginTop: 4 }}><input readOnly value={guide.link} onFocus={(e) => e.currentTarget.select()} aria-label="Link to the PDF page" style={{ fontSize: 14 }} /></label>
          <div className="pr-grid2" style={{ marginTop: 8 }}>
            <button type="button" className="pr-btn primary" onClick={() => void copy(guide.link!, 'Link')}>Copy link</button>
            <a className="pr-btn" href={guide.link} target="_blank" rel="noreferrer">Open page</a>
          </div>
          <small style={{ display: 'block', marginTop: 6 }}>The page opens with this reel's cover and “You commented {guide.keyword ? guide.keyword.toUpperCase() : '…'}”, so people know it is the right PDF.</small>
          {guide.hubUrl && <small style={{ display: 'block', marginTop: 6 }}>All your PDFs (for your Instagram bio): <button type="button" className="pr-btn text" onClick={() => void copy(guide.hubUrl!, 'Bio link')}>{guide.hubUrl.replace(/^https?:\/\//, '')}</button></small>}
          {guide.stale && <p className="pr-info">The PDF changed since it went on the page.</p>}
          <details style={{ marginTop: 6 }}>
            <summary className="pr-btn text">Change the comment word or the PDF</summary>
            {picker}
            <button type="button" className="pr-btn block" style={{ marginTop: 8 }} disabled={Boolean(busy) || making} onClick={() => void publish()}>{busy === 'publish' ? 'Updating…' : 'Update the page (same link)'}</button>
            {guide.uploaded && <button type="button" className="pr-btn block" style={{ marginTop: 8 }} disabled={Boolean(busy) || making} onClick={() => void redesign()}>Redo it in our carousel design</button>}
          </details>
          {guide.stale && <button type="button" className="pr-btn block" disabled={Boolean(busy)} onClick={() => void publish()}>{busy === 'publish' ? 'Updating…' : 'Update the page (same link)'}</button>}
        </div>
      ) : (
        <>
          <label className="pr-field" style={{ marginTop: 10 }}>The word people comment
            <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="PDF" maxLength={24} />
          </label>
          <button type="button" className="pr-btn block" style={{ marginTop: 8 }} disabled={Boolean(busy)} onClick={() => void publish()}>{busy === 'publish' ? 'Putting it on its page…' : 'Get a link to send in the DM'}</button>
        </>
      )}
    </div>
  );
}
