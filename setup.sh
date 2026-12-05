#!/usr/bin/env bash
# One-time setup: the Python environment, the packages for both halves, and backend/.env.
# Run from anywhere:  ./setup.sh
set -euo pipefail
cd "$(dirname "$0")"

# The launcher "py" exists on Windows; elsewhere the interpreter is python3.
if command -v py >/dev/null 2>&1; then
  create_environment=(py -3.12 -m venv)
else
  create_environment=(python3 -m venv)
fi

# shellcheck source=scripts/environment.sh
source scripts/environment.sh

if [ ! -x "$PYTHON" ]; then
  echo "Creating the Python environment in backend/.venv"
  "${create_environment[@]}" backend/.venv
fi
echo "Installing Python packages"
"$PYTHON" -m pip install --quiet --upgrade pip
"$PYTHON" -m pip install --quiet -r backend/requirements.txt

echo "Installing frontend packages"
(cd frontend && npm install --no-audit --no-fund)

if [ ! -f backend/.env ]; then
  cp backend/.env.example backend/.env
  echo "Created backend/.env. Put your Anthropic API key in it before starting."
fi
echo "Done. Next: ./start.sh"
