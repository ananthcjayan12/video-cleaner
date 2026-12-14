import React, { useEffect, useId, useRef } from 'react';
import { Icon, type IconName } from './icons';
import './ui.css';

/**
 * The v2 block kit (docs/redesign-2026-12/v2/BLOCKS.md) as React components. Each renders the same markup and classes
 * as the mock-ups, so a screen is built from blocks and never needs its own CSS.
 */
export const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');
type Children = { children?: React.ReactNode };

/* 1. Top bar */
export function TopBar({ className, children }: Children & { className?: string }) {
  return <header className={cx('ui-topbar', className)}>{children}</header>;
}
/** "The Hundred Rehabs" → "HR", "Ananthu" → "A". */
export function initials(name: string) {
  const words = name.replace(/^the\s+/i, '').split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words.slice(0, 2).map((w) => w[0]) : [words[0]?.[0] ?? '?']).join('').toUpperCase();
}
export function Avatar({ name }: { name: string }) {
  return <span className="ui-avatar" aria-hidden="true">{initials(name)}</span>;
}

/* 3. Title */
export function Title({ title, help }: { title: React.ReactNode; help?: React.ReactNode }) {
  return <header className="ui-title"><h1>{title}</h1>{help ? <p>{help}</p> : null}</header>;
}

/* 4. Action bar */
export function ActionBar({ note, children }: Children & { note?: React.ReactNode }) {
  return <footer className="ui-actionbar">{note ? <p>{note}</p> : null}{children}</footer>;
}

/* 5. Button: a link when it has an href, a button otherwise. */
type ButtonProps = Children & {
  kind?: 'primary' | 'secondary' | 'quiet' | 'danger'; small?: boolean; block?: boolean;
  icon?: IconName; iconAfter?: IconName; label?: string; href?: string; onClick?: () => void; disabled?: boolean; className?: string;
};
export function Button({ kind = 'quiet', small, block, icon, iconAfter, label, href, onClick, disabled, className, children }: ButtonProps) {
  const cls = cx('ui-btn', kind, small && 'small', block && 'block', !children && icon && 'is-icon', className);
  const inner = <>{icon && <Icon name={icon} />}{children}{iconAfter && <Icon name={iconAfter} />}</>;
  if (href && !disabled) return <a className={cls} href={href} aria-label={label} onClick={onClick}>{inner}</a>;
  return <button type="button" className={cls} aria-label={label} onClick={onClick} disabled={disabled}>{inner}</button>;
}

/* 6. Hero card */
export function Hero({ eyebrow, title, meta, children }: Children & { eyebrow: React.ReactNode; title: React.ReactNode; meta?: React.ReactNode }) {
  return <section className="ui-hero"><span className="ui-label">{eyebrow}</span><h2>{title}</h2>{meta ? <p>{meta}</p> : null}{children}</section>;
}
/** The quiet links under a hero's main button, with a dot between them. */
export function HeroLinks({ links }: { links: Array<{ label: string; href?: string; onClick?: () => void }> }) {
  return <div className="ui-actions">{links.map((link, i) => <React.Fragment key={link.label}>{i > 0 && <span aria-hidden="true">·</span>}<Button href={link.href} onClick={link.onClick}>{link.label}</Button></React.Fragment>)}</div>;
}

/* 7. Section */
export function Section({ title, action, id, children }: Children & { title: string; action?: React.ReactNode; id?: string }) {
  return <section className="ui-section" id={id}><header><h2>{title}</h2>{action}</header>{children}</section>;
}

/* 8. List card and row */
export function List({ className, children }: Children & { className?: string }) {
  return <div className={cx('ui-list', className)}>{children}</div>;
}
type RowProps = {
  lead?: React.ReactNode; title: React.ReactNode; sub?: React.ReactNode; pill?: React.ReactNode;
  /** A control at the end (button, toggle, number). With an href the rest of the row still opens it. */
  trail?: React.ReactNode; href?: string; onClick?: () => void; chevron?: boolean;
  setting?: React.ReactNode; className?: string; current?: boolean;
};
export function Row({ lead, title, sub, pill, trail, href, onClick, chevron = true, setting, className, current }: RowProps) {
  const opens = Boolean(href || onClick);
  const hit = Boolean(trail) && opens;
  const titleEl = hit
    ? href ? <a className="ui-row-hit" href={href} onClick={onClick}>{title}</a> : <button type="button" className="ui-row-hit" onClick={onClick}>{title}</button>
    : title;
  const cls = cx('ui-row', hit && 'is-hit', setting !== undefined && 'is-setting', current && 'ui-row-current', className);
  const inner = <>
    {lead}
    <span className="ui-row-copy"><strong>{titleEl}</strong>{sub ? <span>{sub}</span> : null}{pill}</span>
    {setting !== undefined && setting !== null && <span>{setting}</span>}
    {trail}
    {current ? <Icon name="check" /> : opens && !hit && chevron && <Icon name="chevron" />}
  </>;
  if (hit || !opens) return <div className={cls}>{inner}</div>;
  if (href) return <a className={cls} href={href} onClick={onClick}>{inner}</a>;
  return <button type="button" className={cls} onClick={onClick}>{inner}</button>;
}
/** The square tile at the start of a row: an icon, a spinner or a short text. */
export function IconTile({ name, spinner, children }: Children & { name?: IconName; spinner?: boolean }) {
  return <span className="ui-icon-tile" aria-hidden={children ? undefined : true}>{spinner ? <Spinner /> : name ? <Icon name={name} /> : children}</span>;
}

/* 9. Status pill: the 8 reel statuses plus tag and owner. */
/** soon: amber without a spinner (a reel to film whose time is close). */
export type PillStatus = 'draft' | 'script' | 'turn' | 'making' | 'ready' | 'scheduled' | 'posted' | 'problem' | 'tag' | 'owner' | 'soon';
const PILL_TEXT: Record<PillStatus, string> = {
  draft: 'Draft', script: 'Script to check', turn: 'Your turn', making: 'Making', ready: 'Ready to post',
  scheduled: 'Scheduled', posted: 'Posted', problem: 'Stopped', tag: '', owner: 'Owner', soon: 'Soon',
};
export function Pill({ status, children, label }: Children & { status: PillStatus; label?: string }) {
  return <span className={cx('ui-pill', status)} aria-label={label}>{status === 'making' && <Spinner />}{children ?? PILL_TEXT[status]}</span>;
}
export function Spinner() { return <span className="ui-spinner" aria-hidden="true" />; }

/* 10. Chips and 11. Segmented: one choice from a few. */
type Option<T extends string | number> = { id: T; label: string; count?: number };
export function Chips<T extends string>({ items, value, onChange, compact, label }: { items: Array<Option<T>>; value: T; onChange: (id: T) => void; compact?: boolean; label: string }) {
  return <div className={cx('ui-chips', compact && 'ui-chips-compact')} role="group" aria-label={label}>
    {items.map((item) => <button key={item.id} type="button" className={cx(item.id === value && 'is-on')} aria-pressed={item.id === value} onClick={() => onChange(item.id)}>
      {item.label}{item.count !== undefined && <span>{item.count}</span>}
    </button>)}
  </div>;
}
export function Seg<T extends string | number>({ items, value, onChange, label }: { items: Array<Option<T>>; value: T; onChange: (id: T) => void; label: string }) {
  return <div className="ui-seg" role="group" aria-label={label}>
    {items.map((item) => <button key={item.id} type="button" className={cx(item.id === value && 'is-on')} aria-pressed={item.id === value} onClick={() => onChange(item.id)}>{item.label}</button>)}
  </div>;
}

/* 13. Toggle */
export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (on: boolean) => void; label: string; disabled?: boolean }) {
  return <button type="button" className="ui-toggle" role="switch" aria-label={label} aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)} />;
}

/* 19. Notice */
const NOTICE_ICON: Record<'info' | 'success' | 'warning' | 'error', IconName> = { info: 'info', success: 'check', warning: 'warning', error: 'warning' };
export function Notice({ tone = 'info', inline, action, children }: Children & { tone?: 'info' | 'success' | 'warning' | 'error'; inline?: boolean; action?: React.ReactNode }) {
  return <div className={cx('ui-notice', tone !== 'info' && tone, inline && 'ui-notice-inline')} role={tone === 'error' ? 'alert' : undefined}>
    <Icon name={NOTICE_ICON[tone]} />
    <div>{children}{!inline && action}</div>
    {inline && action}
  </div>;
}

/* 20. Empty state */
export function Empty({ icon, title, text, className, children }: Children & { icon: IconName; title: string; text?: React.ReactNode; className?: string }) {
  return <div className={cx('ui-empty', className)}><IconTile name={icon} /><h3>{title}</h3>{text ? <p>{text}</p> : null}{children}</div>;
}

/* 21. Results card: one line of numbers. */
export function MiniStat({ items }: { items: Array<{ label: React.ReactNode; value: React.ReactNode }> }) {
  return <div className="ui-stat ui-list is-mini"><dl>{items.map((item, i) => <div key={i}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl></div>;
}

/* 27. Ring and linear bar */
export function Ring({ percent, label, children }: Children & { percent: number; label?: string }) {
  return <span className="ui-ring" style={{ ['--p' as string]: Math.round(Math.max(0, Math.min(100, percent))) }} aria-label={label}>{children}</span>;
}

/* 17. Media */
export function Media({ src, size, alt = 'Reel cover' }: { src: string; size?: 's' | 'm'; alt?: string }) {
  return <figure className={cx('ui-media', size && `is-${size}`)}><img src={size ? smallCover(src, size === 's' ? 120 : 360) : src} alt={alt} loading="lazy" decoding="async" /></figure>;
}
/** A reel's cover at list size (server/list-thumb.ts): a 38 px tile needs ~10 KB, not the 280 KB full cover. */
export function smallCover(src: string, width: number) {
  if (!/^\/api\/projects\/[^/?]+\/exports\/[^/?]+\.(jpe?g|png|webp)(\?|$)/i.test(src)) return src;
  const [file, query = ''] = src.split('?'); const params = new URLSearchParams(query);
  params.set('inline', '1'); params.set('w', String(width));
  return `${file}?${params}`;
}

/* 28. Tab bar */
export type Tab = { id: string; label: string; icon: IconName; href?: string; onClick?: () => void; current?: boolean; badge?: number; make?: boolean };
export function TabBar({ tabs }: { tabs: Tab[] }) {
  return <nav className="ui-tabbar" aria-label="Main">
    {tabs.map((tab) => {
      const inner = <><Icon name={tab.icon} />{tab.label}{tab.badge ? <span className="ui-badge" aria-label={`${tab.badge} need you`}>{tab.badge}</span> : null}</>;
      const props = { className: cx(tab.make && 'is-make'), 'aria-current': tab.current ? 'page' as const : undefined };
      return tab.href ? <a key={tab.id} href={tab.href} {...props}>{inner}</a> : <button key={tab.id} type="button" onClick={tab.onClick} {...props}>{inner}</button>;
    })}
  </nav>;
}

/** End of a long list (with block 8): loads the next page by itself as it scrolls into view. The button also works by tap. */
export function LoadMore({ onMore, loading, label }: { onMore: () => void; loading: boolean; label: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const more = useRef(onMore); more.current = onMore;
  useEffect(() => {
    // Watch again after every load: if the button is still in view (a short page), the next page loads too.
    const el = ref.current; if (!el || loading || typeof IntersectionObserver === 'undefined') return;
    const watch = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) more.current(); }, { rootMargin: '400px 0px' });
    watch.observe(el); return () => watch.disconnect();
  }, [loading]);
  return <button ref={ref} type="button" className="ui-btn quiet block" disabled={loading} onClick={onMore} aria-live="polite">{loading ? <><Spinner />Loading more…</> : label}</button>;
}

/* 29. Toast */
export function Toast({ text, action, className }: { text: string; action?: React.ReactNode; className?: string }) {
  return <div className={cx('ui-toast', className)} role="status">{text}{action}</div>;
}

/* 30. Sheet: scrim, handle, title, ✕. Escape and the scrim close it, focus moves in and stays in, the page behind does not scroll. */
export function Sheet({ title, badge, onClose, onBack, footer, aboveTabs, className, children }: Children & {
  title: string; badge?: React.ReactNode; onClose: () => void; footer?: React.ReactNode; aboveTabs?: boolean; className?: string;
  /** A second step inside the sheet: "‹" before the title goes back to the first (no ✕; Escape and the scrim still close). */
  onBack?: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const close = useRef(onClose); close.current = onClose;
  const id = useId();
  useEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    ref.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); close.current(); return; }
      if (event.key !== 'Tab' || !ref.current) return;
      const items = [...ref.current.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input, textarea, select, [tabindex]:not([tabindex="-1"])')];
      if (!items.length) return;
      const first = items[0]; const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; before?.focus(); };
  }, []);
  return <>
    <div className="ui-scrim" aria-hidden="true" onClick={() => close.current()} />
    <section ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={id}
      className={cx('ui-sheet', aboveTabs && 'ui-sheet-above-tabs', Boolean(badge) && 'ui-sheet-badged', className)}>
      {onBack
        ? <header className="ui-sheet-back"><Button icon="back" label="Back" onClick={onBack} /><h2 id={id}>{title}</h2>{badge}</header>
        : <header><h2 id={id}>{title}</h2>{badge}<Button icon="close" label="Close" onClick={() => close.current()} /></header>}
      <div className="ui-content">{children}</div>
      {footer && <footer className="ui-actionbar">{footer}</footer>}
    </section>
  </>;
}

/* 31. Confirm sheet */
export function Confirm({ title, text, confirm, cancel = 'Keep it', danger, busy, onConfirm, onCancel }: {
  title: string; text: React.ReactNode; confirm: string; cancel?: string; danger?: boolean; busy?: string; onConfirm: () => void; onCancel: () => void;
}) {
  return <Sheet title={title} onClose={() => { if (!busy) onCancel(); }} className="is-confirm" footer={<>
    <Button kind={danger ? 'danger' : 'primary'} block disabled={Boolean(busy)} onClick={onConfirm}>{busy || confirm}</Button>
    <Button disabled={Boolean(busy)} onClick={onCancel}>{cancel}</Button>
  </>}><p>{text}</p></Sheet>;
}
