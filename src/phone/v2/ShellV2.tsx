import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, type Idea, type Me } from '../../api';
import { Avatar, Button, List, Notice, Pill, Ring, Row, Sheet, TabBar, Toast, TopBar } from '../ui/blocks';
import { HomeV2 } from './HomeV2';
import { MakeSheet } from './MakeSheet';
import { MeV2 } from './MeV2';
import { PostsV2 } from './PostsV2';
import { ReelsV2 } from './ReelsV2';
import { PlanV2 } from './PlanV2';
import { ClipsV2 } from './ClipsV2';
import { ReadyV2 } from './ReadyV2';
import { ReelScreen, useReel } from '../ReelScreen';
import { FilmSheet, filmTarget, ReadySheet, useMentorWeek, type FilmTarget } from './MentorWeekV2';
import type { WeekItem } from '../../../server/mentor-week';
import { cached, remember } from './cache';
import { AccountButton, accountOf, Brand, Loading, credits, errorText, planInfo, useReelList, type PlanInfo, type ReadyScript, isWriting, scriptsNeeding } from './shared';
import { MiniatureSheet, type MiniatureInfo } from './MiniatureV2';
import { askedAccount } from '../../customers-link';

/**
 * The v2 app frame (redesign 2026-12, Phase 1): tab bar Home · Reels · ⊕ Make · Posts · Me, the Make sheet and the
 * owner's account switch. Routes come from PhoneApp, so every old screen (reel, cover, plan, new, accounts) still opens,
 * inside the new tab bar. Reels load a page at a time (server/reel-list.ts), never the whole list.
 */
export type V2Route = 'home' | 'ideas' | 'reels' | 'posts' | 'profile' | 'accounts' | 'new' | 'reel' | 'cover' | 'plan' | 'clips';
type Props = {
  me: Me | null; route: V2Route; ideas: { label: string; week: Idea[]; all: Idea[] } | null;
  /** Goes up when something changed (a reel started, was deleted or moved on): the lists on screen reload. */
  version: number;
  toast: string; onToast: (text: string) => void; onChanged: () => void;
  onUpload: () => void; onUploadWithClips: () => void; onNarration: () => void; oldPage: React.ReactElement;
  /** Record or upload her video for a reel of the mentor's week she films herself. */
  onFilm: (target: FilmTarget, how: 'record' | 'upload') => void;
  /** #plan-<account>: whose plan "Your plan" shows. */
  planAccount?: string;
  /** #reel-<id>: the reel to show. Finished reels get the new page (D1); while one is made or checked, the old screen. */
  reelId?: string;
};

export function ShellV2({ me, route: asked, planAccount, reelId, version, ideas, toast, onToast, onChanged, onUpload, onUploadWithClips, onNarration, onFilm, oldPage }: Props) {
  const owner = me?.role === 'admin';
  const route: V2Route = asked === 'accounts' && !owner ? 'home' : asked;
  const stick = owner || Boolean(me?.workspace?.stickReels);
  // What this phone loaded last time shows at once (./cache); the answers below then replace it.
  const [faces, setFaces] = useState<Array<{ id: string; name: string }> | null>(() => me ? cached<Array<{ id: string; name: string }>>('faces') ?? null : null);
  const [plans, setPlans] = useState<Record<string, PlanInfo> | null>(() => me ? cached<Record<string, PlanInfo>>('plans') ?? null : null);
  const signedIn = Boolean(me);
  useEffect(() => {
    // Nothing is decided before the login is known: an empty list from then would make Home load the wrong account first.
    if (!signedIn) { setFaces(null); setPlans(null); return; }
    const keep = (next: Array<{ id: string; name: string }>) => { remember('faces', next); setFaces((had) => JSON.stringify(had) === JSON.stringify(next) ? had : next); };
    if (stick) void api.studio().then((info) => keep(info.faceVoiceAccounts ?? [])).catch(() => setFaces((had) => had ?? [])); else keep([]);
  }, [stick, signedIn]);
  useEffect(() => {
    if (!faces) return;
    void Promise.all(faces.map((face) => api.contentPlan(face.id).then(({ plan, account, videoTypes }) => plan ? [face.id, planInfo(account, plan, videoTypes)] as const : null).catch(() => null)))
      .then((rows) => { const next = Object.fromEntries(rows.filter((row): row is NonNullable<typeof row> => Boolean(row))); remember('plans', next); setPlans(next); });
  }, [faces]);
  const [allScripts, setScripts] = useState<ReadyScript[]>(() => cached<ReadyScript[]>('scripts') ?? []);
  const loadScripts = useCallback(() => api.readyScriptsWithShares().then((r) => { remember('scripts', r.scripts); setScripts(r.scripts); }).catch(() => undefined), []);
  useEffect(() => { if (stick) void loadScripts(); }, [stick, loadScripts]);
  // A shared reel is being written: look again every 15 s until it is a script to check.
  const writing = allScripts.some(isWriting);
  useEffect(() => { if (!stick || !writing) return; const timer = window.setInterval(() => void loadScripts(), 15_000); return () => window.clearInterval(timer); }, [stick, writing, loadScripts]);

  // Which account Home, Reels, Posts and Me show. Owners pick it (kept on this phone); the first face + voice account with a plan by default.
  // Customers opens a clinic's reel to film with ?account=<id>&film=<script id>: that clinic is shown, on this visit only.
  const [chosen, setChosen] = useState(() => { const asked = askedAccount(window.location.search); if (asked) return asked; try { return window.localStorage.getItem('pr-account') ?? ''; } catch { return ''; } });
  const known = (id: string) => Boolean(me?.workspaces?.some((w) => w.id === id));
  // Default: the owner's own face + voice account (same name as the login), else the first one with a plan.
  const fallback = faces?.find((f) => f.id === me?.username && known(f.id))?.id ?? faces?.find((f) => plans?.[f.id] && known(f.id))?.id ?? faces?.find((f) => known(f.id))?.id ?? 'personal';
  const picked = Boolean(chosen && known(chosen));
  const account = owner ? (picked ? chosen : fallback) : me?.workspace?.id ?? '';
  // Wait for the face accounts and plans before showing a page, so Home does not jump from one account to another.
  const ready = Boolean(me) && (!owner || picked || (faces !== null && plans !== null));
  const choose = (id: string) => { try { window.localStorage.setItem('pr-account', id); } catch { /* private mode */ } setChosen(id); };
  const workspace = accountOf(me, account);
  const faceAccount = faces?.find((f) => f.id === account)?.id;
  const plan = faceAccount ? plans?.[faceAccount] : undefined;

  // A mentor script belongs to one account (its plan's), with or without a face: shown on that account only.
  const scripts = useMemo(() => owner ? allScripts.filter((s) => s.mentor ? (s.account ?? s.myFace) === account : !s.myFace || s.myFace === account) : allScripts, [allScripts, owner, account]);
  // The first 3 reels that need the user, plus the count of every group: Home, the Reels chips and the tab badge.
  // Refreshed every 5 s while a reel is being made or waits for the user (as the old app did), only this small page.
  const [summaryPoll, setSummaryPoll] = useState(0);
  const summary = useReelList(account, 'needs', { limit: 3, version, skip: !ready, poll: summaryPoll });
  const busyNow = Boolean(summary.counts?.making) || Boolean(summary.items?.some((p) => p.reel?.state === 'review'));
  useEffect(() => { setSummaryPoll(busyNow && ['home', 'reels', 'ideas'].includes(route) ? 5000 : 0); }, [busyNow, route]);
  const needsCount = (summary.counts?.needs ?? 0) + scriptsNeeding(scripts);
  // Back on Home or Reels (from a reel, say): the counts and first rows may have moved on.
  const refreshSummary = useRef(summary.reload); refreshSummary.current = summary.reload;
  const lastRoute = useRef(route);
  useEffect(() => {
    const from = lastRoute.current; lastRoute.current = route;
    if (from !== route && ready && ['home', 'reels', 'ideas'].includes(route)) void refreshSummary.current();
  }, [route, ready]);
  // The mentor's week (Home "This week's reels", Reels > Mentor), and its two sheets: film a reel, a made reel (owner).
  const week = useMentorWeek(account, !ready || !stick, version);
  const [filmItem, setFilmItem] = useState<WeekItem | null>(null);
  const [readyItem, setReadyItem] = useState<WeekItem | null>(null);
  // A filming reminder opens the app on ?film=<id>: its sheet opens once the week is loaded.
  const askedFilm = useRef(new URLSearchParams(window.location.search).get('film'));
  useEffect(() => {
    const id = askedFilm.current; if (!id || !week.data) return;
    askedFilm.current = null;
    const url = new URL(window.location.href); url.searchParams.delete('film'); window.history.replaceState(null, '', url.toString());
    const item = week.data.items.find((entry) => entry.id === id);
    if (item?.film && !item.projectId) setFilmItem(item); else if (item) onToast(item.projectId ? 'Your video for this reel is in already' : 'That reel is not waiting for a video');
  }, [week.data, onToast]);
  const film = (how: 'record' | 'upload') => { if (!filmItem) return; const target = filmTarget(account, filmItem); setFilmItem(null); onFilm(target, how); };
  const weekProps = { week: week.data, now: week.now, onFilm: setFilmItem, onOpen: setReadyItem };

  // The reel on #reel-<id>, checked once here: the new page when it is finished, the old screen (same data) otherwise.
  const reel = useReel(route === 'reel' && reelId ? reelId : null);
  const stepPage = route === 'reel' && reel.job?.state === 'completed';
  const money = credits(workspace);
  const disabled = !owner && money.left === 0;

  const [makeOpen, setMakeOpen] = useState(false);
  // "Miniature story": only for an account with miniature characters (server/miniature.ts), owner only.
  const [miniature, setMiniature] = useState<MiniatureInfo | null>(null); const [miniatureOpen, setMiniatureOpen] = useState(false);
  useEffect(() => { setMiniature(null); if (!owner || !ready || !account) return; let live = true; void api.miniature(account).then((info) => { if (live) setMiniature(info); }, () => undefined); return () => { live = false; }; }, [owner, ready, account]);
  const [accountOpen, setAccountOpen] = useState(false);
  useEffect(() => { setMakeOpen(false); setAccountOpen(false); setFilmItem(null); setReadyItem(null); setMiniatureOpen(false); }, [route]);
  const switchable = owner && (me?.workspaces?.length ?? 0) > 1;
  const accountButton = owner ? <AccountButton name={workspace?.name ?? 'Account'} onClick={switchable ? () => setAccountOpen(true) : undefined} /> : null;
  const ring = money.limit
    ? <Ring percent={(money.left! / money.limit) * 100} label={`${money.left} of ${money.limit} reels left this month`}>{money.left} left</Ring>
    : <Ring percent={100} label={`${money.used} reels this month, no monthly limit`}>{money.used} made</Ring>;
  const top = <TopBar className={owner ? 'is-account' : 'is-brand'}>{owner ? accountButton : <Brand />}{ring}</TopBar>;

  let page: React.ReactNode = null;
  if (!ready && ['home', 'ideas', 'reels', 'posts', 'profile'].includes(route)) page = <div className="ui-content"><Loading /></div>;
  else if (route === 'home' || route === 'ideas') page = <HomeV2 {...weekProps} onScriptsChanged={() => void loadScripts()} me={me} account={account} workspace={workspace} top={top} plan={plan} faceAccount={faceAccount} ideas={ideas} scripts={scripts}
    needs={summary.items} counts={summary.counts} version={version} disabled={disabled} onMake={() => setMakeOpen(true)} onToast={onToast} />;
  else if (route === 'reels') page = <ReelsV2 {...weekProps} owner={owner} onWeekChanged={() => void week.reload()} top={top} account={account} version={version} counts={summary.counts} scripts={scripts} onMake={() => setMakeOpen(true)} onChanged={onChanged} onScriptsChanged={() => void loadScripts()} onToast={onToast} />;
  else if (route === 'posts') page = <PostsV2 me={me} account={account} accountButton={accountButton} onToast={onToast} />;
  else if (route === 'plan' && planAccount) page = <PlanV2 account={owner ? planAccount : me?.workspace?.id ?? planAccount} name={accountOf(me, planAccount)?.name ?? ''} owner={owner} onToast={onToast} />;
  else if (route === 'reel' && reelId && stepPage) page = <ReadyV2 id={reelId} reel={reel} me={me} onToast={onToast} onChanged={onChanged} onMake={() => setMakeOpen(true)} />;
  else if (route === 'reel' && reelId && !reel.job) page = <>
    <TopBar className="is-back"><Button href="#reels" icon="back">Reels</Button></TopBar>
    <div className="ui-content">{reel.error ? <Notice tone="error">{reel.error}</Notice> : <Loading />}</div>
  </>;
  else if (route === 'clips') page = <ClipsV2 account={owner ? planAccount : undefined} owner={owner} onToast={onToast} />;
  else if (route === 'profile') page = <MeV2 me={me} account={account} workspace={workspace} plan={plan} onToast={onToast} />;

  const tab = route === 'reel' || route === 'cover' ? 'reels' : route === 'accounts' || route === 'clips' ? 'profile' : route === 'new' || route === 'plan' || route === 'ideas' ? 'home' : route;
  const sheetOpen = makeOpen || miniatureOpen || accountOpen || Boolean(filmItem) || Boolean(readyItem);
  const chrome = <>
    {!stepPage && <TabBar tabs={[
      { id: 'home', label: 'Home', icon: 'home', href: '#home', current: tab === 'home' && !makeOpen },
      { id: 'reels', label: 'Reels', icon: 'film', href: '#reels', current: tab === 'reels' && !makeOpen, badge: needsCount },
      { id: 'make', label: 'Make', icon: 'plus', make: true, onClick: () => setMakeOpen(true), current: makeOpen },
      { id: 'posts', label: 'Posts', icon: 'chart', href: '#posts', current: tab === 'posts' && !makeOpen },
      { id: 'profile', label: 'Me', icon: 'user', href: '#profile', current: tab === 'profile' && !makeOpen },
    ]} />}
    {makeOpen && <MakeSheet aboveTabs={!stepPage} faceAccount={faceAccount} stick={stick} plan={plan} disabled={disabled} onClose={() => setMakeOpen(false)}
      onMiniature={miniature?.available ? () => setMiniatureOpen(true) : undefined} onUpload={onUpload} onUploadWithClips={onUploadWithClips} onNarration={onNarration} />}
    {miniatureOpen && miniature && <MiniatureSheet account={account} info={miniature} onClose={() => setMiniatureOpen(false)} onToast={onToast} />}
    {accountOpen && <AccountSheet me={me} current={account} onPick={(id) => { choose(id); setAccountOpen(false); }} onClose={() => setAccountOpen(false)} />}
    {filmItem && <FilmSheet item={filmItem} now={week.now} onClose={() => setFilmItem(null)} onRecord={() => film('record')} onUpload={() => film('upload')}
      onSkip={owner && filmItem.stage === 'needs' ? () => { const id = filmItem.id; setFilmItem(null); void api.mentorSkip(id).then(() => { onToast('Skipped'); void week.reload(); }, (err) => onToast(errorText(err))); } : undefined}
      onWrite={() => { const id = filmItem.id; setFilmItem(null); void api.mentorWrite(id).then(() => {
        onToast('Writing your script. It is ready in about 2 minutes.'); void week.reload();
        for (const wait of [60_000, 120_000, 180_000, 300_000]) window.setTimeout(() => void week.reload(), wait);
      }, (err) => onToast(errorText(err))); }}
      onAi={week.data?.aiFace ? () => { const id = filmItem.id; void api.mentorAi(id).then((r) => { setFilmItem(null); window.location.assign(r.url); }, (err) => onToast(errorText(err))); } : undefined} />}
    {readyItem && <ReadySheet item={readyItem} slots={week.data?.slots ?? []} now={week.now} onClose={() => setReadyItem(null)} onToast={onToast}
      onDone={() => { setReadyItem(null); void week.reload(); }} />}
    {toast && <Toast text={toast} className={stepPage ? 'is-above-bar' : undefined} />}
  </>;

  const legacy = route === 'reel' && reelId ? <ReelScreen id={reelId} me={me} onToast={onToast} onChanged={onChanged} reel={reel} /> : oldPage;
  if (!page) return <><div className="pr">{legacy}</div><div className="prx">{chrome}</div></>;
  return <div className="prx prx-page"><main className="ui-page" inert={sheetOpen}>{page}</main>{chrome}</div>;
}

/** Switch account (B5, owner only): every account, with what needs the owner there. */
function AccountSheet({ me, current, onPick, onClose }: { me: Me | null; current: string; onPick: (id: string) => void; onClose: () => void }) {
  // Only counts per account, asked for when the sheet opens.
  const [counts, setCounts] = useState<Record<string, { reels: number; needs: number; turn: number; problem: number }> | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { void api.reelAccounts().then((r) => setCounts(r.accounts)).catch((err) => setError(errorText(err))); }, []);
  return <Sheet title="Switch account" badge={<Pill status="owner" />} onClose={onClose}
    footer={<Button href="/?view=console#overview" iconAfter="chevron">Add or manage accounts in Console</Button>}>
    <List>{(me?.workspaces ?? []).map((w) => {
      const entry = counts?.[w.id]; const needs = entry?.needs ?? 0;
      const handle = w.instagram ? `@${w.instagram}` : 'Instagram not connected';
      const sub = !counts ? handle : !entry?.reels ? 'No reels yet' : `${handle}${needs ? ` · ${needs} need${needs === 1 ? 's' : ''} you` : ''}`;
      return <Row key={w.id} lead={<Avatar name={w.name} />} title={w.name} sub={sub} current={w.id === current} chevron={false} onClick={() => onPick(w.id)}
        pill={entry?.problem ? <Pill status="problem" /> : entry?.turn ? <Pill status="turn" /> : undefined} />;
    })}</List>
    {error && <p className="ui-sheet-help">{error}</p>}
  </Sheet>;
}
