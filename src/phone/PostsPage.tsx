import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api, connectInstagram, connectYouTube, type Me, type SocialDashboard, type SocialReel } from '../api';
import { go } from './PhoneApp';
import { compact, IgIcon, QuotaLine, YtIcon } from './SharePanel';

/**
 * Posts tab (owner, 2026-12-10): one account's Instagram and YouTube at a glance. Accounts and followers, views per
 * day, what needs attention, what goes out next, and every posted reel with its numbers. The owner can switch account.
 */
export type Range = 7 | 30 | 0;
const DAY = 86_400_000;
const isoDay = (t: number) => new Date(t).toISOString().slice(0, 10);
const errorText = (error: unknown) => error instanceof Error ? error.message : String(error);

/** "Today · 7:00 pm", "Tomorrow · 9:30 am", "Fri 12 Dec · 6:30 pm". */
export function slotText(iso?: string) {
  if (!iso) return '';
  const date = new Date(iso); const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = Math.floor((new Date(date).setHours(0, 0, 0, 0) - today.getTime()) / DAY);
  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const day = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  return `${day} · ${time}`;
}
/** "TODAY · 7:00 PM", "TOMORROW · 9:30 AM", "FRI 12 DEC · 6:30 PM". */
const slotLabel = (iso?: string) => slotText(iso).toUpperCase();
export const shortDate = (iso?: string) => iso ? new Date(iso).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }) : '';
export const firstSlot = (reel: SocialReel) => [reel.instagram, reel.youtube].filter((p) => p?.status === 'scheduled').map((p) => p!.scheduledFor ?? '').sort()[0] ?? '';
export const postedAt = (reel: SocialReel) => [reel.instagram?.postedAt, reel.youtube?.postedAt].filter(Boolean).sort().reverse()[0] ?? '';
export const failed = (p?: { status: string }) => p?.status === 'failed' || p?.status === 'partial';

/** Bars for the chosen range: daily for 7 and 30 days, weekly for all time (up to half a year). */
export function buckets(days: SocialDashboard['days'], range: Range) {
  const map = new Map(days.map((d) => [d.day, d]));
  const today = Date.now();
  if (range) {
    return Array.from({ length: range }, (_, i) => {
      const t = today - (range - 1 - i) * DAY; const row = map.get(isoDay(t));
      return { label: range === 7 ? new Date(t).toLocaleDateString(undefined, { weekday: 'short' }) : String(new Date(t).getDate()), ig: row?.instagram ?? 0, yt: row?.youtube ?? 0 };
    });
  }
  const first = days[0]?.day ? Date.parse(`${days[0].day}T00:00:00Z`) : today;
  const weeks = Math.min(26, Math.max(1, Math.ceil((today - first) / (7 * DAY))));
  return Array.from({ length: weeks }, (_, i) => {
    const end = today - (weeks - 1 - i) * 7 * DAY; let ig = 0; let yt = 0;
    for (let d = 0; d < 7; d += 1) { const row = map.get(isoDay(end - d * DAY)); ig += row?.instagram ?? 0; yt += row?.youtube ?? 0; }
    return { label: new Date(end).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), ig, yt };
  });
}
/** Views in the range and in the range before it (for the ▲ change), from the daily numbers. */
export function totals(days: SocialDashboard['days'], range: Range) {
  const since = range ? isoDay(Date.now() - (range - 1) * DAY) : '';
  const before = range ? isoDay(Date.now() - (2 * range - 1) * DAY) : '';
  let ig = 0; let yt = 0; let previous = 0; let previousKnown = false;
  for (const d of days) {
    const sum = (d.instagram ?? 0) + (d.youtube ?? 0);
    if (d.day >= since) { ig += d.instagram ?? 0; yt += d.youtube ?? 0; }
    else if (range && d.day >= before) { previous += sum; previousKnown = true; }
  }
  return { ig, yt, total: ig + yt, change: range && previousKnown && previous > 0 ? Math.round(((ig + yt - previous) / previous) * 100) : null };
}

export function PostsPage({ me, onToast }: { me: Me | null; onToast: (text: string) => void }) {
  const accounts = me?.role === 'admin' ? me.workspaces ?? [] : [];
  const [account, setAccount] = useState(() => localStorage.getItem('pr-posts-account') ?? '');
  const [data, setData] = useState<SocialDashboard | null>(null);
  const [error, setError] = useState('');
  const [range, setRange] = useState<Range>(7);
  const [filter, setFilter] = useState<'all' | 'instagram' | 'youtube' | 'failed'>('all');
  const [busy, setBusy] = useState('');
  const load = useCallback(async () => {
    try { setData(await api.social(account || undefined)); setError(''); } catch (err) { setError(errorText(err)); }
  }, [account]);
  useEffect(() => { setData(null); void load(); const timer = window.setInterval(() => void load(), 120_000); return () => window.clearInterval(timer); }, [load]);
  const pick = (id: string) => { localStorage.setItem('pr-posts-account', id); setAccount(id); };

  const reels = data?.reels ?? [];
  const attention = reels.filter((r) => failed(r.instagram) || failed(r.youtube));
  const upNext = reels.filter((r) => firstSlot(r)).sort((a, b) => firstSlot(a).localeCompare(firstSlot(b)));
  const posted = reels.filter((r) => r.instagram?.status === 'published' || r.youtube?.status === 'published' || failed(r.instagram) || failed(r.youtube))
    .filter((r) => filter === 'all' ? (r.instagram?.status === 'published' || r.youtube?.status === 'published')
      : filter === 'failed' ? failed(r.instagram) || failed(r.youtube)
        : r[filter]?.status === 'published')
    .sort((a, b) => postedAt(b).localeCompare(postedAt(a)));
  const bars = useMemo(() => buckets(data?.days ?? [], range), [data, range]);
  const sum = useMemo(() => totals(data?.days ?? [], range), [data, range]);
  const top = Math.max(1, ...bars.map((b) => b.ig + b.yt));
  const since = range ? Date.now() - range * DAY : 0;
  const inRange = reels.filter((r) => postedAt(r) && Date.parse(postedAt(r)) >= since);
  const likes = inRange.reduce((n, r) => n + (r.instagram?.likes ?? 0) + (r.youtube?.likes ?? 0), 0);
  const workspaceId = data?.workspace.id;

  async function retry(reel: SocialReel) {
    const platforms = (['instagram', 'youtube'] as const).filter((p) => failed(reel[p]));
    if (!window.confirm(`Post “${reel.name}” to ${platforms.map((p) => (p === 'instagram' ? 'Instagram' : 'YouTube')).join(' and ')} now?`)) return;
    setBusy(reel.id);
    try {
      for (const p of platforms) {
        if (p === 'instagram') await api.postToInstagram(reel.id, { now: true, ...(reel.instagram?.trial ? { trial: reel.instagram.trial } : {}) });
        else await api.postToYouTube(reel.id, { now: true, title: reel.youtube?.title, privacy: reel.youtube?.privacy });
      }
      onToast('Sending again…'); await load();
    } catch (err) { onToast(errorText(err)); }
    finally { setBusy(''); }
  }
  const connect = (platform: 'instagram' | 'youtube') => {
    setBusy(platform);
    void (platform === 'instagram' ? connectInstagram({ workspaceId }) : connectYouTube({ workspaceId })).catch((err) => { setBusy(''); onToast(errorText(err)); });
  };

  const platformLine = (reel: SocialReel, platform: 'instagram' | 'youtube', upcoming: boolean) => {
    const p = reel[platform]; if (!p) return null;
    const isIg = platform === 'instagram';
    const kind = isIg ? (reel.instagram?.trial ? 'Trial reel' : 'Reel') : 'Short';
    let chip: React.ReactNode = null; let text: React.ReactNode = kind;
    if (p.status === 'published' && !upcoming) text = p.views !== undefined ? <><b>{compact(p.views)}</b> views{p.likes !== undefined ? ` · ${compact(p.likes)} likes` : ''}</>
      : p.likes !== undefined ? <><b>{compact(p.likes)}</b> likes{p.comments !== undefined ? ` · ${compact(p.comments)} comments` : ''}</> : 'Posted · numbers soon';
    else if (p.status === 'scheduled') chip = <span className={`pr-chip2 ${reel.youtube?.waitingForQuota && !isIg ? 'wait' : 'sched'}`}>{reel.youtube?.waitingForQuota && !isIg ? 'Daily limit' : 'Scheduled'}</span>;
    else if (p.status === 'published') chip = <span className="pr-chip2 ok">Posted</span>;
    else if (failed(p)) chip = <span className="pr-chip2 bad">Failed</span>;
    else if (p.status === 'uploading' || p.status === 'publishing') chip = <span className="pr-chip2 sched">Sending</span>;
    else if (p.status === 'cancelled') chip = <span className="pr-chip2">Cancelled</span>;
    return <span className="pl">{isIg ? <IgIcon small /> : <YtIcon small />}{text}{chip}</span>;
  };
  const row = (reel: SocialReel, upcoming: boolean) => (
    <button key={reel.id} type="button" className="pr-postrow" onClick={() => go(`reel-${reel.id}`)}>
      {reel.coverUrl ? <img className="thumb" src={reel.coverUrl} alt="" loading="lazy" /> : <span className="thumb" />}
      <span className="meta">
        {upcoming && <span className="when">{slotLabel(firstSlot(reel))}</span>}
        <span className="t">{reel.name}</span>
        <span className="plats">{platformLine(reel, 'instagram', upcoming)}{platformLine(reel, 'youtube', upcoming)}</span>
        {!upcoming && postedAt(reel) && <span className="note">{shortDate(postedAt(reel))}</span>}
      </span>
      <span className="chev" aria-hidden="true">›</span>
    </button>
  );

  return (
    <div className="pr-page pr-posts">
      <div className="pr-top">
        <h1>Posts</h1>
        {accounts.length > 1 && (
          <label className="pr-who">
            <i aria-hidden="true">{(data?.workspace.name ?? '?').slice(0, 1).toUpperCase()}</i>
            <select value={account || workspaceId || ''} onChange={(e) => pick(e.target.value)} aria-label="Account">
              {accounts.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </label>
        )}
      </div>
      {error && <p className="pr-error">{error}</p>}
      {!data && !error && <p className="muted">Loading…</p>}
      {data && !data.configured && <p className="pr-info">{me?.role === 'admin' ? 'Connect PostPilot in the owner console → AI engines to post and see numbers here.' : 'Posting is not set up yet.'}</p>}
      {data && data.configured && <>
        <div className="pr-channels">
          {data.instagram ? (
            <div className="pr-card pr-ch">
              <span className="h"><IgIcon />@{data.instagram.handle}</span>
              <b>{compact(data.instagram.followers)}</b>
              <small>followers{data.instagram.followers !== undefined && data.instagram.followersWeekAgo !== undefined ? ` · ${data.instagram.followers - data.instagram.followersWeekAgo >= 0 ? '+' : ''}${data.instagram.followers - data.instagram.followersWeekAgo} this week` : ''}</small>
              {data.instagram.needsReconnect
                ? <button type="button" className="pr-btn text reconnect" disabled={Boolean(busy)} onClick={() => connect('instagram')}>{busy === 'instagram' ? 'Opening…' : 'Reconnect to see views'}</button>
                : <span className="ok">Connected</span>}
            </div>
          ) : (
            <button type="button" className="pr-card pr-ch connect" disabled={Boolean(busy)} onClick={() => connect('instagram')}><span className="h"><IgIcon />Instagram</span><small>Post reels and see their numbers</small><span className="go">{busy === 'instagram' ? 'Opening…' : 'Connect'}</span></button>
          )}
          {data.youtube ? (
            <div className="pr-card pr-ch">
              <span className="h"><YtIcon />{data.youtube.title}</span>
              <b>{compact(data.youtube.subscribers)}</b>
              <small>subscribers{typeof data.youtube.subscribers === 'number' && typeof data.youtube.subscribersWeekAgo === 'number' ? ` · ${data.youtube.subscribers - data.youtube.subscribersWeekAgo >= 0 ? '+' : ''}${data.youtube.subscribers - data.youtube.subscribersWeekAgo} this week` : ''}</small>
              <span className="ok">Connected</span>
            </div>
          ) : (
            <button type="button" className="pr-card pr-ch connect" disabled={Boolean(busy)} onClick={() => connect('youtube')}><span className="h"><YtIcon />YouTube</span><small>Post every reel as a Short too</small><span className="go">{busy === 'youtube' ? 'Opening…' : 'Connect'}</span></button>
          )}
        </div>
        {data.youtube && <QuotaLine quota={data.quota} />}

        <div className="pr-seg" role="radiogroup" aria-label="Time range">
          {([[7, '7 days'], [30, '30 days'], [0, 'All time']] as const).map(([value, label]) => <button key={value} type="button" role="radio" aria-checked={range === value} className={range === value ? 'on' : ''} onClick={() => setRange(value)}>{label}</button>)}
        </div>

        <div className="pr-card pr-hero">
          <span className="pr-label">Views</span>
          <div className="num"><b>{data.days.length ? compact(sum.total) : '–'}</b>{sum.change !== null && <span className={`delta${sum.change < 0 ? ' down' : ''}`}>{sum.change < 0 ? '▼' : '▲'} {Math.abs(sum.change)}%</span>}{sum.change !== null && <small>vs the {range} days before</small>}</div>
          {data.days.length ? <>
            <div className={`bars${bars.length > 10 ? ' thin' : ''}`} aria-hidden="true">
              {bars.map((b, i) => <div key={i} title={`${b.label}: ${b.ig + b.yt}`}><i className="yt" style={{ height: `${(b.yt / top) * 100}%` }} /><i className="ig" style={{ height: `${(b.ig / top) * 100}%` }} /></div>)}
            </div>
            <div className="days" aria-hidden="true">{bars.map((b, i) => <span key={i}>{bars.length <= 10 || i % Math.ceil(bars.length / 6) === 0 ? b.label : ''}</span>)}</div>
          </> : <small className="muted">Views per day show here a day after the accounts are connected.</small>}
          <div className="legend">{data.instagram && <span><i className="ig" />Instagram {compact(sum.ig)}</span>}{data.youtube && <span><i className="yt" />YouTube {compact(sum.yt)}</span>}</div>
          <div className="stats">
            <div><b>{inRange.length}</b><small>Posted</small></div>
            <div><b>{upNext.length}</b><small>Scheduled</small></div>
            <div><b>{compact(likes)}</b><small>Likes</small></div>
          </div>
        </div>
        {data.errors.map((text) => <p key={text} className="pr-error small">{text}</p>)}

        {attention.map((reel) => (
          <div key={reel.id} className="pr-alert">
            {failed(reel.youtube) && !failed(reel.instagram) ? <YtIcon /> : <IgIcon />}
            <p><b>{failed(reel.instagram) && failed(reel.youtube) ? 'Instagram and YouTube didn’t take it' : failed(reel.youtube) ? 'YouTube didn’t take a reel' : 'Instagram didn’t take a reel'}</b>“{reel.name}”</p>
            <button type="button" className="pr-btn small danger-fill" disabled={busy === reel.id} onClick={() => void retry(reel)}>{busy === reel.id ? '…' : 'Retry'}</button>
          </div>
        ))}

        {upNext.length > 0 && <>
          <div className="pr-sechead"><span className="pr-label">Up next</span></div>
          <div className="pr-card pr-list">{upNext.map((reel) => row(reel, true))}</div>
        </>}

        <div className="pr-sechead"><span className="pr-label">Posted</span></div>
        <div className="pr-chips" role="tablist">
          {([['all', 'All'], ['instagram', 'Instagram'], ['youtube', 'YouTube'], ['failed', 'Failed']] as const).map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={filter === id} className={`pr-chip${filter === id ? ' on' : ''}`} onClick={() => setFilter(id)}>{label}</button>)}
        </div>
        {posted.length ? <div className="pr-card pr-list">{posted.map((reel) => row(reel, false))}</div>
          : <p className="muted pr-empty">{filter === 'failed' ? 'Nothing failed.' : 'Nothing posted yet. Open a finished reel and tap Schedule.'}</p>}
      </>}
    </div>
  );
}
