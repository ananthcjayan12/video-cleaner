import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import type { HybridSegment, OwnMedia } from './hybrid-reel.js';
import { parseModelJson } from './text-models.js';
import { recordUsage } from './usage.js';

const exec = promisify(execFile);

/**
 * Which seconds of the owner's own clip to show (owner, 2026-12-03): the director only reads the clip's name and note,
 * so it guessed clipStart. Gemini now WATCHES each clip and, for every beat that uses it, gives the start second of the
 * part that shows what is being said at that moment. One call per clip; a failure keeps the director's guess.
 */
export type OwnClipBeat = { segId: string; seconds: number; line: string };

export function ownClipPrompt(item: Pick<OwnMedia, 'note' | 'seconds'>, beats: OwnClipBeat[]) {
  return [
    `This is a screen recording or video clip, ${(item.seconds ?? 0).toFixed(1)} s long, that will be shown (muted) in a short reel while a voice-over speaks.`,
    item.note.trim() ? `The creator's note about this clip: "${item.note.trim()}"` : '',
    'For each moment below, find the part of the clip that best SHOWS what the voice is saying at that moment, and give the second to start from.',
    'The part must run for the given length without leaving the clip, so start ≤ clip length − length. Prefer the moment the action happens (typing, tapping, the result appearing), not the idle second before it.',
    'If two moments use this clip, give them different parts when the clip allows it.',
    ...beats.map((beat) => `- ${beat.segId}: ${beat.seconds.toFixed(1)} s long. Voice: "${beat.line}"`),
    'Answer JSON only: {"picks":[{"segId":"…","start":seconds,"shows":"a few words on what is on screen"}]}',
  ].filter(Boolean).join('\n');
}

/** Clamp Gemini's answer into the clip; anything missing or broken keeps the old start. */
export function applyOwnClipPicks(segments: HybridSegment[], item: Pick<OwnMedia, 'seconds'>, raw: unknown) {
  const picks = Array.isArray((raw as { picks?: unknown })?.picks) ? (raw as { picks: Array<{ segId?: unknown; start?: unknown; shows?: unknown }> }).picks : [];
  const changed: Array<{ segId: string; start: number; shows: string }> = [];
  for (const pick of picks) {
    const seg = segments.find((candidate) => candidate.id === pick.segId && candidate.kind === 'own');
    const start = Number(pick.start);
    if (!seg || !Number.isFinite(start)) continue;
    const length = seg.end - seg.start;
    const max = Math.max(0, (item.seconds ?? 0) - length);
    seg.clipStart = Math.round(Math.max(0, Math.min(start, max)) * 100) / 100;
    changed.push({ segId: seg.id, start: seg.clipStart, shows: String(pick.shows ?? '').slice(0, 120) });
  }
  return changed;
}

export async function pickOwnClipStarts(options: {
  segments: HybridSegment[]; own: OwnMedia[]; words: Array<{ start: number; end: number; text: string }>;
  ffmpegBin: string; geminiApiKey?: string; model: string; workDir: string; onLine?: (line: string) => void;
}) {
  if (!options.geminiApiKey) return;
  for (const item of options.own.filter((m) => m.kind === 'video')) {
    const segs = options.segments.filter((seg) => seg.kind === 'own' && seg.ownId === item.id);
    if (!segs.length) continue;
    const beats = segs.map((seg) => ({ segId: seg.id, seconds: seg.end - seg.start,
      line: options.words.filter((word) => word.start >= seg.start - 0.05 && word.start < seg.end).map((word) => word.text).join(' ') }));
    try {
      // A small copy for Gemini: 360p, 4 frames a second (fine enough to pick a start), no sound, at most 5 minutes.
      const small = path.join(options.workDir, `own-${item.id}-gemini.mp4`);
      await exec(options.ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-i', item.file, '-t', '300', '-an', '-vf', 'scale=-2:360,fps=4', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', small], { timeout: 300_000 });
      const bytes = await fs.readFile(small); await fs.rm(small, { force: true });
      if (bytes.length > 19 * 1024 * 1024) { options.onLine?.(`${item.id}: too big for Gemini, kept the director's start`); continue; }
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(options.model)}:generateContent`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': options.geminiApiKey }, signal: AbortSignal.timeout(240_000),
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ inlineData: { mimeType: 'video/mp4', data: bytes.toString('base64') } }, { text: ownClipPrompt(item, beats) }] }], generationConfig: { temperature: 0.1, responseMimeType: 'application/json' } }),
      });
      const body = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>; usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number }; error?: { message?: string } };
      if (!response.ok) throw new Error(body.error?.message || String(response.status));
      await recordUsage({ kind: 'text', provider: 'gemini', model: options.model, inputTokens: body.usageMetadata?.promptTokenCount, outputTokens: body.usageMetadata?.candidatesTokenCount, task: 'own clip timing' });
      const changed = applyOwnClipPicks(options.segments, item, parseModelJson((body.candidates?.[0]?.content?.parts ?? []).map((part) => part.text ?? '').join('')));
      options.onLine?.(`${item.id}: ${changed.map((c) => `${c.segId} from ${c.start.toFixed(1)} s (${c.shows})`).join('; ') || 'no answer, kept the director\'s start'}`);
    } catch (error) {
      options.onLine?.(`${item.id}: Gemini could not watch it (${error instanceof Error ? error.message.slice(0, 120) : error}); kept the director's start`);
    }
  }
}
