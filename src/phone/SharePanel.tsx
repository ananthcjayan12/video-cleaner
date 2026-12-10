import React, { useEffect, useState } from 'react';
import { api, connectInstagram, connectYouTube, type InstagramState, type InstagramTrial, type Me, type SocialReel, type YouTubePrivacy, type YouTubeQuota, type YouTubeState } from '../api';

/**
 * "Post it" on a finished reel (owner, 2026-12-10): pick Instagram, YouTube or both, one time, then Schedule or Post now.
 * Each platform is its own PostPilot post, so one waiting or failing never holds up the other. Below it, how each post
 * is doing, with its numbers once it is up.
 */
export const IgIcon = ({ small }: { small?: boolean }) => <span className={`pr-ig${small ? ' sm' : ''}`} aria-hidden="true" />;
export const YtIcon = ({ small }: { small?: boolean }) => <span className={`pr-yt${small ? ' sm' : ''}`} aria-hidden="true" />;

/** 8400 → "8.4k", 1250000 → "1.3M". */
export function compact(n?: number | null) {
  if (n === undefined || n === null || !Number.isFinite(n)) return '–';
  if (n < 1000) return String(Math.round(n));
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, '')}k`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
}
export const when = (iso?: string) => iso ? new Date(iso).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
export const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
/** Tomorrow 7 pm local: a good default slot for clinic reels. */
const defaultSlot = () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(19, 0, 0, 0); return localInput(d); };
const ACTIVE = ['uploading', 'scheduled', 'publishing', 'published', 'partial'];
const MOVING = ['uploading', 'publishing', 'scheduled'];
const NO_YOUTUBE: YouTubeState = { channel: null, configured: false, post: null, quota: null, defaultTitle: '' };
const errorText = (error: unknown) => error instanceof Error ? error.message : String(error);

/** "YouTube today: 4 of 6 uploads left" (the Google project's limit, shared by every account). */
export function QuotaLine({ quota }: { quota: YouTubeQuota | null }) {
  if (!quota) return null;
  const reset = new Date(quota.resetsAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  return <p className={`pr-quota${quota.uploadsLeft ? '' : ' out'}`}><YtIcon small />{quota.uploadsLeft
    ? <>YouTube today: <b>{quota.uploadsLeft} of {quota.uploadsPerDay}</b> uploads left</>
    : <>No YouTube uploads left today. It goes out by itself after {reset}.</>}</p>;
}

export function SharePanel({ id, me, workspaceId, beforePost, onToast, onPosted }: { id: string; me: Me | null; workspaceId?: string; beforePost: () => Promise<void>; onToast: (text: string) => void; onPosted: () => void }) {
  const [ig, setIg] = useState<InstagramState | null>(null);
  const [yt, setYt] = useState<YouTubeState | null>(null);
  const [numbers, setNumbers] = useState<SocialReel | null>(null);
  const [slot, setSlot] = useState(defaultSlot);
  const [trial, setTrial] = useState<InstagramTrial | ''>('');
  const [title, setTitle] = useState('');
  const [privacy, setPrivacy] = useState<YouTubePrivacy>('public');
  const [wantIg, setWantIg] = useState(true);
  const [wantYt, setWantYt] = useState(true);
  const [busy, setBusy] = useState('');
  const [moving, setMoving] = useState<'' | 'instagram' | 'youtube'>('');
  const [moveSlot, setMoveSlot] = useState('');

  const load = () => Promise.all([
    api.instagram(id).then((s) => { setIg(s); return s; }).catch(() => null),
    // If YouTube can't be read, Instagram still shows (a failed YouTube call once hid the whole card).
    api.youtube(id).then((s) => { setYt(s); return s; }).catch(() => { setYt((s) => s ?? NO_YOUTUBE); return null; }),
  ]);
  useEffect(() => {
    let cancelled = false;
    void load().then(([i, y]) => { if (cancelled) return; setTrial(i?.post?.trial ?? ''); setTitle(y?.post?.title ?? y?.defaultTitle ?? ''); if (y?.post?.privacy) setPrivacy(y.post.privacy); });
    return () => { cancelled = true; };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const igStatus = ig?.post?.status; const ytStatus = yt?.post?.status;
  // Follow uploads and posting closely; scheduled posts now and then.
  useEffect(() => {
    const moving = [igStatus, ytStatus].filter((s) => Boolean(s && MOVING.includes(s)));
    if (!moving.length) return;
    const fast = moving.some((s) => s !== 'scheduled');
    const timer = window.setInterval(() => void load().then(([i, y]) => {
      if (i?.post?.status === 'published' && igStatus !== 'published') { onToast(`Posted to @${i.post.account}`); onPosted(); }
      if (y?.post?.status === 'published' && ytStatus !== 'published') { onToast(`Posted to ${y.post.channelTitle} on YouTube`); onPosted(); }
    }), fast ? 4_000 : 60_000);
    return () => window.clearInterval(timer);
  }, [id, igStatus, ytStatus]); // eslint-disable-line react-hooks/exhaustive-deps
  // Numbers once something is up (Instagram insights and YouTube stats through PostPilot).
  useEffect(() => {
    if (igStatus !== 'published' && ytStatus !== 'published') return;
    let cancelled = false;
    void api.social(workspaceId).then((dash) => { if (!cancelled) setNumbers(dash.reels.find((reel) => reel.id === id) ?? null); }).catch(() => undefined);
    return () => { cancelled = true; };
  }, [id, igStatus, ytStatus, workspaceId]);

  if (!ig || !yt) return null;
  const admin = me?.role === 'admin';
  if (!ig.configured) return admin ? <p className="pr-info">To post reels on Instagram and YouTube, connect PostPilot in the owner console → AI engines.</p> : null;
  const igOpen = Boolean(ig.channel) && !(igStatus && ACTIVE.includes(igStatus));
  const ytOpen = Boolean(yt.channel) && !(ytStatus && ACTIVE.includes(ytStatus));
  const pickIg = igOpen && wantIg; const pickYt = ytOpen && wantYt;

  const connect = (platform: 'instagram' | 'youtube') => {
    setBusy(`connect-${platform}`);
    void (platform === 'instagram' ? connectInstagram({ projectId: id }) : connectYouTube({ projectId: id })).catch((error) => { setBusy(''); onToast(errorText(error)); });
  };
  async function send(now: boolean, only?: 'instagram' | 'youtube', at?: string) {
    const doIg = only ? only === 'instagram' : pickIg; const doYt = only ? only === 'youtube' : pickYt;
    if (!doIg && !doYt) return;
    const time = at ?? slot;
    const body = now ? { now: true as const } : { when: new Date(time).toISOString() };
    setBusy(now ? 'now' : 'schedule');
    await beforePost().catch(() => undefined);
    const done: string[] = []; const failed: string[] = [];
    if (doIg) {
      try { const result = await api.postToInstagram(id, { ...body, ...(trial ? { trial } : {}) }); setIg((s) => s && { ...s, post: result.post }); done.push('Instagram'); }
      catch (error) { failed.push(`Instagram: ${errorText(error)}`); }
    }
    if (doYt) {
      try { const result = await api.postToYouTube(id, { ...body, title, privacy }); setYt((s) => s && { ...s, post: result.post }); done.push('YouTube'); }
      catch (error) { failed.push(`YouTube: ${errorText(error)}`); }
    }
    setBusy(''); setMoving('');
    if (failed.length) onToast(failed.join(' · '));
    else onToast(`${now ? 'Sending to' : `Scheduled for ${when(new Date(time).toISOString())} on`} ${done.join(' and ')}`);
  }
  async function cancel(platform: 'instagram' | 'youtube') {
    setBusy(`cancel-${platform}`);
    try {
      if (platform === 'instagram') { const r = await api.cancelInstagram(id); setIg((s) => s && { ...s, post: r.post }); }
      else { const r = await api.cancelYouTube(id); setYt((s) => s && { ...s, post: r.post }); }
      onToast('Schedule cancelled');
    } catch (error) { onToast(errorText(error)); }
    finally { setBusy(''); }
  }

  const tile = (platform: 'instagram' | 'youtube') => {
    const isIg = platform === 'instagram';
    const channel = isIg ? (ig.channel ? `@${ig.channel}` : '') : yt.channel?.title ?? '';
    const open = isIg ? igOpen : ytOpen; const on = isIg ? pickIg : pickYt;
    const status = isIg ? igStatus : ytStatus;
    if (!channel) return (
      <button type="button" className="pr-opt" disabled={Boolean(busy)} onClick={() => connect(platform)}>
        <span className="h">{isIg ? <IgIcon /> : <YtIcon />}{isIg ? 'Instagram' : 'YouTube'}</span>
        <small className="go">{busy === `connect-${platform}` ? 'Opening…' : `Connect ${isIg ? 'Instagram' : 'YouTube'}`}</small>
      </button>
    );
    return (
      <button type="button" className={`pr-opt${on ? ' on' : ''}`} aria-pressed={on} disabled={!open || Boolean(busy)} onClick={() => (isIg ? setWantIg(!wantIg) : setWantYt(!wantYt))}>
        {on && <span className="tick" aria-hidden="true">✓</span>}
        <span className="h">{isIg ? <IgIcon /> : <YtIcon />}{isIg ? 'Instagram' : 'YouTube'}</span>
        <small>{channel} · {isIg ? 'Reel' : 'Short'}</small>
        {!open && <small className="done">{status === 'published' ? 'Posted' : status === 'scheduled' ? 'Scheduled' : 'Sending'}</small>}
      </button>
    );
  };

  const anyOpen = igOpen || ytOpen;
  const both = pickIg && pickYt;
  const rows = [
    ig.post && ig.post.status !== 'draft' && ig.post.status !== 'cancelled' ? 'instagram' : null,
    yt.post && yt.post.status !== 'draft' && yt.post.status !== 'cancelled' ? 'youtube' : null,
  ].filter((row): row is 'instagram' | 'youtube' => Boolean(row));

  return (
    <>
      {(anyOpen || !ig.channel || (yt.configured && !yt.channel)) && (
        <div className="pr-card pr-postit">
          <span className="pr-label">Post it</span>
          <div className="pr-pick">{tile('instagram')}{yt.configured && tile('youtube')}</div>
          {(pickIg || pickYt) && <>
            <label className="pr-sub" htmlFor={`post-when-${id}`}>When</label>
            <input id={`post-when-${id}`} className="pr-input" type="datetime-local" value={slot} min={localInput(new Date(Date.now() + 5 * 60000))} onChange={(e) => setSlot(e.target.value)} disabled={Boolean(busy)} />
            {pickIg && <>
              <label className="pr-sub" htmlFor={`post-trial-${id}`}><IgIcon small />Who sees it first</label>
              <select id={`post-trial-${id}`} className="pr-input" value={trial} onChange={(e) => setTrial(e.target.value as InstagramTrial | '')} disabled={Boolean(busy)}>
                <option value="">Everyone (normal reel)</option>
                <option value="performance">Trial reel: non-followers first, Instagram shares it if it does well</option>
                <option value="manual">Trial reel: non-followers first, I share it from the app</option>
              </select>
            </>}
            {pickYt && <>
              <label className="pr-sub" htmlFor={`post-title-${id}`}><YtIcon small />YouTube title<span className="count">{title.length}/100</span></label>
              <input id={`post-title-${id}`} className="pr-input" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} disabled={Boolean(busy)} />
              <span className="pr-sub"><YtIcon small />Who can watch</span>
              <div className="pr-seg" role="radiogroup" aria-label="Who can watch on YouTube">
                {(['public', 'unlisted'] as const).map((value) => <button key={value} type="button" role="radio" aria-checked={privacy === value} className={privacy === value ? 'on' : ''} onClick={() => setPrivacy(value)} disabled={Boolean(busy)}>{value === 'public' ? 'Public' : 'Unlisted'}</button>)}
              </div>
              <QuotaLine quota={yt.quota} />
            </>}
            <div className="pr-postbtns">
              <button type="button" className="pr-btn primary" disabled={Boolean(busy) || !slot} onClick={() => void send(false)}>{busy === 'schedule' ? 'Sending…' : both ? 'Schedule both' : 'Schedule'}</button>
              <button type="button" className="pr-btn" disabled={Boolean(busy)} onClick={() => { if (window.confirm(`Post this reel ${both ? 'to Instagram and YouTube' : pickIg ? `to @${ig.channel}` : `to ${yt.channel?.title} on YouTube`} now?`)) void send(true); }}>{busy === 'now' ? 'Sending…' : 'Post now'}</button>
            </div>
            <small className="pr-note">Caption, hashtags and cover come from this reel. It posts by itself; you can close the app.</small>
          </>}
        </div>
      )}
      {rows.length > 0 && (
        <div className="pr-card pr-platforms">
          {rows.map((platform) => {
            const isIg = platform === 'instagram';
            const post = isIg ? ig.post! : yt.post!;
            const stats = isIg ? numbers?.instagram : numbers?.youtube;
            const name = isIg ? 'Instagram' : 'YouTube';
            const waiting = !isIg && yt.post?.waitingForQuota;
            return (
              <div key={platform} className="pr-platrow">
                {isIg ? <IgIcon /> : <YtIcon />}
                <div className="x">
                  {post.status === 'published' && <><b>On {name}{stats?.views !== undefined ? ` · ${compact(stats.views)} views` : ''}</b>
                    <span>{[stats?.likes !== undefined && `${compact(stats.likes)} likes`, stats?.comments !== undefined && `${compact(stats.comments)} comments`, stats?.shares !== undefined && `${compact(stats.shares)} shares`].filter(Boolean).join(' · ') || (isIg ? `@${ig.post!.account}` : yt.post!.channelTitle)}{post.url ? <> · <a href={post.url} target="_blank" rel="noreferrer">Open</a></> : null}</span>
                    {isIg && ig.post?.trial && <span>{ig.post.trial === 'manual' ? 'Trial reel: share it to your followers from the Instagram app when you are happy with it.' : 'Trial reel: Instagram shares it to your followers if it does well.'}</span>}</>}
                  {post.status === 'scheduled' && <><b>{waiting ? 'Waiting for YouTube’s daily limit' : `Scheduled for ${when(post.scheduledFor)}`}</b>
                    <span>{waiting ? `Goes out by itself ${when(post.scheduledFor)}.` : `${isIg ? `@${ig.post!.account}${ig.post?.trial ? ' · trial reel' : ''}` : `${yt.post!.channelTitle} · ${yt.post!.privacy === 'unlisted' ? 'unlisted' : 'public'}`}`}</span></>}
                  {post.status === 'uploading' && <><b>Sending to {name}…</b><span>This can take a minute.</span></>}
                  {post.status === 'publishing' && <><b>Posting to {name} now…</b></>}
                  {(post.status === 'failed' || post.status === 'partial') && <><b className="bad">{name} didn’t take it</b><span>{post.error || 'Try again.'}</span></>}
                  {moving === platform && <div className="pr-move">
                    <input className="pr-input" type="datetime-local" value={moveSlot} min={localInput(new Date(Date.now() + 5 * 60000))} onChange={(e) => setMoveSlot(e.target.value)} disabled={Boolean(busy)} />
                    <button type="button" className="pr-btn small primary" disabled={Boolean(busy) || !moveSlot} onClick={() => void send(false, platform, moveSlot)}>Save</button>
                  </div>}
                </div>
                {post.status === 'published' && <span className="pr-pill ready">Posted</span>}
                {post.status === 'scheduled' && moving !== platform && <div className="acts">
                  <button type="button" className="pr-btn small" disabled={Boolean(busy)} onClick={() => { setMoveSlot(localInput(new Date(post.scheduledFor ?? Date.now() + 3600000))); setMoving(platform); }}>Change</button>
                  <button type="button" className="pr-btn small" disabled={Boolean(busy)} onClick={() => void cancel(platform)}>Cancel</button>
                </div>}
                {(post.status === 'failed' || post.status === 'partial') && <button type="button" className="pr-btn small" disabled={Boolean(busy)} onClick={() => { if (window.confirm(`Post it to ${name} now?`)) void send(true, platform); }}>Retry</button>}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
