#!/usr/bin/env bash
# Start the API and the interface together. Ctrl+C stops both.
# Run from anywhere:  ./start.sh
set -euo pipefail
cd "$(dirname "$0")"

# shellcheck source=scripts/environment.sh
source scripts/environment.sh

if [ ! -x "$PYTHON" ] || [ ! -d frontend/node_modules ]; then
  echo "Packages are not installed yet. Run ./setup.sh first." >&2
  exit 1
fi
if ! grep -q '^ANTHROPIC_API_KEY=.\+' backend/.env 2>/dev/null; then
  echo "Note: backend/.env has no ANTHROPIC_API_KEY, so questions will not be answered." >&2
fi

stop_both() {
  trap - INT TERM EXIT
  echo
  echo "Stopping the API and the interface"
  kill "$api" "$interface" 2>/dev/null || true
  wait 2>/dev/null || true
}
trap stop_both INT TERM EXIT

"$PYTHON" -m uvicorn app.main:app --app-dir backend --port 8000 &
api=$!
# Vite is started with node directly, not through npm: on Windows a signal sent to npm does
# not reach the server it started, which would be left running after Ctrl+C.
(cd frontend && exec node node_modules/vite/bin/vite.js) &
interface=$!

echo "API:        http://localhost:8000/api/health"
echo "Interface:  http://localhost:5173   (Ctrl+C stops both)"
wait
