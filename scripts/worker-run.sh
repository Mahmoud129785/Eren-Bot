#!/usr/bin/env bash
# Kaneki worker, outbound mode, for panels and hosts with no open port.
# Usage: ./scripts/worker-run.sh <WORKER_ID> <SECRET 24+ chars> [CAPACITY=50] [MAIN_URL=https://kb.vexeldev.bond]
# Run from the extracted bundle folder (the one with index.js) after `npm install --omit=dev`.
set -euo pipefail
export VEX_ROLE=worker
export VEX_WORKER_ID="${1:?worker id}"
export VEX_WORKER_SECRET="${2:?secret}"
export VEX_WORKER_CAPACITY="${3:-50}"
export VEX_WORKER_PULL="${4:-https://kb.vexeldev.bond}"
mkdir -p jadibts data/telegram
exec node index.js
