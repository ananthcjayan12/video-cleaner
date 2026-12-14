import React, { useState } from 'react';
import { api } from '../../api';
import type { ListedReel, ReelCounts, ReelGroup } from '../../../server/reel-list';
import { Button, Chips, Confirm, Empty, IconTile, List, LoadMore, Notice, Pill, Row, Title } from '../ui/blocks';
import { MentorAsk } from './MentorAskV2';
import { MentorWeekView, WeekSection } from './MentorWeekV2';
import type { MentorWeek } from '../../api';
import type { WeekItem } from '../../../server/mentor-week';
import { errorText, isMentor, Loading, MENTOR_FILTER_KEY, MentorSection, reelGroup, reelHref, reelLead, reelSub, shortDay, useReelList, type ReadyScript, ScriptRow, scriptsNeeding, useScriptRemoval } from './shared';

/**
 * Reels (E1): everything being made, one group at a time, 20 reels a page; the next page loads as you scroll.
 * Taps go where the old Reels page sent them; delete sits behind ⋯ and asks first, with the old wording.
 */
/** 'mentor': only the scripts of the Reels Mentor's week plan, in posting order. */
type Filter = Exclude<ReelGroup, 'posted'> | 'mentor';
type Props = { top: React.ReactNode; account: string; version: number; counts: ReelCounts | null; scripts: ReadyScript[]; onMake: () => void; onChanged: () => void; onScriptsChanged: () => void; onToast: (text: string) => void;
  /** The mentor's week (MentorWeekV2): the Mentor chip shows it whole; once loaded it replaces the script-only list. */
  week: MentorWeek | null; now: Date; owner: boolean; onFilm: (item: WeekItem) => void; onOpen: (item: WeekItem) => void; onWeekChanged: () => void };
const LABEL: Record<Filter, string> = { mentor: 'Mentor', needs: 'Needs you', making: 'Making', ready: 'Ready', drafts: 'Drafts', all: 'All' };

export function ReelsV2({ top, account, version, counts: shared, scripts, onMake, onChanged, onScriptsChanged, onToast, week, now, owner, onFilm, onOpen, onWeekChanged }: Props) {
  // Home's "See all" on "From your mentor" opens this page on the Mentor chip (once).
  const [picked, setPicked] = useState<Filter | null>(() => { try { const asked = window.sessionStorage.getItem(MENTOR_FILTER_KEY); window.sessionStorage.removeItem(MENTOR_FILTER_KEY); return asked === 'mentor' ? 'mentor' : null; } catch { return null; } });
  const mentorCount = week ? week.items.filter((item) => item.stage !== 'posted').length : scripts.filter(isMentor).length;
  const otherScripts = scripts.filter((s) => !isMentor(s));
  // The frame already knows the counts, so the default chip is "Needs you" only when something needs you.
  const needsCount = (shared?.needs ?? 0) + scriptsNeeding(scripts);
  const filter: Filter = picked ?? (needsCount ? 'needs' : 'all');
  const list = useReelList(account, filter === 'mentor' ? 'needs' : filter, { version, skip: !shared || filter === 'mentor', poll: filter !== 'mentor' && (shared?.making ?? 0) > 0 ? 5000 : 0 });
  const counts = list.counts ?? shared;
  const [asking, setAsking] = useState<ListedReel | null>(null);
  const removal = useScriptRemoval(onScriptsChanged, onToast);
  const [busy, setBusy] = useState('');
  // Edit: every row gets Delete (reels, scripts to check and shared reels), so unwanted ones can leave the list.
  const [editing, setEditing] = useState(false);

  async function remove(row: ListedReel) {
    setBusy('Deleting…');
    try { await api.deleteProject(row.id); onToast('Reel deleted'); setAsking(null); onChanged(); }
    catch (err) { onToast(errorText(err)); }
    finally { setBusy(''); }
  }
  const deleteButton = (label: string, onClick: () => void) => <Button kind="danger" small label={label} onClick={onClick}>Delete</Button>;

  const row = (item: ListedReel) => {
    const { group, pill, text } = reelGroup(item); const href = reelHref(item);
    const trail = group === 'ready' ? <Button kind="secondary" small href={href}>Post</Button>
      : group === 'turn' ? <Button kind="secondary" small href={href}>Check</Button>
        : group === 'problem' ? <Button kind="secondary" small href={href}>Open</Button>
          : group === 'making' ? undefined : <Button icon="more" label={`More actions for ${item.name}`} onClick={() => setAsking(item)} />;
    const shown = editing && group !== 'making' ? deleteButton(`Delete ${item.name}`, () => setAsking(item)) : trail;
    return <Row key={item.id} lead={reelLead(item)} title={item.name} sub={reelSub(item)} pill={<Pill status={pill}>{text}</Pill>} href={href} trail={shown} />;
  };
  const scriptRows = filter === 'needs' || filter === 'all' ? otherScripts.map((s) => <ScriptRow key={s.id} s={s} onRemove={removal.ask} trail={editing ? deleteButton(`Delete ${s.title || 'this share'}`, () => removal.ask(s)) : undefined} />) : [];

  const empty = counts !== null && counts.all === 0 && !scripts.length;
  const left = list.next && counts && filter !== 'mentor' ? (filter === 'all' ? counts.all : counts[filter]) - (list.items?.length ?? 0) : 0;
  let body: React.ReactNode;
  const mentorTrail = editing ? (s: ReadyScript) => deleteButton(`Delete ${s.title}`, () => removal.ask(s)) : undefined;
  if (filter === 'mentor') {
    body = <>
      {week && week.items.length ? <MentorWeekView week={week} now={now} owner={owner} onFilm={onFilm} onOpen={onOpen} onChanged={onWeekChanged} onToast={onToast} />
        : mentorCount ? <MentorSection scripts={scripts} trail={mentorTrail} />
        : <p className="ui-page-note">No scripts from your mentor right now. They come here when you approve the week plan in the mentor app, or make your version of a reel you asked about.</p>}
      <MentorAsk account={account} onScriptsChanged={onScriptsChanged} onToast={onToast} />
    </>;
  } else if (!counts || (!list.items && !list.error)) body = <Loading text="Loading your reels…" />;
  else if (empty) {
    body = <Empty className="ui-list" icon="film" title="No reels yet" text="Make your first reel. It takes about 15 minutes in all.">
      <Button kind="primary" block onClick={onMake}>Make your first reel</Button>
    </Empty>;
  } else {
    const rows = [...scriptRows, ...(list.items ?? []).map(row)];
    body = <>
      {week ? <WeekSection week={week} now={now} owner={owner} limit={3} onFilm={onFilm} onOpen={onOpen} onSeeAll={() => setPicked('mentor')} />
        : mentorCount > 0 && <MentorSection scripts={scripts} limit={filter === 'needs' ? 3 : undefined} trail={mentorTrail}
        action={filter === 'needs' && mentorCount > 3 ? <Button onClick={() => setPicked('mentor')} iconAfter="chevron">{`See all ${mentorCount}`}</Button> : undefined} />}
      {mentorCount > 0 && rows.length > 0 && <h2 className="ui-list-heading">Other reels and scripts</h2>}
      {list.error && <Notice tone="error" action={<Button kind="secondary" small onClick={() => void list.reload()}>Try again</Button>}>{list.error}</Notice>}
      {rows.length ? <List>{rows}</List> : !list.error && <p className="ui-page-note">Nothing here right now. Reels show up here as they move along.</p>}
      {list.next && <LoadMore loading={list.loading} onMore={() => void list.more()} label={`Show more (${left} more)`} />}
    </>;
  }

  return <>
    {top}
    <div className="ui-content ui-frame-tab ui-frame-density">
      <div className="ui-title-row"><Title title="Reels" help="Everything you're making. Posted reels are in Posts." />
        {counts && !empty && <Button kind="quiet" small onClick={() => setEditing((on) => !on)}>{editing ? 'Done' : 'Edit'}</Button>}</div>
      {counts && !empty && <Chips compact label="Show" value={filter} onChange={setPicked} items={([...(mentorCount ? ['mentor' as const] : []), 'needs', 'making', 'ready', 'drafts', 'all'] as const).map((id) => ({
        id, label: LABEL[id], count: (id === 'mentor' ? mentorCount : id === 'needs' ? counts.needs + scriptsNeeding(scripts) : id === 'all' ? counts.all + scripts.length : counts[id]) || (id === 'all' ? 0 : undefined),
      }))} />}
      {body}
    </div>
    {asking && <Confirm danger title={`Delete “${asking.name}”?`} confirm="Delete for good" busy={busy}
      text="The video, cover and everything made for it are removed for good. A copy saved on your phone stays."
      onConfirm={() => void remove(asking)} onCancel={() => setAsking(null)} />}
    {removal.confirm}
  </>;
}
