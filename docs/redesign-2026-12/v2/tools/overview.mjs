// Build the review sheets: one HTML page per flow with the 2x screenshots in order, then shoot them with shot.mjs.
// Usage (from v2/): node tools/overview.mjs   → screens/00-*.html (+ PNGs via shot.mjs)
import { writeFileSync, existsSync } from 'node:fs';
const GROUPS = [
  ['00-flow-1-first-time', 'First time: from login to the first reel', 'Setup is 3 skippable steps, then Home suggests the first reel. Instagram is asked for only when you first post.', [
    ['a1-login', 'A1 · Log in'], ['a2-welcome', 'A2 · Welcome'], ['a3-setup-field', 'A3 · Setup 1: field'], ['a4-setup-voice', 'A4 · Setup 2: voice'], ['a5-setup-photos', 'A5 · Setup 3: photos'], ['a6-home-new', 'A6 · Home, first reel']], false],
  ['00-flow-2-make', 'Make a reel: the main path', 'Home → Write it → Check → Make → Post. The same Start · Check · Make · Post bar on every way of making a reel.', [
    ['b1-home', 'B1 · Home'], ['b2-make-sheet', 'B2 · ⊕ Make a reel'], ['b3-plan', 'B3 · Your plan'], ['b4-start', 'B4 · Start: the topic'], ['c1-script', 'C1 · Check the script'], ['c2-settings-sheet', 'C2 · Reel settings'], ['c3-choice-sheet', 'C3 · One choice'], ['c7-making', 'C7 · Making'], ['c8-notify-sheet', 'C8 · Notifications, asked in context']], true],
  ['00-flow-3-record-upload', 'Record or upload, and when something goes wrong', 'Recorded and uploaded videos use the same steps; only Start and Check look different.', [
    ['c4-record', 'C4 · Record myself'], ['c5-upload', 'C5 · Upload a video'], ['c6-check-talk', 'C6 · Check what stays'], ['c9-failed', 'C9 · The reel stopped']], false],
  ['00-flow-4-post', 'Ready and posting (Instagram + YouTube)', 'One "Post it" button: where, cover, caption and the best time in one sheet. Afterwards the app offers the next reel.', [
    ['d1-ready', 'D1 · Ready'], ['d2-post-sheet', 'D2 · Post it'], ['d3-post-more', 'D3 · More options'], ['d4-post-connect', 'D4 · First post: connect'], ['d5-scheduled', 'D5 · All set']], true],
  ['00-flow-5-fix', 'Fix and change a finished reel', 'Say what to change, see the plan, then it is made. Everything else (scenes, speed, cover, redo a step) is one level deeper.', [
    ['d6-fix-sheet', 'D6 · Fix something'], ['d7-fix-plan', 'D7 · The plan'], ['d8-more-changes', 'D8 · More changes'], ['d9-scenes', 'D9 · Redo scenes'], ['d10-cover', 'D10 · Cover'], ['d11-guide-sheet', 'D11 · PDF guide']], false],
  ['00-flow-6-tabs', 'Tabs: Reels, Posts, Me', 'Reels = what you are making. Posts = what is out on Instagram and YouTube, with numbers. Me = account and defaults.', [
    ['e1-reels', 'E1 · Reels'], ['e2-posts', 'E2 · Posts'], ['e3-posts-new', 'E3 · Posts, first time'], ['e4-me', 'E4 · Me'], ['e5-defaults', 'E5 · Reel defaults'], ['b5-account-sheet', 'B5 · Switch account (owner)']], false],
];
const css = `body{margin:0;background:#E7ECEA;font-family:"Plus Jakarta Sans",system-ui,sans-serif;color:#0F2A2E}
@font-face{font-family:"Plus Jakarta Sans";src:url(../mockups/assets/fonts/PlusJakartaSans-latin.woff2) format("woff2");font-weight:200 800}
.wrap{padding:56px 56px 64px} h1{font-size:44px;margin:0 0 8px;letter-spacing:-.02em} p.lead{font-size:22px;color:#5B7175;margin:0 0 40px;max-width:1500px}
.row{display:flex;align-items:flex-start;gap:28px;flex-wrap:nowrap;margin-bottom:48px} figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:14px}
figure img{width:390px;height:844px;border-radius:44px;box-shadow:0 2px 4px rgba(15,42,46,.08),0 24px 48px -16px rgba(15,42,46,.35);display:block;background:#fff}
figcaption{font-weight:800;font-size:22px} .arrow{align-self:center;font-size:40px;color:#0E8A7D;margin-top:-40px}`;
for (const [file, title, lead, screens, arrows] of GROUPS) {
  const perRow = arrows ? 5 : 6;
  const rows = []; for (let i = 0; i < screens.length; i += perRow) rows.push(screens.slice(i, i + perRow));
  const widest = Math.min(screens.length, perRow);
  const width = 56 * 2 + widest * 390 + (widest - 1) * (arrows ? 28 * 2 + 44 : 28);
  const fig = ([name, cap]) => `<figure><img src="png/${name}.png" alt=""><figcaption>${cap}</figcaption></figure>`;
  const items = rows.map((row, r) => `<div class="row">${(r > 0 && arrows ? '<span class="arrow">→</span>' : '') + row.map(fig).join(arrows ? '<span class="arrow">→</span>' : '')}</div>`).join('');
  writeFileSync(`screens/${file}.html`, `<!doctype html><html data-width="${width}"><head><meta charset="utf-8"><style>${css}</style></head><body><div class="wrap"><h1>${title}</h1><p class="lead">${lead}</p>${items}</div></body></html>`);
  const missing = screens.filter(([n]) => !existsSync(`screens/png/${n}.png`)).map(([n]) => n);
  console.log(`screens/${file}.html`, missing.length ? `(missing: ${missing.join(', ')})` : '');
}
