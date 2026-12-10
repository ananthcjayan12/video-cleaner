import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_FACE_STYLE, FaceStyleFields, faceStyleBody, type FaceStyle } from './FaceStyle';
import { api, connectInstagram, type AutoJob, type AutoReview, type FeedbackPlan, type InstagramState, type InstagramTrial, type Me, type Project, type ReelLook, type ReelScene, type SceneAction, type StickThumb } from '../api';
import { flagsToRanges, keepFlags, keptSeconds, sentences } from '../review';
import { ClipOrder, clipStarts } from '../ClipOrder';
import { CostLine } from '../Accounts';
import { go } from './PhoneApp';
import { ThumbCard } from '../stick/ThumbCard';
import { DirectorNotes, VoiceNoteButton, directorBody, emptyDirector, type DirectorDraft } from './DirectorNotes';
import { GuideCard } from '../GuideCard';
import { BrollShareSlider } from './BrollShare';
import { useVerifiedFile } from '../useVerifiedFile';
export { useVerifiedFile };

/** One reel from start to finish: progress you can leave, the review of the cut and the claims, then save and post. */
const STEP_LABEL: Record<string, string> = {
  audio: 'Preparing the audio', transcribe: 'Writing down what you said', clean: 'Cleaning the talk', review: 'Your check',
  'cutaway-plan': 'Choosing cartoon moments', 'broll-plan': 'Planning the pictures', 'broll-images': 'Making the pictures', edit: 'Cutting and zooming', cutaways: 'Pixar clips and stick scenes', motion: 'Planning effects and sounds', captions: 'Adding captions',
  compose: 'Putting it together', package: 'Cover and post caption',
};
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

function useReel(id: string) {
  const [job, setJob] = useState<AutoJob | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [error, setError] = useState('');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    void api.listProjects().then((list) => { if (!cancelled) setProject(list.find((p) => p.id === id) ?? null); }).catch(() => undefined);
    const poll = async () => {
      try {
        const next = await api.autoStatus(id); if (cancelled) return; setJob(next); setError('');
        const busy = next.state === 'running' || next.state === 'review' || next.package?.state === 'running' || Boolean(next.speeding);
        if (busy) timer.current = window.setTimeout(poll, next.state === 'review' ? 4000 : 2500);
      } catch (err) { if (!cancelled) { setError(err instanceof Error ? err.message : String(err)); timer.current = window.setTimeout(poll, 6000); } }
    };
    void poll();
    return () => { cancelled = true; window.clearTimeout(timer.current); };
  }, [id]);
  return { job, setJob, project, setProject, error };
}

export function ReelScreen({ id, me, onToast, onChanged }: { id: string; me: Me | null; onToast: (text: string) => void; onChanged: () => void }) {
  const { job, setJob, project, setProject, error } = useReel(id);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(t); }, []);
  const title = project?.name ?? 'Your reel';
  const back = <button type="button" className="pr-back" onClick={() => go('reels')}>‹ My reels</button>;
  if (!job) return <main className="pr-page">{back}{error ? <p className="pr-error">{error}</p> : <div className="pr-card"><small>Loading…</small></div>}</main>;

  if (job.state === 'review' && job.review) return <main className="pr-page">{back}<ReviewPanel key={job.review.keepRanges.map((r) => r.startWordId + r.endWordId).join()} id={id} review={job.review} onSent={() => onToast('Got it. Making your reel now.')} /></main>;
  if (job.state === 'completed') return <main className="pr-page">{back}<ReadyPanel id={id} job={job} project={project} me={me} onJob={setJob} onProject={setProject} onToast={onToast} onChanged={onChanged} /></main>;

  const elapsed = job.startedAt ? ((job.finishedAt ?? now) - job.startedAt) / 1000 : 0;
  const running = job.state === 'running';
  return (
    <main className="pr-page">
      {back}
      <div className="pr-top"><h1>{running ? 'Making your reel' : job.state === 'stopped' ? 'Reel stopped' : 'Something went wrong'}</h1>{running && <span className="pr-stat">⏱ {clock(elapsed)}</span>}</div>
      <small>{title}</small>
      {job.resumed && running && <p className="pr-info">Picking up where we left off. Finished steps are not redone.</p>}
      <div className="pr-card"><ol className="pr-steps">
        {(job.stages ?? []).map((stage) => (
          <li key={stage.id} className={`pr-step ${stage.state}`}>
            <span className="ic" aria-hidden="true">{stage.state === 'done' ? '✓' : stage.state === 'failed' ? '!' : ''}</span>
            <span className="txt"><strong>{STEP_LABEL[stage.id] ?? stage.label}</strong>{(stage.state === 'running' || stage.state === 'done') && stage.detail && <small>{stage.detail}</small>}</span>
            {stage.state === 'skipped' && <small>Off</small>}
          </li>
        ))}
      </ol></div>
      {running && <p className="pr-info">{job.queuePosition ? `Another reel is being finished first (${job.queuePosition} ahead). ` : ''}This usually takes 8–12 minutes. You can close the app; turn on notifications in Profile and we'll tell you when it's ready.</p>}
      {job.state === 'failed' && <div className="pr-error"><strong>The reel stopped.</strong> No reel was counted. {friendlyError(job.error)}</div>}
      {running ? <StopButton id={id} onToast={onToast} /> : <RetryButtons id={id} job={job} onToast={onToast} onChanged={onChanged} />}
      {!running && canRedo(me) && <RedoCard id={id} job={job} onToast={onToast} />}
      {me?.role === 'admin' && <CostLine cost={job.cost} />}
    </main>
  );
}

/** "Redo a step" (owner, 2026-12-03): go back to one step of a finished, failed or stopped reel. Owner always; a customer when
 * their account has it switched on (owner console → customer). */
const canRedo = (me: Me | null) => me?.role === 'admin' || Boolean(me?.workspace?.redoSteps);
const REDO_STEPS: Array<[string, string, string]> = [
  ['transcribe', 'Listen again', 'Writes down what you said again, with exact word timing. Then the talk is cleaned and you check it.'],
  ['clean', 'Clean the talk again', 'The AI picks again what stays. You check it before the reel is made.'],
  ['review', 'Change what stays', 'Opens your check with the current cut. Change it, then the reel is made again.'],
  ['montage', 'Edit my clips again', 'Gemini cuts your clips onto your voice again; pictures and effects are made again after it.'],
  ['hybrid-plan', 'Direct the reel again', 'A new plan for the face, pictures and stick scenes.'],
  ['hybrid-make', 'Remake face, pictures and stick scenes', 'Same plan; the parts are made again.'],
  ['cutaway-plan', 'New cartoon moments', 'Picks new Pixar and stick moments and makes them again (uses Flow credits).'],
  ['broll-plan', 'New pictures', 'Plans and makes new pictures. Same cut of your talk.'],
  ['edit', 'Re-cut the video', 'Same talk and pictures; the cuts, zoom and voice are made again.'],
  ['cutaways', 'Retry cartoon clips', 'Makes any Pixar clip still missing (Flow), then fits every clip again.'],
  ['motion', 'Effects and captions', 'New titles, punch boxes, sounds and captions on the same cut.'],
  ['package', 'Cover and post caption', 'Only a new cover and post caption.'],
];
function RedoCard({ id, job, onToast }: { id: string; job: AutoJob; onToast: (text: string) => void }) {
  const [open, setOpen] = useState(false); const [from, setFrom] = useState(''); const [busy, setBusy] = useState(false);
  const [share, setShare] = useState<number | null>(job.options?.brollShare ?? null); // "New pictures": how much B-roll this time
  const steps = REDO_STEPS.filter(([step]) => (job.stages ?? []).some((s) => s.id === step && (s.state !== 'skipped' || step === 'review')));
  if (!steps.length) return null;
  if (!open) return <button type="button" className="pr-btn block" onClick={() => setOpen(true)}>↺ Redo a step</button>;
  async function redo() {
    setBusy(true);
    try { await api.redoAuto(id, from, from === 'broll-plan' ? share ?? 0 : undefined); onToast('Redoing from that step'); window.location.reload(); }
    catch (err) { onToast(err instanceof Error ? err.message : String(err)); setBusy(false); }
  }
  return (
    <div className="pr-card">
      <strong>Redo from which step?</strong>
      <small>The steps before it are kept. That step and everything after it is made again.</small>
      <div role="radiogroup" aria-label="Step to redo">{steps.map(([step, title, help]) => (
        <label key={step} className="pr-redo-step"><input type="radio" name="redo-step" value={step} checked={from === step} onChange={() => setFrom(step)} />
          <span><b>{title}</b><small>{help}</small></span></label>
      ))}</div>
      {from === 'broll-plan' && <BrollShareSlider value={share} onChange={setShare} />}
      <div className="pr-grid2"><button type="button" className="pr-btn primary" disabled={!from || busy} onClick={() => void redo()}>{busy ? 'Starting…' : 'Redo from here'}</button>
        <button type="button" className="pr-btn" onClick={() => { setOpen(false); setFrom(''); }}>Cancel</button></div>
    </div>
  );
}

/** "Tell us what to change" (owner, 2026-12-04): write what you think of the reel; the AI picks the smallest remake, you see it, then Apply. */
const FEEDBACK_STEP: Record<string, string> = { montage: 'your clips edited onto your voice again', package: 'a new cover and post caption', motion: 'new on-screen text, sounds and captions', cutaways: 'the cartoon clips fitted again', edit: 'a new cut of the talk',
  'broll-plan': 'all pictures planned and made again', 'hybrid-make': 'the face, pictures and stick parts made again', 'hybrid-plan': 'the reel directed again', 'cutaway-plan': 'new cartoon moments (Flow credits)' };
const FEEDBACK_ACTION: Record<string, string> = { animate: 'new animation', picture: 'new picture', still: 'picture only, no animation', remove: 'removed', restore: 'put back', photo: 'real picture instead of the cartoon' };
function FeedbackCard({ id, onToast }: { id: string; onToast: (text: string) => void }) {
  const [open, setOpen] = useState(false); const [comment, setComment] = useState(''); const [plan, setPlan] = useState<FeedbackPlan | null>(null);
  const [busy, setBusy] = useState<'' | 'plan' | 'apply'>(''); const [error, setError] = useState('');
  if (!open) return <button type="button" className="pr-btn block" onClick={() => setOpen(true)}>💬 Tell us what to change</button>;
  async function check() {
    setBusy('plan'); setError(''); setPlan(null);
    try { setPlan(await api.reelFeedback(id, comment)); } catch (err) { setError(err instanceof Error ? err.message : String(err)); }
    setBusy('');
  }
  async function apply() {
    setBusy('apply');
    try { await api.applyFeedback(id); onToast('Making your changes'); window.location.reload(); }
    catch (err) { setError(err instanceof Error ? err.message : String(err)); setBusy(''); }
  }
  const nothing = plan && !plan.scenes.length && !plan.from;
  return (
    <div className="pr-card">
      <strong>Tell us what to change</strong>
      <small>Say what you think of the reel or what should be different. Only the parts that need it are made again; the rest stays as it is.</small>
      <textarea className="pr-caption" rows={4} value={comment} disabled={busy !== ''} placeholder="e.g. Don't use animation for the hook, show a real picture of the white patches instead" aria-label="What to change" onChange={(e) => { setComment(e.target.value); setPlan(null); }} />
      <div className="pr-row" style={{ flexWrap: 'wrap', gap: 8 }}>
        <VoiceNoteButton disabled={busy !== ''} hint="Say what to change, in any language, like you'd tell an editor. Tap Stop when done." onText={(text) => { setComment((now) => [now.trim(), text].filter(Boolean).join('\n')); setPlan(null); }} />
      </div>
      {error && <p className="pr-error">{error}</p>}
      {plan && (
        <div className="pr-feedback-plan">
          <b>What will change</b>
          <small>{plan.summary}</small>
          {plan.scenes.length > 0 && <ul>{plan.scenes.map((c) => <li key={c.sceneId}><small>{c.sceneId}: {FEEDBACK_ACTION[c.action] ?? c.action}{c.note ? ` · ${c.note.slice(0, 140)}` : ''}</small></li>)}</ul>}
          {plan.from && <small>Then: {FEEDBACK_STEP[plan.from] ?? plan.from}{plan.fromNote ? ` · ${plan.fromNote.slice(0, 160)}` : ''}</small>}
          {plan.cannot && <p className="pr-info">Can't do: {plan.cannot}</p>}
        </div>
      )}
      <div className="pr-grid2">
        {plan && !nothing
          ? <button type="button" className="pr-btn primary" disabled={busy !== ''} onClick={() => void apply()}>{busy === 'apply' ? 'Starting…' : 'Make these changes'}</button>
          : <button type="button" className="pr-btn primary" disabled={!comment.trim() || busy !== ''} onClick={() => void check()}>{busy === 'plan' ? 'Reading your comment…' : 'Check what to change'}</button>}
        <button type="button" className="pr-btn" disabled={busy === 'apply'} onClick={() => { setOpen(false); setPlan(null); setError(''); }}>Close</button>
      </div>
      {plan && !nothing && <small>Changed your mind? Edit the text and check again.</small>}
    </div>
  );
}

/** "Redo scenes" (owner, 2026-12-04): pick single scenes of the finished reel to make again; only they are remade, then the reel is put back together. */
const SCENE_KIND: Record<ReelScene['kind'], string> = { cartoon: 'Cartoon clip', stick: 'Stick scene', picture: 'Picture' };
const actionLabel = (scene: ReelScene, action: SceneAction) => ({ animate: scene.kind === 'stick' ? 'New stick scenes' : 'New animation', picture: 'New picture', still: 'Picture only', remove: 'Remove', restore: 'Put back' })[action];
const sceneClock = (t?: number) => t === undefined ? '' : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function ScenesCard({ id, onToast }: { id: string; onToast: (text: string) => void }) {
  const [open, setOpen] = useState(false); const [scenes, setScenes] = useState<ReelScene[] | null>(null); const [error, setError] = useState('');
  const [pick, setPick] = useState<Record<string, { action: SceneAction; note: string }>>({}); const [busy, setBusy] = useState(false);
  useEffect(() => { if (open && !scenes) api.reelScenes(id).then((r) => setScenes(r.scenes), (err) => setError(err instanceof Error ? err.message : String(err))); }, [open, scenes, id]);
  if (!open) return <button type="button" className="pr-btn block" onClick={() => setOpen(true)}>🎬 Redo scenes</button>;
  const chosen = Object.entries(pick);
  const choose = (scene: ReelScene, action: SceneAction | null) => setPick((now) => { const next = { ...now }; if (action) next[scene.id] = { action, note: now[scene.id]?.note ?? '' }; else delete next[scene.id]; return next; });
  async function remake() {
    setBusy(true);
    try { await api.redoScenes(id, chosen.map(([sceneId, c]) => ({ id: sceneId, action: c.action, note: c.note || undefined }))); onToast('Remaking those scenes'); window.location.reload(); }
    catch (err) { onToast(err instanceof Error ? err.message : String(err)); setBusy(false); }
  }
  return (
    <div className="pr-card">
      <strong>Redo scenes</strong>
      <small>Pick what to change. Only those scenes are made again, then the reel is put back together (a few minutes).</small>
      {error && <p className="pr-error">{error}</p>}
      {!scenes && !error && <small>Loading scenes…</small>}
      {scenes?.length === 0 && <small>This reel has no cartoon clips or pictures.</small>}
      {scenes?.map((scene) => { const c = pick[scene.id]; return (
        <div key={scene.id} className={`pr-scene${scene.state === 'removed' ? ' removed' : ''}`}>
          <img src={`/api/projects/${id}/auto/scenes/${scene.id}/thumb`} alt="" loading="lazy" />
          <div className="pr-scene-body">
            <b>{scene.state === 'removed' ? 'Removed' : sceneClock(scene.start)} · {SCENE_KIND[scene.kind]}{scene.state === 'still' ? ' (picture only)' : ''}</b>
            {scene.line && <small>“{scene.line.slice(0, 120)}”</small>}
            <div className="pr-scene-acts" role="radiogroup" aria-label={`What to do with ${scene.id}`}>
              <button type="button" className={`pr-chip${!c ? ' on' : ''}`} aria-pressed={!c} onClick={() => choose(scene, null)}>Keep</button>
              {scene.actions.map((action) => <button key={action} type="button" className={`pr-chip${c?.action === action ? ' on' : ''}`} aria-pressed={c?.action === action} onClick={() => choose(scene, action)}>{actionLabel(scene, action)}</button>)}
            </div>
            {c?.action === 'picture' && <label className="pr-field"><input value={c.note} placeholder="What should change? (optional)" aria-label="What should change" onChange={(e) => setPick((now) => ({ ...now, [scene.id]: { ...c, note: e.target.value } }))} /></label>}
          </div>
        </div>
      ); })}
      <div className="pr-grid2"><button type="button" className="pr-btn primary" disabled={!chosen.length || busy} onClick={() => void remake()}>{busy ? 'Starting…' : chosen.length ? `Remake ${chosen.length} scene${chosen.length === 1 ? '' : 's'}` : 'Remake'}</button>
        <button type="button" className="pr-btn" onClick={() => { setOpen(false); setPick({}); }}>Close</button></div>
      {chosen.some(([, c]) => c.action === 'animate' || c.action === 'picture') && <small>New animations use Google Flow credits.</small>}
    </div>
  );
}

function friendlyError(message?: string) {
  if (!message) return 'Try again in a minute.';
  if (/restart/i.test(message)) return 'The app was restarted while it was working. Start it again.';
  if (/no audio/i.test(message)) return 'The video has no sound. Record again with the microphone on.';
  if (/Stopped/.test(message)) return '';
  return `Details: ${message.slice(0, 220)}`;
}

function StopButton({ id, onToast }: { id: string; onToast: (text: string) => void }) {
  const [sure, setSure] = useState(false);
  if (!sure) return <button type="button" className="pr-btn block" onClick={() => setSure(true)}>Stop</button>;
  return <div className="pr-card"><strong>Stop this reel?</strong><small>It won't be counted. You can start it again later.</small>
    <div className="pr-grid2"><button type="button" className="pr-btn danger" onClick={() => void api.stopAuto(id).then(() => onToast('Stopping…'))}>Yes, stop</button><button type="button" className="pr-btn" onClick={() => setSure(false)}>Keep going</button></div></div>;
}

function RetryButtons({ id, job, onToast, onChanged }: { id: string; job: AutoJob; onToast: (text: string) => void; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  async function retry() {
    setBusy(true);
    try { await api.startAuto(id, { ...(job.options ?? { imageProvider: 'gemini' }), review: true }); onToast('Started again'); window.location.reload(); }
    catch (err) { onToast(err instanceof Error ? err.message : String(err)); setBusy(false); }
  }
  return <>
    <button type="button" className="pr-btn primary block" disabled={busy} onClick={() => void retry()}>{busy ? 'Starting…' : 'Start again'}</button>
    <DeleteReel id={id} onChanged={onChanged} onToast={onToast} />
  </>;
}

/** Delete a reel and everything made for it (asks first). */
function DeleteReel({ id, onChanged, onToast }: { id: string; onChanged: () => void; onToast: (text: string) => void }) {
  const [sure, setSure] = useState(false); const [busy, setBusy] = useState(false);
  async function remove() {
    setBusy(true);
    try { await api.deleteProject(id); onChanged(); onToast('Reel deleted'); go('reels'); }
    catch (err) { onToast(err instanceof Error ? err.message : String(err)); setBusy(false); setSure(false); }
  }
  if (!sure) return <button type="button" className="pr-btn text" onClick={() => setSure(true)}>🗑 Delete this reel</button>;
  return <div className="pr-card"><strong>Delete this reel?</strong><small>The video, cover, pictures and everything made for it are removed for good. A reel you already saved to your phone stays there.</small>
    <div className="pr-grid2"><button type="button" className="pr-btn danger" disabled={busy} onClick={() => void remove()}>{busy ? 'Deleting…' : 'Delete for good'}</button><button type="button" className="pr-btn" disabled={busy} onClick={() => setSure(false)}>Keep it</button></div></div>;
}

/** The cut, sentence by sentence, with risky health claims flagged. The words are what was said, so a flag is fixed by removing the sentence. */
function ReviewPanel({ id, review, onSent }: { id: string; review: AutoReview; onSent: () => void }) {
  const original = useMemo(() => keepFlags(review.words, review.keepRanges), [review]);
  const [flags, setFlags] = useState(original);
  const [dismissed, setDismissed] = useState<number[]>([]);
  const [notes, setNotes] = useState('');
  const [director, setDirector] = useState<DirectorDraft>(emptyDirector);
  const [sending, setSending] = useState<'' | 'continue' | 'redo'>('');
  const [error, setError] = useState('');
  const [byWord, setByWord] = useState(false);
  const groups = useMemo(() => sentences(review.words), [review.words]);
  const starts = useMemo(() => clipStarts(review), [review]);
  const claims = review.flags ?? [];
  const changed = flags.some((flag, i) => flag !== original[i]);
  const kept = keptSeconds(review.words, flags);
  const keptSentence = (from: number, to: number) => flags.slice(from, to + 1).some(Boolean);
  const openClaims = claims.filter((claim) => keptSentence(claim.from, claim.to) && !dismissed.includes(claim.from));

  function setRange(from: number, to: number, keep: boolean) { setFlags((current) => current.map((flag, i) => (i >= from && i <= to ? keep : flag))); }
  function toggle(from: number, to: number) { setRange(from, to, flags.slice(from, to + 1).filter(Boolean).length <= (to - from + 1) / 2); }
  async function send(action: 'continue' | 'redo') {
    try {
      setSending(action); setError('');
      if (action === 'continue') {
        const keepRanges = flagsToRanges(review.words, flags);
        if (!keepRanges.length) throw new Error('Keep at least one sentence.');
        await api.reviewAuto(id, { action, keepRanges: changed ? keepRanges : undefined, director: directorBody(director) });
        onSent();
      } else await api.reviewAuto(id, { action, notes });
    } catch (err) { setError(err instanceof Error ? err.message : String(err)); setSending(''); }
  }
  if (review.redoing) return <><h1>Check what stays</h1><div className="pr-card"><strong>Cutting the talk again…</strong><small>This takes about a minute.</small></div></>;
  return (
    <>
      <h1>Check what stays</h1>
      <div className="pr-row" style={{ flexWrap: 'wrap' }}><span className="pr-stat">Recorded {clock(review.sourceSeconds)}</span><span aria-hidden="true">→</span><span className="pr-stat">Reel ≈ {clock(kept)}</span></div>
      {openClaims.map((claim) => (
        <div key={claim.from} className="pr-flag" role="alert">
          <strong>⚠ “{claim.match}”: {claim.title.toLowerCase()}</strong>
          <small style={{ color: 'var(--ink)' }}>{claim.fix}</small>
          <div className="pr-grid2">
            <button type="button" className="pr-btn amber small" onClick={() => setRange(claim.from, claim.to, false)}>Remove that sentence</button>
            <button type="button" className="pr-btn small" onClick={() => setDismissed((d) => [...d, claim.from])}>Keep it</button>
          </div>
        </div>
      ))}
      <ClipOrder projectId={id} review={review} compact />
      <div className="pr-card">
        <div className="pr-chips" role="group" aria-label="Tap removes">
          <button type="button" className={`pr-chip${byWord ? '' : ' on'}`} aria-pressed={!byWord} onClick={() => setByWord(false)}>Sentences</button>
          <button type="button" className={`pr-chip${byWord ? ' on' : ''}`} aria-pressed={byWord} onClick={() => setByWord(true)}>Single words</button>
        </div>
        <small>Grey, crossed-out words will be cut. {byWord ? 'Tap a word to keep or remove it.' : 'Tap a sentence to keep or remove it.'}</small>
        <div className="pr-transcript">
          {groups.map(({ from, to }) => {
            const count = flags.slice(from, to + 1).filter(Boolean).length;
            const state = count === 0 ? 'cut' : count === to - from + 1 ? 'kept' : 'partial';
            const claim = claims.find((c) => c.from === from);
            const flagged = claim && state !== 'cut' && !dismissed.includes(from);
            const words = review.words.slice(from, to + 1).map((word, i) => {
              const hit = flagged && claim!.match.toLowerCase().includes(word.text.toLowerCase().replace(/[^\p{L}\p{N}%-]/gu, '')) && word.text.replace(/[^\p{L}\p{N}%]/gu, '').length > 2;
              const text = hit ? <mark>{word.text}</mark> : word.text;
              const index = from + i;
              return byWord
                ? <Fragment key={word.id}><button type="button" className={`pr-word ${flags[index] ? 'k' : 'x'}`} aria-pressed={!flags[index]} disabled={!!sending} onClick={() => setRange(index, index, !flags[index])}>{text}</button> </Fragment>
                : <span key={word.id} className={flags[index] ? 'k' : 'x'}>{text} </span>;
            });
            const className = `pr-sentence ${state}${flagged ? ' flagged' : ''}${byWord ? ' words' : ''}`;
            const label = [...starts].find(([at]) => at >= from && at <= to)?.[1];
            const line = byWord
              ? <div key={from} className={className}>{words}</div>
              : <button key={from} type="button" className={className} disabled={!!sending} onClick={() => toggle(from, to)}>{words}</button>;
            return label ? <Fragment key={from}><small style={{ display: 'block', fontWeight: 700, marginTop: 10, opacity: 0.75 }}>{label}</small>{line}</Fragment> : line;
          })}
        </div>
        {changed && <button type="button" className="pr-btn text" onClick={() => setFlags(original)} disabled={!!sending}>Undo my changes</button>}
      </div>
      <details className="pr-card"><summary style={{ fontWeight: 700, cursor: 'pointer', minHeight: 28 }}>Ask the AI to cut it differently</summary>
        <textarea className="pr-caption" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Keep the part about kids. Remove the hello at the start." disabled={!!sending} />
        <button type="button" className="pr-btn block" disabled={!!sending || !notes.trim()} onClick={() => void send('redo')}>{sending === 'redo' ? 'Sending…' : 'Redo the cut with my notes'}</button>
      </details>
      <DirectorNotes value={director} onChange={setDirector} videos disabled={!!sending} />
      {error && <p className="pr-error">{error}</p>}
      <button type="button" className="pr-btn primary block" disabled={!!sending} onClick={() => void send('continue')}>{sending === 'continue' ? 'Starting…' : 'Make my reel'}</button>
    </>
  );
}

/** Re-edit a camera reel as "face + pictures" (owner, 2026-12-10): her checked talk stays; the edit is made again. */
function FaceStyleCard({ id, again, onJob, onToast }: { id: string; again: boolean; onJob: (job: AutoJob) => void; onToast: (text: string) => void }) {
  const [style, setStyle] = useState<FaceStyle>(DEFAULT_FACE_STYLE); const [busy, setBusy] = useState(false);
  const start = () => { setBusy(true); void api.faceStyleReel(id, faceStyleBody(style)).then((next) => { onJob(next); onToast('Editing it again as face + pictures…'); }).catch((e) => onToast((e as Error).message)).finally(() => setBusy(false)); };
  return (
    <details className="pr-card"><summary style={{ cursor: 'pointer', minHeight: 28, fontWeight: 600 }}>{again ? 'Edit again: face + pictures' : 'Edit it as face + pictures'}</summary>
      <small className="muted" style={{ display: 'block', margin: '6px 0' }}>Lots of pictures, with you full screen coming back between them (it is your real video, nothing to hide), no Pixar clips. Your checked talk stays the same; the pictures, cut, captions and cover are made again (about 15–25 minutes).</small>
      <FaceStyleFields value={style} onChange={setStyle} />
      <button type="button" className="pr-btn primary block" disabled={busy} onClick={start}>{busy ? 'Starting…' : 'Edit it this way'}</button>
    </details>
  );
}

function ReadyPanel({ id, job, project, me, onJob, onProject, onToast, onChanged }: { id: string; job: AutoJob; project: Project | null; me: Me | null; onJob: (job: AutoJob) => void; onProject: (project: Project) => void; onToast: (text: string) => void; onChanged: () => void }) {
  const pkg = job.package;
  const [caption, setCaption] = useState(pkg?.caption ?? '');
  const [tags, setTags] = useState((pkg?.hashtags ?? []).join(' '));
  useEffect(() => { setCaption(pkg?.caption ?? ''); setTags((pkg?.hashtags ?? []).join(' ')); }, [pkg?.caption, pkg?.hashtags?.join(' ')]); // eslint-disable-line react-hooks/exhaustive-deps
  const hashtags = () => tags.split(/[\s,]+/).filter(Boolean);
  const dirty = pkg && (caption !== pkg.caption || hashtags().join(' ') !== pkg.hashtags.join(' '));
  async function saveCaption() { if (dirty) onJob(await api.editPackage(id, { caption, hashtags: hashtags() })); }
  async function copy() {
    const text = `${caption.trim()}\n\n${hashtags().join(' ')}`.trim();
    try { await navigator.clipboard.writeText(text); onToast('Caption copied. Paste it in Instagram.'); } catch { onToast('Press and hold the caption to copy it.'); }
    void saveCaption().catch(() => undefined);
  }
  // The owner's own AI reels: a pose thumbnail with a Manglish headline (like Jithu's), made with the reel.
  const [thumb, setThumb] = useState<StickThumb | null | undefined>(undefined);
  useEffect(() => { void api.stickThumbnailState(id).then((d) => setThumb(d.thumbnail)).catch(() => setThumb(null)); }, [id, pkg?.state]);
  async function posted(value: boolean) { const result = await api.markPosted(id, value); if (project) onProject({ ...project, postedAt: result.postedAt ?? undefined }); onChanged(); onToast(value ? 'Marked as posted' : 'Moved back to Ready'); }
  return (
    <>
      <div className="pr-top"><h1>Your reel is ready</h1>{project?.postedAt && <span className="pr-pill posted">✓ Posted</span>}</div>
      <small>{project?.name}{job.sourceSeconds && job.finalSeconds ? ` · ${clock(job.sourceSeconds)} of talking → ${clock(job.finalSeconds)} reel` : ''}</small>
      {job.previewUrl && <RetryVideo src={job.previewUrl} poster={pkg?.thumbnailUrl} />}
      <div className="pr-grid2">
        {job.downloadUrl ? <SaveFile url={job.downloadUrl} type="video/mp4" label="Save video" primary onToast={onToast} /> : <span />}
        {pkg?.thumbnailDownloadUrl ? <SaveFile key={pkg.thumbnailDownloadUrl} url={pkg.thumbnailDownloadUrl} type="image/jpeg" label="Save cover" onToast={onToast} /> : <span />}
        <button type="button" className="pr-btn" disabled={!pkg?.caption} onClick={() => void copy()}>Copy caption</button>
        <button type="button" className="pr-btn" disabled={!pkg || pkg.state === 'running'} onClick={() => go(`cover-${id}`)}>Change cover</button>
      </div>
      <GuideCard key={job.guideUrl ?? 'none'} projectId={id} fileName={project?.name ? `${project.name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')}.pdf` : undefined} onToast={onToast} />
      {me && <SpeedRow id={id} job={job} onJob={onJob} onToast={onToast} />}
      {thumb && <div className="pr-card"><ThumbCard key={thumb.url ?? thumb.state} projectId={id} initial={thumb} title="Thumbnail" hint="A separate image (it is not in the video): pick it as the cover when you post the reel." onToast={onToast} /></div>}
      {job.profile !== 'api' && !job.options?.montage && (!(job.options as { hybrid?: unknown } | undefined)?.hybrid || job.options?.cameraFace) && <FaceStyleCard id={id} again={Boolean(job.options?.cameraFace)} onJob={onJob} onToast={onToast} />}
      {pkg?.state === 'running' && <p className="pr-info">Making the cover and caption… about a minute.</p>}
      {pkg?.state === 'failed' && <p className="pr-error">The cover and caption could not be made. <button type="button" className="pr-btn text" onClick={() => void api.remakePackage(id).then(onJob)}>Try again</button></p>}
      {!pkg && <button type="button" className="pr-btn block" onClick={() => void api.remakePackage(id).then(onJob)}>Make cover and post caption</button>}
      {pkg?.caption !== undefined && pkg.state !== 'running' && (
        <div className="pr-card">
          <span className="pr-label">Post caption</span>
          <textarea className="pr-caption" rows={6} value={caption} onChange={(e) => setCaption(e.target.value)} onBlur={() => void saveCaption()} aria-label="Post caption" />
          <textarea className="pr-caption tags" rows={2} value={tags} onChange={(e) => setTags(e.target.value)} onBlur={() => void saveCaption()} aria-label="Hashtags" />
        </div>
      )}
      <InstagramPanel id={id} me={me} beforePost={saveCaption} onToast={onToast} onPosted={() => { void api.listProjects().then((list) => { const next = list.find((p) => p.id === id); if (next) onProject(next); }).catch(() => undefined); onChanged(); }} />
      {project?.postedAt ? <button type="button" className="pr-btn text" onClick={() => void posted(false)}>Not posted yet? Undo</button>
        : <button type="button" className="pr-btn block" onClick={() => void posted(true)}>I've posted it</button>}
      {canRedo(me) && <FeedbackCard id={id} onToast={onToast} />}
      {canRedo(me) && <ScenesCard id={id} onToast={onToast} />}
      {canRedo(me) && <RedoCard id={id} job={job} onToast={onToast} />}
      {me?.role === 'admin' && <CostLine cost={job.cost} />}
      <DeleteReel id={id} onChanged={onChanged} onToast={onToast} />
    </>
  );
}

/** Owner: play the finished reel a little faster (made from the 1x reel each time, so it never stacks). */
const SPEEDS = [1, 1.05, 1.1, 1.15, 1.2];
function SpeedRow({ id, job, onJob, onToast }: { id: string; job: AutoJob; onJob: (job: AutoJob) => void; onToast: (text: string) => void }) {
  const current = job.speed ?? 1; const making = job.speeding;
  const pick = async (speed: number) => {
    if (speed === current || making) return;
    try {
      onJob(await api.setReelSpeed(id, speed));
      if (speed !== 1) { // wait for the faster copy
        const wait = async (): Promise<void> => { const next = await api.autoStatus(id); onJob(next); if (next.speeding) { await new Promise((r) => setTimeout(r, 2500)); return wait(); } };
        await wait(); onToast(`Reel is now ${speed}x`);
      } else onToast('Back to normal speed');
    } catch (err) { onToast(err instanceof Error ? err.message : String(err)); }
  };
  return (
    <div className="pr-card pr-options">
      <span className="pr-label">Speed</span>
      <div className="pr-chips">
        {SPEEDS.map((speed) => <button key={speed} type="button" disabled={Boolean(making)} className={`pr-chip${(making ?? current) === speed ? ' on' : ''}`} onClick={() => void pick(speed)}>{speed === 1 ? (job.builtSpeed ? `As made (${job.builtSpeed}x)` : 'Normal') : job.builtSpeed ? `+${Math.round((speed - 1) * 100)}%` : `${speed}x`}</button>)}
      </div>
      <small className="muted">{making ? `Making the faster version… about a minute.` : job.builtSpeed ? `Your voice was made at ${job.builtSpeed}x before the reel was built. The other chips make it faster still.` : 'Faster narration: picture, voice, captions and music speed up together; the voice keeps its pitch.'}</small>
    </div>
  );
}

/** Tomorrow 7 pm local, as a datetime-local value: a good default slot for clinic reels. */
function defaultSlot() { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(19, 0, 0, 0); return localInput(d); }
const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const when = (iso?: string) => iso ? new Date(iso).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';

/** Schedule the finished reel on the account's own Instagram (through PostPilot), or post it now. */
function InstagramPanel({ id, me, beforePost, onToast, onPosted }: { id: string; me: Me | null; beforePost: () => Promise<void>; onToast: (text: string) => void; onPosted: () => void }) {
  const [state, setState] = useState<InstagramState | null>(null);
  const [slot, setSlot] = useState(defaultSlot);
  const [busy, setBusy] = useState(false);
  const [moving, setMoving] = useState(false);
  const [trial, setTrial] = useState<InstagramTrial | ''>('');
  const status = state?.post?.status;
  useEffect(() => { let cancelled = false; api.instagram(id).then((s) => { if (!cancelled) { setState(s); setTrial(s.post?.trial ?? ''); } }).catch(() => undefined); return () => { cancelled = true; }; }, [id]);
  // Follow the upload and the posting; a scheduled post is checked now and then.
  useEffect(() => {
    if (status !== 'uploading' && status !== 'publishing' && status !== 'scheduled') return;
    const timer = window.setInterval(() => void api.instagram(id).then((next) => { setState(next); if (next.post?.status === 'published') { onToast(`Posted to @${next.post.account}`); onPosted(); } }).catch(() => undefined), status === 'scheduled' ? 60_000 : 4_000);
    return () => window.clearInterval(timer);
  }, [id, status]); // eslint-disable-line react-hooks/exhaustive-deps
  const admin = me?.role === 'admin';
  if (!state) return null;
  if (!state.configured) return admin ? <p className="pr-info">To schedule reels on Instagram, connect PostPilot in the owner console → AI engines.</p> : null;
  if (!state.channel) return (
    <div className="pr-card">
      <span className="pr-label">Instagram</span>
      <p className="pr-info">Connect your Instagram once, then reels can be scheduled to post by themselves.</p>
      <button type="button" className="pr-btn primary block" disabled={busy} onClick={() => { setBusy(true); void connectInstagram({ projectId: id }).catch((error) => { setBusy(false); onToast(error instanceof Error ? error.message : String(error)); }); }}>{busy ? 'Opening Instagram…' : 'Connect Instagram'}</button>
    </div>
  );
  async function send(body: { when: string } | { now: true }) {
    setBusy(true);
    try {
      await beforePost().catch(() => undefined);
      const result = await api.postToInstagram(id, { ...body, ...(trial ? { trial } : {}) });
      setState((current) => current && { ...current, post: result.post }); setMoving(false);
      onToast(`${'now' in body ? 'Sending to Instagram…' : `Scheduled for ${when(body.when)}`}${trial ? ' as a trial reel' : ''}`);
    } catch (error) { onToast(error instanceof Error ? error.message : String(error)); }
    finally { setBusy(false); }
  }
  async function cancel() {
    setBusy(true);
    try { const result = await api.cancelInstagram(id); setState((current) => current && { ...current, post: result.post }); onToast('Schedule cancelled'); }
    catch (error) { onToast(error instanceof Error ? error.message : String(error)); }
    finally { setBusy(false); }
  }
  const post = state.post;
  const picker = (
    <>
      <label className="pr-label" htmlFor={`ig-${id}`}>Post on</label>
      <input id={`ig-${id}`} className="pr-input" type="datetime-local" value={slot} min={localInput(new Date(Date.now() + 5 * 60000))} onChange={(e) => setSlot(e.target.value)} disabled={busy} />
      <label className="pr-label" htmlFor={`ig-trial-${id}`}>Who sees it first</label>
      <select id={`ig-trial-${id}`} className="pr-input" value={trial} onChange={(e) => setTrial(e.target.value as InstagramTrial | '')} disabled={busy}>
        <option value="">Everyone (normal reel)</option>
        <option value="performance">Trial reel: non-followers first, Instagram shares it if it does well</option>
        <option value="manual">Trial reel: non-followers first, I share it from the app</option>
      </select>
      <div className="pr-grid2">
        <button type="button" className="pr-btn primary" disabled={busy || !slot} onClick={() => void send({ when: new Date(slot).toISOString() })}>{busy ? 'Sending…' : 'Schedule'}</button>
        <button type="button" className="pr-btn" disabled={busy} onClick={() => { if (window.confirm(`Post this reel to @${state.channel} now?`)) void send({ now: true }); }}>Post now</button>
      </div>
    </>
  );
  return (
    <div className="pr-card">
      <span className="pr-label">Instagram · @{state.channel}{post?.trial && status !== 'failed' && status !== 'cancelled' ? ' · trial reel' : ''}</span>
      {status === 'published' && post?.trial && <p className="pr-info">{post.trial === 'manual' ? 'Shown to non-followers first. Share it to your followers from the Instagram app when you are happy with it.' : 'Shown to non-followers first. Instagram shares it to your followers if it does well.'}</p>}
      {status === 'published' && <p className="pr-info">✓ On Instagram{post?.url ? <> · <a href={post.url} target="_blank" rel="noreferrer">Open post</a></> : null}</p>}
      {status === 'uploading' && <p className="pr-info">Sending the reel… this can take a minute.</p>}
      {status === 'publishing' && <p className="pr-info">Posting to Instagram now…</p>}
      {status === 'scheduled' && <>
        <p className="pr-info">Scheduled for <strong>{when(post?.scheduledFor)}</strong>. It posts by itself; you can close the app.</p>
        {moving ? picker : <div className="pr-grid2">
          <button type="button" className="pr-btn" disabled={busy} onClick={() => { if (post?.scheduledFor) setSlot(localInput(new Date(post.scheduledFor))); setMoving(true); }}>Change time</button>
          <button type="button" className="pr-btn" disabled={busy} onClick={() => void cancel()}>Cancel</button>
        </div>}
      </>}
      {(status === 'failed' || status === 'partial') && <p className="pr-error">{post?.error || 'Instagram did not take the reel.'} You can try again.</p>}
      {(!post || status === 'failed' || status === 'cancelled' || status === 'draft') && picker}
    </div>
  );
}

/**
 * Save on a phone. iPhone Safari ignores <a download> for videos, so the file is fetched as soon as the screen opens and
 * handed to the share sheet on tap ("Save Video" puts it in Photos). Elsewhere it is a normal download.
 */
export function SaveFile({ url, type, label, primary, fileName, onToast }: { url: string; type: 'video/mp4' | 'image/jpeg' | 'application/pdf'; label: string; primary?: boolean; fileName?: string; onToast: (text: string) => void }) {
  const name = fileName ?? `${type === 'video/mp4' ? 'reel' : 'cover'}-${url.match(/(\d{8}-\d{6})/)?.[1] ?? 'file'}.${type === 'video/mp4' ? 'mp4' : 'jpg'}`;
  const canShare = typeof navigator !== 'undefined' && typeof navigator.canShare === 'function' && (() => { try { return navigator.canShare({ files: [new File([], name, { type })] }); } catch { return false; } })();
  const { file, failed, retry, status, percent } = useVerifiedFile(canShare ? url : null, name, type);
  // When iPhone refuses the share sheet (it said only "Could not open the save menu", owner 2026-12-06), say why and
  // offer the video itself: it opens in the phone's player, whose share button has Save Video.
  const [refused, setRefused] = useState('');
  useEffect(() => setRefused(''), [url]);
  const cls = `pr-btn${primary ? ' primary' : ''}`;
  if (!canShare) return <a className={cls} href={url} download={name}>{label}</a>;
  if (failed) return <button type="button" className={cls} title={failed} onClick={() => { onToast('The download came through damaged. Getting it again…'); retry(); }}>Retry download</button>;
  function share() {
    if (!file) return;
    navigator.share({ files: [file] }).then(() => setRefused(''), (err) => {
      const why = `${(err as Error)?.name ?? 'Error'}: ${(err as Error)?.message ?? String(err)}`;
      if ((err as Error)?.name === 'AbortError') return; // closed the sheet
      console.error('[save] share refused', why, file.size);
      setRefused(why);
      onToast(type === 'video/mp4' ? `The phone refused the save menu (${(err as Error)?.name}). Tap ${label} again, or use Open video.` : `Could not open the save menu (${(err as Error)?.name}). Try again.`);
    });
  }
  const open = type === 'video/mp4' && refused ? <a className="pr-btn" href={`${url}${url.includes('?') ? '&' : '?'}inline=1`} target="_blank" rel="noopener" title={refused}>Open video</a> : null;
  // While it downloads the button fills up and says how far it is ("45% of 40 MB · ~20 s left").
  const button = <button type="button" className={cls} disabled={!file} onClick={share} style={file ? undefined : { backgroundImage: `linear-gradient(90deg, ${primary ? 'rgba(255,255,255,.28)' : 'rgba(16,128,112,.18)'} ${percent}%, transparent ${percent}%)` }}>{file ? label : status}</button>;
  return open ? <>{button}{open}</> : button;
}

/** Cover editor: pick the photo from the reel, edit the lines and label, or ask the AI for a new cover. */
/** Live draft of the cover while editing (same layout as the real one); the real JPEG is made once, on Save. */
function CoverDraft({ src, lines, label, look }: { src: string; lines: string[]; label: string; look?: ReelLook }) {
  const font = look ? `'${look.font}', system-ui, sans-serif` : 'inherit';
  // Rough version of the renderer's fit: about 13 characters fill the width at full size.
  const size = (text: string, base: number) => `${(base / 1080) * 100 * Math.min(1, 13 / Math.max(1, text.length))}cqw`;
  const white = (text: string) => <div style={{ fontSize: size(text, 128), color: '#fff', textShadow: '0 2px 10px rgba(0,0,0,.6)' }}>{text}</div>;
  return (
    <div className="pr-cover pr-cover-draft" style={{ fontFamily: font }}>
      <img src={src} alt="" />
      <div className="shade" />
      <div className="lines">
        {lines[0] ? white(lines[0]) : null}
        {lines[1] ? <div className="block" style={{ fontSize: size(lines[1], 118), background: look?.accent ?? '#D7F25B', color: look?.onAccent ?? '#0B0D0C' }}>{lines[1]}</div> : null}
        {lines[2] ? white(lines[2]) : null}
      </div>
      {label ? <div className="label" style={{ color: look?.coverHighlight ?? '#D7F25B' }}>{label}</div> : null}
    </div>
  );
}

export function CoverEditor({ id, onToast, owner }: { id: string; onToast: (text: string) => void; owner?: boolean }) {
  const { job, setJob } = useReel(id);
  const pkg = job?.package;
  const [lines, setLines] = useState<string[]>(['', '', '']);
  const [label, setLabel] = useState('');
  const [frame, setFrame] = useState(0);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState('');
  useEffect(() => { if (pkg && pkg.state !== 'running') { setLines(pkg.lines.length ? [...pkg.lines, '', '', ''].slice(0, 3) : ['', '', '']); setLabel(pkg.label); setFrame(pkg.frame); } }, [pkg?.state, pkg?.thumbnailUrl]); // eslint-disable-line react-hooks/exhaustive-deps
  async function act(text: string, work: () => Promise<AutoJob>, done: string) {
    setBusy(text); try { setJob(await work()); onToast(done); } catch (err) { onToast(err instanceof Error ? err.message : String(err)); } finally { setBusy(''); }
  }
  const back = <button type="button" className="pr-back" onClick={() => go(`reel-${id}`)}>‹ Back to reel</button>;
  if (!pkg) return <main className="pr-page">{back}<div className="pr-card"><small>{job ? 'This reel has no cover yet.' : 'Loading…'}</small></div></main>;
  if (pkg.state === 'running') return <main className="pr-page">{back}<h1>Edit cover</h1><p className="pr-info">Writing a new cover and caption… about 30 seconds. You can leave this screen.</p></main>;
  const saved = [...pkg.lines, '', '', ''].slice(0, 3);
  const changed = frame !== pkg.frame || label !== pkg.label || lines.some((line, i) => line !== saved[i]);
  return (
    <main className="pr-page">
      {back}
      <h1>Edit cover</h1>
      {changed || !pkg.thumbnailUrl
        ? pkg.frames[frame] && <CoverDraft src={pkg.frames[frame]} lines={lines} label={label} look={job?.look} />
        : <img className="pr-cover" src={pkg.thumbnailUrl} alt="Reel cover" />}
      {changed && <small style={{ textAlign: 'center' }}>Preview. Tap Save cover to make it.</small>}
      {pkg.frames.length > 0 && <div className="pr-field">Photo<div className="pr-frames">{pkg.frames.map((src, n) => (
        <button key={src} type="button" className={n === frame ? 'on' : ''} disabled={!!busy} aria-label={`Use frame ${n + 1}`} aria-pressed={n === frame} onClick={() => setFrame(n)}><img src={src} alt="" /></button>
      ))}</div></div>}
      <div className="pr-card">
        <label className="pr-field">Top line<input value={lines[0]} onChange={(e) => setLines([e.target.value, lines[1], lines[2]])} /></label>
        <label className="pr-field">Highlighted line<input value={lines[1]} onChange={(e) => setLines([lines[0], e.target.value, lines[2]])} /></label>
        <label className="pr-field">Bottom line<input value={lines[2]} onChange={(e) => setLines([lines[0], lines[1], e.target.value])} /></label>
        <label className="pr-field">Label<input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="SAVE THIS TIP" /></label>
        <button type="button" className="pr-btn primary block" disabled={!!busy || (!changed && !!pkg.thumbnailUrl)} onClick={() => void act('Saving…', () => api.editPackage(id, { frame, lines, label }), 'Cover saved')}>{busy || (changed || !pkg.thumbnailUrl ? 'Save cover' : 'Saved')}</button>
      </div>
      <details className="pr-card"><summary style={{ fontWeight: 700, cursor: 'pointer', minHeight: 28 }}>✨ Ask AI for a new cover and caption</summary>
        <textarea className="pr-caption" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Make the headline a question. Caption in English." />
        <button type="button" className="pr-btn block" disabled={!!busy} onClick={() => void act('Starting…', () => api.remakePackage(id, notes), 'Making a new cover…')}>Make a new one</button>
        <small>Takes about 30 seconds.</small>
      </details>
      {owner && <FaceCover id={id} busy={!!busy} onToast={onToast} />}
    </main>
  );
}

/**
 * Owner: a cover with the doctor's real face, designed by ChatGPT in Chrome. Two looks (user, 2026-11-30); the best
 * photo of her (closed-mouth smile at the camera) is picked from the video. It replaces the cover at the end of the reel.
 */
function FaceCover({ id, busy, onToast }: { id: string; busy: boolean; onToast: (text: string) => void }) {
  const [started, setStarted] = useState(false);
  async function make(coverStyle: 'side' | 'split') {
    try { await api.addCover(id, coverStyle); setStarted(true); onToast('Making the face cover in ChatGPT… about 5 minutes.'); }
    catch (err) { onToast(err instanceof Error ? err.message : String(err)); }
  }
  return (
    <div className="pr-card">
      <span className="pr-label">Cover with Dr.'s face (ChatGPT)</span>
      <div className="pr-grid2">
        <button type="button" className="pr-btn" disabled={busy || started} onClick={() => void make('side')}>Side face</button>
        <button type="button" className="pr-btn" disabled={busy || started} onClick={() => void make('split')}>Picture + face</button>
      </div>
      <small>{started ? 'Working on it. Come back in about 5 minutes and tap Save cover to set it on Instagram.' : 'Uses one of her saved portraits. Makes a new cover image for Instagram (Save cover); the video is not changed.'}</small>
    </div>
  );
}

/** The reel preview; if it fails to load (server restarting, file just swapped after a speed change), try again a few times. */
function RetryVideo({ src, poster }: { src: string; poster?: string }) {
  const [tries, setTries] = useState(0);
  useEffect(() => setTries(0), [src]);
  const url = tries ? `${src}${src.includes('?') ? '&' : '?'}try=${tries}` : src;
  return <video key={url} className="pr-video" src={url} controls playsInline preload="metadata" poster={poster}
    onError={() => { if (tries < 4) setTimeout(() => setTries((n) => n + 1), 2000 * (tries + 1)); }} />;
}
