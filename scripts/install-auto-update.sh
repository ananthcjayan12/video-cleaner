#!/usr/bin/env bash
# Install PractiReel auto-update on a server. A GitHub push webhook (POST /api/deploy-hook, server/deploy-hook.ts)
# starts the update at once; a timer also checks GitHub main every 15 minutes in case a webhook was missed.
# The update pulls, builds and restarts the app (see scripts/auto-update.sh). Run it once on each server, from the repo:
#   bash scripts/install-auto-update.sh                 # finds the PractiReel service by itself
#   SERVICE=practireel SCOPE=system bash scripts/install-auto-update.sh
# Check:  systemctl --user list-timers practireel-update.timer ; tail ~/.video-cleaner/auto-update.log
# Remove: systemctl --user disable --now practireel-update.timer; rm ~/.video-cleaner/deploy-hook-secret
# Webhook secret (for the GitHub webhook): ~/.video-cleaner/deploy-hook-secret, made here once.
set -euo pipefail
REPO="$(cd "$(dirname "$0")/.." && pwd)"

unit_exists() { systemctl "$@" cat "$SVC" >/dev/null 2>&1; }
if [ -z "${SERVICE:-}" ]; then
  for SVC in video-cleaner practireel; do
    if unit_exists --user; then SERVICE=$SVC; SCOPE=${SCOPE:-user}; break; fi
    if unit_exists; then SERVICE=$SVC; SCOPE=${SCOPE:-system}; break; fi
  done
fi
[ -n "${SERVICE:-}" ] || { echo "Could not find the PractiReel service (tried video-cleaner, practireel). Pass SERVICE=<name>."; exit 1; }
SCOPE=${SCOPE:-user}
if [ -z "${PORT:-}" ]; then
  if [ "$SCOPE" = system ]; then PORT=$(systemctl show -p Environment --value "$SERVICE" | tr ' ' '\n' | sed -n 's/^PORT=//p')
  else PORT=$(systemctl --user show -p Environment --value "$SERVICE" | tr ' ' '\n' | sed -n 's/^PORT=//p'); fi
  PORT=${PORT:-3001}
fi
if [ "$SCOPE" = system ] && ! sudo -n systemctl status "$SERVICE" >/dev/null 2>&1; then
  echo "Note: $SERVICE is a system service; the updater restarts it with 'sudo -n systemctl restart $SERVICE',"
  echo "so this user needs passwordless sudo for that command."
fi

mkdir -p ~/.config/systemd/user
cat > ~/.config/practireel-update.env <<EOF
REPO=$REPO
SERVICE=$SERVICE
SCOPE=$SCOPE
PORT=$PORT
BRANCH=main
EOF
cat > ~/.config/systemd/user/practireel-update.service <<EOF
[Unit]
Description=PractiReel auto-update from GitHub main ($SERVICE)
After=network-online.target

[Service]
Type=oneshot
ExecStart=/usr/bin/env bash $REPO/scripts/auto-update.sh
Nice=10
TimeoutStartSec=45min
EOF
cat > ~/.config/systemd/user/practireel-update.timer <<EOF
[Unit]
Description=Check GitHub main for PractiReel updates every 15 minutes (the webhook is the fast path)

[Timer]
OnBootSec=2min
OnUnitInactiveSec=15min

[Install]
WantedBy=timers.target
EOF
# The webhook's shared secret (GitHub signs each delivery with it). Kept if it already exists.
mkdir -p ~/.video-cleaner
if [ ! -s ~/.video-cleaner/deploy-hook-secret ]; then (umask 077; openssl rand -hex 32 > ~/.video-cleaner/deploy-hook-secret); echo "Made the webhook secret: ~/.video-cleaner/deploy-hook-secret"; fi
chmod 600 ~/.video-cleaner/deploy-hook-secret
systemctl --user daemon-reload
systemctl --user enable --now practireel-update.timer
loginctl show-user "$USER" -p Linger 2>/dev/null | grep -q yes || echo "Note: run 'sudo loginctl enable-linger $USER' so the timer runs while nobody is logged in."
echo "Auto-update on: $SERVICE ($SCOPE, port $PORT), repo $REPO. Log: ~/.video-cleaner/auto-update.log"
