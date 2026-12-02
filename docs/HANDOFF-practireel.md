# PractiReel handoff (26 Nov 2026)

Read this first when continuing work on PractiReel in a new session.

## What it is

PractiReel turns a practitioner talking to their phone into a finished Instagram reel. It is sold to clinics and other practices (launch fields: dental, physiotherapy, nutrition, optometry).

- **The practitioner (customer)** uses the phone app:
  - record with a teleprompter, or upload a video;
  - check what stays (with a warning on risky claims);
  - get a finished reel with a cover and post caption;
  - save it, then mark it as posted.
- **The owner** (you) uses:
  - the **owner console** to manage customers, credits, engines and costs;
  - the same phone app for your own reels.
- **Business model:** about 10 reels a month per customer as credits, with "Add 5 reels" for one month only. FlossPost may bundle it (₹5,000 for 10 reels + 10 posts + 10 carousels; posts and carousels come via WhatsApp). The reel maker stays a separate app for all fields.

## Where things are

| What | Where |
|---|---|
| Repo | `~/video-cleaner` (branch `v.004-upgrades`; `main` is kept the same) |
| Live app | https://editor.srshti.co.in (Cloudflare tunnel to 127.0.0.1:3001) |
| Service | `systemctl --user restart video-cleaner` (systemd user service; runs `dist-server/index.js`) |
| Projects / reels | `~/VideoCleaner/projects/<id>/` (`auto/job.json`, `exports/`, `usage.jsonl`) |
| Accounts | `~/.video-cleaner/workspaces.json` (mode 600), `push.json`, `vapid.json` |
| Design mockups | `~/video-cleaner-media/ui-redesign/rc-01…rc-07*.png` |
| Media (never in the repo) | `~/video-cleaner-media/` |

**Build and deploy:**
1. `npm run build` (Vite + `tsc -p tsconfig.server.json`).
2. Check that no reel is running: every `~/VideoCleaner/projects/*/auto/job.json` should have a `state` other than `running` or `review`.
3. Restart the service.

**Tests:** `npm test`. Expected: all pass except the motion-overlay test ("rendered motion overlay composites…"), which was already failing.

## Stack

- **App:**
  - Express 5 + TypeScript server (`server/`).
  - React 19 + Vite (`src/`).
  - Remotion for captions and covers (`remotion/captions/`).
  - Python helpers run with `python3 -I`: `server/auto_edit.py` (cut and grade), `server/auto_composite.py` (B-roll, glass captions, final encode).
  - FFmpeg.
- **Engines per account** (`server/usage.ts`, `server/workspaces.ts`):
  - **in-house:** your subscriptions (Claude/Codex CLI, ChatGPT in Chrome for pictures).
  - **api:** customers (Claude API `claude-opus-5-5` + Gemini).
  - A guard refuses subscription engines for API accounts.
- **Costs:** `usage.jsonl` per project, recording `costUsd` (actually paid) and `apiUsd` (the paid-API equivalent).
- **Logins:**
  - Owner: `auth.json` or a local request.
  - Customers: member logins (scrypt; sessions signed per member).
  - Customers can only use the routes listed in `memberRoute()` in `server/workspaces.ts`, and only their own reels (404 otherwise).

## Built in this round (newest first, all pushed)

| Commit | What |
|---|---|
| `30e7679` | **Rendering about 3x faster.**<br>- Intel Quick Sync (VAAPI, `/dev/dri/renderD128`) encodes and decodes in `auto_edit.py` and `auto_composite.py`, falling back to x264 superfast; `VIDEO_CLEANER_NO_HW_ENCODE=1` forces the CPU.<br>- The phone preview is made in the same pass as the final reel.<br>- `colorVideoFilter` skips a do-nothing float colour conversion for BT.709 SDR footage.<br>- 81 s reel: cutting 312 s → 119 s, final render + preview ~237 s → ~101 s. |
| `187cc1d` | **Captions about 5x faster.**<br>- `captionStates()` in `server/captions.ts` finds the distinct Glass Card looks.<br>- The `GlassCardStates` composition renders each look once as a PNG; the caption layer is an FFmpeg concat `.txt` list (no VP9 encode).<br>- 296 s → 52 s. |
| `50ffed5` | **Owner console** (`src/console/Console.tsx`, `console.css`), on desktop and phone (bottom tabs, tables shown as cards). Routes: `#overview`, `#customers`, `#customer-<id>`, `#reels`, `#packs`, `#engines`. |
| `207e900` | **Phone preview and cover editing.**<br>- 720p phone preview copy of each reel.<br>- Cover editor shows a live draft and renders once, on Save.<br>- A Chrome instance is kept warm for cover renders. |
| `3eb0210` | **Niche packs** (`server/niche-packs.ts`): font, colours, B-roll art direction, caption-writer notes, hashtag hints and risky words per field. |
| `b070e52` | **Phone app** (`src/phone/*`), accounts and engines, Claude API provider, ideas, claims check, Web Push, PWA, resume after restart, render queue. |

### Owner console details

- **Server endpoints:**
  - `GET /api/admin/console`: all data in one read.
  - `POST /api/admin/workspaces/:id/extra-reels`: extra reels for this month only (`workspace.extraReels`, `limitThisMonth()`).
  - `POST /api/admin/workspaces/:id/nudge`: push reminder with this week's idea.
  - `POST /api/admin/engines/test`: free key check (lists models only).
- **Which view the owner sees:**
  - `?view=console` / `?view=phone` sets the view and saves it in localStorage (`practireel:view`).
  - With nothing saved: the console on screens 900 px or wider, the phone app below that.
  - `?phone=1` shows the phone app for one visit (used by reel links in the console).
- **Needs attention** lists: missing API key, failed reels, reels waiting for review over 6 h, limit reached ("Add 5 reels"), quiet 9+ days ("Send a reminder"), customer with no login.
- **Chart:** one bar per reel (paid-API cost), with a dashed ₹150 target line and a table view.

### Niche packs

| Field | Font | Notes |
|---|---|---|
| Dental | Plus Jakarta Sans | Keeps the original lime cover (`#D7F25B`) and mint captions (`#7FE3D6`) |
| Physio | Montserrat | Blue `#3F5BD8`; light shade `#A9B8FF` on dark cards |
| Nutrition | Poppins | Saffron `#F4A93B` |
| Optometry | Sora | Violet `#9A4FD0`; light shade `#D2A8F5` on dark cards |

- Fonts are bundled in `remotion/captions/public/fonts/`.
- The pack is chosen from `workspace.niche` (`projectPack()` in `server/index.ts`). It drives:
  - caption font and highlight colour;
  - cover font and colours;
  - `artDirection` in the B-roll plan and image prompts;
  - field notes in the package prompt;
  - `findClaims(words, pack.risky)`.

## Not done yet / next steps

1. **First live test of the new rendering.** No new reel has been made start to finish since the speed-ups. Make one and check:
   - time per step (`auto/job.json` `stages[].seconds`);
   - the encoder used (the composite prints `encoder quicksync`);
   - captions, B-roll, cover and preview.
2. **Claude API key:** none is saved yet. The owner adds it in Console → AI engines, then clicks "Check both keys (free)". API customers can't make reels until then.
3. **Test on a real iPhone (never done):**
   - teleprompter recording;
   - Web Push from the home-screen app (Safari → Add to Home Screen, then Profile → notifications);
   - the save buttons;
   - switching between console and app.
4. **A physio, nutrition or optometry reel** on a test account, to check the pictures follow each field's style.
5. **Not built from the mockups:**
   - onboarding (field picker and brand look);
   - "Buy 5 more reels" for customers;
   - team logins with roles;
   - a sound check before upload;
   - billing;
   - "Test with a 10-second clip".
6. **Further speed-ups:** the final render (~70 s of filters) and B-roll push-in clips (~33 s, zoompan from 2x stills). Ideas:
   - layer B-roll only within its own time windows;
   - start the B-roll clips while captions are rendering.

## Gotchas

- `/tmp` is a 3.6 GB tmpfs, so it uses RAM. Keep test videos small and delete them; a full `/tmp` once caused "Disk quota exceeded" and full swap.
- The laptop has 4 cores and 7 GB RAM and gets slow when Claude desktop, ChatGPT and Chrome are all open.
- Don't use `ulimit -v 4000000` around FFmpeg with VAAPI: it reserves lots of virtual memory and fails (exit 244) even though real use is ~1.5 GB.
- A test server must set `VIDEO_CLEANER_NO_RESUME=1`, or it will resume the live app's reels (they share the projects folder). Kill test servers by the PID on their port, never with `pkill -f dist-server`.
- Curl tests over http must send Secure cookies by hand (copy them from the `-D -` headers).
- Claude in Chrome's window here won't resize past 420 px. For desktop checks, use `google-chrome --headless=new --window-size=1440,1200 --screenshot=… "http://localhost:3001/?view=console#overview"` (local requests are admin).
- Global dark styles in `src/styles.css` leak into new UI. The phone app resets them with `.pr :where(button…)` and the console with `.oc :where(…)`. Use the same pattern for new screens.
- FFmpeg reports standard colour range as `tv`, not `limited`.

## Rules (from the user, CLAUDE.md and memory)

- **Secrets and privacy:**
  - Never print keys, `.env`, `planner-key.txt` or passwords. Never repeat the password.
  - Never post to Instagram, YouTube or TikTok.
  - Health content: no promises ("painless", "best", "guaranteed"), no identifiable patients.
- **Git:**
  - Commit only when asked. Commit as `git -c user.name='ananthuuu' -c user.email='ananthcjayan12@gmail.com' commit …`.
  - End messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and the session's `Claude-Session:` line.
  - Push with `git push origin HEAD:main HEAD:v.004-upgrades`.
  - Leave `experiments/` out of commits.
- **Video work:** never load whole videos into memory; stream frames and downscale for checks.
- **Costs:** ask before adding any paid API.
