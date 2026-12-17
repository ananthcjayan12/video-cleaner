import React, { Suspense, lazy, useEffect, useState } from 'react';
import { api, type AutoJob, type Me, type StickThumb } from '../../api';
import { clock, SaveFile, type ReelState } from '../ReelScreen';
import { ActionBar, Button, Confirm, IconTile, List, Notice, Pill, Row, Sheet, Spinner, Title, Toggle, TopBar, cx } from '../ui/blocks';
import { Icon, IgGlyph, YtGlyph } from '../ui/icons';
import { BeatsPage, isAiReel } from './BeatsV2';
import { FixSheet, RedoSheet, ScenesPage, type FixOpen } from './FixV2';
import { GuideRow, GuideSheet, useGuide } from './GuideV2';
import { FaceStyleSheet, MoreChanges, SpeedSheet, ThumbPage, type MoreOpen } from './MoreV2';
import { CaptionFields, PostSheet, PostStatus, useCaption, usePosting, type Caption } from './PostV2';
import { errorText, go, Loading } from './shared';

/** "Edit video": its own chunk, loaded only when someone opens it (the Ready screen stays as light as before). */
const EditPage = lazy(() => import('./EditV2'));
const TimelinePage = lazy(() => import('./TimelineV2'));
/** Edit video shows for the owner and accounts switched on in the console, on camera reels not yet on their way. */
// AI reels too (face + voice, 2026-12-17); not face + pictures made from a camera recording, nor clip montages.
/** Every kind of finished reel can be edited on the clip timeline; the word editor inside it says when a reel's words cannot be. */
export const canEditVideo = (me: Me | null, _job: AutoJob) => me?.role === 'admin' || Boolean(me?.workspace?.videoEditor);

/**
 * D1 "Your reel is ready" (redesign v2): the reel, at most three rows, and one bar: Post it, Save to phone, Fix
 * something. Everything else the old page showed at once (speed, redo, scenes, thumbnail, PDF, cost, delete) is one tap
 * deeper, under Fix something → More changes or ⋯. Same server calls as the old ReadyPanel.
 */
type View = 'ready' | 'more' | 'scenes' | 'thumb' | 'beats' | 'edit' | 'words';
type SheetName = '' | 'post' | 'fix' | 'cover' | 'guide' | 'speed' | 'redo' | 'face' | 'delete';

export function ReadyV2({ id, reel, me, onToast, onChanged, onMake }: {
  id: string; reel: ReelState; me: Me | null; onToast: (text: string) => void; onChanged: () => void; onMake: () => void;
}) {
  const job = reel.job!; const project = reel.project; const pkg = job.package;
  const [view, setView] = useState<View>('ready');
  const [sheet, setSheet] = useState<SheetName>('');
  const [redoFrom, setRedoFrom] = useState<string | undefined>(undefined);
  const [fixText, setFixText] = useState(''); // kept when the Fix sheet is closed and opened again
  const [deleting, setDeleting] = useState(false);
  const [beatsFrom, setBeatsFrom] = useState<'ready' | 'more'>('ready'); // Change pictures goes back where it was opened
  /** Something was started (a redo, a new cover): show it and keep checking. */
  const onJob = (next: AutoJob) => { reel.setJob(next); reel.watch(); };
  const posting = usePosting(id, project?.workspaceId, onToast, () => { void api.reelRow(id).then(reel.setProject).catch(() => undefined); onChanged(); });
  const cap = useCaption(id, pkg, reel.setJob, onToast);
  const guide = useGuide(id, onToast);
  const [thumb, setThumb] = useState<StickThumb | null | undefined>(undefined);
  useEffect(() => { void api.stickThumbnailState(id).then((d) => setThumb(d.thumbnail)).catch(() => setThumb(null)); }, [id, pkg?.state]);
  useEffect(() => { setView('ready'); setSheet(''); setFixText(''); }, [id]);
  useEffect(() => { window.scrollTo(0, 0); }, [view]);
  const fileName = project?.name ? `${project.name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')}.pdf` : undefined;

  async function markPosted(value: boolean) {
    try {
      const result = await api.markPosted(id, value);
      if (project) reel.setProject({ ...project, postedAt: result.postedAt ?? undefined });
      onChanged(); onToast(value ? 'Marked as posted' : 'Moved back to Ready');
    } catch (err) { onToast(errorText(err)); }
  }
  async function remove() {
    setDeleting(true);
    try { await api.deleteProject(id); onChanged(); onToast('Reel deleted'); go('reels'); }
    catch (err) { onToast(errorText(err)); setDeleting(false); setSheet(''); }
  }
  const remakePackage = () => void api.remakePackage(id).then(onJob).catch((err) => onToast(errorText(err)));
  const open = (what: MoreOpen | FixOpen) => {
    if (what === 'scenes' || what === 'thumb') { setSheet(''); setView(what); return; }
    if (what === 'beats') { setBeatsFrom(view === 'more' ? 'more' : 'ready'); setSheet(''); setView('beats'); return; }
    if (what === 'more') { setSheet(''); setView('more'); return; }
    if (what === 'newCover') { void cap.save().catch(() => undefined); go(`cover-${id}`); return; }
    if (what === 'shorter') { setRedoFrom('review'); setSheet('redo'); return; }
    if (what === 'redo') setRedoFrom(undefined);
    setSheet(what === 'caption' ? 'cover' : what);
  };

  // The pose thumbnail (her AI reels and, since 2026-12-11, her camera reels) is the cover that is posted.
  const ownCover = thumb?.url ? `${thumb.url}?inline=1` : undefined;
  const sheets = <>
    {sheet === 'post' && <PostSheet id={id} posting={posting} cover={ownCover ?? pkg?.thumbnailUrl} cap={cap} onClose={() => setSheet('')} onToast={onToast} />}
    {sheet === 'fix' && <FixSheet id={id} job={job} me={me} text={fixText} onText={setFixText} onClose={() => setSheet('')} onOpen={open} onJob={onJob} onToast={onToast} />}
    {sheet === 'cover' && <CoverSheet id={id} job={job} cap={cap} ownCover={ownCover} onOwnCover={() => open('thumb')} onClose={() => setSheet('')} onRemake={remakePackage} onToast={onToast} />}
    {sheet === 'guide' && <GuideSheet id={id} state={guide} fileName={fileName} onClose={() => setSheet('')} onToast={onToast} />}
    {sheet === 'speed' && <SpeedSheet id={id} job={job} onJob={reel.setJob} onClose={() => setSheet('')} onToast={onToast} />}
    {sheet === 'redo' && <RedoSheet id={id} job={job} preset={redoFrom} onClose={() => setSheet('')} onJob={onJob} onToast={onToast} />}
    {sheet === 'face' && <FaceStyleSheet id={id} again={Boolean(job.options?.cameraFace)} onClose={() => setSheet('')} onJob={onJob} onToast={onToast} />}
    {sheet === 'delete' && <Confirm title="Delete this reel?" danger confirm="Delete for good" busy={deleting ? 'Deleting…' : undefined} onConfirm={() => void remove()} onCancel={() => setSheet('')}
      text="The video, cover, pictures and everything made for it are removed for good. A reel you already saved to your phone stays there." />}
  </>;

  if (view === 'more') return <>
    <MoreChanges job={job} me={me} project={project} guide={guide} thumb={thumb} onBack={() => setView('ready')} onOpen={open} onPosted={(value) => void markPosted(value)} />{sheets}
  </>;
  if (view === 'edit') return <Suspense fallback={<Loading text="Opening the editor…" />}>
    <TimelinePage id={id} onBack={() => setView('ready')} onJob={(next) => { setView('ready'); onJob(next); }} onToast={onToast} onWords={() => setView('words')} />
  </Suspense>;
  if (view === 'words') return <Suspense fallback={<Loading text="Opening the editor…" />}>
    <EditPage id={id} onBack={() => setView('edit')} onJob={(next) => { setView('ready'); onJob(next); }} onToast={onToast} onPictures={() => { setBeatsFrom('ready'); setView('beats'); }} />
  </Suspense>;
  if (view === 'beats') return <><BeatsPage id={id} backLabel={beatsFrom === 'more' ? 'More changes' : 'Your reel'} onBack={() => setView(beatsFrom)} onJob={onJob} onToast={onToast} />{sheets}</>;
  if (view === 'scenes') return <><ScenesPage id={id} onBack={() => setView('more')} onJob={onJob} onToast={onToast} />{sheets}</>;
  if (view === 'thumb' && thumb) return <><ThumbPage id={id} initial={thumb} onBack={() => setView('more')} onChange={setThumb} onToast={onToast} />{sheets}</>;

  // Where the reel is: posted, on its way (scheduled or sending), or ready to post.
  const published = Boolean(project?.postedAt) || posting.published;
  const done = (published || posting.scheduled) && !posting.failed;
  const title = posting.failed ? 'Your reel is ready' : published && !posting.scheduled ? 'Posted' : done ? 'All set!' : 'Your reel is ready';
  const help = [project?.name, job.finalSeconds ? clock(job.finalSeconds) : ''].filter(Boolean).join(' · ');
  // The saved cover; else the list's cover (the owner's thumbnail); else the photo the cover is made from.
  const poster = ownCover ?? pkg?.thumbnailUrl ?? project?.reel?.coverUrl ?? pkg?.frames?.[pkg.frame];
  // "I posted it myself" (owner, 2026-12-12): on this page whenever the app has not posted it, even with Instagram connected.
  const manual = posting.loaded && (!posting.posts.length || Boolean(project?.postedAt));
  const save = job.downloadUrl ? <SaveFile url={job.downloadUrl} type="video/mp4" label="Save to phone" className="ui-btn secondary" openClassName="ui-btn secondary" onToast={onToast} /> : null;
  const fix = <Button kind="secondary" onClick={() => setSheet('fix')}>Fix something</Button>;
  let primary: React.ReactNode;
  // Tappable at once: the sheet says Loading until Instagram and YouTube have answered.
  if (!posting.loaded) primary = <Button kind="primary" block onClick={() => setSheet('post')}>Post it <IgGlyph /><YtGlyph /></Button>;
  else if (posting.canPost) primary = <Button kind="primary" block onClick={() => setSheet('post')}>Post it <IgGlyph />{posting.yt?.configured && <YtGlyph />}</Button>;
  else if (!posting.configured) primary = cap.ready ? <Button kind="primary" block onClick={() => void cap.copy()}>Copy caption</Button> : null;
  else primary = <Button kind="primary" block icon="plus" onClick={onMake}>Make the next reel</Button>;

  return <>
    <TopBar className="is-back"><Button href="#reels" icon="back">Reels</Button><Button icon="more" label="More changes" onClick={() => setView('more')} /></TopBar>
    <div className="ui-content ui-frame-step">
      <ol className="ui-steps" aria-label="Progress">
        {['Start', 'Check', 'Make'].map((step) => <li key={step} className="is-done"><span aria-hidden="true"><Icon name="check" /></span>{step}</li>)}
        <li className={done ? 'is-done' : 'is-current'} aria-current={done ? undefined : 'step'}><span aria-hidden="true">{done ? <Icon name="check" /> : 4}</span>Post</li>
      </ol>
      <Title title={title} help={help} />
      {project?.mediaCleanedAt && <Notice>{project.postedAt ? 'Posted, so its working files were cleared to save space. The reel itself is kept for 14 days after that.' : 'Not posted, so its videos were cleared to save space.'}</Notice>}
      {project?.cleanupNoticeAt && !project.keepMedia && !project.postedAt && !project.mediaCleanedAt && <Notice tone="warning"
        action={<Button small kind="secondary" onClick={() => void api.keepMedia(id, true).then(() => { reel.setProject({ ...project, keepMedia: true }); onToast('Kept. Its videos will not be deleted.'); }, (err) => onToast(errorText(err)))}>Keep</Button>}>
        Not posted in 14 days, so its videos will be deleted in 2 days to save space. Tap Keep to keep them.
      </Notice>}
      <ReelVideo src={job.previewUrl} poster={poster} seconds={job.finalSeconds} />
      {job.speeding && <Notice><p><Spinner /> Making the {job.speeding}x version… about a minute.</p></Notice>}
      {pkg?.state === 'failed' && <Notice tone="error" action={<Button small kind="secondary" onClick={remakePackage}>Try again</Button>}>The cover and caption could not be made.</Notice>}
      <PostStatus posting={posting} />
      {job.warnings?.map((warning) => <Notice key={warning} tone="warning">{warning}</Notice>)}
      {job.clipping && <Notice><p><Spinner /> Saving your edit… a minute or two.</p></Notice>}
      {job.clipFailed && !job.clipping && <Notice tone="warning">Your last edit could not be saved: {job.clipFailed}</Notice>}
      {job.editFailed && <Notice tone="warning">{job.editFailed === 'Stopped' ? 'You stopped your edit.' : 'Your last edit could not be made.'} This is the reel as it was before it.</Notice>}
      <List>
        {canEditVideo(me, job) && !done && <Row lead={<IconTile name="cut" />} title="Edit video" pill={<Pill status="tag">New</Pill>}
          sub={job.clipping ? 'Saving your edit…' : 'Split, cut and move clips · text, music, filters · fix words'} onClick={() => { if (!job.clipping) setView('edit'); }} />}
        <GuideRow state={guide} fileName={fileName} onOpen={() => setSheet('guide')} onToast={onToast} />
        <Row lead={<IconTile name={pkg?.state === 'running' ? undefined : 'image'} spinner={pkg?.state === 'running'} />} title="Cover & caption"
          sub={pkg?.state === 'running' ? 'Making them… about a minute' : !pkg ? 'Not made yet · tap to make them' : 'Made for you · tap to change'} onClick={() => setSheet('cover')} />
        {manual && <Row title="I posted it myself" sub={project?.postedAt ? 'Shows as posted in your reels' : 'Turn on after you post it'} chevron={false}
          trail={<Toggle checked={Boolean(project?.postedAt)} label="I posted it myself" onChange={(value) => void markPosted(value)} />} />}
      </List>
    </div>
    <ActionBar>
      {primary ?? save}
      <div className="ui-actions">{primary ? save : null}{fix}</div>
    </ActionBar>
    {sheets}
  </>;
}

/** The reel in its frame: the cover with a play button first (like the mock-up), the video once tapped. */
function ReelVideo({ src, poster, seconds }: { src?: string; poster?: string; seconds?: number }) {
  const [playing, setPlaying] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => setTries(0), [src]);
  if (!src) return poster ? <figure className="ui-media ui-media-fit"><img src={poster} alt="Reel cover" /></figure> : null;
  // If it fails to load (server restarting, file just swapped after a speed change), try again a few times.
  const url = tries ? `${src}${src.includes('?') ? '&' : '?'}try=${tries}` : src;
  return <figure className={cx('ui-media ui-media-fit', playing && 'is-playing')}>
    {playing || !poster
      ? <video key={url} src={url} poster={poster} controls playsInline autoPlay={playing} preload="metadata"
          onError={() => { if (tries < 4) window.setTimeout(() => setTries((n) => n + 1), 2000 * (tries + 1)); }} />
      : <><img src={poster} alt="Reel cover" /><Button icon="play" label="Play reel" onClick={() => setPlaying(true)} /></>}
    {!playing && poster && seconds ? <figcaption>{clock(seconds)}</figcaption> : null}
  </figure>;
}

/** Cover & caption: the cover (change it in the cover editor, save it), and the post caption and hashtags to edit or copy. */
function CoverSheet({ id, job, cap, ownCover, onOwnCover, onClose, onRemake, onToast }: { id: string; job: AutoJob; cap: Caption; ownCover?: string; onOwnCover: () => void; onClose: () => void; onRemake: () => void; onToast: (text: string) => void }) {
  const pkg = job.package;
  const close = () => { void cap.save().catch(() => undefined); onClose(); };
  return <Sheet title="Cover & caption" onClose={close} footer={cap.ready ? <>
    <Button kind="primary" block onClick={() => void cap.copy()}>Copy caption</Button>
    {cap.dirty && <Button block onClick={() => void cap.save().then(() => onToast('Caption saved'), (err) => onToast(errorText(err)))}>Save changes</Button>}
  </> : undefined}>
    {pkg?.state === 'running' && <Notice><p><Spinner /> Making the cover and caption… about a minute. You can close this.</p></Notice>}
    {pkg?.state === 'failed' && <Notice tone="error" action={<Button small kind="secondary" onClick={onRemake}>Try again</Button>}>The cover and caption could not be made.</Notice>}
    {!pkg && <Notice action={<Button small kind="secondary" onClick={onRemake}>Make them</Button>}>This reel has no cover and post caption yet.</Notice>}
    {ownCover && <div className="ui-split">
      <figure className="ui-media is-m"><img src={ownCover} alt="Reel cover" /></figure>
      <div><Button kind="secondary" block onClick={onOwnCover}>Change cover</Button></div>
    </div>}
    {pkg && pkg.state !== 'running' && !ownCover && <div className="ui-split">
      {pkg.thumbnailUrl && <figure className="ui-media is-m"><img src={pkg.thumbnailUrl} alt="Reel cover" /></figure>}
      <div>
        <Button kind="secondary" block onClick={() => { void cap.save().catch(() => undefined); go(`cover-${id}`); }}>Change cover</Button>
        {pkg.thumbnailDownloadUrl && <SaveFile key={pkg.thumbnailDownloadUrl} url={pkg.thumbnailDownloadUrl} type="image/jpeg" label="Save cover" className="ui-btn secondary block" onToast={onToast} />}
      </div>
    </div>}
    {cap.ready && <CaptionFields cap={cap} onToast={onToast} />}
  </Sheet>;
}
