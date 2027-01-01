# RevokeAI build log

- Read the implementation brief in full. Initial repository contained only the brief. No inference credentials detected. Targeting offline, single-worker FastAPI + SQLite, bundled React client and optional server-side model.
- In progress — install dependencies, implement evidence and policy engine, then test the official scenarios.
- Pending — browser app, privileged auditor, reference comparison, clean setup check, screenshots and rehearsal.

## Evidence engine checkpoint
- Installed pinned Python and npm dependencies. Python 3.14.8 via uv, Node 26.12.0.
- Implemented WAL persistence, deterministic synthetic graph, sparse projections, rollback, previews, versioned derivatives, proof-aware answers and cache.
- Ran `.venv/bin/python -m pytest -q` — 11 passed. In-memory withdrawal affected five artifacts and regenerated the timetable-only Spanish caption.
- Next — session/API integration, concurrency and scenario tests, browser dashboard, audit and benchmarks.

## HTTP checkpoint
- Added signed, revocable demo sessions, origin/header checks, final ASGI epoch gate, purpose-scoped reads, verified generation fallback, text ingestion/review and 17 automatic audit cases.
- The sandbox stalled asyncio socket wakeups. Re-ran `timeout 60 .venv/bin/python -m pytest -q --tb=short` with network-capable local execution. 19 passed, one Starlette TestClient dependency deprecation warning.
- Corrected an over-broad identity intent for “whose honor”. Next — browser, benchmark, full rerun.
