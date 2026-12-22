import { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_FACE_STYLE, FaceStyleFields, faceStyleBody, type FaceStyle } from './FaceStyle';
import { api, uploadFile, type Me, type RenderChoices } from '../api';
import { go, picturesPreference, type PendingReel } from './PhoneApp';
import { chooseFiles } from '../device-files';
import { DoctorPick, useDoctors } from './DoctorPick';
import { BrollShareSlider } from './BrollShare';

/** Her own clips & photos (owner, 2026-12-04): a treatment, a clinic event, a screen recording… Gemini watches the videos and puts the right parts on the right words. */
type OwnPick = { file: File; note: string; kind: 'video' | 'image' };
const isVideo = (file: File) => file.type.startsWith('video') || /\.(mov|mp4|m4v|webm|mkv)$/i.test(file.name);

/** Last step before a reel is made: length (and, for the owner, which account), then the upload with time left. */
const LENGTHS: Array<{ label: string; value?: number }> = [{ label: 'Auto' }, { label: '30 s', value: 30 }, { label: '45 s', value: 45 }, { label: '60 s', value: 60 }, { label: '90 s', value: 90 }];
const mb = (bytes: number) => `${Math.max(0.1, bytes / 1024 / 1024).toFixed(bytes > 100 * 1024 * 1024 ? 0 : 1)} MB`;

export function NewReel({ me, pending, onStarted, onCancel }: { me: Me | null; pending: PendingReel | null; onStarted: (projectId: string) => void; onCancel: () => void }) {
  const [length, setLength] = useState<number | undefined>(pending?.idea && pending.idea.seconds <= 40 ? 45 : undefined);
  // A reel to film belongs to the mentor plan's account (the owner may be looking at another one).
  const [workspaceId, setWorkspaceId] = useState(pending?.mentor?.account ?? 'personal');
  const [progress, setProgress] = useState<{ sent: number; size: number; eta?: number } | null>(null);
  const [phase, setPhase] = useState<'idle' | 'uploading' | 'starting'>('idle');
  const [error, setError] = useState('');
  // Several clips: the owner sets their order here (the gallery's order is not always the planned one).
  const [order, setOrder] = useState<number[]>(() => (pending?.files ?? []).map((_, i) => i));
  const [lengths, setLengths] = useState<Record<number, number>>({});
  const [guide, setGuide] = useState(false);
  const [brollShare, setBrollShare] = useState<number | null>(null);
  const [pixar, setPixar] = useState(0); const [stick, setStick] = useState(false);
  // Edit style (owner, 2026-12-10): the talking video as now, or "face + pictures" like the face + voice reels.
  const [faceStyle, setFaceStyle] = useState<FaceStyle | null>(null);
  // An account set to "Uploads as face + pictures" (owner console) starts on that edit style; "Talking video" still works.
  const startsAsFacePictures = Boolean((me?.role === 'member' ? me.workspace : me?.workspaces?.find((w) => w.id === workspaceId))?.facePictures);
  useEffect(() => { setFaceStyle(startsAsFacePictures ? DEFAULT_FACE_STYLE : null); }, [startsAsFacePictures]);
  const [own, setOwn] = useState<OwnPick[]>([]);
  const doctors = useDoctors(workspaceId); const [doctor, setDoctor] = useState<string>();
  useEffect(() => setDoctor(undefined), [workspaceId]);
  const scrolledToClips = useRef(false); // "Talk + your own clips": show that section once
  const addOwn = async () => { // the chooser must open inside the click
    const picked = await chooseFiles('image/*,video/*,.jpg,.jpeg,.png,.heic,.webp,.mov,.mp4,.m4v', true);
    setOwn((now) => [...now, ...picked.map((file) => ({ file, note: '', kind: isVideo(file) ? 'video' as const : 'image' as const }))].slice(0, 12));
  };
  const urls = useMemo(() => (pending?.files ?? []).map((file) => URL.createObjectURL(file)), [pending?.files]);
  useEffect(() => () => urls.forEach((url) => URL.revokeObjectURL(url)), [urls]);
  const startedAt = useRef(0);
  // Owner with more than one render computer: pick where this reel renders (default: the Computers page choice).
  const [choices, setChoices] = useState<RenderChoices | null>(null); const [renderOn, setRenderOn] = useState('default');
  useEffect(() => { if (me?.role === 'admin') void api.renderChoices().then(setChoices).catch(() => undefined); }, [me?.role]);

  if (!pending?.files.length) {
    return <main className="pr-page"><div className="pr-empty"><strong>No video chosen</strong><span>Record a reel or upload a video from Home.</span>
      <button type="button" className="pr-btn primary" onClick={() => go('home')}>Go to Home</button></div></main>;
  }
  const files = order.map((i) => pending.files[i]).filter(Boolean); const total = [...files, ...own.map((o) => o.file)].reduce((sum, file) => sum + file.size, 0);
  const account = me?.role === 'member' ? me.workspace : me?.workspaces?.find((w) => w.id === workspaceId);
  const apiOnly = account?.effectiveProfile === 'api';
  // Cartoon scenes (owner, 2026-12-03): the account may allow them; the doctor turns them on per reel (off by default).
  const allowed = !apiOnly ? account?.cutaways : undefined;

  async function make() {
    setError(''); setPhase('uploading'); startedAt.current = Date.now();
    try {
      const ids: string[] = []; let done = 0;
      for (const file of files) {
        ids.push(await uploadFile(file, ({ sent }) => {
          const all = done + sent; const elapsed = (Date.now() - startedAt.current) / 1000;
          const rate = elapsed > 2 ? all / elapsed : 0;
          setProgress({ sent: all, size: total, eta: rate ? (total - all) / rate : undefined });
        }));
        done += file.size;
      }
      const media: Array<{ uploadId: string; note: string }> = [];
      for (const item of own) {
        media.push({ uploadId: await uploadFile(item.file, ({ sent }) => {
          const all = done + sent; const elapsed = (Date.now() - startedAt.current) / 1000; const rate = elapsed > 2 ? all / elapsed : 0;
          setProgress({ sent: all, size: total, eta: rate ? (total - all) / rate : undefined });
        }), note: item.note.trim() });
        done += item.file.size;
      }
      setPhase('starting');
      const project = await api.selectProject(ids, true, me?.role === 'admin' ? workspaceId : undefined, pending?.narrated);
      if (pending?.idea) await api.renameProject(project.id, pending.idea.title).catch(() => undefined);
      await api.startAuto(project.id, { ...(doctor ? { doctor } : {}), targetDurationSec: length, imageProvider: apiOnly ? 'gemini' : picturesPreference(), review: true, thumbnail: true, postCaption: true, renderOn: renderOn === 'default' ? undefined : renderOn, ...(media.length ? { media } : {}), ...(pending?.narrated ? { narrated: true } : {}), ...(guide ? { guide: true } : {}), ...(brollShare !== null && !pending?.narrated ? { brollShare } : {}),
        ...(faceStyle && !pending?.narrated ? { faceStyle: faceStyleBody(faceStyle) } : {}),
        ...(!faceStyle && allowed && (pixar > 0 || stick) ? { cutaways: { pixar: { on: pixar > 0 && allowed.pixar.on, share: pixar || 0.4 }, stick: { on: stick && allowed.stick.on, maxScenes: allowed.stick.maxScenes } } } : {}) });
      // Her video for a reel of the mentor's week: it takes the script's slot and leaves "To film". The reel is already
      // named after the script, so even if this call fails nothing makes an AI version of it.
      if (pending?.mentor) await api.mentorFilmed(pending.mentor.account, pending.mentor.id, project.id).catch((err) => console.warn('mentor film link', err));
      onStarted(project.id);
    } catch (err) { setError(err instanceof Error ? err.message : String(err)); setPhase('idle'); }
  }

  if (phase !== 'idle') {
    const percent = progress ? Math.min(100, Math.round((progress.sent / progress.size) * 100)) : 0;
    return (
      <main className="pr-page">
        <div className="pr-top"><h1>{phase === 'starting' ? 'Starting your reel' : 'Sending your video'}</h1></div>
        <div className="pr-card">
          <strong>{pending.idea?.title ?? `${files.length} clip${files.length === 1 ? '' : 's'}`}</strong>
          <div className="pr-bar" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${phase === 'starting' ? 100 : percent}%` }} /></div>
          <small>{phase === 'starting' ? 'Upload done. Setting things up…' : progress ? `${percent}% · ${mb(progress.sent)} of ${mb(progress.size)}${progress.eta !== undefined ? ` · about ${Math.max(1, Math.round(progress.eta))} s left` : ''}` : 'Starting upload…'}</small>
        </div>
        <p className="pr-info">Keep PractiReel open until the upload finishes. After that you can lock your phone; we'll notify you when the reel needs you.</p>
      </main>
    );
  }

  return (
    <main className="pr-page">
      <button type="button" className="pr-back" onClick={onCancel}>‹ Cancel</button>
      <h1>Ready to make your reel</h1>
      <div className="pr-card pr-files">
        <strong style={{ color: 'var(--ink)' }}>{pending.idea?.title ?? (pending.narrated ? 'Your voice-over' : pending.source === 'camera' ? 'Your recording' : 'Your video')}</strong>
        {files.length === 1 && <span>{files[0].name.replace(/-\d{10,}/, '')} · {mb(files[0].size)}</span>}
        {files.length > 1 && <>
          <small>Your clips play in this order. Use ↑ ↓ to put them in the order you planned (for example the ending last).</small>
          <ol style={{ listStyle: 'none', padding: 0, margin: '6px 0 0', display: 'grid', gap: 8 }}>
            {order.map((fileIndex, i) => {
              const file = pending.files[fileIndex];
              const move = (by: number) => setOrder((current) => { const next = [...current]; [next[i], next[i + by]] = [next[i + by], next[i]]; return next; });
              return (
                <li key={fileIndex} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, minWidth: 16, color: 'var(--ink)' }}>{i + 1}</span>
                  <video src={`${urls[fileIndex]}#t=0.5`} muted playsInline preload="metadata" style={{ width: 44, height: 78, objectFit: 'cover', borderRadius: 6, background: '#000', flex: 'none' }}
                    onLoadedMetadata={(e) => { const seconds = e.currentTarget.duration; if (Number.isFinite(seconds)) setLengths((all) => ({ ...all, [fileIndex]: seconds })); }} />
                  <span style={{ flex: 1, minWidth: 0 }}>{file.name.replace(/-\d{10,}/, '')}<small style={{ display: 'block' }}>{lengths[fileIndex] ? `${Math.round(lengths[fileIndex])} s · ` : ''}{mb(file.size)}</small></span>
                  <span style={{ display: 'grid', gap: 4 }}>
                    <button type="button" className="pr-btn small" aria-label={`Move clip ${i + 1} up`} disabled={phase !== 'idle' || i === 0} onClick={() => move(-1)}>↑</button>
                    <button type="button" className="pr-btn small" aria-label={`Move clip ${i + 1} down`} disabled={phase !== 'idle' || i === order.length - 1} onClick={() => move(1)}>↓</button>
                  </span>
                </li>
              );
            })}
          </ol>
        </>}
      </div>
      <div className="pr-card pr-options">
        {!pending.narrated && <DoctorPick doctors={doctors} value={doctor} onPick={setDoctor} label="Who is in the video?" hint={doctor ? 'Their name shows on the reel.' : 'Pick one, so the right name shows on the reel.'} />}
        <div className="pr-field">Reel length<div className="pr-chips">{LENGTHS.map((option) => (
          <button key={option.label} type="button" className={`pr-chip${length === option.value ? ' on' : ''}`} onClick={() => setLength(option.value)}>{option.label}</button>
        ))}</div><small>Auto keeps every idea once and cuts the rest.</small></div>
        {!pending.narrated && !apiOnly && <div className="pr-field">Edit style<div className="pr-chips">
          <button type="button" className={`pr-chip${faceStyle ? '' : ' on'}`} onClick={() => setFaceStyle(null)}>Talking video</button>
          <button type="button" className={`pr-chip${faceStyle ? ' on' : ''}`} onClick={() => setFaceStyle(faceStyle ?? DEFAULT_FACE_STYLE)}>Face + pictures</button>
        </div><small>{faceStyle ? 'Lots of pictures, with you full screen coming back between them. No Pixar clips.' : 'You on screen, with pictures and graphics over parts of it.'}</small></div>}
        {faceStyle && !pending.narrated && <FaceStyleFields value={faceStyle} onChange={setFaceStyle} />}
        {!pending.narrated && !faceStyle && <BrollShareSlider value={brollShare} onChange={setBrollShare} />}
        {!faceStyle && allowed?.pixar.on && <div className="pr-field">Pixar cartoon clips<div className="pr-chips">{[0, 0.2, 0.3, 0.4, 0.5].map((share) => (
          <button key={share} type="button" className={`pr-chip${pixar === share ? ' on' : ''}`} onClick={() => setPixar(share)}>{share ? `${Math.round(share * 100)}%` : 'Off'}</button>
        ))}</div><small>Animated story clips over your talk, opening with one as the hook. The % is how much of the reel they cover; your voice plays throughout. Takes about 20–40 minutes longer.</small></div>}
        {!faceStyle && allowed?.stick.on && <label className="pr-field" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><span>Stick-figure scenes<small style={{ display: 'block' }}>Up to {allowed.stick.maxScenes} short scenes with your cartoon head.</small></span>
          <input type="checkbox" checked={stick} onChange={() => setStick(!stick)} style={{ width: 22, height: 22 }} /></label>}
        <label className="pr-field" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><span>Also make a PDF guide<small style={{ display: 'block' }}>Saying "comment PDF and I'll send it"? We write that PDF: every step, the full prompt and examples, in a clean field-manual design. The reel shows it scrolling on a phone when you talk about it, and you get it to share.</small></span>
          <input type="checkbox" checked={guide} onChange={() => setGuide(!guide)} style={{ width: 22, height: 22 }} /></label>
        {me?.role === 'admin' && (me.workspaces?.length ?? 0) > 1 && (
          <label className="pr-field">For account<select value={workspaceId} onChange={(e) => setWorkspaceId(e.target.value)}>
            {me.workspaces!.map((w) => <option key={w.id} value={w.id}>{w.name}{w.effectiveProfile === 'api' ? ' (API)' : ''}</option>)}
          </select></label>
        )}
        {choices && choices.options.length > 2 && (
          <label className="pr-field">Render on<select value={renderOn} onChange={(e) => setRenderOn(e.target.value)}>
            <option value="default">Default ({choices.options.find((o) => o.id === choices.defaultRenderOn)?.name ?? 'any free computer'})</option>
            {choices.options.map((o) => <option key={o.id} value={o.id}>{o.name}{o.online === false ? ' (offline)' : ''}</option>)}
          </select></label>
        )}
      </div>
      <div className={`pr-card pr-options${pending.withClips || pending.narrated ? ' pr-highlight' : ''}`} ref={(el) => { if (el && (pending.withClips || pending.narrated) && !scrolledToClips.current) { scrolledToClips.current = true; el.scrollIntoView({ block: 'center' }); } }}>
        <div className="pr-field">{pending.narrated ? 'Your clips & photos (add at least one)' : <>Your own clips &amp; photos{pending.withClips ? '' : ' (optional)'}</>}
          <small>A treatment you did, a clinic event, a screen recording, before/after photos. We watch your videos and show the right part when you talk about it (muted). Say where, or leave it blank and we pick the spot.</small>
          {own.map((item, i) => (
            <div key={`${item.file.name}-${i}`} className="dn-own">
              <div className="dn-own-head"><span>{item.kind === 'video' ? '🎬' : '🖼️'} {i + 1}. {item.file.name.slice(0, 40)} · {mb(item.file.size)}</span>
                <button type="button" className="pr-btn small text" onClick={() => setOwn((now) => now.filter((_, j) => j !== i))} aria-label={`Remove ${item.file.name}`}>Remove</button></div>
              <input type="text" value={item.note} maxLength={300} placeholder={item.kind === 'video' ? 'What it shows / where, e.g. the root canal I did, when I talk about pain (optional)' : 'Where to show it, e.g. when I say ‘white patches’ (optional)'}
                onChange={(e) => setOwn((now) => now.map((o, j) => j === i ? { ...o, note: e.target.value } : o))} />
            </div>
          ))}
          <button type="button" className="pr-btn small" style={{ alignSelf: 'flex-start' }} disabled={own.length >= 12} onClick={() => void addOwn()}>+ Add clips or photos</button>
        </div>
      </div>
      <p className="pr-info">Next: we write down what you said, cut it, and show it to you before anything is made. A reel is only counted when it's finished.</p>
      {error && <p className="pr-error">{error}</p>}
      {pending.narrated && !own.length && <p className="pr-info">Add your procedure clips or any clips above. Gemini watches them and edits them to your voice.</p>}
      <button type="button" className="pr-btn primary block" disabled={Boolean(pending.narrated) && !own.length} onClick={() => void make()}>{error ? 'Try again' : 'Make my reel'}</button>
    </main>
  );
}
