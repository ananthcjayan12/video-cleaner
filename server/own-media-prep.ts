import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import type { OwnMedia } from './hybrid-reel.js';
import { parseModelJson } from './text-models.js';
import { recordUsage } from './usage.js';

const exec = promisify(execFile);

/**
 * The creator's own photos and clips, read against the voice-over BEFORE the director plans (owner, 2026-12-12):
 * "read the script first, then take the clips, so the planner can decide where they go". Gemini says what each photo
 * shows (so a clinic's profile screenshot is put on the lines about that clinic), and cuts each long clip into short
 * pieces that show what the voice-over talks about. The director then places photos and pieces, again and again where
 * they fit. Anything Gemini cannot do keeps the item as it was. Kept in auto/own-prepared.json for redos.
 */
export const LONG_CLIP = 7; // seconds: longer clips are cut into pieces
const PIECE = { min: 1.5, max: 6 };
const MAX_PIECES = 8;

type Word = { start: number; end: number; text: string };
export type Piece = { start: number; end: number; shows: string };

/** The voice-over in lines of about 8 words with their start second, for Gemini. */
export function voiceOverText(words: Word[]) {
  const lines: string[] = [];
  for (let i = 0; i < words.length; i += 8) lines.push(`[${words[i].start.toFixed(1)} s] ${words.slice(i, i + 8).map((w) => w.text).join(' ')}`);
  return lines.join('\n');
}

export function photosPrompt(items: OwnMedia[], voiceOver: string) {
  return [
    'These are the creator\'s own pictures for a short reel. Here is the reel\'s voice-over:',
    voiceOver,
    `For each picture, in order (${items.map((item) => item.id).join(', ')}), say in one short line what it shows: who or what, and any name, @handle, clinic name or number you can read (for example "Instagram profile of vaduvanchal_dentalcare, 1,047 followers"). Then name the voice-over moment it fits best.`,
    'Answer JSON only: {"items":[{"id":"M1","shows":"…","fits":"a few words of the line it fits"}]}',
  ].join('\n');
}

export function clipPrompt(item: OwnMedia, voiceOver: string) {
  return [
    `This is the creator's own video clip, ${(item.seconds ?? 0).toFixed(1)} s long, for a short reel. It will be shown muted while this voice-over plays:`,
    voiceOver,
    item.note.trim() ? `The creator's note about this clip: "${item.note.trim()}"` : '',
    `Cut it into up to ${MAX_PIECES} short pieces, each ${PIECE.min}-${PIECE.max} s, that best SHOW things the voice-over talks about (a person, a place, a screen, an action), so they can be shown on those lines. Each piece is one steady moment: start when the action starts, never on a shaky camera move or a cut in the clip. Pieces must not overlap. Skip parts that show nothing useful.`,
    'For each piece say in one short line what it shows, including any name, @handle or clinic name you can read.',
    'Answer JSON only: {"pieces":[{"start":seconds,"end":seconds,"shows":"…"}]}',
  ].filter(Boolean).join('\n');
}

/** Gemini's pieces, kept inside the clip, 1.5-6 s each, no overlaps, in order. */
export function cleanPieces(raw: unknown, seconds: number): Piece[] {
  const list = Array.isArray((raw as { pieces?: unknown })?.pieces) ? (raw as { pieces: Array<Record<string, unknown>> }).pieces : [];
  const pieces = list.map((p) => ({ start: Math.max(0, Number(p.start)), end: Math.min(seconds, Number(p.end)), shows: String(p.shows ?? '').trim().slice(0, 160) }))
    .filter((p) => Number.isFinite(p.start) && Number.isFinite(p.end))
    .map((p) => ({ ...p, end: Math.min(p.end, p.start + PIECE.max) }))
    .filter((p) => p.end - p.start >= PIECE.min - 0.01)
    .sort((a, b) => a.start - b.start);
  const out: Piece[] = [];
  for (const piece of pieces) if (!out.length || piece.start >= out.at(-1)!.end - 0.05) out.push({ start: Math.round(piece.start * 100) / 100, end: Math.round(piece.end * 100) / 100, shows: piece.shows });
  return out.slice(0, MAX_PIECES);
}

export async function askGemini(parts: unknown[], options: { geminiApiKey: string; model: string; task: string }) {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(options.model)}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': options.geminiApiKey }, signal: AbortSignal.timeout(240_000),
    body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { temperature: 0.1, responseMimeType: 'application/json' } }),
  });
  const body = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>; usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number }; error?: { message?: string } };
  if (!response.ok) throw new Error(body.error?.message || String(response.status));
  await recordUsage({ kind: 'text', provider: 'gemini', model: options.model, inputTokens: body.usageMetadata?.promptTokenCount, outputTokens: body.usageMetadata?.candidatesTokenCount, task: options.task });
  return parseModelJson((body.candidates?.[0]?.content?.parts ?? []).map((part) => part.text ?? '').join(''));
}

export async function prepareOwnMedia(options: {
  own: OwnMedia[]; words: Word[]; ffmpegBin: string; geminiApiKey?: string; model: string; dir: string; onLine?: (line: string) => void;
}): Promise<OwnMedia[]> {
  const { own, ffmpegBin } = options;
  if (!own.length || !options.geminiApiKey) return own;
  const voiceOver = voiceOverText(options.words);
  // Same items and same voice-over as last time (a redo): the same pieces.
  const stats = await Promise.all(own.map((item) => fs.stat(item.file).then((st) => `${item.id}:${st.size}:${Math.round(st.mtimeMs)}:${item.note}`, () => item.id)));
  const key = createHash('sha1').update(`${stats.join('|')}#${voiceOver}`).digest('hex');
  const cacheFile = path.join(options.dir, 'own-prepared.json');
  const cached = await fs.readFile(cacheFile, 'utf8').then((text) => JSON.parse(text) as { key: string; items: OwnMedia[] }, () => null);
  if (cached?.key === key && (await Promise.all(cached.items.map((item) => fs.access(item.file).then(() => true, () => false)))).every(Boolean)) return cached.items;
  const gemini = { geminiApiKey: options.geminiApiKey, model: options.model };
  const shows = new Map<string, string>();

  // 1. Photos: one look at all of them (small copies), with the voice-over.
  const photos = own.filter((item) => item.kind === 'image');
  if (photos.length) {
    try {
      const parts: unknown[] = [];
      for (const item of photos) {
        const small = path.join(options.dir, `own-${item.id}-look.jpg`);
        await exec(ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-i', item.file, '-frames:v', '1', '-vf', "scale='min(768,iw)':-2", '-q:v', '4', small], { timeout: 60_000 });
        parts.push({ text: `Picture ${item.id}:` }, { inlineData: { mimeType: 'image/jpeg', data: (await fs.readFile(small)).toString('base64') } });
        await fs.rm(small, { force: true });
      }
      const raw = await askGemini([...parts, { text: photosPrompt(photos, voiceOver) }], { ...gemini, task: 'own photos' }) as { items?: Array<{ id?: unknown; shows?: unknown; fits?: unknown }> };
      for (const entry of raw?.items ?? []) if (typeof entry.id === 'string' && entry.shows) shows.set(entry.id, `${String(entry.shows).slice(0, 160)}${entry.fits ? ` (fits: ${String(entry.fits).slice(0, 80)})` : ''}`);
      options.onLine?.(`Gemini looked at your ${photos.length} photo${photos.length === 1 ? '' : 's'}`);
    } catch (error) { options.onLine?.(`Gemini could not look at your photos (${error instanceof Error ? error.message.slice(0, 100) : error})`); }
  }

  // 2. Clips: Gemini watches each one with the voice-over; long ones become short pieces.
  const out: OwnMedia[] = [];
  for (const item of own) {
    if (item.kind === 'image') { out.push(shows.has(item.id) ? { ...item, shows: shows.get(item.id) } : item); continue; }
    try {
      const small = path.join(options.dir, `own-${item.id}-watch.mp4`);
      await exec(ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-i', item.file, '-t', '300', '-an', '-vf', 'scale=-2:360,fps=4', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', small], { timeout: 300_000 });
      const bytes = await fs.readFile(small); await fs.rm(small, { force: true });
      if (bytes.length > 19 * 1024 * 1024) throw new Error('too big to send');
      const seconds = Math.min(item.seconds ?? 0, 300);
      const raw = await askGemini([{ inlineData: { mimeType: 'video/mp4', data: bytes.toString('base64') } }, { text: clipPrompt(item, voiceOver) }], { ...gemini, task: 'own clip pieces' });
      const pieces = cleanPieces(raw, seconds);
      if ((item.seconds ?? 0) <= LONG_CLIP || !pieces.length) {
        out.push(pieces.length ? { ...item, shows: pieces.map((p) => p.shows).filter(Boolean).join('; ').slice(0, 200) } : item);
        if ((item.seconds ?? 0) > LONG_CLIP) options.onLine?.(`${item.id}: Gemini found no pieces; the whole clip stays`);
        continue;
      }
      // Each piece is its own short clip next to the original (own/M2-1.mp4 …), so the reel uses it as any clip.
      for (const [i, piece] of pieces.entries()) {
        const file = path.join(path.dirname(item.file), `${item.id}-${i + 1}.mp4`);
        await exec(ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', piece.start.toFixed(2), '-i', item.file, '-t', (piece.end - piece.start).toFixed(2), '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', file], { timeout: 300_000 });
        out.push({ id: `${item.id}-${i + 1}`, kind: 'video', file, name: `${item.name} (${piece.start.toFixed(1)}-${piece.end.toFixed(1)} s)`.slice(0, 80), note: item.note, seconds: piece.end - piece.start,
          width: item.width, height: item.height, shows: piece.shows, parent: item.id });
      }
      options.onLine?.(`${item.id}: cut into ${pieces.length} pieces (${pieces.map((p) => p.shows).slice(0, 3).join('; ')})`);
    } catch (error) {
      options.onLine?.(`${item.id}: Gemini could not watch it (${error instanceof Error ? error.message.slice(0, 100) : error}); the whole clip stays`);
      out.push(item);
    }
  }
  await fs.writeFile(cacheFile, JSON.stringify({ key, items: out }, null, 2));
  return out;
}
