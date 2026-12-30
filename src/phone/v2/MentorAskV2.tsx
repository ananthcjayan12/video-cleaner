import React, { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../api';
import type { MentorCheck } from '../../../server/mentor-check';
import { VERDICT_TEXT } from '../../../server/mentor-check';
import { planDay } from '../../../server/mentor-card';
import { Button, IconTile, List, Notice, Pill, Row, Section, Sheet } from '../ui/blocks';
import { DayTile, errorText } from './shared';

/**
 * "Ask your mentor" (owner, 2026-12-12): paste a reel link and the Reels Mentor says whether a reel like it works for
 * this account's audience, what to keep, what to change and when to post it (server/mentor-check.ts). "Make my version"
 * writes the script with the mentor's changes; it then waits under "From your mentor" with the other mentor scripts.
 * Shown only on accounts the mentor follows.
 */
const working = (c: MentorCheck) => c.state === 'reading' || c.state === 'judging' || Boolean(c.making);
const READY_HREF = (id: string) => `/?mode=stick-reel&ready=${encodeURIComponent(id)}`;
const fromLine = (c: MentorCheck) => [c.reel?.creator ? `${c.reel.creator.replace(/^@/, '')}'s reel` : 'The reel', c.reel?.topic].filter(Boolean).join(' · ');

export function useMentorChecks(account: string, onScriptsChanged: () => void) {
  const [state, setState] = useState<{ available: boolean; unavailable?: string; checks: MentorCheck[] } | null>(null);
  const made = useRef<Set<string> | null>(null);
  const changed = useRef(onScriptsChanged); changed.current = onScriptsChanged;
  const load = useCallback(async () => {
    const next = await api.mentorChecks(account).catch(() => null);
    if (!next) return;
    // a script just written from a check: reload the scripts, so it shows under "From your mentor"
    const ids = next.checks.flatMap((c) => (c.readyId ? [c.readyId] : []));
    if (made.current && ids.some((id) => !made.current!.has(id))) changed.current();
    made.current = new Set(ids);
    setState(next);
  }, [account]);
  useEffect(() => { setState(null); made.current = null; void load(); }, [load]);
  const busy = state?.checks.some(working) ?? false;
  useEffect(() => {
    if (!busy) return;
    const timer = window.setInterval(() => void load(), 4000);
    return () => window.clearInterval(timer);
  }, [busy, load]);
  return { state, reload: load, replace: (check: MentorCheck) => setState((now) => now && { ...now, checks: [check, ...now.checks.filter((c) => c.id !== check.id)] }) };
}

function CheckPill({ c }: { c: MentorCheck }) {
  if (c.making) return <Pill status="making">Writing</Pill>;
  if (c.decision === 'made') return <Pill status="script" />;
  if (c.decision === 'skipped') return <Pill status="draft">Skipped</Pill>;
  if (c.state !== 'ready' || !c.verdict) return null;
  const v = c.verdict.verdict;
  return <Pill status={v === 'make' ? 'ready' : v === 'change' ? 'turn' : 'draft'}>{VERDICT_TEXT[v]}</Pill>;
}

function CheckRow({ c, onOpen, onRetry }: { c: MentorCheck; onOpen: () => void; onRetry: () => void }) {
  if (c.state === 'failed') return <Row lead={<IconTile name="warning" />} title="Couldn't check that reel" sub={c.error ?? 'Try again.'} className="ui-row-wrap"
    pill={<Pill status="problem">Stopped</Pill>} chevron={false} trail={<Button kind="secondary" small onClick={onRetry}>Try again</Button>} />;
  if (c.state !== 'ready') return <Row lead={<IconTile name="sparkle" spinner />} title={c.reel?.topic || 'Checking a reel'} sub={c.stage} className="ui-row-wrap" chevron={false} />;
  return <Row lead={<IconTile name={c.verdict?.verdict === 'skip' ? 'close' : 'sparkle'} />} title={c.verdict?.headline ?? 'Your mentor answered'} sub={fromLine(c)}
    pill={<CheckPill c={c} />} onClick={onOpen} className="ui-row-wrap" />;
}

/** The box and the latest checks. `limit` keeps Home short: answered checks you already acted on leave after a day. */
export function MentorAsk({ account, limit, onScriptsChanged, onToast }: { account: string; limit?: number; onScriptsChanged: () => void; onToast: (text: string) => void }) {
  const { state, reload, replace } = useMentorChecks(account, onScriptsChanged);
  const [link, setLink] = useState(''); const [notes, setNotes] = useState(''); const [withNote, setWithNote] = useState(false);
  const [sending, setSending] = useState(false); const [error, setError] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  if (state?.unavailable) return <p role="status" style={{ fontSize: 13, opacity: 0.7 }}>{state.unavailable}</p>;
  if (!state?.available) return null;

  async function ask(linkText = link, noteText = notes, retryOf?: string) {
    if (!linkText.trim()) { setError('Paste a reel link first.'); return; }
    setSending(true); setError('');
    try {
      const { check } = await api.askMentor(account, linkText.trim(), noteText.trim());
      if (retryOf) await api.removeCheck(account, retryOf).catch(() => undefined);
      replace(check); if (retryOf) void reload();
      setLink(''); setNotes(''); setWithNote(false);
      onToast('Your mentor is looking at it. About a minute.');
    } catch (err) { setError(errorText(err)); } finally { setSending(false); }
  }
  const dayAgo = Date.now() - 86_400_000;
  const recent = state.checks.filter((c) => !c.decision || working(c) || Date.parse(c.finishedAt ?? c.createdAt) > dayAgo);
  const shown = limit ? recent.slice(0, limit) : recent;
  const current = open ? state.checks.find((c) => c.id === open) : undefined;

  return <Section title="Ask your mentor">
    <p className="ui-section-note">Found a reel you like? Paste its link. Your mentor says if it suits your audience and how to make your own version.</p>
    <form className="ui-mentor-ask" onSubmit={(e) => { e.preventDefault(); void ask(); }}>
      <div className="ui-mentor-ask-row">
        <div className={`ui-field${error ? ' is-error' : ''}`}><input type="url" inputMode="url" autoComplete="off" value={link} onChange={(e) => { setLink(e.target.value); setError(''); }}
          placeholder="Paste an Instagram or YouTube link" aria-label="Reel link" disabled={sending} /></div>
        <Button kind="primary" disabled={sending || !link.trim()} onClick={() => void ask()}>{sending ? 'Sending…' : 'Ask'}</Button>
      </div>
      {withNote
        ? <div className="ui-field"><textarea rows={2} value={notes} maxLength={600} onChange={(e) => setNotes(e.target.value)} aria-label="Your question"
          placeholder="Your question (optional), e.g. would this work for parents of kids?" disabled={sending} /></div>
        : <Button small icon="plus" onClick={() => setWithNote(true)}>Add a question</Button>}
      {error && <Notice tone="error" inline>{error}</Notice>}
    </form>
    {shown.length > 0 && <List>{shown.map((c) => <CheckRow key={c.id} c={c} onOpen={() => setOpen(c.id)} onRetry={() => void ask(c.link, c.notes ?? '', c.id)} />)}</List>}
    {current && <CheckSheet account={account} c={current} onClose={() => setOpen(null)} onChanged={(c) => { replace(c); if (c.making) void reload(); }} onToast={onToast} />}
  </Section>;
}

/** The mentor's answer: the verdict, why, what to keep and change, rules, when to post, and their version. */
function CheckSheet({ account, c, onClose, onChanged, onToast }: { account: string; c: MentorCheck; onClose: () => void; onChanged: (c: MentorCheck) => void; onToast: (text: string) => void }) {
  const [note, setNote] = useState(''); const [busy, setBusy] = useState('');
  const v = c.verdict;
  if (!v) return null;
  const decided = Boolean(c.decision) || Boolean(c.making);
  async function make() {
    setBusy('make');
    try { onChanged((await api.makeFromCheck(account, c.id, note)).check); onToast('Writing your version. It shows under “From your mentor”.'); }
    catch (err) { onToast(errorText(err)); } finally { setBusy(''); }
  }
  async function skip() {
    setBusy('skip');
    try { onChanged((await api.skipCheck(account, c.id)).check); onClose(); } catch (err) { onToast(errorText(err)); } finally { setBusy(''); }
  }
  const reel = v.reel; const facts = reel ? [reel.trial ? 'Trial reel' : '', reel.format ?? '', reel.seconds ? `${reel.seconds} s` : ''].filter(Boolean).join(' · ') : '';
  const footer = c.making
    ? <Button kind="primary" block disabled>Writing your script…</Button>
    : c.decision === 'made' && c.readyId
      ? <Button kind="primary" block href={READY_HREF(c.readyId)}>Check the script</Button>
      : c.decision === 'skipped'
        ? <Button kind="secondary" block disabled={busy !== ''} onClick={() => void make()}>{busy === 'make' ? 'Starting…' : 'Make it after all'}</Button>
        : v.verdict === 'skip'
          ? <><Button kind="primary" block disabled={busy !== ''} onClick={() => void skip()}>{busy === 'skip' ? 'Skipping…' : 'OK, skip it'}</Button>
            <Button block disabled={busy !== ''} onClick={() => void make()}>{busy === 'make' ? 'Starting…' : 'Make it anyway'}</Button></>
          : <><Button kind="primary" block disabled={busy !== ''} onClick={() => void make()}>{busy === 'make' ? 'Starting…' : 'Make my version'}</Button>
            <Button block disabled={busy !== ''} onClick={() => void skip()}>{busy === 'skip' ? 'Skipping…' : 'Skip it'}</Button></>;

  return <Sheet title="Your mentor's answer" onClose={onClose} footer={footer}>
    <div className={`ui-verdict is-${v.verdict}`}>
      <CheckPill c={c} />
      <strong>{v.headline}</strong>
      <span>{fromLine(c)}{c.reel?.url && <> · <a href={c.reel.url} target="_blank" rel="noopener noreferrer">Watch it</a></>}</span>
      {c.notes && <span>You asked: “{c.notes}”</span>}
    </div>
    {c.makeError && <Notice tone="error">{c.makeError}</Notice>}
    {v.fit && <Section title="For your audience"><p className="ui-check-text">{v.fit}</p></Section>}
    {v.keep.length > 0 && <Section title="Keep"><ul className="ui-check-list">{v.keep.map((k) => <li key={k}>{k}</li>)}</ul></Section>}
    {v.changes.length > 0 && <Section title="Change"><ul className="ui-check-list is-changes">{v.changes.map((ch) => <li key={ch.what + ch.how}><b>{ch.what}</b>{ch.how}</li>)}</ul></Section>}
    {v.ruleIssues.length > 0 && <Notice tone="warning">Leave out: {v.ruleIssues.join(' · ')}</Notice>}
    {(v.when || v.day) && <Section title="When to post">
      <List><Row lead={v.day ? <DayTile day={v.day} /> : <IconTile name="clock" />} title={v.day ? planDay(v.day).label : 'This week'} sub={v.when} className="ui-row-wrap" chevron={false} /></List>
    </Section>}
    {reel && <Section title="Your version">
      <div className="ui-sunk ui-check-version">
        {reel.hook && <p><b>Opens with</b> “{reel.hook}”</p>}
        {facts && <p><b>Shape</b> {facts}</p>}
        {reel.first_frame && <p><b>First frame</b> {reel.first_frame}</p>}
        {reel.on_screen_text && <p><b>Text on screen</b> {reel.on_screen_text}</p>}
        {reel.metric && <p><b>It should improve</b> {reel.metric}</p>}
      </div>
    </Section>}
    {!decided && <div className="ui-field"><label htmlFor={`note-${c.id}`}>Anything to add for the script?</label>
      <textarea id={`note-${c.id}`} rows={2} maxLength={600} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional, e.g. mention our free check-up" /></div>}
  </Sheet>;
}
