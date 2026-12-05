import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { guideDir, guideFileName, guidePdf, instagramHandle } from './reel-guide.js';

/**
 * A reel's free PDF on catalogue.srshti.co.in (the Worker in ~/flosspost/catalogue keeps them in R2):
 *   /<who>          that person's freebie page (Jithu: /jithu, the owner's own account: /ananthu), for the Instagram bio
 *   /<who>/<slug>   the PDF's page, the link people get in the DM. It opens with "From this reel": the reel's Instagram
 *                   cover and the word people commented, so they know which reel it is for.
 * Config: CATALOGUE_TOKEN (+ CATALOGUE_URL) or ~/.video-cleaner/catalogue.json { "url", "token" }. The address is kept
 * in <workDir>/guide/published.json, so a re-made PDF keeps its link.
 */
const exec = promisify(execFile);
const CONFIG_FILE = path.join(os.homedir(), '.video-cleaner', 'catalogue.json');
const MAX_PAGES = 60;

export type PublishedGuide = { who: string; slug: string; url: string; pdfUrl: string; hubUrl: string; publishedAt: number; pdfMtime: number; keyword?: string };
export type GuideReel = { keyword?: string; title?: string; cover?: string | null };

export async function catalogueConfig(): Promise<{ url: string; token: string } | null> {
  const file = await fs.readFile(CONFIG_FILE, 'utf8').then((t) => JSON.parse(t) as { url?: string; token?: string }, () => ({} as { url?: string; token?: string }));
  const token = process.env.CATALOGUE_TOKEN || file.token; if (!token) return null;
  return { url: (process.env.CATALOGUE_URL || file.url || 'https://catalogue.srshti.co.in').replace(/\/+$/, ''), token };
}

/** "10 Questions Your Customers Always Ask PDF" → "10-questions-your-customers-always-ask" (a trailing "PDF"/"guide" is dropped). */
export function guideSlug(title: string) {
  const words = title.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
  while (words.length > 1 && ['pdf', 'guide', 'free'].includes(words[words.length - 1])) words.pop();
  let slug = ''; for (const word of words) { if ((slug ? slug.length + 1 : 0) + word.length > 60) break; slug = slug ? `${slug}-${word}` : word; }
  return slug || 'guide';
}
/** A person's / account's page name: "jithu", "smile-craft-dental". */
export const whoSlug = (value: string) => guideSlug(value).replace(/^(api|art|guides|index|catalogue|assets)$/, '$1-page');

const publishedFile = (workDir: string) => path.join(guideDir(workDir), 'published.json');
export async function publishedGuide(workDir: string): Promise<(PublishedGuide & { stale: boolean }) | null> {
  const saved = await fs.readFile(publishedFile(workDir), 'utf8').then((t) => JSON.parse(t) as PublishedGuide, () => null);
  if (!saved?.url || !saved.who) return null; // the first links (/guides/<slug>) are published again under a person
  const mtime = await fs.stat(guidePdf(workDir)).then((s) => s.mtimeMs, () => 0);
  return { ...saved, stale: Boolean(mtime) && Math.round(mtime) !== Math.round(saved.pdfMtime) };
}

/** What the reel's guide folder says about its PDF: title, keyword, prompt. */
export async function guideContent(workDir: string) {
  return fs.readFile(path.join(guideDir(workDir), 'content.json'), 'utf8').then((t) => JSON.parse(t) as Record<string, any>, () => ({} as Record<string, any>));
}

export const originalGuidePdf = (workDir: string) => path.join(guideDir(workDir), 'original.pdf');
/** Your own PDF for a reel (made elsewhere), kept as guide/original.pdf: its title and text, to lay out in our design. */
export async function saveOriginalGuide(workDir: string, pdf: Buffer) {
  if (pdf.subarray(0, 5).toString('latin1') !== '%PDF-') throw Object.assign(new Error('That file is not a PDF.'), { status: 400 });
  await fs.mkdir(guideDir(workDir), { recursive: true });
  const file = originalGuidePdf(workDir); await fs.writeFile(file, pdf);
  return readOriginalGuide(workDir);
}
export async function readOriginalGuide(workDir: string) {
  const file = originalGuidePdf(workDir);
  const info = await exec('pdfinfo', [file]).then((r) => r.stdout, () => '');
  const pages = Number(/^Pages:\s+(\d+)/m.exec(info)?.[1] ?? 0); if (!pages) throw Object.assign(new Error('That PDF could not be read.'), { status: 400 });
  const text = (await exec('pdftotext', ['-layout', file, '-'], { maxBuffer: 8 * 1024 * 1024 })).stdout.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (text.length < 40) throw Object.assign(new Error('That PDF has no text to read (is it only pictures?).'), { status: 400 });
  return { title: /^Title:\s+(.+)$/m.exec(info)?.[1]?.trim() ?? '', text, pages };
}
/** If the redesign fails, the reel still gets a PDF: your original, as it is. */
export async function useOriginalAsGuide(workDir: string, keyword: string) {
  const { title } = await readOriginalGuide(workDir);
  await fs.copyFile(originalGuidePdf(workDir), guidePdf(workDir));
  await fs.writeFile(path.join(guideDir(workDir), 'content.json'), JSON.stringify({ title: title || 'Free guide', subtitle: '', keyword, source: 'upload' }, null, 2));
}

/** Put the reel's PDF on the catalogue under <who> (again, under the same address if it was there before). */
export async function publishReelGuide(options: { workDir: string; owner: string; who: string; author: string; instagram?: string; reel: GuideReel; log?: (line: string) => void }): Promise<PublishedGuide> {
  const config = await catalogueConfig();
  if (!config) throw new Error('The catalogue is not set up on this computer (no token in ~/.video-cleaner/catalogue.json).');
  const who = whoSlug(options.who);
  const pdf = guidePdf(options.workDir);
  const stat = await fs.stat(pdf).catch(() => null); if (!stat?.isFile()) throw new Error('This reel has no PDF guide.');
  const content = await guideContent(options.workDir);
  const title = String(content.title ?? '').trim() || 'Free guide';
  const info = (await exec('pdfinfo', [pdf])).stdout; const pageCount = Number(/^Pages:\s+(\d+)/m.exec(info)?.[1] ?? 0);
  if (!pageCount) throw new Error('Could not read the PDF.'); if (pageCount > MAX_PAGES) throw new Error(`The PDF has ${pageCount} pages; the catalogue takes up to ${MAX_PAGES}.`);
  const size = /^Page size:\s+([\d.]+) x ([\d.]+)/m.exec(info); const aspect = size ? Number(size[1]) / Number(size[2]) : 0.8;
  // Every page as a picture (1080 px wide, about 120 KB each), and the reel's cover at 540 px, made in a temp folder.
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'guide-pages-'));
  try {
    await exec('pdftoppm', ['-jpeg', '-jpegopt', 'quality=82,progressive=y', '-scale-to-x', '1080', '-scale-to-y', '-1', pdf, path.join(tmp, 'p')], { timeout: 180_000 });
    const files = (await fs.readdir(tmp)).filter((f) => f.endsWith('.jpg')).sort((a, b) => Number(/(\d+)\.jpg$/.exec(a)?.[1]) - Number(/(\d+)\.jpg$/.exec(b)?.[1]));
    if (files.length !== pageCount) throw new Error(`Made ${files.length} page pictures for ${pageCount} pages.`);
    let cover: string | null = null;
    if (options.reel.cover && await fs.stat(options.reel.cover).catch(() => null)) {
      cover = path.join(tmp, 'cover.jpg');
      await exec('ffmpeg', ['-v', 'error', '-y', '-i', options.reel.cover, '-vf', 'scale=540:-2', '-q:v', '4', '-frames:v', '1', cover], { timeout: 60_000 }).catch((error) => { options.log?.(`the reel cover could not be resized: ${error}`); cover = null; });
    }
    const previous = await publishedGuide(options.workDir);
    const keyword = String(options.reel.keyword ?? content.keyword ?? '');
    const meta = { owner: options.owner, title, subtitle: String(content.subtitle ?? ''), author: options.author, instagram: instagramHandle(options.instagram ?? ''),
      fileName: guideFileName(title), pageCount, aspect, prompt: content.prompt ?? undefined, reel: { keyword, title: options.reel.title ?? '' } };
    const send = async (slug: string) => {
      const form = new FormData();
      form.set('meta', JSON.stringify(meta));
      form.set('pdf', new Blob([await fs.readFile(pdf)], { type: 'application/pdf' }), meta.fileName);
      for (const [i, f] of files.entries()) form.set(`p${i + 1}`, new Blob([await fs.readFile(path.join(tmp, f))], { type: 'image/jpeg' }), `p${i + 1}.jpg`);
      if (cover) form.set('cover', new Blob([await fs.readFile(cover)], { type: 'image/jpeg' }), 'cover.jpg');
      const res = await fetch(`${config.url}/api/guides/${who}/${slug}`, { method: 'POST', headers: { authorization: `Bearer ${config.token}` }, body: form, signal: AbortSignal.timeout(180_000) });
      const body = await res.json().catch(() => ({})) as { error?: string; url?: string; pdfUrl?: string; hubUrl?: string };
      return { status: res.status, body };
    };
    // Its old address (same person); else the title's, then title-2, title-3… when another reel has that one.
    const base = previous?.who === who ? previous.slug : guideSlug(title);
    for (let n = 1; n <= 9; n++) {
      const slug = n === 1 ? base : `${base}-${n}`;
      const { status, body } = await send(slug);
      if (status === 409) { options.log?.(`${who}/${slug} belongs to another reel; trying the next`); continue; }
      if (status !== 200 || !body.url || !body.pdfUrl) throw new Error(`The catalogue said ${status}: ${body.error ?? 'no link came back'}`);
      const done: PublishedGuide = { who, slug, url: body.url, pdfUrl: body.pdfUrl, hubUrl: body.hubUrl ?? `${config.url}/${who}`, publishedAt: Date.now(), pdfMtime: stat.mtimeMs, keyword };
      await fs.writeFile(publishedFile(options.workDir), JSON.stringify(done, null, 2));
      options.log?.(`on the catalogue: ${done.url}`);
      return done;
    }
    throw new Error('Every address for this title is taken.');
  } finally { await fs.rm(tmp, { recursive: true, force: true }); }
}
