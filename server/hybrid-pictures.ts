import { createHash } from 'node:crypto';
import { NO_REAL_PEOPLE } from './real-people.js';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { generateWithAgentCli, type ImageProviderConfig } from './broll.js';
import { generateChatGptImages, type BrowserEngine, type ChatGptImageRequest } from './chatgpt-images.js';
import type { HybridLook, HybridSegment } from './hybrid-reel.js';
import { cutSheet } from './stick-pictures.js';
import { reportStep } from './pipelines.js';
import { recordUsage } from './usage.js';

/**
 * Pictures for a hybrid reel (owner, 2026-12-03):
 * - full-screen and split pictures are made one by one in high resolution;
 * - card / blur pictures (shown small on a 4:5 card) are made FOUR to a sheet (2×2, white gutters) and cut apart;
 * - Codex image generation first (ChatGPT plan, no browser, three at a time); ChatGPT in Chrome only for what Codex missed.
 * Every picture must look original and real: hyper-realistic photos, or screenshots of the very latest app interfaces.
 */

const PHOTO = 'A hyper-realistic, original photograph of a real moment, as if shot this year on a full-frame camera or a flagship phone: natural motivated light, real skin texture and real materials, true-to-life colours, slight natural imperfections, shallow depth of field where natural. Any people are Indian, candid, not models posing. It must never look like stock photography, an illustration, 3D, CGI or AI art. No added text, no logos, no watermarks.';
const SCREENSHOT = 'A real screenshot, pixel-sharp, exactly as captured on a current 2026 phone or computer: the very latest app interface style (modern rounded UI, current status bar with an IST time and battery, real spacing, dark or light mode), crisp readable text exactly as written. When the prompt names a real product (for example ElevenLabs, Google Gemini, Google AI Studio, Google Flow, Claude, ChatGPT, Codex, Instagram, WhatsApp, iPhone Shortcuts), recreate that product\'s actual, current 2026 interface exactly as it looks today: its real name and logo, real layout, colours, fonts, sidebar, menus, buttons and icons, so anyone who uses it recognises it at once. Only screens of no particular product use a made-up app name. Not a photo of a screen, not a mock-up, not an illustration, never an old-looking interface.';
/** Architectural presentation drawings (owner, 2026-12-18: Roniya, "drawings like a professional architectural channel"). */
const DRAWING = 'A clean, professional architectural presentation drawing, as a landscape architect would show a client: crisp vector-like lines on a warm off-white board, soft flat colours (lawn greens, stone greys, warm wood, water blue), trees as soft round canopies with gentle drop shadows, paving joints, simple furniture in plan. Top-down plan, section or axonometric as the prompt says. At most a few short dimension labels such as "5.0 m" in small rounded tags; no other words, titles, logos or north arrows. Not a photo, not a hand-drawn mess, not 3D-rendered realism.';
const lookText = (look?: HybridLook) => (look === 'screenshot' ? SCREENSHOT : look === 'drawing' ? DRAWING : PHOTO);
/** A build-up step: the picture before it with only this change (made from it with the picture attached). */
export function buildStepPrompt(change: string, look?: HybridLook) {
  return `EDIT the attached picture. Keep EVERYTHING exactly as it is: the same camera angle, framing, crop, scale, style, light, colours and every element already there. Change ONLY this: ${change.trim()}\nPut the change ON the design itself (the plot, yard, room or space the picture is about), exactly where it says (left / right / near the gate…), inside its boundary; never outside the walls or the edge of the space unless the change says so.\n\nThe result must look like the next frame of the same design, so the two can cross-fade with nothing jumping. ${lookText(look)} Vertical 9:16 image, high resolution.`;
}

export function hybridSinglePrompt(prompt: string, look?: HybridLook, wide = false) {
  // Split face beats show the picture in a wide card under the face (owner, 2026-12-09), so those are made landscape.
  // NO_REAL_PEOPLE (owner, 2026-12-11): never a made-up doctor, clinic name or profile standing in for a real one.
  return `${prompt.trim()}\n\n${lookText(look)} ${NO_REAL_PEOPLE} ${wide ? 'Horizontal 3:2 (landscape) image, no text, the subject centred and filling the middle with nothing important near the edges (it is shown in a rounded landscape card)' : 'Vertical 9:16 image'}, high resolution, the main subject in the middle so it can be cropped.`;
}

export function hybridSheetPrompt(cells: Array<{ prompt: string; look?: HybridLook }>) {
  const list = cells.map((cell, i) => `${i + 1}. [${cell.look === 'screenshot' ? 'SCREENSHOT' : 'PHOTO'}] ${cell.prompt.trim()}`).join('\n');
  const looks = new Set(cells.map((cell) => cell.look ?? 'photo'));
  return `ONE vertical 2:3 image laid out as a contact sheet: exactly 4 separate pictures in a grid of 2 columns × 2 rows, read left to right, top to bottom.
Between the cells and around the outside there must be thick, pure white (#FFFFFF) gutters, about 5% of the image width, perfectly straight, so each picture can be cut out cleanly. Every cell is the same size, filled edge to edge with its own picture, no borders, no rounded corners, no captions, no numbers. No cell may have a pure white background at its edges (screens use dark mode or a light grey app background, paper is off-white), so the white gutters stay clearly separate. Keep each picture's subject in the middle of its cell, it will be cropped to 4:5.
The 4 pictures must look like 4 different REAL, original images, never like AI art:
${list}
${looks.has('photo') ? `PHOTO cells: ${PHOTO}\n` : ''}${looks.has('screenshot') ? `SCREENSHOT cells: ${SCREENSHOT} Crop to the part that matters so the text is large enough to read in its cell.\n` : ''}EVERY cell: ${NO_REAL_PEOPLE}\n`;
}

export type HybridPictureJob =
  | { kind: 'single'; id: string; seg: HybridSegment }
  | { kind: 'sheet'; id: string; segs: HybridSegment[] };

/** Full / split -> one picture each; card / blur -> sheets of 4 (a last group of 1 is made on its own, 2-3 get spare cells). */
export function groupHybridPictures(segments: HybridSegment[]): HybridPictureJob[] {
  // Build-up steps are made later, each from the picture before it (makeHybridPictures).
  const wanted = segments.filter((seg) => (seg.kind === 'broll' || seg.mode === 'split') && seg.prompt && !seg.buildsOn);
  const small = wanted.filter((seg) => seg.kind === 'broll' && (seg.mode === 'card' || seg.mode === 'blur'));
  const big = wanted.filter((seg) => !small.includes(seg));
  const jobs: HybridPictureJob[] = big.map((seg) => ({ kind: 'single', id: seg.id, seg }));
  for (let i = 0; i < small.length; i += 4) {
    const group = small.slice(i, i + 4);
    if (group.length === 1) jobs.push({ kind: 'single', id: group[0].id, seg: group[0] });
    // The id names its pictures, so a sheet of other pictures (a later change) never reuses this one's file.
    else jobs.push({ kind: 'sheet', id: `sheet-${Math.floor(i / 4) + 1}-${createHash('sha1').update(group.map((seg) => `${seg.id}:${seg.prompt}`).join('|')).digest('hex').slice(0, 6)}`, segs: group });
  }
  return jobs;
}

const sheetCells = (segs: HybridSegment[]) => {
  const cells = segs.map((seg) => ({ prompt: seg.prompt!, look: seg.look }));
  // Spare cells keep the 2×2 grid; they are thrown away after cutting.
  while (cells.length < 4) cells.push({ prompt: `Spare: a different angle of picture 1, same subject and look.`, look: segs[0].look });
  return cells;
};

export function hybridJobPrompt(job: HybridPictureJob) {
  return job.kind === 'single' ? hybridSinglePrompt(job.seg.prompt!, job.seg.look, job.seg.mode === 'split') : hybridSheetPrompt(sheetCells(job.segs));
}

/** Makes the pictures and returns segment id -> picture file. Pictures already on disk are kept (resume). */
export async function makeHybridPictures(options: {
  segments: HybridSegment[]; dir: string; workDir: string; config: ImageProviderConfig; browser: BrowserEngine;
  ffmpeg: string; ffprobe: string; say: (line: string) => void; note: (line: string) => void; signal?: AbortSignal;
  /** Tests swap the image makers. references: pictures attached to the request (a build-up step's picture before it). */
  makeCodex?: (prompt: string, outPng: string, references?: string[]) => Promise<void>;
  makeChatGpt?: (requests: ChatGptImageRequest[]) => Promise<void>;
  /** Orchestration: which maker goes first and whether the other makes what it missed. */
  order?: Array<'codex' | 'chatgpt'>; codexModel?: string; codexEffort?: string; step?: string;
}): Promise<Map<string, string>> {
  const order = options.order?.length ? options.order : ['codex', 'chatgpt'] as const;
  const out = path.join(options.dir, 'hybrid-broll'); await fs.mkdir(out, { recursive: true });
  const files = new Map<string, string>();
  const have = async (file: string) => ((await fs.stat(file).catch(() => null))?.size ?? 0) > 10_000;
  // A picture already made for a segment (an earlier run) is kept.
  const todo: HybridSegment[] = [];
  // Only beats that show a made picture: a beat changed to her own photo or the face must not get its old picture back.
  for (const seg of options.segments.filter((item) => (item.kind === 'broll' || item.mode === 'split') && item.prompt)) {
    const own = path.join(out, `${seg.id}.png`);
    // "Change pictures" (hybrid-beat-edit.ts): the pictures already in the reel stay, only the changed beats are made.
    const placed = seg.kind === 'talking' ? seg.picture : seg.kind === 'broll' ? seg.file : undefined;
    if (await have(own)) files.set(seg.id, own); else if (placed && await have(placed)) files.set(seg.id, placed); else todo.push(seg);
  }
  const jobs = groupHybridPictures(todo);
  const steps = todo.filter((seg) => seg.buildsOn);
  if (!jobs.length && !steps.length) return files;
  const raw = (job: HybridPictureJob) => path.join(out, `${job.id}.png`);
  const cutName = (job: HybridPictureJob, i: number) => path.join(out, `${job.id}-cut-${i + 1}.jpg`);
  const sheets = jobs.filter((job) => job.kind === 'sheet').length;
  options.say(`Codex image gen: ${jobs.length - sheets} high-res + ${sheets} sheet${sheets === 1 ? '' : 's'} of 4 (${jobs.reduce((n, job) => n + (job.kind === 'sheet' ? job.segs.length : 1), 0)} pictures)…`);

  const config = { ...options.config, codexImageModel: options.codexModel, codexImageEffort: options.codexEffort };
  const makeCodex = options.makeCodex ?? (async (prompt: string, outPng: string, references: string[] = []) => {
    await generateWithAgentCli('codex-cli', prompt, config, options.workDir, outPng, references);
    await recordUsage({ kind: 'image', provider: 'codex-imagegen', images: 1, task: 'hybrid pictures' });
  });
  const missingJobs = async () => { const left: HybridPictureJob[] = []; for (const job of jobs) if (!(await have(raw(job)))) left.push(job); return left; };
  const runCodex = async (list: HybridPictureJob[]) => {
    let next = 0; let done = 0;
    const worker = async () => {
      while (next < list.length) {
        const job = list[next++];
        for (let attempt = 0; attempt < 2 && !(await have(raw(job))); attempt++) {
          if (options.signal?.aborted) throw new Error('Stopped.');
          try { await makeCodex(hybridJobPrompt(job), raw(job)); }
          catch (error) { options.note(`codex ${job.id}: ${error instanceof Error ? error.message.slice(0, 160) : String(error)}`); }
        }
        options.note(`Codex pictures: ${++done} of ${list.length}`);
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  };
  const runChatGpt = async (list: HybridPictureJob[]) => {
    const requests: ChatGptImageRequest[] = list.map((job) => ({ id: job.id, prompt: hybridJobPrompt(job), aspect: job.kind === 'single' && job.seg.mode === 'split' ? '16:9' : '9:16', outputPath: raw(job) }));
    const makeChatGpt = options.makeChatGpt ?? (async (reqs: ChatGptImageRequest[]) => {
      await generateChatGptImages({ engine: options.browser, workDir: options.workDir, requests: reqs, batch: true, signal: options.signal, onLine: (line) => options.note(line.slice(0, 160)) });
    });
    await makeChatGpt(requests).catch((error) => options.say(`ChatGPT pictures failed: ${error instanceof Error ? error.message.slice(0, 160) : error}`));
  };
  // The step's main maker first; the backup (if any) only for what it could not make.
  let usedBackup = false;
  for (const [n, maker] of order.entries()) {
    const list = n === 0 ? jobs : await missingJobs();
    if (!list.length) break;
    if (n > 0) { usedBackup = true; options.say(`${order[0] === 'codex' ? 'Codex' : 'ChatGPT'} missed ${list.length}; ${maker === 'codex' ? 'Codex image gen' : 'ChatGPT in Chrome'} makes those…`); }
    if (maker === 'codex') await runCodex(list); else await runChatGpt(list);
  }
  const left = (await missingJobs()).length;
  await reportStep(options.step, left ? { ok: false, error: `${left} of ${jobs.length} pictures missing` } : { ok: true, ...(usedBackup ? { backup: order[1] === 'codex' ? 'Codex image gen' : 'ChatGPT in Chrome' } : {}) });

  for (const job of jobs) {
    if (!(await have(raw(job)))) continue;
    if (job.kind === 'single') { files.set(job.id, raw(job)); continue; }
    let cuts = await Promise.all(job.segs.map(async (_, i) => ((await have(cutName(job, i))) ? cutName(job, i) : '')));
    if (!cuts.every(Boolean)) {
      const names = await cutSheet({ ffmpeg: options.ffmpeg, ffprobe: options.ffprobe, sheet: raw(job), outDir: out, prefix: `${job.id}-cut`, cols: 2, rows: 2, signal: options.signal });
      cuts = names.map((name) => path.join(out, name));
    }
    job.segs.forEach((seg, i) => { if (cuts[i]) files.set(seg.id, cuts[i]); });
  }
  if (steps.length) await makeBuildSteps(steps, files, out, makeCodex, have, options);
  options.say(`${files.size} pictures ready`);
  return files;
}

/**
 * Build-up steps (owner, 2026-12-18): each is an edit of the picture before it, so they are made in order; the runs
 * themselves go side by side. A step whose picture before it is missing waits for nothing: it is made from its own
 * words as a picture of its own (the reel still shows something).
 */
async function makeBuildSteps(steps: HybridSegment[], files: Map<string, string>, out: string, makeCodex: (prompt: string, outPng: string, references?: string[]) => Promise<void>,
  have: (file: string) => Promise<boolean>, options: { say: (line: string) => void; note: (line: string) => void; signal?: AbortSignal }) {
  const runs: HybridSegment[][] = [];
  for (const seg of steps) { const run = runs.find((list) => list.at(-1)!.id === seg.buildsOn); if (run) run.push(seg); else runs.push([seg]); }
  options.say(`Build-ups: ${steps.length} step${steps.length === 1 ? '' : 's'} in ${runs.length} run${runs.length === 1 ? '' : 's'}…`);
  await Promise.all(runs.map(async (run) => {
    for (const seg of run) {
      const file = path.join(out, `${seg.id}.png`);
      const before = files.get(seg.buildsOn!);
      for (let attempt = 0; attempt < 2 && !(await have(file)); attempt++) {
        if (options.signal?.aborted) throw new Error('Stopped.');
        try { await (before ? makeCodex(buildStepPrompt(seg.prompt!, seg.look), file, [before]) : makeCodex(hybridSinglePrompt(seg.prompt!, seg.look), file)); }
        catch (error) { options.note(`codex ${seg.id}: ${error instanceof Error ? error.message.slice(0, 160) : String(error)}`); }
      }
      if (await have(file)) files.set(seg.id, file);
    }
  }));
}
