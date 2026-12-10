# PractiReel phone app: redesign v2

**Date:** 2026-12-10
**Status:** mock-ups for the owner to review. Nothing is built yet.
**Replaces:** v1 in `../README.md` (11 screens, staged 2026-12-10). v1 left out the Posts tab, YouTube, first-time setup, record and upload, settings, and the error and empty states, and its screens used one-off styles.

| Path | What it is |
|---|---|
| `FEATURES.md` | Every feature the app has today, and where it lives in v2. Nothing is dropped |
| `BLOCKS.md` | The block kit: tokens, 3 frames, 33 blocks and 10 rules. Every screen uses only these |
| `SCREENS.md` | All 36 screens with their exact words |
| `mockups/` | Static HTML for each screen, plus `assets/blocks.css` (the kit) and `00-blocks.html` (the kit catalogue) |
| `screens/` | Review sheets, one per flow (`00-flow-*.png`); each screen at 2x is in `screens/png/` |
| `tools/shot.mjs` | Screenshots HTML with headless Chrome over DevTools. Use this, not the `google-chrome` wrapper on this server |
| `tools/overview.mjs` | Builds the review sheets |

## 1. What v2 changes

1. **Built from blocks.** 33 blocks (row, pill, setting row, choice cards, Ask box, action bar, sheet, …) make every screen. A new screen or option needs words, not new CSS. In code each block becomes one React component in `src/phone/ui/`.
2. **One recipe for every reel.** All four ways of making a reel go through the same four steps with the same step bar: **Start → Check → Make → Post**. Only the Start step differs.

   | Way | Start | Check | Make | Post |
   |---|---|---|---|---|
   | Write it with AI (your face + voice) | B4 topic | C1 script | C7 | D1 → D2 |
   | Stick-figure reel | B4 topic | C1 script | C7 | D1 → D2 |
   | Record myself | C4 camera | C6 what stays | C7 | D1 → D2 |
   | Upload a video (talking, or voice only) | C5 video + own clips | C6 what stays | C7 | D1 → D2 |

3. **Every option is a setting row and a choice sheet.** The same rows appear in Reel settings (one reel, C2), Reel defaults (all reels, E5) and More changes (finished reel, D8).
4. **A first-time person can do it alone.** Welcome, 3 skippable setup steps (field, voice, photos), a first-reel hero with a checklist on Home, and "how it works" empty states. Permissions are asked when they are needed: notifications after the first Make, Instagram at the first Post.
5. **Posting is complete.** It covers Instagram and YouTube, the best time, trial reels, YouTube title and privacy, connect, scheduled status, cancel and retry. Then "Make the next reel".
6. **Posts tab kept**, with followers, views, an up-next list, a posted list and failed posts with Retry.

## 2. Navigation

```
Tab bar:  Home   Reels   (⊕ Make)   Posts   Me
           │       │         │         │      └─ Me: connected accounts, this month, Reel defaults, look, plan, notifications, help, Owner
           │       │         │         └─ Posts: channels, views, up next, posted, failures
           │       │         └─ Make sheet: Write with AI · Record · Upload · Stick figure · from plan · from a link
           │       └─ Reels: Needs you · Making · Ready · Drafts · All  (inline Post / Check)
           └─ Home: next topic (hero) · Needs you · Making now · This week

Reel flow (no tab bar):  Start ─► Check ─► Make ─► Post
                          B4/C4/C5   C1/C6     C7      D1 ─► D2 sheet ─► D5 All set ─► "Make the next reel"
                                       │                │
                                 C2 Reel settings   D6 Fix ─► D7 plan
                                 C3 one choice      D8 More changes ─► D9 Scenes · D10 Cover · D11 PDF guide
```

- **Reels vs Posts.** Reels is the workshop: scripts, drafts, making and ready reels. Posts is what's out in the world: scheduled and posted, with numbers. Once a reel is scheduled it shows in Posts; Reels → All still lists it.
- **Back.** Top-left always goes one level up. ✕ on a flow keeps a draft, which shows under Reels → Drafts and Needs you.
- **Owner.** Owner-only rows carry an "Owner" tag (B5, C2, D8, D10, E2, E4, E5). Customers get the same screens without them.

## 3. UX practices applied

1. **One primary button per screen**, at the bottom where the thumb is. Each says what happens next ("Make my reel", "Schedule for 7:00 pm").
2. **A hint line over the primary button** says what happens and how long it takes ("About 10 minutes. We'll tell you.").
3. **Defaults from real use.** Face + voice, PDF guide auto, stick scenes 3, mostly full-screen pictures, and the suggested time slot. The main path needs no choices.
4. **Progressive disclosure.** Settings sit behind one "Reel settings" row; advanced fixes behind "More changes".
5. **Status is always visible**, with the same 8 pills everywhere. Needs you collects everything waiting on the user, including finished reels that haven't been posted.
6. **No dead ends.** Each empty state teaches the next step with a button. Each error says nothing was lost or counted, and offers Try again.
7. **Undo over confirm** for reversible actions. Confirm sheets only for delete and stop.
8. **Ask at the moment of need** (notifications, Instagram, photos).
9. **Close the loop.** After posting, the app offers the next reel from the plan.
10. **Accessible.** 48 px tap targets, 16 px input text (no iPhone zoom), labelled icon buttons, visible focus, contrast-checked colours, plain words with no jargon.

## 4. Screens

See `screens/00-flow-1-first-time.png` … `00-flow-6-tabs.png`, and `screens/00-blocks.png` for the kit.

| Group | Screens |
|---|---|
| A · First time | A1 Log in · A2 Welcome · A3 Field · A4 Voice · A5 Photos · A6 Home (first reel) |
| B · Home & start | B1 Home · B2 Make sheet · B3 Plan · B4 Start · B5 Switch account |
| C · Check & make | C1 Script · C2 Reel settings · C3 One choice · C4 Record · C5 Upload · C6 Check what stays · C7 Making · C8 Notifications · C9 Stopped |
| D · Ready & post | D1 Ready · D2 Post it · D3 More options · D4 Connect · D5 All set · D6 Fix · D7 Fix plan · D8 More changes · D9 Scenes · D10 Cover · D11 PDF guide |
| E · Tabs | E1 Reels · E2 Posts · E3 Posts (first time) · E4 Me · E5 Reel defaults |

## 5. Build plan (after approval)

Each phase ships on its own, with `npm run typecheck` and `npm test` green.

| Phase | Work |
|---|---|
| **1. The kit** | `src/phone/ui/`: one component per block, styles from `mockups/assets/blocks.css` moved into `src/phone/phone.css`. Rebuild Home (B1), the Make sheet (B2), Reels (E1), Posts (E2) and Me (E4) with it. Plus a small event log (`screen_view`, `primary_tap`, `drop_off`) to measure the flow |
| **2. One reel flow** | The Step page frame and step bar. Port Stick Studio's write, script and voice steps into B4/C1/C7 (no page reloads). Reel settings sheet (C2/C3) from one list of setting rows, shared with E5. Making (C7) with voice preview, Stopped (C9) |
| **3. Posting** | Ready (D1), Post sheet (D2–D4), All set (D5), best-time slot. Fix (D6/D7), More changes (D8), Scenes (D9), Cover (D10), PDF guide (D11) |
| **4. Record and upload** | C4/C5/C6 on the same frame. Talk + clips and Voice-over + clips merge into Upload ("What's in it?") |
| **5. First time** | A1–A6 and E3. The voice sample and photos need small server endpoints (today the owner sets these up in Console → Brand setup) |

## 6. Decisions for the owner

1. The tab bar becomes **Home · Reels · ⊕ Make · Posts · Me** (Ideas folds into Plan).
2. The separate **voice approval stop is removed**. The voice plays on the Making screen with "Redo voice".
3. **Self-serve setup in the app** (field, voice sample, photos), so a new customer can start without the Console.
4. The **suggested posting time** is the account's usual hour from past posts, else 7:00 pm.
