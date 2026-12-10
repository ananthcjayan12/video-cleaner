// Screenshot mock-ups by driving headless Chrome over the DevTools protocol (no Playwright on this server; the
// `google-chrome` command here is a wrapper for the main profile, so never use it). Node 22+ (global WebSocket).
// Usage: node shot.mjs <outdir> <scale> file1.html [file2.html ...]
//        node shot.mjs <outdir> <scale> 'http://localhost:5199/?phone=1#reels@e1-reels'   (a URL, saved as e1-reels.png)
//        A URL may end in @name@css-selector: that element is clicked before the shot (to open a sheet), and the
//        name may end in :full for a full-page shot of a long app page.
// Phone screens: 390x844. Files whose name starts with "00-" get a full-page shot, 1280 wide or <html data-width>.
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const [outdir, scale = '1', ...files] = process.argv.slice(2);
const profile = mkdtempSync(path.join(tmpdir(), 'mockshot-'));
const port = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn('/opt/google/chrome/chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--password-store=basic',
  '--no-first-run', '--hide-scrollbars', `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 60 && !target; i++) {
  await sleep(250);
  try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'); } catch {}
}
if (!target) { chrome.kill('SIGKILL'); throw new Error('Chrome did not start'); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const waiting = new Map(); const events = [];
ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && waiting.has(d.id)) { waiting.get(d.id)(d); waiting.delete(d.id); } else if (d.method) events.push(d.method); });
const send = (method, params = {}) => new Promise((resolve, reject) => { const n = ++id; waiting.set(n, (d) => d.error ? reject(new Error(`${method}: ${d.error.message}`)) : resolve(d.result)); ws.send(JSON.stringify({ id: n, method, params })); });
await send('Page.enable');
try {
  for (const f of files) {
    const isUrl = /^https?:\/\//.test(f);
    const [url, rawName, click] = isUrl ? f.split('@') : ['file://' + path.resolve(f), '', ''];
    const urlName = (rawName ?? '').replace(/:full$/, ''); const fullApp = isUrl && /:full$/.test(rawName ?? '');
    const wide = !isUrl && path.basename(f).startsWith('00-');
    let width = wide ? 1280 : 390; let height = wide ? 900 : 844;
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: Number(scale), mobile: false });
    events.length = 0;
    await send('Page.navigate', { url });
    for (let i = 0; i < 100 && !events.includes('Page.loadEventFired'); i++) await sleep(50);
    if (isUrl) await sleep(2500); // let the app load its data
    // "js:<code>" runs code instead (for example: pick an account in localStorage, then reload) and waits for the data again.
    if (click?.startsWith('js:')) { await send('Runtime.evaluate', { expression: click.slice(3) }); await sleep(3000); }
    else if (click) { await send('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(click)})?.click()` }); await sleep(600); }
    if (fullApp) {
      height = (await send('Runtime.evaluate', { expression: 'Math.ceil(document.documentElement.scrollHeight)', returnByValue: true })).result.value;
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: Number(scale), mobile: false });
      await sleep(400);
    }
    await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => 1)', awaitPromise: true });
    await sleep(150);
    if (wide) {
      // A sheet can ask for its own width: <html data-width="2400">.
      const asked = (await send('Runtime.evaluate', { expression: 'Number(document.documentElement.dataset.width) || 0', returnByValue: true })).result.value;
      if (asked) { width = asked; await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: Number(scale), mobile: false }); await sleep(150); }
      const wider = (await send('Runtime.evaluate', { expression: 'Math.ceil(document.documentElement.scrollWidth)', returnByValue: true })).result.value;
      if (wider > width) width = wider;
      height = (await send('Runtime.evaluate', { expression: 'Math.ceil(document.documentElement.scrollHeight)', returnByValue: true })).result.value;
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: Number(scale), mobile: false });
      await sleep(300);
    }
    const { data } = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width, height, scale: 1 }, captureBeyondViewport: true });
    const out = path.join(outdir, isUrl ? `${urlName}.png` : path.basename(f).replace(/\.html$/, '.png'));
    writeFileSync(out, Buffer.from(data, 'base64'));
    console.log(out);
  }
} finally {
  ws.close(); chrome.kill('SIGKILL'); await sleep(200); rmSync(profile, { recursive: true, force: true });
}
