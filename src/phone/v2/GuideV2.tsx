import React, { useEffect, useId, useRef, useState } from 'react';
import { api, type ReelGuide } from '../../api';
import { SaveFile } from '../ReelScreen';
import { Button, IconTile, List, Notice, Row, Sheet, Spinner } from '../ui/blocks';
import { errorText, Loading } from './shared';

/**
 * The reel's free PDF in the new design (D11): share it, the link for the comment auto-DM, change the comment word or
 * the PDF. The same calls as the old GuideCard; a reel without one can take your own PDF.
 */
export type GuideState = ReturnType<typeof useGuide>;
export function useGuide(id: string, onToast: (text: string) => void) {
  const [guide, setGuide] = useState<ReelGuide | null>(null);
  const tell = useRef(onToast); tell.current = onToast;
  useEffect(() => { setGuide(null); void api.reelGuide(id).then(setGuide).catch(() => setGuide({ hasPdf: false })); }, [id]);
  // Being made (a few minutes): check again every 6 s.
  useEffect(() => {
    if (guide?.status !== 'making') return;
    const timer = window.setTimeout(() => void api.reelGuide(id).then((next) => {
      setGuide(next); if (next.status === 'ready') tell.current(next.link ? 'Your PDF is ready and on its page. Copy the link.' : 'Your PDF is ready.');
    }).catch(() => undefined), 6000);
    return () => window.clearTimeout(timer);
  }, [guide, id]);
  return { guide, setGuide };
}

const word = (guide: ReelGuide) => (guide.keyword || '').toUpperCase();

/** Its row on the reel page: only when the reel has a PDF (or one is being made). Adding one is under More changes. */
export function GuideRow({ state, fileName, onOpen, onToast }: { state: GuideState; fileName?: string; onOpen: () => void; onToast: (text: string) => void }) {
  const { guide } = state;
  if (!guide) return null;
  if (guide.hasPdf && guide.pdfUrl) return <Row lead={<IconTile name="doc" />} title="PDF guide" sub={guide.keyword ? `People comment ${word(guide)} to get it` : 'Send it to everyone who comments'} onClick={onOpen}
    trail={<SaveFile key={guide.pdfUrl} url={guide.pdfUrl} type="application/pdf" fileName={fileName} label="Share" className="ui-btn secondary small" onToast={onToast} />} />;
  if (guide.status === 'making') return <Row lead={<IconTile spinner />} title="Making your PDF guide…" sub="A few minutes. You can leave this screen." onClick={onOpen} />;
  if (guide.error) return <Row lead={<IconTile name="warning" />} title="PDF guide" sub="It could not be made. Tap to try again." onClick={onOpen} />;
  return null;
}

export function GuideSheet({ id, state, fileName, onClose, onToast }: { id: string; state: GuideState; fileName?: string; onClose: () => void; onToast: (text: string) => void }) {
  const { guide, setGuide } = state;
  const ids = useId();
  const [busy, setBusy] = useState('');
  const [keyword, setKeyword] = useState(guide?.keyword || guide?.commonKeyword || '');
  const [changing, setChanging] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { const next = guide?.keyword || guide?.commonKeyword; if (next) setKeyword(next); }, [guide?.keyword, guide?.commonKeyword]);

  async function copy(text: string, what: string) {
    try { await navigator.clipboard.writeText(text); onToast(`${what} copied.`); } catch { onToast('Press and hold the link to copy it.'); }
  }
  async function run(what: string, work: () => Promise<ReelGuide>, done: string) {
    setBusy(what);
    try { setGuide(await work()); onToast(done); return true; }
    catch (error) { onToast(errorText(error)); return false; }
    finally { setBusy(''); }
  }
  const publish = () => void run('publish', () => api.publishReelGuide(id, keyword.trim() || undefined), 'The PDF page is updated. The link stays the same.');
  const redesign = () => void run('redesign', () => api.redesignReelGuide(id), 'Making it again in our design… a few minutes.');
  const upload = (chosen: File) => void run('upload', () => api.uploadReelGuide(id, chosen, keyword.trim()), 'Got it. Laying it out in our design and putting it on its page… a few minutes.')
    .then(() => { setChanging(false); if (file.current) file.current.value = ''; });

  const picker = <input ref={file} type="file" accept="application/pdf" hidden onChange={(e) => { const chosen = e.target.files?.[0]; if (chosen) upload(chosen); }} />;
  const wordField = <div className="ui-field"><label htmlFor={`${ids}-word`}>The word people comment</label>
    <input id={`${ids}-word`} value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="PDF" maxLength={24} /></div>;
  if (!guide) return <Sheet title="PDF guide" onClose={onClose}><Loading /></Sheet>;
  const making = guide.status === 'making';
  const status = making
    ? <Notice><p><Spinner /> Making the PDF in our carousel design and putting it on its page with this reel's cover… a few minutes. You can close this.</p></Notice>
    : guide.error ? <Notice tone="error" action={<Button small kind="secondary" disabled={Boolean(busy)} onClick={redesign}>{busy === 'redesign' ? 'Starting…' : 'Try again'}</Button>}>{guide.error}</Notice> : null;
  const choose = (text: string) => <Button kind="secondary" block disabled={Boolean(busy) || making} onClick={() => file.current?.click()}>{busy === 'upload' ? 'Adding the PDF…' : text}</Button>;

  if (!guide.hasPdf) return <Sheet title="Add a PDF guide" onClose={onClose}
    footer={status ? undefined : <Button kind="primary" block disabled={Boolean(busy)} onClick={() => file.current?.click()}>{busy === 'upload' ? 'Adding the PDF…' : 'Choose the PDF'}</Button>}>
    {status ?? <><p className="ui-sheet-help">Promised a PDF in this reel? Add it here. It gets its own page with this reel's cover, and a link to send in the DM.</p>{wordField}</>}
    {picker}
  </Sheet>;

  return <Sheet title="Your PDF guide" onClose={onClose}
    footer={guide.pdfUrl ? <SaveFile key={guide.pdfUrl} url={guide.pdfUrl} type="application/pdf" fileName={fileName} label="Share PDF" className="ui-btn primary block" onToast={onToast} /> : undefined}>
    <List><Row lead={<IconTile name="doc" />} title={guide.title || 'PDF guide'} sub={guide.keyword ? `People comment “${word(guide)}” to get it` : 'Send it to everyone who comments'} chevron={false} /></List>
    {status}
    {guide.link ? <>
      <div className="ui-field"><label htmlFor={`${ids}-link`}>Link to send in the DM</label>
        <div className="ui-field-control"><input id={`${ids}-link`} readOnly value={guide.link} onFocus={(e) => e.currentTarget.select()} />
          <Button small kind="secondary" onClick={() => void copy(guide.link!, 'Link')}>Copy</Button></div>
        <small>The page opens with this reel's cover and “You commented {word(guide) || '…'}”, so people know it is the right PDF.</small></div>
      <div className="ui-actions">
        {guide.pdfUrl && <a className="ui-btn secondary" href={`${guide.pdfUrl}${guide.pdfUrl.includes('?') ? '&' : '?'}inline=1`} target="_blank" rel="noreferrer">Open PDF</a>}
        <a className="ui-btn secondary" href={guide.link} target="_blank" rel="noreferrer">Open page</a>
      </div>
      {guide.stale && <Notice tone="warning" action={<Button small kind="secondary" disabled={Boolean(busy)} onClick={publish}>{busy === 'publish' ? 'Updating…' : 'Update the page (same link)'}</Button>}>The PDF changed since it went on the page.</Notice>}
      {guide.hubUrl && <p className="ui-sheet-help">All your PDFs, for your Instagram bio: <Button small onClick={() => void copy(guide.hubUrl!, 'Bio link')}>{guide.hubUrl.replace(/^https?:\/\//, '')}</Button></p>}
      {changing ? <>
        {wordField}
        {choose('Use another PDF')}
        <Button kind="secondary" block disabled={Boolean(busy) || making} onClick={publish}>{busy === 'publish' ? 'Updating…' : 'Update the page (same link)'}</Button>
        {guide.uploaded && <Button block disabled={Boolean(busy) || making} onClick={redesign}>Redo it in our carousel design</Button>}
      </> : <Button block onClick={() => setChanging(true)}>Change the comment word or the PDF</Button>}
    </> : <>
      {wordField}
      <Button kind="secondary" block disabled={Boolean(busy)} onClick={publish}>{busy === 'publish' ? 'Putting it on its page…' : 'Get a link to send in the DM'}</Button>
    </>}
    {picker}
  </Sheet>;
}
