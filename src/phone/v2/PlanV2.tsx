import React, { useEffect, useState } from 'react';
import { api, type ContentPlan, type PlanItem, type VideoType } from '../../api';
import { slimTopic, type PlanGroup, type PlanTopic } from '../../../server/plan-topics';
import { Button, Chips, Empty, List, LoadMore, Notice, Pill, Row, Section, Sheet, Title, TopBar, type PillStatus } from '../ui/blocks';
import { Icon } from '../ui/icons';
import { errorText, Loading, usePaged, writePlanTopic } from './shared';

/**
 * Your plan (B3): the account's content plan, 20 topics at a time (the next 20 load as you scroll). Tap a topic to
 * open it: Write it, Adjust (video type, length, corrections) and ⋯ (mark posted, skip, back to to-do). The strategy,
 * series and script rules ("About this plan") load only when opened. Same actions as the old plan page.
 */
type Page = Awaited<ReturnType<typeof api.planTopics>>;
type Labels = NonNullable<ContentPlan['labels']>;
const GROUPS: Array<{ id: PlanGroup; label: string }> = [{ id: 'todo', label: 'To do' }, { id: 'doing', label: 'In progress' }, { id: 'posted', label: 'Posted' }, { id: 'all', label: 'All' }];
const STATUS: Record<PlanItem['status'], { pill: PillStatus; text: string } | null> = {
  todo: null, scripting: { pill: 'script', text: 'Script' }, making: { pill: 'making', text: 'Making' }, posted: { pill: 'posted', text: 'Posted' }, skipped: { pill: 'tag', text: 'Skipped' },
};
const where = (item: PlanTopic) => `${item.n ? `Reel ${item.n} · ` : ''}${item.series}`;

export function PlanV2({ account, name, owner, onToast }: { account: string; name: string; owner: boolean; onToast: (text: string) => void }) {
  const [group, setGroup] = useState<PlanGroup>('todo');
  const [open, setOpen] = useState('');
  const [adjusting, setAdjusting] = useState<PlanTopic | null>(null);
  const [menu, setMenu] = useState<PlanTopic | null>(null);
  const [about, setAbout] = useState(false);
  const [busy, setBusy] = useState('');
  const list = usePaged<PlanTopic, Page>(`plan|${account}|${group}`, (cursor, limit) => api.planTopics({ account, group, cursor, limit }));
  const page = list.page;
  const types = page?.videoTypes ?? [];
  useEffect(() => { setOpen(''); }, [account, group]);

  async function write(item: PlanTopic) {
    setBusy(item.id);
    try { await writePlanTopic(account, item, types[0]?.id ?? 'story'); }
    catch (err) { onToast(errorText(err)); setBusy(''); }
  }
  async function setStatus(item: PlanTopic, status: PlanItem['status']) {
    setBusy(item.id);
    try {
      await api.updatePlanItem(account, item.id, status === 'todo' ? { status, projectId: null } : { status });
      onToast(status === 'posted' ? 'Marked as posted' : status === 'skipped' ? 'Skipped' : 'Back to to-do');
      setMenu(null); setOpen(''); await list.reload(); // it may move to another chip, and the counts change
    } catch (err) { onToast(errorText(err)); }
    finally { setBusy(''); }
  }

  const top = <TopBar className="is-back"><Button href="#home" icon="back">Home</Button></TopBar>;
  let body: React.ReactNode;
  if (!page && !list.error) body = <Loading text="Loading your plan…" />;
  else if (!page) body = <Notice tone="error" action={<Button kind="secondary" small onClick={() => void list.reload()}>Try again</Button>}>{list.error}</Notice>;
  else if (!page.plan) body = <Empty className="ui-list" icon="doc" title="No plan yet" text="Your PractiReel contact sets up a content plan for your account: one topic for every reel." />;
  else {
    const { counts } = page; const left = list.next ? counts[group] - (list.items?.length ?? 0) : 0;
    const labels = page.plan.labels;
    body = <>
      <span className="ui-bar" role="progressbar" aria-label="Plan progress" aria-valuenow={Math.round((page.posted / Math.max(1, page.total)) * 100)} style={{ '--p': Math.round((page.posted / Math.max(1, page.total)) * 100) } as React.CSSProperties} />
      <Chips compact label="Show" value={group} onChange={setGroup} items={GROUPS.map(({ id, label }) => ({ id, label, count: counts[id] || (id === 'all' ? 0 : undefined) }))} />
      {list.error && <Notice tone="error" action={<Button kind="secondary" small onClick={() => void list.reload()}>Try again</Button>}>{list.error}</Notice>}
      {list.items?.length ? <List>{list.items.map((item) => item.id === open
        ? <OpenTopic key={item.id} item={item} next={item.id === page.nextId} labels={labels} types={types} busy={busy === item.id}
            onClose={() => setOpen('')} onWrite={() => void write(item)} onAdjust={() => setAdjusting(item)} onMore={() => setMenu(item)} />
        : <button key={item.id} type="button" className="ui-row" aria-expanded={false} onClick={() => setOpen(item.id)}>
            <span className="ui-row-copy"><span>{where(item)}</span><strong>{item.hook}</strong></span>
            <TopicPill item={item} next={item.id === page.nextId} /><Icon name="chevron" />
          </button>)}</List>
        : !list.error && list.items && <p className="ui-page-note">{group === 'doing' ? 'Nothing in progress. Topics show here while their script or reel is being made.' : group === 'posted' ? 'Nothing posted yet.' : 'Every topic is done.'}</p>}
      {list.next && <LoadMore loading={list.loading} onMore={() => void list.more()} label={`Show more (${left} more)`} />}
      <List><Row title="About this plan" sub={labels.strategy ? `${labels.strategy} · ${labels.series ?? 'series'}` : 'Strategy, series, script rules'} onClick={() => setAbout(true)} /></List>
    </>;
  }

  return <>
    {top}
    <div className="ui-content ui-frame-tab ui-frame-density">
      <Title title="Your plan" help={page?.plan ? `${owner ? `${name} · ` : ''}${page.posted} of ${page.total} posted` : owner ? name : undefined} />
      {body}
    </div>
    {adjusting && page && <AdjustSheet account={account} item={adjusting} types={types} lengths={page.seconds} labels={page.plan?.labels ?? {}}
      onClose={() => setAdjusting(null)} onSaved={(item) => { list.patch(slimTopic(item)); setAdjusting(null); onToast('Saved'); }} onToast={onToast} />}
    {menu && <Sheet title={where(menu)} onClose={() => setMenu(null)}>
      <List>
        {menu.status !== 'posted' && <Row lead={<Icon name="check" />} title="Mark posted" onClick={() => void setStatus(menu, 'posted')} chevron={false} />}
        {menu.status !== 'skipped' && <Row lead={<Icon name="close" />} title="Skip this topic" sub="It stays under All" onClick={() => void setStatus(menu, 'skipped')} chevron={false} />}
        {menu.status !== 'todo' && <Row lead={<Icon name="back" />} title="Back to to-do" onClick={() => void setStatus(menu, 'todo')} chevron={false} />}
        {menu.projectId && <Row lead={<Icon name="film" />} title="Open its reel" href={`#reel-${encodeURIComponent(menu.projectId)}`} />}
      </List>
    </Sheet>}
    {about && <AboutSheet account={account} onClose={() => setAbout(false)} />}
  </>;
}

function TopicPill({ item, next }: { item: PlanTopic; next: boolean }) {
  if (next) return <Pill status="tag">Next</Pill>;
  const status = STATUS[item.status];
  return status ? <Pill status={status.pill}>{status.text}</Pill> : null;
}

function OpenTopic({ item, next, labels, types, busy, onClose, onWrite, onAdjust, onMore }: {
  item: PlanTopic; next: boolean; labels: Labels; types: VideoType[]; busy: boolean; onClose: () => void; onWrite: () => void; onAdjust: () => void; onMore: () => void;
}) {
  const type = types.find((entry) => entry.id === item.videoType);
  const facts = [
    item.say?.length ? `Say: ${item.say.join(' · ')}` : '',
    item.signal ? `Show: ${item.signal}` : '',
    item.tool ? `${labels.tool ?? 'Tool'}: ${item.tool}` : '',
    item.business ? `Example: ${item.business === 'any' ? 'any business' : `${item.business} (only an example; it speaks to every business)`}` : '',
    item.notes ? `Your corrections: ${item.notes}` : '',
    type || item.seconds ? `${type?.label ?? 'Video type not picked'}${item.seconds ? ` · ${item.seconds} s` : ''}` : '',
    item.script ? `Script written: ${item.script.title} (${item.script.lines} lines)` : '',
  ].filter(Boolean);
  return <div className="ui-row ui-row-expanded" id={`topic-${item.id}`}>
    <button type="button" className="ui-row-copy" aria-expanded onClick={onClose}><span>{where(item)}</span><strong>{item.hook}</strong></button>
    {(next || item.status !== 'todo') && <span className="ui-pills"><TopicPill item={item} next={next} /></span>}
    {facts.length > 0 && <div className="ui-row-facts">{facts.map((fact) => <p key={fact}>{fact}</p>)}</div>}
    <div className="ui-actions">
      <Button kind="primary" small disabled={busy} onClick={onWrite}>{busy ? 'Opening…' : item.status === 'todo' ? 'Write it' : 'Write it again'}</Button>
      <Button onClick={onAdjust}>Adjust</Button>
      <Button icon="more" label="Mark posted or skip" onClick={onMore} />
    </div>
  </div>;
}

/** Adjust a topic (the old topic card's fields): video type, length and corrections, saved together. */
function AdjustSheet({ account, item, types, lengths, labels, onClose, onSaved, onToast }: {
  account: string; item: PlanTopic; types: VideoType[]; lengths: number[]; labels: Labels; onClose: () => void; onSaved: (item: PlanItem) => void; onToast: (text: string) => void;
}) {
  const [videoType, setVideoType] = useState(item.videoType ?? types[0]?.id ?? 'story');
  const [seconds, setSeconds] = useState(item.seconds ?? 60);
  const [notes, setNotes] = useState(item.notes ?? '');
  const [script, setScript] = useState<PlanItem['script'] | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (item.script) void api.planItem(account, item.id).then((r) => setScript(r.item.script ?? null)).catch(() => undefined); }, [account, item.id, item.script]);
  const type = types.find((entry) => entry.id === videoType);
  const changed = notes !== (item.notes ?? '') || videoType !== item.videoType || seconds !== item.seconds;
  async function save() {
    setSaving(true);
    try { const { item: saved } = await api.updatePlanItem(account, item.id, { notes, videoType, seconds }); onSaved(saved); }
    catch (err) { onToast(errorText(err)); setSaving(false); }
  }
  return <Sheet title={item.n ? `Reel ${item.n}` : 'Topic'} onClose={onClose}
    footer={<Button kind="primary" block disabled={saving || !changed} onClick={() => void save()}>{saving ? 'Saving…' : 'Save'}</Button>}>
    <p className="ui-sheet-help">{item.hook}</p>
    <div className="ui-field"><label>Video type</label>
      <Chips label="Video type" value={videoType} onChange={setVideoType} items={types.map((entry) => ({ id: entry.id, label: entry.label }))} />
      {type && <small>{type.detail} Face {type.faces} times · {type.sticks ? `${type.sticks} stick scenes` : 'no stick scenes'} · pictures {type.pictures ? 'on' : 'off'}.</small>}
    </div>
    <div className="ui-field"><label>Length</label>
      <Chips label="Length" value={String(seconds)} onChange={(value) => setSeconds(Number(value))} items={lengths.map((value) => ({ id: String(value), label: `${value} s` }))} />
    </div>
    <div className="ui-field"><label htmlFor={`notes-${item.id}`}>Your corrections</label>
      <textarea id={`notes-${item.id}`} rows={3} value={notes} maxLength={2000} onChange={(e) => setNotes(e.target.value)}
        placeholder={labels.notes ?? 'e.g. Use a dental clinic as the example. Mention the ₹3,000 a month WhatsApp tool most businesses pay now.'} />
      <small>Saved with the topic. The script follows these first.</small>
    </div>
    {script && <Section title={`ITS SCRIPT · ${script.title.toUpperCase()}`}>
      <ol className="ui-points">{script.lines.map((line, index) => <li key={index}>{line}</li>)}</ol>
      <p className="ui-page-note is-left">The next parts of this series continue this story, with the same example and names.</p>
    </Section>}
  </Sheet>;
}

/** The plan's strategy, series and script rules: loaded only when someone opens it. */
function AboutSheet({ account, onClose }: { account: string; onClose: () => void }) {
  const [about, setAbout] = useState<Awaited<ReturnType<typeof api.planAbout>> | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { void api.planAbout(account).then(setAbout).catch((err) => setError(errorText(err))); }, [account]);
  return <Sheet title="About this plan" onClose={onClose} className="ui-sheet-tall">
    {error && <Notice tone="error">{error}</Notice>}
    {!about && !error && <Loading />}
    {about && <>
      <p className="ui-sheet-help"><strong>{about.title}</strong><br />{about.goal}</p>
      {about.sections.map((section) => <Section key={section.title} title={section.title.toUpperCase()}>
        <ul className="ui-points">{section.points.map((point) => <li key={point}>{point}</li>)}</ul>
      </Section>)}
      <Section title="RULES EVERY SCRIPT FOLLOWS"><ul className="ui-points">{about.scriptRules.map((rule) => <li key={rule}>{rule}</li>)}</ul></Section>
      <Section title={(about.labels.series ?? 'Series and tools').toUpperCase()}>
        <List>{about.series.map((series) => <Row key={series.name} title={`${series.name}: ${series.tool}`} className="ui-row-wrap"
          sub={[series.pain, series.replaces && `Replaces ${series.replaces}`, series.licence, series.note].filter(Boolean).join(' · ')}
          pill={series.status ? <Pill status="tag">{series.status}</Pill> : undefined} />)}</List>
      </Section>
    </>}
  </Sheet>;
}
