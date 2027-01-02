import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { recordUsage } from './usage.js';

const exec = promisify(execFile);

/**
 * "Tell the director" (owner, 2026-12-03): an optional step after the voice is approved, for every kind of reel. The
 * creator says how to plan the scenes (typed, or spoken as a voice note that Gemini writes down) and can add
 * screenshots/pictures, each with an optional "where" line. Saved per reel in <workDir>/director.json and read by the
 * planner of that reel kind: the talk-to-camera B-roll planner, the hybrid director, and the stick-figure planner.
 */
/** kind "video" (camera reels, 2026-12-04): a clip of hers (treatment, event, screen recording) that Gemini places as B-roll (server/own-videos.ts). */
export type DirectorPicture = { id: string; file: string; name: string; note: string; kind?: 'image' | 'video'; seconds?: number;
  /** Added on the new-reel screen ("Your own clips & photos"); kept when the director step is saved later. */
  fromStart?: boolean };
export const directorImages = (notes?: DirectorNotes | null) => (notes?.pictures ?? []).filter((p) => p.kind !== 'video');
export const directorVideos = (notes?: DirectorNotes | null) => (notes?.pictures ?? []).filter((p) => p.kind === 'video');
export type DirectorNotes = { notes: string; pictures: DirectorPicture[] };

export const MAX_DIRECTOR_PICTURES = 6;
const FILE = 'director.json';

export const hasDirectorNotes = (notes?: DirectorNotes | null): notes is DirectorNotes => Boolean(notes && (notes.notes.trim() || notes.pictures.length));
export const cleanDirectorText = (value: unknown) => (typeof value === 'string' ? value.trim().slice(0, 3000) : '');

export async function saveDirectorNotes(workDir: string, notes: DirectorNotes) {
  if (!hasDirectorNotes(notes)) return void await fs.rm(path.join(workDir, FILE), { force: true });
  await fs.writeFile(path.join(workDir, FILE), JSON.stringify(notes, null, 2));
}
export async function loadDirectorNotes(workDir: string): Promise<DirectorNotes | null> {
  const raw = await fs.readFile(path.join(workDir, FILE), 'utf8').then((text) => JSON.parse(text) as Partial<DirectorNotes>).catch(() => null);
  if (!raw) return null;
  const pictures = (Array.isArray(raw.pictures) ? raw.pictures : []).filter((p) => p?.id && p.file);
  const notes = { notes: cleanDirectorText(raw.notes), pictures: await Promise.all(pictures.map(async (p) => ((await fs.stat(p.file).catch(() => null)) ? p : null))).then((list) => list.filter((p): p is DirectorPicture => Boolean(p))) };
  return hasDirectorNotes(notes) ? notes : null;
}

/** Copy the creator's pictures into the reel folder as P1.jpg, P2.jpg… (JPEG, so every planner/renderer can read them). */
export async function storeDirectorPictures(options: { workDir: string; ffmpegBin: string; pictures: Array<{ source: string; name: string; note: string; kind?: 'image' | 'video' }>; startAt?: number; max?: number; fromStart?: boolean }): Promise<DirectorPicture[]> {
  const dir = path.join(options.workDir, 'director'); await fs.mkdir(dir, { recursive: true });
  const out: DirectorPicture[] = [];
  for (const [i, picture] of options.pictures.slice(0, options.max ?? MAX_DIRECTOR_PICTURES).entries()) {
    const id = `P${(options.startAt ?? 0) + i + 1}`; const from = options.fromStart ? { fromStart: true } : {};
    if (picture.kind === 'video') { // kept as it is (linked, not copied when possible); Gemini watches it later
      const file = path.join(dir, `${id}${path.extname(picture.source).toLowerCase() || '.mp4'}`); await fs.rm(file, { force: true });
      await fs.link(picture.source, file).catch(() => fs.copyFile(picture.source, file));
      const { stdout } = await exec(options.ffmpegBin.replace(/ffmpeg(\.exe)?$/, 'ffprobe$1'), ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { timeout: 60_000 }).catch(() => ({ stdout: '' }));
      const seconds = Number(String(stdout).trim());
      if (!(seconds > 0.5)) throw new Error(`${picture.name} could not be read as a video.`);
      out.push({ id, file, name: picture.name.slice(0, 80), note: picture.note.trim().slice(0, 300), kind: 'video', seconds: Math.round(seconds * 10) / 10, ...from });
      continue;
    }
    const file = path.join(dir, `${id}.jpg`);
    await exec(options.ffmpegBin, ['-hide_banner', '-v', 'error', '-y', '-i', picture.source, '-frames:v', '1', '-vf', "scale='min(2160,iw)':-2", '-q:v', '2', file], { timeout: 60_000 })
      .catch(() => { throw new Error(`${picture.name} could not be read as a picture (use JPG, PNG or a screenshot).`); });
    out.push({ id, file, name: picture.name.slice(0, 80), note: picture.note.trim().slice(0, 300), ...from });
  }
  return out;
}

/** The block every planner gets: the creator's own words come first, they outrank the planner's taste. */
export function directorNotesPrompt(notes: DirectorNotes | null | undefined, picturesLine?: string) {
  if (!hasDirectorNotes(notes)) return '';
  return [
    'THE CREATOR\'S DIRECTIONS (follow them; they outrank your own taste and any default rule except the output format):',
    notes.notes.trim() ? notes.notes.trim() : '',
    directorImages(notes).length && picturesLine ? picturesLine : '',
    directorVideos(notes).length && picturesLine ? `The creator's own VIDEOS (${directorVideos(notes).map((v) => v.id).join(', ')}) are placed by another step; do not plan anything for them.` : '',
    ...(picturesLine ? directorImages(notes).map((p) => `  ${p.id}: "${p.name}". WHERE: ${p.note || '(no note: put it on the line it shows best)'}`) : []),
  ].filter(Boolean).join('\n');
}

/** A spoken voice note → clear written directions (Gemini listens; the creator can still edit the text). */
export async function transcribeVoiceNote(options: { file: string; ffmpegBin: string; geminiApiKey?: string; model: string; workDir: string; /** Another kind of note: what to write down. */ prompt?: string }) {
  if (!options.geminiApiKey) throw new Error('No Gemini API key is set, so voice notes cannot be written down. Type the note instead.');
  const mp3 = path.join(options.workDir, `voice-note-${Date.now().toString(36)}.mp3`);
  try {
    await exec(options.ffmpegBin, ['-hide_banner', '-v', 'error', '-y', '-i', options.file, '-t', '300', '-vn', '-ac', '1', '-ar', '16000', '-b:a', '48k', mp3], { timeout: 120_000 });
    const bytes = await fs.readFile(mp3);
    const prompt = options.prompt ?? [
      'This is a voice note from a creator to the editor of their short Instagram reel. They may speak Malayalam, English or a mix.',
      'Write down what they ask for as clear, short directions in English, one per line (scene ideas, which picture or clip goes where, what to show on which words, what to avoid).',
      'Keep every exact phrase from the reel that they quote (in its own language and script), and keep names, numbers and app names exactly.',
      'Do not add anything they did not say. Text only, no heading.',
    ].join('\n');
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(options.model)}:generateContent`, {
      method: 'POST', headers: { 'x-goog-api-key': options.geminiApiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ inlineData: { mimeType: 'audio/mp3', data: bytes.toString('base64') } }, { text: prompt }] }], generationConfig: { temperature: 0.1 } }),
      signal: AbortSignal.timeout(120_000),
    });
    if (!response.ok) throw new Error(`Gemini could not read the voice note (${response.status}).`);
    const data = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>; usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number } };
    await recordUsage({ kind: 'text', provider: 'gemini', model: options.model, inputTokens: data.usageMetadata?.promptTokenCount, outputTokens: data.usageMetadata?.candidatesTokenCount, task: 'director voice note' }).catch(() => undefined);
    const text = (data.candidates?.[0]?.content?.parts ?? []).map((part) => part.text ?? '').join('').trim();
    if (!text) throw new Error('Nothing could be heard in the voice note. Try again a little closer to the phone.');
    return text.slice(0, 3000);
  } finally { await fs.rm(mp3, { force: true }); }
}
