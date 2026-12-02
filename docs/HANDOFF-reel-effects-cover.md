# Auto reel effects, sound and cover: handoff (28 Nov 2026)

Start a new agent with: **"Read ~/video-cleaner/docs/HANDOFF-reel-effects-cover.md and continue."**

Read `docs/HANDOFF-practireel.md` first for the product, the deploy steps and the standing rules. This file covers only the work of 28 Nov 2026, the auto reel effects, sound and cover.

## State right now

| What | State |
|---|---|
| Repo | `~/video-cleaner`. Pushed to GitHub at `0093434` on both `main` and `v.004-upgrades`. |
| Not committed yet | The **cover work** (list below). The user has not asked to commit it yet. |
| Live app | Already built and restarted with the cover work (port 3001, https://editor.srshti.co.in). |
| Tests | `npm test`: 159 pass, 1 fails. The failure is the old motion-overlay test (hardware encoder), which was failing before. |
| Test reel | IMG_9588, project `9336165e-b2b0-491c-bda8-1b11608cb1b8`, account `smile-craft-pooja`. Reel: `~/VideoCleaner/projects/9336165e-…/exports/20261128-114728-auto-reel.mp4` (62.4 s, no cover yet). |

Uncommitted files (cover work):

- `server/reel-cover.ts` and `server/reel-cover.test.ts` (both new)
- `server/chatgpt-images.ts`, `server/broll.ts`, `server/auto_composite.py`, `server/auto-reel.ts`, `server/index.ts`

`docs/HANDOFF-practireel.md`, this file and `experiments/` are untracked on purpose. Keep `experiments/` out of commits.

## Waiting on the user

1. **Add the cover to IMG_9588.** The user saw the ChatGPT cover and said "looks cool", but has not yet said yes to putting it in the reel. When they do, run:

   ```
   curl -s -X POST http://127.0.0.1:3001/api/projects/9336165e-b2b0-491c-bda8-1b11608cb1b8/auto/effects \
     -H 'Content-Type: application/json' -d '{"replan":false,"cover":true}'
   ```

   - Requests from this computer count as the owner, so no login is needed.
   - It returns 202 and runs in the background. Watch `journalctl --user -u video-cleaner -f` for `[effects 9336165e…]` lines.
   - It makes a new cover in ChatGPT (Claude writes a new headline first), adds it as the last second, re-mixes the sound and replaces the thumbnail.
   - **Not tested end to end yet.** In particular, the composite's cover concat (`auto_composite.py`) has never run on a real reel. After it finishes, check:
     - `ffprobe`: the video and audio are both about 63.4 s;
     - the last frame (`-sseof -0.5`) is the cover;
     - the phone preview also ends on the cover.
2. **Commit and push the cover work** once the user asks (see "Git" below).

## What was built on 28 Nov

### Committed in `0093434`

- **"Make my reel" crash fixed.** The error was "reading 'words'". `hydrateProjects` no longer replaces the live project objects that a running reel is using.
- **Review screen: remove single words** as well as sentences ("Sentences / Single words" chips in `src/phone/ReelScreen.tsx`).
  - `auto_edit.py` treats a cut inside the same clip with a gap under 1.5 s as a *soft cut*: the zoom stays the same and the two shots dissolve for 0.2 s.
  - Every shot is cut to an exact frame count (`-frames:v`), which fixed lip-sync drift.
- **New `motion` stage** (`server/reel-motion.ts`, v2 plan). Runs after `edit`.
  - Claude (planning engine) plans, from the words the speaker actually says:
    - a hook card, myth→fact, counters and checklists;
    - punch boxes and camera kicks;
    - a comment CTA ("comment CLEAN");
    - B-roll transitions: dissolve, slide, zoom, flash, or split screen (at most 2 split screens).
  - `timeTheMotion` keeps graphics off the B-roll pictures and puts the avatar watermark in the gaps.
  - It also picks varied sounds from `assets/motion-sfx/manifest.json`, never the same one twice in a row.
- **Graphics are drawn in each clinic's theme.**
  - Code: `remotion/captions/src/Graphics.tsx` (composition `ReelGraphicsStates`, drawn once per distinct look).
  - Theme loading: `server/brand-theme.ts`.
  - Fonts: Baloo Chettan 2 and Dancing Script, bundled.
- **Sound** (`server/reel-sound.ts`): the voice, a music bed that ducks under the voice, the planned sound effects, then loudness normalisation to −15 LUFS.
- **Captions** are less crowded: at most 4 words or 26 characters per line, and more space between words and lines (`GlassCard.tsx`).
- **Owner routes** for a finished reel:
  - `POST /api/projects/:id/auto/sound` adds music and sound effects.
  - `POST /api/projects/:id/auto/effects` takes `{replan?: boolean (default true), captions?: true, cover?: true}`. It redoes only the final step: the cut and the pictures are kept.

### Not committed: the reel cover, designed by ChatGPT

The user asked for an Instagram cover "like my posts" that sits in the reel so it can be picked when posting. The user's direction: give ChatGPT the clinic's posts and logo as reference images and let ChatGPT design the whole cover. **Do not build our own cover templates or logo cutouts.**

How it works:

1. **References.** Each clinic keeps them in `~/.video-cleaner/brands/<workspaceId>/cover-refs/`:
   - `style.*`: example posts, the main style reference;
   - `posts.*`: more example posts;
   - `logo.*`: the clinic's logo.

   Smile Craft has three files there:
   - `style.jpg`: the two "big question" posts;
   - `posts.jpg`: 6 posts, cut from the user's grid screenshot;
   - `logo.jpg`: the user's logo image.
2. **Headline.** `planCoverText` asks Claude (planning engine) for 2–3 headline lines and a one-sentence picture description.
   - Rules: only what the speaker says; no promises, prices or emoji.
   - The text is saved to `auto/cover-text.json`.
3. **Request.** `coverRequest` copies the references into `<project>/auto/cover-refs/`, because the browser upload tool only accepts files inside the session's folder. It then builds a "designed" ChatGPT request (the exact headline lines, the logo rule, and keeping text inside the 3:4 grid crop).
4. **In the pipeline.** In the `broll-images` stage, when the reel uses ChatGPT for its pictures, the cover goes into the **same ChatGPT chat** as the B-roll pictures (`generateBrollImagesWithChatGpt` options `extra` and `onExtra`). The result is normalised to `auto/cover.png`.
   - With Gemini pictures, no cover is made; the old template thumbnail is used.
   - A clinic without references gets no cover.
5. **Compose.** `composeReel` passes `cover.png` to `auto_composite.py` (arguments 12 and 13).
   - The script concatenates the cover as a 1-second still at the end (`COVER_SECONDS`) and pads the audio.
   - The sound mix runs 1 s longer, so the music fades out under the cover.
   - `job.coverSeconds` records the length. The `/auto/sound` route adds it to the reel length so the cover isn't cut off.
6. **Thumbnail.** In the package step, `renderPackageThumbnail(..., { preferCover: true })` saves the cover as `exports/*-thumbnail.jpg` instead of drawing the Remotion template. When the owner edits the cover text, the old template is still drawn.
7. **Attaching files.** `chatgpt-images.ts` requests now take `references` (files to attach to the same message) and `designed` (text and logo allowed).

Test result:

- ChatGPT made `/tmp/claude-1000/.../scratchpad/cover/cover-try1.png`. The scratchpad may be gone by now.
- Headline: "പല്ല് Clean ചെയ്താൽ / Enamel / പോകുമോ?". The Malayalam was spelled correctly, and the picture was a scaler cleaning tartar.
- Preview page: https://claude.ai/artifact/UTQbngMud2V7GzFPzg9GRe
- The chat took about 2 minutes.

## Voice cleanup: tried and dropped (don't redo without the user)

The user said the narration sounds distorted. What we found:

- **Measurements.** The raw voice never clips. But the room noise is only about 8 dB below the voice. Our chain (`VOICE` in `auto_edit.py`: `afftdn` + compressor + loudnorm) then raises everything by about 13 dB, which gives the watery, robotic sound.
- **ElevenLabs Voice Isolator** (`POST https://api.elevenlabs.io/v1/audio-isolation`, about $0.12 per minute):
  - It removed the noise (floor about −82 dB) and kept sync (4 ms).
  - **The user rejected it.** The person asking questions off-camera came out nasal and unclear, and some of the doctor's words were clipped.
  - A mix of the gentle cleanup for the question and ElevenLabs for the answer was also rejected.
- **Blending the isolated voice with the original** for a lighter effect won't work. The isolator's output does not line up in phase with the original (similarity about 0.2), so a blend would sound hollow.
- **The user's decision:** "leave it, I will try some other way" (likely re-recording). Nothing is in the pipeline.
- **The key** is now saved as `elevenLabsApiKey` in `~/.video-cleaner/config.json`. It was copied from `~/secrets.txt`. **Never print it.**

## Ideas not started

- An owner console screen for each clinic's brand. It would hold:
  - the theme colours and fonts;
  - the avatar image;
  - the cover references.

  Today these are files in `~/.video-cleaner/brands/<workspaceId>/`, set up by hand.
- Text behind the person. This needs person matting; MediaPipe is not installed.
- Harder hit transitions.
- The planned "AFTER CARE PDF" punch box was dropped because it overlapped the comment CTA. Planning could avoid that.

## Gotchas found today

- **Scratch TypeScript scripts** that use top-level `await` must be named `.mts` for `npx tsx`.
- **`@remotion` in scratch scripts:** they can't resolve it. Use `createRequire('/home/ananthu/video-cleaner/package.json')`.
- **Log line `ProtocolError … Page.bringToFront: Target closed`** is harmless: the warm cover browser closing after it's been idle.
- **Whoosh loop in `auto_composite.py`:** when the whoosh argument is `-`, the loop must use `plan['scenes'][:count]`, or the filter graph fails.
- **The ChatGPT upload tool** only accepts files inside the folder the session runs in (handled by copying, see above).
- **Before restarting the service**, every `~/VideoCleaner/projects/*/auto/job.json` must be in a state other than `running` or `review`.

## Rules to keep (summary; full list in HANDOFF-practireel.md and CLAUDE.md)

- **Before any full render,** show stills or mockups of new effects on real frames, and get the user's OK.
- **Clinic brand:**
  - Graphics follow each clinic's Instagram theme.
  - Smile Craft artwork is in `~/flosspost-media/smilecraft/brand/`. Use the original files, never phone screenshots of the artwork.
- **Video memory:** never load whole videos into memory. Stream frames, downscale for checks, and use `ulimit -v 4000000` for heavy Python.
- **Media files** go in `~/video-cleaner-media` or `~/flosspost-media`, never in the repo.
- **Health content:**
  - Education only: no offers or prices, no "painless", "best" or "guaranteed", no medicine doses.
  - Never post to Instagram.
- **Git:**
  - Commit or push only when asked. Commit as `git -c user.name='ananthuuu' -c user.email='ananthcjayan12@gmail.com' commit …`.
  - End the message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - Push with `git push origin HEAD:main HEAD:v.004-upgrades`.
- **Costs:** ask before adding any paid API.
- **Secrets:** never print keys, `config.json` values, `~/secrets.txt` or passwords.
