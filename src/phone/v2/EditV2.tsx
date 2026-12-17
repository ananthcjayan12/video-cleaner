import React, { useEffect, useMemo, useRef, useState } from 'react';
import { api, uploadFile, type AutoJob, type EditorAdd, type ReelEditor } from '../../api';
import { flagsToIndexRanges, splitLines } from '../../../server/reel-edit';
import { draftSeconds, editSummary, layoutLines, skipSpans, timeToX, timelineWidth, xToTime, type LineView } from '../../reel-edit-view';
import { clock } from '../ReelScreen';
import { ActionBar, Button, Confirm, Empty, IconTile, List, Notice, Row, Seg, Sheet, Spinner, Toggle, TopBar, cx } from '../ui/blocks';
import { Icon } from '../ui/icons';
import { errorText, Loading } from './shared';
import './edit.css';

/**
 * "Edit video" (owner, 2026-12-17; mock-ups in docs/video-editor-2026-12): a finished camera reel on a CapCut-style
 * timeline. Tap a line to cut it (or single words), tap a picture to switch it off, put cut lines back. The preview
 * jumps over what is cut; Save makes the reel again from the cutting step (server/reel-edit.ts). Loaded only when opened.
 */
type Editable = Extract<ReelEditor, { editable: true }>;
/** A picture added on a line: what is sent, plus what the phone shows until it is made (her file, previewed locally). */
type AddDraft = EditorAdd & { key: string; name?: string; kind?: 'image' | 'video'; preview?: string };
type Draft = { kept: boolean[]; pictures: Record<string, boolean>; texts: Record<number, string>; adds: AddDraft[] };
type Pick = { kind: 'line'; index: number } | { kind: 'picture'; id: string } | { kind: 'add'; key: string } | null;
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
    return { kept, pictures: Object.fromEntries(data.pictures.map((p) => [p.id, p.on])), texts: {}, adds: [] };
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
  const fixed = Object.keys(draft.texts).length;
  const dirty = summary.changed || fixed > 0 || draft.adds.length > 0;
  // The reel's real length, moved by what the edit takes out or puts back (the word-based estimate alone misses the
  // quiet at the start and end, so an untouched reel showed 0:37 for 0:38).
  const startSeconds = useMemo(() => draftSeconds(words, start.kept, speed, data.outro), [words, start, speed, data.outro]);
  const seconds = Math.max(0, (data.seconds ?? startSeconds) + draftSeconds(words, draft.kept, speed, data.outro) - startSeconds);
  const [pick, setPick] = useState<Pick>(null);
  const [sheet, setSheet] = useState<'' | 'save' | 'leave' | 'add'>('');
  const [mode, setMode] = useState<'cut' | 'fix'>('cut'); const [fixing, setFixing] = useState<number | null>(null);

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
  const setWords = (a: number, b: number, on: boolean) => {
    const kept = [...draft.kept]; for (let i = a; i <= b; i += 1) kept[i] = on;
    // a picture added on a line that is now wholly cut goes with it
    change({ ...draft, kept, adds: draft.adds.filter((add) => kept.slice(add.first, add.last + 1).some(Boolean)) });
  };
  const fixWord = (i: number, text: string) => {
    const texts = { ...draft.texts }; const clean = text.replace(/\s+/g, ' ').trim();
    if (!clean || clean === words[i].text) delete texts[i]; else texts[i] = clean;
    change({ ...draft, texts }); setFixing(null);
  };
  const line = pick?.kind === 'line' ? views[pick.index] : undefined;
  const picture = pick?.kind === 'picture' ? data.pictures.find((p) => p.id === pick.id) : undefined;
  const added = pick?.kind === 'add' ? draft.adds.find((a) => a.key === pick.key) : undefined;
  const addOn = (v: LineView) => draft.adds.find((a) => a.first <= v.last && a.last >= v.first);
  const leave = () => (dirty ? setSheet('leave') : onBack());

  const lineOf = (wordIndex: number) => views.find((v) => wordIndex >= v.first && wordIndex <= v.last);
  const frame = (v: LineView) => v.reelStart !== undefined ? api.editorFrameUrl(id, 'reel', v.reelStart + 0.3)
    : data.sourceFrames ? api.editorFrameUrl(id, 'source', words[v.first].start + 0.3) : undefined;

  return <div className="ed">
    <TopBar className="ed-top">
      <Button icon="close" label="Close the editor" onClick={leave} />
      <div className="ed-title"><strong>Edit video</strong><span>{clock(seconds)}{data.slot ? ` · Goes out ${slotLabel(data.slot.at)}` : ''}</span></div>
      <Button kind="primary" small disabled={!dirty} onClick={() => { video.current?.pause(); setSheet('save'); }}>Save</Button>
    </TopBar>
    {Boolean(data.clipEdits) && <Notice>Saving here makes the reel again from your words, so your clip edits ({data.clipEdits} clips) are taken off.</Notice>}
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
            {draft.adds.map((add) => {
              const v = lineOf(add.first); if (!v) return null;
              return <button key={add.key} type="button" className={cx('ed-pic', 'is-new', pick?.kind === 'add' && pick.key === add.key && 'is-picked')} style={{ left: v.x, width: Math.max(44, v.w) }}
                aria-label={`Added picture: ${addTitle(add)}`} onClick={() => setPick({ kind: 'add', key: add.key })}>
                {add.preview && add.kind === 'image' ? <img src={add.preview} alt="" /> : <Icon name={add.to === 'ai' ? 'sparkle' : 'camera'} />}
              </button>;
            })}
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
      {!pick && <p className="ed-hint">{data.ai ? 'Tap a line to cut it, fix a word or add a picture. The face, pictures and voice are cut together, so the lips stay in time.' : `Tap a line to cut it, fix a word${data.canAdd ? ' or add a picture' : ''}. Tap a picture to switch it off.`} Cut lines stay as a small <Icon name="cut" /> so you can put them back.</p>}
      {line && <>
        <div className="ed-panel-head"><strong>{line.state === 'cut' ? 'Cut line' : 'This line'}</strong>
          <Seg label="What tapping a word does" value={mode} onChange={setMode} items={[{ id: 'cut', label: 'Cut words' }, { id: 'fix', label: 'Fix spelling' }]} /></div>
        <div className="ed-words">{words.slice(line.first, line.last + 1).map((word, k) => {
          const i = line.first + k; const text = draft.texts[i] ?? word.text;
          return <button key={word.id} type="button" className={cx('ed-word', !draft.kept[i] && 'is-cut', draft.texts[i] !== undefined && 'is-fixed')} aria-pressed={mode === 'cut' ? !draft.kept[i] : undefined}
            aria-label={mode === 'fix' ? `Fix the spelling of ${text}` : undefined} onClick={() => (mode === 'fix' ? setFixing(i) : setWords(i, i, !draft.kept[i]))}>{text}</button>;
        })}</div>
        <p className="ed-note">{mode === 'fix' ? 'Tap a word to fix how it is spelt in the captions. The voice stays the same.' : 'Tap words to cut or keep them.'}</p>
        {line.reelStart === undefined && line.state !== 'cut' && <p className="ed-note">Not in the reel yet: you'll see it after you save.</p>}
      </>}
      {added && <div className="ed-picture">
        {added.preview && added.kind === 'image' ? <img src={added.preview} alt="" /> : <IconTile name={added.to === 'ai' ? 'sparkle' : 'camera'} />}
        <div><strong>{addTitle(added)}</strong><span>{added.note || added.name || 'Shows over this line.'} You'll see it after you save.</span></div>
      </div>}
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
        {line.state !== 'cut' && data.canAdd && (addOn(line)
          ? <Button kind="secondary" icon="image" onClick={() => setPick({ kind: 'add', key: addOn(line)!.key })}>Its picture</Button>
          : <Button kind="secondary" icon="plus" onClick={() => setSheet('add')}>Add picture</Button>)}
        <Button kind="secondary" onClick={() => setPick(null)}>Done</Button>
      </div>}
      {added && <div className="ui-actions">
        <Button kind="danger" icon="trash" onClick={() => { change({ ...draft, adds: draft.adds.filter((a) => a.key !== added.key) }); setPick(null); }}>Remove</Button>
        <Button kind="secondary" onClick={() => setPick(null)}>Done</Button>
      </div>}
      {picture?.locked && <div className="ui-actions">
        {onPictures && <Button kind="primary" icon="image" onClick={() => (dirty ? onToast('Save or undo your cuts first, then change pictures.') : onPictures())}>Change pictures</Button>}
        <Button kind="secondary" onClick={() => setPick(null)}>Done</Button>
      </div>}
      {picture && !picture.locked && <div className="ui-actions">
        {draft.pictures[picture.id]
          ? <Button kind="danger" icon="trash" onClick={() => change({ ...draft, pictures: { ...draft.pictures, [picture.id]: false } })}>Switch off</Button>
          : <Button kind="primary" icon="image" onClick={() => change({ ...draft, pictures: { ...draft.pictures, [picture.id]: true } })}>Switch on</Button>}
        <Button kind="secondary" onClick={() => setPick(null)}>Done</Button>
      </div>}
      {!pick && <Button kind="primary" block disabled={!dirty} onClick={() => { video.current?.pause(); setSheet('save'); }}>{dirty ? 'Save changes' : 'No changes yet'}</Button>}
    </ActionBar>

    {sheet === 'save' && <SaveSheet id={id} data={data} draft={draft} seconds={seconds} summary={summary} onClose={() => setSheet('')} onJob={onJob} onToast={onToast} />}
    {sheet === 'add' && line && <AddSheet id={id} data={data} line={line} onClose={() => setSheet('')} onToast={onToast}
      onAdd={(add) => { const key = `a${Date.now()}`; change({ ...draft, adds: [...draft.adds, { ...add, key, first: line.first, last: line.last }] }); setSheet(''); setPick({ kind: 'add', key }); }} />}
    {fixing !== null && <FixSheet word={words[fixing].text} now={draft.texts[fixing] ?? words[fixing].text} onSave={(text) => fixWord(fixing, text)} onClose={() => setFixing(null)} />}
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
  const rows: Array<{ icon: 'cut' | 'undo' | 'image' | 'captions'; text: string }> = [];
  if (summary.cutLines) rows.push({ icon: 'cut', text: `Removed ${plural(summary.cutLines, 'line')}` });
  if (summary.cutWords) rows.push({ icon: 'cut', text: `Cut ${plural(summary.cutWords, 'word')}${summary.cutLines ? ' from other lines' : ''}` });
  if (summary.backLines) rows.push({ icon: 'undo', text: `Put back ${plural(summary.backLines, 'line')}` });
  if (summary.backWords) rows.push({ icon: 'undo', text: `Put back ${plural(summary.backWords, 'word')}` });
  if (summary.picturesOff) rows.push({ icon: 'image', text: `Switched off ${plural(summary.picturesOff, 'picture')}` });
  if (summary.picturesOn) rows.push({ icon: 'image', text: `Switched on ${plural(summary.picturesOn, 'picture')}` });
  if (draft.adds.length) rows.push({ icon: 'image', text: `Added ${plural(draft.adds.length, 'picture')}` });
  const fixes = Object.keys(draft.texts).length;
  if (fixes) rows.push({ icon: 'captions', text: `Fixed the spelling of ${plural(fixes, 'word')}` });
  const aiPictures = draft.adds.filter((a) => a.to === 'ai').length;
  async function save() {
    setBusy(true); setError('');
    try {
      const adds = draft.adds.map(({ first, last, to, note, mediaId }) => ({ first, last, to, ...(note ? { note } : {}), ...(mediaId ? { mediaId } : {}) }));
      const job = await api.saveReelEdit(id, { version: data.version, keep: flagsToIndexRanges(draft.kept), pictures: draft.pictures, texts: draft.texts, adds, ...(data.slot ? { normal } : {}) });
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
      {aiPictures
        ? <Row lead={<IconTile name="sparkle" />} title={`${plural(aiPictures, 'new AI picture is', 'new AI pictures are')} made`} sub="A few more minutes; the rest of the reel stays as it is" />
        : <Row lead={<IconTile name="image" />} title="No AI pictures are made" sub={data.ai ? 'Face, pictures and voice are cut together; captions and effects are redone to fit' : 'Captions and effects are redone to fit'} />}
      {data.slot && <Row lead={<IconTile name="clock" />} title={`Goes out ${slotLabel(data.slot.at)}`} sub={data.slot.kept ? 'Waits for you to post it' : 'It waits for this edit if needed'} />}
      {data.slot && <Row title="Post as a normal reel" sub={normal ? 'You checked it. Off = trial reel' : 'Goes out as a trial reel'} chevron={false}
        trail={<Toggle checked={normal} label="Post as a normal reel" onChange={setNormal} />} />}
    </List>
    <Notice>Takes a few minutes. {data.slot ? 'If it fails, your reel as it is now goes out instead.' : 'If it fails, the reel stays as it is now.'}</Notice>
    {error && <Notice tone="error">{error}</Notice>}
  </Sheet>;
}

const addTitle = (add: AddDraft) => (add.to === 'ai' ? 'New AI picture' : add.kind === 'video' ? 'Your clip' : 'Your photo');

/** Add a picture on a line: a photo or clip from the phone, or a new AI picture (what it should show is optional). */
function AddSheet({ id, data, line, onAdd, onClose, onToast }: {
  id: string; data: Editable; line: LineView; onAdd: (add: Omit<AddDraft, 'key' | 'first' | 'last'>) => void; onClose: () => void; onToast: (text: string) => void;
}) {
  const [note, setNote] = useState(''); const [uploading, setUploading] = useState(''); const file = useRef<HTMLInputElement>(null);
  // AI reels: a line on the AI face cannot take a picture here (the face would have to be made again around it).
  const face = data.ai ? data.pictures.find((p) => p.kind === 'talking' && line.first >= p.first && line.first <= p.last) : undefined;
  async function pick(files: FileList | null) {
    const chosen = files?.[0]; if (!chosen) return;
    try {
      setUploading('Uploading… 0%');
      const uploadId = await uploadFile(chosen, ({ sent, size }) => setUploading(`Uploading… ${Math.round((sent / Math.max(1, size)) * 100)}%`));
      const { item } = await api.addEditorMedia(id, uploadId);
      if (item.kind === 'audio') { onToast('That is a sound, not a photo or clip.'); setUploading(''); return; }
      onAdd({ to: 'own', mediaId: item.id, name: item.name, kind: item.kind, preview: item.kind === 'image' ? URL.createObjectURL(chosen) : undefined });
    } catch (err) { onToast(errorText(err)); setUploading(''); }
  }
  return <Sheet title="Add a picture" onClose={() => { if (!uploading) onClose(); }} footer={face ? <Button block onClick={onClose}>Close</Button> : <>
    <Button kind="primary" block icon="sparkle" disabled={Boolean(uploading)} onClick={() => onAdd({ to: 'ai', ...(note.trim() ? { note: note.trim() } : {}) })}>Add a new AI picture</Button>
    <Button block disabled={Boolean(uploading)} onClick={onClose}>Cancel</Button>
  </>}>
    <p className="ed-add-line">“{line.text}”</p>
    {face ? <Notice tone="warning">This line is on the AI face. To show a picture here, swap the face in Change pictures.</Notice> : <>
      <List>
        <Row lead={<IconTile name="camera" />} title="Photo or clip from your phone" sub={uploading || 'Shown over this line'} trail={uploading ? <Spinner /> : undefined} onClick={() => { if (!uploading) file.current?.click(); }} />
      </List>
      <div className="ui-field"><label htmlFor="ed-add-note">Or a new AI picture. What should it show? (optional)</label>
        <textarea id="ed-add-note" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Leave empty and it shows what the line says" /></div>
      <p className="ed-note">{data.ai ? 'It shows in place of what is there now, for this line.' : 'A picture already on this line makes way for it.'}</p>
      <input ref={file} type="file" accept="image/*,video/*" hidden onChange={(e) => void pick(e.target.files)} />
    </>}
  </Sheet>;
}

/** Fix how a word is spelt in the captions (the voice is not changed). */
function FixSheet({ word, now, onSave, onClose }: { word: string; now: string; onSave: (text: string) => void; onClose: () => void }) {
  const [text, setText] = useState(now);
  return <Sheet title="Fix the spelling" onClose={onClose} footer={<>
    <Button kind="primary" block disabled={!text.trim()} onClick={() => onSave(text)}>Save word</Button>
    {now !== word && <Button block onClick={() => onSave(word)}>Back to “{word}”</Button>}
    <Button block onClick={onClose}>Cancel</Button>
  </>}>
    <div className="ui-field"><label htmlFor="ed-fix-word">How it should read in the captions</label>
      <input id="ed-fix-word" value={text} maxLength={40} autoFocus onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && text.trim()) onSave(text); }} /></div>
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
