import React, { useState } from 'react';
import { api } from '../../api';
import { Button, Notice, Sheet } from '../ui/blocks';
import { errorText } from './shared';

/**
 * "Miniature story" (owner, 2026-12-27): the doctor as a small figure talks with a cartoon friend. Give a topic and the
 * script is written, or paste your own; the words are used exactly as they are. The reel then has its usual page.
 */
export type MiniatureInfo = { available: boolean; doctors?: string[]; friends?: string[] };
export function MiniatureSheet({ account, info, onClose, onToast }: { account: string; info: MiniatureInfo; onClose: () => void; onToast: (text: string) => void }) {
  const [topic, setTopic] = useState(''); const [title, setTitle] = useState(''); const [script, setScript] = useState('');
  const [busy, setBusy] = useState<'' | 'write' | 'make'>(''); const [error, setError] = useState('');
  const run = async (what: 'write' | 'make', work: () => Promise<void>) => { setBusy(what); setError(''); try { await work(); } catch (err) { setError(errorText(err)); } finally { setBusy(''); } };
  const write = () => run('write', async () => { const made = await api.writeMiniature(account, topic.trim()); setTitle(made.title); setScript(made.script); });
  const make = () => run('make', async () => { const made = await api.makeMiniature({ account, title: title.trim(), script: script.trim() }); onToast('Making your miniature story. About 20 minutes.'); onClose(); window.location.hash = `#reel-${made.id}`; });
  const couple = (info.doctors?.length ?? 0) > 1; const example = couple ? `${info.doctors![0]}: ...\n${info.doctors![1]}: ...` : `${info.friends?.[0] ?? 'Nikhil'}: ...\n${info.doctors?.[0] ?? 'Doctor'}: ...`;
  return <Sheet title="Miniature story" onClose={onClose}>
    <p className="ui-sheet-help">{couple ? `${info.doctors!.join(' and ')} as small figures, talking about what patients believe.` : `Dr. ${info.doctors?.[0]} as a small figure, talking with a cartoon friend.`}</p>
    {error && <Notice tone="error">{error}</Notice>}
    <div className="ui-field"><label htmlFor="mini-topic">What is it about?</label>
      <textarea id="mini-topic" rows={2} maxLength={1500} value={topic} disabled={busy !== ''} onChange={(e) => setTopic(e.target.value)} placeholder="For example: he brushes very hard to make his teeth white" /></div>
    <Button kind="secondary" disabled={busy !== '' || topic.trim().length < 4} onClick={() => void write()}>{busy === 'write' ? 'Writing the script…' : script ? 'Write it again' : 'Write the script'}</Button>
    <div className="ui-field"><label htmlFor="mini-title">Title</label><input id="mini-title" value={title} maxLength={120} disabled={busy !== ''} onChange={(e) => setTitle(e.target.value)} /></div>
    <div className="ui-field"><label htmlFor="mini-script">Script: one line each, "Name: line"</label>
      <textarea id="mini-script" rows={9} maxLength={12000} value={script} disabled={busy !== ''} onChange={(e) => setScript(e.target.value)} placeholder={example} /></div>
    {!couple && <p className="ui-sheet-help">Friends: {info.friends?.join(', ')}. For a silent look write "{info.doctors?.[0]}: (silent look)".</p>}
    <Button disabled={busy !== '' || !title.trim() || script.split('\n').filter((line) => line.includes(':')).length < 4} onClick={() => void make()}>{busy === 'make' ? 'Starting…' : 'Make the reel'}</Button>
  </Sheet>;
}
