#!/usr/bin/env bash
set -euo pipefail

# Masar Web Proxy + Static IPv4 Tunnel Launcher
# Usage:
#   TUNNEL_PROVIDER=playit ./tunnel.sh          # Free static IPv4:Port via Playit.gg (recommended)
#   TUNNEL_PROVIDER=bore ./tunnel.sh            # Public IPv4:Port via bore.pub
#   TUNNEL_PROVIDER=pinggy ./tunnel.sh          # Public TCP/HTTP tunnel via Pinggy SSH
#   TUNNEL_PROVIDER=ssh SSH_TARGET=user@vps.ip REMOTE_PORT=8080 ./tunnel.sh

PORT="${PORT:-3000}"
HOST="${HOST:-0.0.0.0}"
TUNNEL_PROVIDER="${TUNNEL_PROVIDER:-playit}"
APP_PID=""

cleanup() {
  if [ -n "$APP_PID" ] && kill -0 "$APP_PID" 2>/dev/null; then
    kill "$APP_PID" 2>/dev/null || true
    wait "$APP_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

if [ ! -d "node_modules/next" ]; then
  echo "Installing dependencies first..."
  npm install --no-audit --no-fund
fi

if [ ! -f ".next/BUILD_ID" ]; then
  echo "Building Masar Web Proxy for production..."
  NODE_OPTIONS="--max-old-space-size=1024" npm run build
fi

echo "Starting Masar Web Proxy on ${HOST}:${PORT}..."
HOST="$HOST" PORT="$PORT" NODE_ENV=production node app.js &
APP_PID=$!

# Wait briefly for local HTTP server to become ready
for _ in $(seq 1 30); do
  if curl -s -o /dev/null "http://127.0.0.1:${PORT}/"; then
    break
  fi
  sleep 1
done

case "$TUNNEL_PROVIDER" in
  playit)
    if ! command -v playit >/dev/null 2>&1; then
      echo ""
      echo "Playit CLI is not installed yet."
      echo "Install it once from https://playit.gg/download (Linux/Termux/Windows), then re-run:"
      echo "  TUNNEL_PROVIDER=playit npm run start:tunnel"
      echo "In the Playit dashboard, create a TCP tunnel pointing to 127.0.0.1:${PORT} to get a static IPv4:Port."
      wait "$APP_PID"
      exit 0
    fi
    echo "Launching Playit.gg static IPv4 tunnel for 127.0.0.1:${PORT}..."
    playit
    ;;

  bore)
    if ! command -v bore >/dev/null 2>&1; then
      echo "Bore CLI not found. Install via: cargo install bore-cli (or download binary from github.com/ekzhang/bore)"
      wait "$APP_PID"
      exit 0
    fi
    BORE_SERVER="${BORE_SERVER:-bore.pub}"
    echo "Launching Bore IPv4 tunnel to ${BORE_SERVER} -> 127.0.0.1:${PORT}..."
    bore local "$PORT" --to "$BORE_SERVER"
    ;;

  pinggy)
    echo "Launching Pinggy tunnel -> 127.0.0.1:${PORT}..."
    ssh -p 443 -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30 -R0:127.0.0.1:"$PORT" a.pinggy.io
    ;;

  ssh)
    if [ -z "${SSH_TARGET:-}" ]; then
      echo "Set SSH_TARGET=user@YOUR_VPS_IPV4 (and optional REMOTE_PORT=8080) to use SSH reverse tunnel."
      exit 1
    fi
    REMOTE_PORT="${REMOTE_PORT:-8080}"
    echo "Opening SSH reverse tunnel ${SSH_TARGET}:${REMOTE_PORT} -> 127.0.0.1:${PORT}..."
    ssh -N -o ServerAliveInterval=30 -o ExitOnForwardFailure=yes -R "0.0.0.0:${REMOTE_PORT}:127.0.0.1:${PORT}" "$SSH_TARGET"
    ;;

  none)
    echo "Masar Web Proxy is running locally on http://${HOST}:${PORT} without a tunnel."
    wait "$APP_PID"
    ;;

  *)
    echo "Unknown TUNNEL_PROVIDER: ${TUNNEL_PROVIDER}. Supported: playit, bore, pinggy, ssh, none"
    exit 1
    ;;
esac
