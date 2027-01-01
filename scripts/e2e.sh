#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export REVOKE_DB=:memory: REVOKE_MODEL_KEY='' REVOKE_CHAT_URL=''
port=${REVOKE_TEST_PORT:-8129}
.venv/bin/python -m uvicorn backend.main:create_app --factory --port "$port" --host 127.0.0.1 --no-access-log &
server=$!
trap 'kill "$server" 2>/dev/null || true; wait "$server" || true' EXIT
for n in {1..50}; do
  kill -0 "$server"
  if curl -fsS "http://127.0.0.1:$port/api/health" 2>/dev/null; then break; fi
  sleep .15
done
kill -0 "$server"
export BASE_URL="http://127.0.0.1:$port"
cd frontend
npm run e2e
