import { useEffect, useRef, useState } from 'react';
import { api, uploadFile } from '../api';
import { chooseFiles } from '../device-files';

/**
 * "Tell the director (optional)" (owner, 2026-12-03): one small card after the voice/talk is approved, for every reel kind.
 * Type how to plan the scenes, or hold a voice note (Gemini writes it down so it can be checked), and add screenshots
 * with an optional "where". Empty = the AI decides everything, exactly as before.
 */
export type DirectorPictureDraft = { uploadId: string; name: string; note: string };
export type DirectorDraft = { notes: string; pictures: DirectorPictureDraft[] };
export const emptyDirector = (): DirectorDraft => ({ notes: '', pictures: [] });
export const directorBody = (draft?: DirectorDraft) => (draft && (draft.notes.trim() || draft.pictures.length)
  ? { notes: draft.notes.trim(), pictures: draft.pictures.map(({ uploadId, note }) => ({ uploadId, note: note.trim() })) } : undefined);

const AUDIO_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac'];
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function DirectorNotes({ value, onChange, pictures = true, videos = false, disabled }: { value: DirectorDraft; onChange: (next: DirectorDraft) => void; pictures?: boolean; videos?: boolean; disabled?: boolean }) {
  const [open, setOpen] = useState(Boolean(value.notes || value.pictures.length));
  const [status, setStatus] = useState<'' | 'recording' | 'writing' | 'uploading'>('');
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');
  const recorder = useRef<MediaRecorder | null>(null);
  const latest = useRef(value); latest.current = value;
  useEffect(() => () => { recorder.current?.stream.getTracks().forEach((t) => t.stop()); }, []);
  useEffect(() => { if (status !== 'recording') return; const t = window.setInterval(() => setSeconds((s) => s + 1), 1000); return () => window.clearInterval(t); }, [status]);

  async function startRecording() {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = typeof MediaRecorder === 'undefined' ? '' : AUDIO_TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? '';
      const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const mime = rec.mimeType || type || 'audio/webm';
        const file = new File(chunks, `director-note.${mime.includes('mp4') || mime.includes('aac') ? 'm4a' : 'webm'}`, { type: mime });
        void (async () => {
          try {
            setStatus('writing');
            const { text } = await api.directorVoiceNote(await uploadFile(file));
            const now = latest.current; onChange({ ...now, notes: [now.notes.trim(), text].filter(Boolean).join('\n') });
          } catch (err) { setError(err instanceof Error ? err.message : String(err)); }
          finally { setStatus(''); }
        })();
      };
      recorder.current = rec; rec.start(); setSeconds(0); setStatus('recording');
    } catch { setError('The microphone could not be opened. Allow it in the browser, or type the note.'); }
  }
  const stopRecording = () => { recorder.current?.stop(); recorder.current = null; };

  async function addPictures() {
    const files = await chooseFiles(videos ? 'image/*,video/*,.jpg,.jpeg,.png,.webp,.mov,.mp4,.m4v' : 'image/*,.jpg,.jpeg,.png,.webp', true); // opens inside the click
    const room = 6 - value.pictures.length; if (!files.length || room <= 0) return;
    setError(''); setStatus('uploading');
    try {
      const added: DirectorPictureDraft[] = [];
      for (const file of files.slice(0, room)) added.push({ uploadId: await uploadFile(file), name: file.name, note: '' });
      const now = latest.current; onChange({ ...now, pictures: [...now.pictures, ...added] });
    } catch (err) { setError(err instanceof Error ? err.message : String(err)); }
    finally { setStatus(''); }
  }
  const setPicture = (uploadId: string, note: string) => onChange({ ...value, pictures: value.pictures.map((p) => (p.uploadId === uploadId ? { ...p, note } : p)) });
  const removePicture = (uploadId: string) => onChange({ ...value, pictures: value.pictures.filter((p) => p.uploadId !== uploadId) });
  const busy = disabled || Boolean(status);

  if (!open) return (
    <button type="button" className="pr-card dn-closed" onClick={() => setOpen(true)} disabled={disabled}>
      <span><strong>🎬 Tell the director</strong> <small className="muted">(optional)</small><br /><small className="muted">Say how to plan the scenes{pictures ? ' or add screenshots' : ''}. Skip it and the AI decides.</small></span>
      <span aria-hidden="true">›</span>
    </button>
  );
  return (
    <section className="pr-card dn">
      <div className="pr-row" style={{ justifyContent: 'space-between' }}><strong>🎬 Tell the director <small className="muted">(optional)</small></strong>
        {!value.notes && !value.pictures.length && <button type="button" className="pr-btn small text" onClick={() => setOpen(false)}>Skip</button>}</div>
      <textarea className="pr-caption" rows={3} value={value.notes} maxLength={3000} disabled={busy} onChange={(e) => onChange({ ...value, notes: e.target.value })}
        placeholder={'e.g. Open with a shop owner missing calls. When I say "500 reviews" show a Google reviews screen. No doctor photos.'} />
      <div className="pr-row" style={{ flexWrap: 'wrap', gap: 8 }}>
        {status === 'recording'
          ? <button type="button" className="pr-btn small danger" onClick={stopRecording}>■ Stop · {clock(seconds)}</button>
          : <button type="button" className="pr-btn small" disabled={busy} onClick={() => void startRecording()}>{status === 'writing' ? 'Writing it down…' : '🎤 Say it instead'}</button>}
        {pictures && <button type="button" className="pr-btn small" disabled={busy || value.pictures.length >= 6} onClick={() => void addPictures()}>{status === 'uploading' ? 'Uploading…' : videos ? '🖼️ Add screenshots or videos' : '🖼️ Add screenshots'}</button>}
      </div>
      {status === 'recording' && <small className="muted">Talk like you'd tell an editor: what to show, and where. Tap Stop when done.</small>}
      {value.pictures.map((p, i) => (
        <div key={p.uploadId} className="dn-own">
          <div className="dn-own-head"><span>{/\.(mov|mp4|m4v|webm|mkv)$/i.test(p.name) ? '🎬' : '🖼️'} {i + 1}. {p.name}</span><button type="button" className="pr-btn small text" onClick={() => removePicture(p.uploadId)} aria-label={`Remove ${p.name}`}>Remove</button></div>
          <input type="text" value={p.note} maxLength={300} disabled={busy} placeholder="Where to show it, e.g. when I say ‘Google reviews’ (optional)" onChange={(e) => setPicture(p.uploadId, e.target.value)} />
        </div>
      ))}
      {error && <p className="pr-error">{error}</p>}
    </section>
  );
}

/** Record a voice note; Gemini writes it down and the text is handed to onText. Used by "Say it instead" and the new design's mic. */
export function useVoiceNote(onText: (text: string) => void) {
  const [status, setStatus] = useState<'' | 'recording' | 'writing'>(''); const [seconds, setSeconds] = useState(0); const [error, setError] = useState('');
  const recorder = useRef<MediaRecorder | null>(null);
  const handOver = useRef(onText); handOver.current = onText;
  useEffect(() => () => { recorder.current?.stream.getTracks().forEach((t) => t.stop()); }, []);
  useEffect(() => { if (status !== 'recording') return; const t = window.setInterval(() => setSeconds((s) => s + 1), 1000); return () => window.clearInterval(t); }, [status]);
  async function start() {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = typeof MediaRecorder === 'undefined' ? '' : AUDIO_TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? '';
      const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined); const chunks: Blob[] = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const mime = rec.mimeType || type || 'audio/webm';
        const file = new File(chunks, `voice-note.${mime.includes('mp4') || mime.includes('aac') ? 'm4a' : 'webm'}`, { type: mime });
        void (async () => {
          try { setStatus('writing'); handOver.current((await api.directorVoiceNote(await uploadFile(file))).text); }
          catch (err) { setError(err instanceof Error ? err.message : String(err)); }
          finally { setStatus(''); }
        })();
      };
      recorder.current = rec; rec.start(); setSeconds(0); setStatus('recording');
    } catch { setError('The microphone could not be opened. Allow it in the browser, or type it.'); }
  }
  const stop = () => { recorder.current?.stop(); recorder.current = null; };
  return { status, seconds, error, start, stop, clock: clock(seconds) };
}

/** "🎤 Say it instead" on its own (used by "Tell us what to change"): record, Gemini writes it down, the text is handed back. */
export function VoiceNoteButton({ onText, disabled, hint }: { onText: (text: string) => void; disabled?: boolean; hint?: string }) {
  const { status, seconds, error, start, stop } = useVoiceNote(onText);
  return (
    <>
      {status === 'recording'
        ? <button type="button" className="pr-btn small danger" onClick={stop}>■ Stop · {clock(seconds)}</button>
        : <button type="button" className="pr-btn small" disabled={disabled || status === 'writing'} onClick={() => void start()}>{status === 'writing' ? 'Writing it down…' : '🎤 Say it instead'}</button>}
      {status === 'recording' && hint && <small className="muted">{hint}</small>}
      {error && <p className="pr-error">{error}</p>}
    </>
  );
}
