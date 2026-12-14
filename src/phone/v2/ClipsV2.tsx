import React, { useEffect, useState } from 'react';
import { api, asQuery, uploadFile, type ClipScene, type ClipsPage } from '../../api';
import { Button, List, Notice, Pill, Row, Section, Sheet, Title, TopBar } from '../ui/blocks';
import { Icon } from '../ui/icons';
import { errorText, Loading } from './shared';

/**
 * My clips (owner, 2026-12-14; Pooja first): the doctor films short scenes once, each shown with a sample photo
 * of the pose, and her AI reels reuse them in place of AI face moments and pictures (server/clip-library.ts). A scene
 * not filmed yet is simply made by AI. "Film next" lists the scenes that matter most now.
 */

/** Opens the camera (record now) or the gallery; must run inside the tap. Resolves with no file when cancelled. */
function pickVideo(camera: boolean): Promise<File | undefined> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'video/*'; if (camera) input.setAttribute('capture', '');
    input.style.position = 'fixed'; input.style.left = '-9999px';
    let settled = false;
    const done = (file?: File) => { if (settled) return; settled = true; input.remove(); resolve(file); };
    input.addEventListener('change', () => done(input.files?.[0]));
    input.addEventListener('cancel', () => done());
    document.body.appendChild(input); input.click();
  });
}

const state = (scene: ClipScene) => scene.clips.some((clip) => clip.status === 'ok') ? 'filmed' : scene.clips.some((clip) => clip.status === 'retake') ? 'retake' : 'missing';

export function ClipsV2({ account, owner, onToast }: { account?: string; owner: boolean; onToast: (text: string) => void }) {
  const as = owner ? account : undefined;
  const [page, setPage] = useState<ClipsPage | null>(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<string>('');
  const load = () => api.clipsPage(as).then((next) => { setPage(next); setError(''); }, (err) => setError(errorText(err)));
  useEffect(() => { void load(); }, [as]); // eslint-disable-line react-hooks/exhaustive-deps

  const scenes = page?.packs.flatMap((pack) => pack.scenes) ?? [];
  const scene = scenes.find((item) => item.code === open);
  const media = (url: string) => { const query = asQuery(as); return query && url.includes('?') ? `${url}&${query.slice(1)}` : `${url}${query}`; };
  const filmed = page?.packs.reduce((n, pack) => n + pack.filmed, 0) ?? 0;
  const total = page?.packs.reduce((n, pack) => n + pack.total, 0) ?? 0;

  async function makeSamples() {
    try { const r = await api.makeClipSamples(as); onToast(r.started ? `Making ${r.missing} sample photos. They appear here as they are made.` : r.running ? 'Already making the sample photos.' : 'Every sample photo is ready.'); }
    catch (err) { onToast(errorText(err)); }
  }

  return <>
    <TopBar><Title title="My clips" help={page ? `${filmed} of ${total} scenes filmed` : 'Film each scene once; your reels reuse it'} /></TopBar>
    <div className="ui-content ui-frame-tab ui-frame-density">
      {error && <Notice tone="error">{error}</Notice>}
      {!page && !error && <Loading />}
      {page && <>
        <Notice>Film each scene once, silent, phone upright. Your reels use these real clips instead of AI. A scene you haven't filmed yet is made by AI for now.</Notice>
        {owner && page.samplesMissing > 0 && <Button kind="secondary" small onClick={() => void makeSamples()}>Make the sample photos ({page.samplesMissing} missing)</Button>}
        {page.next.length > 0 && <Section title="FILM NEXT">
          <List>
            {page.next.map((item) => { const sc = scenes.find((x) => x.code === item.code); return sc && <SceneRow key={item.code} scene={sc} sub={item.why} media={media} onOpen={() => setOpen(sc.code)} />; })}
          </List>
        </Section>}
        {page.packs.map((pack) => <Section key={pack.id} title={`${pack.name.toUpperCase()} · ${pack.filmed}/${pack.total}`}>
          <List>{pack.scenes.map((sc) => <SceneRow key={sc.code} scene={sc} sub={sc.how} media={media} onOpen={() => setOpen(sc.code)} />)}</List>
        </Section>)}
      </>}
    </div>
    {scene && <SceneSheet scene={scene} as={as} owner={owner} media={media} onClose={() => setOpen('')} onPage={setPage} onToast={onToast} />}
  </>;
}

function SceneRow({ scene, sub, media, onOpen }: { scene: ClipScene; sub: string; media: (url: string) => string; onOpen: () => void }) {
  const st = state(scene);
  return <Row className="ui-row-wrap" onClick={onOpen}
    lead={scene.sample ? <img className="clip-thumb" src={media(`${scene.sample}&w=120`)} alt="" loading="lazy" /> : <span className="clip-thumb clip-code">{scene.code}</span>}
    title={`${scene.code} · ${scene.name}`} sub={sub}
    trail={st === 'filmed' ? <Pill status="posted" label="Filmed"><Icon name="check" /></Pill> : st === 'retake' ? <Pill status="problem">Retake</Pill> : undefined} />;
}

function SceneSheet({ scene, as, owner, media, onClose, onPage, onToast }: {
  scene: ClipScene; as?: string; owner: boolean; media: (url: string) => string; onClose: () => void; onPage: (page: ClipsPage) => void; onToast: (text: string) => void;
}) {
  const [busy, setBusy] = useState('');
  const [result, setResult] = useState<string>('');

  function film(camera: boolean) {
    const picked = pickVideo(camera); // inside the tap
    void picked.then(async (file) => {
      if (!file) return;
      setResult('');
      try {
        setBusy('Uploading… 0%');
        const id = await uploadFile(file, (p) => setBusy(`Uploading… ${Math.round((p.sent / Math.max(1, p.size)) * 100)}%`));
        setBusy('Checking your clip…');
        const r = await api.addClip(scene.code, id, as);
        onPage(r.page);
        const bad = r.added.filter((clip) => clip.status === 'retake');
        setResult(bad.length ? `Please film it again: ${bad[0].reason}.` : `Saved${r.added.length > 1 ? ` as ${r.added.length} takes` : ''}. Your reels can use it now.`);
      } catch (err) { onToast(errorText(err)); }
      finally { setBusy(''); }
    });
  }
  async function remove(id: string) {
    setBusy('Removing…');
    try { onPage(await api.removeClip(id, as)); } catch (err) { onToast(errorText(err)); } finally { setBusy(''); }
  }

  return <Sheet title={`${scene.code} · ${scene.name}`} onClose={onClose}
    footer={<div className="clip-actions">
      <Button kind="primary" icon="camera" disabled={Boolean(busy)} onClick={() => film(true)}>Record now</Button>
      <Button kind="secondary" icon="upload" disabled={Boolean(busy)} onClick={() => film(false)}>From gallery</Button>
    </div>}>
    {scene.sample ? <img className="clip-sample" src={media(`${scene.sample}&w=540`)} alt={`Sample pose: ${scene.name}`} /> : <p className="ui-page-note">The sample photo is being made.</p>}
    {owner && <Button small kind="quiet" icon="sparkle" onClick={() => void api.makeClipSamples(as, [scene.code]).then((r) => onToast(r.running ? 'Sample photos are being made; try again when they are done.' : 'Making this sample photo again. It shows here in a few minutes.'), (err) => onToast(errorText(err)))}>Redo sample photo</Button>}
    <p><b>Do this:</b> {scene.how}</p>
    <p className="ui-page-note">Used for {scene.usedFor}.</p>
    <p className="ui-page-note">{scene.voice ? 'Say the line into the lens, 3 times, with a 1-second pause before and after.' : 'Stay silent. Hold still for 1 second, do it once, hold still again. 3 to 6 seconds, phone upright on a stand.'}{scene.hands ? ' Film your hands up close.' : ''}</p>
    {busy && <Notice>{busy}</Notice>}
    {result && <Notice tone={result.startsWith('Please') ? 'warning' : 'success'}>{result}</Notice>}
    {scene.clips.length > 0 && <Section title="YOUR CLIPS">
      <div className="clip-grid">
        {scene.clips.map((clip) => <figure key={clip.id} className={`clip-tile${clip.status === 'retake' ? ' retake' : ''}`}>
          <video src={media(clip.url)} muted playsInline loop preload="metadata" controls />
          <figcaption>{clip.status === 'retake' ? `Retake: ${clip.reason}` : `${clip.take ? `Take ${clip.take} · ` : ''}${clip.seconds.toFixed(1)} s`}
            <button type="button" className="clip-remove" disabled={Boolean(busy)} onClick={() => void remove(clip.id)} aria-label="Remove this clip"><Icon name="trash" /></button>
          </figcaption>
        </figure>)}
      </div>
    </Section>}
  </Sheet>;
}
