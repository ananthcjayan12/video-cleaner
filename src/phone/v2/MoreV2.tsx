import React, { useEffect, useId, useRef, useState } from 'react';
import { api, uploadFile, type AutoJob, type Me, type StickThumb, type ThumbHeadline } from '../../api';
import { usd } from '../../Accounts';
import { CARD_MIX, DEFAULT_FACE_STYLE, FACE_LABEL, faceStyleBody, type CardMix, type FaceStyle } from '../FaceStyle';
import { canRedo, SaveFile, SPEEDS, type ReelInfo } from '../ReelScreen';
import { Button, Chips, IconTile, List, Notice, Pill, Row, Section, Sheet, Spinner, Title, Toggle, TopBar, cx } from '../ui/blocks';
import { Icon } from '../ui/icons';
import type { GuideState } from './GuideV2';
import { isAiReel, isMiniature } from './BeatsV2';
import { errorText } from './shared';

/**
 * D8 More changes: everything on a finished reel that is not posting or fixing, one tap deeper so the reel page stays
 * calm. Speed, face + pictures (owner), the thumbnail (owner's AI reels), redo, PDF guide, posted, cost, delete.
 */
export type MoreOpen = 'cover' | 'speed' | 'face' | 'thumb' | 'scenes' | 'beats' | 'redo' | 'guide' | 'delete';

/** A camera reel can be edited again as face + pictures (not API reels, clip montages, or AI-face hybrids): the owner,
 *  and an account allowed to redo steps (what the server allows; owner, 2026-12-12: Dr. Athira's login did not see it). */
export const canFaceStyle = (job: AutoJob, me: Me | null) => canRedo(me) && !isMiniature(job) && job.profile !== 'api' && !job.options?.montage
  && (!(job.options as { hybrid?: unknown } | undefined)?.hybrid || Boolean(job.options?.cameraFace));
const speedText = (job: AutoJob) => job.speeding ? `Making ${job.speeding}x…` : (job.speed ?? 1) === 1 ? (job.builtSpeed ? `As made (${job.builtSpeed}x)` : 'Normal') : `${job.speed}x`;

export function MoreChanges({ job, me, project, guide, thumb, onBack, onOpen, onPosted }: {
  job: AutoJob; me: Me | null; project: ReelInfo | null; guide: GuideState; thumb: StickThumb | null | undefined;
  onBack: () => void; onOpen: (what: MoreOpen) => void; onPosted: (posted: boolean) => void;
}) {
  const owner = me?.role === 'admin';
  const redo = canRedo(me);
  const g = guide.guide;
  const cost = owner ? job.cost : undefined;
  return <>
    <TopBar className="is-back"><Button icon="back" onClick={onBack}>Your reel</Button></TopBar>
    <div className="ui-content">
      <Title title="More changes" help={project?.name} />
      <Section title="LOOK"><List>
        <Row title="Cover & caption" setting="" onClick={() => onOpen('cover')} />
        <Row title="Speed" setting={speedText(job)} onClick={() => onOpen('speed')} />
        {canFaceStyle(job, me) && <Row title="Face + pictures" setting={job.options?.cameraFace ? 'On' : 'Off'} onClick={() => onOpen('face')} />}
        {thumb && <Row title="Thumbnail" setting={thumb.url ? 'Made' : thumb.state === 'writing' ? 'Making…' : 'Not made'} onClick={() => onOpen('thumb')} />}
      </List></Section>
      {redo && <Section title="PARTS"><List>
        {isAiReel(job) ? <Row title="Change pictures" sub="Each moment: AI picture, your photo or the face" onClick={() => onOpen('beats')} />
          : !isMiniature(job) && <Row title="Redo scenes" sub="Pictures and cartoon clips, one by one" onClick={() => onOpen('scenes')} />}
        <Row title="Redo a step" sub="New pictures, re-cut, effects…" onClick={() => onOpen('redo')} />
      </List></Section>}
      <Section title="OTHER"><List>
        <Row title="PDF guide" setting={!g ? '' : g.hasPdf ? (g.keyword ? g.keyword.toUpperCase() : 'Added') : g.status === 'making' ? 'Making…' : 'Add one'} onClick={() => onOpen('guide')} />
        <Row title="I posted it myself" chevron={false} trail={<Toggle checked={Boolean(project?.postedAt)} label="I posted it myself" onChange={onPosted} />} />
        {cost && <Row title="Cost" pill={<Pill status="owner" />} setting={usd(cost.costUsd)} chevron={false}
          sub={`As a paid service ${usd(cost.apiUsd)} (~₹${Math.round(cost.apiUsd * 88)})${cost.estimated ? ' · some tokens estimated' : ''}`} />}
      </List></Section>
      <List><Row className="is-danger" lead={<IconTile name="trash" />} title="Delete this reel" chevron={false} onClick={() => onOpen('delete')} /></List>
    </div>
  </>;
}

/** Play the finished reel a little faster (made from the 1x reel each time, so it never stacks). */
export function SpeedSheet({ id, job, onJob, onClose, onToast }: { id: string; job: AutoJob; onJob: (job: AutoJob) => void; onClose: () => void; onToast: (text: string) => void }) {
  const current = job.speed ?? 1; const making = job.speeding;
  const pick = async (speed: number) => {
    if (speed === current || making) return;
    try {
      onJob(await api.setReelSpeed(id, speed));
      if (speed !== 1) { // wait for the faster copy
        const wait = async (): Promise<void> => { const next = await api.autoStatus(id); onJob(next); if (next.speeding) { await new Promise((r) => setTimeout(r, 2500)); return wait(); } };
        await wait(); onToast(`Reel is now ${speed}x`);
      } else onToast('Back to normal speed');
    } catch (err) { onToast(errorText(err)); }
  };
  const label = (speed: number) => speed === 1 ? (job.builtSpeed ? `As made (${job.builtSpeed}x)` : 'Normal') : job.builtSpeed ? `+${Math.round((speed - 1) * 100)}%` : `${speed}x`;
  return <Sheet title="Speed" onClose={onClose} footer={<Button kind="primary" block onClick={onClose}>Done</Button>}>
    <Chips items={SPEEDS.map((speed) => ({ id: String(speed), label: label(speed) }))} value={String(making ?? current)} onChange={(value) => void pick(Number(value))} label="Reel speed" />
    <p className="ui-sheet-help">{making ? <><Spinner /> Making the faster version… about a minute. You can close this.</>
      : job.builtSpeed ? `Your voice was made at ${job.builtSpeed}x before the reel was built. The other choices make it faster still.`
      : 'Faster narration: picture, voice, captions and music speed up together; the voice keeps its pitch.'}</p>
  </Sheet>;
}

/** Owner: re-edit a camera reel as "face + pictures" (her checked talk stays; the edit is made again). */
export function FaceStyleSheet({ id, again, onClose, onJob, onToast }: { id: string; again: boolean; onClose: () => void; onJob: (job: AutoJob) => void; onToast: (text: string) => void }) {
  const [style, setStyle] = useState<FaceStyle>(DEFAULT_FACE_STYLE); const [busy, setBusy] = useState(false);
  const set = (patch: Partial<FaceStyle>) => setStyle((now) => ({ ...now, ...patch }));
  const start = () => {
    setBusy(true);
    void api.faceStyleReel(id, faceStyleBody(style)).then((next) => { onToast('Editing it again as face + pictures…'); onJob(next); }).catch((err) => { onToast(errorText(err)); setBusy(false); });
  };
  const cards = style.cards ?? 'half';
  return <Sheet title={again ? 'Edit again: face + pictures' : 'Edit as face + pictures'} onClose={() => { if (!busy) onClose(); }} footer={<>
    <p>About 15–25 minutes. Your checked talk stays the same.</p>
    <Button kind="primary" block disabled={busy} onClick={start}>{busy ? 'Starting…' : 'Edit it this way'}</Button>
  </>}>
    <p className="ui-sheet-help">Lots of pictures, with you full screen coming back between them (it is your real video, nothing to hide), no Pixar clips. The pictures, cut, captions and cover are made again.</p>
    <div className="ui-field"><strong>How much of you</strong>
      <Chips items={(['none', 'less', 'half', 'more'] as const).map((value) => ({ id: value, label: FACE_LABEL[value] }))} value={style.face} onChange={(face) => set({ face })} label="How much of you" />
      <small>{style.face === 'none' ? 'Only pictures; your voice plays all through.' : 'You, full screen, coming back again and again between the pictures. It ends on you.'}</small></div>
    <div className="ui-field"><strong>How the pictures show</strong>
      <Chips items={(['few', 'half', 'many'] as const).map((value) => ({ id: value, label: CARD_MIX[value].label }))} value={cards} onChange={(value: CardMix) => set({ cards: value })} label="How the pictures show" />
      <small>{cards === 'few' ? 'Most pictures fill the screen; a few float as cards.' : cards === 'half' ? 'Half fill the screen, half float as cards with you talking, blurred, behind them.' : 'Most pictures float as cards with you talking, blurred, behind them.'}</small></div>
    <div className="ui-field"><strong>Stick-figure scenes</strong>
      <Chips items={[{ id: '0', label: 'None' }, { id: '1', label: '1 (rare)' }]} value={String(style.sticks)} onChange={(value) => set({ sticks: Number(value) })} label="Stick-figure scenes" /></div>
    <div className="ui-field"><strong>Blurred face behind picture cards</strong>
      <Chips items={[{ id: 'on', label: 'On' }, { id: 'off', label: 'Off' }]} value={style.faceBg ? 'on' : 'off'} onChange={(value) => set({ faceBg: value === 'on' })} label="Blurred face behind picture cards" />
      <small>{style.faceBg ? 'Smaller pictures float over your video, blurred, saying the same words.' : 'Smaller pictures float over a blurred copy of the picture.'}</small></div>
  </Sheet>;
}

/**
 * Owner's AI reels: a pose thumbnail with a Manglish headline (like Jithu's), made with the reel, never added to the
 * video. Another headline (one of the options, or edited) is set on the same photo in seconds.
 */
export function ThumbPage({ id, initial, onBack, onChange, onToast }: { id: string; initial: StickThumb; onBack: () => void; onChange: (thumb: StickThumb) => void; onToast: (text: string) => void }) {
  const ids = useId();
  const [thumb, setThumbState] = useState<StickThumb>(initial);
  const setThumb = (next: StickThumb) => { setThumbState(next); onChange(next); };
  const [notes, setNotes] = useState('');
  const [headline, setHeadline] = useState('');
  const [badge, setBadge] = useState('');
  const [fresh, setFresh] = useState(false);
  const [picked, setPicked] = useState<ThumbHeadline | null>(null);
  const [changing, setChanging] = useState(false);
  const [setting, setSetting] = useState(false);
  const pick = (option: ThumbHeadline) => { setPicked(option); setHeadline(option.lines.join('\n')); setBadge(option.badge ?? ''); };
  useEffect(() => {
    if (thumb.state !== 'writing') return;
    const timer = window.setTimeout(() => void api.stickThumbnailState(id).then((d) => { if (d.thumbnail) setThumb(d.thumbnail); }).catch(() => undefined), 4000);
    return () => window.clearTimeout(timer);
  }, [thumb, id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Camera reels: the photo is made from a frame of her video; another frame makes it again (Codex, a minute or two).
  const frames = thumb.frames;
  const [photo, setPhoto] = useState(false);
  const reshoot = (frame: number) => void api.stickThumbnailFrame(id, frame)
    .then(({ thumbnail: next }) => { setThumb({ ...next, frames }); setPhoto(false); }).catch((err) => onToast(errorText(err)));
  const write = () => void api.stickThumbnail(id, notes.trim() || undefined)
    .then(({ thumbnail: next }) => { setThumb(next); setNotes(''); setChanging(false); setFresh(false); }).catch((err) => onToast(errorText(err)));
  const draw = () => {
    const lines = headline.split('\n').map((line) => line.trim()).filter(Boolean);
    const same = picked && picked.lines.join('|') === lines.map((line) => line.toUpperCase()).join('|');
    setSetting(true);
    void api.drawStickThumbnail(id, { lines, highlight: same ? picked.highlight : [], badge: badge.trim() })
      .then(({ thumbnail: next }) => { setThumb(next); setChanging(false); }).catch((err) => onToast(errorText(err))).finally(() => setSetting(false));
  };
  const startChange = () => {
    const current = thumb.plan?.options.find((o) => o.lines.join('|') === thumb.text?.lines.join('|')) ?? thumb.plan?.options[0];
    if (current) pick(current);
    if (thumb.text) { setHeadline(thumb.text.lines.join('\n')); setBadge(thumb.text.badge ?? ''); }
    setChanging(true);
  };
  const options = Boolean(thumb.plan && changing && thumb.state !== 'writing');
  // "From my photo" (owner, 2026-12-12): a photo from the phone; AI makes it in the cover style, or it is used as it is.
  const [mine, setMine] = useState(false);
  const [minePhoto, setMinePhoto] = useState<{ file: File; url: string } | null>(null);
  const [restyle, setRestyle] = useState(true);
  const [mineNote, setMineNote] = useState('');
  const [sending, setSending] = useState('');
  const [fromMine, setFromMine] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  useEffect(() => () => { if (minePhoto) URL.revokeObjectURL(minePhoto.url); }, [minePhoto]);
  const choosePhoto = (files: FileList | null) => { const f = files?.[0]; if (f) setMinePhoto({ file: f, url: URL.createObjectURL(f) }); if (photoInput.current) photoInput.current.value = ''; };
  const openMine = () => { setMine(!mine); setFresh(false); setPhoto(false); if (!mine && !minePhoto) window.setTimeout(() => photoInput.current?.click(), 0); };
  const makeFromMine = async () => {
    if (!minePhoto) return;
    setSending('Uploading your photo…');
    try {
      const uploadId = await uploadFile(minePhoto.file);
      setSending('Starting…');
      const { thumbnail: next } = await api.stickThumbnailPhoto(id, uploadId, restyle, restyle ? mineNote.trim() || undefined : undefined);
      setFromMine(true); setThumb({ ...next, frames }); setMine(false); setMinePhoto(null); setMineNote('');
    } catch (err) { onToast(errorText(err)); }
    setSending('');
  };
  return <>
    <TopBar className="is-back"><Button icon="back" onClick={onBack}>More changes</Button></TopBar>
    <div className="ui-content">
      <Title title="Thumbnail" help="A separate image (it is not in the video): pick it as the cover when you post the reel." />
      {thumb.state === 'none' && <Button kind="primary" block onClick={write}>Make the thumbnail</Button>}
      {thumb.state === 'writing' && <Notice><p><Spinner /> {thumb.step === 'photo' && fromMine ? `Making the cover from your photo${restyle ? ' in your cover style' : ''}… a minute or two.` : thumb.step === 'photo' ? 'Making the photo from your video in the same style as your other covers… a minute or two.' : frames ? 'Writing the headline and checking the Malayalam (two AI passes), then the photo is made from your video… a minute or two.' : 'Writing the headline and checking the Malayalam (two AI passes), then Codex draws the side icons… a minute or two.'}</p></Notice>}
      {thumb.error && thumb.state !== 'writing' && <Notice tone="error" action={!thumb.url ? <Button small kind="secondary" onClick={write}>Try again</Button> : undefined}>{thumb.error}</Notice>}
      {thumb.url && <img className={cx('ui-thumb', (options || setting) && 'is-dim')} src={`${thumb.url}?inline=1`} alt="Reel thumbnail" />}
      {thumb.url && thumb.state !== 'writing' && !options && <>
        {thumb.iconError && <p className="ui-sheet-help">{thumb.iconError} Tap New thumbnail to try again.</p>}
        {thumb.notes && <p className="ui-sheet-help">Made for your request: “{thumb.notes}”</p>}
        <SaveFile url={thumb.url} type="image/jpeg" label="Save thumbnail" className="ui-btn primary block" onToast={onToast} />
        <div className="ui-actions">
          {thumb.plan && <Button kind="secondary" onClick={startChange}>Change the headline</Button>}
          <Button kind="secondary" icon="sparkle" onClick={() => setFresh(!fresh)}>New thumbnail</Button>
          {frames && <Button kind="secondary" icon="camera" onClick={() => setPhoto(!photo)}>Another photo</Button>}
          <Button kind="secondary" onClick={openMine}>From my photo</Button>
        </div>
        <input ref={photoInput} type="file" accept="image/*" hidden onChange={(e) => choosePhoto(e.target.files)} />
        {mine && <Section title="MAKE IT FROM MY PHOTO">
          <div className="ui-covers" role="group" aria-label="Your photo">
            {minePhoto && <button type="button" className="is-on" aria-pressed="true" aria-label="Your photo" onClick={() => photoInput.current?.click()}><img src={minePhoto.url} alt="" /></button>}
            <button type="button" aria-label={minePhoto ? 'Pick another photo' : 'Pick a photo'} onClick={() => photoInput.current?.click()}><Icon name="plus" /></button>
          </div>
          <div className="ui-choice ui-choice-wrapped">
            {([[true, 'In my cover style', 'AI re-makes it like your other covers; you stay the same.'], [false, 'Exactly as it is', 'Only the headline goes on top. It needs your face in it.']] as const).map(([value, title, help]) => (
              <button key={title} type="button" className={cx(restyle === value && 'is-on')} aria-pressed={restyle === value} onClick={() => setRestyle(value)}>
                <span><strong>{title}</strong><small>{help}</small></span><span className="ui-choice-mark" aria-hidden="true">{restyle === value && <Icon name="check" />}</span>
              </button>))}
          </div>
          {restyle && <div className="ui-field"><textarea rows={2} value={mineNote} onChange={(e) => setMineNote(e.target.value)} aria-label="Anything to change"
            placeholder="Anything to change? e.g. make the background the clinic (optional)" /></div>}
          <Button kind="primary" block disabled={!minePhoto || Boolean(sending)} onClick={() => void makeFromMine()}>{sending || 'Make the thumbnail'}</Button>
          <p className="ui-sheet-help">The headline stays · a minute or two.</p>
        </Section>}
        {photo && frames && <Section title="MAKE THE PHOTO FROM">
          <div className="ui-frames">{frames.map((url, n) => (
            <button key={url} type="button" className={cx(thumb.frame === n && 'is-on')} aria-pressed={thumb.frame === n} aria-label={`Frame ${n + 1}`} onClick={() => reshoot(n)}><img src={url} alt="" loading="lazy" /></button>
          ))}</div>
          <p className="ui-sheet-help">Pick a moment of your video. AI makes it into the cover photo, in the same style as your other covers; the headline stays.</p>
        </Section>}
        {fresh && <div className="ui-field"><label htmlFor={`${ids}-notes`}>What you want (optional)</label>
          <textarea id={`${ids}-notes`} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Say it replaces Tally. Use the pointing photo." />
          <small>{frames ? 'New headlines and the label, written again from the reel; the photo stays (Another photo changes it).' : 'New headlines, a new photo pose and the label, written again from the reel (about two minutes).'}</small>
          <Button kind="primary" block onClick={write}>Make a new thumbnail</Button></div>}
      </>}
      {options && <>
        <Section title="PICK A HEADLINE (BEST FIRST)">
          <div className="ui-choice ui-choice-wrapped">{thumb.plan!.options.map((option) => {
            const on = picked?.lines.join('|') === option.lines.join('|');
            return <button key={option.lines.join('|')} type="button" className={cx(on && 'is-on')} aria-pressed={on} onClick={() => pick(option)}>
              <span>{option.badge && <small>{option.badge}</small>}<strong>{option.lines.join(' / ')}</strong>{option.why && <small>{option.why}</small>}</span>
              <span className="ui-choice-mark" aria-hidden="true">{on && <Icon name="check" />}</span>
            </button>;
          })}</div>
        </Section>
        <div className="ui-field"><label htmlFor={`${ids}-headline`}>Headline, one line per row</label>
          <textarea id={`${ids}-headline`} rows={3} value={headline} onChange={(e) => setHeadline(e.target.value)} /></div>
        <div className="ui-field"><label htmlFor={`${ids}-badge`}>Label above it (empty = none)</label>
          <input id={`${ids}-badge`} value={badge} onChange={(e) => setBadge(e.target.value)} maxLength={26} placeholder="e.g. ERPNEXT · PART 2" /></div>
        <Button kind="primary" block disabled={!headline.trim() || setting} onClick={draw}>{setting ? 'Making…' : 'Use this headline'}</Button>
        <Button block onClick={() => setChanging(false)}>Keep the current one</Button>
        <div className="ui-field"><label htmlFor={`${ids}-again`}>Or write new headlines</label>
          <textarea id={`${ids}-again`} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Use the word പണി. Use the pointing photo." />
          <Button small kind="secondary" onClick={write}>Write again</Button></div>
      </>}
    </div>
  </>;
}
