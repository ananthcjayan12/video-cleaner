import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, connectInstagram, connectYouTube, type Me, type SocialDashboard, type SocialReel } from '../../api';
import { compact } from '../SharePanel';
import { buckets, failed, firstSlot, postedAt, shortDate, slotText, totals, type Range } from '../PostsPage';
import { Button, Chips, Confirm, Empty, IconTile, List, LoadMore, Media, Notice, Pill, Row, Section, Seg, TopBar } from '../ui/blocks';
import { IgGlyph, YtGlyph } from '../ui/icons';
import { errorText, Loading } from './shared';

/**
 * Posts (E2), and E3 when nothing is connected: the same data and actions as the old Posts tab (PostsPage), built from
 * the kit. Its number helpers are shared, not copied.
 */
type Props = { me: Me | null; account: string; accountButton: React.ReactNode; onToast: (text: string) => void };
const DAY = 86_400_000;
const PAGE = 20;
const big = (n?: number | null) => n === undefined || n === null ? '–' : n < 100_000 ? n.toLocaleString() : compact(n);
const change = (now?: number | null, before?: number | null) => typeof now === 'number' && typeof before === 'number' ? `${now - before >= 0 ? '+' : ''}${now - before} this week` : '';

export function PostsV2({ me, account, accountButton, onToast }: Props) {
  const owner = me?.role === 'admin';
  const [data, setData] = useState<SocialDashboard | null>(null);
  const [error, setError] = useState('');
  const [range, setRange] = useState<Range>(7);
  const [filter, setFilter] = useState<'all' | 'instagram' | 'youtube' | 'failed'>('all');
  const [busy, setBusy] = useState('');
  const [asking, setAsking] = useState<SocialReel | null>(null);
  // Posted reels show 20 at a time; more appear as you scroll (the numbers come in one answer from the posting service).
  const [shownCount, setShown] = useState(PAGE);
  useEffect(() => { setShown(PAGE); }, [account, filter]);
  // Only the answer for the account on screen counts (a slow answer for the previous account is dropped).
  const shown = useRef(account); shown.current = account;
  const load = useCallback(async () => {
    const asked = account;
    try { const next = await api.social(owner ? asked : undefined); if (shown.current === asked) { setData(next); setError(''); } }
    catch (err) { if (shown.current === asked) setError(errorText(err)); }
  }, [account, owner]);
  useEffect(() => { setData(null); void load(); const timer = window.setInterval(() => void load(), 120_000); return () => window.clearInterval(timer); }, [load]);

  const reels = data?.reels ?? [];
  const attention = reels.filter((r) => failed(r.instagram) || failed(r.youtube));
  const upNext = reels.filter((r) => firstSlot(r)).sort((a, b) => firstSlot(a).localeCompare(firstSlot(b)));
  const posted = reels.filter((r) => filter === 'all' ? (r.instagram?.status === 'published' || r.youtube?.status === 'published')
    : filter === 'failed' ? failed(r.instagram) || failed(r.youtube) : r[filter]?.status === 'published')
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
    setBusy('Sending…');
    try {
      for (const p of platforms) {
        if (p === 'instagram') await api.postToInstagram(reel.id, { now: true, ...(reel.instagram?.trial ? { trial: reel.instagram.trial } : {}) });
        else await api.postToYouTube(reel.id, { now: true, title: reel.youtube?.title, privacy: reel.youtube?.privacy });
      }
      onToast('Sending again…'); setAsking(null); await load();
    } catch (err) { onToast(errorText(err)); }
    finally { setBusy(''); }
  }
  const connect = (platform: 'instagram' | 'youtube') => {
    setBusy(platform);
    void (platform === 'instagram' ? connectInstagram({ workspaceId }) : connectYouTube({ workspaceId })).catch((err) => { setBusy(''); onToast(errorText(err)); });
  };
  const platformsOf = (asking: SocialReel) => (['instagram', 'youtube'] as const).filter((p) => failed(asking[p])).map((p) => (p === 'instagram' ? 'Instagram' : 'YouTube')).join(' and ');

  const glyphs = (reel: SocialReel, status?: string) => <>
    {reel.instagram && (!status || reel.instagram.status === status) && <IgGlyph />}
    {reel.youtube && (!status || reel.youtube.status === status) && <YtGlyph />}
  </>;
  const numbers = (reel: SocialReel) => {
    const views = (reel.instagram?.views ?? 0) + (reel.youtube?.views ?? 0);
    const anyViews = reel.instagram?.views !== undefined || reel.youtube?.views !== undefined;
    const likeCount = (reel.instagram?.likes ?? 0) + (reel.youtube?.likes ?? 0);
    if (anyViews) return `${compact(views)} views`;
    if (reel.instagram?.likes !== undefined || reel.youtube?.likes !== undefined) return `${compact(likeCount)} likes`;
    return 'Numbers soon';
  };

  const header = <TopBar className="is-account"><h1>Posts</h1>{accountButton}</TopBar>;
  if (error && !data) return <>{header}<div className="ui-content ui-frame-tab"><Notice tone="error">{error}</Notice></div></>;
  if (!data) return <>{header}<div className="ui-content ui-frame-tab"><Loading /></div></>;
  if (!data.configured) {
    return <>{header}<div className="ui-content ui-frame-tab">
      <Notice>{owner ? 'Connect PostPilot in the owner console → AI engines to post and see numbers here.' : 'Posting is not set up yet.'}</Notice>
    </div></>;
  }
  if (!data.instagram && !data.youtube) {
    return <>{header}<div className="ui-content ui-frame-tab">
      <Empty className="ui-list" icon="chart" title="See how your reels do" text="Connect Instagram and your reels post by themselves. Views, likes and followers show here.">
        <Button kind="primary" block disabled={Boolean(busy)} onClick={() => connect('instagram')}>{busy === 'instagram' ? 'Opening…' : 'Connect Instagram'}</Button>
        <Button disabled={Boolean(busy)} onClick={() => connect('youtube')}>{busy === 'youtube' ? 'Opening…' : 'Connect YouTube too (optional)'}</Button>
      </Empty>
      <Section title="HOW IT WORKS">
        <List>
          <Row lead={<IconTile>1</IconTile>} title="Make a reel" />
          <Row lead={<IconTile>2</IconTile>} title="Tap Post it and pick a time" />
          <Row lead={<IconTile>3</IconTile>} title="Numbers show here the next day" />
        </List>
      </Section>
    </div></>;
  }

  const many = bars.length > 10;
  return <>
    {header}
    <div className="ui-content ui-frame-tab ui-frame-density">
      <div className="ui-channel-grid">
        {data.instagram ? <div className="ui-channel ui-list">
          <header><IgGlyph /><strong>@{data.instagram.handle}</strong></header>
          <strong>{big(data.instagram.followers)}</strong>
          <p>Followers {change(data.instagram.followers, data.instagram.followersWeekAgo) && <em>{change(data.instagram.followers, data.instagram.followersWeekAgo)}</em>}</p>
          {data.instagram.needsReconnect ? <p><Button small disabled={Boolean(busy)} onClick={() => connect('instagram')}>{busy === 'instagram' ? 'Opening…' : 'Reconnect to see views'}</Button></p> : <p>Connected</p>}
        </div> : <div className="ui-channel ui-list">
          <header><IgGlyph /><strong>Instagram</strong></header>
          <Button kind="secondary" small disabled={Boolean(busy)} onClick={() => connect('instagram')}>{busy === 'instagram' ? 'Opening…' : 'Connect'}</Button>
          <p>Post reels and see their numbers</p>
        </div>}
        {data.youtube ? <div className="ui-channel ui-list">
          <header><YtGlyph /><strong>{data.youtube.title}</strong></header>
          <strong>{big(data.youtube.subscribers)}</strong>
          <p>Subscribers {change(data.youtube.subscribers, data.youtube.subscribersWeekAgo) && <em>{change(data.youtube.subscribers, data.youtube.subscribersWeekAgo)}</em>}</p>
          <p>Connected</p>
        </div> : <div className="ui-channel ui-list">
          <header><YtGlyph /><strong>YouTube</strong></header>
          <Button kind="secondary" small disabled={Boolean(busy)} onClick={() => connect('youtube')}>{busy === 'youtube' ? 'Opening…' : 'Connect'}</Button>
          <p>Post every reel as a Short too</p>
        </div>}
      </div>
      {data.youtube && data.quota && <p className="ui-page-note is-left">{data.quota.uploadsLeft
        ? `YouTube today: ${data.quota.uploadsLeft} of ${data.quota.uploadsPerDay} uploads left`
        : `No YouTube uploads left today. It goes out by itself after ${new Date(data.quota.resetsAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}.`}</p>}

      <Seg label="Time range" value={range} onChange={setRange} items={[{ id: 7, label: '7 days' }, { id: 30, label: '30 days' }, { id: 0, label: 'All time' }]} />

      <div className="ui-stat ui-list ui-stat-compact">
        <span className="ui-label">VIEWS</span>
        <div className="ui-stat-headline"><strong>{data.days.length ? compact(sum.total) : '–'}</strong>
          {sum.change !== null && <em style={sum.change < 0 ? { color: 'var(--red)' } : undefined}>{sum.change < 0 ? '▼' : '▲'} {Math.abs(sum.change)}% vs the {range} days before</em>}</div>
        {data.days.length ? <div className="ui-stat-chart" aria-label={`Views per ${range ? 'day' : 'week'}`} style={{ gridTemplateColumns: `repeat(${bars.length}, 1fr)`, gap: many ? 2 : undefined }}>
          {bars.map((b, i) => <span key={i} title={`${b.label}: ${b.ig + b.yt}`} style={{ ['--h' as string]: `${(b.ig / top) * 100}%`, ['--y' as string]: `${(b.yt / top) * 100}%` }}>{!many || i % Math.ceil(bars.length / 6) === 0 ? b.label : ''}</span>)}
        </div> : <small>Views per day show here a day after the accounts are connected.</small>}
        <small>{data.instagram && <span className="ui-legend-ig">Instagram {compact(sum.ig)}</span>}{data.instagram && data.youtube && ' · '}{data.youtube && <span className="ui-legend-yt">YouTube {compact(sum.yt)}</span>}</small>
        <dl><div><dt>Posted</dt><dd>{inRange.length}</dd></div><div><dt>Scheduled</dt><dd>{upNext.length}</dd></div><div><dt>Likes</dt><dd>{compact(likes)}</dd></div></dl>
      </div>
      {data.errors.map((text) => <Notice key={text} tone="warning">{text}</Notice>)}

      {attention.map((reel) => <Notice key={reel.id} tone="error" inline action={<Button kind="secondary" small disabled={Boolean(busy)} onClick={() => setAsking(reel)}>Retry</Button>}>
        <strong>{failed(reel.instagram) && failed(reel.youtube) ? 'Instagram and YouTube didn’t take' : failed(reel.youtube) ? 'YouTube didn’t take' : 'Instagram didn’t take'} “{reel.name}”</strong>
      </Notice>)}

      {upNext.length > 0 && <Section title="UP NEXT">
        <List className="ui-list-compact-media">{upNext.map((reel) => {
          const waiting = reel.youtube?.waitingForQuota && reel.youtube.status === 'scheduled' && reel.instagram?.status !== 'scheduled';
          return <Row key={reel.id} lead={reel.coverUrl ? <Media src={reel.coverUrl} size="s" /> : <IconTile name="film" />} title={reel.name}
            sub={<>{slotText(firstSlot(reel))} {glyphs(reel, 'scheduled')}</>} href={`#reel-${encodeURIComponent(reel.id)}`} chevron={false}
            trail={<Pill status={waiting ? 'making' : 'scheduled'}>{waiting ? 'Daily limit' : 'Scheduled'}</Pill>} />;
        })}</List>
      </Section>}

      <Section title="POSTED">
        <Chips label="Show" value={filter} onChange={setFilter} items={[{ id: 'all', label: 'All' }, { id: 'instagram', label: 'Instagram' }, { id: 'youtube', label: 'YouTube' }, { id: 'failed', label: 'Failed' }]} />
        {posted.length ? <List>{posted.slice(0, shownCount).map((reel) => <Row key={reel.id} lead={reel.coverUrl ? <Media src={reel.coverUrl} size="s" /> : <IconTile name="film" />} title={reel.name}
          sub={<>{shortDate(postedAt(reel)) || 'Not posted'} {glyphs(reel, filter === 'failed' ? undefined : 'published')}</>} href={`#reel-${encodeURIComponent(reel.id)}`} chevron={false}
          trail={filter === 'failed' ? <Pill status="problem">Didn’t post</Pill> : <small>{numbers(reel)}</small>} />)}</List>
          : null}
        {posted.length > shownCount && <LoadMore loading={false} onMore={() => setShown((n) => n + PAGE)} label={`Show more (${posted.length - shownCount} more)`} />}
        {!posted.length && <p className="ui-page-note">{filter === 'failed' ? 'Nothing failed.' : 'Nothing posted yet. Open a finished reel and tap Schedule.'}</p>}
      </Section>
    </div>
    {asking && <Confirm title="Post it again?" confirm="Post now" busy={busy} cancel="Not now"
      text={`Post “${asking.name}” to ${platformsOf(asking)} now?`} onConfirm={() => void retry(asking)} onCancel={() => setAsking(null)} />}
  </>;
}
