import { useEffect, useState } from 'react';
import { api, type ContentPlan, type PlanItem, type VideoType } from '../api';
import { go } from './PhoneApp';

/**
 * An account's content plan (Ananthu's 50 reels): the strategy at the top, then one card per topic. Open a topic, add
 * corrections, pick the video type and length, tap "Write script": Stick Studio's "My face + my voice" flow writes it
 * from the plan's brief and goes on to the voice and the reel as usual.
 */
type Loaded = { plan: ContentPlan | null; account: string; videoTypes: VideoType[]; seconds: number[] };
const STATUS: Record<PlanItem['status'], { cls: string; text: string }> = {
  todo: { cls: 'posted', text: 'To do' }, scripting: { cls: 'review', text: 'Script' }, making: { cls: 'making', text: 'Making' },
  posted: { cls: 'ready', text: '✓ Posted' }, skipped: { cls: 'failed', text: 'Skipped' },
};
const FILTERS = [{ id: 'all', label: 'All' }, { id: 'todo', label: 'To do' }, { id: 'doing', label: 'In progress' }, { id: 'posted', label: 'Posted' }] as const;
const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

export function ContentPlanPage({ account, onToast }: { account: string; onToast: (text: string) => void }) {
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState('');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all');
  useEffect(() => { void api.contentPlan(account).then(setData).catch((err) => setError(message(err))); }, [account]);

  const plan = data?.plan;
  const labels = plan?.labels ?? {};
  // The shared video types in this plan's own words (a doctor's "Tier list" instead of "Screen demo"); same ids and mix.
  const videoTypes = (data?.videoTypes ?? []).map((type) => {
    const own = plan?.videoTypes?.[type.id];
    return own ? { ...type, label: own.label || type.label, detail: own.detail || type.detail } : type;
  });
  const replace = (item: PlanItem) => setData((current) => current?.plan ? { ...current, plan: { ...current.plan, items: current.plan.items.map((entry) => entry.id === item.id ? item : entry) } } : current);
  const numbered = plan?.items.filter((item) => item.n) ?? [];
  const posted = numbered.filter((item) => item.status === 'posted').length;
  const next = numbered.find((item) => item.status === 'todo');
  const shown = (item: PlanItem) => filter === 'all' || (filter === 'todo' ? item.status === 'todo' : filter === 'posted' ? item.status === 'posted' : item.status === 'scripting' || item.status === 'making');

  return (
    <main className="pr-page">
      <button className="pr-back" type="button" onClick={() => go('home')}>‹ Home</button>
      {error && <p className="pr-error" role="alert">{error}</p>}
      {!data && !error && <div className="pr-card"><small>Loading the plan…</small></div>}
      {data && !plan && <div className="pr-card"><strong>No content plan for this account yet.</strong></div>}
      {plan && <>
        <h1>{plan.title}</h1>
        <p className="muted">{plan.goal}</p>
        <div className="pr-card">
          <strong>{posted} of {numbered.length} reels posted</strong>
          {next && <button type="button" className="pr-btn primary block" onClick={() => { setOpen(next.id); setFilter('all'); window.setTimeout(() => document.getElementById(`plan-${next.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); }}>
            Next up: reel {next.n} · {next.series}</button>}
        </div>
        <details className="pr-card cp-strategy">
          <summary><strong>The strategy</strong> <small className="muted">{labels.strategy ?? 'what worked, rules, what to say, money, tools to skip'}</small></summary>
          {plan.sections.map((section) => (
            <details key={section.title} className="cp-sub"><summary>{section.title}</summary>
              <ul>{section.points.map((point) => <li key={point}>{point}</li>)}</ul></details>
          ))}
          <details className="cp-sub"><summary>Rules every script follows</summary><ul>{plan.scriptRules.map((rule) => <li key={rule}>{rule}</li>)}</ul></details>
        </details>
        <details className="pr-card cp-strategy">
          <summary><strong>{labels.series ?? 'Series and tools'}</strong> <small className="muted">{plan.series.length} {labels.seriesNote ?? 'free tools, best first'}</small></summary>
          {plan.series.map((series) => (
            <div key={series.name} className="cp-series">
              <strong>{series.name}: {series.tool}</strong>{series.status && <span className="pr-pill posted">{series.status}</span>}
              <small>{series.pain}</small>
              <small className="muted">{[series.replaces && `Replaces ${series.replaces}`, series.licence, series.note].filter(Boolean).join(' · ')}</small>
            </div>
          ))}
        </details>
        <div className="pr-chips" role="tablist">{FILTERS.map((f) => <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} className={`pr-chip${filter === f.id ? ' on' : ''}`} onClick={() => setFilter(f.id)}>{f.label}</button>)}</div>
        {plan.phases.map((phase) => {
          const items = plan.items.filter((item) => item.phase === phase.id && shown(item));
          if (!items.length) return null;
          return (
            <section key={phase.id} className="pr-section">
              <span className="pr-label">{phase.title}</span>
              {phase.note && <small className="muted">{phase.note}</small>}
              {items.map((item) => <TopicCard key={item.id} item={item} account={data!.account} videoTypes={videoTypes} lengths={data!.seconds} labels={labels}
                open={open === item.id} onToggle={() => setOpen(open === item.id ? '' : item.id)} onSaved={replace} onToast={onToast} />)}
            </section>
          );
        })}
      </>}
    </main>
  );
}

function TopicCard({ item, account, videoTypes, lengths, labels, open, onToggle, onSaved, onToast }: {
  item: PlanItem; account: string; videoTypes: VideoType[]; lengths: number[]; labels: NonNullable<ContentPlan['labels']>; open: boolean; onToggle: () => void; onSaved: (item: PlanItem) => void; onToast: (text: string) => void;
}) {
  const [notes, setNotes] = useState(item.notes ?? '');
  const [videoType, setVideoType] = useState(item.videoType ?? videoTypes[0]?.id ?? 'story');
  const [seconds, setSeconds] = useState(item.seconds ?? 60);
  const [busy, setBusy] = useState('');
  useEffect(() => { setNotes(item.notes ?? ''); }, [item.notes]);
  const status = STATUS[item.status] ?? STATUS.todo;
  const type = videoTypes.find((entry) => entry.id === videoType);
  const changed = notes !== (item.notes ?? '') || videoType !== item.videoType || seconds !== item.seconds;

  async function save(edit: Parameters<typeof api.updatePlanItem>[2], label: string) {
    setBusy(label);
    try { const { item: saved } = await api.updatePlanItem(account, item.id, edit); onSaved(saved); return saved; }
    catch (err) { onToast(message(err)); return null; }
    finally { setBusy(''); }
  }
  async function writeScript() {
    const saved = await save({ notes, videoType, seconds, status: item.status === 'todo' ? 'scripting' : item.status }, 'Opening…');
    if (saved) window.location.href = `/?mode=stick-reel&plan=${encodeURIComponent(`${account}:${item.id}`)}`;
  }

  return (
    <div id={`plan-${item.id}`} className={`pr-card cp-topic${open ? ' open' : ''}`}>
      <button type="button" className="cp-head" aria-expanded={open} onClick={onToggle}>
        <span className="cp-meta"><small>{item.n ? `Reel ${item.n} · ` : ''}{item.series}{item.hookType ? ` · ${item.hookType}` : ''}</small>
          <strong>{item.hook}</strong></span>
        <span className={`pr-pill ${status.cls}`}>{status.text}</span>
      </button>
      {open && <>
        <dl className="cp-facts">
          {item.tool && <><dt>{labels.tool ?? 'Tool'}</dt><dd>{item.tool}</dd></>}
          {item.business && <><dt>Example</dt><dd>{item.business === 'any' ? 'any business' : `${item.business} (only an example; it speaks to every business)`}</dd></>}
          {item.signal && <><dt>Show</dt><dd>{item.signal}</dd></>}
          {item.say?.length ? <><dt>Say</dt><dd>{item.say.join(' · ')}</dd></> : null}
        </dl>
        {item.script && <details className="cp-script"><summary>Its script: {item.script.title}</summary>
          <ol>{item.script.lines.map((line, index) => <li key={index}>{line}</li>)}</ol>
          <small>The next parts of this series continue this story, with the same example and names.</small></details>}
        <div className="pr-field">Video type (your face + your voice)
          <div className="pr-chips">{videoTypes.map((entry) => <button key={entry.id} type="button" className={`pr-chip${videoType === entry.id ? ' on' : ''}`} onClick={() => setVideoType(entry.id)}>{entry.label}</button>)}</div>
          {type && <small>{type.detail} Face {type.faces} times · {type.sticks ? `${type.sticks} stick scenes` : 'no stick scenes'} · pictures {type.pictures ? 'on' : 'off'}.</small>}
        </div>
        <div className="pr-field">Length
          <div className="pr-chips">{lengths.map((value) => <button key={value} type="button" className={`pr-chip${seconds === value ? ' on' : ''}`} onClick={() => setSeconds(value)}>{value} s</button>)}</div>
        </div>
        <label className="pr-field">Your corrections
          <textarea rows={3} value={notes} maxLength={2000} placeholder={labels.notes ?? 'e.g. Use a dental clinic as the example. Mention the ₹3,000 a month WhatsApp tool most businesses pay now.'}
            onChange={(e) => setNotes(e.target.value)} onBlur={() => { if (changed) void save({ notes, videoType, seconds }, 'Saving…'); }} />
          <small>Saved with the topic. The script follows these first.</small>
        </label>
        <button type="button" className="pr-btn primary block" disabled={Boolean(busy)} onClick={() => void writeScript()}>{busy === 'Opening…' ? 'Opening…' : item.status === 'todo' ? 'Write script' : 'Write the script again'}</button>
        {item.projectId && <a className="pr-btn block" href={`/?phone=1#reel-${encodeURIComponent(item.projectId)}`}>Open its reel</a>}
        <div className="pr-chips">
          {item.status !== 'posted' && <button type="button" className="pr-chip" disabled={Boolean(busy)} onClick={() => void save({ status: 'posted' }, 'Saving…')}>Mark posted</button>}
          {item.status !== 'skipped' && <button type="button" className="pr-chip" disabled={Boolean(busy)} onClick={() => void save({ status: 'skipped' }, 'Saving…')}>Skip</button>}
          {item.status !== 'todo' && <button type="button" className="pr-chip" disabled={Boolean(busy)} onClick={() => void save({ status: 'todo', projectId: null }, 'Saving…')}>Back to to-do</button>}
        </div>
      </>}
    </div>
  );
}
