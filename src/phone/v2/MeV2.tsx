import React, { useEffect, useState } from 'react';
import { api, connectInstagram, connectYouTube, type Autopost, type Me, type Workspace } from '../../api';
import { planDay, timeLabel } from '../../../server/mentor-card';
import { LookPreview } from '../LookPreview';
import { pushState, turnOffPush, turnOnPush, type PushState } from '../notify';
import { Avatar, Button, IconTile, List, Pill, Ring, Row, Section, Sheet, Title, Toggle, TopBar } from '../ui/blocks';
import { Icon, IgGlyph, YtGlyph } from '../ui/icons';
import { credits, errorText, leaveV2, useSocial, type PlanInfo } from './shared';
import { ShareSheet } from './ShareV2';

/** Me (E4): the account's connections, this month's reels, its look and plan, notifications, and the owner's tools. */
type Props = { me: Me | null; account: string; workspace?: Workspace; plan?: PlanInfo; onToast: (text: string) => void };
const PUSH_TEXT: Record<PushState, string> = {
  on: 'Tell me when a reel needs me', off: 'Tell me when a reel needs me',
  'needs-install': 'On iPhone, add PractiReel to your Home Screen first: tap Share in Safari, then "Add to Home Screen", and open it from there.',
  blocked: "Blocked. Turn them on for PractiReel in your phone's Settings → Notifications.",
  unsupported: "This browser can't show notifications. Open PractiReel in Safari (iPhone) or Chrome (Android).",
};

export function MeV2({ me, account, workspace, plan, onToast }: Props) {
  const owner = me?.role === 'admin';
  const [push, setPush] = useState<PushState | null>(null);
  useEffect(() => { void pushState().then(setPush).catch(() => setPush('unsupported')); }, []);
  const social = useSocial(account, owner).data;
  const [busy, setBusy] = useState('');
  const [lookOpen, setLookOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const canShare = owner || Boolean(me?.workspace?.stickReels);

  const [autopost, setAutopost] = useState<Autopost | null>(null);
  useEffect(() => { if (owner) void api.autopost().then(setAutopost).catch(() => undefined); }, [owner]);
  async function toggleAutopost() {
    if (!autopost) return;
    try {
      await api.setAutopost(!autopost.on); setAutopost(await api.autopost());
      onToast(autopost.on ? 'Auto posting paused: missed reels move to the next slot' : 'Auto posting on');
    } catch (error) { onToast(errorText(error)); }
  }
  const next = autopost?.queue[0];
  const autopostSub = !autopost ? 'Checking…' : autopost.on
    ? 'Planned reels nobody made are made and posted as trial reels at their time.'
    : `Paused. Nothing is posted by itself; a reel that misses its time moves to the next slot.${autopost.queue.length ? ` ${autopost.queue.length} waiting · next: ${next!.title}, ${timeLabel(next!.time)} ${planDay(next!.day).when === 'today' ? 'today' : planDay(next!.day).label}` : ''}`;

  async function togglePush() {
    try {
      const next = push === 'on' ? await turnOffPush() : await turnOnPush(); setPush(next);
      onToast(next === 'on' ? 'Notifications on' : next === 'blocked' ? 'Notifications are blocked in your phone settings' : 'Notifications off');
    } catch (error) { onToast(errorText(error)); }
  }
  const connect = (platform: 'instagram' | 'youtube') => {
    setBusy(platform);
    const target = { workspaceId: social?.workspace.id ?? workspace?.id };
    void (platform === 'instagram' ? connectInstagram(target) : connectYouTube(target)).catch((err) => { setBusy(''); onToast(errorText(err)); });
  };
  // Connected: the tick, plus a small icon to sign in again (a new token, another account, or more permissions).
  const connected = (platform: 'instagram' | 'youtube') => <span className="ui-connected">
    <Pill status="posted" label="Connected"><Icon name="check" /></Pill>
    <Button kind="secondary" small icon="refresh" label={`Reconnect ${platform === 'instagram' ? 'Instagram' : 'YouTube'}`} disabled={Boolean(busy)} onClick={() => connect(platform)} />
  </span>;
  const money = credits(workspace);
  const name = workspace?.name ?? 'PractiReel';
  const handle = workspace?.instagram ? `@${workspace.instagram}` : `Logged in as ${me?.username ?? ''}`;
  const canPush = push === 'on' || push === 'off';

  return <>
    <TopBar className="ui-profile"><Avatar name={name} /><Title title={name} help={handle} /></TopBar>
    <div className="ui-content ui-frame-tab ui-frame-density">
      {social?.configured && <Section title="CONNECTED">
        <List className="ui-list-compact-controls">
          <Row lead={<IgGlyph />} title="Instagram" sub={social.instagram ? `@${social.instagram.handle}` : 'Not connected'}
            trail={social.instagram && !social.instagram.needsReconnect ? connected('instagram')
              : <Button kind="secondary" small disabled={Boolean(busy)} onClick={() => connect('instagram')}>{busy === 'instagram' ? 'Opening…' : social.instagram ? 'Reconnect' : 'Connect'}</Button>} />
          <Row lead={<YtGlyph />} title="YouTube" sub={social.youtube ? social.youtube.title : 'Not connected'}
            trail={social.youtube ? connected('youtube') : <Button kind="secondary" small disabled={Boolean(busy)} onClick={() => connect('youtube')}>{busy === 'youtube' ? 'Opening…' : 'Connect'}</Button>} />
        </List>
      </Section>}
      <Section title="THIS MONTH">
        <List className="ui-list-compact-controls">
          {money.limit
            ? <Row lead={<Ring percent={(money.left! / money.limit) * 100}>{money.left}</Ring>} title={`${money.left} of ${money.limit} reels left`} sub={`Renews ${money.renews} · Need more? Ask your PractiReel contact for 5 more`} className="ui-row-wrap" />
            : <Row lead={<Ring percent={100}>{money.used}</Ring>} title={`${money.used} reel${money.used === 1 ? '' : 's'} this month`} sub="No monthly limit" />}
        </List>
      </Section>
      {(workspace?.look || plan || canShare || workspace?.clipLibrary) && <Section title="YOUR REELS">
        <List className="ui-list-compact-controls">
          {canShare && <Row lead={<IgGlyph />} title="Share from Instagram" sub="Share a reel, get your own script" className="ui-row-wrap" onClick={() => setShareOpen(true)} />}
          {workspace?.look && <Row title="Your look" setting={<span className="ui-color-samples" aria-label={`${workspace.look.label}, ${workspace.look.font}`}><i style={{ background: workspace.look.accent }} /><i style={{ background: workspace.look.highlight }} /><i style={{ background: workspace.look.coverHighlight }} />Aa</span>} onClick={() => setLookOpen(true)} />}
          {plan && <Row title="Your plan" setting={`${plan.done} of ${plan.total} posted`} href={`#plan-${encodeURIComponent(plan.account)}`} />}
          {workspace?.clipLibrary && <Row lead={<IconTile name="camera" />} title="My clips" sub="Film short scenes once; your reels reuse them" className="ui-row-wrap" href={`#clips-${encodeURIComponent(workspace.id)}`} />}
        </List>
      </Section>}
      <Section title="APP">
        <List className="ui-list-compact-controls">
          <Row className="ui-row-wrap" lead={<IconTile name="bell" />} title="Notifications" sub={push ? PUSH_TEXT[push] : 'Checking…'}
            trail={<Toggle label="Notifications" checked={push === 'on'} disabled={!canPush} onChange={() => void togglePush()} />} />
          <Row className="ui-row-wrap" lead={<IconTile name="sparkle" />} title="New design" sub="Turn off to use the old screens on this phone. Profile there has a button to come back."
            trail={<Toggle label="New design" checked onChange={() => leaveV2()} />} />
        </List>
      </Section>
      {owner && <Section title="OWNER" action={<Pill status="owner" />}>
        <List className="ui-list-compact-controls">
          <Row className="ui-row-wrap" lead={<IconTile name="send" />} title="Auto posting" sub={autopostSub}
            trail={<Toggle label="Auto posting" checked={Boolean(autopost?.on)} disabled={!autopost} onChange={() => void toggleAutopost()} />} />
          <Row title="Owner console" setting={null} href="/?view=console#overview" />
          <Row title="Customer accounts" setting={null} href="#accounts" />
          <Row title="Engine settings & full editor" setting={null} href="/?advanced=1" />
        </List>
      </Section>}
      <Button kind="danger" onClick={() => void fetch('/api/logout', { method: 'POST' }).then(() => window.location.replace('/login'))}>Log out</Button>
    </div>
    {shareOpen && <ShareSheet account={account} onClose={() => setShareOpen(false)} onToast={onToast} />}
    {lookOpen && workspace?.look && <Sheet title="Your look" onClose={() => setLookOpen(false)}>
      <LookPreview look={workspace.look} />
    </Sheet>}
  </>;
}
