#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ ! -x .venv/bin/python ]]; then
  if command -v uv >/dev/null; then uv venv
  else python3 -m venv .venv
  fi
fi
if command -v uv >/dev/null; then uv pip install --python .venv/bin/python -r requirements.txt
else .venv/bin/python -m pip install -r requirements.txt
fi
npm --prefix frontend ci --no-audit --no-fund
npm --prefix frontend run build
exec .venv/bin/python -m uvicorn backend.main:create_app --factory --host 127.0.0.1 --port "${REVOKE_PORT:-8000}" --workers 1 --no-access-log
