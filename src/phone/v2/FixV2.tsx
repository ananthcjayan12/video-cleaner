import React, { useEffect, useId, useRef, useState } from 'react';
import { api, type AutoJob, type FeedbackPlan, type Me, type ReelScene, type SceneAction } from '../../api';
import { USUAL_BROLL_SHARE } from '../BrollShare';
import { useVoiceNote } from '../DirectorNotes';
import { actionLabel, canRedo, FEEDBACK_ACTION, FEEDBACK_STEP, FreshPicturesSwitch, offersFreshPictures, REDO_STEPS, SCENE_KIND, sceneClock } from '../ReelScreen';
import { ActionBar, Button, Chips, Empty, IconTile, List, Notice, Pill, Row, Sheet, Spinner, Title, TopBar, cx } from '../ui/blocks';
import { Icon, type IconName } from '../ui/icons';
import { isAiReel, isMiniature } from './BeatsV2';
import { errorText, Loading } from './shared';

/**
 * "Fix something" on a finished reel (D6 the ask, D7 the plan, D9 redo scenes, redo a step). The same calls as the old
 * "Tell us what to change", "Redo scenes" and "Redo a step" cards; the ask, scenes and steps only for logins that had them
 * (owner, or an account with redo switched on). Only the parts that need it are made again.
 */
export type FixOpen = 'caption' | 'newCover' | 'speed' | 'more' | 'shorter' | 'beats';

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function FixSheet({ id, job, me, text, onText, onClose, onOpen, onJob, onToast }: {
  id: string; job: AutoJob; me: Me | null; text: string; onText: React.Dispatch<React.SetStateAction<string>>;
  onClose: () => void; onOpen: (what: FixOpen) => void; onJob: (job: AutoJob) => void; onToast: (text: string) => void;
}) {
  const redo = canRedo(me);
  const [plan, setPlan] = useState<FeedbackPlan | null>(null);
  const [busy, setBusy] = useState<'' | 'plan' | 'apply'>('');
  const [error, setError] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  const add = (line: string) => { onText((now) => [now.trim(), line].filter(Boolean).join('\n')); setPlan(null); window.setTimeout(() => box.current?.focus(), 0); };
  const voice = useVoiceNote(add);
  const hasReview = (job.stages ?? []).some((stage) => stage.id === 'review');

  /** A miniature story starts at once: the director changes its last plan by the note. */
  async function fixStory() {
    setBusy('apply'); setError('');
    try { const next = await api.fixMiniature(id, text.trim()); onToast('Making your changes'); onText(''); onClose(); onJob(next); }
    catch (err) { setError(errorText(err)); setBusy(''); }
  }
  async function check() {
    if (isMiniature(job)) return fixStory();
    setBusy('plan'); setError(''); setPlan(null);
    try { setPlan(await api.reelFeedback(id, text)); } catch (err) { setError(errorText(err)); }
    setBusy('');
  }
  async function apply() {
    setBusy('apply');
    try { const next = await api.applyFeedback(id); onToast('Making your changes'); onText(''); onJob(next); }
    catch (err) { setError(errorText(err)); setBusy(''); }
  }

  if (plan) {
    const nothing = !plan.scenes.length && !plan.from;
    return <Sheet title="Here's the plan" onBack={() => setPlan(null)} onClose={() => { if (busy !== 'apply') onClose(); }} footer={<>
      {!nothing && <Button kind="primary" block disabled={busy !== ''} onClick={() => void apply()}>{busy === 'apply' ? 'Starting…' : 'Make these changes'}</Button>}
      <Button block disabled={busy === 'apply'} onClick={() => setPlan(null)}>Change my note</Button>
    </>}>
      <blockquote className="ui-sunk">“{text.trim()}”</blockquote>
      {plan.summary && <p className="ui-sheet-help">{plan.summary}</p>}
      {!nothing && <List>
        {plan.scenes.map((change, n) => <Row key={change.sceneId} className="ui-row-wrap" lead={<IconTile>{n + 1}</IconTile>} title={capital(FEEDBACK_ACTION[change.action] ?? change.action)}
          sub={[change.sceneId, change.note?.slice(0, 160)].filter(Boolean).join(' · ')} />)}
        {plan.from && <Row className="ui-row-wrap" lead={<IconTile>{plan.scenes.length + 1}</IconTile>} title={capital(FEEDBACK_STEP[plan.from] ?? plan.from)} sub={plan.fromNote?.slice(0, 180)} />}
        <Row lead={<IconTile name="check" />} title="Everything else stays" sub="Only these parts are made again." />
      </List>}
      {plan.cannot && <Notice tone="warning">Can't do: {plan.cannot}</Notice>}
      {nothing && <Notice>Nothing to change was found in your note. Say it another way.</Notice>}
      {error && <Notice tone="error">{error}</Notice>}
    </Sheet>;
  }

  const tiles: Array<{ icon: IconName; label: string; run: () => void } | false> = [
    // AI reels: change the pictures by hand, moment by moment (BeatsV2); other reels: say it in the note.
    redo && (isAiReel(job) ? { icon: 'image', label: 'Change pictures', run: () => onOpen('beats') } : { icon: 'image', label: 'Different pictures', run: () => add('Use different pictures.') }),
    { icon: 'sparkle', label: 'New cover', run: () => onOpen('newCover') },
    redo && { icon: 'captions', label: 'Fix captions', run: () => add('Fix the captions.') },
    { icon: 'doc', label: 'Post caption', run: () => onOpen('caption') },
    { icon: 'clock', label: 'Speed', run: () => onOpen('speed') },
    redo && hasReview && { icon: 'cut', label: 'Make it shorter', run: () => onOpen('shorter') },
  ];
  const recording = voice.status === 'recording';
  return <Sheet title="What should change?" onClose={() => { if (busy === '') onClose(); }} footer={redo ? <>
    <p>{isMiniature(job) ? 'Only what you ask for is made again. The spoken lines stay the same.' : 'We show you the plan before changing anything.'}</p>
    <Button kind="primary" block disabled={!text.trim() || busy !== '' || voice.status !== ''} onClick={() => void check()}>{busy === 'plan' ? 'Reading your note…' : busy === 'apply' ? 'Starting…' : 'Fix it'}</Button>
  </> : undefined}>
    {redo && <div className={cx('ui-ask', recording && 'is-recording')}>
      {recording
        ? <>Recording {voice.clock}<Button icon="check" label="Stop recording" onClick={voice.stop} /></>
        : <><textarea ref={box} rows={3} value={text} disabled={busy !== '' || voice.status === 'writing'} aria-label="What should change"
            placeholder="e.g. The picture at 0:08 is wrong. Show a real photo instead." onChange={(e) => { onText(e.target.value); setPlan(null); }} />
          <Button icon="mic" label="Say it instead" disabled={busy !== '' || voice.status === 'writing'} onClick={() => void voice.start()} /></>}
    </div>}
    {voice.status === 'writing' && <p className="ui-sheet-help"><Spinner /> Writing down your voice note…</p>}
    {recording && <p className="ui-sheet-help">Say what to change, in any language, like you'd tell an editor. Tap ✓ when done.</p>}
    {voice.error && <Notice tone="error">{voice.error}</Notice>}
    {error && <Notice tone="error">{error}</Notice>}
    <section className="ui-section"><header><h2>QUICK FIXES</h2></header>
      <div className="ui-choice is-grid">
        {tiles.filter((tile): tile is Exclude<typeof tile, false> => Boolean(tile)).map((tile) => (
          <button key={tile.label} type="button" disabled={busy !== ''} onClick={tile.run}><Icon name={tile.icon} /><span><strong>{tile.label}</strong></span></button>
        ))}
      </div>
    </section>
    <List><Row title="More changes" sub={redo ? isMiniature(job) ? 'Redo a step, PDF guide, delete' : 'Scenes, redo a step, PDF guide, delete' : 'Speed, PDF guide, posted, delete'} onClick={() => onOpen('more')} /></List>
  </Sheet>;
}

const MINIATURE_STEPS: Array<[string, string, string]> = [
  ['hybrid-plan', 'Direct the reel again', 'A completely new plan, new pictures and a new film. Same voices.'],
  ['hybrid-make', 'Draw the pictures again', 'Same plan; every new picture is drawn again and the film is made again.'],
  ['package', 'Post caption', 'Only a new post caption.'],
];
/** Redo a step: go back to one step; the steps before it are kept. "New pictures" can take a different B-roll share. */
export function RedoSheet({ id, job, preset, onClose, onJob, onToast }: { id: string; job: AutoJob; preset?: string; onClose: () => void; onJob: (job: AutoJob) => void; onToast: (text: string) => void }) {
  const steps = (isMiniature(job) ? MINIATURE_STEPS : REDO_STEPS).filter(([step]) => (job.stages ?? []).some((s) => s.id === step && (s.state !== 'skipped' || step === 'review')));
  const [from, setFrom] = useState(preset && steps.some(([step]) => step === preset) ? preset : '');
  const [share, setShare] = useState<number | null>(job.options?.brollShare ?? null);
  const [fresh, setFresh] = useState(true);
  const [busy, setBusy] = useState(false);
  const ids = useId();
  async function redo() {
    setBusy(true);
    try { const next = await api.redoAuto(id, from, from === 'broll-plan' ? share ?? 0 : undefined, offersFreshPictures(job, from) && fresh); onToast('Redoing from that step'); onJob(next); }
    catch (err) { onToast(errorText(err)); setBusy(false); }
  }
  const shown = share ?? USUAL_BROLL_SHARE;
  return <Sheet title="Redo a step" onClose={() => { if (!busy) onClose(); }} footer={<Button kind="primary" block disabled={!from || busy} onClick={() => void redo()}>{busy ? 'Starting…' : 'Redo from here'}</Button>}>
    <p className="ui-sheet-help">The steps before it are kept. That step and everything after it is made again.</p>
    {!steps.length && <Notice>This reel has no steps to redo.</Notice>}
    <div className="ui-choice ui-choice-wrapped">
      {steps.map(([step, title, help]) => (
        <button key={step} type="button" className={cx(from === step && 'is-on')} aria-pressed={from === step} onClick={() => setFrom(step)}>
          <span><strong>{title}</strong><small>{help}</small></span><span className="ui-choice-mark" aria-hidden="true">{from === step && <Icon name="check" />}</span>
        </button>
      ))}
    </div>
    {from === 'broll-plan' && <div className="ui-field">
      <label htmlFor={`${ids}-share`}>B-roll on screen · {shown}%{share === null ? ' (usual)' : ''}</label>
      <input id={`${ids}-share`} type="range" min={10} max={80} step={5} value={shown} onChange={(e) => setShare(Number(e.target.value))} />
      <small>How much of the reel shows B-roll instead of you talking. Your own clips are used first, then pictures.</small>
      {share !== null && <Button small onClick={() => setShare(null)}>Back to the usual</Button>}
    </div>}
    {offersFreshPictures(job, from) && <FreshPicturesSwitch value={fresh} onChange={setFresh} />}
  </Sheet>;
}

/** D9 Redo scenes: pick single scenes to make again; only they are remade, then the reel is put back together. */
export function ScenesPage({ id, onBack, onJob, onToast }: { id: string; onBack: () => void; onJob: (job: AutoJob) => void; onToast: (text: string) => void }) {
  const [scenes, setScenes] = useState<ReelScene[] | null>(null); const [error, setError] = useState('');
  const [pick, setPick] = useState<Record<string, { action: SceneAction; note: string }>>({});
  const [open, setOpen] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { void api.reelScenes(id).then((r) => setScenes(r.scenes), (err) => setError(errorText(err))); }, [id]);
  const chosen = Object.entries(pick);
  const choose = (scene: ReelScene, action: SceneAction | null) => setPick((now) => {
    const next = { ...now }; if (action) next[scene.id] = { action, note: now[scene.id]?.note ?? '' }; else delete next[scene.id]; return next;
  });
  async function remake() {
    setBusy(true);
    try { const next = await api.redoScenes(id, chosen.map(([sceneId, c]) => ({ id: sceneId, action: c.action, note: c.note || undefined }))); onToast('Remaking those scenes'); onJob(next); }
    catch (err) { onToast(errorText(err)); setBusy(false); }
  }
  const flow = chosen.some(([, c]) => c.action === 'animate' || c.action === 'picture');
  return <>
    <TopBar className="is-back"><Button icon="back" onClick={onBack}>More changes</Button></TopBar>
    <div className="ui-content ui-frame-step">
      <Title title="Redo scenes" help="Pick what to change. Only those scenes are made again." />
      {error && <Notice tone="error">{error}</Notice>}
      {!scenes && !error && <Loading text="Loading scenes…" />}
      {scenes?.length === 0 && <Empty icon="image" title="Nothing to redo here" text="This reel has no cartoon clips or pictures." />}
      {scenes && scenes.length > 0 && <List>{scenes.map((scene) => {
        const c = pick[scene.id];
        const when = `${scene.state === 'removed' ? 'Removed' : sceneClock(scene.start)} · ${SCENE_KIND[scene.kind]}${scene.state === 'still' ? ' (picture only)' : ''}`;
        const thumb = <span className="ui-media is-s"><img src={`/api/projects/${id}/auto/scenes/${scene.id}/thumb`} alt="" loading="lazy" /></span>;
        const pill = c ? <Pill status="turn">{actionLabel(scene, c.action)}</Pill> : <Pill status="tag">Keep</Pill>;
        if (open !== scene.id) return <Row key={scene.id} lead={thumb} title={scene.line ? `“${scene.line.slice(0, 90)}”` : SCENE_KIND[scene.kind]} sub={when} pill={pill} onClick={() => setOpen(scene.id)} />;
        return <div key={scene.id} className="ui-row ui-row-expanded">
          <button type="button" className="ui-row-copy" aria-expanded onClick={() => setOpen('')}><span>{when}</span><strong>{scene.line ? `“${scene.line.slice(0, 160)}”` : SCENE_KIND[scene.kind]}</strong></button>
          <Chips items={[{ id: 'keep', label: 'Keep' }, ...scene.actions.map((action) => ({ id: action, label: actionLabel(scene, action) }))]} value={c?.action ?? 'keep'}
            onChange={(value) => choose(scene, value === 'keep' ? null : value as SceneAction)} label={`What to do with this ${SCENE_KIND[scene.kind].toLowerCase()}`} />
          {c?.action === 'picture' && <div className="ui-field"><input value={c.note} placeholder="What should change? (optional)" aria-label="What should change"
            onChange={(e) => setPick((now) => ({ ...now, [scene.id]: { ...c, note: e.target.value } }))} /></div>}
        </div>;
      })}</List>}
    </div>
    <ActionBar note={flow ? 'New animations use Google Flow credits. Takes a few minutes.' : 'Takes a few minutes.'}>
      <Button kind="primary" block disabled={!chosen.length || busy} onClick={() => void remake()}>{busy ? 'Starting…' : chosen.length ? `Redo ${chosen.length} scene${chosen.length === 1 ? '' : 's'}` : 'Pick a scene to change'}</Button>
    </ActionBar>
  </>;
}
