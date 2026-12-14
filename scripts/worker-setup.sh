#!/usr/bin/env bash
# Vexel worker setup. Run as root inside the extracted bundle folder:
#   ./worker-setup.sh <SECRET at least 24 chars> [PORT=3200] [CAPACITY=50]
set -euo pipefail
SECRET="${1:?secret required}"; PORT="${2:-3200}"; CAP="${3:-50}"
[ ${#SECRET} -ge 24 ] || { echo "secret too short"; exit 1; }
DIR="$(cd "$(dirname "$0")/.." && pwd)"
command -v node >/dev/null || { curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && apt-get install -y nodejs; }
command -v ffmpeg >/dev/null || apt-get install -y ffmpeg git
cd "$DIR"; npm install --omit=dev --no-audit --no-fund
mkdir -p jadibts data/telegram
id vexbot >/dev/null 2>&1 || useradd -r -s /usr/sbin/nologin -d "$DIR" vexbot
chown -R vexbot:vexbot "$DIR"
cat > /etc/systemd/system/vex-worker.service <<UNIT
[Unit]
Description=Vexel worker (WhatsApp sessions)
After=network-online.target
[Service]
User=vexbot
WorkingDirectory=$DIR
Environment=VEX_ROLE=worker
Environment=VEX_WORKER_SECRET=$SECRET
Environment=VEX_WORKER_PORT=$PORT
Environment=VEX_WORKER_CAPACITY=$CAP
ExecStart=$(command -v node) index.js
Restart=always
RestartSec=5
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload; systemctl enable --now vex-worker
echo "worker started on port $PORT, capacity $CAP"
