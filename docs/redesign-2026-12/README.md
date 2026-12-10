# PractiReel phone app: simple-flow redesign (handoff)

**Date:** 2026-12-10
**Status:** design approved for review; nothing built yet
**For:** the agent that will build it

This folder holds everything needed to build the redesign:

| Path | What it is |
|---|---|
| `README.md` | This brief: why, what, screen-by-screen spec, build phases, acceptance checks |
| `screens/00-overview.png` | All 11 screens on one sheet |
| `screens/01-…11-*.png` | Each screen at iPhone size (390×844 @2x) |
| `mockups/*.html` | The static HTML the screenshots were taken from. Open in a browser at 390×844. They reuse the real `src/phone/phone.css`, plus extra styles in `mockups/assets/mock.css` (status bar, bottom sheets, hero card, video frame) |
| `mockups/BRIEF.md` | The exact brief Codex used to build the mockups |

The mockups are **design references, not production code**. Build the real screens in React inside `src/phone/`, reusing the existing `pr-*` classes. Move any new styles from `mock.css` into `src/phone/phone.css`.

![All screens](screens/00-overview.png)

---

## 1. Why: what people actually use

Source: the 28 reels on the practireel-hub server (`~/VideoCleaner/projects/*/project.json` and `auto/job.json`), made 7–10 Dec 2026. The server records no page visits, so this counts finished work, not clicks.

| Feature | Usage |
|---|---|
| **My face + my voice** (AI script → cloned voice → face + pictures, `options.hybrid`) | **26 of 28 reels (93%)** |
| Started from a **content plan** topic | Almost all of those 26 |
| PDF guide (`options.guide`) | On in all 26 face + voice reels |
| Stick scene inside the reel | 20 of 26 |
| Record yourself / Upload a video | 2 reels (Pooja, `IMG_9876`). One has been stuck in `review` since 8 Dec and is resumed on every restart |
| Talk + your own clips, Voice-over + clips, Pixar cutaways, Ideas tab | No reels made with them |
| "Tell us what to change" (feedback) | 1 reel. Redo a step: almost none |
| Posted to Instagram | 17 of 28. **9 finished reels were never posted** |
| Accounts with zero reels | The Hundred Rehabs, Rebirth Physio Fitness |

Bug seen in the logs: **voice isolation failed on 28 runs** (`isolateReelVoice` in `server/voice-isolation.ts`), so those reels used the plain, uncleaned voice.

### Problems with the current flow
1. Home (`HomePage` in `src/phone/PhoneApp.tsx`) shows 7 or more equal "Make a reel" cards. The 93% path is one card among many.
2. The main path moves between three different-looking screens: phone app → Stick Studio (`/?mode=stick-reel…`, a full page reload with no tab bar, `src/stick/StickStudio.tsx`) → back to the phone app's reel screen.
3. A plan topic (`TopicCard` in `src/phone/ContentPlan.tsx`) asks for video type, length and corrections before "Write script". The plan's own choices already answer most of them.
4. The upload screen (`src/phone/NewReel.tsx`) has about 10 controls.
5. The finished-reel screen (`ReadyPanel` in `src/phone/ReelScreen.tsx`) has about 10 cards, with posting in the middle.
6. Owner-only controls (account picker, render computer, cost line, Console link) sit inside customer screens.
7. Ideas and Content plan are two places for the same question: "what do I make next?"

---

## 2. Design principles

- **One job per screen, one primary button.** Secondary actions are text links; rarely used ones go behind "Adjust", "Fix something" or "Advanced".
- **Defaults from real use.** Face + voice, PDF guide on, stick scene on, and the plan's own video type and length. No required choices on the main path.
- **One app shell.** Every step is a hash route inside the phone app (`PhoneApp.tsx`). No full page reloads.
- **Posting is the finish line.** Every finished reel leads to "Post to Instagram", and unposted reels show up as "Needs you".
- **Plain words.** No "B-roll", "EDL", "render", "pipeline". Keep the friendly voice the app already uses.
- **Keep power, hide it.** Nothing is deleted: Redo a step, Scenes, Speed, Face style, Pixar and own clips all stay reachable, one level deeper.

### Navigation: 3 tabs (today: Home, Ideas, My reels, Profile)
- **Today:** what to do next.
- **Reels:** every reel by stage. Its badge counts reels that need you.
- **Me:** plan usage, look, notifications, help, log out.

Ideas is removed as a tab. For accounts without a content plan, the existing `api.ideas()` ideas become their plan list. Owner tools (`AccountsPanel`, Console link, engine settings, render-on, cost line) move to the desktop Console or behind a single "Owner" row that only `me.role === 'admin'` sees.

### The main path: 4 taps from opening the app to a scheduled post
`Today [Write it]` → `Script [Make my reel]` → *(wait or leave)* → `Ready [Post to Instagram]` → `Post sheet [Schedule]`

---

## 3. Screens

Each section: screenshot, purpose, contents, behaviour, and the existing code and APIs to reuse.

### 01 · Today (home)
![Today](screens/01-today.png)

**Purpose:** answer "what do I do now?" in one glance.

- Header: brand, avatar (→ Me). Greeting and "N of M reels left this month" (reuse the `limitThisMonth`/`reelsThisMonth` maths from `HomePage`).
- **Hero card "Next up":**
  - Shows the next `todo` item of the account's content plan (`api.contentPlan(account)`, first numbered item with `status === 'todo'`).
  - Meta line: video type · length · PDF guide.
  - **Write it** saves the item as `scripting` (`api.updatePlanItem`) and opens **03 Script**.
  - No plan: show the first idea from `api.ideas()` instead.
  - Account has no face + voice: the button becomes "Record this" (teleprompter, `Record.tsx`).
- Links: "Pick another topic" (→ 02 Plan), "My own idea" (→ 03 Script in idea mode: a text box for a topic or a pasted link, the same as Stick Studio's `write` view).
- **Needs you** (at most 3 rows): reels with `reel.state === 'review'`, scripts waiting (`api.readyScripts()` and plan items in `scripting`), and finished reels with no `postedAt` and no scheduled post. Each row opens the right screen.
- "+ Other ways to make a reel" → **09**.
- Credits at 0: the hero button is disabled and the line "You've made all your reels for this month" shows (reuse the existing copy).

### 02 · Plan
![Plan](screens/02-plan.png)

**Purpose:** choose a different topic quickly.

- Opened from "Pick another topic". Back goes to Today.
- Title, "16 of 50 posted", and a thin progress bar.
- Chips: To do (default) · Posted · All.
- Topic cards: "Reel N · series", the hook, and a status pill. The next item has a "Next" pill.
- Tapping a card expands it in place:
  - the "Say" points;
  - **Write it**;
  - "Adjust type & length", which reveals the existing video-type chips, length chips and the corrections textarea from `TopicCard`.
- "About this plan" at the bottom opens the strategy, series and script-rules details that are at the top of `ContentPlanPage` today.

### 03 · Script check
![Script](screens/03-script.png)

**Purpose:** approve the AI script. This is the only required human check.

- Runs inside the phone app as `#script-<id>`. Port the `write` and `script` views of `StickStudio.tsx` (it uses `api.writeScript`, `api.readyScripts`).
- Step dots at the top: Script · Making · Post.
- Numbered lines; tap a line to edit it in place.
- "Tell AI what to change…" box with a mic button. Reuse `VoiceNoteButton` from `DirectorNotes.tsx`. Sending it calls `api.writeScript` with the note (the current "rewrite" behaviour).
- Summary chip "Face + voice · Stick scene on · PDF guide on" plus **Adjust**. Adjust opens a sheet with what Stick Studio's "What goes in the reel" offers today: face moments, stick scene, PDF guide, own clips/photos, voice choice.
- Sticky **Make my reel** with the line "Takes about 10 minutes. We'll notify you."
- Pressing it starts the voice and then the reel in one go (`api.narrate` → `api.startHybrid`), with **no separate voice-approval screen**. The voice can be checked on 04.

### 04 · Making
![Making](screens/04-making.png)

**Purpose:** reassure the user while the reel is being made, and let them leave.

- Route `#reel-<id>` while running. Replace the long stage list in `ReelScreen` with 3 user-level stages, mapped from `job.stages`:
  - **Your voice** = narration done;
  - **Pictures & scenes** = `hybrid-plan`, `hybrid-make`, `broll-*`, `cutaways`, `edit`. Detail such as "4 of 7 pictures" comes from the stage's `detail`;
  - **Finishing** = `motion`, `captions`, `compose`, `package`.
- A timer pill (existing `clock(elapsed)`).
- **"Your voice is ready"** card: an audio player as soon as the narration exists. "Sounds wrong? Redo voice" stops the job and goes back to the voice step (new; needs a small server hook, or `redoAuto` from the right step).
- Info: "You can close the app. We'll tell you when it's ready." (push via `notify.ts`).
- "Stop making this reel" (existing `StopButton`). Failed or stopped states keep the existing `RetryButtons` / `friendlyError`.

### 05 · Ready
![Ready](screens/05-ready.png)

**Purpose:** watch it, then post it.

- Large 9:16 player (the existing video from `ReadyPanel`).
- **Post to Instagram** (primary) → **06**. If Instagram isn't connected, the same button starts `connectInstagram` first.
- "Save to phone" (the existing download) · "Fix something" → **07**.
- "Your PDF guide is ready too · Share link" (from `GuideCard` data).
- Everything else on today's `ReadyPanel` moves to the 07 Fix sheet's "Advanced": `ThumbCard`, `FaceStyleCard`, `ScenesCard`, `RedoCard`, Speed, the YouTube panel and the admin `CostLine`.

### 06 · Post sheet
![Post sheet](screens/06-post-sheet.png)

**Purpose:** schedule in one tap with good defaults.

- Bottom sheet over 05. Title "Post to @handle".
- Cover: the current cover plus up to 3 alternatives (reuse the cover choices in `ThumbCard` / `CoverEditor`); the selected one has a teal ring.
- Caption: the generated post caption with hashtags; "Edit" opens a textarea.
- When: **Now** · **suggested slot** (default; "★ best time") · **Pick a time**. *New:* a simple best-time rule, for example the account's usual posting hour from past `InstagramPost.scheduledFor`, falling back to 7:00 pm local. Don't schedule into a slot that's already taken.
- Primary **Schedule for 7:00 pm** → `api.postToInstagram(id, { when })` or `{ now: true }`. Keep the existing trial-reel option behind a small "More" if it's still needed.
- On success: toast, and the reel moves to "Scheduled" on 08.

### 07 · Fix something sheet
![Fix sheet](screens/07-fix-sheet.png)

**Purpose:** one place for every change.

- A free-text box with a mic. **Fix it** → `api.reelFeedback(id, comment)` shows the AI's plan, then `api.applyFeedback(id)` (the existing `FeedbackCard` flow, shown inline in the sheet).
- Quick fixes (each just pre-fills or sends a known redo):

  | Quick fix | Maps to |
  |---|---|
  | Different pictures | redo `broll-plan` / `hybrid-make` |
  | New cover | `package` |
  | Make it shorter | feedback "make it shorter" |
  | Redo my voice | back to the voice step |
  | Fix captions | `motion` |
  | Change music | feedback "change music" |
- "Advanced: scenes, speed, redo a step" opens a page with today's `ScenesCard`, Speed, `FaceStyleCard`, `RedoCard`, `ThumbCard`. Only show it when `canRedo(me)` is true, as now.

### 08 · Reels tab
![Reels](screens/08-reels.png)

**Purpose:** see the whole pipeline; act directly from the list.

- Stage chips with counts: **Needs you** (default if more than 0) · Making · Ready · Scheduled · Posted.
- Grouped list. Rows that need you have inline buttons: **Post** on finished reels (opens 06 directly), **Check** on scripts (opens 03).
- Scheduled rows show the time ("Tomorrow 7:00 pm").
- A floating "+" opens **09**.
- Keep delete, moved to a swipe or a long-press menu rather than a trash icon on every row.
- Stage logic: extend `reelBadge()`. Add "scheduled" from the Instagram post status, and "script" from plan items in `scripting` / ready scripts.

### 09 · Other ways (bottom sheet)
![Other ways](screens/09-other-ways.png)

- **Write it with AI** ("Most used") → 03 in idea mode.
- **Record myself** → `#record` (teleprompter).
- **Upload a video** → file picker → `NewReel`, simplified:
  - Length chips stay; everything else goes under "More options".
  - "Add your own clips" is an optional section.
  - **Talk + clips** and **Voice-over + clips** merge into this one entry. If no face is detected in the upload, turn on `narrated` automatically, or ask once.
- **Stick-figure reel** → the stick flow (`?start=ai`, ported into the app shell in Phase 2).
- Owner-only extras (account picker, render on) stay at the bottom of `NewReel` behind an "Owner" disclosure.

### 10 · Me
![Me](screens/10-me.png)

- Avatar, name, "@handle · Instagram connected ✓". If Instagram isn't connected, show a Connect button.
- This month: ring and "N of M reels left · renews 1 Jan". Keep the existing "ask for 5 more" hint.
- Your look (`LookPreview`), Notifications toggle (existing `pushState`/`turnOnPush` logic, including the iPhone "Add to Home Screen" help), Help & WhatsApp support, Log out.
- Owner (`me.role === 'admin'` only): one row "Owner console" → `/?view=console`.

### 11 · First run (new accounts)
![First run](screens/11-first-run.png)

**Purpose:** get a new account (for example The Hundred Rehabs, Rebirth Physio) to a first reel in the first session.

- Three steps with a progress bar:
  1. Your field (niche; prefill from the workspace's `niche`).
  2. **Your voice:** read a short teleprompter text for 20 seconds. The recording feeds the voice clone. "Skip, I'll record videos myself" sets the default path to Record.
  3. First reel: open 03 with the first plan or idea topic.
- Show it only when the workspace has 0 reels and no voice yet; save a `firstRunDone` flag.

---

## 4. Build order

Ship each phase on its own, and keep `npm run typecheck` and `npm test` green.

| Phase | Work | Size |
|---|---|---|
| **0. Measure and fix** | Add a tiny event log (`screen_view`, `primary_tap`, `step_done`, `drop_off`) written per server to `~/.video-cleaner/events.jsonl` through a small `POST /api/events`. Fix the voice-isolation failure. Clear or finish the stuck `IMG_9876` review job. Pull the same usage numbers from the other server. | 1–2 days |
| **1. Quick wins** (no new routes) | Today screen (01) with the hero card and Needs you, the old create cards moved to the 09 sheet. Ready screen (05) with posting first and the rest under the 07 Fix sheet. Post sheet (06) with a default time. `NewReel` "More options" fold. Owner controls behind an Owner row. | ~1 week |
| **2. One app shell** | Port Stick Studio's write, script and voice views into `src/phone/` as `#script-<id>` (03). Make my reel runs narrate and then the reel. 3-stage Making screen (04) with voice preview. Plan screen (02) as topic list plus expand. Ideas merged into Plan. 3 tabs. `/?mode=stick-reel` stays as a fallback route until the port is complete. | 1–2 weeks |
| **3. Posting loop** | Reels tab as stages (08) with inline Post/Check. Best-time suggestion. Push "Reel 14 is ready, post at 7 pm?" that deep-links to 06. Optional "Schedule the week" for several ready reels. | ~1 week |
| **4. First run and cleanup** | First-run flow (11). Owner tools only in the desktop Console. Remove dead home cards. | ~1 week |

## 5. Acceptance checks

- From a cold app open with a content plan: **Write it → Make my reel → (wait) → Post to Instagram → Schedule** works with no other required input and no full page reload.
- Each screen has exactly one primary (teal, filled) button.
- Nothing the owner uses today is lost: Redo a step, Scenes, Speed, Face style, Pixar/stick cutaways, own clips, PDF guide, YouTube posting, trial reels, render-on and account picker are all still reachable.
- A finished, unposted reel always appears under Needs you on Today and Reels until it's posted, scheduled or dismissed.
- Customer logins never see owner controls.
- Works at 360–430 px wide, with tap targets of at least 48 px and visible focus styles, on iPhone Safari (installed to Home Screen) and Android Chrome.
- Success measures to track with the Phase 0 log:
  - finished reels that get posted: 61% → 90% or more;
  - taps from open to "Make my reel": 2;
  - new accounts that make a first reel in their first session.

## 6. Notes for the builder

- `src/phone/PhoneApp.tsx` owns routing (`parseRoute`, hash routes) and the tab bar. Add routes there: `script-<id>`, `plan` (no account means the current one), plus sheets as local state.
- `src/stick/StickStudio.tsx` is large (about 800 lines). Port its flow logic (the `flow` state, `api.writeScript`, `api.narrate`, `api.startHybrid`) into smaller components rather than embedding the whole studio.
- The covers in `mockups/assets/` are real customer reel covers from Ananthu's account. Use them only as mockup placeholders.
- Screenshot command used for the mockups (from `mockups/`):

  ```bash
  google-chrome --headless=new --no-sandbox --hide-scrollbars --force-device-scale-factor=2 \
    --window-size=390,844 --screenshot=out.png file://$PWD/01-today.html
  ```
