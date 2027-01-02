# RevokeAI build status

**Release verified on 1 January 2027 UTC for the local offline demo.** The [final audit](FINAL_AUDIT.md) supersedes earlier counts. Follow the [timed script](DEMO.md) and [technical Q&A](JUDGES_QA.md). The [README](README.md) contains credentials and endpoint details.

## Update · 2 January 2027

Added source-per-sentence answers, the before/after comparison, consent letter reading, model-assisted question matching and GitHub Actions. On Windows 11 with Python 3.14.2, 99 tests, 40 of 40 audit checks and the browser run passed. No live model call was made.

Added the classroom audience with a second speaker, and the speaker-name filter comparison from the problem statement. On Windows 11 with Python 3.14.2, 69 tests passed, the automatic audit passed 40 of 40, and the browser run passed in Chrome 159. The counts below and in the final audit describe the previous release.

## Reproduce the release

From the repository root use `bash scripts/start.sh` and open http://127.0.0.1:8000/. The initial launch needs package registry access. During this audit an existing listener occupied port 8000. It was left undisturbed. The new release was launched on http://127.0.0.1:8131/ using a separate `museum-release.sqlite`. Health returned ok, the root served the production bundle, and the unsigned session reported Offline at epoch 1, edition 0.

For a restart on the alternate port with dependencies and the bundle already installed, stop that instance first and run the following.

```bash
REVOKE_DB=museum-release.sqlite REVOKE_MODEL_KEY='' REVOKE_CHAT_URL='' .venv/bin/python -m uvicorn backend.main:create_app --factory --host 127.0.0.1 --port 8131 --workers 1 --no-access-log
```

Keep one worker per database. Demo reset clears imported material and starts a new epoch. The original `museum.sqlite` was left intact.

## Verification record

The machine ran Linux x86-64 on WSL2, CPython 3.14.8, Node 26.12.0 and npm 11.20.0. The browser binary was Chromium 156.0.8078.4. The Python and npm pins were unchanged.

| Command or check | Observed result |
|---|---|
| `.venv/bin/python -m pytest -q --tb=short` | 46 baseline tests passed. Final suite passed 60 tests in 3.03 s. Includes [14 release cases](tests/test_release.py) and the earlier [audit regressions](tests/test_audit_regression.py). |
| `.venv/bin/ruff check backend tests`, `uv pip check --python .venv/bin/python --no-cache` | Lint clean and all 28 installed Python packages compatible. |
| `npm --prefix frontend ls --depth=0`, `npm --prefix frontend run build` | Direct dependencies resolved. Strict TypeScript and Vite production build passed. |
| `cd frontend && node_modules/.bin/prettier --check src e2e.mjs` | All matched files passed. The project has no separate ESLint task. |
| `bash scripts/clean-check.sh` | [Fresh copy](results/clean-check.txt) installed both dependency sets, built the UI, seeded SQLite, served health and root on 8130, and passed 60 tests in 2.82 s. npm warned about esbuild install-script approval. |
| `bash scripts/e2e.sh` with CHROMIUM_PATH | [Final Chromium run](results/browser.json) used three sessions, 133 browser responses, 10 restricted-interval visitor payload checks and [17 screenshots](results/screenshots/). Zero console, page or unexpected network errors. |
| `.venv/bin/python -m backend.benchmark` | [75 source toggles](results/BENCHMARK.md), zero mismatches and zero observed false approvals. The 10,000-claim medians were 1.9752 ms incremental and 31.4325 ms full. |
| Behavioral service audit | 35/35 passed at every story stage. Observed disclosure counts were 0/31, 0/34 and 0/34. The full A/B/C policy matrix also passed across both audiences. |
| Release checks | Bash syntax, Git whitespace and app bundle marker scan passed. No provider credentials were configured. Model integration was exercised with test doubles only. |

The sandbox blocked the uv cache and loopback sockets. Local network-enabled reruns completed. The Playwright default binary was absent. This run used the following compatible installation. On another machine use the browser installation step in [README](README.md#tests-and-measurements).

```bash
CHROMIUM_PATH="$HOME/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell" bash scripts/e2e.sh
```

## Final changes and boundaries

- Verified the inherited work against Git HEAD `0d19d44`. The original working tree already contained uncommitted edits and the earlier audit. All changes are local for review. No history rewrite, push or deployment was performed.
- Corrected public-purpose handling, cache recovery after grants, duplicate ancestry checks, live artifact validation and same-epoch rebuild races. Added stricter audit expectations and browser coverage of import review, cross-session regeneration and restoration.
- The browser harness originally raced a success notification as it expired. The final reruns passed after making dismissal atomic.
- No live provider evaluation, training, general semantic verification, distributed workers or production authorization infrastructure. Use synthetic data only. See the [scope and results](FINAL_AUDIT.md).

## Milestone history

The notes below record earlier stages and their counts at the time. Use the verification record above for this release.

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

## Independent audit checkpoint · 2027-01-01
- Executed full specification, security, algorithmic, and browser audit documented in [AUDIT_REPORT.md](AUDIT_REPORT.md).
- Fixed: `Schedule card` empty-stamp generation when `B` is revoked; `ingest()` substring line offsets; `caption` suppressing `suspicious` flag; paraphrase/indirect-probe/accent-free Spanish retrieval gaps; provider `usage: null` and bool-token validation; non-int `Graph` offsets; missing security headers on early middleware errors and login timing; graph origin-inheritance SVG link, claim-to-claim edge column mapping, React keys, `Harbor Gazette` pending state, preview epoch labels, live mode dot, `Route:` badge, assistive overlap warnings, and benchmark `p95`/speedup/selective-cache reporting.
- Upgraded cache invalidation from global wipe to selective proof-aware eviction (`Store.stale_cache_keys()`).
- Expanded audit from 22 to 31 cases and pytest from 30 to 46 tests (`tests/test_audit_regression.py`). Also added superseded-artifact `STALE` marking in `Store.rebuild()`, markdown-fenced JSON stripping in `Provider._request()`, `median_ms` 4-decimal rounding in `audit.py`, `d.sources[selected] || d.sources[d.interview]` guard in `Admin.tsx`, and word-boundary ID matching in `frontend/e2e.mjs` (fixing a random UUID `bb04` substring false positive). Re-ran pytest (46/46), ruff, production build, bundle scan, benchmark (0 mismatches, 0 false approvals), and Playwright E2E (31/31 audit, 8 checked visitor payloads, 0 console errors, 15 screenshots).
