#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

PORT="${1:-8765}"

if [ ! -f "maktaba.db" ]; then
    echo "[ERROR] maktaba.db was not found:"
    echo "        $(pwd)/maktaba.db"
    echo "Run build_db.py first to create the database."
    exit 1
fi

if ! command -v python3 >/dev/null 2>&1; then
    echo "[ERROR] Python 3 was not found in PATH."
    exit 1
fi

URL="http://127.0.0.1:${PORT}/"

echo
echo "  Maktaba - local Islamic library"
echo "  Server:   ${URL}"
echo "  Database: $(pwd)/maktaba.db"
echo
echo "  Press Ctrl+C to stop."
echo

python3 app.py --db "maktaba.db" --port "${PORT}" &
SERVER_PID=$!

cleanup() {
    kill "${SERVER_PID}" 2>/dev/null || true
}
trap cleanup EXIT
trap 'exit 0' INT TERM

sleep 1
if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "${URL}" >/dev/null 2>&1 || true
fi

wait "${SERVER_PID}"
