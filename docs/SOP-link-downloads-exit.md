# SOP: Link downloads through home internet (HP laptop / iPhone)

YouTube and Instagram refuse downloads from the Oracle server's IP. So **only** link downloads ("Make it from a reel" →
From a link) and the remote-desktop Chrome (ChatGPT pictures, Instagram login) go out through a home device over
Tailscale. The server itself, the PractiReel site and every AI call always stay on Oracle (fast).

You switch it by hand in **servers.srshti.co.in → Oracle → "Link downloads & Chrome"**:

| Button | When |
|---|---|
| **HP laptop** | Normal. The laptop is at home, on, and connected to Tailscale. |
| **iPhone** | The laptop is off or away. |
| **Oracle** | Only for testing. YouTube links still work (Gemini watches them), Instagram links usually fail. |

The dot under the buttons shows whether each device is ready. **Check what websites see** shows the IP in use. Home
should be RailTel/Palakkad (or your phone network), not Oracle (129.225.92.219).

## Normal day (HP laptop)
1. The HP laptop is on, with internet, and Tailscale connected.
2. In servers.srshti.co.in → Oracle → Link downloads & Chrome: **HP laptop** has the ✓. If not, tap it.

## The laptop is off: switch to the iPhone
1. iPhone → **Tailscale app** → connected (toggle on) → **Exit Node** → **Run Exit Node** (turn on).
   Keep the Tailscale app connected; mobile data or Wi-Fi must be on.
2. servers.srshti.co.in → Oracle → Link downloads & Chrome: the iPhone line turns green → tap **iPhone**.
3. The message shows what websites now see. If it says "No internet through the iPhone", the previous route is kept.
   Check that mobile data is on and Run Exit Node is still on, then tap iPhone again.

## The laptop is back: switch back
1. Tap **HP laptop**.
2. On the iPhone you may turn **Run Exit Node** off again (it uses the phone's data and battery).

## Do NOT
- Don't turn on **Whole server internet → Use iPhone internet** for this. That sends the whole server (site, AI calls)
  through the phone. It's a separate, older switch.
- Don't pick an exit node in the Tailscale admin console. The switch above does it.

## New Oracle server: checklist (so Instagram and ChatGPT logins work the first time)
Do these in order on the new server, from the repo folder. The scripts are in `scripts/`.
1. Second Tailscale + proxy: `scripts/link-exit-proxy.sh install ananthu-hp-laptop-15-bs0xx`, open the login link it
   prints and approve the device. Check: `scripts/link-exit-proxy.sh status` shows the home IP, not Oracle's.
2. Route switch: `sudo install -m 755 scripts/links-exit /usr/local/bin/links-exit`, then `links-exit use hp` and
   `links-exit check`. Add `"linksExit": {"command": "/usr/local/bin/links-exit"}` to the Server Manager agent.json.
3. Chrome launcher: `sudo install -m 755 scripts/chrome-here /usr/local/bin/chrome-here`. Then make the remote
   desktop's Chrome icon and menu entry use it, **never** `google-chrome` directly:
   `sed -E 's#^Exec=/usr/bin/google-chrome-stable( --password-store=basic)?#Exec=/usr/local/bin/chrome-here#' /usr/share/applications/google-chrome.desktop > ~/.local/share/applications/google-chrome.desktop`
   (check: `grep ^Exec ~/.local/share/applications/google-chrome.desktop` shows only `chrome-here` lines). A Chrome
   opened without it uses Oracle's IP, leaks it through WebRTC and runs on UTC time, and Instagram refuses the login.
4. Before the first Instagram login, open https://browserleaks.com/webrtc in that Chrome: there must be no Oracle
   address (129.225…). The time on https://browserleaks.com/javascript must be India time.
5. Log in to Instagram **once**, with the route on the HP laptop and the Instagram app open on the phone. Don't
   switch the whole server to the iPhone afterwards (it moves the session to another network, and Instagram drops it).
6. If a new server has a new IP, replace 129.225.92.219 in this file.

## One-time setup (already done 8 Dec 2026, kept for reference)
- Oracle: `scripts/link-exit-proxy.sh install` ran a second, userspace Tailscale ("practireel-hub-links",
  service `tailscale-links`) with a SOCKS5 proxy on 127.0.0.1:1055.
  - yt-dlp uses this proxy (`server/stick-source.ts` → `linkProxy`).
  - `/usr/local/bin/chrome-here` (source `scripts/chrome-here`) starts the remote-desktop Chrome with this proxy,
    WebRTC kept inside it and India time. `CHROME_DIRECT=1 chrome-here` starts it directly through Oracle (needed when
    no home device is available, since the proxied Chrome can't open sites then).
- HP laptop (Linux):
  - `sudo tailscale set --advertise-exit-node`;
  - IP forwarding on (`/etc/sysctl.d/99-tailscale.conf`: `net.ipv4.ip_forward = 1`,
    `net.ipv6.conf.all.forwarding = 1`, then `sudo sysctl -p /etc/sysctl.d/99-tailscale.conf`);
  - approved in the Tailscale admin console (Machines → laptop → Edit route settings → Use as exit node).
- iPhone: approved as exit node in the admin console; "Run Exit Node" is turned on in the app only when needed.
- Switch script: `/usr/local/bin/links-exit use hp|iphone|oracle` (source `scripts/links-exit`), `links-exit check`
  (works over SSH too).
  Config `/etc/default/links-exit` may override `HP_NODE` / `PHONE_NODE`.
- Server Manager: agent.json `"linksExit": {"command": "/usr/local/bin/links-exit"}`. Backup of the app before this
  change: `~/server-manager-backup-20261208/`.

## Instagram login
After the route is on a home device, open Chrome in the remote desktop (it starts through the proxy) and log in to
instagram.com once. yt-dlp borrows that login for Instagram links. If the route changes between laptop and iPhone,
Instagram may ask you to confirm the login again.
If Instagram still refuses a link, the reel screen has **"upload the reel video"**: save the reel on the phone and
upload it.

### Login goes to a reCAPTCHA, then back to instagram.com/?e=1348020, still logged out (found 9 Dec 2026)
That is Instagram refusing the login as risky after the CAPTCHA, not a wrong password. Retrying makes it worse.
Causes found on the server Chrome:
- **WebRTC leaked Oracle's IP.** Web pages went through the home IP, but WebRTC (UDP, which a SOCKS proxy does not
  carry) showed 129.225.92.219 to every page: a Kerala home IP and an Oracle datacenter IP in one browser.
- **Time zone UTC** (the server's clock) with an Indian IP.
- **The session kept moving networks.** 8 Dec: logged in at 07:23 while the whole server used the iPhone, moved to
  Oracle at 10:11 (whole server switched back), then to the HP laptop at 17:26. Instagram dropped it at 17:42, and
  every login after that was refused.

Fixed in `scripts/chrome-here` (installed as `/usr/local/bin/chrome-here`): when Chrome starts through the proxy it
sets the profile's WebRTC setting to "only through the proxy" and runs Chrome in India time (`CHROME_TZ` overrides).
It only takes effect when Chrome **starts fresh**. Close every Chrome window first, then open it again.
(Chrome 158 ignores the `--force-webrtc-ip-handling-policy` flag, so the launcher writes the profile setting instead.)
**Confirmed 9 Dec 2026:** after restarting Chrome this way and clearing its cookies, the Instagram login worked first try.

If `chrome-here` does nothing: a Chrome that was closed can stay behind as a "zombie" process (`ps` shows `Z` /
`<defunct>`). The launcher used to think it was still running and never started. It now ignores zombies. To check:
`ps -o pid,stat,cmd -p $(readlink ~/.config/google-chrome/SingletonLock | sed 's/.*-//')`.

To log in again:
1. Wait a few hours after the last failed try. Don't keep retrying.
2. Pick one route (HP laptop) and keep it. Don't use **Whole server internet → Use iPhone internet** while logged in.
3. Close Chrome completely in the remote desktop and reopen it. Check https://browserleaks.com/webrtc: it should show
   no 129.225… address.
4. Have the Instagram app open on the phone. Log in once on instagram.com. If the app or email asks "Was this you?",
   say yes. If a code is offered, use the code.
5. If it is still refused, use the way that does not need the server to log in. On the **HP laptop's own Chrome**
   (same home IP), log in to instagram.com and export the cookies with a "Get cookies.txt LOCALLY" extension
   (instagram.com only). Copy the file to Oracle as `~/.video-cleaner/instagram-cookies.txt`, then
   `chmod 600 ~/.video-cleaner/instagram-cookies.txt`. yt-dlp uses that file before Chrome
   (`server/stick-source.ts` → `instagramCookiesFile`). Don't log out on the laptop: that ends the session the file holds.

## If something fails
| What you see | Do |
|---|---|
| HP laptop dot red "offline in Tailscale" | Turn on the laptop / check its internet and Tailscale. Or switch to iPhone. |
| iPhone dot red "turn on Run Exit Node" | iPhone Tailscale app → Exit Node → Run Exit Node. |
| "No internet through the HP laptop" | On the laptop: `sysctl net.ipv4.ip_forward` must print 1; `sudo ufw route allow in on tailscale0` if ufw is active. |
| "The link connection (tailscale-links) is not running" | Over SSH on Oracle: `sudo systemctl restart tailscale-links`. |
| A link fails in the app | Check the route here first. YouTube still works through Gemini; for Instagram, upload the reel video. |
