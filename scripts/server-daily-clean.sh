#!/bin/sh
# Server leftovers outside the app, every day (owner, 2027-01-02). Installed as /etc/cron.daily/practireel-disk.
# The app cleans its own files (server/disk-upkeep.ts). Undo: sudo rm /etc/cron.daily/practireel-disk
journalctl --vacuum-size=100M >/dev/null 2>&1   # old system logs; the newest 100 MB stay
apt-get clean                                   # downloaded installers, already installed
# system packages replaced by a newer version (snap keeps the old one switched off)
snap list --all 2>/dev/null | awk '$NF ~ /disabled/ { print $1, $3 }' | while read -r name rev; do snap remove "$name" --revision="$rev" >/dev/null 2>&1; done
exit 0
