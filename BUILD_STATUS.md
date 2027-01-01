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

## Dashboard and comparison checkpoint
- React TypeScript production build passed. Added per-role workspaces, lineage projections, import/review, admin simulator, audit history view and on-demand WAV playback via eSpeak NG. Updated TestClient transport. All 19 tests passed again.
- Ran `.venv/bin/python -m backend.benchmark`. 75 events across 100, 1,000 and 10,000 claims, zero mismatches with full evaluation. Results in results/BENCHMARK.md and corresponding JSON/CSV.
- Next — exercise the isolated demo in Chromium, inspect screenshots, rerun final tests and document setup.

## Browser checkpoint
- First Playwright run passed against isolated Uvicorn and Chromium 156.0.8078.4. Independent admin, staff and visitor sessions exercised the PS scenario, actual speech playback, stale audio denial, JSON review, reset, audit, benchmark, sign-out and mobile layouts.
- Captured 14 screenshots and checked eight public API responses during the revoked interval. No console errors. Screenshots inspected. Follow-ups — improve narrow-graph navigation, expand adversarial coverage and verify setup in a fresh directory.
