# Build brief: redesign v2, Phase 1 (the kit + the 5 main screens)

> Built by Claude on 2026-12-10 (not Codex). One change from this brief: the switch works for any login that opens `?ui=v2`, because the owner's phone uses a customer login.

The owner approved the redesign in this folder (README, FEATURES, BLOCKS, SCREENS, and `mockups/` with `mockups/assets/blocks.css`). Phase 1 builds the block kit as React components and the new tab screens. They sit behind an **owner-only switch**: customers see no change.

## Hard limits

- Do **not** touch `server/`, `src/stick/`, `src/reel-request.ts`, or anything that decides how a reel is made. This phase is screens only.
- Do **not** run `npm run build`. The live app serves `dist/` from this folder, so a build goes live. Don't restart services. Don't run git commands.
- Old screens keep working exactly as now, for everyone.
- `npm run typecheck` must pass. `npm test` must have no new failures: 5 server tests already fail before this work (auto-reel director rules, photo-first Pooja, BT.709, business-ai prompt, inspiration reels). Ignore those.

## The switch

- `src/phone/PhoneApp.tsx`: `?ui=v2` in the URL stores `localStorage['pr-ui']='v2'`; `?ui=v1` removes it.
- The v2 screens render only when that is set **and** `me.role === 'admin'`. Everyone else gets today's app unchanged.

## Files

| File | What |
|---|---|
| `src/phone/ui/ui.css` | A port of `mockups/assets/blocks.css`. See "CSS port" below |
| `src/phone/ui/icons.tsx` | Line icons as small components (24 viewBox, stroke 1.8, round): home, film, plus, chart, user, doc, image, mic, send, play, check, chevron, close, back, more, bell, camera, upload, sparkle, stick, face, link, warning, info, clock, grip. Plus `IgGlyph` and `YtGlyph` |
| `src/phone/ui/blocks.tsx` | One component per block, rendering the **same markup and classes as the mock-ups**: `TopBar`, `Title`, `ActionBar`, `Button`, `Hero`, `Section`, `List`, `Row`, `Pill`, `Chips`, `Seg`, `Choice`, `Toggle`, `Notice`, `Empty`, `Ring`, `Bar`, `Media`, `TabBar`, `Toast`, `Sheet` (scrim, handle, title, ✕, Escape closes, focus moves into it, body scroll locked), `Confirm`, `Checklist`, `Stat`, `Channel`. Small typed props. Export the `Pill` statuses as a union: `draft \| script \| turn \| making \| ready \| scheduled \| posted \| problem \| tag \| owner` |
| `src/phone/v2/` | The screens: `ShellV2.tsx` (tab bar + routing + Make sheet), `HomeV2.tsx`, `MakeSheet.tsx`, `ReelsV2.tsx`, `PostsV2.tsx`, `MeV2.tsx`, plus small shared helpers (for example `reelStage.ts`) |

## CSS port (`ui.css`)

Start from `mockups/assets/blocks.css`, and keep the numbered block sections.
- Replace `:root` with `.prx`, the new root class.
- Scope the element rules (`*`, `body`, headings, `button`, `a`, `img`, `svg`, …) under `.prx`.
- Copy the resets `src/phone/phone.css` uses for `.pr`, so the old editor's global dark styles can't leak in.
- Drop:
  - the `@font-face` (the app already loads Plus Jakarta Sans in `index.html`)
  - the mock-only rules: `.ui-body`, `.ui-phone`, `.ui-statusbar`, `.ui-home-indicator`, the fake home-indicator `::after`
  - the catalogue rules (`ui-catalogue*`, `ui-specimen`, `ui-example`, `ui-frames`, `ui-swatches`, `ui-tokens`, `ui-type`)
  - the mock `.ui-page` height
- Add an "App frame" section at the end:
  - The page scrolls normally, with `max-width: 560px; margin: 0 auto`.
  - Tab bar, action bar, scrim, sheet and toast become `position: fixed`, centred and at most 560 px wide.
  - Add `env(safe-area-inset-bottom)` to the tab bar and action bar bottom padding, and `env(safe-area-inset-top)` above the top bar.
  - Page bottom padding clears the fixed bars.

## Screens (match the mock-ups; read `SCREENS.md` for B1, A6, B2, B5, E1, E2, E3, E4)

**Tab bar** (`ShellV2`): Home · Reels · ⊕ Make · Posts · Me.
- Reels shows a badge with the "needs you" count. Make opens the Make sheet.
- Old routes (`#reel-…`, `#cover-…`, `#plan-…`, `#record`, `#new`, `#accounts`) still render the old screens inside the shell, with the new tab bar.

**HomeV2 (B1; A6 for an account with zero reels).** Reuse the data `HomePage` in `PhoneApp.tsx` loads today: `api.studio().faceVoiceAccounts`, `api.contentPlan(id)`, `api.readyScripts()`, `api.listProjects()`, `api.ideas()`, credits.
- **Top bar:**
  - Owner: account button (avatar + name ▾) opens the **B5 account sheet**. The list is `me.workspaces`; the choice is kept in localStorage `pr-account`, and the default is the first face + voice account. It picks which plan and next topic Home shows.
  - Right side: the reels-left ring.
- **Hero:** the next `todo` plan item of the chosen account. Meta: "Your face + voice · <seconds> s".
  - **Write it** must do exactly what `TopicCard.writeScript()` does today: save the item as `scripting` via `api.updatePlanItem`, then open `/?mode=stick-reel&plan=<account>:<id>`.
  - Links: "Pick another topic" → `#plan-<account>`. "My own idea" → `/?mode=stick-reel&start=myface:<account>`.
  - No plan: show the first idea from `api.ideas()`, with "Record this" → `#record-<id>`.
  - No reels left: disable the button and show the existing "You've made all your reels for this month" line.
- **Needs you** (at most 3 rows; "See all" → Reels):
  - Reels in `review` → `#reel-<id>`, pill `turn` "Your turn".
  - Ready scripts → `/?mode=stick-reel&ready=<id>`, pill `script`.
  - Completed reels with no `postedAt`: cover thumb, pill `ready`, small "Post" → `#reel-<id>`.
  - Failed reels → pill `problem`.
- **Making now:** running reels → `#reel-<id>`. Stick reels go to `/?mode=stick-reel&project=<id>`, as today.
- **This week:** the mini stat from `api.social()` (posted, scheduled, views and change). Hide it when posting isn't configured.

**MakeSheet (B2).** Each row does what the matching Home card does today:
- **Write it with AI** (face accounts only) → `/?mode=stick-reel&start=myface:<account>`. If there are several face accounts, use the chosen account.
- **Record myself** → `#record`.
- **Upload a video** → the existing upload start (`chooseFiles` inside the tap, then `#new`).
- **Stick-figure reel** (only if `stick`, as today) → `/?mode=stick-reel&start=ai`.
- Section "MORE WAYS": "Talk + your own clips" and "Voice-over + clips", wired exactly like the Home buttons today. Phase 4 merges them; until then they must stay reachable.
- Section "OR START FROM": "Your plan" → `#plan-<account>`, and "A reel you liked" → the "My own idea" route.
- Disable the making rows when no reels are left.

**ReelsV2 (E1).**
- Chips with counts: Needs you · Making · Ready · Drafts · All. The default is Needs you when it isn't empty, else All.
- Rows use `Row` with cover thumbs and the pill set, mapped from `reelBadge()`:
  - `review` → turn
  - running → making (or "In line")
  - completed and not posted → ready, with an inline "Post"
  - posted → posted
  - failed → problem, with an inline "Retry"
  - stopped, or a stick draft → draft
- Taps go where `ReelsPage` sends them today.
- Delete moves to a "⋯" button on each row that opens a `Confirm` sheet with today's wording, then `api.deleteProject`.
- Empty state teaches: "No reels yet", with "Make your first reel" opening the Make sheet.

**PostsV2 (E2, E3).** The same data and actions as `PostsPage`: export its pure helpers (`buckets`, `totals`, `slotLabel`, `firstSlot`, `postedAt`, `failed`) from `PostsPage.tsx` rather than copying them.
- Owner account chip.
- Two channel cards: Connect / Reconnect to see views / Connected.
- YouTube quota line.
- 7 / 30 / All segmented control, and the views card with IG + YT bars and the three stats.
- Failed posts as error notices with Retry, using today's `retry()`, with a `Confirm` sheet instead of `window.confirm`.
- Up next.
- Posted, with All / Instagram / YouTube / Failed chips. Rows open `#reel-<id>`.
- Posting not configured: today's message. Nothing connected: the E3 empty state.

**MeV2 (E4).**
- Profile header.
- Connected: Instagram and YouTube from `api.social()`, with Connect buttons using `connectInstagram` / `connectYouTube`.
- This month: today's credits maths and the "ask for 5 more" hint.
- Your look: opens a sheet with today's `LookPreview`.
- Your plan: `#plan-<account>`, when there is one.
- Notifications: a toggle with today's `pushState` / `turnOnPush` / `turnOffPush` logic, including the iPhone "Add to Home Screen", blocked and unsupported texts.
- Help & WhatsApp support: use the existing support link if the code has one; otherwise leave the row out.
- **Owner** section: "Open owner console" → `/?view=console#overview`, "Customer accounts" → `#accounts`, "Engine settings and full editor" → `/?advanced=1`.
- Log out: today's code.
- Leave out "Reel defaults" (Phase 2).

## Check your work

1. `npm run typecheck` and `npm test` (see above).
2. Start a dev server **on port 5199** with `npx vite --port 5199 --strictPort`, in the background. Requests from localhost count as the owner, with real data. **Look only: don't press buttons that change anything.**
3. Screenshot with `node docs/redesign-2026-12/v2/tools/shot.mjs /tmp/p1 1 'http://localhost:5199/?phone=1&ui=v2#home@home' 'http://localhost:5199/?phone=1&ui=v2#reels@reels' 'http://localhost:5199/?phone=1&ui=v2#posts@posts' 'http://localhost:5199/?phone=1&ui=v2#profile@me'`.
   - Make sure the `ui=v2` switch is stored before the shots.
   - For the Make sheet and the account sheet, it's fine to add a dev-only hash such as `#home-make` that opens the sheet.
4. Compare with `docs/redesign-2026-12/v2/screens/png/{b1-home,b2-make-sheet,e1-reels,e2-posts,e4-me}.png` and fix differences.
5. Without the switch (`?ui=v1`), the old app must look exactly as before.
6. Stop the dev server when done.

Reply with:
- the files you added and changed
- anything you couldn't wire, and why
- the screenshot paths
