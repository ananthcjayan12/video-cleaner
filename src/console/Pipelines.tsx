import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, type ClaudeApiView, type ClaudeOffView, type ModelFacts, type Orchestration, type PipelineStepView, type StepEngine } from '../api';
import './pipelines.css';

/* Orchestration console: a phone-first map of every AI step in every reel pipeline. Tap a step to change its engine or backup. */

const KIND_ICON: Record<string, string> = { text: '✍️', image: '🖼', video: '🎞', voice: '🔊', stt: '📝', local: '💻' };
const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
const HAS_EFFORT = new Set(['claude-cli', 'codex-cli', 'anthropic', 'chatgpt-claude', 'chatgpt-codex', 'flow', 'codex-imagegen']);
const ago = (at?: number) => { if (!at) return ''; const m = Math.round((Date.now() - at) / 60000); return m < 60 ? `${Math.max(1, m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };

/** Which model list a provider shows for a step, and what "model" means there. */
function modelSource(step: PipelineStepView, provider: string): { kind: string; hint: string } {
  if (provider === 'flow') return { kind: 'flow', hint: 'Flow video model' };
  if (provider === 'chatgpt-claude' || provider === 'chatgpt-codex') return { kind: 'text', hint: 'Model that drives ChatGPT in Chrome' };
  if (provider === 'codex-imagegen') return { kind: 'text', hint: 'Codex model that runs $imagegen' };
  if (step.kind === 'stt') return { kind: 'stt', hint: 'Speech-to-text model' };
  return { kind: 'text', hint: 'Model' };
}

export function PipelinesPage({ toast }: { toast: (text: string) => void }) {
  const [data, setData] = useState<Orchestration | null>(null); const [error, setError] = useState('');
  const [pipeline, setPipeline] = useState(() => sessionStorage.getItem('oc-pipeline') || 'camera');
  const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(async () => { try { setData(await api.orchestration()); setError(''); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { sessionStorage.setItem('oc-pipeline', pipeline); }, [pipeline]);
  if (error) return <><header className="oc-head"><h1>Pipelines</h1></header><p className="oc-error">{error}</p></>;
  if (!data) return <><header className="oc-head"><h1>Pipelines</h1></header><p className="oc-muted">Loading…</p></>;
  const steps = data.steps.filter((step) => step.pipeline === pipeline);
  const warn = data.steps.filter((step) => step.state === 'warn' || (step.main && data.ready[step.main.provider] === false));
  const about = data.pipelines.find((p) => p.id === pipeline);
  const step = data.steps.find((s) => s.id === open);
  return (
    <>
      <header className="oc-head"><div><h1>Pipelines</h1><p className="oc-muted pl-sub">Every AI step, the engine it runs on and its backup. Tap a step to change it.</p></div></header>
      <ControlPanel data={data} pipeline={pipeline} pipelineLabel={about?.label ?? pipeline}
        onSwitched={(claudeOff, steps, claudeApi) => setData((d) => d && { ...d, claudeOff, steps, ...(claudeApi ? { claudeApi } : {}) })} onReset={load} toast={toast} />
      {warn.length > 0 && <button type="button" className="pl-alert" onClick={() => { setPipeline(warn[0].pipeline); setOpen(warn[0].id); }}>🟠 {warn.length} step{warn.length === 1 ? '' : 's'} need a look: {warn.slice(0, 3).map((s) => s.label).join(', ')}{warn.length > 3 ? '…' : ''}</button>}
      <nav className="pl-tabs" role="tablist">
        {data.pipelines.map((p) => {
          const bad = data.steps.some((s) => s.pipeline === p.id && s.state === 'warn');
          return <button key={p.id} type="button" role="tab" aria-selected={pipeline === p.id} className={pipeline === p.id ? 'on' : ''} onClick={() => setPipeline(p.id)}>{p.icon} {p.label}{bad ? ' 🟠' : ''}</button>;
        })}
      </nav>
      {about && <p className="oc-muted pl-about">{about.about}</p>}
      <ol className="pl-map">
        {steps.map((s, i) => <StepNode key={s.id} step={s} data={data} n={i + 1} onOpen={() => setOpen(s.id)} />)}
      </ol>
      <p className="oc-small">Customer accounts (API) use {data.customers.model} · {data.customers.effort} for every writing step; change it under AI engines. Writing steps you have not set here follow the shared settings on that page.</p>
      {step && <StepSheet key={step.id} step={step} data={data} onClose={() => setOpen(null)}
        onSaved={(view, text) => { setData((d) => d && { ...d, steps: d.steps.map((s) => (s.id === view.id ? view : s)) }); toast(text); }} />}
    </>
  );
}

function engineText(data: Orchestration, engine: StepEngine | null) {
  if (!engine) return '—';
  const p = data.providers[engine.provider]?.label ?? engine.provider;
  if (engine.provider === 'codex-imagegen') return [p, engine.model || data.codexImage.model, engine.effort || data.codexImage.effort].join(' · ');
  return [p, engine.model || 'default model', engine.resolution, engine.effort].filter(Boolean).join(' · ');
}

function StepNode({ step, data, n, onOpen }: { step: PipelineStepView; data: Orchestration; n: number; onOpen: () => void }) {
  const notReady = step.main && data.ready[step.main.provider] === false;
  const dot = notReady ? 'bad' : step.state;
  return (
    <li className={`pl-node ${dot}`}>
      <button type="button" onClick={onOpen} aria-label={`${step.label}: change engine`}>
        <span className="pl-num" aria-hidden="true">{KIND_ICON[step.kind]}</span>
        <span className="pl-body">
          <span className="pl-title"><b>{n}. {step.label}{step.own && <em className="pl-custom-tag" title="Changed from the default engine">Custom</em>}</b><i className={`pl-dot ${dot}`} title={dot === 'bad' ? 'Not signed in / key missing' : dot === 'warn' ? 'Needs a look' : dot === 'good' ? 'Working' : 'Not run yet'} /></span>
          {step.fixed ? <span className="pl-chip fixed">🔒 {step.fixed}</span> : <span className="pl-chip">{engineText(data, step.main)}</span>}
          {step.saved?.main && <span className="pl-standin">⇄ Stand-in for <s>{engineText(data, step.saved.main)}</s> while Claude is out</span>}
          {data.claudeOff.on && step.needsClaude && <span className="pl-warn">Still needs Claude: only Claude can drive this</span>}
          {!step.fixed && step.providers.length > 0 && step.id !== 'stt' && <span className="pl-backup">↪ Backup: {step.backup ? engineText(data, step.backup) : 'none'}</span>}
          {step.state === 'warn' && step.health?.backupAt && <span className="pl-warn">Backup ran {ago(step.health.backupAt)}</span>}
          {step.state === 'warn' && !step.health?.backupAt && step.health?.lastError && <span className="pl-warn">Failed {ago(step.health.lastErrorAt)}: {step.health.lastError.slice(0, 90)}</span>}
          {step.also && <span className="pl-also">Also used by {step.also}</span>}
        </span>
        <span className="pl-go" aria-hidden="true">›</span>
      </button>
    </li>
  );
}

function StepSheet({ step, data, onClose, onSaved }: { step: PipelineStepView; data: Orchestration; onClose: () => void; onSaved: (view: PipelineStepView, text: string) => void }) {
  const [tab, setTab] = useState<'main' | 'backup'>('main');
  // Edit what the owner saved; with "Claude is out" on, step.main/backup are the Codex stand-ins.
  const savedMain = step.saved ? step.saved.main : step.main; const savedBackup = step.saved ? step.saved.backup : step.backup;
  const [main, setMain] = useState<StepEngine | null>(savedMain);
  const [backup, setBackup] = useState<StepEngine | null>(savedBackup);
  const [saving, setSaving] = useState(false); const [err, setErr] = useState('');
  useEffect(() => { const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc); }, [onClose]);
  const editable = step.providers.length > 0 && !step.fixed;
  const changed = JSON.stringify(main) !== JSON.stringify(savedMain) || JSON.stringify(backup) !== JSON.stringify(savedBackup);
  const save = async (body: Parameters<typeof api.saveStep>[1], text: string) => {
    setSaving(true); setErr('');
    try { const view = await api.saveStep(step.id, body); onSaved(view, text); setMain(view.saved ? view.saved.main : view.main); setBackup(view.saved ? view.saved.backup : view.backup); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setSaving(false); }
  };
  const h = step.health;
  return (
    <div className="pl-sheet-wrap" role="dialog" aria-modal="true" aria-label={step.label} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="pl-sheet">
        <header><span className="pl-grab" aria-hidden="true" /><div><h2>{KIND_ICON[step.kind]} {step.label}</h2><p className="oc-muted">{step.what}</p></div><button type="button" className="pl-x" onClick={onClose} aria-label="Close">✕</button></header>
        <div className="pl-health">
          {h?.lastOk ? <span className="oc-status good">Last worked {ago(h.lastOk)}</span> : <span className="pl-idle">Not run since the console started counting</span>}
          {h?.lastErrorAt && <span className="pl-err">Last failure {ago(h.lastErrorAt)}: {h.lastError}</span>}
          {h?.backupAt && <span className="pl-err">Backup ({h.backupEngine}) took over {ago(h.backupAt)}</span>}
        </div>
        {step.saved?.main && <p className="pl-standin-note">⇄ <b>Claude is out:</b> this step runs on {engineText(data, step.main)} for now. What you pick below is what it goes back to when you switch Claude back on.</p>}
        {data.claudeOff.on && step.needsClaude && <p className="pl-standin-note warn">This step still runs on Claude while Claude is out: there is no Codex engine for it.</p>}
        {!editable ? <p className="pl-fixed">🔒 {step.fixed ?? 'Fixed in code for now.'}</p> : <>
          {step.id !== 'stt' && <div className="pl-seg" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'main'} className={tab === 'main' ? 'on' : ''} onClick={() => setTab('main')}>Main engine</button>
            <button type="button" role="tab" aria-selected={tab === 'backup'} className={tab === 'backup' ? 'on' : ''} onClick={() => setTab('backup')}>Backup {backup ? '✓' : ''}</button>
          </div>}
          {tab === 'main' ? <EnginePicker step={step} data={data} value={main} onChange={setMain} />
            : <>
              <p className="oc-small">The backup runs only when the main engine fails on a usage limit, quota, sign-in problem or refusal, then the dot turns 🟠. It never judges quality.</p>
              <label className="pl-none"><input type="checkbox" checked={!backup} onChange={(e) => setBackup(e.target.checked ? null : { provider: step.providers.find((p) => p !== main?.provider) ?? step.providers[0], model: '' })} /> No backup</label>
              {backup && <EnginePicker step={step} data={data} value={backup} onChange={setBackup} />}
            </>}
          {err && <p className="oc-error">{err}</p>}
          <div className="pl-actions">
            <button type="button" className="oc-btn primary" disabled={!changed || saving || !main} onClick={() => void save(step.id === 'stt' ? { main } : { main, backup }, `${step.label} saved.`)}>{saving ? 'Saving…' : 'Save'}</button>
            {step.own && step.id !== 'stt' && <button type="button" className="oc-btn" disabled={saving} onClick={() => void save({ reset: true }, `${step.label} back to default.`)}>Back to default</button>}
          </div>
        </>}
      </section>
    </div>
  );
}

function EnginePicker({ step, data, value, onChange }: { step: PipelineStepView; data: Orchestration; value: StepEngine | null; onChange: (v: StepEngine) => void }) {
  const provider = value?.provider ?? step.providers[0];
  const source = modelSource(step, provider);
  const [list, setList] = useState<{ models: Array<{ id: string; label: string; facts: ModelFacts | null; about?: string; contextText?: string }>; note?: string } | null>(null);
  const [custom, setCustom] = useState(''); const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let live = true; setList(null);
    if (source.kind === 'flow') { setList({ models: data.flowModels }); return; }
    void api.orchestrationModels(provider, source.kind, refresh > 0).then((l) => { if (live) setList(l); }).catch((e) => { if (live) setList({ models: [], note: String(e) }); });
    return () => { live = false; };
  }, [provider, source.kind, refresh, data.flowModels]);
  const models = useMemo(() => {
    const all = list?.models ?? [];
    return value?.model && !all.some((m) => m.id === value.model) ? [{ id: value.model, label: value.model, facts: null }, ...all] : all;
  }, [list, value?.model]);
  const set = (patch: Partial<StepEngine>) => onChange({ provider, model: value?.model ?? '', effort: value?.effort, resolution: value?.resolution, ...patch });
  return (
    <div className="pl-picker">
      <h3>Engine</h3>
      <div className="pl-providers">
        {step.providers.map((p) => {
          const info = data.providers[p]; const ready = data.ready[p];
          return (
            <button key={p} type="button" className={p === provider ? 'on' : ''} aria-pressed={p === provider}
              onClick={() => onChange({ provider: p, model: '', effort: p === 'codex-imagegen' ? undefined : HAS_EFFORT.has(p) ? value?.effort ?? 'medium' : undefined, resolution: p === 'flow' ? value?.resolution ?? '360p' : undefined })}>
              <b>{info?.label ?? p}</b>
              <span><em className={`pl-how ${(info?.how ?? '').toLowerCase()}`}>{info?.how}</em> <i className={`pl-dot ${ready === false ? 'bad' : 'good'}`} />{ready === false ? ' not ready' : ''}</span>
              <small>{info?.about}</small>
            </button>
          );
        })}
      </div>
      <h3>{source.hint} <button type="button" className="pl-link" onClick={() => setRefresh((n) => n + 1)}>↻ refresh list</button></h3>
      {list?.note && <p className="oc-small">{list.note}</p>}
      <div className="pl-models">
        {source.kind !== 'flow' && <button type="button" className={!value?.model ? 'on' : ''} onClick={() => set({ model: '' })}><b>Default</b><small>{provider === 'codex-imagegen' ? `App default: ${data.codexImage.model} · ${data.codexImage.effort} effort (change it in Settings)` : `Whatever the ${data.providers[provider]?.label ?? provider} picks by default`}</small></button>}
        {!list && <p className="oc-muted">Loading models…</p>}
        {models.map((m) => <ModelCard key={m.id} id={m.id} label={m.label} facts={m.facts} about={'about' in m ? m.about : undefined} contextText={'contextText' in m ? m.contextText : undefined} on={value?.model === m.id} onPick={() => set({ model: m.id })} />)}
      </div>
      {source.kind !== 'flow' && <div className="pl-custom"><input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Other model id…" aria-label="Other model id" /><button type="button" className="oc-btn small" disabled={!custom.trim()} onClick={() => { set({ model: custom.trim() }); setCustom(''); }}>Use</button></div>}
      {provider === 'flow' && <>
        <h3>Resolution</h3>
        <div className="pl-chips">{['360p', '720p'].map((r) => <button key={r} type="button" className={(value?.resolution ?? '360p') === r ? 'on' : ''} onClick={() => set({ resolution: r })}>{r}{r === '360p' ? ' · 1 credit/s' : ' · 2 credits/s'}</button>)}</div>
      </>}
      {HAS_EFFORT.has(provider) && <>
        <h3>Effort <small className="oc-muted">{provider === 'flow' || provider.startsWith('chatgpt') ? 'how hard the browser driver thinks' : 'how long the model thinks; higher is slower and better'}</small></h3>
        <div className="pl-chips">{EFFORTS.filter((e) => provider !== 'codex-imagegen' || e !== 'max').map((e) => <button key={e} type="button" className={(value?.effort ?? (provider === 'codex-imagegen' ? data.codexImage.effort : 'medium')) === e ? 'on' : ''} onClick={() => set({ effort: e })}>{e}</button>)}</div>
      </>}
    </div>
  );
}

const bar = (n: number) => '●'.repeat(n) + '○'.repeat(5 - n);
function ModelCard({ id, label, facts, about, contextText, on, onPick }: { id: string; label: string; facts: ModelFacts | null; about?: string; contextText?: string; on: boolean; onPick: () => void }) {
  return (
    <button type="button" className={on ? 'on' : ''} aria-pressed={on} onClick={onPick}>
      <b>{label}{label !== id && <small className="pl-id"> {id}</small>}</b>
      {facts ? <>
        <span className="pl-tags"><em>{facts.variant}</em><em>{facts.makes}</em>{facts.vision && <em>sees images</em>}{facts.context && <em>{facts.context} context</em>}</span>
        <span className="pl-bars"><span title="Intelligence">🧠 {bar(facts.intelligence)}</span><span title="Speed">⚡ {bar(facts.speed)}</span><span title="Cost (more = dearer)">💰 {bar(facts.cost)}</span></span>
        {(about || facts.note) && <small>{about || facts.note}</small>}
      </> : <>
        {contextText && <span className="pl-tags"><em>{contextText} context</em></span>}
        <small>{about ? `${about} · ` : ''}<span className="oc-muted">Not rated yet</span></small>
      </>}
    </button>
  );
}

/* ---------- top controls: "Claude is out" switch and back-to-default ---------- */
function ControlPanel({ data, pipeline, pipelineLabel, onSwitched, onReset, toast }: {
  data: Orchestration; pipeline: string; pipelineLabel: string; toast: (text: string) => void;
  onSwitched: (claudeOff: ClaudeOffView, steps: PipelineStepView[], claudeApi?: ClaudeApiView) => void; onReset: () => Promise<void> | void;
}) {
  const off = data.claudeOff; const viaApi = data.claudeApi;
  const [busy, setBusy] = useState<'switch' | 'reset' | null>(null); const [err, setErr] = useState('');
  const [confirm, setConfirm] = useState(false); const [picking, setPicking] = useState(false);
  const [models, setModels] = useState<Array<{ id: string; label: string }> | null>(null);
  const label = (id: string) => data.steps.find((s) => s.id === id)?.label ?? id;
  const custom = data.steps.filter((s) => s.own);
  const customHere = custom.filter((s) => s.pipeline === pipeline);
  useEffect(() => { setConfirm(false); }, [pipeline]);
  useEffect(() => {
    if (!picking || models) return;
    void api.orchestrationModels('codex-cli', 'text').then((l) => setModels(l.models.map((m) => ({ id: m.id, label: m.label })))).catch(() => setModels([]));
  }, [picking, models]);
  const flip = async (on: boolean, model?: string) => {
    setBusy('switch'); setErr('');
    try {
      const r = await api.setClaudeOff(on, model); onSwitched(r.claudeOff, r.steps);
      toast(on ? `${r.claudeOff.swappable.length} Claude steps now run on Codex · ${r.claudeOff.model}.` : 'Claude is back on: every step uses its saved engine again.');
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(null); }
  };
  const flipApi = async (on: boolean) => {
    setBusy('switch'); setErr('');
    try {
      const r = await api.setClaudeApi(on); onSwitched(r.claudeOff, r.steps, r.claudeApi);
      toast(on ? `${r.claudeApi.moves.length} Claude steps now use the Claude API key.` : 'Back on the Claude CLI: every step uses its saved engine again.');
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(null); }
  };
  const reset = async (scope?: string) => {
    setBusy('reset'); setErr('');
    try { const r = await api.resetSteps(scope); await onReset(); setConfirm(false); toast(r.reset ? `${r.reset} step${r.reset === 1 ? '' : 's'} back to the default engine.` : 'Already on the defaults.'); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(null); }
  };
  const recent = off.lastClaudeError;
  return (
    <section className="pl-controls" aria-label="Engine controls">
      <div className={`pl-switch-card${viaApi.on ? ' on' : ''}`}>
        <div className="pl-switch-row">
          <span className="pl-switch-icon" aria-hidden="true">{viaApi.on ? '🔑' : '⌨︎'}</span>
          <span className="pl-switch-text">
            <b id="pl-claude-api">Use the Claude API instead of the CLI</b>
            {viaApi.on
              ? <small>On{viaApi.since ? ` since ${new Date(viaApi.since).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}: every Claude CLI writing step ({viaApi.moves.length} here, and anywhere else in the app) runs on the API key, same model and effort. Paid per use.</small>
              : <small>{viaApi.moves.length} writing step{viaApi.moves.length === 1 ? '' : 's'} use the Claude CLI on this computer. Switch on to run all of them on the Claude API key instead.</small>}
          </span>
          <button type="button" role="switch" aria-checked={viaApi.on} aria-labelledby="pl-claude-api" className={`pl-toggle${viaApi.on ? ' on' : ''}`} disabled={busy !== null || (!viaApi.on && !viaApi.keySet)}
            onClick={() => void flipApi(!viaApi.on)}><span /></button>
        </div>
        {!viaApi.keySet && <p className="pl-switch-hint bad">No Claude API key on this server yet: add it under AI engines.</p>}
        {viaApi.on && viaApi.stays.length > 0 && <p className="pl-switch-hint">Still on the CLI (Claude drives Chrome, which the API cannot): {viaApi.stays.map(label).join(', ')}.</p>}
      </div>
      <div className={`pl-switch-card${off.on ? ' on' : ''}`}>
        <div className="pl-switch-row">
          <span className="pl-switch-icon" aria-hidden="true">{off.on ? '⇄' : '✳︎'}</span>
          <span className="pl-switch-text">
            <b id="pl-claude-off">Claude is out · use Codex</b>
            {off.on
              ? <small>On{off.since ? ` since ${new Date(off.since).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}: {off.swappable.length} step{off.swappable.length === 1 ? '' : 's'} run on <b>Codex · {off.model}</b>. Your saved choices come back when you switch it off.</small>
              : <small>{off.swappable.length} step{off.swappable.length === 1 ? '' : 's'} use your Claude plan. When its limit runs out, switch them all to Codex · {off.model} here.</small>}
          </span>
          <button type="button" role="switch" aria-checked={off.on} aria-labelledby="pl-claude-off" className={`pl-toggle${off.on ? ' on' : ''}`} disabled={busy !== null || (!off.on && !off.swappable.length)}
            onClick={() => void flip(!off.on)}><span /></button>
        </div>
        {!off.on && recent && <p className="pl-switch-hint">⚠️ Claude {recent.limit ? 'hit a limit' : 'failed'} {ago(recent.at)} on {label(recent.step)}. {recent.limit ? 'Switch on to keep reels moving.' : 'If its limit ran out, switch on.'}</p>}
        {off.on && off.stays.length > 0 && <p className="pl-switch-hint">Still on Claude (no Codex engine for these): {off.stays.map(label).join(', ')}.</p>}
        {data.ready['codex-cli'] === false && <p className="pl-switch-hint bad">Codex is not signed in on this computer, so the switch cannot help until it is.</p>}
        <div className="pl-switch-model">
          <button type="button" className="pl-link" aria-expanded={picking} onClick={() => setPicking((v) => !v)}>Codex model: {off.model} {picking ? '▴' : '▾'}</button>
          {picking && <div className="pl-chips">
            {!models && <span className="oc-muted">Loading…</span>}
            {(models ?? []).map((m) => <button key={m.id} type="button" className={m.id === off.model ? 'on' : ''} disabled={busy !== null}
              onClick={() => { setPicking(false); if (m.id !== off.model) void (off.on ? flip(true, m.id) : api.setClaudeOff(false, m.id).then((r) => onSwitched(r.claudeOff, r.steps))); }}>{m.label}</button>)}
          </div>}
        </div>
      </div>
      <div className="pl-defaults">
        {custom.length === 0 ? <span className="pl-defaults-ok">✓ Every step is on its default engine</span> : !confirm
          ? <>
            <span><b>{custom.length}</b> step{custom.length === 1 ? '' : 's'} changed from default</span>
            <button type="button" className="oc-btn small" disabled={busy !== null} onClick={() => setConfirm(true)}>↺ Back to defaults</button>
          </>
          : <div className="pl-confirm" role="group" aria-label="Back to defaults">
            <span>Put steps back on their default engine? Their backups reset too.{off.on ? ' The Claude switch stays as it is.' : ''}</span>
            <div className="pl-confirm-actions">
              {customHere.length > 0 && customHere.length < custom.length && <button type="button" className="oc-btn small" disabled={busy !== null} onClick={() => void reset(pipeline)}>Only {pipelineLabel} ({customHere.length})</button>}
              <button type="button" className="oc-btn small primary" disabled={busy !== null} onClick={() => void reset()}>{busy === 'reset' ? 'Resetting…' : `Reset all ${custom.length}`}</button>
              <button type="button" className="oc-btn small" disabled={busy !== null} onClick={() => setConfirm(false)}>Cancel</button>
            </div>
          </div>}
      </div>
      {err && <p className="oc-error">{err}</p>}
    </section>
  );
}
