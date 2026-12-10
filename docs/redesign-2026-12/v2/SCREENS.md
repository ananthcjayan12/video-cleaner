# PractiReel redesign v2: every user screen

36 phone screens in 5 groups. Each screen uses only the blocks in `BLOCKS.md`. Block names are in `code`.

**Account used in the examples:** Ananthu, Instagram @ananthu.automates, YouTube channel "Ananthu Automates", content plan "the plan to reel 50" (16 of 50 posted), 14 of 20 reels left this month (renews 1 Jan). First-time screens (A3–A6) use a new physio account, **Rebirth Physio Fitness**. The recorded-talk screens (C4, C6) use a dental clinic.

**Covers in `assets/`** (real 9:16 covers): cover1 "Ep 1 · Dr. Shamna MT" · cover2 "3 Staff, 3 Phones, 3 Prices" · cover3 "Ranking Dental Crowns" · cover4 "₹1" · cover5 "The Dollar That Blocks Your Offer" · cover6 "The Kurti DM Nobody Answered".

**Every reel flow has the same step bar:** Start · Check · Make · Post.

---

## A. First time: from login to the first reel

### A1 · `a1-login.html`: Log in
- Frame: plain page, no tab bar. Content is centred vertically.
- App icon (64 px, `assets/icon-192.png`), "PractiReel", and the line "Reels for your clinic or business, made in your own voice."
- `ui-field` Username (filled: "rebirthphysio"). `ui-field` Password (dots, with an eye icon button).
- Primary `ui-btn` "Log in".
- Quiet link "Forgot password? WhatsApp us".
- Small muted footer: "New here? Ask your PractiReel contact for a login."

### A2 · `a2-welcome.html`: Welcome
- Frame: step page without a step bar. Top bar shows the brand only.
- `ui-title` "Your reels, made for you". Help: "Tell us a topic. We write the script, make the reel in your voice with pictures, and post it for you."
- A list card with three `ui-row`s, each with a numbered teal icon tile:
  1. "Pick a topic": "From your plan, or your own idea"
  2. "We make it": "Script, your voice, pictures, captions"
  3. "You post it": "Instagram and YouTube, at the best time"
- `ui-actionbar`: hint "Takes 2 minutes. You can skip any step." Primary "Set up my account". Quiet "I'll do it later".

### A3 · `a3-setup-field.html`: Setup 1: your field
- Frame: step page. Its `ui-steps` has 3 labels for setup: **Field (current) · Voice · Photos**. Top bar: "‹ Back".
- `ui-title` "What do you do?". Help: "We pick topics, words and pictures that fit your work."
- `ui-choice is-grid` (2 columns, icon + title only): Dental clinic · **Physiotherapy (selected)** · Skin & hair · Doctor, other field · Business & AI · Something else.
- `ui-field` "Language of your reels" with `ui-seg`: **Malayalam** · English.
- `ui-actionbar`: Primary "Next".

### A4 · `a4-setup-voice.html`: Setup 2: your voice
- Steps: Field ✓ · **Voice** · Photos.
- `ui-title` "Let's hear your voice". Help: "Read this out loud for about 20 seconds. Every reel will sound like you."
- Card with the teleprompter text in large type (20 px, 1.5 line height): "Hi, I'm from Rebirth Physio Fitness. Every week I'll share one simple tip to help you move better and stay out of pain. Today: three stretches for a stiff back after a long day at the desk."
- A big round **red** record button (88 px) with a soft pulse ring, label "Tap to record", and the line "0:00 of about 0:20" under it.
- `ui-actionbar`: Quiet only, "Skip. I'll record videos myself". The record button is this screen's primary action.

### A5 · `a5-setup-photos.html`: Setup 3: your photos
- Steps: Field ✓ · Voice ✓ · **Photos**.
- `ui-title` "Add 3 photos of you". Help: "We use them for your talking face and your covers."
- 3 tall photo slots (3:4) in a row:
  - "Front": filled. Draw a soft gradient with a person glyph and a ✓ badge.
  - "Smiling": empty, with a dashed border and a "+".
  - "Side": empty, with a dashed border and a "+".
- `ui-notice info`: "Good photos: face the light, look at the camera, nobody else in the picture."
- `ui-actionbar`: Primary "Add photos". Quiet "Skip for now".

### A6 · `a6-home-new.html`: Home, brand-new account
- Frame: tab page. Home is active; there are no badges.
- Top bar: brand on the left, avatar "R" on the right.
- `ui-title` "Welcome, Rebirth Physio". Help: "20 reels a month · let's make your first one".
- `ui-hero` (first-reel variant):
  - Eyebrow "YOUR FIRST REEL".
  - Headline "3 stretches for a stiff back after a desk day".
  - Meta "Your face + voice · 45 s · ready in about 10 min".
  - Primary "Make my first reel".
  - Links: "Pick another topic · My own idea".
- `ui-checklist` "Get set up · 2 of 4 done":
  - ✓ Your field
  - ✓ Your voice
  - ○ Your photos, with a small "Add" button
  - ○ Connect Instagram, with a small "Connect" button. Its sub line: "Needed to post. You can also do it when you post."
- `ui-section` "IDEAS FOR PHYSIOS": two topic `ui-row`s, each with an idea icon:
  - "Why your knee clicks on the stairs"
  - "Sitting 8 hours? Do this every hour"

---

## B. Home and starting a reel

### B1 · `b1-home.html`: Home (returning user) ★ reference screen
- Frame: tab page. Home is active; Reels has badge 2.
- Top bar:
  - Left: account button (avatar "A" + "Ananthu" + ▾). Only owners with several accounts get the ▾; tapping it opens B5.
  - Right: a small `ui-ring` pill "14 left".
- `ui-title` "Good morning". Help: "14 of 20 reels left this month".
- `ui-hero`:
  - Eyebrow "NEXT UP · REEL 14 OF 50".
  - Headline "From 1 January your WhatsApp offers may stop".
  - Meta "Your face + voice · 60 s · PDF guide".
  - Primary "Write it".
  - Quiet links: "Pick another topic · My own idea".
- `ui-section` "NEEDS YOU · 2", a list card:
  - `ui-row`: cover2 thumb, "3 staff, 3 phones, 3 prices", sub "Made today · 0:58", pill `ready`, trailing small secondary button "Post".
  - `ui-row`: document icon tile, "Reel 15 · One inbox 1", sub "AI wrote it 10 min ago", pill `script`, trailing small secondary "Check".
- `ui-section` "MAKING NOW":
  - `ui-row`: spinner tile, "Reel 13 · Staff-proof logins", sub "Pictures & scenes · 4 of 7", pill `making`, chevron.
- `ui-section` "THIS WEEK" with a "Posts ›" link: a mini `ui-stat` (one line of three numbers): "3 posted · 2 scheduled · 12.4k views ▲18%". It may be cut off by the tab bar, which shows the page scrolls.

### B2 · `b2-make-sheet.html`: Make a reel (opened from ⊕)
- `ui-sheet` over Home, dimmed. The tab bar stays visible under the scrim, with Make active.
- Title "Make a reel", ✕.
- A list of 4 `ui-row`s, each with a big icon tile, title, sub and chevron:
  1. "Write it with AI": "Give a topic. Your face and voice present it." Tag pill "Most used".
  2. "Record myself": "Teleprompter on your phone camera."
  3. "Upload a video": "A video you shot, or just your voice. Add your own clips."
  4. "Stick-figure reel": "No camera. A cartoon acts it out."
- `ui-section` "OR START FROM":
  - `ui-row` "Your plan": "Reel 14 is next", chevron.
  - `ui-row` "A reel you liked": "Paste an Instagram or YouTube link", chevron.

### B3 · `b3-plan.html`: Your plan
- Frame: tab page with a back link. Top bar: "‹ Home"; right "⋯".
- `ui-title` "Your plan". Help: "16 of 50 posted". Under it, a thin linear progress bar (`ui-bar`, 32%).
- `ui-chips`: **To do 32** · In progress 2 · Posted 16 · All 50.
- Topic `ui-row`s in one list card. Each has a small grey line "Reel N · series" above the bold hook.
  - Reel 14 · WhatsApp deadline: "From 1 January your WhatsApp offers may stop". Pill `tag` "Next".
  - Reel 15 · One inbox 1, **expanded**:
    - Hook: "An Instagram DM asked the price; nobody replied for 6 hours".
    - Muted facts: "Say: Free community edition; the AI agent is paid" and "Show: one shared inbox on a phone".
    - A row of actions: primary small "Write it", quiet "Adjust", and a "⋯" icon button (Mark posted / Skip).
  - Reel 16 · One inbox 2: "3 staff, 3 phones, 3 different prices".
  - Reel 17 · Staff-proof logins: "The staff member who ran the Instagram page quit, and the login went too".
- `ui-row` "About this plan" (sub "Strategy, series, script rules"), chevron.

### B4 · `b4-start.html`: Start: what's it about? (Write it with AI, step 1)
- Frame: step page. Top bar: ✕ on the left. Steps: **Start** · Check · Make · Post.
- `ui-title` "What's the reel about?". Help: "A line is enough. We write the script in your style."
- `ui-seg`: **Type an idea** · Paste a link.
- `ui-ask` (tall, typed state): "Why clinics lose patients when nobody answers WhatsApp after 7 pm". Mic button.
- `ui-field` "Length" with `ui-chips`: 30 s · 45 s · **60 s** · 90 s.
- `ui-row` "Or pick from your plan": "Next: Reel 14 · WhatsApp deadline", chevron.
- `ui-actionbar`: hint "Takes about 30 seconds". Primary "Write my script".

### B5 · `b5-account-sheet.html`: Switch account (owner only)
- `ui-sheet` over Home, dimmed. Title "Switch account" with the `owner` pill.
- `ui-row`s, each with an initials avatar, name and sub:
  - **Ananthu**: "@ananthu.automates". Trailing teal ✓ (current).
  - Smile Craft Pooja: "@drpoojasatheesh · 1 needs you". Pill `turn`.
  - The Hundred Rehabs: "Instagram not connected".
  - Rebirth Physio Fitness: "No reels yet".
  - Personal: "@jithin_the_designer".
- Quiet link: "Add or manage accounts in Console ›".

---

## C. Check and make

### C1 · `c1-script.html`: Check your script (step 2) ★ reference screen
- Frame: step page. Top bar: ✕ "Close" on the left (it saves a draft). Steps: Start ✓ · **Check** · Make · Post.
- `ui-title` "Check your script". Help: "Reel 14 · WhatsApp deadline · tap a line to change it".
- `ui-script`, 6 numbered lines (Malayalam + English, as in the real reels):
  1. "1 ജനുവരി മുതൽ നിങ്ങളുടെ WhatsApp offers നിൽക്കാം."
  2. "Meta billing ഇനി rupees-ൽ മാത്രം."
  3. "31 December-ന് മുൻപ് ഇത് മാറ്റണം."
  4. "Meta Business settings തുറക്കുക." **In the editing state**: teal border, a caret, and ✕ to delete.
  5. "Billing → Currency → INR."
  6. "Comment ‘WHATSAPP’ — I'll send the steps PDF."
  - Footer of the block: "≈ 58 s · 6 lines" and "+ Add line".
- `ui-ask` (one line, empty): "Tell AI what to change…" with mic.
- `ui-row is-setting` "Reel settings": sub "Your face 4× · 3 stick scenes · PDF guide auto". Trailing "Change ›".
- `ui-actionbar`: hint "Next we make your voice and the video. About 10 minutes." Primary "Make my reel".

### C2 · `c2-settings-sheet.html`: Reel settings (one sheet for every reel type)
- `ui-sheet` (tall, about 88% high) over C1, dimmed. Title "Reel settings". Help: "For this reel only. Change the defaults in Me → Reel defaults."
- `ui-section` "WHAT'S IN IT", setting rows (value + ›):
  - Your talking face: 4 short times
  - Each face moment: Shortest
  - Stick-figure scenes: 3
  - How the pictures show: Mostly full screen
  - Blurred face behind cards: `ui-toggle` on
- `ui-section` "EXTRAS":
  - PDF guide: Auto
  - Your clips & photos: None
  - Notes for the editor: Optional
  - Voice: My voice
- `ui-section` "OWNER" (with `owner` pill):
  - Account: Ananthu
  - Make it on: This server
  - This section may be cut off at the bottom.
- `ui-actionbar`: Primary "Done".

### C3 · `c3-choice-sheet.html`: One choice: How the pictures show
- `ui-sheet` over the C2 sheet (C2 shows dimmed behind). The header has "‹" back and the title "How the pictures show".
- `ui-choice`, 3 cards. Each has a **mini diagram**: a tiny 9:16 phone drawn in CSS, with a picture block and a face block arranged to match.
  - **Mostly full screen** (selected): "Most pictures fill the screen; a few float as cards."
  - Half and half: "Half fill the screen, half float as cards with you talking, blurred, behind them."
  - Mostly cards: "Most pictures float as cards with you talking, blurred, behind them."
- `ui-actionbar`: Primary "Use this".

### C4 · `c4-record.html`: Record myself (step 1, camera)
- Full-bleed dark camera view. Mock it with a `/* mock-only */` gradient and a soft person silhouette.
- At the top, in white on dark: ✕ on the left, `ui-steps is-dark` (Start current) in the middle, "Flip" on the right. Under them, a timer pill "0:00 · up to 3:00".
- Teleprompter card (white at 92%, rounded):
  - Small label "POINT 1 OF 3 · TAP FOR THE NEXT".
  - Large text: "Start with a question your patients ask: ‘Why do my gums bleed when I brush?’"
- Bottom: a large record button (white ring, red centre). Left of it, quiet white "Upload instead"; right, "Tips".
- Line above the button: "Talk naturally. Pauses and repeats are cut for you."

### C5 · `c5-upload.html`: Upload a video (step 1)
- Frame: step page. ✕. Steps: **Start** · Check · Make · Post.
- `ui-title` "Your video". Help: "Add your own clips if you like. We show each one when you talk about it."
- `ui-row`: cover1 thumb, "IMG_9876.MOV", sub "1:42 · 84 MB", trailing quiet "Change".
- `ui-field` "What's in it?" with `ui-choice is-grid` (2 columns): **Me talking** (selected) · Only my voice.
- `ui-section` "YOUR CLIPS & PHOTOS · OPTIONAL", a list card with:
  - Row: cover3 thumb, "crown-fitting.mp4", sub "Show it when I say ‘crown’", trailing drag handle ≡.
  - Row: image icon tile, "clinic-front.jpg", sub "Where to show it (optional)", trailing ≡.
  - Secondary button "+ Add clips or photos".
- `ui-row is-setting` "Reel settings": "Auto length · Face + pictures · PDF guide auto ›".
- `ui-actionbar`: hint "Keep the app open while it uploads." Primary "Upload and continue".

### C6 · `c6-check-talk.html`: Check what stays (step 2, recorded or uploaded)
- Frame: step page. "‹ Back". Steps: Start ✓ · **Check** · Make · Post.
- `ui-title` "Check what stays". Help: "Tap a sentence to cut it or bring it back."
- Two stat pills in a row: "Recorded 2:14" → "Reel ≈ 0:58".
- `ui-notice warning`:
  - Title: "“Cures gum disease in 3 days”: sounds like a promise".
  - Text: "Health promises can get a reel taken down. Try ‘can help with’."
  - Two small buttons: "Cut that sentence" (amber) and "Keep it".
- `ui-transcript`, 6 sentences in one card:
  1. "Do your gums bleed when you brush?" (kept)
  2. "Umm, so, let me tell you…" (cut, struck through, "Cut" tag)
  3. "Bleeding gums are the first sign of gum disease." (kept)
  4. "This new gel cures gum disease in 3 days." (kept, flagged with an amber underline)
  5. "Brush gently, twice a day, and floss once." (kept)
  6. "Yeah so that's it, okay." (cut)
- `ui-ask`: "Tell the editor what to show, and where (optional)", with mic.
- `ui-actionbar`: hint "Next we make the reel. About 12 minutes." Primary "Make my reel".

### C7 · `c7-making.html`: Making (step 3)
- Frame: step page. "‹ Reels". Steps: Start ✓ · Check ✓ · **Make** · Post.
- `ui-title` "Making your reel", with a timer pill "3:12" on the right of the title row. Help: "Reel 14 · WhatsApp deadline".
- `ui-progress` card, 3 stages:
  - Your voice: done, "1:02"
  - Pictures & scenes: running, "4 of 7 pictures"
  - Finishing: to do, "Captions, cover, post caption"
- Card "Your voice is ready" with `ui-audio` ("0:00 / 1:02") and the quiet link "Sounds wrong? Redo voice".
- `ui-notice info`: "You can close the app. We'll tell you when it's ready."
- `ui-section` "WHILE YOU WAIT": `ui-row` doc tile, "Reel 15 · One inbox 1", pill `script`, trailing small "Check".
- `ui-actionbar`: Quiet danger only, "Stop making this reel". No primary: there is nothing to do here.

### C8 · `c8-notify-sheet.html`: Ask for notifications (in context)
- `ui-sheet` (short) over C7, dimmed.
- A big bell icon in a teal-soft circle.
- Title "Want a ping when it's ready?". Text: "We'll only tell you when a reel is ready or needs you."
- `ui-notice info` (small): "On iPhone, first add PractiReel to your Home Screen: Share → Add to Home Screen."
- `ui-actionbar`: Primary "Turn on notifications". Quiet "Not now".

### C9 · `c9-failed.html`: The reel stopped (error state)
- Frame: step page. "‹ Reels". Steps: Start ✓ · Check ✓ · **Make (failed state, red !)** · Post.
- `ui-title` "The reel stopped". Help: "Reel 14 · WhatsApp deadline".
- `ui-notice error`:
  - Title: "It stopped while making the pictures."
  - Text: "Nothing is lost and no reel was counted. Trying again picks up where it stopped."
- `ui-progress` card:
  - Your voice: done
  - Pictures & scenes: failed, "Stopped at picture 5 of 7"
  - Finishing: to do
- `ui-actionbar`: Primary "Try again". Two half secondary buttons: "Start from a step" · "WhatsApp us".

---

## D. Ready and posting

### D1 · `d1-ready.html`: Your reel is ready (step 4)
- Frame: step page. "‹ Reels", with "⋯" on the right. Steps: Start ✓ · Check ✓ · Make ✓ · **Post**.
- `ui-title` "Your reel is ready". Help: "3 staff, 3 phones, 3 prices · 0:58".
- `ui-media` L, centred: cover2, play button, "0:58" badge.
- A list card with two `ui-row`s:
  - Doc tile, "PDF guide", sub "People comment INBOX to get it", trailing small "Share".
  - Image tile, "Cover & caption", sub "Made for you · tap to change", chevron.
- `ui-actionbar`:
  - Primary "Post it", with small Instagram and YouTube glyphs.
  - Two half secondary buttons under it: "Save to phone" · "Fix something".

### D2 · `d2-post-sheet.html`: Post it ★ reference screen
- `ui-sheet` (tall) over D1, dimmed. Title "Post it", ✕.
- `ui-section` "WHERE": `ui-choice multi is-grid`, 2 cards, both checked:
  - Instagram glyph, "Instagram", "@ananthu.automates".
  - YouTube glyph, "YouTube Shorts", "Ananthu Automates".
- `ui-section` "COVER": `ui-covers` with cover2 (selected), cover4, cover5, and a "+ Edit" tile.
- `ui-section` "CAPTION" with an "Edit" link. A sunk box showing 3 lines: "3 staff, 3 phones, 3 prices 😅 One WhatsApp inbox fixes it, free. Comment INBOX for the setup PDF. #whatsappbusiness #smallbusiness #kerala".
- `ui-section` "WHEN": `ui-chips`: Now · **Today 7:00 pm ★ best time** · Pick a time.
- `ui-row is-setting` "More options": "Everyone sees it · YouTube: Public", ›.
- `ui-actionbar`: hint "Posts by itself. You can close the app." Primary "Schedule for 7:00 pm".

### D3 · `d3-post-more.html`: Post it → More options
- `ui-sheet` over D1, with "‹" back in the header. Title "More options".
- `ui-section` "WHO SEES IT FIRST ON INSTAGRAM", `ui-choice`, 3 cards:
  - **Everyone**: "A normal reel" (selected)
  - "Trial: non-followers first": "Instagram shares it with your followers if it does well"
  - "Trial: I decide": "Non-followers first; you share it from the Instagram app"
- `ui-field` "YouTube title": "3 staff, 3 phones, 3 prices: one WhatsApp inbox fixes it".
- `ui-field` "Who can watch on YouTube" with `ui-seg`: **Public** · Unlisted · Private.
- `ui-notice info`: "YouTube today: 5 uploads left. More tomorrow."
- `ui-actionbar`: Primary "Done".

### D4 · `d4-post-connect.html`: Post it, nothing connected yet (first post)
- `ui-sheet` over D1 (Rebirth Physio's first reel, cover1), dimmed. Title "Post it".
- `ui-notice info` with the Instagram glyph:
  - Title: "Connect Instagram once".
  - Text: "Then every reel posts by itself at the best time. It takes about a minute."
- A list card of `ui-channel` rows:
  - Instagram: "Not connected", trailing small secondary "Connect".
  - YouTube Shorts: "Optional · not connected", trailing small secondary "Connect".
- `ui-actionbar`: Primary "Connect Instagram". Quiet "Save to phone and post it myself".

### D5 · `d5-scheduled.html`: All set (after posting)
- Frame: step page. Steps: all ✓ (Post ✓).
- `ui-title` "All set!". Help: "3 staff, 3 phones, 3 prices".
- `ui-notice success`:
  - Title: "Scheduled for today, 7:00 pm".
  - Text: "It posts by itself. Its views and likes show in Posts."
- `ui-section` "WHERE IT GOES", a list card:
  - Instagram glyph, "@ananthu.automates", pill `scheduled` "Today 7:00 pm", trailing quiet "Change".
  - YouTube glyph, "Ananthu Automates", pill `scheduled`, trailing quiet "Change".
- Quiet danger link "Cancel schedule".
- `ui-actionbar`: hint "Next up: Reel 15 · One inbox 1". Primary "Make the next reel". Quiet "Back to Home".

### D6 · `d6-fix-sheet.html`: Fix something
- `ui-sheet` over D1, dimmed. Title "What should change?", ✕.
- `ui-ask` (tall, empty) with the placeholder "e.g. The second picture is wrong. Show a phone with WhatsApp." and a mic.
- `ui-section` "QUICK FIXES": `ui-choice is-grid` tiles (icon + label), 2 × 3:
  - Different pictures · New cover
  - Make it shorter · Redo my voice
  - Fix captions · Change music
- `ui-row` "More changes": "Scenes, speed, picture style, redo a step", ›.
- `ui-actionbar`: hint "We show you the plan before changing anything." Primary "Fix it".

### D7 · `d7-fix-plan.html`: Here's the plan
- `ui-sheet` over D1, dimmed. "‹" back. Title "Here's the plan".
- A sunk quote box with the user's note: "“The second picture is wrong. Show a phone with WhatsApp.”"
- A list card of numbered `ui-row`s:
  1. "New picture at 0:08": "A phone showing a WhatsApp chat with a price question"
  2. "Everything else stays": "Voice, captions, cover and music"
- `ui-notice info`: "About 4 minutes. Not counted as a new reel."
- `ui-actionbar`: Primary "Make these changes". Quiet "Change my note".

### D8 · `d8-more-changes.html`: More changes
- Frame: step page without a step bar. "‹ Your reel".
- `ui-title` "More changes". Help: "3 staff, 3 phones, 3 prices".
- `ui-section` "LOOK", setting rows:
  - Cover & caption ›
  - Picture style: Mostly full screen ›
  - Speed: Normal ›
- `ui-section` "PARTS":
  - Redo scenes: "9 scenes" ›
  - Redo a step: "New pictures, new voice, re-cut…" ›
- `ui-section` "OTHER":
  - PDF guide ›
  - "I posted it myself" with a `ui-toggle` (off)
  - Cost, with the `owner` pill, value "₹38"
- Danger `ui-row`: "Delete this reel".
- No action bar.

### D9 · `d9-scenes.html`: Redo scenes
- Frame: step page. "‹ More changes".
- `ui-title` "Redo scenes". Help: "Pick what to change. Only those scenes are made again."
- A list card of scene rows. The leading tile is a small 9:16 tile: a cover crop for pictures, a stick-figure glyph for stick scenes, a face glyph for face moments. Each row shows the time and kind.
  - 0:00 · Stick scene: "The hook". Pill `tag` "Keep".
  - 0:04 · Your face. "Keep".
  - **0:08 · Picture: "3 phones on a desk"**. Expanded row with `ui-chips`: **New picture** (on) · Picture only · Remove.
  - 0:15 · Picture: "Price list on WhatsApp". "Keep".
  - **0:22 · Stick scene: "Customer confused"**. Pill `making`-coloured "New stick scene".
  - 0:30 · Your face. "Keep".
- `ui-actionbar`: hint "About 5 minutes". Primary "Redo 2 scenes".

### D10 · `d10-cover.html`: Cover
- Frame: step page. "‹ Your reel".
- `ui-title` "Cover". Help: "The first thing people see."
- `ui-media` M (cover2), centred.
- `ui-section` "PHOTO": `ui-covers` frames (cover2 selected, cover5, cover4, cover1).
- `ui-field`s:
  - Top line: "3 NUMBER വേണ്ട"
  - Highlighted line: "ഒറ്റ WHATSAPP"
  - Label: "FREE CHATWOOT SETUP"
- `ui-ask`: "Ask AI for a new cover and caption…".
- `ui-section` "OWNER": two small buttons, "Side face" · "Picture + face" (ChatGPT face cover). May be cut off.
- `ui-actionbar`: Primary "Save cover".

### D11 · `d11-guide-sheet.html`: Your PDF guide
- `ui-sheet` over D1. Title "Your PDF guide", ✕.
- `ui-row`: doc tile, "WhatsApp billing: the steps", sub "6 pages · made today".
- `ui-field` "The word people comment": "INBOX".
- `ui-field` "Link to send in the DM": read-only "srshti.co.in/g/whatsapp-inr", with a "Copy" button inside.
- Two half secondary buttons: "Open PDF" · "Copy link".
- Quiet link "Use my own PDF instead".
- `ui-actionbar`: Primary "Share PDF".

---

## E. Tabs

### E1 · `e1-reels.html`: Reels
- Frame: tab page. Reels is active, with badge 2.
- `ui-title` "Reels". Help: "Everything you're making. Posted reels are in Posts."
- `ui-chips` with counts: **Needs you 2** · Making 1 · Ready 3 · Drafts 1 · All 28.
- `ui-section` "NEEDS YOU":
  - Row: cover2, "3 staff, 3 phones, 3 prices", pill `ready`, trailing small "Post".
  - Row: doc tile, "Reel 15 · One inbox 1", pill `script`, trailing small "Check".
- `ui-section` "MAKING":
  - Row: spinner tile, "Reel 13 · Staff-proof logins", pill `making`, sub "Pictures · 4 of 7", chevron.
- `ui-section` "DRAFTS":
  - Row: doc tile, "Why clinics lose patients after 7 pm", pill `draft`, sub "Script step · yesterday", trailing ⋯.
- `ui-section` "READY":
  - Row: cover6, "The Kurti DM nobody answered", pill `ready`, trailing small "Post".
  - (May be cut off by the tab bar.)

### E2 · `e2-posts.html`: Posts
- Frame: tab page. Posts is active.
- Top bar: title "Posts"; right, account chip "A Ananthu ▾" (owner).
- Two `ui-channel` cards side by side:
  - Instagram: "@ananthu.automates", **2,418** followers, "+34 this week", "Connected".
  - YouTube: "Ananthu Automates", **312** subscribers, "+5 this week", "Connected".
- `ui-seg`: **7 days** · 30 days · All time.
- `ui-stat`:
  - "VIEWS", **12.4k**, "▲ 18% vs the 7 days before".
  - 7 stacked bars, Thu to Wed. Instagram is teal, YouTube is red-orange `#E5483B` stacked on top.
  - Legend "Instagram 10.9k · YouTube 1.5k".
  - Three small stats: "5 Posted · 2 Scheduled · 1.1k Likes".
- `ui-notice error`: "YouTube didn't take “₹1”", with a small button "Retry".
- `ui-section` "UP NEXT":
  - Row: cover2, "3 staff, 3 phones, 3 prices", sub "Today 7:00 pm" with IG + YT glyphs, pill `scheduled`.
  - Row: cover5, "The Dollar That Blocks Your Offer", sub "Fri 7:00 pm", IG glyph.
- `ui-section` "POSTED" with `ui-chips` (All · Instagram · YouTube · Failed):
  - Row: cover6, "The Kurti DM nobody answered", sub "Mon 8 Dec", trailing "12.1k views".
  - (May be cut off.)

### E3 · `e3-posts-new.html`: Posts, nothing connected yet
- Frame: tab page. Posts is active (Rebirth Physio account).
- `ui-title` "Posts".
- `ui-empty`:
  - Chart icon.
  - Title "See how your reels do".
  - Text: "Connect Instagram and your reels post by themselves. Views, likes and followers show here."
  - Primary "Connect Instagram".
- Quiet secondary under it: "Connect YouTube too (optional)".
- `ui-section` "HOW IT WORKS", 3 numbered rows:
  1. "Make a reel"
  2. "Tap Post it and pick a time"
  3. "Numbers show here the next day"

### E4 · `e4-me.html`: Me
- Frame: tab page. Me is active.
- Profile header: avatar "A" (56 px), "Ananthu", muted "@ananthu.automates".
- `ui-section` "CONNECTED":
  - Row: Instagram glyph, "Instagram", sub "@ananthu.automates", trailing green ✓.
  - Row: YouTube glyph, "YouTube", sub "Not connected", trailing small "Connect".
- `ui-section` "THIS MONTH": a row with `ui-ring` "14", "14 of 20 reels left", sub "Renews 1 Jan · Need more? Ask for 5 more".
- `ui-section` "YOUR REELS":
  - Reel defaults: "My voice · Malayalam · 60 s" ›
  - Your look: three colour swatches + "Aa" ›
  - Your plan: "16 of 50 posted" ›
- `ui-section` "APP":
  - Notifications: "Tell me when a reel needs me", `ui-toggle` on.
  - Help & WhatsApp support ›
- `ui-section` "OWNER" (with `owner` pill):
  - Owner console ›
  - Customer accounts ›
  - Engine settings & full editor ›
- Danger quiet "Log out". It may be cut off by the tab bar.

### E5 · `e5-defaults.html`: Reel defaults
- Frame: step page without a step bar. "‹ Me".
- `ui-title` "Reel defaults". Help: "New reels start with these. You can still change them for one reel."
- `ui-section` "SCRIPT", setting rows:
  - Language: Malayalam
  - Your field: Business & AI
  - Length: 60 s
  - Always end with: "Comment PDF and I'll send it"
  - Notes for every script: "2 notes"
- `ui-section` "VOICE":
  - Voice: My voice
  - Speed: 1.05×
- `ui-section` "WHAT'S IN IT":
  - Your talking face: 4 short times
  - Stick-figure scenes: 3
  - How the pictures show: Mostly full screen
  - PDF guide: Auto
- `ui-section` "OWNER" (with `owner` pill):
  - Pictures made by: "Codex, then ChatGPT"
  - Script writer: "Console → Engines"
- No action bar: changes save as you go. Show a `ui-toast` "Saved" near the bottom.
