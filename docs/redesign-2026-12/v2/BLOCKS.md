# PractiReel UI blocks (redesign v2)

Every screen is put together from the blocks below and nothing else. A new screen should need no new CSS: pick a frame, stack blocks, write the words.

- In the mock-ups, the blocks are CSS classes in `mockups/assets/blocks.css`, all starting with `ui-`. The catalogue page `mockups/00-blocks.html` shows every block and its states.
- In the app, each block becomes one React component in `src/phone/ui/` with the same name (`ui-row` → `<Row>`).

## 0. Tokens

| Token | Value |
|---|---|
| Font | Plus Jakarta Sans (the app's font), then Noto Sans Malayalam for Malayalam, then system-ui |
| Type sizes | 28 h1 · 22 h2 · 18 title · 16 body (inputs never below 16, so iPhone doesn't zoom) · 14 sub · 12 caption/label |
| Colours | bg `#F5F7F6` · card `#FFFFFF` · sunk `#EBF0EF` · line `#D6E0DE` · ink `#0F2A2E` · muted `#5B7175` |
| Primary | teal `#0E8A7D` · teal-dark `#0B7267` · teal-soft `#D6F2EE` |
| Status colours | amber `#B4570B`/`#FDEBD8` · red `#D92D20`/`#FDE4E1` · green `#127A3E`/`#DDF3E4` · indigo `#3730A3`/`#E0E7FF` · blue `#1D5FD0`/`#DCE8FB` |
| Spacing | 4 · 8 · 12 · 16 · 24 · 32. Page side padding 16. Gap between blocks 16 |
| Radius | 12 controls · 16 cards · 24 sheets · full for pills and round buttons |
| Tap targets | 48 px minimum. Primary button 52 px tall |
| Icons | Inline SVG line icons, 24 grid, stroke 1.8, round caps. 20 px in rows, 24 px in the tab bar |

## 1. Frames (every screen is one of these)

| Frame | Used for | Anatomy (top to bottom) |
|---|---|---|
| **Tab page** | Home, Reels, Posts, Me | Top bar → blocks → tab bar |
| **Step page** | Every step of making a reel, and settings pages | Top bar (‹ back or ✕) → step bar (reel flows only) → title → blocks → action bar. No tab bar |
| **Sheet** | Short tasks that keep their context: Make a reel, Post, Fix, Reel settings, choices, confirms | Dimmed screen behind → sheet (handle, title, ✕) → blocks → action bar |

## 2. Blocks

| # | Block | Class | What it is | Variants / states |
|---|---|---|---|---|
| 1 | Top bar | `ui-topbar` | 52 px. Left: back link ("‹ Reels"), close ✕, brand, or account button (avatar + name ▾). Right: one icon button or pill | back · close · brand · account |
| 2 | Step bar | `ui-steps` | Four labelled steps, the same in every reel flow: **Start · Check · Make · Post** | done ✓ · current · to do |
| 3 | Title | `ui-title` | h1 plus one line telling the user what to do here | with or without help line |
| 4 | Action bar | `ui-actionbar` | Sticky bottom. A hint line saying what happens next ("About 10 minutes. We'll tell you."), **one** primary button, and an optional secondary | 1 button · button + text link · button + two half buttons |
| 5 | Button | `ui-btn` | `primary` (teal filled; one per screen) · `secondary` (white, outlined) · `quiet` (teal text) · `danger` (red text; red filled only inside a Confirm sheet) | `small` · `block` · with icon · disabled · loading |
| 6 | Hero card | `ui-hero` | Eyebrow label, 2–3 line headline, meta line, primary button, links under it | default · "first reel" |
| 7 | Section | `ui-section` | Uppercase label and optional "See all ›", then a list card or other blocks | — |
| 8 | List row | `ui-row` | **The universal row.** Leading (9:16 cover thumb, icon tile, or avatar), title (1–2 lines), sub line, optional pill; trailing (chevron, small button, toggle, value, or ⋯) | reel · topic · setting (`is-setting`: value + ›) · toggle · action · danger |
| 9 | Status pill | `ui-pill` | One fixed set, used everywhere | `draft` grey · `script` indigo "Script to check" · `turn` indigo "Your turn" · `making` amber + spinner · `ready` teal "Ready to post" · `scheduled` blue · `posted` green ✓ · `problem` red. Plus `tag` (teal outline: "Next", "Most used") and `owner` (grey "Owner") |
| 10 | Chips | `ui-chips` | Horizontal single-select filters or short choices | on · with count · with icon · scrolls sideways |
| 11 | Segmented | `ui-seg` | 2–3 views of the same thing (7 days / 30 days / All time) | — |
| 12 | Choice cards | `ui-choice` | Big radio cards: icon or mini diagram, title, one-line description, optional tag | selected (teal ring + ✓) · `multi` (checkbox, used for Instagram/YouTube) · disabled with reason |
| 13 | Toggle | `ui-toggle` | Switch, always inside a row | on · off · disabled |
| 14 | Field | `ui-field` | Label, input or textarea, help or error line | focus · error |
| 15 | Ask box | `ui-ask` | **Every "tell the AI" input**: textarea, mic button, send button. Used for script changes, fixes, director notes, cover requests and plan corrections | empty · typed · recording (red dot, timer, Stop) · sending |
| 16 | Progress | `ui-progress` | Vertical stages with a state circle, title and detail; timer pill | done ✓ · running (spinner) · to do · failed ! |
| 17 | Media | `ui-media` | 9:16 frame for a reel or cover: image, play button, length badge | L (≈210 px wide) · M · S (row thumb) |
| 18 | Audio | `ui-audio` | Slim player: play, waveform bars, time | playing · paused |
| 19 | Notice | `ui-notice` | Icon, bold first line, text, optional action button | `info` teal · `success` green · `warning` amber · `error` red |
| 20 | Empty state | `ui-empty` | Icon in a circle, title, one line, primary button. Every empty list teaches the next step | — |
| 21 | Results card | `ui-stat` | Big number with ▲/▼ change, stacked bars per day (Instagram + YouTube), legend, three small stats | — |
| 22 | Channel card | `ui-channel` | Platform icon, handle, big number (followers / subscribers), change this week, status | connected · not connected (Connect button) · needs reconnect |
| 23 | Cover strip | `ui-covers` | Row of 9:16 thumbs, selected one ringed, "+ New" tile at the end | — |
| 24 | Script lines | `ui-script` | Numbered lines; the tapped line is editable (teal border, ✕ to delete); "+ Add line"; "≈ 58 s · 6 lines" | editing · speaker pill (duo) |
| 25 | Transcript | `ui-transcript` | Sentences of a recorded talk. Kept: normal. Cut: struck through, muted, "Cut" tag. Tap toggles | kept · cut · flagged (amber underline) |
| 26 | Checklist | `ui-checklist` | Getting-started list: "2 of 4 done" bar, items with a check circle and an action | done · to do |
| 27 | Ring | `ui-ring` | Small progress ring with a number (reels left) | — |
| 28 | Tab bar | `ui-tabbar` | Home · Reels · ⊕ Make · Posts · Me. Make is a raised teal circle | active · badge |
| 29 | Toast | `ui-toast` | Dark pill above the tab bar, with an optional "Undo" | — |
| 30 | Sheet | `ui-sheet` | Scrim, rounded top, handle, title + ✕, body, action bar | — |
| 31 | Confirm | `ui-sheet is-confirm` | Title, plain consequence, danger button, "Keep it" | — |
| 32 | Camera + teleprompter | `ui-camera`, `ui-teleprompter`, `ui-record-button` | Full-screen camera with a dark step bar, a point card ("POINT 1 OF 3 · tap for the next") and the record button | idle · recording |
| 33 | Voice recorder | `ui-recorder` | Big round record button with a pulse ring, a label and a time line (setup voice sample) | idle · recording |

## 3. Rules that keep it robust

1. **One primary button per screen**, always at the bottom in the action bar (or in the hero card on Home).
2. **Every reel flow uses the same step bar** (Start · Check · Make · Post). Only the Start step differs: write, record or upload.
3. **Every option is a setting row plus a choice sheet.** The row shows the current value; tapping opens a sheet with choice cards. Reel settings, Reel defaults, More changes and Post options are all lists of these rows. A new option means one new row, not a new screen.
4. **Every AI input is the same Ask box.** Text and voice always work the same way.
5. **Every status is one of the 8 pills.** The same words and colours show on Home, Reels, Posts and the reel screen.
6. **Every list item is a list row.** Reels, topics, posts, settings, accounts and menu actions use the same row.
7. **No dead ends.** Each empty state has a primary button. Each error says what happened, that nothing was lost or counted, and gives one fix button.
8. **Undo over "Are you sure?"** for things that can be undone (mark posted, skip topic, cancel a schedule). A Confirm sheet only for things that can't (delete, stop a reel).
9. **Ask at the moment of need.** Notifications after the first "Make my reel", Instagram at the first "Post it".
10. **Owner rows** are grouped under an "Owner" label or carry the `owner` pill, so the same screens work for customers with those rows hidden.
