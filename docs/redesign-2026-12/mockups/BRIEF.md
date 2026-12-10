# Task: build static HTML mockups of the redesigned PractiReel phone app

PractiReel is a mobile web app that makes Instagram reels for small businesses (doctors, clinics, a business-automation creator). We are redesigning the user flow to be extremely simple: one job per screen, one primary button, everything else tucked behind "More" / "Fix something".

Build **11 static HTML files** in this folder (`01-today.html` … `11-first-run.html`). Each file is ONE phone screen, rendered at a 390 × 844 CSS-pixel viewport (iPhone size). They will be screenshotted with headless Chrome, so:
- No JavaScript needed. No external network requests (no Google Fonts, no CDNs). Use system fonts via the CSS variable already defined.
- Each page must fit exactly in 390×844 (`html,body{width:390px;height:844px;overflow:hidden}`); design content so the important parts are visible without scrolling. Bottom sheets overlay the dimmed screen behind them.
- Draw a thin fake iOS status bar at the top (time "9:41", signal/battery glyphs drawn with CSS or inline SVG) — 44px tall.

## Visual style — reuse the real app's look
- Link `assets/phone.css` (the real app stylesheet) and wrap every page in `<div class="pr">`. Reuse its classes where they fit: `pr-page`, `pr-top`, `pr-brand`, `pr-card`, `pr-btn primary block`, `pr-btn small`, `pr-btn text`, `pr-chip(.on)`, `pr-pill ready|making|review|posted|failed`, `pr-label`, `pr-tabs`/`pr-tab(.on)`, `pr-steps`/`pr-step done|running`, `pr-back`, `pr-toast`. Read the CSS first.
- Put shared extra styles in `assets/mock.css` (status bar, bottom sheets, hero card, video frame, etc.). Same palette: teal `#0E8A7D` primary, ink `#0F2A2E`, bg `#F5F7F6`, white cards, 16px radius, soft shadows. Light, calm, generous spacing, big tap targets (≥ 48px). Icons: simple inline SVG line icons (stroke 1.8), not emoji, except where noted.
- App icon: `assets/icon-192.png`. Real reel covers (9:16 JPEGs): `assets/cover1.jpg` … `cover6.jpg`:
  cover1 "Ep 1 · Dr. Shamna MT", cover2 "3 Staff, 3 Phones, 3 Prices", cover3 "Ranking Dental Crowns", cover4 "₹1", cover5 "The Dollar That Blocks Your Offer", cover6 "The Kurti DM Nobody Answered".
- Bottom tab bar (3 tabs only): **Today**, **Reels**, **Me** — with a small red count badge "2" on Reels on screens where it shows. Shown on: Today, Plan, Reels, Me. Hidden on the focused flow screens (Script, Making, Ready) and behind sheets it stays visible-but-dimmed.
- Copy must be plain, short, friendly English. No jargon (no "B-roll", "EDL", "pipeline", "render").

## Real content to use (account: Ananthu, Instagram @ananthu.automates, plan "the plan to reel 50", 16 of 50 posted)
Next topics in the plan:
- Reel 14 · WhatsApp deadline — "From 1 January your WhatsApp offers may stop: switch WhatsApp API billing to rupees before 31 December". Say: "Check the deadline in your Meta Business settings".
- Reel 15 · One inbox 1 — "An Instagram DM asked the price; nobody replied for 6 hours"
- Reel 16 · One inbox 2 — "3 staff, 3 phones, 3 different prices"
- Reel 17 · Staff-proof logins — "The staff member who ran the Instagram page quit, and the login went too"

## The 11 screens

**01-today.html — Today tab (home).**
Top: brand (icon + "PractiReel") left, small avatar circle right. Greeting "Good morning, Ananthu" + small line "6 of 20 reels left this month".
HERO card (big, teal-tinted or dark-ink with white text): small label "NEXT UP · REEL 14 OF 50", headline = the Reel 14 hook (2–3 lines), a small meta line "Your face + voice · 60 s · PDF guide", big primary button **Write it** (full width, white on teal or teal on white). Under the hero, two text links side by side: "Pick another topic" · "My own idea".
Section label "NEEDS YOU" with two compact rows (thumbnail + title + pill + chevron):
 1. cover2 · "New staff, right prices from week one" · pill "Ready to post" (teal) · subline "Made today · 58 s"
 2. small doc icon · "Reel 15 · One inbox 1" · pill "Script to check" (indigo `review`) · subline "AI wrote it 10 min ago"
Small row at bottom: "+ Other ways to make a reel" (record yourself, upload…) as a quiet text button.
Tab bar: Today active, Reels badge 2.

**02-plan.html — Plan (opened from "Pick another topic").**
`‹ Today` back link. Title "Your plan" + small "16 of 50 posted" with a thin progress bar. Chips row: "To do" (on) · "Posted" · "All". List of topic cards (each: small grey "Reel 15 · One inbox", hook in bold 2 lines, right-side pill "To do"). Show Reels 14 (pill "Next" teal), 15, 16, 17. Make the Reel 15 card **expanded**: under the hook, "Say: Free community edition; the AI agent is paid" in muted text, then primary button **Write it** and a quiet "Adjust type & length" text link. At the very bottom, a muted link "About this plan". Tab bar visible (Today active).

**03-script.html — Script check (focused, no tab bar).**
Top: `‹ Back` and right side small step dots "1 Script · 2 Making · 3 Post" with Script active. Title "Check your script" + muted "Reel 14 · WhatsApp deadline · 60 s".
A card with 6 numbered script lines (mix of Malayalam and English like the real reels, e.g. "1 ജനുവരി മുതൽ നിങ്ങളുടെ WhatsApp offers നിൽക്കാം.", "Meta billing ഇനി rupees-ൽ മാത്രം.", "31 December-ന് മുൻപ് ഇത് മാറ്റണം.", "Meta Business settings തുറക്കുക.", "Billing → Currency → INR.", "Comment ‘WHATSAPP’ — I’ll send the steps PDF."). Each line looks tappable-to-edit (subtle pencil icon on the right of one line that is in edit state with a teal border).
Below: a soft field "Tell AI what to change…" with a microphone icon button on the right.
A one-line summary chip row (muted, small): "Face + voice · Stick scene on · PDF guide on" with a text link "Adjust".
Sticky bottom: big primary button **Make my reel** and above it tiny muted text "Takes about 10 minutes. We'll notify you."

**04-making.html — Making (focused, no tab bar).**
`‹ Reels` back. Title "Making your reel" + timer pill "⏱ 3:12". Muted "Reel 14 · WhatsApp deadline".
Steps card with 3 big steps: "Your voice" (done ✓, small "62 s"), "Pictures & scenes" (running, spinner/teal ring, small "4 of 7 pictures"), "Finishing" (todo, small "Captions, cover, post caption").
A card "Your voice is ready" with a slim audio player (play button + waveform bars drawn with divs + "0:00 / 1:02") and a text link "Sounds wrong? Redo voice".
Muted info line: "You can close the app. We'll tell you when it's ready."
Bottom quiet button "Stop making this reel" (text, muted red).

**05-ready.html — Reel ready (focused, no tab bar).**
`‹ Reels` back + title "Your reel is ready". A big 9:16 video frame using cover2 (about 250 px wide, centered, rounded 18px, with a white circular play button overlay and "0:58" badge).
Below: big primary button **Post to Instagram** (with an Instagram-style glyph drawn as a rounded square outline + circle), then two half-width buttons: "Save to phone" · "Fix something". Tiny muted line: "Your PDF guide is ready too · Share link".

**06-post-sheet.html — Post bottom sheet over the Ready screen.**
Background = dimmed Ready screen (simplified). Sheet from bottom (rounded top 24px, grab handle). Title "Post to @ananthu.automates".
Row: cover thumbnail (cover2 small) + "Cover" label + "Change" link; a horizontal strip of 3 tiny alternative covers (cover2, cover4, cover5) with the first one selected (teal ring).
Caption box (3 lines visible of a realistic caption with hashtags, e.g. "3 staff, 3 phones, 3 prices 😅 One WhatsApp inbox fixes it — free. Comment INBOX for the setup PDF. #whatsappbusiness #smallbusiness #kerala") with "Edit" link.
"When" chips: "Now" · "Today 7:00 pm ★ best time" (selected) · "Pick a time".
Primary button **Schedule for 7:00 pm**.

**07-fix-sheet.html — "Fix something" bottom sheet over the Ready screen.**
Title "What should change?". A big text area with placeholder "e.g. The second picture is wrong — show a phone with WhatsApp" and a mic button. Then label "QUICK FIXES" and a 2×3 grid of chip-cards with icons: "Different pictures", "New cover", "Make it shorter", "Redo my voice", "Fix captions", "Change music". Primary button **Fix it** (disabled-looking until text, but show it enabled). Bottom muted link "Advanced: scenes, speed, redo a step".

**08-reels.html — Reels tab.**
Title "Reels". A segmented row of stage chips with counts: "Needs you 2" (on) · "Making 1" · "Ready 3" · "Scheduled 2" · "Posted 16" (horizontally scrolling, last one cut off). Then grouped list:
 Label "NEEDS YOU": cover2 row "New staff, right prices…" pill "Ready to post" with a small inline teal button "Post"; doc row "Reel 15 · One inbox 1" pill "Script to check" with small button "Check".
 Label "MAKING": cover-less row with spinner "Reel 14 · WhatsApp deadline" pill "Making · 3 min".
 Label "SCHEDULED": cover4 "₹1" small "Tomorrow 7:00 pm"; cover5 "The Dollar That Blocks Your Offer" small "Fri 7:00 pm".
Floating "+" round teal button bottom-right above the tab bar. Tab bar: Reels active.

**09-other-ways.html — "+ Other ways to make a reel" bottom sheet over Today.**
Title "Make a reel". 4 big option rows (icon in a soft rounded square, bold title, one-line muted description):
 - "Write it with AI" — "Your face and voice. Just give a topic." — tagged with a small teal pill "Most used"
 - "Record myself" — "Teleprompter on your phone camera."
 - "Upload a video" — "A video you shot. Add your own clips if you like."
 - "Stick-figure reel" — "No camera. A cartoon acts it out."
Close "✕" top-right.

**10-me.html — Me tab.**
Header with avatar circle (initial "A"), "Ananthu", muted "@ananthu.automates · Instagram connected ✓". Cards: "This month" — ring/progress "14 of 20 reels left · renews 1 Jan"; "Your look" — a small row of 3 color swatches + font sample "Aa" + "Change"; "Notifications" — toggle switch ON "Tell me when a reel needs me"; "Help & WhatsApp support" row with chevron. Bottom: "Log out" quiet red text. Tab bar: Me active.

**11-first-run.html — First-time setup, step 2 of 3 (for a new clinic account).**
Top: 3-segment progress bar (first 2 filled), "Step 2 of 3" muted. Big friendly title "Let's hear your voice". Muted text "Read this out loud for 20 seconds. We'll make every reel sound like you." A card with a short teleprompter paragraph in large text (e.g. "Hi, I'm Dr. Pooja from Smile Craft. Every week I'll share one simple tip to keep your teeth healthy…"). A huge round red record button centered with label "Tap to record" and a subtle pulse ring. Bottom: text button "Skip — I'll record videos myself".

## When done
Make sure all 11 files exist and render without errors (all asset paths relative, e.g. `assets/cover2.jpg`). Keep each screen polished: consistent spacing (16px page padding), aligned edges, no overflowing text, nothing cut off except the deliberately scrolling chip row. Do not create any other files besides the 11 HTML files and `assets/mock.css`.
