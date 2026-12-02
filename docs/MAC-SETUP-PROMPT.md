Set up this Mac as a PractiReel render computer. Do all the steps yourself and only stop for the things listed under "Ask me".

What this is: PractiReel (GitHub repo ananthcjayan12/video-cleaner, private) runs on my Linux laptop, the hub, at https://editor.srshti.co.in. This Mac runs the same repo in "node mode": it asks the hub for render work (cutting, captions, final video, stick-figure videos), renders with Apple's VideoToolbox encoder, and sends the results back. It needs no API keys and nothing on it has to be reachable from outside. (Optional: with Chrome signed in to ChatGPT, Claude in Chrome connected and the `claude` CLI logged in, it can also make ChatGPT pictures for reels set to render on it.)

Rules:
- The node key (PRACTIREEL_NODE_TOKEN, starts with prn_) is secret. Never print it, cat the file that holds it, echo it, put it in git or logs, or ask me to paste it into this chat.
- Don't change anything on the hub or in the GitHub repo. Don't commit or push.
- If a step fails and the fix isn't obvious, stop and show me the exact error.

Steps:
1. Install tools with Homebrew (install Homebrew first if `brew --version` fails; on Apple Silicon make sure /opt/homebrew/bin is on PATH): node@22 (link it so `node --version` is v22+), ffmpeg, git, python@3.12, gh. Check `ffmpeg -hide_banner -encoders` lists h264_videotoolbox and `ffmpeg -hide_banner -filters` lists zscale, xfade, zoompan and alimiter. If zscale is missing, replace ffmpeg with the full build: `brew uninstall ffmpeg && brew tap homebrew-ffmpeg/ffmpeg && brew install homebrew-ffmpeg/ffmpeg/ffmpeg`. Check Google Chrome is in /Applications (if not, ask me to install it).
2. GitHub login: if `gh auth status` fails, ask me to run `gh auth login` in a Terminal (it's interactive), then run `gh auth setup-git`.
3. Clone to ~/video-cleaner (or `git pull` if it exists), check out main, run `npm ci` and `npm run build`. Confirm dist-server/index.js and dist-server/nodes.js exist.
4. Read ~/video-cleaner/docs/SETUP-render-computer.md fully. It is the reference for the remaining steps; follow it from step 4 ("Save the key").
5. The key file ~/.practireel-node.env: check whether it exists with `test -s ~/.practireel-node.env` (don't print it). If not, ask me to create it myself (see "Ask me"), then wait. Run `chmod 600 ~/.practireel-node.env`. Check it has the three variable names with `grep -c -E '^PRACTIREEL_(HUB_URL|NODE_TOKEN|NODE_NAME)=' ~/.practireel-node.env` (should print 3).
6. Run `./scripts/run-render-node.sh` in the foreground for about 20 seconds (use a timeout). It should print "[node] render computer for https://editor.srshti.co.in" and the local server line on port 3011, with no repeated "cannot reach the hub". Then stop it.
7. Install the launchd service exactly as in step 6 of the setup doc (label in.practireel.render-node, log ~/Library/Logs/practireel-render-node.log, ProcessType Interactive: Background throttles renders about 10x), start it, and check it is running and the log looks healthy.
8. Tell me: the Node, ffmpeg and git commit (`git rev-parse --short HEAD`) versions, whether VideoToolbox is available, that the service is running, and to check the hub's owner console → Computers page shows this Mac as "Ready".

Ask me:
- To install Chrome or log in to GitHub if needed.
- To create the key file. Tell me to open Terminal and run `nano ~/.practireel-node.env`, paste the three lines I got from the hub's Computers → Add a computer page (PRACTIREEL_HUB_URL, PRACTIREEL_NODE_TOKEN, PRACTIREEL_NODE_NAME), save with Ctrl+O, Enter, Ctrl+X, and tell you "done".
