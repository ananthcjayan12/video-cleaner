import React, { useCallback, useEffect, useRef, useState } from 'react';
import { api, type ContentPlan, type Me, type PlanItem, type SocialDashboard, type VideoType, type Workspace } from '../../api';
import { freshReady as freshAt, needsYou as needsAt, reelBucket, type ListedReel, type ReelCounts, type ReelGroup } from '../../../server/reel-list';
import { Icon } from '../ui/icons';
import { Avatar, Button, Confirm, IconTile, List, Media, Pill, Row, Section, type PillStatus } from '../ui/blocks';
import { cached, remember, shared } from './cache';
import { byPlanDay, mentorFacts, planDay, type MentorCard } from '../../../server/mentor-card';

/** Shared helpers of the v2 screens (redesign 2026-12). Data and routes are the old app's; only the look is new. */
export const go = (hash: string) => { window.location.hash = hash; };
export const errorText = (error: unknown) => error instanceof Error ? error.message : String(error);
export function greeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }

/** The new design is the default. `?ui=v1` keeps the old screens on this phone (until `?ui=v2` or "Use the new design"). */
export function wantsV2() {
  try {
    const ui = new URLSearchParams(window.location.search).get('ui');
    if (ui === 'v1') window.localStorage.setItem('pr-ui', 'v1');
    if (ui === 'v2') window.localStorage.removeItem('pr-ui');
    return window.localStorage.getItem('pr-ui') !== 'v1';
  } catch { return true; }
}
export function leaveV2() { try { window.localStorage.setItem('pr-ui', 'v1'); } catch { /* private mode */ } window.location.replace('/?ui=v1'); }

/** A content plan as Home, Make and Me use it: the next topic and how far along it is. */
export type PlanInfo = { account: string; plan: ContentPlan; videoTypes: VideoType[]; next?: PlanItem; done: number; total: number };
export function planInfo(account: string, plan: ContentPlan, videoTypes: VideoType[]): PlanInfo {
  const numbered = plan.items.filter((item) => item.n);
  return { account, plan, videoTypes, next: numbered.find((item) => item.status === 'todo'), done: numbered.filter((item) => item.status === 'posted').length, total: numbered.length };
}

export type SharePending = { state: 'waiting' | 'reading' | 'writing' | 'failed'; stage?: string; error?: string; retryAt?: string; from: 'reel' | 'idea'; retryUrl: string; notes?: string };
export type ReadyScript = { id: string; title: string; lines: string[]; myFace?: string; createdAt: string; account?: string; mentor?: MentorCard; pending?: SharePending };
/** A script the Reels Mentor wrote from its week plan: listed apart, in posting order ("From your mentor"). */
export const isMentor = (s: ReadyScript) => Boolean(s.mentor && !s.pending);
export const mentorScripts = (scripts: ReadyScript[]) => byPlanDay(scripts.filter(isMentor));
const READY_HREF = (id: string) => `/?mode=stick-reel&ready=${encodeURIComponent(id)}`;

/** The planned day as a small calendar tile (SUN / 13); today's is filled, a day already gone is muted. */
export function DayTile({ day, tone }: { day: string; /** a reel to film: amber when close, red when due */ tone?: 'soon' | 'due' | 'done' }) {
  const d = planDay(day);
  return <span className={`ui-day-tile is-${tone ?? d.when}`} aria-label={d.label}><small>{d.weekday || '–'}</small><b>{d.date || '?'}</b></span>;
}
/** One mentor script: its day, its hook, "Trial reel · format · 45 s", and when it is for. */
export function MentorScriptRow({ s, trail }: { s: ReadyScript; trail?: React.ReactNode }) {
  const card = s.mentor!; const d = planDay(card.day); const href = READY_HREF(s.id);
  const pill = d.when === 'today' ? <Pill status="turn">For today</Pill> : d.when === 'past' ? <Pill status="draft">{`Was for ${d.label}`}</Pill> : <Pill status="script" />;
  const facts = [card.asked ? 'You asked' : '', mentorFacts(card)].filter(Boolean).join(' · ');
  return <Row lead={<DayTile day={card.day} />} title={s.title} sub={facts || `${s.lines.length} lines`} pill={pill} href={href}
    className={d.when === 'today' ? 'ui-row-wrap ui-row-today' : 'ui-row-wrap'} trail={trail ?? <Button kind="secondary" small href={href}>Check</Button>} />;
}
/**
 * "From your mentor": the scripts of the mentor's week plan, on their own and in posting order, so they are never
 * mixed up with scripts from shared reels or the content plan (owner, 2026-12-12). `limit` keeps Home short.
 */
export function MentorSection({ scripts, limit, action, trail }: { scripts: ReadyScript[]; limit?: number; action?: React.ReactNode; trail?: (s: ReadyScript) => React.ReactNode }) {
  const list = mentorScripts(scripts);
  if (!list.length) return null;
  const shown = limit ? list.slice(0, limit) : list;
  return <Section title={`From your mentor · ${list.length}`} action={action}>
    <p className="ui-section-note">This week's plan and the reels you asked about, in posting order. Check each script, then make the reel.</p>
    <List>{shown.map((s) => <MentorScriptRow key={s.id} s={s} trail={trail?.(s)} />)}</List>
  </Section>;
}
/** Home's "See all" opens Reels on the Mentor chip. */
export const MENTOR_FILTER_KEY = 'pr-reels-filter';
/** A shared reel still being read and written (not yet something to check). */
export const isWriting = (s: ReadyScript) => Boolean(s.pending && s.pending.state !== 'failed');
/** Scripts and shares that need the user: scripts to check and shares that did not work. */
export const scriptsNeeding = (scripts: ReadyScript[]) => scripts.filter((s) => !isWriting(s)).length;

/** One row for a script to check, or for a shared reel still being written (or that did not work). */
/** Delete a script to check or a shared reel (still writing, or one that did not work), after a confirm sheet. */
export function useScriptRemoval(onRemoved: () => void, onToast: (text: string) => void) {
  const [asking, setAsking] = useState<ReadyScript | null>(null); const [busy, setBusy] = useState('');
  async function remove(item: ReadyScript) {
    setBusy('Deleting…');
    try { await (item.pending ? api.removeShare(item.id) : api.removeReadyScript(item.id)); onToast(item.pending ? 'Share deleted' : 'Script deleted'); setAsking(null); onRemoved(); }
    catch (err) { onToast(errorText(err)); } finally { setBusy(''); }
  }
  const confirm = asking && <Confirm danger title={asking.pending ? 'Delete this share?' : `Delete “${asking.title}”?`} confirm="Delete" busy={busy}
    text={asking.pending ? 'It leaves your list, and its script is not written.' : 'The script leaves your list. Nothing is made from it.'}
    onConfirm={() => void remove(asking)} onCancel={() => setAsking(null)} />;
  return { ask: setAsking, confirm };
}

export function ScriptRow({ s, trail, onRemove }: { s: ReadyScript; trail?: React.ReactNode; onRemove?: (s: ReadyScript) => void }) {
  const p = s.pending;
  if (!p) {
    const href = `/?mode=stick-reel&ready=${encodeURIComponent(s.id)}`;
    return <Row lead={<IconTile name="doc" />} title={s.title} sub={`${s.lines.length} lines · written ${shortDay(s.createdAt)}`} pill={<Pill status="script" />} href={href} trail={trail ?? <Button kind="secondary" small href={href}>Check</Button>} />;
  }
  const what = p.from === 'reel' ? 'the reel you shared' : 'your idea';
  if (p.state === 'failed') return <Row lead={<IconTile name="warning" />} title={p.from === 'reel' ? "Couldn't read that reel" : "Couldn't write that script"} sub={p.error ?? 'Try it again in the app.'} className="ui-row-wrap"
    pill={<Pill status="problem" />} href={p.retryUrl} trail={trail ?? <Button kind="secondary" small href={p.retryUrl}>Try again</Button>} />;
  const until = p.retryAt ? new Date(p.retryAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
  const sub = p.state === 'waiting' && p.retryAt ? `Waiting: the script writer has used its limit for now. Starts at ${until}.` : p.state === 'reading' ? 'Reading the reel…' : p.state === 'writing' ? 'Writing the script…' : 'Starts in a moment…';
  return <Row lead={<IconTile name="doc" spinner />} title={`Your script from ${what}`} sub={p.notes ? `${sub} Your note: “${p.notes}”` : sub} className="ui-row-wrap" pill={<Pill status="making">Writing</Pill>} chevron={false}
    trail={trail ?? (onRemove && <Button kind="danger" small label="Delete this share" onClick={() => onRemove(s)}>Delete</Button>)} />;
}

/** Credits of one account: "14 of 20 left", or no monthly limit. */
export function credits(workspace?: Workspace) {
  const limit = workspace?.limitThisMonth ?? workspace?.reelsPerMonth; const used = workspace?.reelsThisMonth ?? 0;
  const left = limit ? Math.max(0, limit - used) : undefined;
  const renews = new Date(); renews.setMonth(renews.getMonth() + 1, 1);
  return { limit, used, left, renews: renews.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) };
}

/** Where a reel stands, in the kit's pills. The grouping rules are the server's (server/reel-list.ts), so counts and rows agree. */
export function reelGroup(row: ListedReel): { group: ReturnType<typeof reelBucket>; pill: PillStatus; text: string } {
  const group = reelBucket(row); const reel = row.reel;
  if (group === 'posted') return { group, pill: 'posted', text: 'Posted' };
  if (group === 'ready') return { group, pill: 'ready', text: 'Ready to post' };
  if (group === 'turn') return { group, pill: 'turn', text: 'Your turn' };
  if (group === 'making') return { group, pill: 'making', text: reel?.queuePosition ? 'In line' : 'Making' };
  if (group === 'problem') return { group, pill: 'problem', text: 'Stopped' };
  return { group, pill: 'draft', text: !reel ? 'Not started' : reel.state === 'stopped' ? 'Stopped' : 'Draft' };
}
export const freshReady = (row: ListedReel) => freshAt(row, Date.now());
export const needsYou = (row: ListedReel) => needsAt(row, Date.now());
/** Stick reels open in Stick Studio, every other reel in the phone reel screen (as today). */
export const reelHref = (row: ListedReel) => row.reel?.kind === 'stick' ? `/?mode=stick-reel&project=${encodeURIComponent(row.id)}` : `#reel-${encodeURIComponent(row.id)}`;
export const shortDay = (time: number | string) => new Date(time).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/** The line under a reel's name. */
export function reelSub(row: ListedReel) {
  const reel = row.reel; const { group, text } = reelGroup(row);
  if (group === 'making') return reel?.queuePosition ? `In line · ${reel.queuePosition} ahead` : reel?.step ?? 'Working…';
  if (group === 'turn') return 'Check what stays';
  if (group === 'ready') return `Made ${shortDay(reel?.finishedAt ?? row.updatedAt)}`;
  if (group === 'problem') return 'The reel stopped. No reel was counted.';
  if (group === 'draft') return `${reel?.kind === 'stick' ? 'Stick reel · ' : ''}${text.toLowerCase()} · ${shortDay(row.updatedAt)}`;
  return shortDay(row.postedAt ?? row.updatedAt);
}
/** Cover thumb when the reel has one, else an icon tile that says what it is. */
export function reelLead(row: ListedReel) {
  const { group } = reelGroup(row);
  if (group === 'making') return <IconTile spinner />;
  if (row.reel?.coverUrl) return <Media src={row.reel.coverUrl} size="s" />;
  return <IconTile name={group === 'problem' ? 'warning' : group === 'draft' ? 'doc' : 'film'} />;
}

type ListData = { key: string; items: ListedReel[]; next?: string; counts: ReelCounts };
/**
 * One group of one account's reels, a page at a time (20 by default). `more()` adds the next page; a new `version`
 * (something changed) or `poll` reloads what is on screen. Answers for an older account or group are dropped.
 */
export function useReelList(account: string, group: ReelGroup, { limit = 20, version = 0, poll = 0, skip = false } = {}) {
  const key = `${account}|${group}|${limit}`;
  // What is loaded carries the account + group it is for, so rows or counts of another account are never shown
  // (after a switch the list reads as loading until its own first page is in).
  // The list this phone saw last for the same account + group shows at once, and is refreshed straight away.
  const [data, setData] = useState<ListData | null>(() => cached<ListData>(`reels|${key}`) ?? null);
  const [failed, setFailed] = useState<{ key: string; text: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const mine = data?.key === key ? data : cached<ListData>(`reels|${key}`) ?? null;
  const current = useRef(key); current.current = key;
  const shown = useRef(0); shown.current = mine?.items.length ?? 0;
  const generation = useRef(0); // every reload starts a new one: a "more" page asked before it is dropped (no gaps)
  const reload = useCallback(async (fresh: boolean) => {
    const asked = key; generation.current += 1;
    try {
      // A reload keeps about as many reels on screen as were there (up to one big page).
      const page = await api.reels({ account, group, limit: fresh ? limit : Math.min(50, Math.max(limit, shown.current)) });
      if (current.current !== asked) return;
      const next = { key: asked, items: page.items, next: page.next, counts: page.counts };
      remember(`reels|${asked}`, next); setData(next); setFailed(null);
    } catch (err) { if (current.current === asked) setFailed({ key: asked, text: errorText(err) }); }
  }, [account, group, limit, key]);
  useEffect(() => { if (!skip) void reload(true); }, [reload, skip]);
  const reloadNow = useRef(reload); reloadNow.current = reload;
  const seenVersion = useRef(version); // a list that just mounted has loaded already; only later changes reload it
  useEffect(() => { if (version === seenVersion.current) return; seenVersion.current = version; if (!skip) void reloadNow.current(false); }, [version, skip]);
  useEffect(() => { if (skip || !poll) return; const timer = window.setInterval(() => void reload(false), poll); return () => window.clearInterval(timer); }, [poll, reload, skip]);
  const next = mine?.next;
  const busy = useRef(false);
  const more = useCallback(async () => {
    if (!next || busy.current) return;
    const asked = key; const started = generation.current; busy.current = true; setLoading(true);
    try {
      const page = await api.reels({ account, group, cursor: next, limit });
      if (current.current !== asked || generation.current !== started) return;
      setData((had) => {
        if (!had || had.key !== asked) return had;
        const seen = new Set(had.items.map((row) => row.id));
        return { key: asked, items: [...had.items, ...page.items.filter((row) => !seen.has(row.id))], next: page.next, counts: page.counts };
      });
    } catch (err) { if (current.current === asked) setFailed({ key: asked, text: errorText(err) }); }
    finally { busy.current = false; setLoading(false); }
  }, [account, group, key, limit, next]);
  return { items: mine?.items ?? null, next, counts: mine?.counts ?? null, loading, error: failed?.key === key ? failed.text : '', more, reload: () => reload(false) };
}

/**
 * Any list the server sends a page at a time ({ items, next } plus whatever else the page carries, e.g. counts).
 * Same rules as useReelList: answers for another key are never shown, a "more" asked before a reload is dropped.
 */
export function usePaged<T extends { id: string }, P extends { items: T[]; next?: string }>(key: string, load: (cursor: string | undefined, limit: number) => Promise<P>, { limit = 20, skip = false } = {}) {
  // Last visit's first page shows at once (this visit only), and is refreshed straight away.
  const [data, setData] = useState<{ key: string; page: P; items: T[] } | null>(() => cached<{ key: string; page: P; items: T[] }>(`paged|${key}`) ?? null);
  const [failed, setFailed] = useState<{ key: string; text: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const mine = data?.key === key ? data : cached<{ key: string; page: P; items: T[] }>(`paged|${key}`) ?? null;
  const current = useRef(key); current.current = key;
  const loader = useRef(load); loader.current = load;
  const shown = useRef(0); shown.current = mine?.items.length ?? 0;
  const generation = useRef(0);
  const reload = useCallback(async (fresh: boolean) => {
    const asked = key; generation.current += 1;
    try {
      const page = await loader.current(undefined, fresh ? limit : Math.min(50, Math.max(limit, shown.current)));
      if (current.current !== asked) return;
      if (fresh) remember(`paged|${asked}`, { key: asked, page, items: page.items }, { persist: false });
      setData({ key: asked, page, items: page.items }); setFailed(null);
    } catch (err) { if (current.current === asked) setFailed({ key: asked, text: errorText(err) }); }
  }, [key, limit]);
  useEffect(() => { if (!skip) void reload(true); }, [reload, skip]);
  const next = mine?.page.next;
  const busy = useRef(false);
  const more = useCallback(async () => {
    if (!next || busy.current) return;
    const asked = key; const started = generation.current; busy.current = true; setLoading(true);
    try {
      const page = await loader.current(next, limit);
      if (current.current !== asked || generation.current !== started) return;
      setData((had) => {
        if (!had || had.key !== asked) return had;
        const seen = new Set(had.items.map((row) => row.id));
        return { key: asked, page, items: [...had.items, ...page.items.filter((row) => !seen.has(row.id))] };
      });
    } catch (err) { if (current.current === asked) setFailed({ key: asked, text: errorText(err) }); }
    finally { busy.current = false; setLoading(false); }
  }, [key, limit, next]);
  /** Put a changed row back in place (e.g. after saving its notes) without reloading. */
  const patch = useCallback((row: T) => setData((had) => had ? { ...had, items: had.items.map((item) => item.id === row.id ? row : item) } : had), []);
  return { items: mine?.items ?? null, page: mine?.page ?? null, next, loading, error: failed?.key === key ? failed.text : '', more, reload: () => reload(false), patch };
}

type SocialKept = { account: string; at: number; value: SocialDashboard };
/**
 * Posts numbers of one account (Home's "This week", Posts, Me). This answer takes the server seconds (it asks
 * Instagram and YouTube), so the last one shows at once, screens share one request, and it is asked again only when
 * older than 30 s (or on `reload`). `poll` asks again every so many ms while the screen is open.
 */
export function useSocial(account: string, owner: boolean, { poll = 0, skip = false } = {}) {
  const key = `social|${account}`;
  const [kept, setKept] = useState<SocialKept | null>(() => cached<SocialKept>(key) ?? null);
  const [failed, setFailed] = useState<{ account: string; text: string } | null>(null);
  const current = useRef(account); current.current = account;
  const load = useCallback(async (force: boolean) => {
    const asked = account; const had = cached<SocialKept>(`social|${asked}`);
    if (had) setKept(had);
    if (!force && had && Date.now() - had.at < 30_000) return;
    try {
      const value = await shared(`social|${asked}`, () => api.social(owner ? asked : undefined));
      const next = { account: asked, at: Date.now(), value }; remember(`social|${asked}`, next);
      if (current.current === asked) { setKept(next); setFailed(null); }
    } catch (err) { if (current.current === asked) setFailed({ account: asked, text: errorText(err) }); }
  }, [account, owner]);
  useEffect(() => { if (!skip) void load(false); }, [load, skip]);
  useEffect(() => { if (skip || !poll) return; const timer = window.setInterval(() => void load(true), poll); return () => window.clearInterval(timer); }, [load, poll, skip]);
  const mine = kept?.account === account ? kept : null;
  return { data: mine?.value ?? null, error: failed?.account === account ? failed.text : '', reload: () => load(true) };
}

/** "Write it" on a plan topic: keep its notes, type and length, mark it as being scripted, open the script writer. */
export async function writePlanTopic(account: string, item: Pick<PlanItem, 'id' | 'notes' | 'videoType' | 'seconds' | 'status'>, defaultType: string) {
  await api.updatePlanItem(account, item.id, { notes: item.notes ?? '', videoType: item.videoType ?? defaultType, seconds: item.seconds ?? 60, status: item.status === 'todo' ? 'scripting' : item.status });
  window.location.href = `/?mode=stick-reel&plan=${encodeURIComponent(`${account}:${item.id}`)}`;
}

/** Top-bar account button. Owners with several accounts get the ▾ and the switch sheet. */
export function AccountButton({ name, onClick }: { name: string; onClick?: () => void }) {
  if (!onClick) return <span className="ui-btn quiet"><Avatar name={name} />{name}</span>;
  return <button type="button" className="ui-btn quiet" onClick={onClick} aria-haspopup="dialog"><Avatar name={name} />{name}<Icon name="down" /></button>;
}
export function Brand() {
  return <a className="ui-btn quiet" href="#home"><img src="/icons/icon-192.png" alt="" />PractiReel</a>;
}

/** The account a screen shows: owners pick it (kept on this phone), customers have their own. */
export function accountOf(me: Me | null, chosen: string): Workspace | undefined {
  if (me?.role === 'member') return me.workspace;
  return me?.workspaces?.find((w) => w.id === chosen) ?? me?.workspaces?.find((w) => w.id === 'personal');
}

export function Loading({ text = 'Loading…' }: { text?: string }) { return <p className="ui-page-note" role="status">{text}</p>; }
