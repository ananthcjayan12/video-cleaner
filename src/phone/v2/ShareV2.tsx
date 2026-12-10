import React, { useEffect, useState } from 'react';
import { api, type ShareSetup } from '../../api';
import { Button, Confirm, IconTile, List, Notice, Pill, Row, Section, Sheet } from '../ui/blocks';
import { errorText, Loading } from './shared';

/**
 * Me → "Share from Instagram": set up the iPhone shortcut "Make a PractiReel". Sharing a reel to it writes the script by
 * itself (server/share.ts); it waits as "Script to check" with a notification. The key is shown once, right after it is made.
 */
const HUB = 'https://practireels.srshti.co.in/api/share';
const when = (iso?: string) => iso ? new Date(iso).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
const STATE: Record<ShareSetup['recent'][number]['state'], string> = { waiting: 'Waiting', reading: 'Reading the reel', writing: 'Writing the script', done: 'Ready to check', failed: "Couldn't read it" };

export function ShareSheet({ account, onClose, onToast }: { account: string; onClose: () => void; onToast: (text: string) => void }) {
  const [setup, setSetup] = useState<ShareSetup | null>(null);
  const [error, setError] = useState('');
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [renew, setRenew] = useState(false);
  const [steps, setSteps] = useState(false);
  useEffect(() => { void api.shareSetup(account).then(setSetup).catch((err) => setError(errorText(err))); }, [account]);

  async function makeKey() {
    setBusy(true); setRenew(false);
    try { const made = await api.makeShareKey(account); setKey(made.key); setSetup((now) => now && { ...now, key: { createdAt: made.createdAt } }); }
    catch (err) { onToast(errorText(err)); } finally { setBusy(false); }
  }
  async function copy(text: string, done: string) {
    try { await navigator.clipboard.writeText(text); onToast(done); } catch { onToast('Press and hold it to copy.'); }
  }

  const footer = setup && <>
    {setup.shortcut
      ? <Button kind="primary" block href={setup.shortcut} icon="plus">Add the shortcut</Button>
      : <Button kind="primary" block onClick={() => setSteps(true)}>Set up the shortcut</Button>}
  </>;
  if (steps) return <Sheet title="Set up the shortcut" onBack={() => setSteps(false)} onClose={onClose}>
    <ol className="ui-sunk ui-steps-text">
      <li>Open the <b>Shortcuts</b> app → <b>+</b>. Name it <b>Make a PractiReel</b>.</li>
      <li>Tap <b>ⓘ</b> → turn on <b>Show in Share Sheet</b>.</li>
      <li>Add <b>Ask for Input</b> (Text). Prompt: <b>Anything to change or add?</b></li>
      <li>Add <b>Get Contents of URL</b>. URL: the address below. Method <b>POST</b>.</li>
      <li>Header <b>Authorization</b> = <b>Bearer</b>, a space, then your key.</li>
      <li>Request Body <b>JSON</b>: key <b>text</b> = <b>Shortcut Input</b>, and key <b>notes</b> = <b>Provided Input</b>.</li>
      <li>Add <b>Show Result</b>, so you see our reply.</li>
    </ol>
    <List className="ui-list-compact-controls">
      <Row title="Address" sub={HUB} className="ui-row-wrap" chevron={false} trail={<Button kind="secondary" small onClick={() => void copy(HUB, 'Address copied')}>Copy</Button>} />
    </List>
  </Sheet>;

  return <Sheet title="Share from Instagram" onClose={onClose} footer={footer}>
    {!setup && !error && <Loading />}
    {error && <Notice tone="error">{error}</Notice>}
    {setup && <>
      <p className="ui-sheet-help">Share any reel to <b>Make a PractiReel</b>. We read it and write your own script{setup.account.id !== 'personal' ? ` for ${setup.account.name}` : ''}, then tell you when it's ready to check. Nothing is made until you approve it.</p>
      <Section title="1 · YOUR KEY">
        {key
          ? <>
            <List className="ui-list-compact-controls">
              <Row lead={<IconTile name="link" />} title={<code className="ui-key">{key}</code>} className="ui-row-wrap" chevron={false}
                trail={<Button kind="secondary" small onClick={() => void copy(key, 'Key copied. Paste it when the shortcut asks.')}>Copy key</Button>} />
            </List>
            <Notice tone="warning" inline>Copy it now: it is shown only once. The shortcut asks for it when you add it.</Notice>
          </>
          : setup.key
            ? <List className="ui-list-compact-controls">
              <Row lead={<IconTile name="check" />} title="Your key is set" sub={`Made ${when(setup.key.createdAt)}${setup.key.lastUsedAt ? ` · last share ${when(setup.key.lastUsedAt)}` : ''}`} className="ui-row-wrap" chevron={false}
                trail={<Button kind="secondary" small disabled={busy} onClick={() => setRenew(true)}>New key</Button>} />
            </List>
            : <List className="ui-list-compact-controls">
              <Row lead={<IconTile name="link" />} title="Make your key" sub="The shortcut uses it to send reels to your account." className="ui-row-wrap" chevron={false}
                trail={<Button kind="secondary" small disabled={busy} onClick={() => void makeKey()}>{busy ? 'Making…' : 'Make key'}</Button>} />
            </List>}
      </Section>
      <Section title="2 · HOW TO SHARE">
        <p className="ui-sunk">In Instagram, tap <b>Share</b> on a reel → <b>More</b> → <b>Make a PractiReel</b>. Or copy the reel's link and run the shortcut. It asks <b>Anything to change or add?</b>: type an instruction for the script (e.g. "make it for parents of kids", "add our free check-up offer"), or tap Done to skip.</p>
      </Section>
      {setup.recent.length > 0 && <Section title="LAST SHARES">
        <List className="ui-list-compact-controls">
          {setup.recent.map((share) => <Row key={share.id} lead={<IconTile name="doc" spinner={share.state === 'reading' || share.state === 'writing' || share.state === 'waiting'} />}
            title={share.title ?? STATE[share.state]} sub={share.state === 'failed' ? share.error ?? STATE.failed : `${when(share.createdAt)}${share.title ? '' : ` · ${share.stage ?? ''}`}`}
            pill={share.state === 'done' ? <Pill status="script" /> : share.state === 'failed' ? <Pill status="problem" label="Couldn't read it">Couldn't read it</Pill> : undefined}
            href={share.readyId ? `/?mode=stick-reel&ready=${encodeURIComponent(share.readyId)}` : undefined} chevron={Boolean(share.readyId)} className="ui-row-wrap" />)}
        </List>
      </Section>}
    </>}
    {renew && <Confirm title="Make a new key?" text="The shortcut you have now stops working. Add it again with the new key." confirm="Make a new key" busy={busy ? 'Making…' : undefined} onConfirm={() => void makeKey()} onCancel={() => setRenew(false)} />}
  </Sheet>;
}
