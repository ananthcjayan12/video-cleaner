import React, { useEffect, useMemo, useRef, useState } from 'react';
import { api, type AutoJob, type ReelEditor } from '../../api';
import { flagsToIndexRanges, splitLines } from '../../../server/reel-edit';
import { draftSeconds, editSummary, layoutLines, skipSpans, timeToX, timelineWidth, xToTime, type LineView } from '../../reel-edit-view';
import { clock } from '../ReelScreen';
import { ActionBar, Button, Confirm, Empty, IconTile, List, Notice, Row, Sheet, Toggle, TopBar, cx } from '../ui/blocks';
import { Icon } from '../ui/icons';
import { errorText, Loading } from './shared';
import './edit.css';

/**
 * "Edit video" (owner, 2026-12-17; mock-ups in docs/video-editor-2026-12): a finished camera reel on a CapCut-style
 * timeline. Tap a line to cut it (or single words), tap a picture to switch it off, put cut lines back. The preview
 * jumps over what is cut; Save makes the reel again from the cutting step (server/reel-edit.ts). Loaded only when opened.
 */
type Editable = Extract<ReelEditor, { editable: true }>;
type Draft = { kept: boolean[]; pictures: Record<string, boolean> };
type Pick = { kind: 'line'; index: number } | { kind: 'picture'; id: string } | null;
const ZOOMS = [24, 40, 64];

export default function EditPage({ id, onBack, onJob, onToast, onPictures }: { id: string; onBack: () => void; onJob: (job: AutoJob) => void; onToast: (text: string) => void; onPictures?: () => void }) {
  const [data, setData] = useState<ReelEditor | null>(null); const [error, setError] = useState('');
  useEffect(() => { void api.reelEditor(id).then(setData, (err) => setError(errorText(err))); }, [id]);
  if (error) return <Shell onBack={onBack}><Notice tone="error">{error}</Notice></Shell>;
  if (!data) return <Shell onBack={onBack}><Loading text="Opening the editor…" /></Shell>;
  if (!data.editable) return <Shell onBack={onBack}><Empty icon="cut" title="This reel can't be edited here" text={data.why} /></Shell>;
  return <Editor id={id} data={data} onBack={onBack} onJob={onJob} onToast={onToast} onPictures={onPictures} />;
}

function Shell({ onBack, children }: { onBack: () => void; children: React.ReactNode }) {
  return <><TopBar className="is-back"><Button icon="back" onClick={onBack}>Your reel</Button></TopBar><div className="ui-content ui-frame-step">{children}</div></>;
}

function Editor({ id, data, onBack, onJob, onToast, onPictures }: { id: string; data: Editable; onBack: () => void; onJob: (job: AutoJob) => void; onToast: (text: string) => void; onPictures?: () => void }) {
  const { words, play, speed } = data;
  const lines = useMemo(() => splitLines(words), [words]);
  const start = useMemo<Draft>(() => {
    const kept = words.map(() => false); for (const [a, b] of data.keep) for (let i = a; i <= b; i += 1) kept[i] = true;
    return { kept, pictures: Object.fromEntries(data.pictures.map((p) => [p.id, p.on])) };
  }, [data, words]);
  const [history, setHistory] = useState<{ past: Draft[]; now: Draft; future: Draft[] }>({ past: [], now: start, future: [] });
  const draft = history.now;
  const change = (next: Draft) => setHistory((h) => ({ past: [...h.past, h.now].slice(-50), now: next, future: [] }));
  const undo = () => setHistory((h) => h.past.length ? { past: h.past.slice(0, -1), now: h.past[h.past.length - 1], future: [h.now, ...h.future] } : h);
  const redo = () => setHistory((h) => h.future.length ? { past: [...h.past, h.now], now: h.future[0], future: h.future.slice(1) } : h);
  const [zoom, setZoom] = useState(1); const pps = ZOOMS[zoom];
  const views = useMemo(() => layoutLines(words, draft.kept, play, speed, pps, lines), [words, draft.kept, play, speed, pps, lines]);
  const skips = useMemo(() => skipSpans(words, draft.kept, play, speed), [words, draft.kept, play, speed]);
  const summary = editSummary(lines, start.kept, draft.kept, start.pictures, draft.pictures);
  // The reel's real length, moved by what the edit takes out or puts back (the word-based estimate alone misses the
  // quiet at the start and end, so an untouched reel showed 0:37 for 0:38).
  const startSeconds = useMemo(() => draftSeconds(words, start.kept, speed, data.outro), [words, start, speed, data.outro]);
  const seconds = Math.max(0, (data.seconds ?? startSeconds) + draftSeconds(words, draft.kept, speed, data.outro) - startSeconds);
  const [pick, setPick] = useState<Pick>(null);
  const [sheet, setSheet] = useState<'' | 'save' | 'leave'>('');

  // ---- player + timeline, kept in step both ways ----
  const video = useRef<HTMLVideoElement>(null); const strip = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false); const [now, setNow] = useState(0);
  const programmatic = useRef(false); const touching = useRef(false);
  const viewsRef = useRef(views); viewsRef.current = views; const skipsRef = useRef(skips); skipsRef.current = skips;
  const follow = (t: number) => { const el = strip.current; if (!el || touching.current) return; programmatic.current = true; el.scrollLeft = timeToX(viewsRef.current, t); };
  useEffect(() => {
    if (!playing) return; let frame = 0;
    const tick = () => {
      const el = video.current; if (!el) return;
      const skip = skipsRef.current.find(([a, b]) => el.currentTime >= a - 0.02 && el.currentTime < b);
      if (skip) el.currentTime = skip[1];
      setNow(el.currentTime); follow(el.currentTime); frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame);
  }, [playing]);
  useEffect(() => { follow(video.current?.currentTime ?? 0); }, [pps]); // zoom keeps the same moment under the playhead
  const onScroll = () => {
    if (programmatic.current) { programmatic.current = false; return; }
    const el = strip.current; const v = video.current; if (!el || !v) return;
    const t = xToTime(viewsRef.current, el.scrollLeft); if (t === undefined) return;
    if (playing) v.pause();
    v.currentTime = t; setNow(t);
  };
  const toggle = () => { const v = video.current; if (!v) return; if (v.paused) void v.play().catch(() => undefined); else v.pause(); };
  const reelNow = Math.max(0, now - skips.filter(([, b]) => b <= now).reduce((sum, [a, b]) => sum + (b - a), 0)); // time in the edited reel

  // ---- edits ----
  const setWords = (a: number, b: number, on: boolean) => { const kept = [...draft.kept]; for (let i = a; i <= b; i += 1) kept[i] = on; change({ ...draft, kept }); };
  const line = pick?.kind === 'line' ? views[pick.index] : undefined;
  const picture = pick?.kind === 'picture' ? data.pictures.find((p) => p.id === pick.id) : undefined;
  const leave = () => (summary.changed ? setSheet('leave') : onBack());

  const lineOf = (wordIndex: number) => views.find((v) => wordIndex >= v.first && wordIndex <= v.last);
  const frame = (v: LineView) => v.reelStart !== undefined ? api.editorFrameUrl(id, 'reel', v.reelStart + 0.3)
    : data.sourceFrames ? api.editorFrameUrl(id, 'source', words[v.first].start + 0.3) : undefined;

  return <div className="ed">
    <TopBar className="ed-top">
      <Button icon="close" label="Close the editor" onClick={leave} />
      <div className="ed-title"><strong>Edit video</strong><span>{clock(seconds)}{data.slot ? ` · Goes out ${slotLabel(data.slot.at)}` : ''}</span></div>
      <Button kind="primary" small disabled={!summary.changed} onClick={() => { video.current?.pause(); setSheet('save'); }}>Save</Button>
    </TopBar>
    {data.editFailed && <Notice tone="warning">{data.editFailed === 'Stopped' ? 'You stopped your last edit.' : 'Your last edit could not be made.'} This is the reel as it was before it. Try again below.</Notice>}

    <figure className="ed-player" onClick={toggle}>
      <video ref={video} src={data.previewUrl} playsInline preload="auto" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
        onLoadedMetadata={() => follow(0)} />
      {!playing && <span className="ed-play" aria-hidden="true"><Icon name="play" /></span>}
    </figure>
    <div className="ed-transport">
      <Button icon={playing ? 'pause' : 'play'} label={playing ? 'Pause' : 'Play'} onClick={toggle} />
      <span>{clock(reelNow)} / {clock(seconds)}</span>
      <Button icon="undo" label="Undo" disabled={!history.past.length} onClick={undo} />
      <Button icon="redo" label="Redo" disabled={!history.future.length} onClick={redo} />
    </div>

    <div className="ed-timeline">
      <div className="ed-strip" ref={strip} onScroll={onScroll}
        onPointerDown={() => { touching.current = true; }} onPointerUp={() => { touching.current = false; }} onPointerCancel={() => { touching.current = false; }}
        onTouchStart={() => { touching.current = true; }} onTouchEnd={() => { touching.current = false; }}>
        <div className="ed-tracks" style={{ width: timelineWidth(views) }}>
          <div className="ed-track ed-pictures" aria-label="Pictures">
            {data.pictures.map((p) => {
              const v = lineOf(p.first); if (!v) return null;
              const gone = !draft.kept.slice(p.first, p.last + 1).some(Boolean);
              const x = v.state === 'cut' ? v.x : v.x + Math.min(v.w - 30, ((words[p.first].start - words[v.first].start) / v.seconds) * v.w);
              const w = v.state === 'cut' ? v.w : Math.max(44, Math.round(((p.at !== undefined && p.end !== undefined ? (p.end - p.at) * speed : 2.2)) * pps));
              return <button key={p.id} type="button" className={cx('ed-pic', !draft.pictures[p.id] && 'is-off', gone && 'is-gone', pick?.kind === 'picture' && pick.id === p.id && 'is-picked')}
                style={{ left: x, width: w }} aria-label={`Picture: ${p.title}${draft.pictures[p.id] ? '' : ' (off)'}`} onClick={() => setPick({ kind: 'picture', id: p.id })}>
                {p.image ? <img src={p.image} alt="" loading="lazy" /> : <Icon name="cut" />}
              </button>;
            })}
          </div>
          <div className="ed-track ed-talk" aria-label="Your talk">
            {views.map((v, i) => {
              const src = v.state !== 'cut' ? frame(v) : undefined;
              return <button key={v.first} type="button" className={cx('ed-line', `is-${v.state}`, pick?.kind === 'line' && pick.index === i && 'is-picked')} style={{ left: v.x, width: v.w }}
                aria-label={`${v.state === 'cut' ? 'Cut line' : 'Line'}: ${v.text}`} onClick={() => setPick({ kind: 'line', index: i })}>
                {src && <img src={src} alt="" loading="lazy" />}
                {v.state === 'cut' ? <Icon name="cut" /> : <span>{v.text}</span>}
              </button>;
            })}
          </div>
        </div>
      </div>
      <span className="ed-playhead" aria-hidden="true" />
      <div className="ed-zoom" role="group" aria-label="Zoom the timeline">
        <Button small icon="minus" label="Zoom out" disabled={zoom === 0} onClick={() => setZoom((z) => Math.max(0, z - 1))} />
        <Button small icon="plus" label="Zoom in" disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom((z) => Math.min(ZOOMS.length - 1, z + 1))} />
      </div>
    </div>

    <div className="ed-panel">
      {!pick && <p className="ed-hint">{data.ai ? 'Tap a line to cut it. The face, pictures and voice are cut together, so the lips stay in time.' : 'Tap a line to cut it, or a picture to switch it off.'} Cut lines stay as a small <Icon name="cut" /> so you can put them back.</p>}
      {line && <>
        <p className="ed-panel-head"><strong>{line.state === 'cut' ? 'Cut line' : 'This line'}</strong><span>Tap words to cut or keep them</span></p>
        <div className="ed-words">{words.slice(line.first, line.last + 1).map((word, k) => {
          const i = line.first + k;
          return <button key={word.id} type="button" className={cx('ed-word', !draft.kept[i] && 'is-cut')} aria-pressed={!draft.kept[i]} onClick={() => setWords(i, i, !draft.kept[i])}>{word.text}</button>;
        })}</div>
        {line.reelStart === undefined && line.state !== 'cut' && <p className="ed-note">Not in the reel yet: you'll see it after you save.</p>}
      </>}
      {picture && <div className="ed-picture">
        {picture.image ? <img src={picture.image} alt="" /> : <IconTile name="cut" />}
        <div><strong>{picture.title}</strong>
          <span>{!draft.kept.slice(picture.first, picture.last + 1).some(Boolean) ? 'Its line is cut, so it will not show.' : picture.locked ? (picture.kind === 'talking' ? 'Cut with the voice when you cut its words.' : 'To swap it for another picture, your photo or the face, use Change pictures.') : draft.pictures[picture.id] ? 'Shows over this line.' : 'Switched off: her video shows instead.'}</span></div>
      </div>}
    </div>

    <ActionBar>
      {line && <div className="ui-actions">
        {line.state === 'cut'
          ? <Button kind="primary" icon="undo" onClick={() => setWords(line.first, line.last, true)}>Put back line</Button>
          : <Button kind="danger" icon="trash" onClick={() => setWords(line.first, line.last, false)}>Delete line</Button>}
        <Button kind="secondary" onClick={() => setPick(null)}>Done</Button>
      </div>}
      {picture?.locked && <div className="ui-actions">
        {onPictures && <Button kind="primary" icon="image" onClick={() => (summary.changed ? onToast('Save or undo your cuts first, then change pictures.') : onPictures())}>Change pictures</Button>}
        <Button kind="secondary" onClick={() => setPick(null)}>Done</Button>
      </div>}
      {picture && !picture.locked && <div className="ui-actions">
        {draft.pictures[picture.id]
          ? <Button kind="danger" icon="trash" onClick={() => change({ ...draft, pictures: { ...draft.pictures, [picture.id]: false } })}>Switch off</Button>
          : <Button kind="primary" icon="image" onClick={() => change({ ...draft, pictures: { ...draft.pictures, [picture.id]: true } })}>Switch on</Button>}
        <Button kind="secondary" onClick={() => setPick(null)}>Done</Button>
      </div>}
      {!pick && <Button kind="primary" block disabled={!summary.changed} onClick={() => { video.current?.pause(); setSheet('save'); }}>{summary.changed ? 'Save changes' : 'No changes yet'}</Button>}
    </ActionBar>

    {sheet === 'save' && <SaveSheet id={id} data={data} draft={draft} seconds={seconds} summary={summary} onClose={() => setSheet('')} onJob={onJob} onToast={onToast} />}
    {sheet === 'leave' && <Confirm title="Leave without saving?" text="Your changes to this reel are not saved. The reel stays as it is." confirm="Leave" cancel="Keep editing" danger
      onConfirm={onBack} onCancel={() => setSheet('')} />}
  </div>;
}

function SaveSheet({ id, data, draft, seconds, summary, onClose, onJob, onToast }: {
  id: string; data: Editable; draft: Draft; seconds: number; summary: ReturnType<typeof editSummary>; onClose: () => void; onJob: (job: AutoJob) => void; onToast: (text: string) => void;
}) {
  const [normal, setNormal] = useState(!data.slot?.planTrial); // an edit means she checked it (owner, 2026-12-17)
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const rows: Array<{ icon: 'cut' | 'undo' | 'image'; text: string }> = [];
  if (summary.cutLines) rows.push({ icon: 'cut', text: `Removed ${plural(summary.cutLines, 'line')}` });
  if (summary.cutWords) rows.push({ icon: 'cut', text: `Cut ${plural(summary.cutWords, 'word')}${summary.cutLines ? ' from other lines' : ''}` });
  if (summary.backLines) rows.push({ icon: 'undo', text: `Put back ${plural(summary.backLines, 'line')}` });
  if (summary.backWords) rows.push({ icon: 'undo', text: `Put back ${plural(summary.backWords, 'word')}` });
  if (summary.picturesOff) rows.push({ icon: 'image', text: `Switched off ${plural(summary.picturesOff, 'picture')}` });
  if (summary.picturesOn) rows.push({ icon: 'image', text: `Switched on ${plural(summary.picturesOn, 'picture')}` });
  async function save() {
    setBusy(true); setError('');
    try {
      const job = await api.saveReelEdit(id, { version: data.version, keep: flagsToIndexRanges(draft.kept), pictures: draft.pictures, ...(data.slot ? { normal } : {}) });
      onToast('Making your edited reel'); onJob(job);
    } catch (err) { setError(errorText(err)); setBusy(false); }
  }
  return <Sheet title="Save your changes?" onClose={() => { if (!busy) onClose(); }} footer={<>
    <Button kind="primary" block disabled={busy} onClick={() => void save()}>{busy ? 'Starting…' : 'Save & make'}</Button>
    <Button block disabled={busy} onClick={onClose}>Keep editing</Button>
  </>}>
    <List>
      {rows.map((row) => <Row key={row.text} lead={<IconTile name={row.icon} />} title={row.text} />)}
      <Row lead={<IconTile name="film" />} title={`New length about ${clock(seconds)}`} sub={data.seconds ? `Now ${clock(data.seconds)}` : undefined} />
      <Row lead={<IconTile name="image" />} title="No new pictures are made" sub={data.ai ? 'Face, pictures and voice are cut together; captions and effects are redone to fit' : 'Captions and effects are redone to fit'} />
      {data.slot && <Row lead={<IconTile name="clock" />} title={`Goes out ${slotLabel(data.slot.at)}`} sub={data.slot.kept ? 'Waits for you to post it' : 'It waits for this edit if needed'} />}
      {data.slot && <Row title="Post as a normal reel" sub={normal ? 'You checked it. Off = trial reel' : 'Goes out as a trial reel'} chevron={false}
        trail={<Toggle checked={normal} label="Post as a normal reel" onChange={setNormal} />} />}
    </List>
    <Notice>Takes a few minutes. {data.slot ? 'If it fails, your reel as it is now goes out instead.' : 'If it fails, the reel stays as it is now.'}</Notice>
    {error && <Notice tone="error">{error}</Notice>}
  </Sheet>;
}

/** "today 7:00 pm", "tomorrow 9:00 am" or "Fri 7:00 pm" in this phone's time zone. */
function slotLabel(iso: string) {
  const at = new Date(iso); const day = (d: Date) => d.toDateString();
  const today = new Date(); const tomorrow = new Date(Date.now() + 86_400_000);
  const time = at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).toLowerCase();
  const when = day(at) === day(today) ? 'today' : day(at) === day(tomorrow) ? 'tomorrow' : at.toLocaleDateString([], { weekday: 'short' });
  return `${when} ${time}`;
}
