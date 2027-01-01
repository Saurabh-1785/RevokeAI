# RevokeAI build log

- Read the implementation brief in full. Initial repository contained only the brief. No inference credentials detected. Targeting offline, single-worker FastAPI + SQLite, bundled React client and optional server-side model.
- **Complete for the mandatory local demo gates.** The final loopback service returned healthy at http://127.0.0.1:8000/ with no active session, epoch 1 and Offline mode. Restart with `bash scripts/start.sh`. See [README](README.md) for credentials and [DEMO](DEMO.md) for rehearsal steps.
- [Verification output](results/clean-check.txt) · [Browser run](results/browser.json) · [Screenshots](results/screenshots/) · [Benchmark](results/BENCHMARK.md)

## Final checks · 2027-01-01 UTC

| Gate | Evidence |
|---|---|
| Clean bootstrap | `bash scripts/clean-check.sh` passed from a fresh temporary directory with no venv, database, node_modules or bundle. Installed from locks with package caches. SQLite schema and seed on first run. Health and built index returned successfully. npm emitted an esbuild postinstall policy warning. Build and runtime succeeded. |
| Backend | `.venv/bin/python -m pytest -q` passed 30 tests in 1.83 seconds on the clean run. `.venv/bin/ruff check backend tests` passed. |
| Frontend | `npm --prefix frontend run build` passed TypeScript strict checking and Vite production bundling. No fixture secrets or restricted titles found in the public bundle scan. |
| Browser | `bash scripts/e2e.sh` with CHROMIUM_PATH pointing to the installed chromium_headless_shell-1248 executable. Chromium 156.0.8078.4, three contexts, seven checked visitor JSON responses, zero console errors. 15 real screenshots, including desktop, laptop, mobile and the right side of the mobile graph. |
| Official story | Verified initial account and cache hit, preview and revoke, timetable-only partial response, research access, public Spanish regeneration, working WAV playback, denial of the old audio ID, copied-report blocking, independent newspaper restoration of presence only, grant preview and reset. |
| Safety and rollback | Cache proof mismatch, repeated changes, in-flight answer and audio, simultaneous updates, stale preview, role escalation, cross-origin denial, load from SQLite, transaction failure and error redaction covered. |
| Behavioral audit | 22/22 passed at each of the three measured stages. After withdrawal and after adding the newspaper, 0 observed disclosures in 20 negative checks per stage. The auditor also detects a deliberately corrupted test response. |
| Comparison | `.venv/bin/python -m backend.benchmark` passed. Seed 2042, 25 events per size, 75 total, zero mismatches and zero false approvals observed. At 10,000 claims, 542 of 10,021 nodes visited at median. Median projection plus artifact invalidation detection took 2.0549 ms incremental and 35.1529 ms full. In-memory measurements exclude persistence and audit. |
| Git | Local milestone commits only. The supplied untracked REVOKEAI_MASTER_BUILD_SPEC.md remains intact and untracked. Generated database, dependencies and build bundle are ignored. |

## Remaining boundaries

- No live provider smoke was run because credentials were absent. Public ordering, malformed responses, timeout, privileged opt-in quote extraction, injected instructions and unverified quotes were exercised with stubs. The verified offline demo and benchmark made zero inference calls.
- Single local worker, synthetic accounts and data. Exact duplicate checking assists manual review. General text requires reviewer approval and separate permission. Spanish and narration cover the fixture. The ACL changes disclosure rights without retraining. Previously delivered data cannot be recalled. Polling may lag in inactive tabs.
- Optional training experiments, PDF/audio ingestion, a third audience and cloud deployment were left out. No mandatory local gate is blocked.

## Milestone history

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
- React TypeScript production build passed. Added per-role workspaces, lineage projections, import/review, admin simulator, audit results view and on-demand WAV playback via eSpeak NG. Updated TestClient transport. All 19 tests passed again.
- Ran `.venv/bin/python -m backend.benchmark`. 75 events across 100, 1,000 and 10,000 claims, zero mismatches with full evaluation. Results in results/BENCHMARK.md and corresponding JSON/CSV.
- Next — exercise the isolated demo in Chromium, inspect screenshots, rerun final tests and document setup.

## Browser checkpoint
- First Playwright run passed against isolated Uvicorn and Chromium 156.0.8078.4. Independent admin, staff and visitor sessions exercised the PS scenario, actual speech playback, stale audio denial, JSON review, reset, audit, benchmark, sign-out and mobile layouts.
- Captured 14 screenshots and checked eight public API responses during the revoked interval. No console errors. Screenshots inspected. Follow-ups — improve narrow-graph navigation, expand adversarial coverage and verify setup in a fresh directory.


## Release verification checkpoint
- Added verbatim suggestion validation, stale body suppression, explicit mobile graph navigation and stronger checks for protected URLs, artifacts and cache epochs. Reviewed actual screenshots and corrected mobile clipping.
- An early competing-writer test used independent ASGI event loops against one asyncio lock and timed out. The final test uses a barrier and two sessions on one worker event loop. Exactly one update commits and the stale writer receives 409. A browser harness URL error was also fixed by supplying the test server base URL. All final reruns passed.
- Final demo process launched with the README fast restart command. Verified /api/health, /api/auth/me and the built root page. The isolated rehearsals did not modify the demo database.
