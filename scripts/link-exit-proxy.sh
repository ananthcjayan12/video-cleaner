#!/usr/bin/env bash
# Reel links (YouTube / Instagram) through a home connection, for the cloud hub only.
#
# YouTube and Instagram refuse downloads from server IPs. This starts a SECOND Tailscale on the hub, in userspace mode,
# that sends its traffic through a Tailscale exit node (a phone or laptop at home) and offers a SOCKS5 proxy on
# 127.0.0.1:1055. Only yt-dlp uses that proxy (server/stick-source.ts linkProxy); the hub's own Tailscale, the
# Cloudflare tunnel and every AI call stay direct.
#
#   scripts/link-exit-proxy.sh install [exit-node]   # once: systemd service + Tailscale login (prints a login link)
#   scripts/link-exit-proxy.sh exit-node <exit-node> # switch to another exit node
#   scripts/link-exit-proxy.sh status
#
# <exit-node> is a device that offers an exit node (`tailscale exit-node list`): the HP laptop
# (ananthu-hp-laptop-15-bs0xx) after `sudo tailscale set --advertise-exit-node` on it and approval in the Tailscale
# admin console (Machines → the laptop → Edit route settings → Use as exit node).
#
# The remote-desktop Chrome (ChatGPT pictures, the Instagram login yt-dlp borrows) also goes through this proxy:
# /usr/local/bin/chrome-here (source: scripts/chrome-here) starts it with --proxy-server, WebRTC kept inside the proxy and
# India time. The app's render Chrome (/usr/bin/google-chrome) does not use the proxy.
set -euo pipefail
DIR=/var/lib/tailscale-links
SOCK=/run/tailscale-links/tailscaled.sock
TS="tailscale --socket=$SOCK"

case "${1:-status}" in
  install)
    node="${2:-}"
    sudo tee /etc/systemd/system/tailscale-links.service >/dev/null <<EOF
[Unit]
Description=Tailscale (userspace) for reel link downloads: SOCKS5 127.0.0.1:1055 through an exit node
After=network-online.target
Wants=network-online.target

[Service]
ExecStart=/usr/sbin/tailscaled --tun=userspace-networking --socks5-server=127.0.0.1:1055 --state=$DIR/tailscaled.state --socket=$SOCK --port=0
RuntimeDirectory=tailscale-links
StateDirectory=tailscale-links
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF
    sudo systemctl daemon-reload
    sudo systemctl enable --now tailscale-links.service
    sleep 2
    # Opens no new inbound access: no SSH, no subnet routes; it only uses the exit node.
    # Prints a login link the first time; open it and approve this device in your tailnet.
    sudo $TS up --hostname=practireel-hub-links ${node:+--exit-node="$node" --exit-node-allow-lan-access=false} --accept-dns=false --shields-up
    ;;
  exit-node)
    sudo $TS set --exit-node="${2:?name the exit node}"
    ;;
  status)
    sudo $TS status || true
    echo "--- IP that YouTube / Instagram see through the proxy:"
    curl -s -m 20 --socks5-hostname 127.0.0.1:1055 https://ifconfig.me || echo "(proxy not answering)"
    echo
    ;;
  *) echo "usage: $0 install <exit-node> | exit-node <exit-node> | status" >&2; exit 2 ;;
esac
