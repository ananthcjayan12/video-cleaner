/**
 * Remake a reel in another language, step 1 (owner, 2026-12-19: "reuse the images of the Malayalam reels"):
 * pick, for each picture beat of a finished reel, the frame of its video that shows the picture with the least on top,
 * and draw the exact caption box that sits on that frame (the same Glass Card render the reel was made with), so
 * erase.py can paint it out.
 *
 *   npx tsx scripts/remake/pick-frames.mts <project dir> <out dir>
 *
 * Writes <out>/picks.json: [{ id, mode, start, end, t, masks (caption images near t, 1080x300 at y=CAPTION_Y), prompt,
 * said }] and <out>/skipped.json (pictures that cannot be reused: text in another language, hidden under the PDF
 * pages or a graphic the whole time, or not a full-screen picture).
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { buildCaptionPhrases } from '../../server/captions.ts';
import { renderCaptionLayer } from '../../server/auto-reel.ts';
import { nichePack, packLook } from '../../server/niche-packs.ts';

const [projectDir, outDir] = process.argv.slice(2);
if (!projectDir || !outDir) throw new Error('usage: pick-frames.mts <project dir> <out dir>');
const auto = path.join(projectDir, 'auto');
const read = async <T,>(file: string) => JSON.parse(await fs.readFile(file, 'utf8')) as T;
type Word = { id: string; text: string; start: number; end: number };
const edited = await read<{ words: Word[]; duration?: number }>(path.join(auto, 'edited-words.json'));
const job = await read<{ finalSeconds?: number }>(path.join(auto, 'job.json'));
const duration = edited.duration ?? job.finalSeconds ?? 0;
const segments = (await read<{ segments: Array<Record<string, any>> }>(path.join(auto, 'hybrid-segments.json'))).segments;
const motion = await read<{ noCaptions?: Array<[number, number]> }>(path.join(auto, 'motion.json')).catch(() => ({ noCaptions: [] }));
const plan = await read<Record<string, any>>(path.join(auto, 'motion-plan.json')).catch(() => ({} as Record<string, any>));
const workspace = (await read<{ workspaceId?: string }>(path.join(projectDir, 'project.json'))).workspaceId ?? 'personal';
const niche = ((await read<{ workspaces: Array<{ id: string; niche?: string }> }>(path.join(process.env.HOME!, '.video-cleaner', 'workspaces.json'))).workspaces.find((w) => w.id === workspace)?.niche) as never;

// 1. The caption layer exactly as the reel drew it.
await fs.mkdir(outDir, { recursive: true });
const captionList = path.join(outDir, 'captions.txt');
const chrome = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
let chromeBin: string | null = null; for (const c of chrome) if (await fs.stat(c).then(() => true, () => false)) { chromeBin = c; break; }
const phrases = buildCaptionPhrases(edited.words, duration);
await renderCaptionLayer({ look: packLook(nichePack(niche)), phrases, duration, outputPath: captionList, chromeBin, workDir: outDir });
// The concat list: file / duration pairs, in order.
const timeline: Array<{ start: number; end: number; file: string }> = []; let clock = 0; let file = '';
for (const line of (await fs.readFile(captionList, 'utf8')).split('\n')) {
  const f = line.match(/^file '(.*)'$/); if (f) { file = f[1].replace(/'\\''/g, "'"); continue; }
  const d = line.match(/^duration ([\d.]+)/); if (d) { timeline.push({ start: clock, end: clock + Number(d[1]), file }); clock += Number(d[1]); }
}
const captionAt = (t: number) => timeline.find((run) => t >= run.start && t < run.end)?.file ?? null;
const capsOff = (t: number) => (motion.noCaptions ?? []).some(([a, b]) => t >= a && t < b);

// 2. Times something else covers the picture: the motion layer (graphics, punch words, PDF pages, call to action, hook)
// is a timed list of state images too; the state it shows longest over the reel is the empty one (nothing on top).
const motionRuns: Array<{ start: number; end: number; file: string }> = []; { let at = 0; let f = '';
  for (const line of (await fs.readFile(path.join(auto, 'motion-layer.txt'), 'utf8').catch(() => '')).split('\n')) {
    const m = line.match(/^file '(.*)'$/); if (m) { f = m[1]; continue; }
    const d = line.match(/^duration ([\d.]+)/); if (d) { motionRuns.push({ start: at, end: at + Number(d[1]), file: f }); at += Number(d[1]); }
  } }
const held = new Map<string, number>(); for (const run of motionRuns) held.set(run.file, (held.get(run.file) ?? 0) + run.end - run.start);
const emptyState = [...held].sort((a, b) => b[1] - a[1])[0]?.[0];
const wordAt = new Map(edited.words.map((w) => [w.id, w]));
const pdfFrom = wordAt.get(plan.pdf?.wordId)?.start; const pdfTo = wordAt.get(plan.pdf?.endWordId ?? plan.pdf?.wordId)?.end;
const inPdf = (t: number) => pdfFrom !== undefined && pdfTo !== undefined && t >= pdfFrom - 0.3 && t < pdfTo + 0.5; // the guide's pages fill the screen
const isCovered = (t: number) => { if (inPdf(t)) return true; const run = motionRuns.find((r) => t >= r.start && t < r.end); return Boolean(run && run.file !== emptyState); };

// 3. One frame per reusable picture: not covered, and the smallest caption box (none at all is best).
const area = new Map<string, number>();
const { execFileSync } = await import('node:child_process');
const alphaArea = (png: string) => {
  if (!area.has(png)) area.set(png, Number(execFileSync('python3', ['-I', '-c', 'import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).getchannel("A")\nprint(sum(1 for v in im.getdata() if v>8))', png]).toString().trim()));
  return area.get(png)!;
};
const OTHER_SCRIPT = /[\u0D00-\u0D7F\u0900-\u097F]|malayalam/i;
const picks: unknown[] = []; const skipped: unknown[] = [];
for (const seg of segments) {
  if (seg.kind !== 'broll') continue;
  const said = (seg.said?.text as string | undefined) ?? edited.words.filter((w) => w.start >= seg.start - 0.01 && w.start < seg.end).map((w) => w.text).join(' ');
  const base = { id: seg.id, mode: seg.mode, start: seg.start, end: seg.end, prompt: seg.prompt ?? '', look: seg.look, said };
  if (seg.mode !== 'full') { skipped.push({ ...base, why: `${seg.mode} picture (not full screen)` }); continue; }
  if (OTHER_SCRIPT.test(seg.prompt ?? '')) { skipped.push({ ...base, why: 'has writing in Malayalam' }); continue; }
  let best: { t: number; masks: string[]; size: number } | null = null;
  for (let t = seg.start + 0.12; t < seg.end - 0.1; t += 1 / 15) {
    if (isCovered(t)) continue;
    // Every caption image shown within 0.25 s either side: the reel's timing and this re-render can be a few frames apart.
    const near = [...new Set([-0.25, -0.125, 0, 0.125, 0.25].map((d) => (capsOff(t + d) ? null : captionAt(t + d))).filter((m): m is string => Boolean(m)))];
    const shown = near.filter((m) => alphaArea(m) > 0);
    const size = shown.reduce((sum, m) => sum + alphaArea(m), 0);
    if (!best || size < best.size) best = { t: Math.round(t * 1000) / 1000, masks: shown, size };
    if (best.size === 0) break;
  }
  if (!best) { skipped.push({ ...base, why: 'covered by a graphic or the PDF the whole time' }); continue; }
  // An app screen under the caption: painting it out invents letters (seen 19 Dec: garbled comment names), so a
  // screenshot is only taken from a frame with no caption on it.
  if (best.size && (seg.look === 'screenshot' || /\b(app|interface|screen|insights|comments?|profile|whatsapp|pdf)\b/i.test(seg.prompt ?? ''))) { skipped.push({ ...base, why: 'app screen with the caption over it' }); continue; }
  picks.push({ ...base, t: best.t, masks: best.masks, maskPixels: best.size });
}
await fs.writeFile(path.join(outDir, 'picks.json'), JSON.stringify(picks, null, 1));
await fs.writeFile(path.join(outDir, 'skipped.json'), JSON.stringify(skipped, null, 1));
console.log(`${picks.length} pictures to take, ${skipped.length} to make again`);
