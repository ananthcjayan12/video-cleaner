# PractiReel feature map (redesign v2, 2026-12-10)

Every feature the app has today, and where it lives in the new design. Nothing is removed; some things move one level deeper.

**Who** column:
- **All**: every login.
- **Opt-in**: a customer gets it only when the owner turns it on for their account.
- **Owner**: `me.role === 'admin'` only. In the mock-ups, owner-only things carry a small grey "Owner" tag.

Screen codes (A1, B4, …) match the files in `mockups/` and the list in `README.md`.

## 1. Navigation

| Today | New |
|---|---|
| 5 tabs: Home · Ideas · My reels · Posts · Profile | **5 slots: Home · Reels · ⊕ Make · Posts · Me.** "Make" opens the *Make a reel* sheet (B2) |
| Stick Studio is a separate page (`/?mode=stick-reel`, full reload, no tab bar) | Every step is a screen inside the one app. Flows use the same **Step page** with the step bar **Start → Check → Make → Post** |
| Ideas tab | Merged into **Plan** (B3). With no content plan, the ideas *are* the plan list |
| Owner controls mixed into customer screens | Owner rows are grouped and tagged "Owner"; customers never see them |

## 2. Getting started (new)

| Feature | Who | New place |
|---|---|---|
| Log in (username + password) | All | A1 Login, with "Forgot password? WhatsApp us" |
| What the app does | All | A2 Welcome: 3 lines and "Set up in 2 minutes" |
| Your field and language (niche, Malayalam/English) | All | A3 Setup 1/3 (today: set by the owner in Console → Brand setup) |
| Voice clone sample | All | A4 Setup 2/3: read a 20-second text. Skip → you record videos yourself |
| Face photos (talking face, covers) | All | A5 Setup 3/3: 3 photos. Skip allowed |
| Brand look (logo, colours) | Owner (Console) | Stays in Console → Brand setup. Me → Your look shows it |
| First reel | All | A6 Home for a new account: getting-started checklist and "Make your first reel" |
| Connect Instagram / YouTube | All | Asked when first needed: in the Post sheet (D4). Also Me → Connected, and Posts (E4) |
| Notifications permission | All | Asked in context after the first "Make my reel" (C8). Also Me → Notifications |

## 3. Choosing what to make

| Feature | Who | Today | New place |
|---|---|---|---|
| Content plan: topics with hook, series, tool, example, show, say, its script | Accounts with a plan | `#plan-<account>` | B3 Plan. Topic row expands in place |
| Plan filters (All / To do / In progress / Posted) | Same | Chips | B3 chips: To do · In progress · Posted · All |
| Plan item: video type, length, corrections | Same | Inside the topic card | B3 expanded topic: "Adjust" opens **Reel settings** (C2) with the type and length rows, plus the corrections box |
| Mark posted / Skip / Back to to-do / Open its reel | Same | Chips | B3 expanded topic: "⋯" menu |
| Strategy, series and tools, script rules | Same | Top of plan page | B3: "About this plan" row at the bottom |
| This week's ideas (by niche) | All | Home + Ideas tab | B3 when there's no plan. A6 suggests the first one |
| Next topic | All | Home card | B1 Home hero "Next up" |
| Ready scripts | All | Home cards | B1 Needs you: "Script to check" row → C1 |
| Draft (unfinished studio session) | All | Studio home | Reels → Needs you: "Draft" row. ✕ on any step saves the draft |
| Own idea (type it) | All | Studio Write | B4 Start: "Type an idea" + mic |
| From a link (Instagram/YouTube reel) + upload-the-video fallback | All | Studio Write, link mode | B4 Start: "Paste a link" tab; the fallback is a text link under the box |
| Length 30/45/60/90 s | All | Studio Write | B4 Start: length chips |
| Solo / Comedy duo / Clinic cinema (stick reels) | Owner + accounts with cinema cast | Studio Write chips | B4 Start, stick reels only: "Who acts it out" row |

## 4. The four ways to make a reel

All four use the same step bar: **Start → Check → Make → Post**.

| Way | Who | Today | New Start step | New Check step |
|---|---|---|---|---|
| **Write it with AI** (your face + your voice; 93% of reels) | Accounts with face + voice | Studio, `start=myface` | B4 Start (topic) | C1 Check script |
| **Record myself** (teleprompter) | All | `#record` | C4 Record | C6 Check what stays |
| **Upload a video** (talking video, or voice-over only) | All | Home: Upload / Talk + your own clips / Voice-over + clips | C5 Upload: "What's in it? Me talking / Only my voice", own clips optional | C6 Check what stays |
| **Stick-figure reel** (no camera, AI voice) | Opt-in (`stickReels`) | Studio, `start=ai` | B4 Start | C1 Check script |
| "<Name> AI avatar" (face, no cloned voice) | Owner | Studio card | Same as Write it with AI; voice row says "AI voice" | C1 |
| Use my recording (stick reel from my audio) | Opt-in | Studio home | Upload, "Only my voice" + Stick style | C6 |

## 5. Reel settings (one sheet, same rows everywhere)

Shown on every Check step as one summary row, "Reel settings: Your face 4× · 3 stick scenes · PDF guide". The same rows set the defaults in Me → Reel defaults (E5).

| Setting row | Choices | Who | Today |
|---|---|---|---|
| Video type | From the plan (Story, Screen demo, …) | Plan accounts | Plan topic card |
| Length | Auto · 30 · 45 · 60 · 90 s | All | Studio / NewReel / plan |
| Edit style (recorded videos) | Face + pictures · Talking video with pictures | All | NewReel "Edit style" |
| Your talking face | None · 2 · 3 · 4 · 6 short times | Face accounts | Studio Voice step |
| Each face moment | Shortest 1.2–2 s · Short 1.5–2.6 s | Face accounts | Studio Voice step |
| How much of you (recorded videos) | Less ~30% · Half ~50% · More ~65% · Only pictures | All | FaceStyle |
| Stick-figure scenes | None · 1 · 2 · 3 · 5 | Opt-in | Studio / NewReel |
| How the pictures show | Mostly full screen · Half and half · Mostly cards | All | FaceStyle `CardMixField` |
| Blurred face behind picture cards | On · Off | Face accounts | Studio |
| Pictures | On · Off | All | Studio |
| Cartoon clips (Pixar) | Off · ~30% · ~50% | Owner | NewReel |
| How much B-roll (slider) | Usual … more | Owner | BrollShare |
| PDF guide | Auto · Make it · No PDF | All | Studio / NewReel |
| Your own clips & photos | Add, with a "where to show it" note, reorder | All | Studio / NewReel |
| Notes for the editor ("Tell the director") | Text or voice note, optional screenshots | All | DirectorNotes |
| Voice | My voice · AI voice (pick, hear, speed) | All | Studio Script / Settings |
| Account | Pick account | Owner | NewReel "For account" |
| Make it on (render computer) | Pick computer | Owner | NewReel "Render on" |

## 6. Check step

| Feature | Who | New place |
|---|---|---|
| Edit script lines, delete, add a line, title, ≈ seconds | All | C1 Check script |
| Duo speaker switch per line | Owner | C1: speaker pill on each line (duo scripts only) |
| Rewrite with changes (text or voice) | All | C1 "Tell AI what to change" box (the same Ask box everywhere) |
| Voice approval step | All | **Removed as a stop.** The voice plays on C7 Making as soon as it's ready, with "Sounds wrong? Redo voice" |
| Check what stays: keep/cut sentences, by word, recorded → reel length | All | C6 |
| Health-claim warnings ("Remove that sentence / Keep it") | All | C6 warning notices |
| Redo the cut with notes | All | C6 Ask box ("Cut it again with my note") |
| Clip order (↑ ↓) | All | C5 Upload: own clips rows with drag handle |

## 7. Making

| Feature | Who | New place |
|---|---|---|
| Stage progress (12 stages) | All | C7: 3 user stages (Your voice · Pictures & scenes · Finishing) with detail ("4 of 7 pictures") |
| Timer, queue position ("2 ahead"), resumed note | All | C7 pill and notice |
| Voice preview | All | C7 "Your voice is ready" player |
| Stop this reel | All | C7 text link → Confirm sheet |
| Failed: friendly error, try again, no reel counted | All | C9 |
| Cost line | Owner | C7/D8, tagged Owner |
| Stick reel progress (plan, set & photos, drawing %) | Opt-in | Same C7 layout, stick stage names |

## 8. Finished reel

| Feature | Who | New place |
|---|---|---|
| Watch the reel | All | D1 Ready |
| Save video (iPhone share sheet) | All | D1 "Save to phone" |
| **Post it** (Instagram, YouTube or both) | All | D1 primary → D2 Post sheet |
| Cover: choose frame, 3 lines + label, save cover image | All | D2 cover strip; "Edit cover" → D10 |
| Ask AI for a new cover + caption | All | D10 Ask box |
| Face cover by ChatGPT (side face / picture + face) | Owner | D10, Owner section |
| Stick thumbnail (headline options, side icons, new thumbnail) | Opt-in | D10 "Thumbnail" variant: same layout, headline chips |
| Post caption + hashtags edit, copy caption | All | D2 caption "Edit" |
| PDF guide: share, open, copy DM link, comment word, upload your own | All | D1 row → D11 PDF guide sheet |
| Speed 1x … 1.2x | Owner + `redoSteps` | D8 More changes → Speed |
| Edit again as face + pictures (FaceStyle) | All (recorded reels) | D8 → "Picture style" |
| Tell us what to change (AI plan → apply) | Opt-in (`redoSteps`) | D6 Fix sheet → D7 Fix plan |
| Quick fixes (pictures, cover, shorter, voice, captions, music) | Same | D6 grid |
| Redo scenes (new picture / animation / picture only / remove / put back) | Same | D9 Scenes |
| Redo a step (12 steps) | Same | D8 → "Redo a step" |
| Edit stick scenes & look (cards, poses, music, caption spelling) | Opt-in | D8 → "Scenes & look" (stick reels) |
| I've posted it / Undo | All | D1 "⋯" menu → "I posted it myself" (with Undo toast) |
| Delete reel | All | D8 bottom → Confirm sheet; Reels row "⋯" |
| Sound credits (stick) | Opt-in | D8 row |

## 9. Posting

| Feature | Who | New place |
|---|---|---|
| Where: Instagram, YouTube, both | All | D2 platform toggles |
| When: Now · best time · pick a time | All | D2 chips (default: suggested slot ★) |
| Trial reel (2 kinds) | All | D3 More options: "Who sees it first" |
| YouTube title, who can watch | All | D3 More options |
| YouTube daily limit | All | D3 notice "YouTube today: 5 uploads left" |
| Connect Instagram / YouTube | All | D4 (in the sheet, when not connected) |
| Status per platform, cancel schedule, retry | All | D5 Ready → Scheduled/Posted state |
| After posting: next step | All | D5 "Make the next reel" |

## 10. Tabs

| Feature | Who | New place |
|---|---|---|
| Reels list, filters, delete | All | E1 Reels: Needs you · Making · Ready · Drafts · All. Inline Post / Check / Retry |
| Posts: account picker | Owner | E2 account chip |
| Instagram followers (+ this week), YouTube subscribers | All | E2 channel cards |
| Reconnect to see views | All | E2 warning notice |
| Views per day (IG + YT), vs before, 7/30/all | All | E2 results card |
| Posted · Scheduled · Likes counts | All | E2 results card |
| Failed posts + Retry | All | E2 error notice |
| Up next (scheduled) | All | E2 "Up next" |
| Posted list with numbers, filter All/IG/YT/Failed | All | E2 "Posted" |
| Not connected yet | All | E3 Posts, first time |
| Profile, logged in as | All | E4 Me |
| Plan usage, renew date, ask for 5 more | All | E4 "This month" |
| Your look | All | E4 row |
| Notifications (incl. iPhone "Add to Home Screen" help, blocked, unsupported) | All | E4 toggle row; help as a sheet |
| Reel defaults: voice, speed, language, field, length, ending line, notes, new-reel look | All (owner sees engine rows) | E5 Reel defaults |
| Owner console, customer accounts, engine settings & full editor | Owner | E4 "Owner" section |
| Log out | All | E4 |
| Switch account (owner makes reels for several accounts) | Owner | B5 Account sheet, from the name at the top of Home and Posts |

## 11. Desktop only (unchanged)

These stay in the desktop Console and the advanced editor. The phone app only links to them, from the Owner rows.

- Console: Overview, Customers (overview, reels, 8-step brand setup, logins), Reels table and costs, Niche packs/Looks, Free guides, Pipelines (AI map), AI engines, Computers.
- Advanced editor (`?advanced=1`): upload/relink, transcript clean, B-roll plan and assets, live editor, thumbnail, export.
