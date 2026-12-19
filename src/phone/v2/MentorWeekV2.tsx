import React, { useCallback, useEffect, useRef, useState } from 'react';
import { api, type MentorWeek } from '../../api';
import { postMoment } from '../../../server/mentor-autopilot';
import { planDay, timeLabel, todayIso } from '../../../server/mentor-card';
import { filmDueText, filmUrgency, type WeekItem, type WeekStage } from '../../../server/mentor-week';
import { Button, Chips, IconTile, List, Media, Notice, Pill, Row, Section, Sheet, Toggle, type PillStatus } from '../ui/blocks';
import { cached, remember } from './cache';
import { DayTile, errorText, go, MENTOR_FILTER_KEY } from './shared';

/**
 * The mentor's week (owner, 2026-12-14; server/mentor-week.ts): every reel of the mentor's plan wherever it stands.
 * Home shows the next few ("This week's reels"), Reels > Mentor the whole week in sections. Reels she films herself
 * show their day in colour as the time comes closer (blue, amber under 2 days, red on the day, always with words) and
 * open the film sheet: the script as talking points, then record with the teleprompter or upload a video.
 * Made reels open a sheet for the owner: post now, another slot, or don't post it by itself.
 */

/** A reel to film, as the record and upload screens need it. */
export type FilmTarget = { id: string; account: string; title: string; lines: string[]; seconds?: number };
export const filmTarget = (account: string, item: WeekItem): FilmTarget => ({ id: item.id, account, title: item.title, lines: item.lines ?? [], seconds: item.seconds });

/** The week of one account; refreshed every minute (every 10 s while one is being made), and the clock for the colours. */
export function useMentorWeek(account: string, skip: boolean, version: number) {
  const key = `mentor-week:${account}`;
  const [data, setData] = useState<MentorWeek | null>(() => (account ? cached<MentorWeek>(key) ?? null : null));
  const [now, setNow] = useState(() => new Date());
  const load = useCallback(async () => {
    if (!account || skip) return;
    try { const next = await api.mentorWeek(account); remember(key, next); setData(next); setNow(new Date()); } catch { /* keep what is shown */ }
  }, [account, skip, key]);
  useEffect(() => { setData(account ? cached<MentorWeek>(key) ?? null : null); }, [account, key]);
  useEffect(() => { void load(); }, [load, version]);
  const busy = Boolean(data?.items.some((item) => item.stage === 'making'));
  useEffect(() => {
    if (!account || skip) return;
    const poll = window.setInterval(() => void load(), busy ? 10_000 : 60_000);
    const tick = window.setInterval(() => setNow(new Date()), 60_000);
    return () => { window.clearInterval(poll); window.clearInterval(tick); };
  }, [account, skip, busy, load]);
  return { data, now, reload: load };
}

const READY_HREF = (id: string) => `/?mode=stick-reel&ready=${encodeURIComponent(id)}`;
const reelHref = (item: WeekItem) => item.reel?.kind === 'stick' ? `/?mode=stick-reel&project=${encodeURIComponent(item.projectId!)}` : `#reel-${encodeURIComponent(item.projectId!)}`;
/** "Today 7 pm", "Tomorrow 1 pm", "Tue 1 pm". */
export function slotLabel(day: string, time: string, now = new Date()) {
  const d = planDay(day, todayIso(now)); const tomorrow = todayIso(new Date(now.getTime() + 86400_000));
  const name = d.when === 'today' ? 'Today' : day === tomorrow ? 'Tomorrow' : d.weekday ? d.weekday.charAt(0) + d.weekday.slice(1).toLowerCase() : d.label;
  return `${name} ${timeLabel(time)}`.trim();
}
/** "today at 7 pm", "tomorrow at 1 pm", "on Tue at 1 pm", for sentences. */
export function slotWords(day: string, time: string, now = new Date()) {
  const [name, ...rest] = slotLabel(day, time, now).split(' ');
  const at = rest.length ? ` at ${rest.join(' ')}` : '';
  return name === 'Today' || name === 'Tomorrow' ? `${name.toLowerCase()}${at}` : `on ${name}${at}`;
}
/** Rules (owner, 2026-12-15): a script being written again with the account's new rules, or one written with old ones. */
const rulesNote = (item: WeekItem) => item.rewriting ? 'Updating to your new rules…' : item.oldRules ? 'Old rules' : '';
const facts = (item: WeekItem, extra: string[] = []) => [...extra, rulesNote(item), item.trial ? 'Trial reel' : '', item.seconds ? `${item.seconds} s` : ''].filter(Boolean).join(' · ');
const movedNote = (item: WeekItem) => {
  const m = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})$/.exec(item.movedFrom ?? ''); return m ? `moved from ${slotLabel(m[1], m[2])}` : '';
};
/** The colour of a reel to film: tile tone and pill. */
function filmLook(item: WeekItem, now: Date): { tone?: 'soon' | 'due'; pill: PillStatus; text: string } {
  const at = postMoment(item); const urgency = filmUrgency(at, now); const text = filmDueText(at, now);
  if (urgency === 'later') return { pill: 'scheduled', text };
  if (urgency === 'soon') return { tone: 'soon', pill: 'soon', text };
  return { tone: 'due', pill: 'problem', text };
}

type RowProps = { item: WeekItem; now: Date; owner: boolean; onFilm: (item: WeekItem) => void; onOpen: (item: WeekItem) => void };
/** One reel of the week: what it is, where it stands, and the one thing to do next. */
export function WeekRow({ item, now, owner, onFilm, onOpen }: RowProps) {
  const when = slotLabel(item.day, item.time, now);
  const cover = item.reel?.coverUrl ? <Media src={item.reel.coverUrl} size="s" /> : null;
  const small = (label: string, props: { href?: string; onClick?: () => void }) => <Button kind="secondary" small {...props}>{label}</Button>;
  switch (item.stage) {
    case 'film': {
      const look = filmLook(item, now);
      return <Row className="ui-row-wrap" lead={<DayTile day={item.day} tone={look.tone} />} title={item.title}
        sub={facts(item, ['You film this', timeLabel(item.time), movedNote(item)])} pill={<Pill status={look.pill}>{look.text}</Pill>}
        onClick={() => onFilm(item)} trail={small('Upload', { onClick: () => onFilm(item) })} />;
    }
    case 'script':
      return <Row className="ui-row-wrap" lead={<DayTile day={item.day} />} title={item.title} href={READY_HREF(item.id)}
        sub={facts(item, [item.asked ? 'You asked' : '', item.held ? `${timeLabel(item.time)} · Won't post by itself: ${item.held}` : item.paused ? `${timeLabel(item.time)} · Auto posting is paused`
          : item.autoSoon ? 'Made by itself in a few minutes' : `Auto at ${timeLabel(item.time)}`, movedNote(item)])}
        pill={<Pill status="script" />} trail={small('Check', { href: READY_HREF(item.id) })} />;
    case 'making':
      return <Row className="ui-row-wrap" lead={<IconTile spinner />} title={item.title} sub={item.reel?.step ?? 'Working…'}
        pill={<Pill status="making">{`Making · ${when}`}</Pill>} href={item.projectId ? reelHref(item) : undefined} chevron={Boolean(item.projectId)} />;
    case 'ready':
      return <Row className="ui-row-wrap" lead={cover ?? <DayTile day={item.day} />} title={item.title}
        sub={facts(item, [item.film ? 'Your video' : item.approved ? 'You approved it' : 'Made by itself'])}
        pill={item.kept ? <Pill status="draft">Waits for you</Pill> : <Pill status="scheduled">{when}</Pill>}
        {...(owner ? { onClick: () => onOpen(item) } : { href: reelHref(item) })} trail={owner ? small('Open', { onClick: () => onOpen(item) }) : small('Open', { href: reelHref(item) })} />;
    case 'needs': {
      if (item.makeIt) { // approved, but its reel never started (owner, 2026-12-15): it keeps its slot until it is made
        const auto = item.autoAt ? timeLabel(new Date(Date.parse(item.autoAt) + 5.5 * 3600_000).toISOString().slice(11, 16)) : '';
        const sub = item.problem ?? `${[timeLabel(item.time), 'You approved it', 'voice ready'].filter(Boolean).join(' · ')}. ${auto ? `Not started by ${auto}, PractiReel makes it.` : 'PractiReel makes it now.'}`;
        return <Row className="ui-row-wrap ui-row-voice" lead={<DayTile day={item.day} />} title={item.title} sub={sub}
          pill={<Pill status={item.problem ? 'problem' : 'soon'}>{item.problem ? "Didn't start" : 'Voice ready · reel not started'}</Pill>} trail={<MakeItButton id={item.id} />} />;
      }
      const film = item.film && !item.projectId;
      // R7: missed its time twice: the owner picks a time, posts it now (made) or skips it in the one-reel sheet
      if (item.missed && owner) return <Row className="ui-row-wrap" lead={cover ?? <DayTile day={item.day} />} title={item.title} sub={item.problem ?? 'Missed its time'}
        pill={<Pill status="problem">Missed twice</Pill>} onClick={() => onOpen(item)} trail={small('Choose', { onClick: () => onOpen(item) })} />;
      const action = film ? small('Upload', { onClick: () => onFilm(item) }) : item.projectId ? small('Open', { href: reelHref(item) }) : small('Check', { href: READY_HREF(item.id) });
      return <Row className="ui-row-wrap" lead={cover ?? <IconTile name={film ? 'camera' : 'warning'} />} title={item.title} sub={item.problem ?? 'Needs you'}
        pill={<Pill status="problem">{film ? 'Not filmed' : item.problem?.startsWith('Your turn') ? 'Your turn' : 'Needs you'}</Pill>}
        {...(film ? { onClick: () => onFilm(item) } : { href: item.projectId ? reelHref(item) : READY_HREF(item.id) })} trail={action} />;
    }
    case 'posted':
      return <Row lead={cover ?? <IconTile name="check" />} title={item.title} sub={facts(item, [item.film ? 'Your video' : '', slotLabel(item.day, item.time, now)])}
        pill={<Pill status="posted" />} href={item.projectId ? reelHref(item) : undefined} chevron={Boolean(item.projectId)} />;
  }
}

/** "Make it" on an approved reel whose reel never started: starts it now and opens it. */
function MakeItButton({ id }: { id: string }) {
  const [busy, setBusy] = useState('');
  async function make() {
    setBusy('Starting…');
    try { const done = await api.mentorMake(id); if (done.projectId) go(`#reel-${encodeURIComponent(done.projectId)}`); else setBusy('Making…'); }
    catch (err) { setBusy(''); window.alert(errorText(err)); }
  }
  return <Button kind="primary" small disabled={Boolean(busy)} onClick={() => void make()}>{busy || 'Make it'}</Button>;
}

/** Home and the top of Reels: the next few reels of the week, the ones that need her first. */
export function WeekSection({ week, now, owner, limit, onFilm, onOpen, onSeeAll }: { week: MentorWeek; now: Date; owner: boolean; limit: number; onFilm: (item: WeekItem) => void; onOpen: (item: WeekItem) => void; /** default: Reels on the Mentor chip */ onSeeAll?: () => void }) {
  const open = week.items.filter((item) => item.stage !== 'posted');
  if (!open.length) return null;
  const toFilm = open.filter((item) => item.stage === 'film' || (item.stage === 'needs' && item.film && !item.projectId)).length;
  const more = () => { try { window.sessionStorage.setItem(MENTOR_FILTER_KEY, 'mentor'); } catch { /* private mode */ } go('#reels'); };
  return <Section title={`This week's reels · ${open.length}`} action={open.length > limit ? <Button onClick={onSeeAll ?? more} iconAfter="chevron">{`See all ${open.length}`}</Button> : undefined}>
    <p className="ui-section-note">{toFilm ? `From your mentor. ${toFilm === 1 ? '1 reel is' : `${toFilm} reels are`} yours to film: upload it any time before its day.` : 'From your mentor, in posting order.'}</p>
    <List>{open.slice(0, limit).map((item) => <WeekRow key={item.id} item={item} now={now} owner={owner} onFilm={onFilm} onOpen={onOpen} />)}</List>
  </Section>;
}

const SECTIONS: Array<{ stage: WeekStage; title: string; note?: string }> = [
  { stage: 'needs', title: 'Needs you' },
  { stage: 'film', title: 'To film', note: 'Your own phone video. Upload it any time before its day; it turns amber 2 days before and red on the day.' },
  { stage: 'ready', title: 'Ready to publish', note: 'Made and waiting for their time. They post by themselves.' },
  { stage: 'making', title: 'Making now' },
  { stage: 'script', title: 'Coming up', note: 'Scripts from your mentor. Not made by then, they are made and posted at their time.' },
  { stage: 'posted', title: 'Posted this week' },
];
/** Reels > Mentor: the whole week in sections, with the auto posting switch's state for the owner. */
export function MentorWeekView({ week, now, owner, onFilm, onOpen, onChanged, onToast }: { week: MentorWeek; now: Date; owner: boolean; onFilm: (item: WeekItem) => void; onOpen: (item: WeekItem) => void; onChanged: () => void; onToast: (text: string) => void }) {
  const [busy, setBusy] = useState(false);
  async function turnOn() {
    setBusy(true);
    try { await api.setAutopost(true); onToast('Auto posting on'); onChanged(); } catch (err) { onToast(errorText(err)); } finally { setBusy(false); }
  }
  return <>
    {owner && week.autopost && !week.autopost.on && <Notice tone="warning" action={<Button kind="secondary" small disabled={busy} onClick={() => void turnOn()}>Turn on</Button>}>
      <strong>Auto posting is paused</strong><p>Nothing goes out by itself. A reel whose time comes moves to the next slot.</p>
    </Notice>}
    {SECTIONS.map(({ stage, title, note }) => {
      const items = week.items.filter((item) => item.stage === stage); if (!items.length) return null;
      return <Section key={stage} title={`${title} · ${items.length}`}>
        {note && <p className="ui-section-note">{note}</p>}
        <List>{items.map((item) => <WeekRow key={item.id} item={item} now={now} owner={owner} onFilm={onFilm} onOpen={onOpen} />)}</List>
      </Section>;
    })}
  </>;
}

const TIPS = ['Phone upright, camera at eye level, about an arm away.', 'Face a window or a lamp; a quiet room.', 'Say it in your own words. Pauses and mistakes are cut out for you.'];
/** "Film this reel": what to film and say, then record with the teleprompter or upload a video she already has. */
export function FilmSheet({ item, now, onRecord, onUpload, onClose, onSkip, onWrite, onAi }: { item: WeekItem; now: Date; onRecord: () => void; onUpload: () => void; onClose: () => void; /** owner, once it is 2 days late (R7) */ onSkip?: () => void;
  /** "Write the script": written again with the account's rules (owner, 2026-12-19) */ onWrite?: () => void;
  /** "Make it with my AI face": the account has its AI face + cloned voice; she checks and approves the script first */ onAi?: () => void }) {
  const look = filmLook(item, now); const lines = (item.lines ?? []).filter((line) => line.trim());
  const writing = Boolean(item.rewriting);
  return <Sheet title="Film this reel" onClose={onClose} aboveTabs className="ui-sheet-tall"
    footer={<>
      <p>{writing ? 'Your script is being written. Open this again in about 2 minutes.' : `About ${item.seconds ? `${item.seconds} s` : 'a minute'} of you talking. We clean it, add captions and pictures, and post it ${slotWords(item.day, item.time, now)}.`}</p>
      <Button kind="primary" block icon="camera" disabled={writing} onClick={onRecord}>Record with teleprompter</Button>
      <div className="ui-actions"><Button kind="secondary" icon="upload" disabled={writing} onClick={onUpload}>Upload a video I shot</Button></div>
      {onAi && <div className="ui-actions"><Button kind="secondary" icon="sparkle" disabled={writing} onClick={onAi}>Make it with my AI face</Button></div>}
      {onWrite && <div className="ui-actions"><Button kind="secondary" icon="doc" disabled={writing} onClick={onWrite}>{writing ? 'Writing the script…' : 'Write the script again'}</Button></div>}
      {onSkip && <div className="ui-actions"><Button kind="secondary" onClick={() => { if (window.confirm('Skip this reel? She does not film it, and it is not posted.')) onSkip(); }}>Skip this reel</Button></div>}
    </>}>
    <List><Row className="ui-row-wrap" lead={<DayTile day={item.day} tone={look.tone} />} title={item.title} sub={facts(item, [timeLabel(item.time), movedNote(item)])} pill={<Pill status={look.pill}>{look.text}</Pill>} chevron={false} /></List>
    {item.firstFrame && <Section title="WHAT TO FILM"><p className="ui-sheet-help">{`Start with: ${item.firstFrame}`}</p></Section>}
    {lines.length > 0 && <Section title="WHAT TO SAY"><ol className="ui-points">{lines.map((line, i) => <li key={i}>{line}</li>)}</ol></Section>}
    <Section title="TIPS"><ul className="ui-points">{TIPS.map((tip) => <li key={tip}>{tip}</li>)}</ul></Section>
  </Sheet>;
}

/** The India day and time as a moment (ms). */
const postMomentOf = (day: string, time: string) => Date.parse(`${day}T${time}:00+05:30`);

/** Owner: a made mentor reel waiting for its slot: watch it, post it now, another slot, or don't post it by itself. */
export function ReadySheet({ item, slots, now, onClose, onDone, onToast }: { item: WeekItem; slots: MentorWeek['slots']; now: Date; onClose: () => void; onDone: () => void; onToast: (text: string) => void }) {
  const planned = `${item.day} ${item.time}`;
  // Now, its planned slot and the next free one, in time order (three fit on a phone, like the Post sheet).
  const choices = [...(item.projectId ? [{ id: 'now', label: 'Now' }] : []), ...[{ id: planned, label: slotLabel(item.day, item.time, now) },
    ...slots.filter((slot) => `${slot.day} ${slot.time}` !== planned).slice(0, 1).map((slot) => ({ id: `${slot.day} ${slot.time}`, label: slotLabel(slot.day, slot.time, now) }))].sort((a, b) => a.id.localeCompare(b.id))];
  const [choice, setChoice] = useState(planned);
  const [kept, setKept] = useState(Boolean(item.kept));
  const [busy, setBusy] = useState('');
  const once = useRef(false);
  async function act(label: string, work: () => Promise<unknown>, done: string) {
    if (once.current) return; once.current = true; setBusy(label);
    try { await work(); onToast(done); onDone(); } catch (err) { onToast(errorText(err)); once.current = false; setBusy(''); }
  }
  const save = () => {
    if (choice === 'now') return act('Posting…', () => api.mentorPostNow(item.id), 'Sent to Instagram');
    const [day, time] = choice.split(' ');
    return act('Saving…', async () => {
      if (choice !== planned) await api.mentorMove(item.id, day, time);
      if (kept !== Boolean(item.kept)) await api.mentorKeep(item.id, kept);
    }, kept ? 'It waits here until you post it' : `Goes out ${slotWords(day, time, now)}`);
  };
  // a reel that missed its time twice waits until the owner picks a time: its own slot counts as a choice (R7)
  const changed = choice === 'now' || choice !== planned || kept !== Boolean(item.kept) || (Boolean(item.missed) && postMomentOf(item.day, item.time) > now.getTime());
  const hint = choice === 'now' ? 'Goes to Instagram now.' : kept ? 'It waits here until you post it.' : `Leave it and it posts itself ${choice === planned ? slotWords(item.day, item.time, now) : slotWords(choice.split(' ')[0], choice.split(' ')[1], now)}.`;
  return <Sheet title={item.title} onClose={onClose} aboveTabs
    footer={<><p>{hint}</p><Button kind="primary" block disabled={Boolean(busy) || !changed} onClick={() => void save()}>{busy || (choice === 'now' ? 'Post now' : changed ? 'Save' : 'No changes')}</Button></>}>
    <List><Row className="ui-row-wrap" lead={item.reel?.coverUrl ? <Media src={item.reel.coverUrl} size="s" /> : <IconTile name="film" />} title="From your mentor"
      sub={facts(item, [item.film ? 'Her own video' : 'Made by itself'])} pill={kept ? <Pill status="draft">Waits for you</Pill> : <Pill status="scheduled">{slotLabel(item.day, item.time, now)}</Pill>}
      chevron={false} trail={item.projectId ? <Button kind="secondary" small href={`#reel-${encodeURIComponent(item.projectId)}`}>Watch</Button> : undefined} /></List>
    <Section title="GOES OUT"><Chips label="Goes out" value={choice} onChange={setChoice} items={choices} /></Section>
    <List>
      {item.canRemake && <Row className="ui-row-wrap" lead={<IconTile name="sparkle" />} title="Make again with new rules"
        sub="Made before your mentor's latest rules. The new one takes this slot; if it fails, this one still goes out."
        trail={<Button kind="secondary" small disabled={Boolean(busy)} onClick={() => void act('Starting…', () => api.mentorRemake(item.id), 'Being made again with your new rules')}>Make again</Button>} chevron={false} />}
      <Row className="ui-row-wrap" lead={<IconTile name="clock" />} title="Don't post it by itself" sub="It waits in Ready to publish until you post it"
        trail={<Toggle label="Don't post it by itself" checked={kept} disabled={choice === 'now'} onChange={setKept} />} chevron={false} />
      {item.projectId && <Row lead={<IconTile name="sparkle" />} title="Fix, cover & caption" sub="On the reel's own page" href={`#reel-${encodeURIComponent(item.projectId)}`} />}
      <Row className="ui-row-wrap" lead={<IconTile name="warning" />} title="Skip this reel" sub="It is not posted, and your mentor sees it as dropped"
        trail={<Button kind="secondary" small disabled={Boolean(busy)} onClick={() => { if (window.confirm('Skip this reel? It will not be posted.')) void act('Skipping…', () => api.mentorSkip(item.id), 'Skipped'); }}>Skip</Button>} chevron={false} />
    </List>
  </Sheet>;
}
