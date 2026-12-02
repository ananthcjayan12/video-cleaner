import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Owner console → customer → Brand setup: onboarding a new clinic step by step (server/brand-setup.ts).
 * Every step saves into the clinic's brand folder; reels use whatever is there and fall back to the field's look.
 */
type FileRef = { path: string; v: number };
type Clinic = { clinicName?: string; doctorName?: string; pronoun?: 'she' | 'he' | 'they'; about?: string; place?: string; phone?: string; address?: string; hours?: string; instagram?: string; caricature?: 'doctor' | 'mascot'; flowAccount?: string };
type Theme = Record<string, any> & { logo?: { above?: string; name?: string; below?: string }; tagline?: string; coverStyle?: string };
type Job = { step: string; state: 'running' | 'done' | 'failed'; startedAt: number; finishedAt?: number; lines: string[]; error?: string };
type Brand = {
  name: string; niche: string; clinic: Clinic; theme: Theme; flowAccountDefault: string;
  logo: FileRef | null; photos: FileRef[]; avatar: FileRef | null; portraits: FileRef[];
  caricature: { reference: FileRef | null; keyframes: FileRef[]; clips: FileRef[] };
  clips: Array<{ id: string; useWhen: string }>;
  outro: (Record<string, any> & { video: FileRef | null }) | null;
  freebies: Array<{ keyword: string; title: string; file: string; about: string }>;
  styleRefs: FileRef[]; samples: FileRef[]; stickFaces: FileRef[]; job: Job | null;
  endingReels: Array<{ id: string; name: string; createdAt: string; seconds: number }>;
};

const COLOUR_KEYS: Array<[string, string]> = [['dark', 'Dark'], ['deep', 'Deep'], ['ribbon', 'Ribbon'], ['glow', 'Glow'], ['soft', 'Soft'], ['card', 'Card']];
const CLIP_LABEL: Record<string, string> = { simple_nod: 'Nod (follow ask)', question_pop: 'Question pop', storybook: 'Storybook (PDF offer)' };
const STYLE_LABEL: Record<string, string> = { side: 'Side face', split: 'Picture + face', post: 'Post look (no face)' };

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, headers: init?.body instanceof Blob ? init.headers : { 'Content-Type': 'application/json', ...(init?.headers ?? {}) } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || `Request failed (${response.status})`);
  return body as T;
}

export function BrandSetup({ workspaceId, toast }: { workspaceId: string; toast: (text: string) => void }) {
  const base = `/api/admin/brands/${encodeURIComponent(workspaceId)}`;
  const [brand, setBrand] = useState<Brand | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => { try { setBrand(await call<Brand>(base)); setError(''); } catch (err) { setError(err instanceof Error ? err.message : String(err)); } }, [base]);
  useEffect(() => { void load(); }, [load]);
  const running = brand?.job?.state === 'running';
  useEffect(() => { if (!running) return; const timer = setInterval(() => void load(), 5000); return () => clearInterval(timer); }, [running, load]);

  const url = (file: FileRef) => `${base}/file?path=${encodeURIComponent(file.path)}&v=${file.v}`;
  const act = async (work: () => Promise<unknown>, done: string) => { try { await work(); toast(done); } catch (err) { toast(err instanceof Error ? err.message : String(err)); } await load(); };
  const upload = (kind: string, file: Blob, name: string, extra: Record<string, string> = {}) =>
    call(`${base}/upload?${new URLSearchParams({ kind, name, ...extra })}`, { method: 'PUT', body: file, headers: { 'Content-Type': 'application/octet-stream' } });
  const remove = (file: FileRef) => act(() => call(`${base}/file?path=${encodeURIComponent(file.path)}`, { method: 'DELETE' }), 'Removed.');
  const run = (step: string, body: Record<string, unknown> = {}, label = 'Started') => act(() => call(`${base}/run/${step}`, { method: 'POST', body: JSON.stringify(body) }), `${label}. This takes a few minutes; you can leave this page.`);
  const saveDetails = (body: Record<string, unknown>, done = 'Saved.') => act(() => call(`${base}/details`, { method: 'PUT', body: JSON.stringify(body) }), done);

  if (error && !brand) return <section className="oc-card"><p className="oc-error">Could not load: {error}</p></section>;
  if (!brand) return <p className="oc-muted">Loading…</p>;

  const steps: Array<[string, string, boolean]> = [
    ['bs-details', 'Details', Boolean(brand.theme.logo?.name && brand.clinic.phone)],
    ['bs-logo', 'Logo & colours', Boolean(brand.logo && brand.theme.ribbon)],
    ['bs-doctor', 'Doctor photos', Boolean(brand.avatar && brand.portraits.length)],
    ['bs-caricature', 'Caricature', brand.caricature.clips.length > 0],
    ['bs-ending', 'Saved ending', Boolean(brand.outro?.video)],
    ['bs-freebies', 'Freebies', brand.freebies.length > 0],
    ['bs-covers', 'Thumbnails', Boolean(brand.theme.coverStyle && brand.samples.length)],
    ['bs-stick', 'Stick-reel faces', brand.stickFaces.length >= 5],
  ];
  const done = steps.filter((s) => s[2]).length;
  return (
    <div className="oc-bs">
      <section className="oc-card">
        <div className="oc-card-head"><h2>Brand setup <small className="oc-muted">{done} of {steps.length} done</small></h2><button type="button" className="oc-btn small" onClick={() => void load()}>Refresh</button></div>
        <ol className="oc-bs-steps">{steps.map(([id, label, ok], i) => <li key={id} className={ok ? 'ok' : ''}><a href={`#${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); }}><b>{ok ? '✓' : i + 1}</b>{label}</a></li>)}</ol>
        <p className="oc-muted">Reels use whatever is set up here. Anything missing falls back to the {brand.niche} look, so the clinic can start before every step is done.</p>
        {brand.job && <JobBanner job={brand.job} />}
      </section>
      <DetailsStep brand={brand} save={saveDetails} />
      <LogoStep brand={brand} url={url} base={base} upload={upload} act={act} save={saveDetails} />
      <DoctorStep brand={brand} url={url} upload={upload} act={act} remove={remove} run={run} busy={running} />
      <CaricatureStep brand={brand} url={url} upload={upload} act={act} remove={remove} run={run} save={saveDetails} busy={running} />
      <EndingStep brand={brand} url={url} run={run} busy={running} />
      <FreebiesStep brand={brand} upload={upload} act={act} remove={remove} />
      <CoversStep brand={brand} url={url} upload={upload} act={act} remove={remove} run={run} save={saveDetails} busy={running} />
      <StickFacesStep brand={brand} url={url} run={run} busy={running} />
    </div>
  );
}

function JobBanner({ job }: { job: Job }) {
  const minutes = Math.max(0, Math.round(((job.finishedAt ?? Date.now()) - job.startedAt) / 60_000));
  return (
    <div className={`oc-bs-job ${job.state}`} role="status">
      <strong>{job.state === 'running' ? '⏳' : job.state === 'done' ? '✓' : '!'} {job.step}: {job.state === 'running' ? `working (${minutes} min)…` : job.state === 'done' ? 'done' : 'failed'}</strong>
      {job.error && <span>{job.error}</span>}
      {job.lines.length > 0 && <small>{job.lines[job.lines.length - 1]}</small>}
    </div>
  );
}

type StepProps = { brand: Brand; url: (f: FileRef) => string };
type Act = (work: () => Promise<unknown>, done: string) => Promise<void>;
type Upload = (kind: string, file: Blob, name: string, extra?: Record<string, string>) => Promise<unknown>;
type Run = (step: string, body?: Record<string, unknown>, label?: string) => Promise<void>;
type Save = (body: Record<string, unknown>, done?: string) => Promise<void>;

function Step({ id, n, title, ok, children, hint }: { id: string; n: number; title: string; ok: boolean; children: React.ReactNode; hint?: string }) {
  return (
    <section className="oc-card oc-bs-step" id={id}>
      <div className="oc-card-head"><h2><span className={`oc-bs-n ${ok ? 'ok' : ''}`}>{ok ? '✓' : n}</span> {title}</h2>{hint && <small className="oc-muted">{hint}</small>}</div>
      {children}
    </section>
  );
}

function FilePick({ label, accept, multiple, onFiles, disabled }: { label: string; accept: string; multiple?: boolean; onFiles: (files: File[]) => void; disabled?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  return <>
    <button type="button" className="oc-btn small" disabled={disabled} onClick={() => ref.current?.click()}>{label}</button>
    <input ref={ref} type="file" accept={accept} multiple={multiple} hidden onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ''; if (files.length) onFiles(files); }} />
  </>;
}

function Thumb({ src, onRemove, label, tall = true }: { src: string; onRemove?: () => void; label?: string; tall?: boolean }) {
  return (
    <figure className={`oc-bs-thumb ${tall ? 'tall' : ''}`}>
      <a href={src} target="_blank" rel="noreferrer"><img src={src} alt={label ?? ''} loading="lazy" /></a>
      {(label || onRemove) && <figcaption>{label}{onRemove && <button type="button" className="oc-link danger" onClick={onRemove}>Remove</button>}</figcaption>}
    </figure>
  );
}

/* 1 */
function DetailsStep({ brand, save }: { brand: Brand; save: Save }) {
  const [form, setForm] = useState(() => ({ ...brand.clinic, above: brand.theme.logo?.above ?? '', name: brand.theme.logo?.name ?? '', below: brand.theme.logo?.below ?? '', tagline: brand.theme.tagline ?? '' }));
  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const field = (key: string, label: string, placeholder = '', wide = false) => (
    <label className={wide ? 'wide' : ''}>{label}<input value={String((form as any)[key] ?? '')} onChange={set(key)} placeholder={placeholder} /></label>
  );
  return (
    <Step id="bs-details" n={1} title="Clinic details" ok={Boolean(brand.theme.logo?.name && brand.clinic.phone)} hint="Name plate, covers, ChatGPT prompts">
      <form className="oc-bs-form" onSubmit={(e) => { e.preventDefault(); const { above, name, below, tagline, ...clinic } = form; void save({ ...clinic, tagline, logo: { above, name, below } }, 'Details saved.'); }}>
        {field('clinicName', 'Clinic name (full)', 'Dr. Meera\'s Spine & Sports Physio')}
        {field('doctorName', 'Doctor', 'Dr. Meera Nair')}
        <label>Doctor is<select value={form.pronoun ?? 'they'} onChange={set('pronoun')}><option value="she">she / her</option><option value="he">he / him</option><option value="they">they / them</option></select></label>
        {field('about', 'What the clinic is (for ChatGPT)', 'a physiotherapy clinic in Kochi', true)}
        <fieldset className="wide"><legend>Name plate, like their signboard</legend>
          {field('above', 'Small line above', 'Dr. Meera\'s')}{field('name', 'Big name', 'Spine Care')}{field('below', 'Line below', 'PHYSIOTHERAPY')}
        </fieldset>
        {field('tagline', 'Tagline', 'Move better, live better', true)}
        {field('place', 'Place (on the plate)', 'Kakkanad')}{field('phone', 'Phone (on the plate)', '98470 00000')}
        {field('address', 'Address', '', true)}{field('hours', 'Timings', 'Mon–Sat 9 AM–7 PM')}{field('instagram', 'Instagram', '@handle')}
        <div className="wide"><button type="submit" className="oc-btn primary">Save details</button></div>
      </form>
    </Step>
  );
}

/* 2 */
function LogoStep({ brand, url, base, upload, act, save }: StepProps & { base: string; upload: Upload; act: Act; save: Save }) {
  const [colours, setColours] = useState<Record<string, string>>(() => Object.fromEntries(COLOUR_KEYS.map(([k]) => [k, brand.theme[k] ?? ''])));
  const [found, setFound] = useState<string[]>([]);
  useEffect(() => { setColours(Object.fromEntries(COLOUR_KEYS.map(([k]) => [k, brand.theme[k] ?? '']))); }, [brand.theme]);
  const suggest = (colour?: string) => act(async () => {
    const answer = await call<{ colours: string[]; base: string; theme: Record<string, string> }>(`${base}/colours`, { method: 'POST', body: JSON.stringify(colour ? { colour } : {}) });
    setFound(answer.colours); setColours((c) => ({ ...c, ...answer.theme }));
  }, 'Colours suggested from the logo. Check the preview, then save.');
  const ok = Boolean(brand.logo && brand.theme.ribbon);
  return (
    <Step id="bs-logo" n={2} title="Logo and colours" ok={ok} hint="Captions, graphics, plate, covers">
      <div className="oc-bs-row">
        {brand.logo ? <Thumb src={url(brand.logo)} label="Logo" tall={false} /> : <p className="oc-empty">No logo yet.</p>}
        <div className="oc-bs-col">
          <FilePick label={brand.logo ? 'Replace logo' : 'Upload logo'} accept="image/png,image/jpeg,image/webp" onFiles={([file]) => void act(async () => { await upload('logo', file, file.name); }, 'Logo saved.')} />
          <button type="button" className="oc-btn small" disabled={!brand.logo} onClick={() => void suggest()}>Suggest colours from logo</button>
          {found.length > 0 && <div className="oc-bs-swatches" aria-label="Logo colours">{found.map((c) => <button key={c} type="button" title={`Build from ${c}`} style={{ background: c }} onClick={() => void suggest(c)} />)}<small className="oc-muted">Click one to build from it</small></div>}
        </div>
      </div>
      <div className="oc-bs-colours">{COLOUR_KEYS.map(([key, label]) => (
        <label key={key}><input type="color" value={colours[key] || '#000000'} onChange={(e) => setColours((c) => ({ ...c, [key]: e.target.value.toUpperCase() }))} /><span>{label}<small>{colours[key] || '—'}</small></span></label>
      ))}</div>
      <ThemePreview colours={colours} logo={brand.theme.logo} />
      <div><button type="button" className="oc-btn primary" disabled={!colours.ribbon} onClick={() => void save({ colours }, 'Colours saved. New reels use them.')}>Save colours</button></div>
    </Step>
  );
}
function ThemePreview({ colours, logo }: { colours: Record<string, string>; logo?: Theme['logo'] }) {
  const c = (k: string, d: string) => colours[k] || d;
  return (
    <div className="oc-bs-preview" style={{ background: `linear-gradient(160deg, ${c('deep', '#14181A')}, ${c('dark', '#0B0D0C')})` }}>
      <div className="cap">How to sit <b style={{ color: c('glow', '#fff') }}>correctly</b> at work</div>
      <div className="rib" style={{ background: c('ribbon', '#333') }}>Save this for later</div>
      <div className="plate"><small style={{ color: '#fff' }}>{logo?.above || 'Dr. Name\'s'}</small><strong>{logo?.name || 'Clinic'}</strong><em style={{ color: c('glow', '#fff') }}>{logo?.below || 'CLINIC'}</em></div>
      <div className="card" style={{ background: c('card', '#fff'), color: c('dark', '#000') }}>Tip card <span style={{ background: c('soft', '#eee') }}>soft</span></div>
    </div>
  );
}

/* 3 */
function DoctorStep({ brand, url, upload, act, remove, run, busy }: StepProps & { upload: Upload; act: Act; remove: (f: FileRef) => void; run: Run; busy: boolean }) {
  const [crop, setCrop] = useState<FileRef | null>(null);
  return (
    <Step id="bs-doctor" n={3} title="Doctor photos, badge and portraits" ok={Boolean(brand.avatar && brand.portraits.length)} hint="Watermark badge + face covers">
      <p className="oc-muted">Upload 3–5 clear phone photos of the doctor: face visible, good light, different angles.</p>
      <div className="oc-bs-grid">
        {brand.photos.map((photo) => <Thumb key={photo.path} src={url(photo)} label={photo.path.split('/').pop()} onRemove={() => remove(photo)} />)}
      </div>
      <div className="oc-bs-actions">
        <FilePick label="Add photos" accept="image/png,image/jpeg,image/webp" multiple onFiles={(files) => void act(async () => { for (const file of files) await upload('photo', file, file.name); }, `${files.length} photo${files.length === 1 ? '' : 's'} added.`)} />
      </div>
      <h3 className="oc-bs-h3">Round badge (watermark)</h3>
      <div className="oc-bs-row">
        {brand.avatar ? <img className="oc-bs-avatar" src={url(brand.avatar)} alt="Badge" /> : <p className="oc-empty">No badge yet.</p>}
        <div className="oc-bs-col">
          {brand.photos.length > 0 ? <label className="oc-inline">Make it from<select value={crop?.path ?? ''} onChange={(e) => setCrop(brand.photos.find((p) => p.path === e.target.value) ?? null)}><option value="">Pick a photo…</option>{brand.photos.map((p) => <option key={p.path} value={p.path}>{p.path.split('/').pop()}</option>)}</select></label> : <small className="oc-muted">Add photos first.</small>}
        </div>
      </div>
      {crop && <AvatarCropper src={url(crop)} onSave={(blob) => void act(async () => { await upload('avatar', blob, 'avatar.png'); setCrop(null); }, 'Badge saved.')} />}
      <h3 className="oc-bs-h3">Portraits for face covers <small className="oc-muted">(ChatGPT, 5 poses, mouth-closed smile)</small></h3>
      <div className="oc-bs-grid">
        {brand.portraits.map((p) => <Thumb key={p.path} src={url(p)} label={p.path.split('/').pop()} onRemove={() => remove(p)} />)}
      </div>
      <div className="oc-bs-actions">
        <button type="button" className="oc-btn primary small" disabled={busy || !brand.photos.length || brand.portraits.length >= 5} onClick={() => void run('portraits', {}, 'Making portraits in ChatGPT')}>{brand.portraits.length ? `Make the missing ${5 - brand.portraits.length}` : 'Make 5 portraits'}</button>
        <small className="oc-muted">Remove any that don't look like the doctor, then make them again.</small>
      </div>
    </Step>
  );
}
function AvatarCropper({ src, onSave }: { src: string; onSave: (blob: Blob) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null); const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1.6); const [x, setX] = useState(0.5); const [y, setY] = useState(0.35);
  useEffect(() => { const img = new Image(); img.onload = () => setImage(img); img.src = src; }, [src]);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d'); if (!ctx || !image) return;
    const size = 512; const side = Math.min(image.width, image.height) / zoom;
    const sx = Math.max(0, Math.min(image.width - side, x * image.width - side / 2)); const sy = Math.max(0, Math.min(image.height - side, y * image.height - side / 2));
    ctx.clearRect(0, 0, size, size); ctx.save(); ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(image, sx, sy, side, side, 0, 0, size, size); ctx.restore();
  }, [image, zoom, x, y]);
  return (
    <div className="oc-bs-row">
      <canvas ref={canvas} width={512} height={512} className="oc-bs-avatar big" />
      <div className="oc-bs-col">
        <label className="oc-inline">Zoom<input type="range" min={1} max={4} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} /></label>
        <label className="oc-inline">Left–right<input type="range" min={0} max={1} step={0.01} value={x} onChange={(e) => setX(Number(e.target.value))} /></label>
        <label className="oc-inline">Up–down<input type="range" min={0} max={1} step={0.01} value={y} onChange={(e) => setY(Number(e.target.value))} /></label>
        <button type="button" className="oc-btn primary small" disabled={!image} onClick={() => canvas.current?.toBlob((blob) => blob && onSave(blob), 'image/png')}>Save badge</button>
      </div>
    </div>
  );
}

/* 4 */
function CaricatureStep({ brand, url, upload, act, remove, run, save, busy }: StepProps & { upload: Upload; act: Act; remove: (f: FileRef) => void; run: Run; save: Save; busy: boolean }) {
  const kind = brand.clinic.caricature ?? 'doctor';
  const [account, setAccount] = useState(brand.clinic.flowAccount ?? '');
  const keyframe = (id: string) => brand.caricature.keyframes.find((k) => k.path.endsWith(`/${id}.png`));
  const clip = (id: string) => brand.caricature.clips.find((k) => k.path === `mascots/${id}.mp4`);
  return (
    <Step id="bs-caricature" n={4} title="Caricature end screens" ok={brand.caricature.clips.length > 0} hint="Shown over the follow line at the end">
      <div className="oc-segment" role="radiogroup" aria-label="Caricature">{(['doctor', 'mascot'] as const).map((k) => (
        <button key={k} type="button" role="radio" aria-checked={kind === k} className={kind === k ? 'on' : ''} onClick={() => kind !== k && void save({ caricature: k }, k === 'doctor' ? 'Doctor + mascot caricature.' : 'Logo mascot only.')}>{k === 'doctor' ? 'Doctor + logo mascot' : 'Logo mascot only'}</button>
      ))}</div>
      <h3 className="oc-bs-h3">a. Character <small className="oc-muted">(ChatGPT, from the photos and logo)</small></h3>
      <div className="oc-bs-row">
        {brand.caricature.reference ? <Thumb src={url(brand.caricature.reference)} label="Character" /> : <p className="oc-empty">Not made yet.</p>}
        <div className="oc-bs-col">
          <button type="button" className="oc-btn primary small" disabled={busy} onClick={() => void run('caricature-reference', {}, 'Drawing the character in ChatGPT')}>{brand.caricature.reference ? 'Draw again' : 'Draw the character'}</button>
          <small className="oc-muted">Check it looks like the doctor and the logo before going on.</small>
        </div>
      </div>
      <h3 className="oc-bs-h3">b. End-screen pictures <small className="oc-muted">(bottom left empty for the name plate)</small></h3>
      <div className="oc-bs-grid">{brand.clips.map(({ id }) => {
        const k = keyframe(id);
        return <div key={id} className="oc-bs-clip">
          {k ? <Thumb src={url(k)} label={CLIP_LABEL[id] ?? id} onRemove={() => remove(k)} /> : <div className="oc-bs-empty">{CLIP_LABEL[id] ?? id}</div>}
          <button type="button" className="oc-link" disabled={busy || !brand.caricature.reference} onClick={() => void run('caricature-keyframes', { clips: [id] }, `Drawing ${CLIP_LABEL[id]}`)}>{k ? 'Redo' : 'Make'}</button>
        </div>;
      })}</div>
      <div className="oc-bs-actions"><button type="button" className="oc-btn primary small" disabled={busy || !brand.caricature.reference} onClick={() => void run('caricature-keyframes', {}, 'Drawing the 3 end-screen pictures')}>Make all 3 pictures</button></div>
      <h3 className="oc-bs-h3">c. Animate in Google Flow <small className="oc-muted">(720p, 6 s, same picture start and end; uses Flow credits)</small></h3>
      <label className="oc-inline">Flow account<input value={account} onChange={(e) => setAccount(e.target.value)} placeholder={brand.flowAccountDefault || 'any signed-in account'} onBlur={() => account !== (brand.clinic.flowAccount ?? '') && void save({ flowAccount: account }, 'Flow account saved.')} style={{ width: 280 }} /></label>
      <div className="oc-bs-grid">{brand.clips.map(({ id }) => {
        const c = clip(id);
        return <div key={id} className="oc-bs-clip">
          {c ? <video className="oc-bs-video" src={url(c)} controls loop muted playsInline preload="metadata" /> : <div className="oc-bs-empty">{CLIP_LABEL[id] ?? id}<small>no clip yet</small></div>}
          <span className="oc-bs-cliprow">
            <button type="button" className="oc-link" disabled={busy || !keyframe(id)} onClick={() => void run('caricature-animate', { clips: [id] }, `Animating ${CLIP_LABEL[id]} in Flow`)}>{c ? 'Animate again' : 'Animate'}</button>
            <FilePickLink label="Upload mp4" accept="video/mp4" onFile={(file) => void act(async () => { await upload('clip', file, file.name, { clip: id }); }, 'Clip saved.')} />
            {c && <button type="button" className="oc-link danger" onClick={() => remove(c)}>Remove</button>}
          </span>
        </div>;
      })}</div>
      <div className="oc-bs-actions"><button type="button" className="oc-btn primary small" disabled={busy || !brand.caricature.keyframes.length} onClick={() => void run('caricature-animate', {}, 'Animating in Google Flow')}>Animate all in Flow</button></div>
    </Step>
  );
}
function FilePickLink({ label, accept, onFile }: { label: string; accept: string; onFile: (file: File) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return <><button type="button" className="oc-link" onClick={() => ref.current?.click()}>{label}</button><input ref={ref} type="file" accept={accept} hidden onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) onFile(file); }} /></>;
}

/* 5 */
function EndingStep({ brand, url, run, busy }: StepProps & { run: Run; busy: boolean }) {
  const [reel, setReel] = useState(brand.endingReels[0]?.id ?? '');
  return (
    <Step id="bs-ending" n={5} title="Saved ending" ok={Boolean(brand.outro?.video)} hint="Caricature + name plate + their own follow line, after every reel">
      <div className="oc-bs-row">
        {brand.outro?.video ? <video className="oc-bs-video" src={url(brand.outro.video)} controls playsInline preload="metadata" /> : <p className="oc-empty">Not made yet.</p>}
        <div className="oc-bs-col">
          {brand.endingReels.length ? <>
            <label className="oc-inline">From reel<select value={reel} onChange={(e) => setReel(e.target.value)}>{brand.endingReels.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.seconds} s line)</option>)}</select></label>
            <button type="button" className="oc-btn primary small" disabled={busy || !reel || !brand.theme.logo?.name} onClick={() => void run('outro', { projectId: reel }, 'Making the saved ending')}>{brand.outro ? 'Make it again' : 'Make saved ending'}</button>
            <small className="oc-muted">Takes their follow line from that reel's caricature ending. Uses the name plate from Details and the colours from step 2.</small>
          </> : <small className="oc-muted">Needs one finished reel of this clinic with the caricature ending (step 4 first). Its follow line becomes the ending for every later reel.</small>}
        </div>
      </div>
    </Step>
  );
}

/* 6 */
function FreebiesStep({ brand, upload, act, remove }: { brand: Brand; upload: Upload; act: Act; remove: (f: FileRef) => void }) {
  const [form, setForm] = useState({ keyword: '', title: '', about: '' }); const [file, setFile] = useState<File | null>(null);
  return (
    <Step id="bs-freebies" n={6} title="Freebie PDFs" ok={brand.freebies.length > 0} hint="Comment a keyword → get the PDF; reels show it scrolling">
      {brand.freebies.length ? <table className="oc-table small"><thead><tr><th>Keyword</th><th>Title</th><th>About</th><th /></tr></thead><tbody>{brand.freebies.map((f) => (
        <tr key={f.keyword}><td><strong>{f.keyword}</strong></td><td>{f.title}</td><td className="oc-muted">{f.about}</td><td><button type="button" className="oc-link danger" onClick={() => remove({ path: `freebies/${f.file}`, v: 0 })}>Remove</button></td></tr>
      ))}</tbody></table> : <p className="oc-empty">No PDFs yet.</p>}
      <form className="oc-bs-form" onSubmit={(e) => { e.preventDefault(); if (!file) return; void act(async () => { await upload('freebie', file, file.name, form); setForm({ keyword: '', title: '', about: '' }); setFile(null); }, `${form.keyword.toUpperCase()} saved.`); }}>
        <label>Keyword<input value={form.keyword} onChange={(e) => setForm((f) => ({ ...f, keyword: e.target.value.toUpperCase() }))} placeholder="POSTURE" maxLength={16} /></label>
        <label>Title<input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Desk Posture Guide" /></label>
        <label className="wide">What it is about (helps match reels)<input value={form.about} onChange={(e) => setForm((f) => ({ ...f, about: e.target.value }))} placeholder="sitting posture, desk stretches, back and neck pain at work" /></label>
        <label className="wide">PDF<input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
        <div className="wide"><button type="submit" className="oc-btn primary" disabled={!file || !form.keyword.trim()}>Add PDF</button></div>
      </form>
    </Step>
  );
}

/* 7 */
function CoversStep({ brand, url, upload, act, remove, run, save, busy }: StepProps & { upload: Upload; act: Act; remove: (f: FileRef) => void; run: Run; save: Save; busy: boolean }) {
  const style = brand.theme.coverStyle ?? 'post'; const hasFace = brand.portraits.length > 0;
  return (
    <Step id="bs-covers" n={7} title="Thumbnail designs" ok={Boolean(brand.theme.coverStyle && brand.samples.length)} hint="ChatGPT covers in the clinic's look">
      <p className="oc-muted">Add 2–4 screenshots of their best Instagram posts. ChatGPT copies that look (with the logo from step 2).</p>
      <div className="oc-bs-grid">{brand.styleRefs.map((f) => <Thumb key={f.path} src={url(f)} label={f.path.split('/').pop()} onRemove={() => remove(f)} />)}</div>
      <div className="oc-bs-actions"><FilePick label="Add post screenshots" accept="image/png,image/jpeg,image/webp" multiple onFiles={(files) => void act(async () => { for (const file of files) await upload('style', file, file.name); }, 'Added.')} /></div>
      <h3 className="oc-bs-h3">Default cover style</h3>
      <div className="oc-bs-styles" role="radiogroup">{(['side', 'split', 'post'] as const).map((s) => (
        <button key={s} type="button" role="radio" aria-checked={style === s} className={style === s ? 'on' : ''} disabled={s !== 'post' && !hasFace} onClick={() => style !== s && void save({ coverStyle: s }, `Covers now use "${STYLE_LABEL[s]}".`)}>{STYLE_LABEL[s]}{s !== 'post' && !hasFace && <small>needs portraits</small>}</button>
      ))}</div>
      <h3 className="oc-bs-h3">Samples</h3>
      <div className="oc-bs-grid">{brand.samples.map((f) => <Thumb key={f.path} src={url(f)} label={STYLE_LABEL[f.path.split('/').pop()!.replace('.png', '')] ?? f.path} />)}</div>
      <div className="oc-bs-actions">
        <button type="button" className="oc-btn primary small" disabled={busy || (!brand.logo && !brand.styleRefs.length)} onClick={() => void run('cover-samples', {}, 'Making sample covers in ChatGPT')}>{brand.samples.length ? 'Make samples again' : 'Make sample covers'}</button>
        <small className="oc-muted">{hasFace ? 'Makes one side-face and one picture + face cover with a sample headline.' : 'Makes a post-look cover (face covers need the portraits).'}</small>
      </div>
    </Step>
  );
}

/* 8 */
const FACES = ['neutral', 'happy', 'surprised', 'thinking', 'smirk'];
function StickFacesStep({ brand, url, run, busy }: StepProps & { run: Run; busy: boolean }) {
  const face = (id: string) => brand.stickFaces.find((f) => f.path === `stick-faces/${id}.png`);
  return (
    <Step id="bs-stick" n={8} title="Stick-reel faces" ok={brand.stickFaces.length >= 5} hint="The doctor's head on the stick figure (only if stick reels are on)">
      <p className="oc-muted">ChatGPT makes 5 expressions from the doctor photos (step 3); the white background is cut away. Their stick reels can only use these, never another face.</p>
      <div className="oc-bs-grid faces">{FACES.map((id) => {
        const f = face(id);
        return <div key={id} className="oc-bs-clip">
          {f ? <Thumb src={url(f)} label={id} tall={false} /> : <div className="oc-bs-empty square">{id}</div>}
          <button type="button" className="oc-link" disabled={busy || !brand.photos.length} onClick={() => void run('stick-faces', { faces: [id] }, `Making the ${id} face`)}>{f ? 'Redo' : 'Make'}</button>
        </div>;
      })}</div>
      <div className="oc-bs-actions"><button type="button" className="oc-btn primary small" disabled={busy || !brand.photos.length} onClick={() => void run('stick-faces', {}, 'Making 5 faces in ChatGPT')}>{brand.stickFaces.length ? 'Make all 5 again' : 'Make 5 faces'}</button></div>
    </Step>
  );
}
