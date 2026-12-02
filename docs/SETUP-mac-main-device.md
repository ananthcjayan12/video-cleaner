# Add another Mac to PractiReel: render computer and main device

PractiReel has two roles a computer can play:

| Role | What it does | How many |
|---|---|---|
| **Main device (the hub)** | Runs https://editor.srshti.co.in. Keeps the only copy of every reel, account and setting, runs every AI step (transcribing, director, pictures in ChatGPT, Modal talking heads, voice), and hands render work out. | **Exactly one at a time** |
| **Render computer (node)** | Asks the hub for render work (cutting, captions, final video, stick-figure videos), renders it, and sends it back. Needs no AI logins or keys. | As many as you like |

Today the hub is the Linux laptop. A new Mac can:

- **Part A:** join as a render computer (about 30 minutes; the hub stays on Linux).
- **Part B:** become the main device. The hub moves to the Mac, and the Linux laptop then becomes a render computer.

Do Part A first. Then the Mac already has the code and tools when you decide to move the hub.

> Never paste keys into chat or email: the node key (`prn_…`), `~/.video-cleaner/config.json`, the Cloudflare tunnel file, or `~/.modal.toml`. Move them with AirDrop or a USB stick.

---

## Part A: the Mac as a render computer

The steps are already written up in [`SETUP-render-computer.md`](SETUP-render-computer.md). In short:

1. **Get a key on the hub:** owner console → **Computers → Add a computer**, name it (for example `MacBook-2`), and copy the three lines.
2. **Install tools on the Mac:**
   - `brew install node@22 ffmpeg git python@3.12 gh`, then `brew link --overwrite node@22`
   - Google Chrome in /Applications
   - `ffmpeg -encoders` must list `h264_videotoolbox`, and `ffmpeg -filters` must list `zscale`, `xfade`, `zoompan` and `alimiter`. If `zscale` is missing, install the homebrew-ffmpeg tap build.
3. **Get the code:**
   - `gh auth login`
   - `git clone https://github.com/ananthcjayan12/video-cleaner.git ~/video-cleaner`
   - `cd ~/video-cleaner && npm ci && npm run build`
   - Use the **same commit as the hub** (`git rev-parse --short HEAD`).
4. **Save the key:** put the three lines in `~/.practireel-node.env`, then `chmod 600 ~/.practireel-node.env`.
5. **Try it:** `./scripts/run-render-node.sh` should print `[node] render computer for https://editor.srshti.co.in`. The Computers page should then show the Mac as **Ready · Apple VideoToolbox**.
6. **Start it automatically:** install the launchd agent `in.practireel.render-node` (exact plist in step 6 of the setup doc).
7. **Test it:** start one reel with **Render on → MacBook-2**.

**Shortcut:** give Claude Code on the Mac the prompt in [`MAC-SETUP-PROMPT.md`](MAC-SETUP-PROMPT.md). It does all of the above and only stops for the GitHub login and the key file.

---

## Part B: make the Mac the main device (move the hub)

There is one database, so **only one hub may run at a time**. Moving the hub means stopping the Linux hub, copying its data to the Mac, and starting it there. The Cloudflare tunnel then points `editor.srshti.co.in` at the Mac. Phones, the owner console and every render computer keep the same address, so nothing else changes for them.

Plan for about 2 hours. The 10 GB data copy takes most of it. Don't start reels during the move.

### B1. What the hub has on the Linux laptop

| What | Where on Linux | Size | Notes |
|---|---|---|---|
| Reels, uploads, exports | `~/VideoCleaner/` | about 10 GB | projects, uploads, exports |
| Settings, accounts, keys, brands, looks | `~/.video-cleaner/` | about 180 MB | `config.json` has the Gemini and ElevenLabs keys; `auth.json`, `workspaces.json`, `vapid.json` (push), `brands/`, `looks/` (talking-head looks), `stick-studio/` |
| Stick face packs (not in git) | `~/video-cleaner/remotion/stick-reel/local/` | 7 MB | `a-ananthu`, `stick-demo`, fonts |
| Cloudflare tunnel | `~/.cloudflared/` | small | `video-cleaner.yml`, `<tunnel-id>.json`, `cert.pem` |
| Modal login (talking heads) | `~/.modal.toml` | small | or run `modal token new` on the Mac |
| AI command-line tools | `~/.local/bin`, `~/.npm-global/bin` | n/a | `claude`, `codex`, `cloudflared`, `modal`: install fresh on the Mac and log in |
| Chrome signed in to ChatGPT, with Claude in Chrome | the owner's Chrome | n/a | needed for pictures and covers |
| Voice cleaning | `~/.local/opt/deepfilternet/deep-filter` | n/a | the Linux build won't run on a Mac: get the macOS build (see B3) |
| Services | `~/.config/systemd/user/video-cleaner.service`, `video-cleaner-tunnel.service` | n/a | become launchd agents on the Mac (B5) |

### B2. Prepare the Mac (while the Linux hub keeps running)

1. Finish **Part A** on this Mac. It gets Node, ffmpeg, Chrome, the repo and the build. Then stop and remove the node agent, because a hub doesn't run in node mode:

   ```bash
   launchctl bootout gui/$(id -u)/in.practireel.render-node
   ```

2. Install the AI tools and log in to each one:

   ```bash
   npm i -g @anthropic-ai/claude-code @openai/codex   # claude + codex CLIs
   claude          # log in once, then /exit
   codex login
   brew install cloudflared
   python3.12 -m venv ~/.video-cleaner-modal && ~/.video-cleaner-modal/bin/pip install modal
   mkdir -p ~/.local/bin && ln -sf ~/.video-cleaner-modal/bin/modal ~/.local/bin/modal
   ```

3. In Chrome on the Mac:
   - sign in to chatgpt.com (and Google, for Flow);
   - install the **Claude in Chrome** extension and connect it;
   - keep that Chrome open on the hub Mac.
4. yt-dlp (for shared Instagram reels):

   ```bash
   python3.12 -m venv ~/.video-cleaner/ytdlp-venv && ~/.video-cleaner/ytdlp-venv/bin/pip install yt-dlp keyring
   ```

### B3. Things that are Linux-only today (check before moving)

These are small, but the hub on a Mac won't be complete without them:

- **The ChatGPT picture prompt says "Chrome on THIS Linux computer"** (`server/chatgpt-images.ts`). On a Mac it has to say Mac, or name the computer. This is a one-line code change: ask Claude to "make the Chrome job prompts say the hub's real OS" before you move.
- **DeepFilterNet voice cleaning:**
  - download the macOS (aarch64-apple-darwin) `deep-filter` release v0.5.6;
  - put it at `~/.local/opt/deepfilternet/deep-filter` (or set `DEEPFILTER_BIN`);
  - run `chmod +x` on it.
- **Hardware encoding:** the Mac uses VideoToolbox, and the hub code already chooses it automatically, as render computers do.
- Run `npm test` on the Mac once. All tests should pass.

### B4. Move the data (the switch-over)

On the **Linux laptop**:

1. Make sure no reel is running (owner console → Computers / Reels).
2. Stop the hub and its tunnel:

   ```bash
   systemctl --user stop video-cleaner.service video-cleaner-tunnel.service
   systemctl --user disable video-cleaner.service video-cleaner-tunnel.service
   ```

3. Copy everything to the Mac. Both machines must be on the same Wi-Fi, and Remote Login must be on in the Mac's System Settings → General → Sharing.

   ```bash
   MAC=you@macbook.local
   rsync -aP ~/VideoCleaner/            $MAC:VideoCleaner/
   rsync -aP ~/.video-cleaner/          $MAC:.video-cleaner/  --exclude ytdlp-venv
   rsync -aP ~/video-cleaner/remotion/stick-reel/local/  $MAC:video-cleaner/remotion/stick-reel/local/
   rsync -aP ~/.cloudflared/            $MAC:.cloudflared/
   rsync -aP ~/.modal.toml              $MAC:
   ```

4. **Fix the paths.** Linux paths are `/home/ananthu/...`; Mac paths are `/Users/<you>/...`. Project files store absolute paths. On the Mac:

   ```bash
   cd ~/VideoCleaner && grep -rl "/home/ananthu/" --include=*.json . | xargs sed -i '' "s#/home/ananthu/#$HOME/#g"
   cd ~/.video-cleaner && grep -rl "/home/ananthu/" --include=*.json . | xargs sed -i '' "s#/home/ananthu/#$HOME/#g"
   sed -i '' "s#/home/ananthu/#$HOME/#g" ~/.cloudflared/video-cleaner.yml
   ```

   (Back up both folders first: `cp -a ~/VideoCleaner ~/VideoCleaner.bak` if the disk has room.)

### B5. Start the hub on the Mac

1. Try it in the foreground:

   ```bash
   cd ~/video-cleaner && git pull && npm ci && npm run build
   NODE_ENV=production PORT=3001 node dist-server/index.js
   ```

   Open http://127.0.0.1:3001 and check that the reels and accounts are there. Then press Ctrl+C.

2. Start the app automatically with `~/Library/LaunchAgents/in.practireel.hub.plist`:

   ```xml
   <?xml version="1.0" encoding="UTF-8"?>
   <!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
   <plist version="1.0"><dict>
     <key>Label</key><string>in.practireel.hub</string>
     <key>ProgramArguments</key><array>
       <string>/bin/bash</string><string>-lc</string>
       <string>cd ~/video-cleaner &amp;&amp; exec caffeinate -is node dist-server/index.js</string>
     </array>
     <key>EnvironmentVariables</key><dict>
       <key>NODE_ENV</key><string>production</string>
       <key>PORT</key><string>3001</string>
       <key>PATH</key><string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string>
     </dict>
     <key>RunAtLoad</key><true/><key>KeepAlive</key><true/>
     <key>StandardOutPath</key><string>/tmp/practireel-hub.log</string>
     <key>StandardErrorPath</key><string>/tmp/practireel-hub.log</string>
   </dict></plist>
   ```

   Add `~/.local/bin` and the npm global bin folder (`npm prefix -g`/bin) to that PATH, so the hub finds `claude`, `codex` and `modal`.

3. Start the tunnel automatically with `~/Library/LaunchAgents/in.practireel.tunnel.plist`. Use the same shape, with these arguments:

   ```
   /opt/homebrew/bin/cloudflared tunnel --no-autoupdate --config ~/.cloudflared/video-cleaner.yml run
   ```

   The `--edge` IP list in the Linux service was only a workaround for the home router's DNS. Leave it out on the Mac unless the tunnel can't connect.

4. Load both agents:

   ```bash
   launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/in.practireel.hub.plist
   launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/in.practireel.tunnel.plist
   ```

5. **Check:**
   - https://editor.srshti.co.in opens through Cloudflare Access with your login;
   - the phone app shows your reels;
   - the owner console → Computers lists the render computers. They reconnect by themselves because they use the same URL.

6. **Make one test reel end to end:** a hybrid reel (director → ChatGPT pictures → Modal faces → stick → compose).

### B6. Turn the Linux laptop into a render computer

1. On the new hub (Mac): Computers → **Add a computer** → `Linux-laptop`.
2. On the Linux laptop:
   - put the three lines in `~/.practireel-node.env`;
   - create a systemd user service that runs `%h/video-cleaner/scripts/run-render-node.sh` (see "Linux instead" in step 6 of `SETUP-render-computer.md`);
   - start it with `systemctl --user enable --now`.
3. Keep the old `~/VideoCleaner` on Linux for a week as a backup. Delete it once the Mac hub has run fine.

### Keep the Mac hub awake

A hub must be reachable all the time:

- System Settings → Battery → turn on "Prevent automatic sleeping on power adapter when the display is off";
- keep it plugged in;
- set "Start up automatically after a power failure" if your Mac has it;
- stay logged in, because launchd user agents only run while you're logged in.

### Moving back

Do the same steps in the other direction:

1. stop the agents on the Mac;
2. rsync the four folders back;
3. run the path fix with Mac → Linux paths;
4. re-enable the two systemd services.

Never run both hubs at once. They would each think they own the reels.
