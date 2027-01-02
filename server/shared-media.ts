import { createHmac, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type express from 'express';
import { hashPassword, LoginLimiter, readCookie, SCRYPT } from './auth.js';

/**
 * Videos shared with clients by a public link and a password (owner, 2026-12-22: the "How to use PractiReel" guide in
 * English and Malayalam). No PractiReel login: /watch/<slug> asks for the shared password, then plays the video.
 * Only the files listed in ~/.video-cleaner/shared-media.json (mode 600) can be reached, never a path from the address.
 * The password is kept as a salted scrypt hash; a new password makes a new `secret`, which ends every open session.
 * Registered before the login check in server/index.ts. The file is read on each request, so no restart after a change.
 */
export type SharedItem = { file: string; title: string; note?: string };
export type SharedMedia = { salt: string; hash: string; secret: string; items: Record<string, SharedItem> };
export const SHARED_COOKIE = 'pr_watch';
const DAYS = 30;
export const sharedMediaFile = () => process.env.PRACTIREEL_SHARED_MEDIA_FILE || path.join(os.homedir(), '.video-cleaner', 'shared-media.json');

async function load(): Promise<SharedMedia | null> {
  try {
    const value = JSON.parse(await fs.readFile(sharedMediaFile(), 'utf8')) as SharedMedia;
    return value.salt && value.hash && value.secret && value.items ? value : null;
  } catch { return null; }
}
const itemOf = (media: SharedMedia | null, slug: string) => (media && Object.hasOwn(media.items, slug) ? media.items[slug] : undefined);
const same = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);
const sign = (media: SharedMedia, value: string) => createHmac('sha256', media.secret).update(`watch.${value}`).digest('base64url');

/** A link that opens one video without the password, for a doctor who was handed their account (owner, 2026-12-26). A new secret ends it. */
export const openKey = (media: SharedMedia, slug: string) => sign(media, `open.${slug}`);
export async function openLinks() { const media = await load(); return media ? Object.entries(media.items).map(([slug, item]) => ({ slug, title: item.title, note: item.note ?? '', path: `/watch/${slug}?k=${openKey(media, slug)}` })) : []; }
export function issueWatch(media: SharedMedia, now = Date.now()) { const until = String(now + DAYS * 86400_000); return `${until}.${sign(media, until)}`; }
export function verifyWatch(media: SharedMedia, token: string | undefined, now = Date.now()) {
  const [until, signature, extra] = String(token ?? '').split('.');
  return Boolean(until && signature && extra === undefined) && same(Buffer.from(signature), Buffer.from(sign(media, until))) && Number(until) > now;
}
const watchCookie = (media: SharedMedia) => `${SHARED_COOKIE}=${issueWatch(media)}; Path=/watch; HttpOnly; Secure; SameSite=Lax; Max-Age=${DAYS * 86400}`;
async function passwordMatches(media: SharedMedia, password: string) {
  const expected = Buffer.from(media.hash, 'base64');
  const actual = await new Promise<Buffer>((resolve, reject) => scryptCb(password, Buffer.from(media.salt, 'base64'), expected.length, SCRYPT, (error, key) => (error ? reject(error) : resolve(key))));
  return same(actual, expected);
}
/** The saved form of a password (see the header: keep `items` when only the password changes). */
export async function sharedPassword(password: string, secret: string) { return { ...await hashPassword(password), secret }; }

const esc = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const page = (title: string, body: string) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#F5F7F6"><link rel="icon" type="image/png" href="/icons/icon-192.png">
<title>${esc(title)}</title><style>
:root{color-scheme:light}*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:20px 16px;background:#F5F7F6;color:#0F2A2E;font:16px/1.5 "Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{width:100%;max-width:420px;background:#fff;border-radius:24px;padding:24px;box-shadow:0 18px 50px -20px rgba(15,42,46,.25)}
.brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:18px;margin-bottom:16px}.brand img{width:36px;height:36px;border-radius:10px}
h1{margin:0 0 4px;font-size:23px;line-height:1.25}p{margin:0 0 18px;color:#5B7175;font-size:15px}label{display:block;font-size:14px;font-weight:600;margin-bottom:6px}
input{width:100%;font:inherit;font-size:17px;padding:14px;border-radius:14px;border:1.5px solid #D6E0DE;background:#fff;color:#0F2A2E}
input:focus{outline:none;border-color:#0E8A7D;box-shadow:0 0 0 4px rgba(14,138,125,.15)}
button,.button{display:grid;place-items:center;margin-top:16px;width:100%;min-height:52px;font:inherit;font-size:17px;font-weight:700;border:0;border-radius:14px;background:#0E8A7D;color:#fff;text-decoration:none}
video{display:block;width:100%;max-height:72dvh;border-radius:16px;background:#063f37}.error{color:#B42318;font-size:14px;margin:12px 0 0}
</style></head><body><main><div class="brand"><img src="/icons/icon-192.png" alt="">PractiReel</div>${body}</main></body></html>`;
const askPage = (slug: string, item: SharedItem, error = '') => page(item.title, `<h1>${esc(item.title)}</h1><p>${esc(item.note ?? '')}</p>
<form method="post" action="/watch/${esc(slug)}"><label for="p">Password</label><input id="p" name="password" type="password" autocomplete="off" autocapitalize="none" autocorrect="off" required autofocus>
<button type="submit">Watch the video</button>${error ? `<p class="error" role="alert">${esc(error)}</p>` : ''}</form>`);
const watchPage = (slug: string, item: SharedItem) => page(item.title, `<h1>${esc(item.title)}</h1><p>${esc(item.note ?? '')}</p>
<video controls playsinline preload="metadata" src="/watch/${esc(slug)}/video#t=0.5"></video><a class="button" href="/watch/${esc(slug)}/video?download=1">Download</a>`);

export function sharedMediaRoutes(app: express.Express, expressLib: typeof express, limiter = new LoginLimiter(10)) {
  const headers = (res: express.Response) => res.set({ 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' });
  const missing = (res: express.Response) => void headers(res).status(404).type('html').send(page('Not found', '<h1>This video is not here</h1><p>Check the link, or ask us for a new one.</p>'));
  const handle = (fn: (req: express.Request, res: express.Response, slug: string, media: SharedMedia, item: SharedItem) => Promise<void> | void) => (req: express.Request, res: express.Response) => {
    void (async () => {
      const slug = String(req.params.slug); const media = await load(); const item = itemOf(media, slug);
      if (!media || !item) return missing(res);
      await fn(req, res, slug, media, item);
    })().catch((error) => { console.error('[watch]', error); if (!res.headersSent) res.status(500).type('text').send('Something went wrong. Please try again.'); });
  };
  app.get('/watch/:slug', handle((req, res, slug, media, item) => {
    if (typeof req.query.k === 'string' && same(Buffer.from(req.query.k), Buffer.from(openKey(media, slug)))) {
      res.setHeader('Set-Cookie', watchCookie(media)); return void headers(res).redirect(303, `/watch/${slug}`);
    }
    headers(res).type('html').send(verifyWatch(media, readCookie(req.headers.cookie, SHARED_COOKIE)) ? watchPage(slug, item) : askPage(slug, item));
  }));
  app.post('/watch/:slug', expressLib.urlencoded({ extended: false, limit: '4kb' }), handle(async (req, res, slug, media, item) => {
    const client = req.header('cf-connecting-ip') || req.ip || 'unknown';
    if (limiter.blocked(client)) return void headers(res).status(429).type('html').send(askPage(slug, item, 'Too many attempts. Wait 15 minutes and try again.'));
    limiter.fail(client); // counted before the check, so many guesses at once are limited too
    if (!await passwordMatches(media, String(req.body?.password ?? '').trim())) return void headers(res).status(401).type('html').send(askPage(slug, item, 'Wrong password. Please try again.'));
    limiter.clear(client);
    res.setHeader('Set-Cookie', watchCookie(media));
    headers(res).redirect(303, `/watch/${slug}`);
  }));
  app.get('/watch/:slug/video', handle((req, res, slug, media, item) => {
    if (!verifyWatch(media, readCookie(req.headers.cookie, SHARED_COOKIE))) return void headers(res).redirect(302, `/watch/${slug}`);
    headers(res); if (req.query.download) res.attachment(path.basename(item.file));
    // `private` keeps the video out of Cloudflare's cache, where it would skip the password. Ranges (seeking) work.
    res.sendFile(item.file, { cacheControl: false }, (error) => { if (error && !res.headersSent) { console.error('[watch]', error.message); missing(res); } });
  }));
}
