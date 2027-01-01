#!/usr/bin/env bash
# Run from a new directory with no database, venv, node_modules or bundle.
set -euo pipefail
cd "$(dirname "$0")/.."
project=$(mktemp -d)
echo "Fresh copy at $project"
tar --exclude=__pycache__ --exclude=node_modules --exclude=dist -cf - backend frontend scripts tests pyproject.toml requirements.* | tar -C "$project" -xf -
cd "$project"
export REVOKE_MODEL_KEY='' REVOKE_CHAT_URL='' REVOKE_DB=museum.sqlite
export REVOKE_PORT=${REVOKE_CLEAN_PORT:-8130}
base="http://127.0.0.1:$REVOKE_PORT"
bash scripts/start.sh &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; wait "$pid" || true' EXIT
for n in {1..180}; do
  kill -0 "$pid"
  if [[ -f museum.sqlite ]] && curl -fsS "$base/api/health" 2>/dev/null; then
    curl -fsS "$base/" | grep -q '<title>RevokeAI'
    kill -0 "$pid"
    .venv/bin/python -m pytest -q
    echo 'Clean install, seed, health and frontend smoke passed.'
    exit 0
  fi
  sleep 1
done
exit 1
