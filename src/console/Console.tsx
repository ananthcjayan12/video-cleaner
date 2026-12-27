import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ModelSelect } from '../ModelSelect';
import { api, connectInstagram, takeConnectResult, type ComputersData, type QueueData, type AdminWorkspace, type ConsoleData, type ConsoleReel, type CutawaySwitches, type CodexUsage, type EngineProfile, type FreeGuide, type KeyCheck, type Me, type ModalAccounts, type ModalSpend, type UsageSummary, type Niche, type SystemStatus } from '../api';
import { LookPreview } from '../phone/LookPreview';
import { BrandSetup } from './BrandSetup';
import { PipelinesPage } from './Pipelines';
import './console.css';

/**
 * Desktop owner console: customers, reels, field looks and AI engines in one place.
 * Hash routes: #overview, #customers, #customer-<id> (#customer-<id>/brand opens Brand setup), #reels, #packs, #guides, #engines, #computers.
 */
const USD_TO_INR = 88; // rough, for reading costs at a glance
const inr = (usd: number) => `₹${Math.round(usd * USD_TO_INR).toLocaleString('en-IN')}`;
const TARGET_INR = 150; // what a reel should cost on paid APIs
const NICHE_LABEL: Record<Niche, string> = { dental: 'Dental', physio: 'Physio', nutrition: 'Nutrition', optometry: 'Optometry', ayurveda: 'Ayurveda', business: 'Business coach', 'business-ai': 'Business & AI', landscape: 'Landscape' };
const NICHE_ICON: Record<Niche, string> = { dental: '🦷', physio: '🏃', nutrition: '🥗', optometry: '👁️', ayurveda: '🌿', business: '📈', 'business-ai': '🤖', landscape: '🌳' };
const PROFILE_LABEL: Record<EngineProfile, string> = { 'in-house': 'In-house', api: 'API' };
const PROVIDER_LABEL: Record<string, string> = { 'claude-cli': 'Claude CLI', 'codex-cli': 'Codex CLI', 'agy-cli': 'Antigravity CLI', anthropic: 'Claude API', gemini: 'Gemini', openai: 'OpenAI' };
const DAY = 86_400_000;

type Route = { page: 'overview' | 'customers' | 'customer' | 'reels' | 'packs' | 'engines' | 'pipelines' | 'computers' | 'guides'; id?: string; tab?: string };
function parseRoute(): Route {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash.startsWith('customer-')) { const [id, tab] = hash.slice(9).split('/'); return { page: 'customer', id: decodeURIComponent(id), tab }; }
  return { page: (['customers', 'reels', 'packs', 'engines', 'pipelines', 'computers', 'guides'].includes(hash) ? hash : 'overview') as Route['page'] };
}
const go = (hash: string) => { window.location.hash = hash; };
const phoneLink = (hash = '') => `/?phone=1${hash ? `#${hash}` : ''}`;

const ago = (ms: number, now: number) => { const d = Math.floor((now - ms) / DAY); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`; };
const date = (ms?: number) => ms ? new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—';
const monthName = (now: number) => new Date(now).toLocaleDateString('en-IN', { month: 'long' });
const startOfMonth = (now: number) => { const d = new Date(now); d.setDate(1); d.setHours(0, 0, 0, 0); return d.getTime(); };

function lastActivity(workspace: AdminWorkspace, reels: ConsoleReel[]) {
  const times = reels.filter((r) => r.workspaceId === workspace.id).map((r) => r.finishedAt ?? r.startedAt ?? Date.parse(r.createdAt)).filter(Boolean) as number[];
  return times.length ? Math.max(...times) : undefined;
}
type Status = { label: string; tone: 'good' | 'warn' | 'muted' | 'info' };
function customerStatus(workspace: AdminWorkspace, reels: ConsoleReel[], now: number): Status {
  if (workspace.id === 'personal') return { label: 'Your own', tone: 'info' };
  const limit = workspace.limitThisMonth ?? workspace.reelsPerMonth;
  if (limit && workspace.reelsThisMonth >= limit) return { label: 'Limit reached', tone: 'warn' };
  const last = lastActivity(workspace, reels);
  if (!last) return { label: 'New', tone: 'muted' };
  if (now - last > 14 * DAY) return { label: 'Quiet', tone: 'warn' };
  return { label: 'Active', tone: 'good' };
}

type Attention = { key: string; tone: 'critical' | 'warn' | 'info'; text: string; action?: { label: string; run?: () => Promise<string>; href?: string } };

export function Console({ me }: { me: Me | null }) {
  const [route, setRoute] = useState<Route>(parseRoute);
  const [data, setData] = useState<ConsoleData | null>(null);
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try { setData(await api.console()); setError(''); } catch (err) { setError(err instanceof Error ? err.message : String(err)); }
  }, []);
  useEffect(() => { void load(); void api.settings().then(setStatus).catch(() => undefined); }, [load]);
  useEffect(() => { const on = () => setRoute(parseRoute()); window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  // Keep in-progress reels fresh without reloading the page.
  useEffect(() => { if (!data?.reels.some((r) => r.state === 'running')) return; const timer = setInterval(() => void load(), 10_000); return () => clearInterval(timer); }, [data, load]);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 3500); return () => clearTimeout(timer); }, [toast]);
  useEffect(() => { document.title = 'PractiReel · Owner'; const result = takeConnectResult(); if (result) setToast(result); }, []);

  const act = useCallback(async (work: () => Promise<string>) => {
    try { setToast(await work()); await load(); } catch (err) { setToast(err instanceof Error ? err.message : String(err)); }
  }, [load]);

  const nav: Array<[Route['page'], string, string, string]> = [['overview', 'Overview', 'Overview', '⌂'], ['customers', 'Customers', 'Customers', '👥'], ['reels', 'Reels', 'Reels', '▶'], ['packs', 'Niche packs', 'Looks', '◈'], ['guides', 'Free guides', 'Guides', '📄'], ['pipelines', 'Pipelines', 'AI map', '🧭'], ['engines', 'AI engines', 'Engines', '✦'], ['computers', 'Computers', 'PCs', '🖥']];
  const active = route.page === 'customer' ? 'customers' : route.page;
  let page: React.ReactNode = <p className="oc-muted">Loading…</p>;
  if (data) {
    if (route.page === 'overview') page = <Overview data={data} status={status} act={act} />;
    else if (route.page === 'customers') page = <Customers data={data} act={act} />;
    else if (route.page === 'customer') page = <CustomerPage key={route.id} data={data} id={route.id!} initialTab={route.tab} act={act} />;
    else if (route.page === 'reels') page = <ReelsPage data={data} />;
    else if (route.page === 'packs') page = <PacksPage data={data} />;
    else if (route.page === 'computers') page = <ComputersPage act={act} />;
    else if (route.page === 'guides') page = <GuidesPage act={act} />;
    else if (route.page === 'pipelines') page = <PipelinesPage toast={setToast} />;
    else page = <EnginesPage data={data} status={status} onStatus={setStatus} act={act} />;
  }
  return (
    <div className="oc">
      <aside className="oc-side">
        <div className="oc-brand"><img src="/icons/icon-192.png" alt="" />PractiReel</div>
        <nav>{nav.map(([id, label, short, icon]) => (
          <a key={id} href={`#${id}`} className={active === id ? 'on' : ''} aria-current={active === id ? 'page' : undefined}><span aria-hidden="true">{icon}</span><b>{label}</b><i>{short}</i></a>
        ))}</nav>
        <div className="oc-side-foot">
          <a href="/?view=phone#home">📱 My reels app</a>
          <a href="/?advanced=1">🛠 Advanced editor</a>
          <a href="/?mode=stick-reel">🎬 Stick-figure reels</a>
          <small>Logged in as {me?.username}</small>
        </div>
      </aside>
      <header className="oc-mobile-top"><div className="oc-brand"><img src="/icons/icon-192.png" alt="" />Console</div><span className="oc-mobile-actions"><a className="oc-btn small" href="/?mode=stick-reel">🎬 Stick</a><a className="oc-btn small" href="/?view=phone#home">📱 My reels</a></span></header>
      <main className="oc-main">
        {error && <div className="oc-banner critical">Could not load: {error} <button type="button" onClick={() => void load()}>Try again</button></div>}
        {page}
      </main>
      {toast && <div className="oc-toast" role="status">{toast}</div>}
    </div>
  );
}

/* ---------- Overview ---------- */
function Overview({ data, status, act }: { data: ConsoleData; status: SystemStatus | null; act: (work: () => Promise<string>) => Promise<void> }) {
  const { now, workspaces, reels } = data;
  const monthStart = startOfMonth(now);
  const customers = workspaces.filter((w) => w.id !== 'personal');
  const activeCustomers = customers.filter((w) => customerStatus(w, reels, now).label === 'Active' || customerStatus(w, reels, now).label === 'Limit reached').length;
  const made = reels.filter((r) => r.state === 'completed' && (r.finishedAt ?? 0) >= monthStart);
  const costNow = workspaces.reduce((sum, w) => sum + w.costThisMonth.costUsd, 0);
  // Only reels with a recorded cost count (reels made before the cost meter have none).
  const measured = made.filter((r) => r.cost.apiUsd > 0); const paid = measured.reduce((sum, r) => sum + r.cost.apiUsd, 0);
  return (
    <>
      <header className="oc-head"><h1>Overview · {monthName(now)}</h1></header>
      <a className="oc-card oc-shortcut" href="/?mode=stick-reel">
        <span className="oc-shortcut-icon" aria-hidden="true">🎬</span>
        <span><b>Stick-figure reels</b><small className="oc-muted">Your face on a stick figure. From an idea, an Instagram/YouTube link or your recording, with AI script and Malayalam voice.</small></span>
        <span aria-hidden="true">›</span>
      </a>
      <section className="oc-stats">
        <Stat icon="👥" label="Active customers" value={`${activeCustomers}`} sub={`${customers.length} customer account${customers.length === 1 ? '' : 's'}`} />
        <Stat icon="▶" label="Reels made" value={`${made.length}`} sub={`this month, all accounts`} />
        <Stat icon="₹" label="Spent this month" value={inr(costNow)} sub="what you actually paid (APIs)" />
        <Stat icon="📊" label="Avg cost per reel" value={measured.length ? inr(paid / measured.length) : '—'} sub={`on paid APIs · ${measured.length} reel${measured.length === 1 ? '' : 's'} measured · target ₹${TARGET_INR}`} />
      </section>
      <CodexUsageCard />
      <div className="oc-grid">
        <section className="oc-card">
          <div className="oc-card-head"><h2>Customers</h2><a className="oc-btn primary" href="#customers">+ Add customer</a></div>
          <CustomerTable workspaces={workspaces} reels={reels} now={now} />
        </section>
        <section className="oc-card">
          <div className="oc-card-head"><h2>Needs attention</h2></div>
          <AttentionList items={attention(data, status)} act={act} />
        </section>
      </div>
      <section className="oc-card"><div className="oc-card-head"><h2>Cost per reel</h2><small className="oc-muted">Last 30 days · on paid APIs (what a customer reel costs)</small></div><CostChart reels={reels} now={now} /></section>
    </>
  );
}

/** Codex (ChatGPT plan) usage by the pictures, to compare the $20 plan with paying the image API per picture. */
function CodexUsageCard() {
  const [u, setU] = useState<CodexUsage | null>(null); const [err, setErr] = useState('');
  useEffect(() => { api.codexUsage().then(setU, (e) => setErr(e instanceof Error ? e.message : String(e))); }, []);
  if (err) return <section className="oc-card"><div className="oc-card-head"><h2>Codex plan usage</h2></div><p className="oc-muted">{err}</p></section>;
  if (!u) return null;
  const m = u.measured; const usd = (n?: number) => n === undefined ? '—' : `$${n < 1 ? n.toFixed(3) : n.toFixed(2)}`;
  const reset = u.now?.resetsAt ? new Date(u.now.resetsAt * 1000).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—';
  const cheaper = m.planUsdPerImage === undefined ? '' : m.planUsdPerImage < u.apiImageUsd ? `The $${u.planUsd} plan is cheaper (${usd(m.planUsdPerImage)} vs ${usd(u.apiImageUsd)} a picture).` : `The image API is cheaper (${usd(u.apiImageUsd)} vs ${usd(m.planUsdPerImage)} a picture on the plan).`;
  return (
    <section className="oc-card">
      <div className="oc-card-head"><h2>Codex plan usage · pictures</h2><small className="oc-muted">{u.now?.plan ?? 'plan'} · weekly limit resets {reset}</small></div>
      <section className="oc-stats">
        <Stat icon="⏱" label="Weekly limit used" value={u.now ? `${u.now.usedPercent}%` : '—'} sub="all Codex use (pictures + text)" />
        <Stat icon="🖼" label="Pictures" value={`${u.thisWeek.images}`} sub={`this week · ${u.allTime.images} since tracking${u.allTime.failed ? ` · ${u.allTime.failed} failed` : ''}`} />
        <Stat icon="%" label="Per picture" value={m.perImage === undefined ? '—' : `${m.perImage.toFixed(2)}%`} sub={m.images ? `of the weekly limit · from ${m.images} measured picture${m.images === 1 ? '' : 's'}${m.images < 25 ? ' (rough until ~25)' : ''}` : 'needs a few pictures first'} />
        <Stat icon="$" label="Plan vs API" value={m.perMonth ? `~${m.perMonth}/month` : '—'} sub={m.perMonth ? `${usd(m.planUsdPerImage)} a picture on the $${u.planUsd} plan · API ${usd(u.apiImageUsd)} (${usd(m.apiUsdPerMonthSame)} for the same pictures)` : `API ${usd(u.apiImageUsd)} a picture`} />
      </section>
      {cheaper && <p><b>{cheaper}</b></p>}
      <p className="oc-muted">By account: {Object.entries(u.byAccount).map(([k, v]) => `${k} ${v}`).join(' · ') || 'none yet'}{Object.keys(u.byTask).length ? ` · By step: ${Object.entries(u.byTask).map(([k, v]) => `${k} ${v}`).join(' · ')}` : ''}</p>
      <p className="oc-muted">Codex shows only whole percent of the weekly limit, so the per-picture figure is the total rise ÷ pictures, measured around each run of pictures. Text steps on Codex running at the same time are counted in too.</p>
    </section>
  );
}

function Stat({ icon, label, value, sub }: { icon: string; label: string; value: string; sub?: string }) {
  return <div className="oc-stat"><span className="oc-stat-icon" aria-hidden="true">{icon}</span><div><span>{label}</span><strong>{value}</strong>{sub && <small>{sub}</small>}</div></div>;
}

function attention(data: ConsoleData, status: SystemStatus | null): Attention[] {
  const { now, workspaces, reels } = data; const items: Attention[] = [];
  const name = (id: string) => workspaces.find((w) => w.id === id)?.name ?? id;
  const apiAccounts = workspaces.filter((w) => w.profile === 'api');
  if (status?.apiEngines && apiAccounts.length && (!status.apiEngines.anthropic.configured || !status.apiEngines.gemini.configured)) {
    const missing = [!status.apiEngines.anthropic.configured && 'Claude API', !status.apiEngines.gemini.configured && 'Gemini'].filter(Boolean).join(' and ');
    items.push({ key: 'keys', tone: 'critical', text: `No ${missing} key: ${apiAccounts.length} API account${apiAccounts.length === 1 ? '' : 's'} can't make reels`, action: { label: 'Add key', href: '#engines' } });
  }
  for (const reel of reels) {
    if (reel.state === 'failed' && now - (reel.finishedAt ?? reel.startedAt ?? 0) < 14 * DAY) items.push({ key: `failed-${reel.id}`, tone: 'critical', text: `${name(reel.workspaceId)}: “${reel.name}” stopped with an error`, action: { label: 'Open', href: phoneLink(`reel-${reel.id}`) } });
    if (reel.state === 'review' && now - (reel.startedAt ?? now) > 6 * 3_600_000) items.push({ key: `review-${reel.id}`, tone: 'info', text: `${name(reel.workspaceId)}: “${reel.name}” is waiting for its transcript check`, action: { label: 'Open', href: phoneLink(`reel-${reel.id}`) } });
  }
  for (const workspace of workspaces) {
    if (workspace.id === 'personal') continue;
    const limit = workspace.limitThisMonth ?? workspace.reelsPerMonth;
    if (limit && workspace.reelsThisMonth >= limit) items.push({ key: `limit-${workspace.id}`, tone: 'warn', text: `${workspace.name} used all ${limit} reels this month`, action: { label: 'Add 5 reels', run: async () => { await api.addExtraReels(workspace.id, 5); return `Added 5 reels for ${workspace.name} this month.`; } } });
    if (!workspace.members.length) { items.push({ key: `login-${workspace.id}`, tone: 'info', text: `${workspace.name} has no login yet`, action: { label: 'Add login', href: `#customer-${encodeURIComponent(workspace.id)}` } }); continue; }
    const last = lastActivity(workspace, reels) ?? Date.parse(workspace.createdAt);
    const days = Math.floor((now - last) / DAY);
    if (days >= 9) items.push({ key: `quiet-${workspace.id}`, tone: 'warn', text: `${workspace.name} hasn't made a reel in ${days} days`, action: { label: 'Send a reminder', run: async () => { const { sent } = await api.nudge(workspace.id); return sent ? `Reminder sent to ${sent} phone${sent === 1 ? '' : 's'}.` : `${workspace.name} hasn't turned on notifications, so nothing was sent. Message them directly.`; } } });
  }
  const order = { critical: 0, warn: 1, info: 2 };
  return items.sort((a, b) => order[a.tone] - order[b.tone]);
}

function AttentionList({ items, act }: { items: Attention[]; act: (work: () => Promise<string>) => Promise<void> }) {
  const [busy, setBusy] = useState('');
  if (!items.length) return <p className="oc-empty">✓ Nothing needs you right now.</p>;
  const icon = { critical: '⨯', warn: '!', info: 'i' };
  return (
    <ul className="oc-attention">{items.map((item) => (
      <li key={item.key} className={item.tone}>
        <span className="oc-attention-icon" aria-label={item.tone === 'critical' ? 'Problem' : item.tone === 'warn' ? 'Warning' : 'Note'}>{icon[item.tone]}</span>
        <span>{item.text}</span>
        {item.action?.href && <a className="oc-link" href={item.action.href}>{item.action.label} ›</a>}
        {item.action?.run && <button type="button" className="oc-link" disabled={busy === item.key} onClick={() => { setBusy(item.key); void act(item.action!.run!).finally(() => setBusy('')); }}>{busy === item.key ? 'Working…' : `${item.action.label} ›`}</button>}
      </li>
    ))}</ul>
  );
}

function CustomerTable({ workspaces, reels, now }: { workspaces: AdminWorkspace[]; reels: ConsoleReel[]; now: number }) {
  const sorted = [...workspaces].sort((a, b) => Number(a.id === 'personal') - Number(b.id === 'personal') || a.name.localeCompare(b.name));
  return (
    <table className="oc-table">
      <thead><tr><th>Customer</th><th>Field</th><th>Engines</th><th>Reels this month</th><th className="num">Spent this month</th><th>Status</th></tr></thead>
      <tbody>{sorted.map((workspace) => {
        const limit = workspace.limitThisMonth ?? workspace.reelsPerMonth; const niche = workspace.niche ?? 'dental'; const st = customerStatus(workspace, reels, now);
        return (
          <tr key={workspace.id} onClick={() => go(`customer-${encodeURIComponent(workspace.id)}`)} className="oc-row-link">
            <td className="oc-cell-main"><a href={`#customer-${encodeURIComponent(workspace.id)}`} className="oc-name"><span className="oc-avatar" aria-hidden="true">{NICHE_ICON[niche]}</span>{workspace.name}{workspace.id === 'personal' && <small> (own)</small>}</a></td>
            <td data-label="Field"><span className="oc-pill field">{NICHE_LABEL[niche]}</span></td>
            <td data-label="Engines"><span className={`oc-pill ${workspace.effectiveProfile === 'in-house' ? 'outline' : ''}`}>{workspace.effectiveProfile ? PROFILE_LABEL[workspace.effectiveProfile] : 'Off'}</span></td>
            <td data-label="Reels this month">{limit ? <div className="oc-meter"><span>{workspace.reelsThisMonth} / {limit}</span><div><i style={{ width: `${Math.min(100, (workspace.reelsThisMonth / limit) * 100)}%` }} /></div></div> : <span>{workspace.reelsThisMonth}</span>}</td>
            <td className="num" data-label="Spent this month">{inr(workspace.costThisMonth.costUsd)}</td>
            <td data-label="Status"><span className={`oc-status ${st.tone}`}>{st.label}</span></td>
          </tr>
        );
      })}</tbody>
    </table>
  );
}

/* ---------- Cost chart: one bar per finished reel, dashed target line ---------- */
function CostChart({ reels, now }: { reels: ConsoleReel[]; now: number }) {
  const points = reels.filter((r) => r.state === 'completed' && r.finishedAt && now - r.finishedAt < 30 * DAY && r.cost.apiUsd > 0)
    .sort((a, b) => a.finishedAt! - b.finishedAt!).map((r) => ({ reel: r, value: r.cost.apiUsd * USD_TO_INR }));
  const [hover, setHover] = useState<number | null>(null);
  // Draw at the box's real width so text stays 12px instead of scaling with the SVG.
  const box = useRef<HTMLDivElement>(null); const [W, setW] = useState(760);
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const measure = () => setW(Math.max(260, Math.round(el.clientWidth)));
    measure(); const ro = new ResizeObserver(measure); ro.observe(el); return () => ro.disconnect();
  }, [points.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!points.length) return <p className="oc-empty">No finished reels in the last 30 days yet.</p>;
  const H = 220, left = 48, right = 12, top = 14, bottom = 28;
  const max = Math.max(TARGET_INR * 1.15, ...points.map((p) => p.value)) * 1.08;
  const step = max > 400 ? 100 : 50; const ticks = Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);
  const y = (v: number) => top + (H - top - bottom) * (1 - v / max);
  const slot = (W - left - right) / points.length; const barW = Math.max(4, Math.min(36, slot - 6));
  const avg = points.reduce((s, p) => s + p.value, 0) / points.length; const over = points.filter((p) => p.value > TARGET_INR).length;
  return (
    <div className="oc-chart">
      <p className="oc-chart-sum"><strong>₹{Math.round(avg)}</strong> average over {points.length} reel{points.length === 1 ? '' : 's'} · {over ? `${over} above the ₹${TARGET_INR} target` : `all under the ₹${TARGET_INR} target`}</p>
      <div className="oc-chart-box" ref={box}>
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`Cost per reel, ${points.length} reels, average ₹${Math.round(avg)}`} onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => <g key={t}><line x1={left} x2={W - right} y1={y(t)} y2={y(t)} className="grid" /><text x={left - 8} y={y(t) + 4} className="tick" textAnchor="end">₹{t}</text></g>)}
          <line x1={left} x2={W - right} y1={y(TARGET_INR)} y2={y(TARGET_INR)} className="target" />
          <text x={W - right} y={y(TARGET_INR) - 6} className="target-label" textAnchor="end">Target ₹{TARGET_INR}</text>
          {points.map((p, i) => {
            const cx = left + slot * i + slot / 2; const h = Math.max(2, y(0) - y(p.value));
            return <g key={p.reel.id} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => setHover(i)} tabIndex={0} aria-label={`${p.reel.name}: ₹${Math.round(p.value)}`}>
              <rect x={left + slot * i} y={top} width={slot} height={H - top - bottom} fill="transparent" />
              <path className={`bar${hover === i ? ' on' : ''}`} d={`M${cx - barW / 2},${y(0)} V${y(0) - h + 4} q0,-4 4,-4 h${barW - 8} q4,0 4,4 V${y(0)} Z`} />
            </g>;
          })}
          <line x1={left} x2={W - right} y1={y(0)} y2={y(0)} className="axis" />
          <text x={left} y={H - 8} className="tick">{date(points[0].reel.finishedAt)}</text>
          <text x={W - right} y={H - 8} className="tick" textAnchor="end">{date(points.at(-1)!.reel.finishedAt)}</text>
        </svg>
        {hover !== null && (() => { const p = points[hover]; const leftPct = ((left + slot * hover + slot / 2) / W) * 100; return (
          <div className="oc-tip" style={{ left: `${leftPct}%` }}>
            <strong>{p.reel.name}</strong><span>{date(p.reel.finishedAt)}{p.reel.seconds ? ` · ${Math.round(p.reel.seconds)} s` : ''}</span>
            <span>Paid APIs: <b>₹{Math.round(p.value)}</b></span><span>Actually paid: ₹{Math.round(p.reel.cost.costUsd * USD_TO_INR)}</span>
          </div>); })()}
      </div>
      <details className="oc-table-view"><summary>Show as a table</summary>
        <table className="oc-table small"><thead><tr><th>Reel</th><th>Finished</th><th className="num">Paid APIs</th><th className="num">Actually paid</th></tr></thead>
          <tbody>{points.map((p) => <tr key={p.reel.id}><td className="oc-cell-main">{p.reel.name}</td><td data-label="Finished">{date(p.reel.finishedAt)}</td><td className="num" data-label="Paid APIs">₹{Math.round(p.value)}</td><td className="num" data-label="Actually paid">{inr(p.reel.cost.costUsd)}</td></tr>)}</tbody></table>
      </details>
    </div>
  );
}

/* ---------- Customers ---------- */
function Customers({ data, act }: { data: ConsoleData; act: (work: () => Promise<string>) => Promise<void> }) {
  const [name, setName] = useState(''); const [niche, setNiche] = useState<Niche>('dental'); const [limit, setLimit] = useState('10');
  const [profile, setProfile] = useState<EngineProfile>('api');
  return (
    <>
      <header className="oc-head"><h1>Customers</h1></header>
      <section className="oc-card">
        <div className="oc-card-head"><h2>Add a customer</h2></div>
        <form className="oc-form-row" onSubmit={(e) => { e.preventDefault(); const n = name.trim(); void act(async () => { const created = await api.createWorkspace({ name: n, profile, niche, reelsPerMonth: Number(limit) || undefined }); go(`customer-${encodeURIComponent(created.id)}`); return `Added ${n}. Now add a login for them.`; }); setName(''); }}>
          <label>Practice name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Smile Dental, Kochi" required /></label>
          <label>Field<select value={niche} onChange={(e) => setNiche(e.target.value as Niche)}>{(Object.keys(NICHE_LABEL) as Niche[]).map((n) => <option key={n} value={n}>{NICHE_LABEL[n]}</option>)}</select></label>
          <label>Engines<select value={profile} onChange={(e) => setProfile(e.target.value as EngineProfile)}>{data.allowedProfiles.map((p) => <option key={p} value={p}>{p === 'api' ? 'API (customers)' : 'In-house (mine)'}</option>)}</select></label>
          <label>Reels a month<input inputMode="numeric" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="No limit" /></label>
          <button type="submit" className="oc-btn primary" disabled={!name.trim()}>Add customer</button>
        </form>
      </section>
      <section className="oc-card"><CustomerTable workspaces={data.workspaces} reels={data.reels} now={data.now} /></section>
    </>
  );
}

function CustomerPage({ data, id, initialTab, act }: { data: ConsoleData; id: string; initialTab?: string; act: (work: () => Promise<string>) => Promise<void> }) {
  const workspace = data.workspaces.find((w) => w.id === id);
  const [tab, setTab] = useState<'overview' | 'reels' | 'brand' | 'logins'>(() => (['reels', 'brand', 'logins'].includes(initialTab ?? '') ? initialTab : 'overview') as 'overview');
  if (!workspace) return <><header className="oc-head"><a href="#customers" className="oc-crumb">Customers</a></header><p className="oc-empty">This customer was not found.</p></>;
  const niche = workspace.niche ?? 'dental'; const reels = data.reels.filter((r) => r.workspaceId === id);
  return (
    <>
      <header className="oc-head"><nav className="oc-crumb"><a href="#customers">Customers</a> › <span>{workspace.name}</span></nav></header>
      <section className="oc-card oc-customer-head">
        <span className="oc-avatar big" aria-hidden="true">{NICHE_ICON[niche]}</span>
        <div><h1>{workspace.name}</h1><div className="oc-pills"><span className="oc-pill field">{NICHE_LABEL[niche]}</span><span className="oc-pill">{workspace.effectiveProfile ? PROFILE_LABEL[workspace.effectiveProfile] : 'Engines off'}</span><span className={`oc-status ${customerStatus(workspace, data.reels, data.now).tone}`}>{customerStatus(workspace, data.reels, data.now).label}</span></div></div>
      </section>
      <div className="oc-tabs" role="tablist">{(['overview', 'reels', 'brand', 'logins'] as const).map((t) => (
        <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t === 'brand' ? 'Brand setup' : t[0].toUpperCase() + t.slice(1)}{t === 'reels' ? ` (${reels.length})` : t === 'logins' && workspace.id !== 'personal' ? ` (${workspace.members.length})` : ''}</button>
      ))}</div>
      {tab === 'overview' && <div className="oc-grid two">
        <PlanCard workspace={workspace} act={act} />
        <InstagramCard workspace={workspace} act={act} />
        <EnginesCard workspace={workspace} allowed={data.allowedProfiles} act={act} />
        {workspace.id !== 'personal' && <ReelTypesCard workspace={workspace} act={act} />}
        <ReelSpeedCard workspace={workspace} act={act} />
        <RenderComputerCard workspace={workspace} act={act} />
        <UsageCard workspace={workspace} />
        {(workspace.id !== 'personal' || workspace.members.length > 0) && <LoginsCard workspace={workspace} act={act} />}
      </div>}
      {tab === 'reels' && <section className="oc-card"><ReelTable reels={reels} workspaces={data.workspaces} hideCustomer /></section>}
      {tab === 'brand' && <section className="oc-card">
        <div className="oc-card-head"><h2>Field and reel look</h2></div>
        <label className="oc-inline">Field<select value={niche} onChange={(e) => { const next = e.target.value as Niche; void act(async () => { await api.updateWorkspace(workspace.id, { niche: next }); return `${workspace.name} now gets ${NICHE_LABEL[next]} ideas and look.`; }); }}>{(Object.keys(NICHE_LABEL) as Niche[]).map((n) => <option key={n} value={n}>{NICHE_LABEL[n]}</option>)}</select></label>
        {workspace.look && <LookPreview look={workspace.look} />}
        <p className="oc-muted">The field sets this week's ideas, caption and cover font and colours, the picture style, and which promises the review screen warns about.</p>
      </section>}
      {tab === 'brand' && <BrandSetup workspaceId={workspace.id} toast={(text) => void act(async () => text)} />}
      {/* Personal: the owner signs in with the owner login, but logins added here (e.g. jithu) are listed too (owner, 2026-12-08). */}
      {tab === 'logins' && workspace.id === 'personal' && <p className="oc-muted">Your own account uses your owner login.{workspace.members.length ? ' Other logins for this account:' : ''}</p>}
      {tab === 'logins' && (workspace.id !== 'personal' || workspace.members.length > 0) && <LoginsCard workspace={workspace} act={act} />}
    </>
  );
}

/** The account's Instagram channel: finished reels are scheduled there through PostPilot. */
function InstagramCard({ workspace, act }: { workspace: AdminWorkspace; act: (work: () => Promise<string>) => Promise<void> }) {
  const [opening, setOpening] = useState(false);
  const open = () => { setOpening(true); void connectInstagram({ workspaceId: workspace.id }).catch((err) => { setOpening(false); void act(async () => { throw err; }); }); };
  return (
    <section className="oc-card">
      <div className="oc-card-head"><h2>Instagram</h2><small className="oc-muted">{workspace.instagram ? `@${workspace.instagram}` : 'Not linked'}</small></div>
      <p className="oc-muted">{workspace.instagram ? `Finished reels are scheduled to @${workspace.instagram}.` : 'Sign in to this account\'s Instagram once; then its reels can be scheduled there.'} The customer can also do this from their phone.</p>
      <button type="button" className="oc-btn primary block" disabled={opening} onClick={open}>{opening ? 'Opening Instagram…' : workspace.instagram ? 'Reconnect Instagram' : 'Connect Instagram'}</button>
      {workspace.instagram && <button type="button" className="oc-btn block" onClick={() => void act(async () => { await api.updateWorkspace(workspace.id, { instagram: '' }); return `Instagram unlinked from ${workspace.name}.`; })}>Unlink</button>}
    </section>
  );
}

function PlanCard({ workspace, act }: { workspace: AdminWorkspace; act: (work: () => Promise<string>) => Promise<void> }) {
  const [limit, setLimit] = useState(String(workspace.reelsPerMonth ?? ''));
  useEffect(() => setLimit(String(workspace.reelsPerMonth ?? '')), [workspace.reelsPerMonth]);
  const thisMonth = workspace.limitThisMonth ?? workspace.reelsPerMonth;
  const extra = thisMonth && workspace.reelsPerMonth ? thisMonth - workspace.reelsPerMonth : 0;
  return (
    <section className="oc-card">
      <div className="oc-card-head"><h2>Plan</h2><small className="oc-muted">{workspace.reelsPerMonth ? `${workspace.reelsPerMonth} reels a month` : 'No monthly limit'}</small></div>
      <div className="oc-kv"><span>Used this month</span><strong>{workspace.reelsThisMonth}{thisMonth ? ` of ${thisMonth}` : ''}</strong></div>
      {extra > 0 && <div className="oc-kv"><span>Extra this month</span><strong>+{extra}</strong></div>}
      <label className="oc-inline">Monthly reels<input inputMode="numeric" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="No limit"
        onBlur={() => { if (limit !== String(workspace.reelsPerMonth ?? '')) void act(async () => { await api.updateWorkspace(workspace.id, { reelsPerMonth: Number(limit) || 0 }); return 'Monthly reels saved.'; }); }} /></label>
      {workspace.reelsPerMonth ? <button type="button" className="oc-btn primary block" onClick={() => void act(async () => { await api.addExtraReels(workspace.id, 5); return `Added 5 reels for ${workspace.name} this month.`; })}>Add 5 reels this month</button> : null}
      <small className="oc-muted">Extra reels are for this month only. Their phone gets a notification.</small>
    </section>
  );
}

function ReelSpeedCard({ workspace, act }: { workspace: AdminWorkspace; act: (work: () => Promise<string>) => Promise<void> }) {
  const current = workspace.reelSpeed ?? (workspace.id === 'ananthu' ? 1.15 : 1);
  return (
    <section className="oc-card">
      <div className="oc-card-head"><h2>Reel speed</h2><small className="oc-muted">{current === 1 ? 'As recorded' : `${current}x`}</small></div>
      <div className="oc-segment" role="radiogroup" aria-label="Reel speed">{[1, 1.05, 1.1, 1.15, 1.2].map((speed) => (
        <button key={speed} type="button" role="radio" aria-checked={current === speed} className={current === speed ? 'on' : ''}
          onClick={() => current !== speed && void act(async () => { await api.updateWorkspace(workspace.id, { reelSpeed: speed }); return `${workspace.name}'s new reels will come out at ${speed === 1 ? 'normal speed' : `${speed}x`}.`; })}>{speed === 1 ? '1x' : `${speed}x`}</button>
      ))}</div>
      <small className="oc-muted">Every new reel of this account is finished at this speed (voice keeps its pitch). Finished reels keep theirs; they can still change it on the reel screen.</small>
    </section>
  );
}

function RenderComputerCard({ workspace, act }: { workspace: AdminWorkspace; act: (work: () => Promise<string>) => Promise<void> }) {
  const [computers, setComputers] = useState<ComputersData['computers']>([]);
  useEffect(() => { void api.computers().then((d) => setComputers(d.computers)).catch(() => undefined); }, []);
  const current = workspace.renderOn || 'default';
  const others = computers.filter((c) => !c.hub && c.enabled);
  const name = (id: string) => id === 'default' ? 'the default (Computers page)' : id === 'hub' ? 'This laptop (hub)' : id === 'auto' ? 'Any free computer' : computers.find((c) => c.id === id)?.name ?? id;
  return (
    <section className="oc-card">
      <div className="oc-card-head"><h2>Render computer</h2><small className="oc-muted">{name(current)}</small></div>
      <select value={current} aria-label="Render computer" onChange={(e) => { const next = e.target.value; void act(async () => { await api.updateWorkspace(workspace.id, { renderOn: next }); return `${workspace.name}'s reels now render on ${name(next)}.`; }); }}>
        <option value="default">Default (as on the Computers page)</option>
        <option value="hub">This laptop (hub)</option>
        {others.map((c) => <option key={c.id} value={c.id}>{c.name}{c.online ? '' : ' (offline now)'}</option>)}
        <option value="auto">Any free computer</option>
      </select>
      <small className="oc-muted"> Cutting, captions and the final video of this account's reels run here. A render computer also makes their pictures when it has ChatGPT.</small>
    </section>
  );
}

function ReelTypesCard({ workspace, act }: { workspace: AdminWorkspace; act: (work: () => Promise<string>) => Promise<void> }) {
  const on = Boolean(workspace.stickReels);
  return (
    <section className="oc-card">
      <div className="oc-card-head"><h2>Reel types</h2></div>
      <div className="oc-kv"><span>Talk to camera</span><strong>Always on</strong></div>
      <label className="oc-inline"><span>Stick-figure reels <small className="oc-muted">(AI script + voice, their own face)</small></span>
        <input type="checkbox" checked={on} onChange={() => void act(async () => { await api.updateWorkspace(workspace.id, { stickReels: !on }); return on ? `Stick reels switched off for ${workspace.name}.` : `${workspace.name} can now make stick reels from their app.`; })} style={{ width: 22, height: 22 }} /></label>
      <label className="oc-inline"><span>Redo a step <small className="oc-muted">(go back to any step of a finished reel)</small></span>
        <input type="checkbox" checked={Boolean(workspace.redoSteps)} onChange={() => void act(async () => { await api.updateWorkspace(workspace.id, { redoSteps: !workspace.redoSteps }); return workspace.redoSteps ? `${workspace.name} can no longer redo steps.` : `${workspace.name} can now redo any step of a reel.`; })} style={{ width: 22, height: 22 }} /></label>
      <label className="oc-inline"><span>Edit video <small className="oc-muted">(cut lines and switch pictures off on a finished camera reel, before it posts)</small></span>
        <input type="checkbox" checked={Boolean(workspace.videoEditor)} onChange={() => void act(async () => { await api.updateWorkspace(workspace.id, { videoEditor: !workspace.videoEditor }); return workspace.videoEditor ? `${workspace.name} no longer sees Edit video.` : `${workspace.name} can now edit their reels on the phone.`; })} style={{ width: 22, height: 22 }} /></label>
      <label className="oc-inline"><span>Good mic <small className="oc-muted">(only level the voice: no noise removal, EQ or voice cleaning)</small></span>
        <input type="checkbox" checked={Boolean(workspace.studioMic)} onChange={() => void act(async () => { await api.updateWorkspace(workspace.id, { studioMic: !workspace.studioMic }); return workspace.studioMic ? `${workspace.name}'s voice gets the full clean-up again.` : `${workspace.name}'s good-mic voice is now kept as recorded (only levelled).`; })} style={{ width: 22, height: 22 }} /></label>
      <label className="oc-inline"><span>Uploads as face + pictures <small className="oc-muted">(a camera video goes through the same edit as the face + voice reels; "Talking video" can still be picked)</small></span>
        <input type="checkbox" checked={Boolean(workspace.facePictures)} onChange={() => void act(async () => { await api.updateWorkspace(workspace.id, { facePictures: !workspace.facePictures }); return workspace.facePictures ? `${workspace.name}'s uploads start as a talking video again.` : `${workspace.name}'s uploads now start as face + pictures.`; })} /></label>
      <label className="oc-inline"><span>Clip library <small className="oc-muted">("My clips" in their app: real clips of the doctor, used in their AI reels in place of AI face moments; a scene not filmed yet is made by AI)</small></span>
        <input type="checkbox" checked={Boolean(workspace.clipLibrary)} onChange={() => void act(async () => { await api.updateWorkspace(workspace.id, { clipLibrary: !workspace.clipLibrary }); return workspace.clipLibrary ? `${workspace.name}'s clip library is off.` : `${workspace.name} now has "My clips" in their app.`; })} /></label>
      <small className="oc-muted">Stick reels need the account's stick-reel faces (Brand setup → Stick-reel faces). {workspace.profile === 'api' ? 'API account: pictures use Gemini, never your ChatGPT.' : 'In-house: uses your Claude CLI and ChatGPT.'}</small>
      <CutawaysCard workspace={workspace} act={act} />
    </section>
  );
}

/** Cartoon cut-aways in this account's talk-to-camera reels (owner, 2026-12-03): Pixar clips (~40%) + stick scenes. */
function CutawaysCard({ workspace, act }: { workspace: AdminWorkspace; act: (work: () => Promise<string>) => Promise<void> }) {
  const current = workspace.cutaways;
  const value = current ?? { pixar: { on: false, share: 0.4 }, stick: { on: false, maxScenes: 2 } };
  const save = (next: CutawaySwitches, message: string) => void act(async () => { await api.updateWorkspace(workspace.id, { cutaways: next.pixar.on || next.stick.on ? next : null }); return message; });
  const api_ = workspace.profile === 'api';
  return (
    <div style={{ marginTop: 14, borderTop: '1px solid rgba(0,0,0,0.08)', paddingTop: 12 }}>
      <div className="oc-kv"><span>Cartoon scenes in camera reels</span><strong>{current ? 'Allowed' : 'Not offered'}</strong></div>
      <label className="oc-inline"><span>Offer Pixar clips <small className="oc-muted">(she turns them on per reel and picks 20–50%; Codex keyframes + Google Flow credits)</small></span>
        <input type="checkbox" disabled={api_} checked={value.pixar.on} onChange={() => save({ ...value, pixar: { ...value.pixar, on: !value.pixar.on } }, value.pixar.on ? `Pixar clips no longer offered to ${workspace.name}.` : `${workspace.name} can now add Pixar clips when making a reel.`)} style={{ width: 22, height: 22 }} /></label>
      <label className="oc-inline"><span>Offer stick-figure scenes <small className="oc-muted">(she turns them on per reel; needs Stick-reel faces)</small></span>
        <input type="checkbox" disabled={api_} checked={value.stick.on} onChange={() => save({ ...value, stick: { ...value.stick, on: !value.stick.on } }, value.stick.on ? `Stick scenes no longer offered to ${workspace.name}.` : `${workspace.name} can now add stick scenes when making a reel.`)} style={{ width: 22, height: 22 }} /></label>
      {value.stick.on && <label className="oc-inline"><span>Stick scenes per reel (up to)</span>
        <select value={String(value.stick.maxScenes)} aria-label="Stick scenes" onChange={(e) => save({ ...value, stick: { ...value.stick, maxScenes: Number(e.target.value) } }, `Up to ${e.target.value} stick scenes per reel for ${workspace.name}.`)}>
          {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
        </select></label>}
      <small className="oc-muted">{api_ ? 'API accounts cannot use cut-aways (Flow and Codex run on your subscriptions).' : 'Pixar characters come from Brand setup\'s cast folder (brands/<id>/pixar-cast). Flow uses the clinic\'s Flow account, else the story-reels one.'}</small>
    </div>
  );
}

function EnginesCard({ workspace, allowed, act }: { workspace: AdminWorkspace; allowed: EngineProfile[]; act: (work: () => Promise<string>) => Promise<void> }) {
  return (
    <section className="oc-card">
      <div className="oc-card-head"><h2>Engines</h2></div>
      <div className="oc-segment" role="radiogroup" aria-label="Engines">{(['api', 'in-house'] as EngineProfile[]).map((p) => (
        <button key={p} type="button" role="radio" aria-checked={workspace.profile === p} className={workspace.profile === p ? 'on' : ''} disabled={!allowed.includes(p)}
          onClick={() => workspace.profile !== p && void act(async () => { await api.updateWorkspace(workspace.id, { profile: p }); return `${workspace.name} now uses ${p === 'api' ? 'API keys' : 'in-house engines'}.`; })}>{p === 'api' ? 'API keys' : 'In-house'}</button>
      ))}</div>
      <p className="oc-muted">{workspace.profile === 'api' ? 'Claude API + Gemini. Never uses your subscriptions.' : 'Your Claude/Codex CLI subscriptions and ChatGPT in Chrome on this computer. For your own clinic only.'}</p>
    </section>
  );
}

const TASK_LABEL: Record<string, string> = { transcribe: 'Speech to text', clean: 'Cleaning', review: 'Review redo', 'broll-plan': 'Picture plan', 'broll-images': 'Pictures', edit: 'Cutting', captions: 'Captions', compose: 'Final render', package: 'Cover & caption' };
function UsageCard({ workspace }: { workspace: AdminWorkspace }) {
  const tasks = Object.entries(workspace.costThisMonth.byTask).map(([task, v]) => ({ task, value: v.apiUsd })).filter((t) => t.value > 0).sort((a, b) => b.value - a.value);
  const total = tasks.reduce((s, t) => s + t.value, 0);
  return (
    <section className="oc-card">
      <div className="oc-card-head"><h2>Usage this month</h2><span className="oc-pill">{inr(workspace.costThisMonth.costUsd)} paid · {inr(total)} on paid APIs</span></div>
      {tasks.length ? <ul className="oc-bars">{tasks.map((t) => (
        <li key={t.task}><span>{TASK_LABEL[t.task] ?? t.task}</span><div><i style={{ width: `${(t.value / total) * 100}%` }} /></div><b>{inr(t.value)} <small>({Math.round((t.value / total) * 100)}%)</small></b></li>
      ))}</ul> : <p className="oc-empty">No reels this month yet.</p>}
      <small className="oc-muted">Shown at paid-API prices, so in-house and API accounts compare fairly.</small>
    </section>
  );
}

function LoginsCard({ workspace, act }: { workspace: AdminWorkspace; act: (work: () => Promise<string>) => Promise<void> }) {
  const [username, setUsername] = useState(''); const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState('');
  const [shown, setShown] = useState(''); const [copied, setCopied] = useState('');
  const copy = (name: string, text: string) => { void navigator.clipboard?.writeText(text).then(() => { setCopied(name); window.setTimeout(() => setCopied(''), 1500); }, () => setShown(name)); };
  return (
    <section className="oc-card">
      <div className="oc-card-head"><h2>Logins</h2></div>
      {workspace.members.length ? <ul className="oc-logins">{workspace.members.map((m) => (
        <li key={m.username}><span>👤 <strong>{m.username}</strong> <small className="oc-muted">since {date(Date.parse(m.createdAt))}</small>
          {/* The password an admin set (owner, 2026-12-08), hidden until asked for; older logins have none saved. */}
          <br /><small className="oc-muted">Password: {m.password
            ? <><code>{shown === m.username ? m.password : '••••••••••'}</code> <button type="button" className="oc-link" onClick={() => setShown(shown === m.username ? '' : m.username)}>{shown === m.username ? 'Hide' : 'Show'}</button> <button type="button" className="oc-link" onClick={() => copy(m.username, `Username: ${m.username}\nPassword: ${m.password}`)}>{copied === m.username ? 'Copied' : 'Copy login'}</button></>
            : 'not saved (set a new one below to see it here)'}</small></span>
          {confirm === m.username
            ? <span><button type="button" className="oc-link danger" onClick={() => { setConfirm(''); void act(async () => { await api.removeMember(m.username); return `Removed ${m.username}.`; }); }}>Remove</button> <button type="button" className="oc-link" onClick={() => setConfirm('')}>Cancel</button></span>
            : <button type="button" className="oc-link" onClick={() => setConfirm(m.username)}>Remove…</button>}
        </li>
      ))}</ul> : <p className="oc-empty">No logins yet. Add one and send them the username and password.</p>}
      <form className="oc-form-row" onSubmit={(e) => { e.preventDefault(); const u = username.trim(); void act(async () => { await api.addMember(workspace.id, u, password); return `Login saved for ${u}. Send them the username and password.`; }); setUsername(''); setPassword(''); }}>
        <label>Username<input value={username} onChange={(e) => setUsername(e.target.value)} autoCapitalize="none" autoComplete="off" placeholder="drmeera" /></label>
        <label>Password (10+ characters)<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /></label>
        <button type="submit" className="oc-btn" disabled={!username.trim() || password.length < 10}>Add or reset login</button>
      </form>
    </section>
  );
}

/* ---------- Reels ---------- */
const STATE_LABEL: Record<string, [string, Status['tone']]> = { completed: ['Ready', 'good'], running: ['Making', 'info'], review: ['Waiting for check', 'warn'], failed: ['Error', 'warn'], stopped: ['Stopped', 'muted'], idle: ['Not started', 'muted'] };
function ReelsPage({ data }: { data: ConsoleData }) {
  const [who, setWho] = useState('all');
  const reels = useMemo(() => data.reels.filter((r) => who === 'all' || r.workspaceId === who), [data.reels, who]);
  return (
    <>
      <header className="oc-head"><h1>Reels</h1>
        <label className="oc-inline">Customer<select value={who} onChange={(e) => setWho(e.target.value)}><option value="all">Everyone</option>{data.workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></label>
      </header>
      <section className="oc-card"><ReelTable reels={reels} workspaces={data.workspaces} /></section>
    </>
  );
}
function ReelTable({ reels, workspaces, hideCustomer = false }: { reels: ConsoleReel[]; workspaces: AdminWorkspace[]; hideCustomer?: boolean }) {
  if (!reels.length) return <p className="oc-empty">No reels yet.</p>;
  return (
    <div className="oc-table-wrap"><table className="oc-table">
      <thead><tr><th>Reel</th>{!hideCustomer && <th>Customer</th>}<th>Status</th><th>Finished</th><th className="num">Length</th><th className="num">Paid APIs</th><th className="num">Actually paid</th><th className="num">AI faces</th><th /></tr></thead>
      <tbody>{reels.map((r) => {
        const [label, tone] = r.postedAt ? ['Posted', 'good' as const] : STATE_LABEL[r.state] ?? [r.state, 'muted' as const];
        return (
          <tr key={r.id}>
            <td className="oc-reel-cell oc-cell-main"><span className="oc-name" title={r.name}>{r.coverUrl ? <img className="oc-thumb" src={r.coverUrl} alt="" loading="lazy" /> : <span className="oc-thumb empty" aria-hidden="true">▶</span>}<span className="oc-reel-name"><span className="oc-ellipsis">{r.name}</span>{r.state === 'running' && r.step && <small className="oc-muted"><br />{r.step}</small>}{r.state === 'failed' && r.error && <small className="oc-error"><br />{r.error.slice(0, 90)}</small>}</span></span></td>
            {!hideCustomer && <td data-label="Customer">{workspaces.find((w) => w.id === r.workspaceId)?.name ?? r.workspaceId}</td>}
            <td data-label="Status"><span className={`oc-status ${tone}`}>{label}</span></td>
            <td data-label="Finished">{date(r.finishedAt)}</td>
            <td className="num" data-label="Length">{r.seconds ? `${Math.round(r.seconds)} s` : '—'}</td>
            <td className="num" data-label="Paid APIs">{r.cost.apiUsd ? inr(r.cost.apiUsd) : '—'}</td>
            <td className="num" data-label="Actually paid">{r.cost.apiUsd ? inr(r.cost.costUsd) : '—'}</td>
            <td className="num" data-label="AI faces"><FaceCost faces={r.cost.faces} /></td>
            <td className="oc-cell-action"><a className="oc-link" href={phoneLink(`reel-${r.id}`)} target="_blank" rel="noreferrer">Open ›</a></td>
          </tr>
        );
      })}</tbody>
    </table></div>
  );
}

/** What a reel's AI face clips cost on Modal, and which Modal account paid for how many. "≈" until Modal's bill settles it. */
function FaceCost({ faces }: { faces?: UsageSummary['faces'] }) {
  if (!faces?.clips) return <>—</>;
  const short = (name: string) => name.startsWith("This server's login (") ? name.slice(21, -1) : name;
  const who = Object.entries(faces.byAccount).map(([name, v]) => `${short(name)}: ${v.clips} clip${v.clips === 1 ? '' : 's'} ${inr(v.usd)}`).join(' · ');
  const source = faces.estimated ? "estimate until Modal's bill shows it (about an hour)" : "from Modal's bill";
  return <span title={`${faces.clips} face clip${faces.clips === 1 ? '' : 's'} · ${who} · ${source}`}>
    {faces.estimated ? '≈' : ''}{inr(faces.usd)}<small className="oc-muted" style={{ display: 'block' }}>{who}</small></span>;
}

/* ---------- Niche packs ---------- */
function PacksPage({ data }: { data: ConsoleData }) {
  return (
    <>
      <header className="oc-head"><h1>Niche packs</h1></header>
      <p className="oc-muted">Each field has its own font, colours, picture style and wording rules. A customer's field (on their page) picks the pack.</p>
      <div className="oc-grid two">{data.packs.map((pack) => {
        const users = data.workspaces.filter((w) => (w.niche ?? 'dental') === pack.id);
        return (
          <section key={pack.id} className="oc-card">
            <div className="oc-card-head"><h2>{NICHE_ICON[pack.id]} {pack.label}</h2><small className="oc-muted">{users.length ? users.map((w) => w.name).join(', ') : 'No customers yet'}</small></div>
            <LookPreview look={pack} />
            <details><summary>Picture style and hashtags</summary><p className="oc-small">{pack.artDirection}</p><p className="oc-small">{pack.hashtags.join(' ')}</p></details>
          </section>
        );
      })}</div>
    </>
  );
}

/** Instagram scheduling runs in PostPilot; connecting it is one Allow click (no API key to copy). */
function PostPilotCard({ status, act }: { status: SystemStatus; act: (work: () => Promise<string>) => Promise<void> }) {
  const pp = status.postpilot;
  const [url, setUrl] = useState(pp?.url ?? '');
  const [opening, setOpening] = useState(false);
  useEffect(() => setUrl(pp?.url ?? ''), [pp?.url]);
  const connect = () => { setOpening(true); void api.pairPostPilot(url.trim()).then((r) => window.location.assign(r.url)).catch((err) => { setOpening(false); void act(async () => { throw err; }); }); };
  return (
    <section className="oc-card">
      <div className="oc-card-head"><h2>📤 Instagram posting</h2><small className="oc-muted">{pp?.configured ? `Connected · ${pp.url}` : 'Not connected'}</small></div>
      <p className="oc-muted">Reels are scheduled through PostPilot, so they post even when this computer is off. Connect it once, then use Connect Instagram on each customer.</p>
      <label className="oc-inline">PostPilot address<input className="wide" value={url} placeholder="https://postpilot.example.workers.dev" onChange={(e) => setUrl(e.target.value)} /></label>
      <button type="button" className="oc-btn primary block" disabled={opening || !url.trim()} onClick={connect}>{opening ? 'Opening PostPilot…' : pp?.configured ? 'Connect again' : 'Connect PostPilot'}</button>
    </section>
  );
}

/* ---------- AI engines ---------- */
function EnginesPage({ data, status, onStatus, act }: { data: ConsoleData; status: SystemStatus | null; onStatus: (s: SystemStatus) => void; act: (work: () => Promise<string>) => Promise<void> }) {
  const [anthropicKey, setAnthropicKey] = useState(''); const [geminiKey, setGeminiKey] = useState('');
  const [checks, setChecks] = useState<{ anthropic: KeyCheck; gemini: KeyCheck } | null>(null); const [checking, setChecking] = useState(false);
  if (!status) return <><header className="oc-head"><h1>AI engines</h1></header><p className="oc-muted">Loading…</p></>;
  const api_ = status.apiEngines; const t = status.textModels;
  const engine = (choice: { provider: string; model: string; effort?: string }) => `${PROVIDER_LABEL[choice.provider] ?? choice.provider}${choice.model ? ` · ${choice.model}` : ''}${choice.effort ? ` · ${choice.effort}` : ''}`;
  const cliOk = (provider: string) => provider === 'claude-cli' ? status.claude.authenticated : provider === 'codex-cli' ? status.codex.authenticated : provider === 'agy-cli' ? status.agy.installed : true;
  const save = (body: Record<string, string>, done: string) => act(async () => { onStatus(await api.saveSettings(body)); return done; });
  return (
    <>
      <header className="oc-head"><h1>AI engines</h1></header>
      <PostPilotCard status={status} act={act} />
      <div className="oc-grid two">
        <section className="oc-card">
          <div className="oc-card-head"><h2>💻 In-house <small className="oc-muted">your own clinic</small></h2></div>
          <dl className="oc-engines">
            <dt>Cleaning</dt><dd><EngineRow choice={t.clean} keys={{ provider: 'cleanProvider', model: 'cleanModel', effort: 'cleanEffort' }} save={save} ok={cliOk(t.clean.provider)} /></dd>
            <dt>Planning</dt><dd><EngineRow choice={t.planning} keys={{ provider: 'planningProvider', model: 'planningModel', effort: 'planningEffort' }} save={save} ok={cliOk(t.planning.provider)} /></dd>
            <dt>Stick script</dt><dd><EngineRow choice={t.script ?? { provider: 'claude-cli', model: 'claude-sonnet-5-5', effort: 'high' }} keys={{ provider: 'scriptProvider', model: 'scriptModel', effort: 'scriptEffort' }} save={save} ok={cliOk(t.script?.provider ?? 'claude-cli')} /></dd>
            <dt>Pictures</dt><dd><EngineRow choice={{ provider: t.pictures?.provider === 'codex' ? 'codex-cli' : 'claude-cli', model: t.pictures?.model ?? '', effort: t.pictures?.effort }} providers={['claude-cli', 'codex-cli']} keys={{ provider: 'picturesProvider', model: 'picturesModel', effort: 'picturesEffort' }} save={(body, done) => save(body.picturesProvider ? { ...body, picturesProvider: body.picturesProvider === 'codex-cli' ? 'codex' : 'claude' } : body, done)} ok={cliOk(t.pictures?.provider === 'codex' ? 'codex-cli' : 'claude-cli')} />
              <small className="oc-muted">Drives ChatGPT in Chrome. Gemini pictures are picked per reel in the phone app.</small></dd>
            <dt>Speech to text</dt><dd>{status.transcription ? `${status.transcription.provider === 'gemini' ? 'Gemini' : 'ElevenLabs'} · ${status.transcription.model}` : '—'}</dd>
            <dt>Stick voice</dt><dd>Gemini TTS · voice and model in the stick app's Settings</dd>
            <dt>Sound effects</dt><dd><label className="oc-inline"><input type="checkbox" checked={status.onlineSounds !== false} onChange={(e) => void save({ onlineSounds: e.target.checked ? 'on' : 'off' }, e.target.checked ? 'Online sound effects on.' : 'Online sound effects off.')} /> Online sound effects</label>
              <small className="oc-muted">Real sounds that match the words (door slam, cash register, phone ringing…) from Openverse, saved after the first use. Off: only the built-in pack.</small></dd>
            <dt>Music</dt><dd><label className="oc-inline"><input type="checkbox" checked={status.musicDirector !== false} onChange={(e) => void save({ musicDirector: e.target.checked ? 'on' : 'off' }, e.target.checked ? 'Music director on.' : 'Music director off.')} /> Music director</label>
              <small className="oc-muted">Every new reel gets music that follows its story, from the cinematic library. Off: the old quiet loop.</small></dd>
          </dl>
          <small className="oc-muted">These are shared defaults: a step set on its own in 🧭 Pipelines uses that instead. Effort = how long the model thinks. Higher is slower and better. API providers use the keys on the right (OpenAI key in the <a href="/?advanced=1">advanced settings</a>).</small>
        </section>
        <section className="oc-card">
          <div className="oc-card-head"><h2>☁️ API <small className="oc-muted">customers</small></h2></div>
          <dl className="oc-engines">
            <dt>Text</dt><dd><ModelSelect provider="anthropic" allowDefault={false} value={api_?.anthropic.model ?? 'claude-opus-5-5'} onChange={(model) => void save({ apiTextModel: model }, 'Text model saved.')} />
              <select value={api_?.anthropic.effort || 'medium'} onChange={(e) => void save({ apiEffort: e.target.value }, 'Effort saved.')} aria-label="Effort">{EFFORT_LEVELS.map((e) => <option key={e} value={e}>{e}</option>)}</select></dd>
            <dt>Pictures</dt><dd>Gemini <ModelSelect provider="gemini" kind="image" allowDefault={false} value={api_?.gemini.imageModel ?? ''} onChange={(model) => void save({ geminiImageModel: model }, 'Picture model saved.')} /></dd>
            <dt>Speech to text</dt><dd>Gemini <ModelSelect provider="gemini" kind="stt" allowDefault={false} value={status.transcription?.model ?? ''} onChange={(model) => void save({ geminiSttModel: model }, 'Speech-to-text model saved.')} /></dd>
            <dt>Claude API key</dt><dd><KeyField configured={Boolean(api_?.anthropic.configured)} value={anthropicKey} onChange={setAnthropicKey} onSave={() => { void save({ anthropicApiKey: anthropicKey }, 'Claude API key saved.'); setAnthropicKey(''); }} check={checks?.anthropic} /></dd>
            <dt>Gemini key</dt><dd><KeyField configured={Boolean(api_?.gemini.configured)} value={geminiKey} onChange={setGeminiKey} onSave={() => { void save({ geminiApiKey: geminiKey }, 'Gemini key saved.'); setGeminiKey(''); }} check={checks?.gemini} /></dd>
          </dl>
          <button type="button" className="oc-btn block" disabled={checking} onClick={() => { setChecking(true); void api.testEngines().then(setChecks).catch((e) => setChecks({ anthropic: { ok: false, detail: String(e) }, gemini: { ok: false, detail: String(e) } })).finally(() => setChecking(false)); }}>{checking ? 'Checking…' : 'Check both keys (free)'}</button>
        </section>
      </div>
      <ModalAccountsCard act={act} />
      <section className="oc-card"><div className="oc-card-head"><h2>Cost per reel</h2><small className="oc-muted">Last 30 days · on paid APIs</small></div><CostChart reels={data.reels} now={data.now} /></section>
    </>
  );
}
/** Modal accounts that share the AI-face renders: they take turns of $30 each, a limit moves a clip on. */
function ModalAccountsCard({ act }: { act: (work: () => Promise<string>) => Promise<void> }) {
  const [data, setData] = useState<ModalAccounts | null>(null); const [err, setErr] = useState('');
  const [spend, setSpend] = useState<ModalSpend[] | null>(null); const [spendBusy, setSpendBusy] = useState(false);
  const loadSpend = useCallback((refresh = false) => { setSpendBusy(true); void api.modalSpend(refresh).then((r) => setSpend(r.spend), () => setSpend([])).finally(() => setSpendBusy(false)); }, []);
  useEffect(() => { loadSpend(); }, [loadSpend]);
  const [name, setName] = useState(''); const [tokenId, setTokenId] = useState(''); const [tokenSecret, setTokenSecret] = useState(''); const [adding, setAdding] = useState(false);
  const load = useCallback(() => api.modalAccounts().then((d) => { setData(d); setErr(''); }, (e) => setErr(e instanceof Error ? e.message : String(e))), []);
  const preparing = Boolean(data?.accounts.some((a) => a.models === 'preparing'));
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (!preparing) return; const timer = setInterval(() => void load(), 5000); return () => clearInterval(timer); }, [preparing, load]);
  const change = (work: () => Promise<ModalAccounts>, done: string) => act(async () => { setData(await work()); return done; });
  const add = () => {
    setAdding(true);
    void act(async () => { setData(await api.addModalAccount({ name, tokenId, tokenSecret })); setName(''); setTokenId(''); setTokenSecret(''); return 'Modal account added. Downloading the face models into it (15–40 min)…'; })
      .finally(() => setAdding(false));
  };
  const ready = data?.accounts.filter((a) => a.usable).length ?? 0;
  const enabledCount = data?.accounts.filter((a) => a.enabled).length ?? 0;
  const modelsLabel = (m: string) => m === 'ready' ? 'Ready' : m === 'preparing' ? 'Downloading models…' : m === 'failed' ? 'Download failed' : 'Needs models';
  const sub = { display: 'block' } as const;
  return (
    <section className="oc-card">
      <div className="oc-card-head"><h2>🎭 Modal accounts <small className="oc-muted">AI face renders</small></h2><small className="oc-muted">{data ? `${ready} ready · used in turns, $30 each` : ''}</small></div>
      <p className="oc-muted">Accounts take turns: one makes every face clip until it has used $30 this month, then the next one does. When all have used $30, a second round of $30 each starts. A new account joins the turns by itself. If an account hits a limit (credits, spend limit, a revoked token) the clip moves to the next one and that account rests for 30 minutes. A new account downloads the face models (~35 GB) once before it is used. Turn an account Off to stop using it: every clip then goes to the accounts that are On.</p>
      {err && <p className="oc-muted">{err}</p>}
      {data && data.accounts.length > 0 && <table className="oc-table">
        <thead><tr><th>Account</th><th>Token</th><th>Models</th><th>Now</th><th className="num">This month on Modal</th><th>Use</th><th /></tr></thead>
        <tbody>{data.accounts.map((a) => <tr key={a.id}>
          <td>{a.name}{a.untilUsd ? <small className="oc-muted" style={sub}>{`Its turn now, until $${a.untilUsd}`}</small> : null}</td>
          <td><code>{a.token}</code></td>
          <td><span className={`oc-status ${a.models === 'ready' ? 'good' : a.models === 'failed' ? 'warn' : 'muted'}`} title={a.modelsDetail}>{modelsLabel(a.models)}</span>{a.models !== 'ready' && a.modelsDetail && <small className="oc-muted" style={sub}>{a.modelsDetail}</small>}</td>
          <td>{!a.enabled ? <span className="oc-status muted">Off · not used</span> : a.restingUntil ? <span className="oc-status warn" title={a.restReason}>Resting · hit a limit</span> : a.running ? `${a.running} rendering` : 'idle'}<small className="oc-muted" style={sub}>{a.clips} clip{a.clips === 1 ? '' : 's'} since restart{a.failures ? ` · ${a.failures} failed` : ''}</small></td>
          <td className="num"><SpendCell spend={spend?.find((x) => x.id === a.id)} loading={spend === null} /></td>
          <td><button type="button" role="switch" aria-checked={a.enabled} aria-label={`Use ${a.name}`} className={`oc-btn small${a.enabled ? ' primary' : ''}`}
            title={a.enabled ? 'On: face clips can go to this account. Press to turn it off.' : 'Off: never used, every clip goes to the other accounts. Press to turn it on.'}
            onClick={() => { if (a.enabled && enabledCount <= 1) { void act(async () => { throw new Error('This is the only account that is on. Turn another one on first, or faces cannot be made.'); }); return; }
              void change(() => api.updateModalAccount(a.id, { enabled: !a.enabled }), a.enabled ? `${a.name} is off: faces now use the other accounts only.` : `${a.name} is on again.`); }}>{a.enabled ? 'On' : 'Off'}</button></td>
          <td>{!a.server && <span className="oc-engine-row">
            {(a.models === 'failed' || a.models === 'missing') && <button type="button" className="oc-btn small" onClick={() => void change(() => api.prepareModalAccount(a.id), 'Downloading the face models…')}>Download models</button>}
            <button type="button" className="oc-btn small" onClick={() => { if (window.confirm(`Remove the Modal account "${a.name}" from PractiReel? Its account on modal.com is not touched.`)) void change(() => api.removeModalAccount(a.id), `${a.name} removed.`); }}>Remove</button>
          </span>}</td>
        </tr>)}</tbody>
      </table>}
      {data && !data.accounts.length && <p className="oc-muted">No Modal account yet, so AI faces cannot be made. Add one below.</p>}
      <div className="oc-engine-row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Whose account (e.g. Jithu)" aria-label="Account name" />
        <input value={tokenId} onChange={(e) => setTokenId(e.target.value)} placeholder="Token ID ak-…" autoComplete="off" aria-label="Modal token ID" />
        <input type="password" value={tokenSecret} onChange={(e) => setTokenSecret(e.target.value)} placeholder="Token secret as-…" autoComplete="off" aria-label="Modal token secret" />
        <button type="button" className="oc-btn primary small" disabled={adding || !name.trim() || !tokenId.trim() || !tokenSecret.trim()} onClick={add}>{adding ? 'Adding…' : 'Add account'}</button>
      </div>
      <small className="oc-muted">Token: modal.com → Settings → API Tokens → New Token. The secret is shown once; it stays on this server. "This month" is Modal's own bill: used = everything metered this month; below it, how much of that the free monthly credits covered (Modal gives $30 a month on the free Starter plan, so $0.03 covered means about $29.97 is left) and how much goes on the card. <button type="button" className="oc-link" disabled={spendBusy} onClick={() => loadSpend(true)}>{spendBusy ? 'Reading Modal…' : 'Read again'}</button></small>
    </section>
  );
}
function SpendCell({ spend, loading }: { spend?: ModalSpend; loading: boolean }) {
  if (loading) return <span className="oc-muted">…</span>;
  if (!spend || spend.error || spend.meteredUsd === undefined) return <span className="oc-muted" title={spend?.error}>—</span>;
  const usd = (n = 0) => `$${n.toFixed(2)}`;
  return <span title={`${inr(spend.meteredUsd)} used this month`}><b>{usd(spend.meteredUsd)}</b> used<small className="oc-muted" style={{ display: 'block' }}>{usd(spend.creditsUsd)} covered by free credits · {usd(spend.billedUsd)} on card</small></span>;
}
const EFFORT_LEVELS = ['low', 'medium', 'high', 'xhigh', 'max'];
const ENGINE_PROVIDERS = ['claude-cli', 'codex-cli', 'agy-cli', 'anthropic', 'openai', 'gemini'];
const PROVIDER_TITLE: Record<string, string> = { 'claude-cli': 'Claude CLI', 'codex-cli': 'Codex CLI', 'agy-cli': 'Antigravity CLI', anthropic: 'Claude API', openai: 'OpenAI API', gemini: 'Gemini API' };
/** Provider + model + effort for one pipeline step; saves each change straight away. */
function EngineRow({ choice, keys, save, ok, providers = ENGINE_PROVIDERS }: { choice: { provider: string; model: string; effort?: string }; keys: { provider: string; model: string; effort: string }; save: (body: Record<string, string>, done: string) => Promise<void> | void; ok: boolean; providers?: string[] }) {
  const noEffort = choice.provider === 'agy-cli';
  return (
    <span className="oc-engine-row">
      <select aria-label="Provider" value={choice.provider} onChange={(e) => void save({ [keys.provider]: e.target.value, [keys.model]: '' }, 'Engine saved.')}>
        {providers.map((p) => <option key={p} value={p}>{PROVIDER_TITLE[p] ?? p}</option>)}
      </select>
      <ModelSelect provider={choice.provider} value={choice.model} onChange={(model) => void save({ [keys.model]: model }, 'Model saved.')} />
      <select aria-label="Effort" value={noEffort ? '' : choice.effort || 'medium'} disabled={noEffort} title={noEffort ? 'Antigravity has no effort setting' : 'How long the model thinks'} onChange={(e) => void save({ [keys.effort]: e.target.value }, 'Effort saved.')}>
        {noEffort ? <option value="">no effort</option> : EFFORT_LEVELS.map((e) => <option key={e} value={e}>{e}</option>)}
      </select>
      {['claude-cli', 'codex-cli', 'agy-cli'].includes(choice.provider) && <Signed ok={ok} />}
    </span>
  );
}
function Signed({ ok }: { ok: boolean }) { return <span className={`oc-status ${ok ? 'good' : 'warn'}`}>{ok ? '✓ Signed in' : '! Not signed in'}</span>; }
function KeyField({ configured, value, onChange, onSave, check }: { configured: boolean; value: string; onChange: (v: string) => void; onSave: () => void; check?: KeyCheck }) {
  return (
    <div className="oc-key">
      <span className={`oc-status ${check ? (check.ok ? 'good' : 'warn') : configured ? 'good' : 'warn'}`} title={check?.detail}>{check ? (check.ok ? '✓ Works' : `! ${check.detail}`) : configured ? '✓ Saved' : '! Missing'}</span>
      <input type="password" value={value} onChange={(e) => onChange(e.target.value)} placeholder={configured ? 'Replace key…' : 'Paste key'} autoComplete="off" aria-label="New key" />
      <button type="button" className="oc-btn small" disabled={!value.trim()} onClick={onSave}>Save</button>
    </div>
  );
}

/* ---------- Work queue on this computer (server/governor.ts) ---------- */
const LANE_LABEL: Record<string, string> = { now: 'you are waiting', reel: 'reel', background: 'background' };
const minutes = (seconds: number) => seconds < 60 ? `${seconds} s` : seconds < 3600 ? `${Math.round(seconds / 60)} min` : `${Math.floor(seconds / 3600)} h ${Math.round((seconds % 3600) / 60)} min`;
function QueueCard() {
  const [queue, setQueue] = useState<QueueData | null>(null);
  useEffect(() => {
    const load = () => void api.queue().then(setQueue).catch(() => undefined);
    load(); const timer = setInterval(load, 5000); return () => clearInterval(timer);
  }, []);
  if (!queue) return null;
  const { cpu, reels } = queue;
  const item = (q: { label: string; cores?: number | 'all'; lane?: string; seconds: number }, i: number, waiting = false) => (
    <li key={i}><b>{q.label}</b> <small className="oc-muted">{q.cores ? `${q.cores === 'all' ? 'all cores' : `${q.cores} core${q.cores === 1 ? '' : 's'}`} · ` : ''}{q.lane ? `${LANE_LABEL[q.lane] ?? q.lane} · ` : ''}{waiting ? 'waiting ' : ''}{minutes(q.seconds)}</small></li>
  );
  return (
    <section className="oc-card">
      <div className="oc-card-head">
        <h2>Work queue <small className="oc-muted">this server</small></h2>
        <span className="oc-pill">{cpu.used}/{cpu.usable} cores busy{cpu.outside ? ` · ${cpu.outside} used by other programs` : ''}</span>
        {queue.draining && <span className="oc-status warn">Pausing for an app update</span>}
      </div>
      <p className="oc-muted">Start as many reels as you like (for example before you sleep): {reels.places} are made at a time and the rest wait in line, oldest first. Heavy work (cutting, captions, drawing, final video) waits for free cores on this {cpu.cores}-core server, so it never chokes; AI writing, pictures, voices and the face keep going meanwhile.</p>
      <div className="oc-queue">
        <div><h3>Reels in progress ({reels.active.length}/{reels.places})</h3>{reels.active.length ? <ul>{reels.active.map((q, i) => item(q, i))}</ul> : <p className="oc-muted">None</p>}
          {reels.waiting.length > 0 && <><h3>Reels in line ({reels.waiting.length})</h3><ol>{reels.waiting.map((q, i) => item(q, i, true))}</ol></>}</div>
        <div><h3>Using the cores now</h3>{cpu.running.length ? <ul>{cpu.running.map((q, i) => item(q, i))}</ul> : <p className="oc-muted">Idle</p>}
          {cpu.waiting.length > 0 && <><h3>Waiting for cores ({cpu.waiting.length})</h3><ol>{cpu.waiting.map((q, i) => item(q, i, true))}</ol></>}</div>
      </div>
    </section>
  );
}

/* ---------- Computers (render computers: this laptop + any number of nodes) ---------- */
const ENCODER_LABEL: Record<string, string> = { quicksync: 'Intel Quick Sync', videotoolbox: 'Apple VideoToolbox', x264: 'CPU (x264)' };
const OS_LABEL: Record<string, string> = { darwin: 'Mac', linux: 'Linux', win32: 'Windows' };
function ComputersPage({ act }: { act: (work: () => Promise<string>) => Promise<void> }) {
  const [data, setData] = useState<ComputersData | null>(null); const [error, setError] = useState('');
  const [name, setName] = useState(''); const [added, setAdded] = useState<{ name: string; token: string } | null>(null);
  const load = useCallback(async () => { try { setData(await api.computers()); setError(''); } catch (err) { setError(err instanceof Error ? err.message : String(err)); } }, []);
  useEffect(() => { void load(); const timer = setInterval(() => void load(), 5000); return () => clearInterval(timer); }, [load]);
  const run = (work: () => Promise<string>) => act(async () => { const message = await work(); await load(); return message; });
  if (!data) return <><header className="oc-head"><h1>Computers</h1></header><p className="oc-muted">{error || 'Loading…'}</p></>;
  const hubVersion = data.computers.find((c) => c.hub)?.info?.version;
  const now = Date.now();
  return (
    <>
      <header className="oc-head"><h1>Computers</h1></header>
      <p className="oc-muted">Reels are rendered one at a time per computer. This laptop keeps all reels, accounts and settings; other computers render (cutting, captions, the final video and stick-figure videos) and send the result back. When a reel names one computer, that computer also makes the reel's ChatGPT pictures and draws its stick scenes, if it shows "ChatGPT" below (Chrome signed in to ChatGPT, with Claude in Chrome).</p>
      <QueueCard />
      <section className="oc-card">
        <div className="oc-card-head"><h2>Where reels render</h2>{data.waiting > 0 && <span className="oc-pill">{data.waiting} waiting</span>}</div>
        <p className="oc-muted">Each customer has its own render computer: Customers → the customer → Render computer. New accounts use this laptop (hub).</p>
      </section>
      <section className="oc-card">
        <div className="oc-card-head"><h2>Render computers</h2></div>
        <table className="oc-table">
          <thead><tr><th>Computer</th><th>Status</th><th>Hardware</th><th>Now</th><th></th></tr></thead>
          <tbody>{data.computers.map((c) => {
            const state = !c.enabled ? { label: 'Off', tone: 'muted' } : !c.online ? { label: c.lastSeen ? `Offline · seen ${ago(c.lastSeen, now)}` : 'Not connected yet', tone: 'warn' } : c.busy ? { label: 'Rendering', tone: 'info' } : { label: 'Ready', tone: 'good' };
            const outdated = !c.hub && c.info?.version && hubVersion && c.info.version !== hubVersion;
            return (
              <tr key={c.id}>
                <td><b>{c.name}</b>{c.info && <><br /><small className="oc-muted">{OS_LABEL[c.info.platform] ?? c.info.platform} · {c.info.hostname}</small></>}</td>
                <td><span className={`oc-status ${state.tone}`}>{state.label}</span>{outdated && <><br /><small className="oc-muted">⚠ app version {c.info!.version}, hub {hubVersion}: update it</small></>}</td>
                <td>{c.info ? <small>{ENCODER_LABEL[c.info.encoder] ?? c.info.encoder} · {c.info.cpus} cores · {c.info.memoryGb} GB{c.info.chatgpt ? ` · ChatGPT (${(c.info.chatgptEngines ?? []).join(', ')})` : ''}<br /><span className="oc-muted">{c.info.cpuModel}</span></small> : <small className="oc-muted">—</small>}</td>
                <td><small>{c.tasks.map((t, i) => <span key={i}>{t.detail || t.kind}{typeof t.progress === 'number' && t.progress > 0 && t.progress < 1 ? ` · ${Math.round(t.progress * 100)}%` : ''}<br /></span>)}</small></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button type="button" className="oc-btn small" onClick={() => void run(async () => { await api.updateComputer(c.id, { enabled: !c.enabled }); return c.enabled ? `${c.name} will not get new renders.` : `${c.name} is on.`; })}>{c.enabled ? 'Turn off' : 'Turn on'}</button>
                  {!c.hub && <button type="button" className="oc-btn small" onClick={() => { if (window.confirm(`Remove ${c.name}? It stops getting renders and its key stops working.`)) void run(async () => { await api.updateComputer(c.id, { remove: true }); return `${c.name} removed.`; }); }}>Remove</button>}
                </td>
              </tr>
            );
          })}</tbody>
        </table>
      </section>
      <section className="oc-card">
        <div className="oc-card-head"><h2>Add a computer</h2></div>
        {added ? (
          <div>
            <p><b>{added.name}</b> is added. On that computer, set up the app with <code>docs/SETUP-render-computer.md</code> and use these two values. The key is shown only once.</p>
            <pre className="oc-code">{`PRACTIREEL_HUB_URL=${data.publicUrl}\nPRACTIREEL_NODE_TOKEN=${added.token}\nPRACTIREEL_NODE_NAME=${added.name}`}</pre>
            <button type="button" className="oc-btn small" onClick={() => { void navigator.clipboard?.writeText(`PRACTIREEL_HUB_URL=${data.publicUrl}\nPRACTIREEL_NODE_TOKEN=${added.token}\nPRACTIREEL_NODE_NAME=${added.name}\n`); }}>Copy</button>{' '}
            <button type="button" className="oc-btn small" onClick={() => setAdded(null)}>Done</button>
          </div>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); const wanted = name.trim(); if (!wanted) return; void act(async () => { const made = await api.addComputer(wanted); setAdded({ name: made.node.name, token: made.token }); setName(''); await load(); return `${made.node.name} added.`; }); }}>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name, e.g. MacBook" maxLength={40} aria-label="Computer name" />{' '}
            <button type="submit" className="oc-btn primary">Add computer</button>
          </form>
        )}
      </section>
    </>
  );
}

/* ---------- Free guides ---------- */
const GUIDE_STATE: Record<FreeGuide['state'], { label: string; tone: Status['tone'] }> = {
  working: { label: 'Being made', tone: 'info' }, publishing: { label: 'Publishing', tone: 'info' }, ready: { label: 'Ready to check', tone: 'warn' },
  failed: { label: 'Failed', tone: 'muted' }, published: { label: 'Live', tone: 'good' },
};
function GuidesPage({ act }: { act: (work: () => Promise<string>) => Promise<void> }) {
  const [guides, setGuides] = useState<FreeGuide[] | null>(null); const [error, setError] = useState('');
  const [idea, setIdea] = useState(''); const [notes, setNotes] = useState(''); const [file, setFile] = useState<File | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const load = useCallback(async () => { try { setGuides((await api.guides()).guides); setError(''); } catch (err) { setError(err instanceof Error ? err.message : String(err)); } }, []);
  useEffect(() => { void load(); }, [load]);
  const busy = guides?.some((g) => g.running) ?? false;
  useEffect(() => { if (!busy) return; const timer = setInterval(() => void load(), 4000); return () => clearInterval(timer); }, [busy, load]);
  const run = (work: () => Promise<string>) => act(async () => { const message = await work(); await load(); return message; });
  const submit = () => void run(async () => {
    const made = file ? await api.createGuidePdf(file, notes.trim()) : await api.createGuideIdea(idea.trim(), notes.trim());
    setIdea(''); setNotes(''); setFile(null); if (fileInput.current) fileInput.current.value = ''; setOpen(made.id);
    return file ? 'Claude is reading the PDF and writing the page.' : 'Claude is researching in Gemini and writing the guide.';
  });
  return (
    <>
      <header className="oc-head"><h1>Free guides</h1></header>
      <p className="oc-muted">Give a PDF or an idea. Claude researches it in Gemini (in this laptop's Chrome), writes the guide, and builds a FlossPost page with a PDF download. Check the preview, then Publish to get a link to share, like <a href="https://flosspost.srshti.co.in/free/clinic-trust/" target="_blank" rel="noreferrer">/free/clinic-trust/</a>.</p>
      <section className="oc-card">
        <div className="oc-card-head"><h2>New guide</h2></div>
        <form className="oc-guide-form" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <label className="oc-guide-drop">
            <input ref={fileInput} type="file" accept="application/pdf,.pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            {file ? <span>📄 <b>{file.name}</b> · {(file.size / 1e6).toFixed(1)} MB <button type="button" className="oc-btn small" onClick={(e) => { e.preventDefault(); setFile(null); if (fileInput.current) fileInput.current.value = ''; }}>Remove</button></span> : <span>📄 <b>Add a PDF</b> (its content becomes the page; the PDF is the download)</span>}
          </label>
          {!file && <><div className="oc-muted oc-small">or write the idea</div>
            <textarea value={idea} onChange={(e) => setIdea(e.target.value)} rows={3} placeholder="e.g. How to set up Harvey, the free AI sales assistant from the reel, step by step for beginners" aria-label="Guide idea" /></>}
          <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes for Claude (optional): audience, what to include, links…" aria-label="Notes for Claude" maxLength={2000} />
          <div><button type="submit" className="oc-btn primary" disabled={busy || (!file && idea.trim().length < 4)}>{file ? 'Make the page' : 'Research & make the guide'}</button>
            {busy && <small className="oc-muted"> One guide at a time: wait for the current one.</small>}</div>
        </form>
      </section>
      {error && <div className="oc-banner critical">Could not load: {error}</div>}
      {guides?.length === 0 && <p className="oc-muted">No guides yet.</p>}
      {guides?.map((g) => <GuideCard key={g.id} guide={g} open={open === g.id || g.running} onToggle={() => setOpen(open === g.id ? null : g.id)} run={run} />)}
    </>
  );
}
function GuideCard({ guide: g, open, onToggle, run }: { guide: FreeGuide; open: boolean; onToggle: () => void; run: (work: () => Promise<string>) => Promise<void> }) {
  const [feedback, setFeedback] = useState('');
  const state = GUIDE_STATE[g.state];
  const unpublished = g.publishedAt && g.state === 'ready';
  const share = async () => {
    if (!g.url) return '';
    if (navigator.share) { await navigator.share({ title: g.title, url: g.url }).catch(() => undefined); return ''; }
    await navigator.clipboard?.writeText(g.url); return 'Link copied.';
  };
  return (
    <section className="oc-card oc-guide">
      <div className="oc-card-head" onClick={onToggle} style={{ cursor: 'pointer' }}>
        <h2>{g.title || (g.kind === 'pdf' ? g.pdfName : g.idea?.slice(0, 80))}</h2>
        <span className={`oc-status ${state.tone}`}>{unpublished ? 'Changes not live' : state.label}</span>
      </div>
      <small className="oc-muted">{g.kind === 'pdf' ? `From PDF ${g.pdfName}` : 'From an idea'} · {date(g.createdAt)}{g.stage ? ` · ${g.stage}…` : ''}</small>
      {g.error && <p className="oc-banner critical">{g.error}</p>}
      {g.url && (
        <div className="oc-guide-link">
          <a href={g.url} target="_blank" rel="noreferrer"><b>{g.url}</b></a>
          <span>
            <button type="button" className="oc-btn small" onClick={() => void run(async () => { await navigator.clipboard?.writeText(g.url!); return 'Link copied.'; })}>Copy link</button>{' '}
            <a className="oc-btn small" href={`https://wa.me/?text=${encodeURIComponent(`${g.title ?? 'Free guide'}\n${g.url}`)}`} target="_blank" rel="noreferrer">WhatsApp</a>{' '}
            <button type="button" className="oc-btn small" onClick={() => void run(share)}>Share…</button>
          </span>
        </div>
      )}
      {open && (
        <>
          {g.running && <p className="oc-muted">⏳ {g.stage ?? 'Working'}… This takes a few minutes{g.kind === 'idea' && g.state === 'working' ? ' (Gemini research, then writing)' : ''}. You can leave this page. <button type="button" className="oc-btn small" onClick={() => void run(async () => { await api.stopGuide(g.id); return 'Stopping…'; })}>Stop</button></p>}
          {g.previewUrl && !g.running && (
            <>
              <iframe className="oc-guide-preview" src={g.previewUrl} title="Page preview" />
              <p><a href={g.previewUrl} target="_blank" rel="noreferrer">Open the preview full size</a> · <a href={g.pdfPreviewUrl} target="_blank" rel="noreferrer">Open the PDF</a></p>
              <div className="oc-guide-actions">
                <button type="button" className="oc-btn primary" onClick={() => void run(async () => { await api.publishGuide(g.id); return 'Publishing to the FlossPost site…'; })}>{g.publishedAt ? (unpublished ? 'Publish the changes' : 'Publish again') : 'Publish & get the link'}</button>
                <form onSubmit={(e) => { e.preventDefault(); const text = feedback.trim(); if (!text) return; void run(async () => { await api.reviseGuide(g.id, text); setFeedback(''); return 'Claude is making the changes.'; }); }}>
                  <input value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Ask for changes, e.g. shorter, add a section on costs…" aria-label="Changes" maxLength={2000} />{' '}
                  <button type="submit" className="oc-btn small" disabled={!feedback.trim()}>Change it</button>
                </form>
              </div>
            </>
          )}
          {g.state === 'failed' && !g.previewUrl && <button type="button" className="oc-btn small" onClick={() => void run(async () => { await api.reviseGuide(g.id, ''); return 'Trying again.'; })}>Try again</button>}
          {!g.running && <p><button type="button" className="oc-btn small" onClick={() => { if (window.confirm(g.publishedAt ? 'Delete this draft? The live page stays on the site.' : 'Delete this guide?')) void run(async () => { await api.deleteGuide(g.id); return 'Deleted.'; }); }}>Delete draft</button></p>}
        </>
      )}
    </section>
  );
}
