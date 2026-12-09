#!/usr/bin/env bash
# Install PractiReel auto-update on a server. A GitHub push webhook (POST /api/deploy-hook, server/deploy-hook.ts)
# touches ~/.video-cleaner/deploy-requested; practireel-update.path sees it and starts the update at once.
# A timer also checks GitHub main every 15 minutes in case a webhook was missed.
# The update pulls, builds and restarts the app (see scripts/auto-update.sh). Run it once on each server, from the repo,
# as the user that owns the checkout (not root):
#   bash scripts/install-auto-update.sh                 # finds the video-cleaner or practireel service by itself
#   SERVICE=practireel SCOPE=system bash scripts/install-auto-update.sh
# The updater units follow the app's scope: a user service gets user units (systemctl --user); a system service gets
# system units that run as this user and restart the app with "sudo -n systemctl restart" (needs passwordless sudo).
# Check:  tail ~/.video-cleaner/auto-update.log
# Remove: systemctl [--user] disable --now practireel-update.timer practireel-update.path; rm ~/.video-cleaner/deploy-hook-secret
# Webhook secret (for the GitHub webhook): ~/.video-cleaner/deploy-hook-secret, made here once.
set -euo pipefail
REPO="$(cd "$(dirname "$0")/.." && pwd)"
[ "$(id -u)" != 0 ] || { echo "Run this as the user that owns $REPO, not root."; exit 1; }

unit_exists() { systemctl "$@" cat "$SVC" >/dev/null 2>&1; }
if [ -z "${SERVICE:-}" ]; then
  for SVC in video-cleaner practireel; do
    if unit_exists --user; then SERVICE=$SVC; SCOPE=${SCOPE:-user}; break; fi
    if unit_exists; then SERVICE=$SVC; SCOPE=${SCOPE:-system}; break; fi
  done
fi
[ -n "${SERVICE:-}" ] || { echo "Could not find the PractiReel service (tried video-cleaner, practireel). Pass SERVICE=<name>."; exit 1; }
SCOPE=${SCOPE:-user}
if [ "$SCOPE" = system ]; then
  sudo -n true 2>/dev/null || { echo "$SERVICE is a system service: this user needs passwordless sudo (to install units and restart it)."; exit 1; }
  SYSTEMCTL=(sudo -n systemctl); UNIT_DIR=/etc/systemd/system; WANTS=multi-user.target
else
  SYSTEMCTL=(systemctl --user); UNIT_DIR="$HOME/.config/systemd/user"; WANTS=default.target
fi
if [ -z "${PORT:-}" ]; then
  PORT=$("${SYSTEMCTL[@]}" show -p Environment --value "$SERVICE" | tr ' ' '\n' | sed -n 's/^PORT=//p')
  PORT=${PORT:-3001}
fi

mkdir -p ~/.config ~/.video-cleaner
cat > ~/.config/practireel-update.env <<EOF
REPO=$REPO
SERVICE=$SERVICE
SCOPE=$SCOPE
PORT=$PORT
BRANCH=main
EOF
# The webhook's shared secret (GitHub signs each delivery with it). Kept if it already exists.
if [ ! -s ~/.video-cleaner/deploy-hook-secret ]; then (umask 077; openssl rand -hex 32 > ~/.video-cleaner/deploy-hook-secret); echo "Made the webhook secret: ~/.video-cleaner/deploy-hook-secret"; fi
chmod 600 ~/.video-cleaner/deploy-hook-secret
touch ~/.video-cleaner/deploy-requested

# System units run as this user (so the checkout keeps its owner); user units already do.
RUN_AS=""; [ "$SCOPE" = system ] && RUN_AS="User=$(id -un)
Group=$(id -gn)
Environment=HOME=$HOME"
write_unit() { if [ "$SCOPE" = system ]; then sudo -n tee "$UNIT_DIR/$1" >/dev/null; else mkdir -p "$UNIT_DIR"; cat > "$UNIT_DIR/$1"; fi; }
write_unit practireel-update.service <<EOF
[Unit]
Description=PractiReel auto-update from GitHub main ($SERVICE)
After=network-online.target

[Service]
Type=oneshot
$RUN_AS
ExecStart=/usr/bin/env bash $REPO/scripts/auto-update.sh
Nice=10
TimeoutStartSec=45min
EOF
write_unit practireel-update.timer <<EOF
[Unit]
Description=Check GitHub main for PractiReel updates every 15 minutes (the webhook is the fast path)

[Timer]
OnBootSec=2min
OnUnitInactiveSec=15min

[Install]
WantedBy=timers.target
EOF
write_unit practireel-update.path <<EOF
[Unit]
Description=Update PractiReel when the GitHub webhook asks (touches $HOME/.video-cleaner/deploy-requested)

[Path]
PathModified=$HOME/.video-cleaner/deploy-requested
Unit=practireel-update.service

[Install]
WantedBy=$WANTS
EOF
"${SYSTEMCTL[@]}" daemon-reload
"${SYSTEMCTL[@]}" enable --now practireel-update.timer practireel-update.path
if [ "$SCOPE" = user ]; then
  loginctl show-user "$USER" -p Linger 2>/dev/null | grep -q yes || echo "Note: run 'sudo loginctl enable-linger $USER' so the updater runs while nobody is logged in."
fi
echo "Auto-update on: $SERVICE ($SCOPE, port $PORT), repo $REPO. Log: ~/.video-cleaner/auto-update.log"
