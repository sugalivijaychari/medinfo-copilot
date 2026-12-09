#!/usr/bin/env bash
# Run one of the backend commands with the environment's Python, from the backend folder.
#   ./run.sh fetch_labels [name ...]   download public labels and index them
#   ./run.sh eval [id-part ...]        golden questions through Claude (spends tokens)
#   ./run.sh reset_demo                clear cases and the audit trail
#   ./run.sh test                      the tests
set -euo pipefail
cd "$(dirname "$0")"

# Git Bash on Windows rewrites any argument that starts with "/" into a Windows path, which
# would turn "/api/health" into "C:/Program Files/Git/api/health". This switches that off; it
# does nothing on macOS or Linux.
export MSYS_NO_PATHCONV=1

# shellcheck source=scripts/environment.sh
source scripts/environment.sh
python="$PWD/$PYTHON"

if [ $# -eq 0 ]; then
  sed -n '2,6p' "$0" | sed 's/^# \{0,1\}//'
  exit 1
fi
command="$1"
shift
cd backend
if [ "$command" = "test" ]; then
  "$python" -m compileall -q scripts  # the scripts are not run by the tests; prove they parse
  exec "$python" -m pytest tests -q --doctest-modules app "$@"
fi
if [ ! -f "scripts/$command.py" ]; then
  echo "Unknown command: $command" >&2
  exit 1
fi
exec "$python" "scripts/$command.py" "$@"
