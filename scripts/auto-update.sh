#!/usr/bin/env bash
# PractiReel auto-update: keeps a server on GitHub main. Started by the GitHub push webhook (server/deploy-hook.ts)
# and by practireel-update.timer every 15 minutes as a fallback.
#
# When origin/main has moved: wait until no reel is rendering, pull, reinstall packages if the lockfile changed,
# build, restart the service and check that it answers. If the build or the check fails it goes back to the
# commit it was on and rebuilds that, so the site keeps working.
#
# Settings: ~/.config/practireel-update.env (written by scripts/install-auto-update.sh)
#   REPO=~/video-cleaner  SERVICE=video-cleaner  SCOPE=user|system  PORT=3001  BRANCH=main
#   ALSO_RESTART="practireel-render-node"  (services that run from the same build, e.g. a render computer)
# Log: ~/.video-cleaner/auto-update.log   Run now: systemctl --user start practireel-update.service
set -uo pipefail
# The whole script is one { } block: bash reads it all before running, so pulling a new copy of this file is safe.
{

CONF="${PRACTIREEL_UPDATE_CONF:-$HOME/.config/practireel-update.env}"
[ -f "$CONF" ] && . "$CONF"
REPO="${REPO:-$HOME/video-cleaner}"; SERVICE="${SERVICE:-video-cleaner}"; SCOPE="${SCOPE:-user}"
PORT="${PORT:-3001}"; BRANCH="${BRANCH:-main}"; MAX_WAIT_MIN="${MAX_WAIT_MIN:-180}"
STATE_DIR="$HOME/.video-cleaner"; LOG="$STATE_DIR/auto-update.log"; WAIT_FILE="$STATE_DIR/auto-update.waiting"
mkdir -p "$STATE_DIR"
export PATH="$HOME/.local/bin:$HOME/.npm-global/bin:/usr/local/bin:/usr/bin:/bin:$PATH"

log() { printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*" >> "$LOG"; }
# One run at a time (a build can take longer than the timer interval).
exec 9> "$STATE_DIR/auto-update.lock"; flock -n 9 || exit 0

ctl() { if [ "$SCOPE" = system ]; then sudo -n systemctl "$@"; else systemctl --user "$@"; fi; }
build() { npm run build >> "$LOG" 2>&1; }
answers() { # the app answers locally (local requests need no login)
  for _ in $(seq 1 30); do curl -fs -o /dev/null -m 5 "http://127.0.0.1:$PORT/" && return 0; sleep 2; done; return 1
}

cd "$REPO" || { log "ERROR: no repo at $REPO"; exit 1; }
[ "$(git branch --show-current)" = "$BRANCH" ] || { log "skip: $REPO is on $(git branch --show-current), not $BRANCH"; exit 0; }
git fetch -q origin "$BRANCH" 2>> "$LOG" || { log "ERROR: git fetch failed"; exit 1; }
OLD=$(git rev-parse HEAD); NEW=$(git rev-parse "origin/$BRANCH")
[ "$OLD" = "$NEW" ] && { rm -f "$WAIT_FILE"; exit 0; }
git merge-base --is-ancestor "$OLD" "$NEW" || { log "skip: this server has commits that are not on GitHub $BRANCH (push or reset them by hand)"; exit 0; }

# Wait for a quiet moment. Apps with the work queue (server/governor.ts): ask it to stop starting new reel steps
# ("drain"), wait here until running steps, renders and exports are done (reels carry on from their next step after
# the restart), at most MAX_WAIT_MIN in all. Older apps: wait while any auto/job.json is "running" (not at review).
drain() { curl -fs -m 10 -X POST -H 'Content-Type: application/json' -d "{\"minutes\":${1:-20}}" "http://127.0.0.1:$PORT/api/system/drain" 2>/dev/null; }
busy_from() { node -e 'let t="";process.stdin.on("data",d=>t+=d).on("end",()=>{try{const b=JSON.parse(t).busy;process.stdout.write(String(Number.isFinite(b)?b:""))}catch{}})'; }
[ -f "$WAIT_FILE" ] || date +%s > "$WAIT_FILE"
waited() { echo $(( ($(date +%s) - $(cat "$WAIT_FILE")) / 60 )); }
busy=$(drain 20 | busy_from)
if [ -n "$busy" ]; then
  # Loop here (the timer's own runs skip while this holds the lock); stay under the unit's 45 min start timeout.
  started=$(date +%s)
  while [ "$busy" -gt 0 ] && [ "$(waited)" -lt "$MAX_WAIT_MIN" ]; do
    if [ $(( $(date +%s) - started )) -ge 2400 ]; then log "still draining: $busy job(s) after $(waited) min; next run carries on"; drain 30 >/dev/null; exit 0; fi
    log "draining: $busy job(s) still running ($(waited) min) before updating to ${NEW:0:7}"
    sleep 20; busy=$(drain 20 | busy_from); busy=${busy:-0}
  done
  [ "$busy" -gt 0 ] && log "waited $(waited) min for $busy job(s); updating anyway"
else
  PROJECTS=$(node -e 'try{const c=require(process.argv[1]);process.stdout.write(c.projectsDir||"")}catch{}' "$HOME/.video-cleaner/config.json" 2>/dev/null)
  PROJECTS="${PROJECTS:-${PROJECTS_DIR:-$HOME/VideoCleaner/projects}}"
  # A job that is "running" but sitting at the "review" step is waiting for a person, not rendering: it does not count.
  busy=$(node -e '
    const fs = require("fs"); let n = 0;
    for (const f of process.argv.slice(1)) {
      try { const j = JSON.parse(fs.readFileSync(f, "utf8")); const s = (j.stages || []).find((x) => x.state === "running");
        if (j.state === "running" && !(s && s.id === "review")) n++; } catch {}
    }
    console.log(n);' "$PROJECTS"/*/auto/job.json 2>/dev/null || echo 0)
  if [ "$busy" -gt 0 ]; then
    if [ "$(waited)" -lt "$MAX_WAIT_MIN" ]; then log "waiting: $busy reel(s) rendering ($(waited) min) before updating to ${NEW:0:7}"; exit 0; fi
    log "waited $(waited) min for $busy reel(s); updating anyway"
  fi
fi
rm -f "$WAIT_FILE"

log "updating ${OLD:0:7} -> ${NEW:0:7}: $(git log -1 --format=%s "$NEW")"
# Edits made by hand on the server are kept in a stash, never thrown away.
if [ -n "$(git status --porcelain)" ]; then
  git stash push -u -q -m "auto-update backup $(date '+%Y-%m-%d %H:%M') before ${NEW:0:7}" && log "local edits saved: git stash list (top entry)"
fi
git merge -q --ff-only "$NEW" >> "$LOG" 2>&1 || { log "ERROR: fast-forward failed"; exit 1; }

deps_changed() { ! git diff --quiet "$1" "$2" -- package.json package-lock.json; }
if deps_changed "$OLD" "$NEW"; then log "packages changed: npm install"; npm install --no-audit --no-fund >> "$LOG" 2>&1 || log "WARN: npm install failed"; fi

rollback() {
  log "ROLLBACK to ${OLD:0:7}: $1"
  git reset -q --hard "$OLD"
  deps_changed "$OLD" "$NEW" && npm install --no-audit --no-fund >> "$LOG" 2>&1
  build && ctl restart "$SERVICE" && answers && log "rolled back; ${OLD:0:7} is running again" || log "ERROR: rollback build/restart failed, check by hand"
  exit 1
}
build || rollback "build failed"
ctl restart "$SERVICE" || rollback "restart failed"
answers || rollback "the app did not answer on port $PORT after the restart"
for extra in ${ALSO_RESTART:-}; do ctl restart "$extra" && log "restarted $extra" || log "WARN: could not restart $extra"; done
log "done: ${NEW:0:7} is live"
exit 0
}
