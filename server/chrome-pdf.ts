/**
 * Print an HTML file to PDF, or take a PNG of it, with headless Chrome over its DevTools connection.
 *
 * Why not `chrome --print-to-pdf` / `--screenshot`: since Chrome 158 (installed 2026-12-06) those commands hang on this
 * hub even for a one-line page, and when the timeout kills it Chrome exits 0 without a file ("Chrome did not write the
 * PDF", "thumbnail.png: No such file"). The DevTools route is the one Remotion uses for every render, so it keeps
 * working. PDF: the page's own @page size, backgrounds printed, no header/footer.
 */
import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export type PageOptions = {
  /** Wait for this JS expression to be truthy before printing (e.g. the page's own "layout done" flag). */
  readyWhen?: string;
  /** Longest wait for readyWhen; the page is printed as it is after that. */
  readyTimeoutMs?: number;
  /** Extra wait after load and fonts (what --virtual-time-budget gave animations and late images). */
  settleMs?: number;
  /** The whole job, Chrome start to file written. */
  timeoutMs?: number;
};
export type PrintPdfOptions = PageOptions;
export type ScreenshotOptions = PageOptions & { width: number; height: number; /** Transparent background (PNG with alpha). */ transparent?: boolean };

type Send = (method: string, params?: Record<string, unknown>) => Promise<any>;
type Target = { type: string; webSocketDebuggerUrl: string };

/**
 * Chrome's first tab. Chrome prints "DevTools listening" before its about:blank tab exists, so on a busy hub (several
 * reels at once) the list can still be empty: Part 3's thumbnail failed with "Chrome opened no page" (2026-12-08).
 * Wait for it a little, then open a tab ourselves.
 */
export async function firstPage(port: string, waitMs = 3_000, fetchJson: (url: string, init?: RequestInit) => Promise<unknown> = async (url, init) => (await fetch(url, init)).json()): Promise<Target> {
  const until = Date.now() + waitMs;
  for (;;) {
    const targets = await fetchJson(`http://127.0.0.1:${port}/json/list`).catch(() => []) as Target[];
    const page = Array.isArray(targets) ? targets.find((target) => target.type === 'page' && target.webSocketDebuggerUrl) : undefined;
    if (page) return page;
    if (Date.now() >= until) break;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  const opened = await fetchJson(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' }).catch(() => null) as Target | null;
  if (opened?.webSocketDebuggerUrl) return opened;
  throw new Error('Chrome opened no page.');
}

/** Start headless Chrome, open `htmlFile` (after `before`), wait until it is ready, run `then`, close Chrome. */
async function withChromePage(chromeBin: string, htmlFile: string, options: PageOptions, what: string, before: (send: Send) => Promise<void>, then: (send: Send) => Promise<void>) {
  if (!chromeBin) throw new Error(`Chrome was not found, so the ${what} could not be made.`);
  const timeoutMs = options.timeoutMs ?? 120_000;
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'chrome-page-'));
  const child = spawn(chromeBin, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files', '--hide-scrollbars',
    `--user-data-dir=${profile}`, '--remote-debugging-port=0', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';
  let socket: WebSocket | undefined;
  let timer: NodeJS.Timeout | undefined;
  try {
    const work = (async () => {
      const browserUrl = await new Promise<string>((resolve, reject) => {
        child.stderr!.on('data', (chunk) => {
          stderr += String(chunk);
          const found = /DevTools listening on (ws:\/\/\S+)/.exec(stderr);
          if (found) resolve(found[1]);
        });
        child.on('error', reject);
        child.on('close', (code) => reject(new Error(`Chrome closed (${code}) before it was ready: ${stderr.slice(-400)}`)));
      });
      const port = new URL(browserUrl).port;
      const page = await firstPage(port);
      socket = new WebSocket(page.webSocketDebuggerUrl);
      await new Promise<void>((resolve, reject) => { socket!.onopen = () => resolve(); socket!.onerror = () => reject(new Error('Could not connect to Chrome.')); });
      let nextId = 0;
      const pending = new Map<number, { resolve: (value: any) => void; reject: (error: Error) => void }>();
      const listeners = new Set<(method: string) => void>();
      socket.onmessage = (event) => {
        const message = JSON.parse(String(event.data));
        if (message.id !== undefined) {
          const waiter = pending.get(message.id); pending.delete(message.id);
          if (message.error) waiter?.reject(new Error(`Chrome: ${message.error.message}`)); else waiter?.resolve(message.result);
        } else if (message.method) listeners.forEach((listener) => listener(message.method));
      };
      const send: Send = (method, params = {}) => new Promise<any>((resolve, reject) => {
        const id = ++nextId; pending.set(id, { resolve, reject }); socket!.send(JSON.stringify({ id, method, params }));
      });
      await send('Page.enable');
      await before(send);
      const loaded = new Promise<void>((resolve) => { const on = (method: string) => { if (method === 'Page.loadEventFired') { listeners.delete(on); resolve(); } }; listeners.add(on); });
      const navigated = await send('Page.navigate', { url: pathToFileURL(htmlFile).href });
      if (navigated?.errorText) throw new Error(`Chrome could not open the page: ${navigated.errorText}`);
      await loaded;
      // Fonts in, then the page's own ready flag (if any), so the layout is final.
      await send('Runtime.evaluate', { expression: 'document.fonts ? document.fonts.ready.then(() => true) : true', awaitPromise: true });
      if (options.readyWhen) {
        const until = Date.now() + (options.readyTimeoutMs ?? 15_000);
        while (Date.now() < until) {
          const result = await send('Runtime.evaluate', { expression: `Boolean(${options.readyWhen})`, returnByValue: true });
          if (result?.result?.value === true) break;
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
      }
      if (options.settleMs) await new Promise((resolve) => setTimeout(resolve, options.settleMs));
      await then(send);
    })();
    const timeout = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(`Chrome did not make the ${what} within ${Math.round(timeoutMs / 1000)} s.`)), timeoutMs); });
    await Promise.race([work, timeout]);
  } finally {
    clearTimeout(timer);
    try { socket?.close(); } catch { /* already closed */ }
    if (child.exitCode === null) {
      const closed = new Promise((resolve) => child.once('close', resolve));
      child.kill('SIGTERM');
      await Promise.race([closed, new Promise((resolve) => setTimeout(resolve, 3_000))]);
      if (child.exitCode === null) child.kill('SIGKILL');
    }
    await fs.rm(profile, { recursive: true, force: true }).catch(() => undefined);
  }
}

export async function printHtmlToPdf(chromeBin: string, htmlFile: string, outPdf: string, options: PrintPdfOptions = {}) {
  await withChromePage(chromeBin, htmlFile, options, 'PDF', async () => undefined, async (send) => {
    const printed = await send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, displayHeaderFooter: false });
    await fs.mkdir(path.dirname(outPdf), { recursive: true });
    await fs.writeFile(outPdf, Buffer.from(String(printed.data), 'base64'));
  });
  return outPdf;
}

/** A width x height PNG of the page (CSS pixels = image pixels), like `--window-size=W,H --screenshot`. */
export async function screenshotHtml(chromeBin: string, htmlFile: string, outPng: string, options: ScreenshotOptions) {
  const { width, height } = options;
  await withChromePage(chromeBin, htmlFile, options, 'picture', async (send) => {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    if (options.transparent) await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  }, async (send) => {
    const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width, height, scale: 1 }, captureBeyondViewport: false });
    await fs.mkdir(path.dirname(outPng), { recursive: true });
    await fs.writeFile(outPng, Buffer.from(String(shot.data), 'base64'));
  });
  return outPng;
}
