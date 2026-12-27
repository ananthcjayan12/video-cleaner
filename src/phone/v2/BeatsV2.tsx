import React, { useEffect, useRef, useState } from 'react';
import { api, uploadFile, type AutoJob, type BeatChange, type BeatTo, type OwnItem, type ReelBeat } from '../../api';
import { sceneClock } from '../ReelScreen';
import { ActionBar, Button, Chips, Empty, List, Notice, Pill, Row, Spinner, Title, TopBar } from '../ui/blocks';
import { Icon } from '../ui/icons';
import { errorText, Loading } from './shared';

/**
 * "Change pictures" on a finished AI reel (owner, 2026-12-12: "there's no option to change it by hand"): every moment
 * of the reel with its frame and line; tap one and pick a new AI picture (say what it should show), one of your photos or
 * clips (or add one), or the face. Only those moments are made again, then the reel is put back together
 * (server/hybrid-beat-edit.ts). Same list as Redo scenes (D9).
 */
/** A miniature story (server/miniature.ts): no scenes to redo one by one and no face style; a note changes its plan. */
export const isMiniature = (job: AutoJob) => Boolean((job.options as { miniature?: unknown } | undefined)?.miniature);
export const isAiReel = (job: AutoJob) => Boolean((job.options as { hybrid?: unknown } | undefined)?.hybrid);

const baseId = (ownId: string) => ownId.replace(/-\d+$/, '');
const TO_LABEL: Record<BeatTo | 'keep', string> = { keep: 'Keep', ai: 'New AI picture', own: 'Mine', face: 'Face' };

function shows(beat: ReelBeat, own: OwnItem[]) {
  if (beat.shows === 'own') {
    const item = own.find((m) => m.id === baseId(beat.ownId ?? ''));
    return `Your ${item?.kind === 'video' || /-\d+$/.test(beat.ownId ?? '') ? 'clip' : 'photo'} ${baseId(beat.ownId ?? '')}`;
  }
  return { stick: 'Stick scene', ai: 'AI picture', face: 'Face', split: 'Face + picture' }[beat.shows];
}

export function BeatsPage({ id, backLabel, onBack, onJob, onToast }: { id: string; backLabel: string; onBack: () => void; onJob: (job: AutoJob) => void; onToast: (text: string) => void }) {
  const [beats, setBeats] = useState<ReelBeat[] | null>(null); const [own, setOwn] = useState<OwnItem[]>([]); const [error, setError] = useState('');
  const [pick, setPick] = useState<Record<string, Omit<BeatChange, 'id'>>>({});
  const [open, setOpen] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState('');
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { void api.reelBeats(id).then((r) => { setBeats(r.beats); setOwn(r.own); }, (err) => setError(errorText(err))); }, [id]);

  const set = (beatId: string, change: Omit<BeatChange, 'id'> | null) => setPick((now) => {
    const next = { ...now }; if (change) next[beatId] = change; else delete next[beatId]; return next;
  });
  const ready = Object.entries(pick).filter(([, c]) => c.to !== 'own' || c.ownId);
  const waiting = Object.values(pick).some((c) => c.to === 'own' && !c.ownId);

  async function addMedia(files: FileList | null) {
    const chosen = files?.[0]; if (!chosen || !open) return;
    const beatId = open;
    setUploading('Uploading… 0%');
    try {
      const uploadId = await uploadFile(chosen, ({ sent, size }) => setUploading(`Uploading… ${Math.round((sent / Math.max(1, size)) * 100)}%`));
      const { item } = await api.addReelMedia(id, uploadId);
      setOwn((now) => [...now, item]);
      set(beatId, { to: 'own', ownId: item.id });
    } catch (err) { onToast(errorText(err)); }
    setUploading('');
    if (file.current) file.current.value = '';
  }
  async function remake() {
    setBusy(true);
    try { const next = await api.redoBeats(id, ready.map(([beatId, c]) => ({ id: beatId, ...c, note: c.note?.trim() || undefined }))); onToast('Making your changes'); onJob(next); }
    catch (err) { onToast(errorText(err)); setBusy(false); }
  }

  const chosen = ready.map(([beatId, c]) => [beats?.find((b) => b.id === beatId), c] as const);
  const notes = [
    `${ready.length} change${ready.length === 1 ? '' : 's'}`,
    chosen.some(([beat]) => beat?.shows === 'stick') ? 'stick scenes drawn again' : '',
    chosen.some(([, c]) => c.to === 'face') ? 'new face clip' : '',
    'about 5 minutes',
  ].filter(Boolean).join(' · ');

  return <>
    <TopBar className="is-back"><Button icon="back" onClick={onBack}>{backLabel}</Button></TopBar>
    <div className="ui-content ui-frame-step">
      <Title title="Change pictures" help="Tap a moment, pick what shows. Only those are made again." />
      {error && <Notice tone="error">{error}</Notice>}
      {!beats && !error && <Loading text="Loading the moments…" />}
      {beats?.length === 0 && <Empty icon="image" title="Nothing to change here" text="This reel has no moments to change." />}
      {beats && beats.length > 0 && <List className="ui-list-compact-media">{beats.map((beat) => {
        const c = pick[beat.id];
        const thumb = <span className="ui-media is-s"><img src={`/api/projects/${id}/auto/beats/${beat.id}/thumb`} alt="" loading="lazy" /></span>;
        const title = `${sceneClock(beat.start)} · ${shows(beat, own)}`;
        const sub = beat.line ? `“${beat.line.slice(0, 90)}”` : '';
        const pill = c ? <Pill status="turn">{c.to === 'own' && c.ownId ? `Mine ${c.ownId}` : TO_LABEL[c.to]}</Pill> : <Pill status="tag">Keep</Pill>;
        if (open !== beat.id) return <Row key={beat.id} lead={thumb} title={title} sub={sub} pill={pill} onClick={() => setOpen(beat.id)} />;
        return <div key={beat.id} className="ui-row-expanded is-highlighted ui-beat">
          <Row lead={thumb} title={title} sub={beat.line ? `“${beat.line.slice(0, 160)}”` : ''} chevron={false} onClick={() => setOpen('')} />
          <Chips label="What shows here" value={c?.to ?? 'keep'} items={(['keep', ...beat.can] as Array<BeatTo | 'keep'>).map((to) => ({ id: to, label: TO_LABEL[to] }))}
            onChange={(to) => set(beat.id, to === 'keep' ? null : { to: to as BeatTo, ...(to === 'own' ? { ownId: c?.ownId } : {}), ...(to === 'ai' ? { note: c?.note ?? '' } : {}) })} />
          {c?.to === 'ai' && <div className="ui-field"><input value={c.note ?? ''} placeholder="What should it show? (optional)" aria-label="What should it show"
            onChange={(e) => set(beat.id, { ...c, note: e.target.value })} /></div>}
          {c?.to === 'own' && <>
            <div className="ui-covers" role="group" aria-label="Your photos and clips">
              {own.map((item) => <button key={item.id} type="button" className={c.ownId === item.id ? 'is-on' : undefined} aria-pressed={c.ownId === item.id}
                aria-label={`${item.kind === 'video' ? 'Clip' : 'Photo'} ${item.id}`} onClick={() => set(beat.id, { to: 'own', ownId: item.id })}>
                <img src={`/api/projects/${id}/auto/own/${item.id}/thumb`} alt="" loading="lazy" />{item.kind === 'video' && <span className="ui-beat-clip"><Icon name="play" /></span>}
              </button>)}
              <button type="button" aria-label="Add a photo or clip" disabled={Boolean(uploading)} onClick={() => file.current?.click()}>{uploading ? <Spinner /> : <Icon name="plus" />}</button>
            </div>
            <p className="ui-sheet-help">{uploading || (own.length ? 'Your uploads for this reel. A long clip: AI picks the part that fits this line.' : 'Add a photo or clip from your phone.')}</p>
          </>}
        </div>;
      })}</List>}
      <input ref={file} type="file" accept="image/*,video/*" hidden onChange={(e) => void addMedia(e.target.files)} />
    </div>
    <ActionBar note={ready.length ? notes : waiting ? 'Pick which of your photos or clips' : undefined}>
      <Button kind="primary" block disabled={!ready.length || busy || Boolean(uploading)} onClick={() => void remake()}>
        {busy ? 'Starting…' : ready.length ? `Make ${ready.length} change${ready.length === 1 ? '' : 's'}` : 'Pick a moment to change'}
      </Button>
    </ActionBar>
  </>;
}
