# Brief for Codex: PractiReel v2 mock-ups

PractiReel is a phone web app that makes Instagram reels for small businesses: clinics, a physio, a business-automation creator. We are redesigning it so that **anyone can use it the first time, with no help**. Each screen does one job and has one primary button. Every screen is built from a small kit of repeatable blocks.

Read these first (one folder up):
- `../BLOCKS.md`: the block kit. Tokens, 3 frames, 31 blocks, and rules.
- `../SCREENS.md`: all 36 screens with exact words.
- `../FEATURES.md`: background only. You don't need to build anything from it.

The previous design (v1, for reference only) is in `../../mockups/*.html` and `../../screens/*.png`. Keep its calm teal look. v2 fixes what v1 left out (Posts tab, YouTube, first-time setup, settings, errors, record/upload/check) and replaces v1's one-off styles with the block kit.

## Hard rules for every file

1. **Static HTML + CSS only.** No JavaScript and no network requests. All paths are relative (`assets/…`).
2. **Only `assets/blocks.css`.** Every page links `assets/blocks.css` and nothing else.
   - No `style="…"` attributes, except to set CSS custom properties: `style="--p:70"` or `style="--h:40%"`.
   - No `<style>` blocks, except one marked `/* mock-only */` for drawing a fake camera picture (C4) or photo placeholders (A5).
   - If a screen needs something the kit doesn't have, add it to the kit as a reusable block (or a variant) with a `ui-` class. Never add a one-off class.
3. **Phone frame.** `<body class="ui-body"><div class="ui-phone">…</div></body>`.
   - `.ui-phone` is exactly 390 × 844 CSS px, `position:relative; overflow:hidden`, background `#F5F7F6`.
   - It starts with the fake iOS status bar `ui-statusbar` (44 px: "9:41", plus signal, wifi and battery drawn in inline SVG).
   - The tab bar and the action bar are `position:absolute; bottom:0` inside `.ui-phone`. Include a 20 px home-indicator safe area: a thin dark rounded bar centred at the very bottom.
   - Page content scrolls under them in real life. In a mock-up it's fine for the last section to be cut off by the tab bar or action bar, but every element named in SCREENS.md as important must be visible.
4. **Sheets.**
   - Draw the screen behind the sheet (a simplified copy is fine) with a scrim `rgba(15,42,46,.45)` over it.
   - The sheet (`ui-sheet`) is absolutely positioned at the bottom, with a 24 px top radius and a grab handle.
   - When a sheet opens over a tab page, the tab bar is under the scrim.
5. **Font.** In `blocks.css`, declare `@font-face { font-family: "Plus Jakarta Sans"; src: url(fonts/PlusJakartaSans-latin.woff2) format("woff2"); font-weight: 200 800; }`. The font stack is `"Plus Jakarta Sans", "Noto Sans Malayalam", system-ui, sans-serif`. Malayalam must render. Noto Sans Malayalam is installed on this machine.
6. **Icons.** Inline SVG line icons (24 viewBox, `stroke="currentColor"`, `stroke-width="1.8"`, round caps and joins, no fill). No emoji, except 😅 inside the caption text.
   - Instagram glyph: a rounded square, a circle and a dot, in an IG gradient or ink.
   - YouTube glyph: a red rounded rectangle with a white triangle.
   - Make simple, consistent icons for: home, reels (film), plus, chart (posts), person (me), doc, image, mic, send, play, pause, check, chevron, close, back, more (⋯), bell, camera, upload, sparkle (AI), stick figure, face, scissors, music, captions, clock, drag handle, eye, link, copy, share, download, warning, info.
7. **Accessibility in the mock.** Tap targets are at least 48 px tall. Body text is at least 14 px, and input text is 16 px. Teal on white passes contrast. Buttons are `<button>` and links are `<a>`. Icon buttons have `aria-label`.
8. **Words.** Use the exact words in SCREENS.md. Plain and friendly, and none of these words: B-roll, render, pipeline, EDL.
9. **Quality bar.** Calm, generous and aligned. Same spacing everywhere: 16 px page padding, 16 px between blocks, 8–12 px inside blocks. No text overflowing its box. No overlapping elements, except the deliberate scrim, sheet and floating bars. Long single-line text truncates with an ellipsis. Two-line hooks clamp at 2 or 3 lines.

## Check your work

Screenshot each page with the helper in `../tools/shot.mjs`. It drives headless Chrome directly.

```bash
node ../tools/shot.mjs /tmp 1 <name>.html other.html …   # writes /tmp/<name>.png
```

Do **not** use the `google-chrome` command: on this server it is a wrapper for the owner's main browser.

`00-blocks.html` is shot full-page at 1280 px wide automatically.

Then look at each PNG and fix anything cut off, overlapping or misaligned.

Don't run any git commands.
