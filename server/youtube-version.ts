/**
 * The YouTube version of a finished reel (owner, 2027-01-02, Jithu first). Instagram's "PDF എന്ന് comment ചെയ്യൂ" sends
 * the PDF by DM; YouTube cannot, so there the same second says "Link എന്റെ channel page-ൽ ഉണ്ട്": the spoken words, the
 * sticker on the PDF and the captions change in place. The reel still says which PDF it is, and nothing else changes.
 *
 * Made from the finished video when the Short is sent and deleted after it: only the normal reel is kept. An account has
 * it when brands/<id>/youtube holds its kit: kit.json (caption words, description line, link), line.wav (the line in its
 * own voice), sticker.png (1080x1920, over the PDF's "Comment PDF" sticker),
 * patch.png (the PDF scene's dark backdrop, over the old caption) and card.mp4 (shown over the ask when the
 * reel has no PDF scene there). When the change cannot be made cleanly it says so; the Short is then held, never sent.
 */
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { brandDir } from './brand-theme.js';
import { buildCaptionPhrases } from './captions.js';
import { screenshotHtml } from './chrome-pdf.js';

const exec = promisify(execFile);
const FPS = 30;
type Styled = Array<[text: string, key: 0 | 1]>;
export type YouTubeKit = { dir: string; caption: Styled; description: string; link: string };
export type TimedWord = { text: string; start: number; end: number };
export type Span = { start: number; end: number };
export type CommentAsk = { from: number; to: number };

/** The account's YouTube kit, or null: its Shorts are the reels as they are. */
export async function loadYouTubeKit(workspaceId: string): Promise<YouTubeKit | null> {
  const dir = path.join(brandDir(workspaceId), 'youtube');
  const raw = await fs.readFile(path.join(dir, 'kit.json'), 'utf8').then((text) => JSON.parse(text) as Partial<YouTubeKit>, () => null);
  if (!raw || !Array.isArray(raw.caption) || !raw.description) return null;
  for (const file of ['line.wav', 'sticker.png', 'patch.png', 'card.mp4']) if (!await fs.stat(path.join(dir, file)).then((s) => s.size > 0, () => false)) return null;
  return { dir, caption: raw.caption, description: String(raw.description), link: String(raw.link ?? '') };
}

const PDF = /pdf|പിഡിഎഫ്/i; const COMMENT = /comment|കമന്റ|കമൻറ|കമെന്റ/i; const BEFORE = /^(താഴെ|ഒറ്റ$|വാക്ക്)/;
const PART = /^(താഴെ|എന്ന|ഒറ്റ$|വാക്ക്|ഇട്ട|ഇടൂ|ഇട്|ചെയ്|മതി|type|എഴുതി|comment|കമന്റ|കമൻറ|["“‘']?pdf)/i;
/** The words that ask for the comment ("PDF എന്ന് comment ചെയ്തോ.", "comment-ൽ PDF എന്ന് ഇട്ടോ.", "comment PDF"): the last such ask. */
export function findCommentAsk(words: string[]): CommentAsk | null {
  let found: CommentAsk | null = null;
  words.forEach((word, i) => {
    if (!PDF.test(word)) return;
    const near: number[] = [];
    for (let j = Math.max(0, i - 5); j < Math.min(words.length, i + 6); j += 1)
      if (COMMENT.test(words[j]) && words.slice(Math.min(i, j), Math.max(i, j) + 1).every((w) => PART.test(w))) near.push(j);
    if (!near.length) return;
    let from = Math.min(i, ...near); let to = Math.max(i, ...near);
    while (from > 0 && BEFORE.test(words[from - 1])) from -= 1;
    while (to + 1 < words.length && !/[.?!,]$/.test(words[to]) && PART.test(words[to + 1])) to += 1;
    found = { from, to };
  });
  return found;
}

/** The post text for YouTube: the comment ask becomes the kit's line, with the link under it. */
export function youtubeCaptionText(caption: string, kit: Pick<YouTubeKit, 'description' | 'link'>) {
  return caption.split('\n').map((line) => {
    const words = line.trim().split(/\s+/); const ask = findCommentAsk(words);
    if (!ask) return line;
    const text = [...words.slice(0, ask.from), kit.description, ...words.slice(ask.to + 1)].join(' ');
    return kit.link ? `${text}\n${kit.link}` : text;
  }).join('\n');
}

export type ReelScenes = {
  /** The PDF scene (broll-placed.json), when the reel has one. */
  pdf?: Span;
  /** Pictures behind and after it (hybrid-plan.json); `comment`: a screen where the comment is typed or shown. */
  pictures: Array<Span & { comment?: boolean }>;
  /** Where the big captions are off (stick scenes write their own words). */
  noCaptions: Span[];
};
export type Overlay = { kind: 'pill' | 'solid' | 'patch' | 'sticker' | 'card'; from: number; to: number; phrase?: number };
export type PillText = { start: number; end: number; words: Styled; old: Styled };
export type VersionPlan = {
  /** Where the spoken line starts, and the cut in the old voice. */
  insert: number; mute: Span;
  /** Time added so the line fits before the next word (the picture holds). */
  extra: number;
  /** Hold the picture from `from` until `to` (the old sticker fades out in between). */
  hold?: Span;
  overlays: Overlay[]; phrases: PillText[];
};
export class YouTubeVersionProblem extends Error {}
const snap = (value: number) => Math.ceil(value * FPS - 0.01) / FPS;

/**
 * Everything that changes, on the reel's own clock. `sticker` is where the old sticker was really seen in the video.
 * The same rules made the 47 older reels by hand first (owner, 2027-01-02).
 */
export function planYouTubeVersion(words: TimedWord[], ask: CommentAsk, duration: number, lineSeconds: number, kitCaption: Styled, scenes: ReelScenes, sticker: Span | null): VersionPlan {
  const start = words[ask.from].start; const end = words[ask.to].end;
  const before = ask.from ? words[ask.from - 1].end : 0; const next = words[ask.to + 1]?.start; const last = next === undefined;
  const limit = last ? duration - 0.08 : next - 0.06;
  const insert = start + 0.02 + lineSeconds <= limit ? start + 0.02 : Math.max(before + 0.09, limit - lineSeconds);
  const extra = insert + lineSeconds - limit > 0.005 ? snap(insert + lineSeconds - limit) : 0;
  const muteFrom = Math.max(before + 0.02, Math.min(start - 0.05, insert));
  const mute = { start: muteFrom, end: Math.max(Math.min(end + 0.28, last ? duration - 0.02 : next - 0.05), muteFrom + 0.1) };

  const phrases: PillText[] = []; let index = 0;
  for (const phrase of buildCaptionPhrases(words, duration)) {
    const ids = phrase.words.map(() => index++); const inside = ids.map((id) => id >= ask.from && id <= ask.to);
    if (!inside.some(Boolean)) continue;
    const text: Styled = [];
    phrase.words.forEach((word, i) => { if (!inside[i]) text.push([word.text, word.key ? 1 : 0]); else if (ids[i] === ask.from) text.push(...kitCaption); });
    phrases.push({ start: phrase.start, end: phrase.end, words: text.length ? text : kitCaption, old: phrase.words.map((word) => [word.text, word.key ? 1 : 0]) });
  }

  const overlays: Overlay[] = []; let hold: Span | undefined;
  const onPdf = Boolean(scenes.pdf && sticker && start > scenes.pdf.start - 0.3 && start < scenes.pdf.end);
  if (scenes.pdf && sticker) {
    const on = sticker.start - 0.37; const off = sticker.end - 2 / FPS;
    // The picture that was under the ask can come back for a moment after the PDF (a phone typing "PDF"): held over too.
    const under = scenes.pictures.find((p) => p.comment && p.start < scenes.pdf!.end - 0.05 && p.end > scenes.pdf!.end + 0.05 && p.start > start - 1.5 && p.end - scenes.pdf!.end < 1.2);
    const back = duration - off < 0.7 ? duration : snap(Math.max(scenes.pdf.end, under ? under.end + 0.14 : 0));
    hold = { start: off, end: Math.min(back, duration) };
    if (onPdf) phrases.forEach((phrase, i) => {
      const from = Math.max(phrase.start + 0.034, i ? phrases[i - 1].end : 0, on - 0.25); const to = Math.min(phrase.end, off);
      if (to - from > 0.05) overlays.push({ kind: 'patch', from, to }, { kind: 'pill', from, to, phrase: i });
      const hidden = scenes.noCaptions.some((span) => span.start < hold!.end + 0.1 && span.end > hold!.end);
      if (i === phrases.length - 1 && phrase.end > hold!.end + 0.03 && !hidden) overlays.push({ kind: 'solid', from: hold!.end, to: phrase.end, phrase: i });
    });
    overlays.push({ kind: 'sticker', from: on, to: off });
  }
  if (!onPdf) {
    // No PDF on screen while the line is spoken: the card covers it, from cut to cut where the pictures allow it.
    const scene = scenes.pictures.find((p) => p.start <= start + 0.05 && p.end > start); const first = scene && start - scene.start <= 1 ? scene.start : Math.max(before, start - 0.05);
    const ends = scenes.pictures.map((p) => p.end).filter((t) => t >= end - 0.05 && t <= (next ?? duration) + 0.25).sort((a, b) => a - b)[0];
    const to = Math.min(duration, Math.max(ends ?? 0, next !== undefined ? next - 0.03 : duration, ends ? ends + 0.17 : 0));
    if (scenes.pdf && to > scenes.pdf.start && start < scenes.pdf.start) overlays.push({ kind: 'card', from: first, to: Math.min(to, scenes.pdf.start) });
    else overlays.push({ kind: 'card', from: first, to });
  }
  if (extra && !hold) throw new YouTubeVersionProblem('the new line is longer than the time the old one had');
  return { insert, mute, extra, hold, overlays, phrases };
}

/** Where the old "Comment PDF" sticker is fully visible: its pink icon, one pixel per frame. */
export async function oldStickerSpan(ffmpegBin: string, video: string, window: Span): Promise<Span | null> {
  const from = Math.max(0, window.start - 0.3); const seconds = window.end + 0.6 - from;
  const { stdout } = await exec(ffmpegBin, ['-v', 'error', '-ss', from.toFixed(3), '-t', seconds.toFixed(3), '-i', video, '-vf', `fps=${FPS},scale=1080:1920,crop=24:40:606:1135,scale=1:1:flags=area,format=rgb24`, '-f', 'rawvideo', '-'], { encoding: 'buffer', maxBuffer: 1 << 24 });
  const near = (value: number, to: number, by: number) => Math.abs(value - to) < by; const seen: number[] = [];
  for (let i = 0; i < stdout.length / 3; i += 1) if (near(stdout[3 * i], 255, 22) && near(stdout[3 * i + 1], 85, 40) && near(stdout[3 * i + 2], 140, 40)) seen.push(i);
  return seen.length > 8 ? { start: from + seen[0] / FPS, end: from + seen.at(-1)! / FPS } : null;
}

const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** One caption card in the reel's own look (GlassCard.tsx), at least as big as the old one under it. */
const pillPage = (fontDir: string, text: PillText, solid: boolean) => `<!DOCTYPE html><meta charset="utf-8"><style>
@font-face{font-family:J;src:url("${fontDir}/PlusJakartaSans-VF.ttf");font-weight:200 800}@font-face{font-family:A;src:url("${fontDir}/AnekMalayalam-VF.ttf");font-weight:100 800}
*{box-sizing:border-box}html,body{margin:0;background:transparent}body{width:1080px;height:300px;overflow:hidden;display:grid;place-items:center;font-family:J,A,sans-serif}
.p{border:1.5px solid rgba(255,255,255,.22);border-radius:30px;padding:23.9px 41.4px 21.2px;text-align:center;font-size:46px;font-weight:700;line-height:1.5;color:#fff;letter-spacing:.3px;word-spacing:.16em;display:flex;flex-direction:column;justify-content:center}.p div{white-space:nowrap}b{font-weight:700;color:#7fe3d6}</style><body></body><script>
const cx=document.createElement('canvas').getContext('2d');const m=t=>{cx.font="700 46px J, A, sans-serif";return cx.measureText(t).width};
function lines(W){const sp=m(' ')+.16*46,L=[];let l=[],u=0;const U=[];for(const w of W){const a=U.at(-1);if(a&&w[1]&&a.at(-1)[1])a.push(w);else U.push([w])}for(const n of U){const w=m(n.map(x=>x[0]).join(' '));if(l.length&&u+sp+w>800){L.push(l);l=[];u=0}u+=(l.length?sp:0)+w;l.push(...n)}if(l.length)L.push(l);return L}
function box(W){const d=document.createElement('div');d.className='p';for(const l of lines(W)){const r=document.createElement('div');r.innerHTML=l.map(w=>w[1]?'<b>'+w[0]+'</b>':w[0]).join(' ');d.append(r)}document.body.append(d);return d}
const html=${JSON.stringify([text.words, text.old].map((list) => list.map(([word, key]) => [escapeHtml(word), key]))).replace(/</g, '\\u003c')};
Promise.all(['700','800'].flatMap(w=>[document.fonts.load(w+' 46px J'),document.fonts.load(w+' 46px A','വേ')])).then(()=>{const o=box(html[1]),r=o.getBoundingClientRect();o.remove();const d=box(html[0]);d.style.minWidth=r.width+8+'px';d.style.minHeight=r.height+8+'px';d.style.background='${solid ? 'rgba(20,22,27,.97)' : 'rgba(14,16,22,.46)'}';window.pillLines=lines(html[0]).length;window.ready=true})</script>`;

/** The ffmpeg filter graph and inputs for a plan. Input 0 is the reel, 1 the spoken line. */
export function versionGraph(plan: VersionPlan, duration: number, files: { patch: string; sticker: string; card: string; pill: (phrase: number, solid: boolean) => string }) {
  const t = (value: number) => Math.max(0, value).toFixed(3); const inputs: string[] = []; let at = 2; let now = 'v';
  const graph = [`[0:v]fps=${FPS},scale=1080:1920,setpts=PTS-STARTPTS[v]`];
  for (const item of plan.overlays) {
    const show = `enable='between(t,${t(item.from)},${t(item.to - 0.004)})'`;
    if (item.kind === 'card') {
      inputs.push('-i', files.card); graph.push(`[${at}:v]fps=${FPS},setpts=PTS-STARTPTS+${t(item.from)}/TB[cd${at}]`, `[${now}][cd${at}]overlay=eof_action=repeat:${show}[v${at}]`);
    } else {
      const file = item.kind === 'sticker' ? files.sticker : item.kind === 'patch' ? files.patch : files.pill(item.phrase!, item.kind === 'solid');
      inputs.push('-i', file); graph.push(`[${now}][${at}:v]overlay=${item.kind === 'sticker' ? '0:0' : item.kind === 'patch' ? '60:1282' : '0:1250'}:${show}[v${at}]`);
    }
    now = `v${at}`; at += 1;
  }
  if (plan.hold) {
    const { start, end } = plan.hold; const still = (Math.max(0, end - start) + plan.extra).toFixed(4);
    if (end >= duration - 1e-3) graph.push(`[${now}]trim=end=${t(start)},tpad=stop_mode=clone:stop_duration=${still},setpts=PTS-STARTPTS[out]`);
    else graph.push(`[${now}]split[x1][x2]`, `[x1]trim=end=${t(start)},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=${still}[y1]`, `[x2]trim=start=${t(end)},setpts=PTS-STARTPTS[y2]`, '[y1][y2]concat=n=2:v=1[out]');
  } else graph.push(`[${now}]null[out]`);
  const stereo = 'aresample=48000,aformat=channel_layouts=stereo'; const { mute, insert, extra } = plan;
  graph.push(`[0:a]${stereo},asetpts=PTS-STARTPTS,asplit[a1][a2]`, `[a1]atrim=end=${t(mute.start + 0.02)},afade=t=out:st=${t(mute.start)}:d=0.02,apad=whole_dur=${t(mute.end + extra)}[b1]`,
    `[a2]atrim=start=${t(mute.end)},asetpts=PTS-STARTPTS,afade=t=in:d=0.03[b2]`, '[b1][b2]concat=n=2:v=0:a=1[bb]', `[1:a]${stereo},volume=1.15,adelay=${Math.max(0, Math.round(insert * 1000))}:all=1[ln]`,
    '[bb][ln]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.89:level=false[sound]');
  return { inputs, graph: graph.join(';') };
}

/**
 * May a reel go to YouTube by itself now? It is out on Instagram since the account switched this on, and was never sent
 * (or sending was cut off before PostPilot had it). A failed, held or cancelled Short waits for a person.
 */
export function youtubeAutoDue(project: { postedAt?: string; instagramPost?: { status: string }; youtubePost?: { status: string; auto?: boolean; held?: boolean; postId?: string; error?: string } }, since: string) {
  if (project.instagramPost?.status !== 'published' || !project.postedAt || Date.parse(project.postedAt) < Date.parse(since)) return false;
  const post = project.youtubePost;
  return !post || Boolean(post.status === 'failed' && post.auto && !post.held && !post.postId && post.error?.startsWith('Sending was interrupted'));
}

const seconds = async (ffprobeBin: string, file: string) => Number((await exec(ffprobeBin, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file])).stdout);
const readJson = <T>(file: string) => fs.readFile(file, 'utf8').then((text) => JSON.parse(text) as T, () => null);

/** The scenes a finished reel was made with, from its own files in auto/. */
export async function reelScenes(autoDir: string): Promise<ReelScenes> {
  const placed = await readJson<{ scenes?: Array<Span & { id: string }> }>(path.join(autoDir, 'broll-placed.json'));
  const motion = await readJson<{ noCaptions?: Array<[number, number]> }>(path.join(autoDir, 'motion.json'));
  const hybrid = await readJson<{ segments?: Array<Span & { kind: string; prompt?: string }> }>(path.join(autoDir, 'hybrid-plan.json'));
  const pdf = placed?.scenes?.find((scene) => scene.id === 'pdf');
  const pictures = [...(hybrid?.segments ?? []).filter((s) => s.kind !== 'stick').map(({ start, end, prompt }) => ({ start, end, comment: /comment/i.test(prompt ?? '') })),
    ...(placed?.scenes ?? []).filter((s) => s.id !== 'pdf').map(({ start, end }) => ({ start, end }))];
  return { ...(pdf ? { pdf: { start: pdf.start, end: pdf.end } } : {}), pictures, noCaptions: (motion?.noCaptions ?? []).map(([start, end]) => ({ start, end })) };
}

/**
 * Makes the YouTube version in `outDir`. Returns null when the reel does not ask for a comment (it goes as it is).
 * Throws YouTubeVersionProblem when it would not be clean: the caller holds the Short and tells the owner.
 */
export async function makeYouTubeVersion(options: { video: string; autoDir: string; outDir: string; kit: YouTubeKit; ffmpegBin: string; ffprobeBin: string; chromeBin: string; fontDir: string }): Promise<{ file: string; plan: VersionPlan } | null> {
  const { video, kit, ffmpegBin, ffprobeBin, outDir } = options;
  const words = (await readJson<{ words: TimedWord[] }>(path.join(options.autoDir, 'edited-words.json')))?.words;
  if (!words?.length) throw new YouTubeVersionProblem('its word times are missing');
  const duration = await seconds(ffprobeBin, video); const ask = findCommentAsk(words.map((word) => word.text)); const scenes = await reelScenes(options.autoDir);
  const sticker = scenes.pdf ? await oldStickerSpan(ffmpegBin, video, scenes.pdf) : null;
  if (!ask) {
    if (sticker || (words.some((w) => PDF.test(w.text)) && words.some((w) => COMMENT.test(w.text)))) throw new YouTubeVersionProblem('it asks for a comment in words the app does not know');
    return null;
  }
  if (scenes.pdf && !sticker) throw new YouTubeVersionProblem('the "Comment PDF" sticker was not found on the PDF');
  const plan = planYouTubeVersion(words, ask, duration, await seconds(ffprobeBin, path.join(kit.dir, 'line.wav')), kit.caption, scenes, sticker);
  await fs.mkdir(outDir, { recursive: true });
  const pill = (phrase: number, solid: boolean) => path.join(outDir, `pill-${phrase}${solid ? 's' : ''}.png`);
  for (const item of plan.overlays) {
    if (item.phrase === undefined) continue;
    const solid = item.kind === 'solid'; const png = pill(item.phrase, solid); const page = `${png}.html`;
    await fs.writeFile(page, pillPage(pathToFileURL(options.fontDir).href, plan.phrases[item.phrase], solid));
    await screenshotHtml(options.chromeBin, page, png, { width: 1080, height: 300, transparent: true, readyWhen: 'window.ready' });
  }
  const { inputs, graph } = versionGraph(plan, duration, { patch: path.join(kit.dir, 'patch.png'), sticker: path.join(kit.dir, 'sticker.png'), card: path.join(kit.dir, 'card.mp4'), pill });
  const file = path.join(outDir, 'youtube.mp4');
  await exec('nice', ['-n', '10', ffmpegBin, '-hide_banner', '-v', 'error', '-y', '-i', video, '-i', path.join(kit.dir, 'line.wav'), ...inputs, '-filter_complex', graph, '-map', '[out]', '-map', '[sound]',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', file], { maxBuffer: 1 << 24, timeout: 20 * 60_000 });
  // Checked before it is used: the right length, and no old sticker left anywhere near the PDF.
  const made = await seconds(ffprobeBin, file);
  if (Math.abs(made - duration - plan.extra) > 0.25) throw new YouTubeVersionProblem(`it came out ${made.toFixed(1)} s long instead of ${(duration + plan.extra).toFixed(1)} s`);
  if (scenes.pdf && await oldStickerSpan(ffmpegBin, file, { start: scenes.pdf.start, end: scenes.pdf.end + plan.extra })) throw new YouTubeVersionProblem('the "Comment PDF" sticker still shows');
  return { file, plan };
}
