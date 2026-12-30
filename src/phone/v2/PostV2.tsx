import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { api, connectInstagram, connectYouTube, type AutoJob, type InstagramState, type InstagramTrial, type ReelPackage, type SocialReel, type YouTubePrivacy, type YouTubeState } from '../../api';
import { compact, localInput } from '../SharePanel';
import { Button, Chips, IconTile, List, Notice, Pill, Row, Section, Seg, Sheet, Spinner, Toggle, cx } from '../ui/blocks';
import { Icon, IgGlyph, YtGlyph } from '../ui/icons';
import { errorText, go, Loading } from './shared';

/**
 * Posting a finished reel in the new design (D2 Post it, D3 More options, D4 connect, D5 where it goes). The same
 * PostPilot calls as the old "Post it" card (SharePanel): Instagram and YouTube are separate posts, so one waiting or
 * failing never holds up the other. Caption, hashtags and cover come from the reel.
 */
export type Platform = 'instagram' | 'youtube';
const ACTIVE = ['uploading', 'scheduled', 'publishing', 'published', 'partial'];
const MOVING = ['uploading', 'publishing', 'scheduled'];
const NO_INSTAGRAM: InstagramState = { channel: null, configured: false, post: null };
const NO_YOUTUBE: YouTubeState = { channel: null, configured: false, post: null, quota: null, defaultTitle: '' };
const PRIVACY: Record<YouTubePrivacy, string> = { public: 'Public', unlisted: 'Unlisted', private: 'Private' };
const TRIAL = { '': 'Everyone sees it', performance: 'Trial: non-followers first', manual: 'Trial: I decide' } as const;

/** "Today 7:00 pm", "Tomorrow 7:00 pm", "Fri 12 Dec, 7:00 pm". */
export function dayTime(time: Date | string | undefined) {
  if (!time) return '';
  const d = new Date(time); const today = new Date();
  const days = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date(today).setHours(0, 0, 0, 0)) / 86_400_000);
  const at = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  if (days === 0) return `Today ${at}`;
  if (days === 1) return `Tomorrow ${at}`;
  return `${d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}, ${at}`;
}
/** The next 7 pm at least 15 minutes away (the old card's good slot for clinic reels). */
export function bestSlot(now = new Date()) {
  const d = new Date(now); d.setHours(19, 0, 0, 0);
  if (d.getTime() - now.getTime() < 15 * 60_000) d.setDate(d.getDate() + 1);
  return d;
}

/** Instagram and YouTube for one reel: what is connected, what was posted, and the post / cancel calls. */
export type Posting = ReturnType<typeof usePosting>;
export function usePosting(id: string, workspaceId: string | undefined, onToast: (text: string) => void, onPosted: () => void) {
  const [ig, setIg] = useState<InstagramState | null>(null);
  const [yt, setYt] = useState<YouTubeState | null>(null);
  const [numbers, setNumbers] = useState<SocialReel | null>(null);
  const [busy, setBusy] = useState('');
  const tell = useRef({ onToast, onPosted }); tell.current = { onToast, onPosted };
  const load = useCallback(() => Promise.all([
    api.instagram(id).then((s) => { setIg(s); return s; }).catch(() => { setIg((s) => s ?? NO_INSTAGRAM); return null; }),
    // If YouTube can't be read, Instagram still shows (a failed YouTube call once hid the whole card).
    api.youtube(id).then((s) => { setYt(s); return s; }).catch(() => { setYt((s) => s ?? NO_YOUTUBE); return null; }),
  ]), [id]);
  useEffect(() => { setIg(null); setYt(null); setNumbers(null); void load(); }, [load]);
  const igStatus = ig?.post?.status; const ytStatus = yt?.post?.status;
  // Follow uploads and posting closely; scheduled posts now and then.
  useEffect(() => {
    const moving = [igStatus, ytStatus].filter((s) => Boolean(s && MOVING.includes(s)));
    if (!moving.length) return;
    const fast = moving.some((s) => s !== 'scheduled');
    const timer = window.setInterval(() => void load().then(([i, y]) => {
      if (i?.post?.status === 'published' && igStatus !== 'published') { tell.current.onToast(`Posted to @${i.post.account}`); tell.current.onPosted(); }
      if (y?.post?.status === 'published' && ytStatus !== 'published') { tell.current.onToast(`Posted to ${y.post.channelTitle} on YouTube`); tell.current.onPosted(); }
    }), fast ? 4_000 : 60_000);
    return () => window.clearInterval(timer);
  }, [load, igStatus, ytStatus]);
  // Its numbers once something is up (Instagram insights and YouTube stats through PostPilot).
  useEffect(() => {
    if (igStatus !== 'published' && ytStatus !== 'published') return;
    let cancelled = false;
    void api.social(workspaceId).then((dash) => { if (!cancelled) setNumbers(dash.reels.find((reel) => reel.id === id) ?? null); }).catch(() => undefined);
    return () => { cancelled = true; };
  }, [id, igStatus, ytStatus, workspaceId]);

  const connect = (platform: Platform) => {
    setBusy(`connect-${platform}`);
    void (platform === 'instagram' ? connectInstagram({ projectId: id }) : connectYouTube({ projectId: id })).catch((error) => { setBusy(''); tell.current.onToast(errorText(error)); });
  };
  /** Post or schedule on each platform asked for. True when every one went through. */
  async function send({ now, at, platforms, trial, ai, title, privacy, before }: {
    now: boolean; at?: Date; platforms: Platform[]; trial?: InstagramTrial | ''; ai?: boolean; title?: string; privacy?: YouTubePrivacy; before?: () => Promise<unknown>;
  }) {
    if (!platforms.length || (!now && !at)) return false;
    const body = now ? { now: true as const } : { when: at!.toISOString() };
    setBusy(now ? 'now' : 'schedule');
    await before?.().catch(() => undefined);
    const done: string[] = []; const failed: string[] = [];
    if (platforms.includes('instagram')) {
      try { const result = await api.postToInstagram(id, { ...body, ...(trial ? { trial } : {}), ...(ai !== undefined ? { ai } : {}) }); setIg((s) => s && { ...s, post: result.post }); done.push('Instagram'); }
      catch (error) { failed.push(`Instagram: ${errorText(error)}`); }
    }
    if (platforms.includes('youtube')) {
      try { const result = await api.postToYouTube(id, { ...body, title, privacy }); setYt((s) => s && { ...s, post: result.post }); done.push('YouTube'); }
      catch (error) { failed.push(`YouTube: ${errorText(error)}`); }
    }
    setBusy('');
    if (failed.length) tell.current.onToast(failed.join(' · '));
    else tell.current.onToast(`${now ? 'Sending to' : `Scheduled for ${dayTime(at)} on`} ${done.join(' and ')}`);
    return failed.length === 0;
  }
  async function cancel(platform: Platform) {
    setBusy(`cancel-${platform}`);
    try {
      if (platform === 'instagram') { const r = await api.cancelInstagram(id); setIg((s) => s && { ...s, post: r.post }); }
      else { const r = await api.cancelYouTube(id); setYt((s) => s && { ...s, post: r.post }); }
      tell.current.onToast('Schedule cancelled');
      return true;
    } catch (error) { tell.current.onToast(errorText(error)); return false; }
    finally { setBusy(''); }
  }

  const loaded = Boolean(ig && yt);
  const configured = Boolean(ig?.configured);
  const igOpen = Boolean(ig?.channel) && !(igStatus && ACTIVE.includes(igStatus));
  const ytOpen = Boolean(yt?.configured && yt.channel) && !(ytStatus && ACTIVE.includes(ytStatus));
  /** Posts that went out or are on their way (not drafts or cancelled ones). */
  const posts = (['instagram', 'youtube'] as const).filter((platform) => {
    const post = platform === 'instagram' ? ig?.post : yt?.post;
    return Boolean(post && post.status !== 'draft' && post.status !== 'cancelled');
  });
  const statuses = [igStatus, ytStatus].filter((status, n) => posts.includes(n ? 'youtube' : 'instagram') && status);
  return {
    ig, yt, numbers, busy, loaded, configured, igOpen, ytOpen, posts, connect, send, cancel,
    /** Something left to post here: an open channel, or Instagram still to connect. */
    canPost: configured && (igOpen || ytOpen || !ig?.channel),
    scheduled: statuses.some((s) => s === 'scheduled' || s === 'uploading' || s === 'publishing'),
    published: statuses.includes('published'),
    failed: statuses.some((s) => s === 'failed' || s === 'partial'),
  };
}

/** The post caption and hashtags being edited (Cover & caption, and Post it → Edit), saved when left. */
export type Caption = ReturnType<typeof useCaption>;
export function useCaption(id: string, pkg: ReelPackage | undefined, onJob: (job: AutoJob) => void, onToast: (text: string) => void) {
  const [caption, setCaption] = useState(pkg?.caption ?? '');
  const [tags, setTags] = useState((pkg?.hashtags ?? []).join(' '));
  const savedTags = (pkg?.hashtags ?? []).join(' ');
  useEffect(() => { setCaption(pkg?.caption ?? ''); setTags(savedTags); }, [pkg?.caption, savedTags]);
  const hashtags = () => tags.split(/[\s,]+/).filter(Boolean);
  const dirty = Boolean(pkg) && (caption !== pkg!.caption || hashtags().join(' ') !== savedTags);
  async function save() { if (dirty) onJob(await api.editPackage(id, { caption, hashtags: hashtags() })); }
  async function copy() {
    const text = `${caption.trim()}\n\n${hashtags().join(' ')}`.trim();
    try { await navigator.clipboard.writeText(text); onToast('Caption copied. Paste it in Instagram.'); } catch { onToast('Press and hold the caption to copy it.'); }
    void save().catch(() => undefined);
  }
  return { caption, setCaption, tags, setTags, dirty, save, copy, ready: Boolean(pkg && pkg.state !== 'running' && pkg.caption !== undefined) };
}
export function CaptionFields({ cap, onToast }: { cap: Caption; onToast: (text: string) => void }) {
  const ids = useId();
  const keep = () => void cap.save().catch((error) => onToast(errorText(error)));
  return <>
    <div className="ui-field"><label htmlFor={`${ids}-caption`}>Post caption</label>
      <textarea id={`${ids}-caption`} rows={6} value={cap.caption} onChange={(e) => cap.setCaption(e.target.value)} onBlur={keep} /></div>
    <div className="ui-field"><label htmlFor={`${ids}-tags`}>Hashtags</label>
      <textarea id={`${ids}-tags`} rows={2} value={cap.tags} onChange={(e) => cap.setTags(e.target.value)} onBlur={keep} /></div>
  </>;
}

type PostSheetProps = { id: string; posting: Posting; cover?: string; cap: Caption; onClose: () => void; onToast: (text: string) => void };
/**
 * D2 + D3 + D4: pick where, check cover and caption, pick when, then Schedule or Post now (asks first). It opens at
 * once; until Instagram and YouTube have answered it says Loading, and the choices start from what they said.
 */
export function PostSheet(props: PostSheetProps) {
  if (!props.posting.loaded) return <Sheet title="Post it" onClose={props.onClose}><Loading text="Checking Instagram and YouTube…" /></Sheet>;
  if (!props.posting.configured) return <Sheet title="Post it" onClose={props.onClose}><Notice>Posting from the app is not set up yet. Save the reel to your phone and post it from Instagram.</Notice></Sheet>;
  return <PostChoices {...props} />;
}
function PostChoices({ id, posting, cover, cap, onClose, onToast }: PostSheetProps) {
  const ig = posting.ig ?? NO_INSTAGRAM; const yt = posting.yt ?? NO_YOUTUBE;
  const ids = useId();
  const [view, setView] = useState<'main' | 'more' | 'now'>('main');
  const [wantIg, setWantIg] = useState(true); const [wantYt, setWantYt] = useState(true);
  const best = useMemo(() => bestSlot(), []);
  const [timing, setTiming] = useState<'now' | 'best' | 'pick'>('best');
  const [slot, setSlot] = useState(() => localInput(best));
  const [trial, setTrial] = useState<InstagramTrial | ''>(ig.post?.trial ?? '');
  const [ai, setAi] = useState<boolean>(ig.post?.ai ?? ig.aiDefault ?? false);
  const [title, setTitle] = useState(yt.post?.title || yt.defaultTitle || '');
  const [privacy, setPrivacy] = useState<YouTubePrivacy>(yt.post?.privacy ?? 'public');
  const [editing, setEditing] = useState(false);
  const pickIg = posting.igOpen && wantIg; const pickYt = posting.ytOpen && wantYt;
  const platforms: Platform[] = [...(pickIg ? ['instagram' as const] : []), ...(pickYt ? ['youtube' as const] : [])];
  const at = timing === 'pick' ? (slot ? new Date(slot) : undefined) : best;
  const tooSoon = timing === 'pick' && (!at || Number.isNaN(at.getTime()) || at.getTime() < Date.now() + 4 * 60_000);
  const sending = posting.busy === 'now' || posting.busy === 'schedule';
  const targets = [pickIg && `@${ig.channel}`, pickYt && `${yt.channel?.title} on YouTube`].filter(Boolean).join(' and ');
  const close = () => { if (!sending) { void cap.save().catch(() => undefined); onClose(); } };

  async function post(now: boolean) {
    const ok = await posting.send({ now, at, platforms, trial, ai, title, privacy, before: cap.save });
    if (ok) onClose();
  }

  if (view === 'now') return <Sheet title="Post it now?" onBack={() => setView('main')} onClose={close} footer={<>
    <Button kind="primary" block disabled={sending} onClick={() => void post(true)}>{sending ? 'Sending…' : 'Yes, post now'}</Button>
    <Button block disabled={sending} onClick={() => setView('main')}>Back</Button>
  </>}>
    <p className="ui-sheet-help">It goes to {targets} right away, with this cover and caption.</p>
  </Sheet>;

  if (view === 'more') return <Sheet title="More options" onBack={() => setView('main')} onClose={close} footer={<Button kind="primary" block onClick={() => setView('main')}>Done</Button>}>
    {!pickIg && !pickYt && <p className="ui-sheet-help">Pick Instagram or YouTube first.</p>}
    {pickIg && <Section title="WHO SEES IT FIRST ON INSTAGRAM">
      <div className="ui-choice ui-choice-wrapped">
        {([['', 'Everyone', 'A normal reel'], ['performance', 'Trial: non-followers first', 'Instagram shares it with your followers if it does well'], ['manual', 'Trial: I decide', 'Non-followers first; you share it from the Instagram app']] as const).map(([value, name, help]) => (
          <button key={value || 'everyone'} type="button" className={cx(trial === value && 'is-on')} aria-pressed={trial === value} onClick={() => setTrial(value)}>
            <span><strong>{name}</strong><small>{help}</small></span><span className="ui-choice-mark" aria-hidden="true">{trial === value && <Icon name="check" />}</span>
          </button>
        ))}
      </div>
    </Section>}
    {pickIg && <Section title="AI LABEL">
      <List><Row title="Label as made with AI" sub={ig.aiDefault ? 'This reel was made with AI, so Instagram shows "AI info" on it. Needed for AI reels.' : 'Instagram shows "AI info" on the reel.'}
        trail={<Toggle checked={ai} onChange={setAi} label="Label as made with AI" />} chevron={false} /></List>
    </Section>}
    {pickYt && <>
      <div className="ui-field"><label htmlFor={`${ids}-title`}>YouTube title</label>
        <textarea id={`${ids}-title`} rows={2} maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
        <small>{title.length}/100</small></div>
      <div className="ui-field"><strong id={`${ids}-privacy`}>Who can watch on YouTube</strong>
        <Seg items={(['public', 'unlisted', 'private'] as const).map((value) => ({ id: value, label: PRIVACY[value] }))} value={privacy} onChange={setPrivacy} label="Who can watch on YouTube" /></div>
      <Quota yt={yt} />
    </>}
  </Sheet>;

  const card = (platform: Platform) => {
    const isIg = platform === 'instagram';
    const name = isIg ? 'Instagram' : 'YouTube Shorts';
    const channel = isIg ? (ig.channel ? `@${ig.channel}` : '') : yt.channel?.title ?? '';
    const glyph = isIg ? <IgGlyph /> : <YtGlyph />;
    if (!channel) return <button key={platform} type="button" disabled={Boolean(posting.busy)} onClick={() => posting.connect(platform)}>
      {glyph}<span><strong>{name}</strong><small>{posting.busy === `connect-${platform}` ? 'Opening…' : 'Tap to connect'}</small></span><span className="ui-choice-mark" aria-hidden="true" />
    </button>;
    const open = isIg ? posting.igOpen : posting.ytOpen; const on = isIg ? pickIg : pickYt;
    const status = (isIg ? ig.post : yt.post)?.status;
    return <button key={platform} type="button" className={cx(on && 'is-on')} aria-pressed={on} disabled={!open || sending} onClick={() => (isIg ? setWantIg(!wantIg) : setWantYt(!wantYt))}>
      {glyph}<span><strong>{name}</strong><small>{open ? channel : status === 'published' ? 'Posted' : status === 'scheduled' ? 'Scheduled' : 'Sending'}</small></span>
      <span className="ui-choice-mark" aria-hidden="true">{on && <Icon name="check" />}</span>
    </button>;
  };
  const where = <div className="ui-choice multi is-grid">{card('instagram')}{yt.configured && card('youtube')}</div>;

  // D4: nothing connected yet (the first post).
  if (!ig.channel && !yt.channel) return <Sheet title="Post it" onClose={close} footer={<>
    <Button kind="primary" block disabled={Boolean(posting.busy)} onClick={() => posting.connect('instagram')}>{posting.busy === 'connect-instagram' ? 'Opening…' : 'Connect Instagram'}</Button>
    <Button block onClick={close}>Not now</Button>
  </>}>
    <Notice><strong>Connect Instagram once</strong><p>Then every reel posts by itself at the time you pick. It takes about a minute.</p></Notice>
    <Section title="WHERE">{where}</Section>
  </Sheet>;

  const label = timing === 'now' ? '' : at && !tooSoon ? (dayTime(at).startsWith('Today ') ? dayTime(at).slice(6) : dayTime(at)) : '';
  return <Sheet title="Post it" onClose={close} footer={<>
    <p>Posts by itself. You can close the app.</p>
    {timing === 'now'
      ? <Button kind="primary" block disabled={!platforms.length || sending} onClick={() => setView('now')}>Post now</Button>
      : <Button kind="primary" block disabled={!platforms.length || sending || tooSoon} onClick={() => void post(false)}>{sending ? 'Sending…' : label ? `Schedule for ${label}` : 'Schedule'}</Button>}
  </>}>
    <Section title="WHERE">{where}</Section>
    {cover && <Section title="COVER">
      <div className="ui-covers">
        <button type="button" className="is-on" aria-pressed="true" aria-label="This reel's cover"><img src={cover} alt="" /></button>
        <button type="button" onClick={() => { void cap.save().catch(() => undefined); go(`cover-${id}`); }}>+ Edit</button>
      </div>
    </Section>}
    {cap.ready && <Section title="CAPTION" action={<Button onClick={() => setEditing(!editing)}>{editing ? 'Done' : 'Edit'}</Button>}>
      {editing ? <CaptionFields cap={cap} onToast={onToast} /> : <p className="ui-sunk is-clamped">{[cap.caption.trim(), cap.tags.trim()].filter(Boolean).join(' ')}</p>}
    </Section>}
    <Section title="WHEN">
      <Chips items={[{ id: 'now', label: 'Now' }, { id: 'best', label: `${dayTime(best)} ★ best time` }, { id: 'pick', label: 'Pick a time' }]} value={timing} onChange={setTiming} label="When to post" />
      {timing === 'pick' && <div className="ui-field"><label htmlFor={`${ids}-when`}>Day and time</label>
        <input id={`${ids}-when`} type="datetime-local" value={slot} min={localInput(new Date(Date.now() + 5 * 60_000))} onChange={(e) => setSlot(e.target.value)} />
        {tooSoon && slot && <small>Pick a time at least 5 minutes from now, or tap Now.</small>}</div>}
    </Section>
    {(pickIg || pickYt) && <List>
      <Row setting="" title="More options" sub={[pickIg && TRIAL[trial], pickIg && ai && 'AI label', pickYt && `YouTube: ${PRIVACY[privacy]}`].filter(Boolean).join(' · ')} onClick={() => setView('more')} />
    </List>}
    {pickYt && yt.quota && !yt.quota.uploadsLeft && <Quota yt={yt} />}
  </Sheet>;
}

/** "YouTube today: 4 of 6 uploads left" (the Google project's limit, shared by every account). */
function Quota({ yt }: { yt: YouTubeState }) {
  const quota = yt.quota; if (!quota) return null;
  if (quota.uploadsLeft) return <Notice>YouTube today: {quota.uploadsLeft} of {quota.uploadsPerDay} uploads left.</Notice>;
  const reset = new Date(quota.resetsAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  return <Notice tone="warning">No YouTube uploads left today. It goes out by itself after {reset}.</Notice>;
}

/** D5 "Where it goes": each platform's post, with Change (time or cancel) and Retry. */
export function PostStatus({ posting }: { posting: Posting }) {
  const [moving, setMoving] = useState<Platform | null>(null);
  const [retry, setRetry] = useState<Platform | null>(null);
  const { ig, yt, numbers } = posting;
  if (!posting.posts.length || !ig || !yt) return null;
  const again = (platform: Platform) => posting.send({ now: true, platforms: [platform], trial: ig.post?.trial ?? '', ai: ig.post?.ai, title: yt.post?.title, privacy: yt.post?.privacy });
  return <Section title="WHERE IT GOES">
    <List>{posting.posts.map((platform) => {
      const isIg = platform === 'instagram';
      const post = isIg ? ig.post! : yt.post!;
      const stats = isIg ? numbers?.instagram : numbers?.youtube;
      const who = isIg ? `@${ig.post!.account}` : yt.post!.channelTitle;
      const waiting = !isIg && yt.post?.waitingForQuota;
      const trial = isIg && ig.post?.trial;
      let pill: React.ReactNode = null; let sub: React.ReactNode = undefined; let trail: React.ReactNode = undefined;
      if (post.status === 'published') {
        pill = <Pill status="posted" />;
        sub = [
          isIg && stats?.reach !== undefined && `${compact(stats.reach)} reached`,
          isIg && stats?.shares !== undefined && `${compact(stats.shares)} shares`,
          isIg && stats?.saves !== undefined && `${compact(stats.saves)} saves`,
          stats?.views !== undefined && `${compact(stats.views)} views`, stats?.likes !== undefined && `${compact(stats.likes)} likes`, stats?.comments !== undefined && `${compact(stats.comments)} comments`].filter(Boolean).join(' · ')
          || (trial ? (trial === 'manual' ? 'Trial reel: share it to your followers from the Instagram app' : 'Trial reel: Instagram shares it if it does well') : undefined);
        if (post.url) trail = <a className="ui-btn quiet small" href={post.url} target="_blank" rel="noreferrer">Open</a>;
      } else if (post.status === 'scheduled') {
        pill = <Pill status="scheduled">{waiting ? 'Waiting for YouTube' : dayTime(post.scheduledFor)}</Pill>;
        sub = waiting ? `YouTube's daily limit. It goes out by itself ${dayTime(post.scheduledFor)}.` : trial ? 'Trial reel' : !isIg ? PRIVACY[yt.post!.privacy] : undefined;
        trail = <Button small disabled={Boolean(posting.busy)} onClick={() => setMoving(platform)}>Change</Button>;
      } else if (post.status === 'uploading' || post.status === 'publishing') {
        pill = <Pill status="making">{post.status === 'uploading' ? 'Sending' : 'Posting now'}</Pill>;
        sub = 'This can take a minute.';
      } else {
        pill = <Pill status="problem">Didn't post</Pill>;
        sub = post.error || 'Try again.';
        trail = <Button small kind="secondary" disabled={Boolean(posting.busy)} onClick={() => setRetry(platform)}>Retry</Button>;
      }
      return <Row key={platform} className="ui-row-wrap" lead={<IconTile>{isIg ? <IgGlyph /> : <YtGlyph />}</IconTile>} title={who} sub={sub} pill={pill} trail={trail} chevron={false} />;
    })}</List>
    {moving && <MoveSheet posting={posting} platform={moving} onClose={() => setMoving(null)} />}
    {retry && <Sheet title={`Post it to ${retry === 'instagram' ? 'Instagram' : 'YouTube'} now?`} onClose={() => setRetry(null)} className="is-confirm" footer={<>
      <Button kind="primary" block disabled={Boolean(posting.busy)} onClick={() => void again(retry).then(() => setRetry(null))}>{posting.busy ? 'Sending…' : 'Yes, post now'}</Button>
      <Button disabled={Boolean(posting.busy)} onClick={() => setRetry(null)}>Not now</Button>
    </>}><p>It goes out right away with this cover and caption.</p></Sheet>}
  </Section>;
}

/** Change a scheduled post's time, or cancel it. */
function MoveSheet({ posting, platform, onClose }: { posting: Posting; platform: Platform; onClose: () => void }) {
  const ids = useId();
  const post = platform === 'instagram' ? posting.ig?.post : posting.yt?.post;
  const [slot, setSlot] = useState(() => localInput(new Date(post?.scheduledFor ?? Date.now() + 3_600_000)));
  const at = slot ? new Date(slot) : undefined;
  const ok = Boolean(at && !Number.isNaN(at.getTime()) && at.getTime() > Date.now() + 4 * 60_000);
  const busy = Boolean(posting.busy);
  async function save() {
    const done = await posting.send({ now: false, at, platforms: [platform], trial: posting.ig?.post?.trial ?? '', ai: posting.ig?.post?.ai, title: posting.yt?.post?.title, privacy: posting.yt?.post?.privacy });
    if (done) onClose();
  }
  return <Sheet title={platform === 'instagram' ? 'Instagram post' : 'YouTube Short'} onClose={() => { if (!busy) onClose(); }} footer={<>
    <Button kind="primary" block disabled={busy || !ok} onClick={() => void save()}>{posting.busy === 'schedule' ? 'Saving…' : 'Save the new time'}</Button>
    <Button kind="danger" disabled={busy} onClick={() => void posting.cancel(platform).then((done) => { if (done) onClose(); })}>{posting.busy.startsWith('cancel') ? 'Cancelling…' : 'Cancel this post'}</Button>
  </>}>
    <div className="ui-field"><label htmlFor={`${ids}-at`}>Post it on</label>
      <input id={`${ids}-at`} type="datetime-local" value={slot} min={localInput(new Date(Date.now() + 5 * 60_000))} onChange={(e) => setSlot(e.target.value)} disabled={busy} />
      {!ok && slot && <small>Pick a time at least 5 minutes from now.</small>}</div>
    {busy && <p className="ui-sheet-help"><Spinner /> Working…</p>}
  </Sheet>;
}
