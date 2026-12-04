import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { parseModelJson } from './text-models.js';
import { recordUsage } from './usage.js';

const exec = promisify(execFile);

/**
 * "Narration + clips" reels (owner, 2026-12-04): the doctor sends a voice-over and several clips (a procedure, the clinic,
 * random footage, photos). Gemini watches every clip next to the kept narration and edits them like a pro editor: a shot
 * list that covers the whole talk (which clip, which seconds, from which word), fast clean pacing, the most striking shot
 * as the hook. The shots are cut to 1080x1920 and joined on the narration's clock into the reel's base video, so the rest
 * of the camera-reel pipeline (cut, B-roll, Pixar/stick cut-aways, effects, captions) runs on it as on a talking video.
 * "match" shots show exactly what she says and are kept clear of pictures and cartoons; "filler" shots are where those go.
 */
export type MontageItem = { id: string; kind: 'video' | 'image'; file: string; name: string; note: string; seconds?: number };
export type MontageShot = { startWordId: string; itemId: string; clipStart: number; strength: 'match' | 'filler'; shows: string };
/** A shot placed on the narration's clock (source seconds) and on the kept talk (what the viewer hears). */
export type PlacedShot = MontageShot & { start: number; end: number; keptStart: number; keptEnd: number; endWordId: string };
type KeptWord = { id: string; text: string; start: number; end: number };

export function montagePrompt(items: MontageItem[], kept: KeptWord[], directions: string) {
  const lines: string[] = []; let line: KeptWord[] = [];
  for (const word of kept) {
    line.push(word);
    if (word.end - line[0].start > 4 || /[.?!]$/.test(word.text)) { lines.push(`${line[0].start.toFixed(1)} s: ${line.map((w) => `${w.id}:${w.text}`).join(' ')}`); line = []; }
  }
  if (line.length) lines.push(`${line[0].start.toFixed(1)} s: ${line.map((w) => `${w.id}:${w.text}`).join(' ')}`);
  const talk = kept.length ? kept[kept.length - 1].end : 0;
  return [
    `You are a top Instagram reel editor. A doctor recorded a ${talk.toFixed(0)} s voice-over (no face on camera) and sent the clips and photos above (each labelled with its id). Cut them into a slick, professional vertical reel over her voice.`,
    'Return a SHOT LIST that covers her whole talk, in order. Each shot starts on a word of the talk (startWordId) and runs until the next shot starts; the last runs to the end.',
    '- itemId: which clip or photo; clipStart: the second of that clip the shot starts from (0 for photos). Pick the seconds that SHOW what she is saying then (the procedure step, the tool, the result, the place, the patient moment).',
    '- Pacing: fast and clean like a pro edit: most shots 1.5-3.5 s, a continuous action that must be seen (a procedure step) up to 6 s, never longer. Cut on phrase breaks, not mid-word groups.',
    '- The FIRST shot (on the first word) is the hook: the most striking, eye-catching footage you have.',
    '- Never use shaky, blurry, black, out-of-focus or idle seconds; start where the action happens. Use every clip at least once when it fits; vary clips and angles; do not show the same seconds twice unless there is nothing else.',
    '- strength: "match" when the shot really shows what she says at that moment, "filler" when it is only a general fitting shot (pictures or cartoons may be added over fillers later).',
    '- shows: a few words on what is on screen.',
    directions.trim() ? `The creator's directions (follow them):\n${directions.trim()}` : '',
    'CLIPS AND PHOTOS:',
    ...items.map((item) => `- ${item.id}: ${item.kind}${item.seconds ? `, ${item.seconds.toFixed(1)} s` : ''}, "${item.name}"${item.note.trim() ? `; the creator says: ${item.note.trim()}` : ''}`),
    'Answer JSON only: {"shots":[{"startWordId":"…","itemId":"…","clipStart":seconds,"strength":"match"|"filler","shows":"…"}]}',
    `HER TALK (seconds: wordId:word …):\n${lines.join('\n')}`,
  ].filter(Boolean).join('\n');
}

/** Gemini's shot list → a clean list on known words and items (first shot on the first word), or a plain fallback. */
export function cleanMontageShots(raw: unknown, items: MontageItem[], kept: KeptWord[]): MontageShot[] {
  const at = new Map(kept.map((w, i) => [w.id, i])); const byId = new Map(items.map((item) => [item.id, item]));
  const list = Array.isArray((raw as { shots?: unknown })?.shots) ? (raw as { shots: Array<Record<string, unknown>> }).shots : [];
  const shots = list.map((s) => ({ index: at.get(String(s.startWordId)), item: byId.get(String(s.itemId)), clipStart: Number(s.clipStart), strength: s.strength === 'match' ? 'match' as const : 'filler' as const, shows: String(s.shows ?? '').slice(0, 120) }))
    .filter((s): s is { index: number; item: MontageItem; clipStart: number; strength: 'match' | 'filler'; shows: string } => s.index !== undefined && Boolean(s.item))
    .sort((a, b) => a.index - b.index)
    .filter((s, i, all) => i === 0 || s.index !== all[i - 1].index);
  if (!shots.length) return fallbackShots(items, kept);
  shots[0].index = 0; // the hook starts on the first word
  return shots.map((s) => ({ startWordId: kept[s.index].id, itemId: s.item.id, strength: s.strength, shows: s.shows,
    clipStart: s.item.kind === 'image' ? 0 : Math.round(Math.max(0, Math.min(Number.isFinite(s.clipStart) ? s.clipStart : 0, Math.max(0, (s.item.seconds ?? 0) - 1))) * 100) / 100 }));
}

/** No answer from Gemini: the clips in turn, about 3 s each, on phrase starts. */
export function fallbackShots(items: MontageItem[], kept: KeptWord[]): MontageShot[] {
  if (!items.length || !kept.length) return [];
  const shots: MontageShot[] = []; let last = -Infinity; const used = new Map<string, number>();
  for (const word of kept) {
    if (word.start - last < 3) continue;
    const item = items[shots.length % items.length]; const from = used.get(item.id) ?? 0;
    shots.push({ startWordId: word.id, itemId: item.id, clipStart: item.kind === 'video' && item.seconds ? from % Math.max(1, item.seconds - 2) : 0, strength: 'filler', shows: item.name });
    used.set(item.id, from + 3); last = word.start;
  }
  return shots;
}

/** Shots on both clocks: the narration's (where the base video is built) and the kept talk's (what the planners see). */
export function placeShots(shots: MontageShot[], kept: KeptWord[], sourceWords: Array<{ id: string; start: number; end: number }>, narrationSeconds: number): PlacedShot[] {
  const keptAt = new Map(kept.map((w, i) => [w.id, i])); const source = new Map(sourceWords.map((w) => [w.id, w]));
  const keptEnd = kept.length ? kept[kept.length - 1].end : 0;
  return shots.map((shot, i) => {
    const next = shots[i + 1]; const a = keptAt.get(shot.startWordId) ?? 0; const b = next ? (keptAt.get(next.startWordId) ?? kept.length) - 1 : kept.length - 1;
    return { ...shot, start: i === 0 ? 0 : source.get(shot.startWordId)?.start ?? 0, end: next ? source.get(next.startWordId)?.start ?? narrationSeconds : narrationSeconds,
      keptStart: i === 0 ? 0 : kept[a].start, keptEnd: next ? kept[(keptAt.get(next.startWordId) ?? 0)].start : keptEnd, endWordId: kept[Math.max(a, b)].id };
  }).filter((shot) => shot.end - shot.start > 0.04);
}

/** Gemini watches every clip (small copies) and photo together with the kept talk and returns the shot list. */
export async function planMontage(options: { items: MontageItem[]; kept: KeptWord[]; directions: string; ffmpegBin: string; geminiApiKey?: string; model: string; workDir: string; onLine?: (line: string) => void }) {
  if (!options.geminiApiKey) { options.onLine?.('No Gemini key: the clips are used in turn'); return fallbackShots(options.items, options.kept); }
  const totalVideo = options.items.reduce((n, item) => n + (item.kind === 'video' ? Math.min(item.seconds ?? 0, 300) : 0), 0);
  const fps = totalVideo <= 240 ? 2 : totalVideo <= 600 ? 1 : 0.5; // keep the request small enough to send inline
  const parts: Array<Record<string, unknown>> = [];
  for (const item of options.items) {
    const small = path.join(options.workDir, `montage-${item.id}-gemini.${item.kind === 'video' ? 'mp4' : 'jpg'}`);
    try {
      if (item.kind === 'video') await exec(options.ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-i', item.file, '-t', '300', '-an', '-vf', `scale=-2:${totalVideo > 600 ? 240 : 360},fps=${fps}`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '32', small], { timeout: 300_000 });
      else await exec(options.ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-i', item.file, '-frames:v', '1', '-vf', "scale='min(768,iw)':-2", '-q:v', '5', small], { timeout: 60_000 });
      const bytes = await fs.readFile(small);
      parts.push({ text: `${item.id} (${item.kind}):` }, { inlineData: { mimeType: item.kind === 'video' ? 'video/mp4' : 'image/jpeg', data: bytes.toString('base64') } });
    } catch (error) { options.onLine?.(`${item.id}: could not be read (${error instanceof Error ? error.message.slice(0, 80) : error})`); }
    finally { await fs.rm(small, { force: true }); }
  }
  const size = parts.reduce((n, p) => n + String((p.inlineData as { data?: string } | undefined)?.data ?? '').length, 0);
  if (!parts.length || size > 19 * 1024 * 1024) { options.onLine?.(size ? 'The clips are too long for Gemini to watch at once: used in turn' : 'No clip could be read'); return fallbackShots(options.items, options.kept); }
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(options.model)}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': options.geminiApiKey }, signal: AbortSignal.timeout(300_000),
      body: JSON.stringify({ contents: [{ role: 'user', parts: [...parts, { text: montagePrompt(options.items, options.kept, options.directions) }] }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json' } }),
    });
    const body = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>; usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number }; error?: { message?: string } };
    if (!response.ok) throw new Error(body.error?.message || String(response.status));
    await recordUsage({ kind: 'text', provider: 'gemini', model: options.model, inputTokens: body.usageMetadata?.promptTokenCount, outputTokens: body.usageMetadata?.candidatesTokenCount, task: 'clip edit' });
    return cleanMontageShots(parseModelJson((body.candidates?.[0]?.content?.parts ?? []).map((part) => part.text ?? '').join('')), options.items, options.kept);
  } catch (error) {
    options.onLine?.(`Gemini could not edit the clips (${error instanceof Error ? error.message.slice(0, 120) : error}): used in turn`);
    return fallbackShots(options.items, options.kept);
  }
}

const FIT = (d: number) => '[0:v]split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=24:2,eq=brightness=-0.08[bg];'
  + `[b]scale=1080:1920:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,fps=30,format=yuv420p,setsar=1,tpad=stop_mode=clone:stop_duration=${d.toFixed(3)},trim=duration=${d.toFixed(3)}[v]`;

/** The shots → one 1080x1920 30 fps video on the narration's clock, with the narration as its sound. Streams; no frames in memory. */
export async function renderMontage(options: { shots: PlacedShot[]; items: MontageItem[]; narration: string; ffmpegBin: string; outDir: string; onLine?: (line: string) => void }) {
  await fs.mkdir(options.outDir, { recursive: true });
  const byId = new Map(options.items.map((item) => [item.id, item])); const files: string[] = [];
  for (const [i, shot] of options.shots.entries()) {
    const item = byId.get(shot.itemId)!; const d = Math.max(0.1, shot.end - shot.start);
    const out = path.join(options.outDir, `shot-${String(i + 1).padStart(3, '0')}.mp4`);
    const input = item.kind === 'video' ? ['-ss', shot.clipStart.toFixed(2), '-t', d.toFixed(3), '-i', item.file] : ['-loop', '1', '-framerate', '30', '-t', d.toFixed(3), '-i', item.file];
    // Photos get a slow push-in so they never sit still.
    const graph = item.kind === 'video' ? FIT(d) : `${FIT(d).replace('[v]', '[f]')};[f]scale=w='1080*(1+0.06*t/${d.toFixed(3)})':h=-2:eval=frame,crop=1080:1920,setsar=1[v]`;
    await exec(options.ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', ...input, '-filter_complex', graph, '-map', '[v]', '-an', '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', out], { timeout: 300_000 });
    files.push(out); options.onLine?.(`Cut shot ${i + 1} of ${options.shots.length}`);
  }
  const list = path.join(options.outDir, 'shots.txt'); await fs.writeFile(list, files.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join('\n'));
  const joined = path.join(options.outDir, 'montage-video.mp4'); const output = path.join(options.outDir, 'source.mp4');
  await exec(options.ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', joined], { timeout: 300_000 });
  await exec(options.ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-i', joined, '-i', options.narration, '-map', '0:v', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', `${output}.part.mp4`], { timeout: 300_000 });
  await fs.rename(`${output}.part.mp4`, output);
  await Promise.all([...files, list, joined].map((f) => fs.rm(f, { force: true })));
  return output;
}

/** A narration (voice or a video with her voice) → a black 1080x1920 video with that sound, so it can start a camera-style reel. */
export async function narrationPlaceholder(ffmpegBin: string, narration: string, output: string) {
  await exec(ffmpegBin, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=black:s=1080x1920:r=30', '-i', narration, '-map', '0:v', '-map', '1:a:0', '-shortest',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-tune', 'stillimage', '-crf', '35', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', output], { timeout: 600_000 });
  return output;
}
