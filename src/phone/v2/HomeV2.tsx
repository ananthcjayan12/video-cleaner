import React, { useState } from 'react';
import { type Idea, type Me, type PlanItem, type Workspace } from '../../api';
import type { ListedReel, ReelCounts } from '../../../server/reel-list';
import { compact } from '../SharePanel';
import { MentorAsk } from './MentorAskV2';
import { WeekSection } from './MentorWeekV2';
import type { MentorWeek } from '../../api';
import type { WeekItem } from '../../../server/mentor-week';
import { firstSlot, postedAt, totals } from '../PostsPage';
import { Button, Hero, HeroLinks, IconTile, List, MiniStat, Notice, Pill, Row, Section, Title } from '../ui/blocks';
import { credits, errorText, greeting, writePlanTopic, reelGroup, reelHref, reelLead, reelSub, shortDay, useReelList, useSocial, type PlanInfo, type ReadyScript, ScriptRow, scriptsNeeding, useScriptRemoval, go, isMentor, MentorSection, MENTOR_FILTER_KEY } from './shared';

/**
 * Home (B1), and A6 for an account with no reels yet: the next topic as the one big action, then what needs the user,
 * what is being made, and this week's numbers. "Write it" does exactly what the plan's "Write script" does.
 */
type Props = {
  me: Me | null; account: string; workspace?: Workspace; top: React.ReactNode; plan?: PlanInfo; faceAccount?: string;
  ideas: { label: string; week: Idea[]; all: Idea[] } | null; scripts: ReadyScript[];
  /** The first few reels that need the user, and the count of each group (the frame loads them for the tab badge too). */
  needs: ListedReel[] | null; counts: ReelCounts | null; version: number;
  disabled: boolean; onMake: () => void; onScriptsChanged: () => void; onToast: (text: string) => void;
  /** The mentor's week (MentorWeekV2): "This week's reels" replaces "From your mentor" once it is loaded. */
  week: MentorWeek | null; now: Date; onFilm: (item: WeekItem) => void; onOpen: (item: WeekItem) => void;
};
const myFace = (account: string) => `/?mode=stick-reel&start=myface:${encodeURIComponent(account)}`;

export function HomeV2({ me, account, workspace, top, plan, faceAccount, ideas, scripts, needs: needItems, counts, version, disabled, onMake, onScriptsChanged, onToast, week: mentorWeek, now, onFilm, onOpen }: Props) {
  const owner = me?.role === 'admin';
  const removal = useScriptRemoval(onScriptsChanged, onToast);
  const money = credits(workspace);
  const brandNew = counts !== null && !counts.all && !scripts.length;
  // Only what Home shows is loaded: the reels being made right now (refreshed every 5 s while there are any).
  const makingList = useReelList(account, 'making', { limit: 10, version, skip: !counts?.making, poll: counts?.making ? 5000 : 0 });
  const name = workspace?.name ?? '';
  const [busy, setBusy] = useState(false);
  const week = useSocial(account, owner).data;

  async function writeIt(info: PlanInfo, item: PlanItem) {
    setBusy(true);
    try {
      await writePlanTopic(info.account, item, info.videoTypes[0]?.id ?? 'story'); // same as "Write it" on the plan
    } catch (err) { onToast(errorText(err)); setBusy(false); }
  }

  // Ideas are for the logged-in account's field, so the owner only sees them on the personal account.
  const ownIdeas = !owner || account === 'personal' ? ideas : null;
  const idea = ownIdeas?.week[0] ?? ownIdeas?.all[0];
  const next = plan?.next;
  let hero: React.ReactNode = null;
  if (plan && next) {
    hero = <Hero eyebrow={brandNew ? 'YOUR FIRST REEL' : next.n ? `NEXT UP · REEL ${next.n} OF ${plan.total}` : 'NEXT UP'} title={next.hook} meta={`Your face + voice · ${next.seconds ?? 60} s`}>
      <Button kind="primary" block disabled={busy || disabled} onClick={() => void writeIt(plan, next)}>{busy ? 'Opening…' : brandNew ? 'Make my first reel' : 'Write it'}</Button>
      <HeroLinks links={[{ label: 'Pick another topic', href: `#plan-${encodeURIComponent(plan.account)}` }, { label: 'My own idea', href: myFace(plan.account) }]} />
    </Hero>;
  } else if (plan && faceAccount) {
    hero = <Hero eyebrow="YOUR PLAN IS DONE" title="Every planned reel is made" meta="Write the next one with AI from a topic or a link.">
      <Button kind="primary" block disabled={disabled} href={myFace(faceAccount)}>Write one with AI</Button>
      <HeroLinks links={[{ label: 'Open the plan', href: `#plan-${encodeURIComponent(plan.account)}` }]} />
    </Hero>;
  } else if (idea) {
    hero = <Hero eyebrow={brandNew ? 'YOUR FIRST REEL' : 'IDEA FOR THIS WEEK'} title={idea.title} meta={`Record yourself · ${idea.seconds} s · ${idea.points.length} talking points ready`}>
      <Button kind="primary" block disabled={disabled} href={`#record-${encodeURIComponent(idea.id)}`}>{brandNew ? 'Make my first reel' : 'Record this'}</Button>
      <HeroLinks links={faceAccount ? [{ label: 'Write it with AI', href: myFace(faceAccount) }] : [{ label: 'Other ways to make a reel', onClick: onMake }]} />
    </Hero>;
  } else if (counts !== null && (owner || ideas)) {
    hero = <Hero eyebrow={brandNew ? 'YOUR FIRST REEL' : 'NEXT REEL'} title={faceAccount ? 'What should the next reel be about?' : 'Record, upload or write your next reel'} meta={owner && name ? `For ${name}` : undefined}>
      <Button kind="primary" block disabled={disabled} onClick={onMake}>Make a reel</Button>
    </Hero>;
  }

  // The mentor's scripts have their own section ("From your mentor"), so "Needs you" keeps the other scripts only.
  const otherScripts = scripts.filter((s) => !isMentor(s));
  const mentorCount = scripts.length - otherScripts.length;
  const seeMentor = () => { try { window.sessionStorage.setItem(MENTOR_FILTER_KEY, 'mentor'); } catch { /* private mode */ } go('#reels'); };
  // Your turn and stopped reels first (the server sorts them so), then scripts to check, then reels to post.
  const reelRow = (p: ListedReel) => {
    const { group } = reelGroup(p); const href = reelHref(p);
    const action = group === 'turn' ? 'Check' : group === 'problem' ? 'Open' : 'Post';
    return { key: p.id, row: <Row lead={reelLead(p)} title={p.name} sub={reelSub(p)} pill={<Pill status={group === 'turn' ? 'turn' : group === 'problem' ? 'problem' : 'ready'} />} href={href} trail={<Button kind="secondary" small href={href}>{action}</Button>} /> };
  };
  const urgent = (needItems ?? []).filter((p) => reelGroup(p).group !== 'ready');
  const toPost = (needItems ?? []).filter((p) => reelGroup(p).group === 'ready');
  const needs: Array<{ key: string; row: React.ReactNode }> = [
    ...urgent.map(reelRow),
    ...otherScripts.map((s) => ({ key: s.id, row: <ScriptRow s={s} onRemove={removal.ask} /> })),
    ...toPost.map(reelRow),
  ];
  const needsCount = (counts?.needs ?? 0) + scriptsNeeding(otherScripts);
  const making = counts?.making ? makingList.items ?? [] : [];

  const reach = week?.configured && (week.instagram || week.youtube) ? week : null;
  const sum = reach ? totals(reach.days, 7) : null;
  const weekAgo = Date.now() - 7 * 86_400_000;
  const otherIdeas = !plan && ownIdeas ? ownIdeas.week.filter((item) => item.id !== idea?.id).slice(0, 3) : [];

  const help = money.limit
    ? brandNew ? `${money.limit} reels a month · let's make your first one` : `${money.left} of ${money.limit} reels left this month`
    : `${money.used} reel${money.used === 1 ? '' : 's'} this month · no monthly limit`;
  const title = brandNew && name ? `Welcome, ${name}` : `${greeting()}${!owner && name ? `, ${name}` : ''}`;

  return <>
    {top}
    <div className="ui-content ui-frame-tab">
      <Title title={title} help={help} />
      {disabled && <Notice tone="warning">You've made all your reels for this month. New reels open on the 1st.</Notice>}
      {hero}
      {mentorWeek ? <WeekSection week={mentorWeek} now={now} owner={owner} limit={4} onFilm={onFilm} onOpen={onOpen} />
        : <MentorSection scripts={scripts} limit={3} action={mentorCount > 3 ? <Button onClick={seeMentor} iconAfter="chevron">{`See all ${mentorCount}`}</Button> : undefined} />}
      <MentorAsk account={account} limit={3} onScriptsChanged={onScriptsChanged} onToast={onToast} />
      {needs.length > 0 && <Section title={`NEEDS YOU · ${needsCount}`} action={needsCount > 3 ? <Button href="#reels" iconAfter="chevron">See all</Button> : undefined}>
        <List>{needs.slice(0, 3).map((item) => <React.Fragment key={item.key}>{item.row}</React.Fragment>)}</List>
      </Section>}
      {making.length > 0 && <Section title="MAKING NOW" action={(counts?.making ?? 0) > making.length ? <Button href="#reels" iconAfter="chevron">See all</Button> : undefined}>
        <List>{making.map((p) => <Row key={p.id} lead={reelLead(p)} title={p.name} sub={reelSub(p)} pill={<Pill status="making">{reelGroup(p).text}</Pill>} href={reelHref(p)} />)}</List>
      </Section>}
      {reach && sum && <Section title="THIS WEEK" action={<Button href="#posts" iconAfter="chevron">Posts</Button>}>
        <MiniStat items={[
          { label: 'posted', value: reach.reels.filter((r) => postedAt(r) && Date.parse(postedAt(r)) >= weekAgo).length },
          { label: 'scheduled', value: reach.reels.filter((r) => firstSlot(r)).length },
          { label: <>views{sum.change !== null && <> <em style={sum.change < 0 ? { color: 'var(--red)' } : undefined}>{sum.change < 0 ? '▼' : '▲'}{Math.abs(sum.change)}%</em></>}</>, value: reach.days.length ? compact(sum.total) : '–' },
        ]} />
      </Section>}
      {otherIdeas.length > 0 && <Section title={`IDEAS FOR ${(ownIdeas?.label ?? 'you').toUpperCase()}`}>
        <List>{otherIdeas.map((item) => <Row key={item.id} className="ui-row-compact" lead={<IconTile name="sparkle" />} title={item.title} href={`#record-${encodeURIComponent(item.id)}`} />)}</List>
      </Section>}
    </div>
    {removal.confirm}
  </>;
}
