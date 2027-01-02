# RevokeAI · Revocable Intelligence

[![Tests](https://github.com/Saurabh-1785/RevokeAI/actions/workflows/ci.yml/badge.svg)](https://github.com/Saurabh-1785/RevokeAI/actions/workflows/ci.yml)

A local museum archive that can withdraw a speaker’s permission, explain which claims survive and rebuild public materials from independently authorized evidence. All people, statements and accession data in the fixture are fictional.

**HackOrbit PS 02 · The interview that lived on**

Withdraw the interview and the ferry still departs at 06:00 according to the timetable. A copied report loses its authority with the interview. An independent newspaper later restores the fact that the crowd carried blue ribbons. The reason stays private.

[2-minute demo](DEMO.md) · [Side-by-side frontend review](results/UI_REVIEW.html) · [Judge questions](JUDGES_QA.md) · [Final audit](FINAL_AUDIT.md) · [Build status](BUILD_STATUS.md)

![Consent and evidence dashboard](results/screenshots/overview.png)

Press **Ctrl+K** or **Cmd+K** to find a page or focus public chat. The address contains only a page name, such as `#/before-after`. Back and refresh respect the signed-in role. The interface follows your device’s dark theme and reduced-motion preferences.

On **Overview**, follow Lina’s story from the original archive to **Compare answers**. Preview each change before applying it. The graph highlights the affected records and names the new source for a surviving fact. The summary uses the selected audience’s event trace. Reduced motion shows the result immediately.

## How it answers the problem statement

| The problem asks | RevokeAI | See it in |
|---|---|---|
| “Please take my story out of the public tour and chatbot… You can keep it for staff research.” | Reads the letter, quotes the words behind each proposed change, and waits for an admin to preview and apply it | Overview → Read consent letter |
| Does an answer still have a legitimate source for this audience, at this time? | Rebuilds each answer from facts with a currently allowed source | Public chat |
| “An answer may depend on whose account supports each sentence” | Every sentence carries its own source | Any chat answer |
| Compare the same questions before and after withdrawal | Replays one question for four audiences at three stages and counts surviving private details and lost facts | Before & after |
| Compare with filtering only by the speaker’s name | Measures both against source-based removal | Benchmark |
| Another speaker allows classroom use but forbids public use | A separate classroom audience with its own permissions | Classroom |

![The same question before and after the withdrawal](results/screenshots/compare.png)

```mermaid
flowchart LR
  L[Speaker's letter] -->|proposed change| P{Admin previews<br/>and applies}
  P --> G[Evidence graph]
  S[Interviews, timetable,<br/>newspaper, copies] --> G
  G --> V1[Public view]
  G --> V2[Classroom view]
  G --> V3[Research view]
  V1 & V2 & V3 --> R[Answer builder]
  Q[Question] --> R
  M[Optional AI model] -.->|picks or orders<br/>allowed public facts| R
  R --> C[Recheck permissions] --> A[Answer with a source<br/>for each sentence]
```

## Run locally

Use Bash, Python 3.11+ with venv or uv, and Node.js 22.12+ with npm. The verified machine ran Linux x86-64 under WSL2, CPython 3.14.8, Node 26.12.0 and npm 11.20.0. The first install needs package registry access. No inference key or separate database is required.

```bash
bash scripts/start.sh
```

Open **http://127.0.0.1:8000/**. If the port is occupied, run `REVOKE_PORT=8131 REVOKE_DB=museum-release.sqlite bash scripts/start.sh` and open **http://127.0.0.1:8131/**. Give concurrent instances separate database files. The launcher installs pinned dependencies, builds the React client, creates the SQLite tables and fixture if absent, and serves everything on loopback. Stop with Ctrl+C. For a fast restart with dependencies and bundle in place, run the following from the repository root.

```bash
.venv/bin/python -m uvicorn backend.main:create_app --factory --host 127.0.0.1 --port 8000 --workers 1 --no-access-log
```

| Select account | API username | Local demo password | Scope |
|---|---|---|---|
| Administrator | admin | 123456 | Consent, privileged graph, imports, artifacts and evaluation |
| Museum staff | staff | 123456 | Research and public exhibit |
| Public visitor | visitor | 123456 | Public chat and authorized editions |

These are documented synthetic demo accounts. The sign-in page fills in the shared password. Set `REVOKE_ADMIN_PASSWORD`, `REVOKE_STAFF_PASSWORD` and `REVOKE_VISITOR_PASSWORD` before exposing the app publicly. Keep the service local. Use separate browser profiles for simultaneous roles. Sessions are signed, HTTP-only, SameSite Strict and expire after eight hours or a server restart. Logging out removes the session on the server. The server accepts same-origin JSON writes with a custom header. Conversations live in memory and clear on navigation, logout or a detected policy change. Select a citation number to see exactly which sentence it supports. Public chat and exhibit pages avoid echoing free-form questions because a question can itself contain a private detail. Staff can expand **Technical details** for routing and timing.

### Release evidence

The current suite has 99 tests, all passing. The earlier [clean install](results/clean-check.txt) passed the 60 tests that existed then. The [Chromium run](results/browser.json) exercised separate administrator, staff and visitor sessions and produced [screenshots](results/screenshots/). Each of the three stages passed 40 offline checks. These results cover the synthetic fixture. The optional model adapter was tested with controlled responses only.

The [CLI benchmark](results/BENCHMARK.md) matched full recomputation across 75 events. At 10,000 claims the median in-memory update took 3.9009 ms versus 65.3931 ms for a full traversal on a Windows 11 machine. The comparison excludes SQLite, cache scanning, audit and regeneration. Browser benchmark runs measure the local machine again.

### Compared with filtering by speaker name

After the withdrawal, hiding every item that names Lina still serves 11 of 13 private facts, because the transcript, captions, audio script, cached answer and copied report never mention her. Discarding every document she contributed to serves none, but keeps only 1 of 5 public facts. RevokeAI serves 0 of 13 and keeps 5 of 5. See [the report](results/BENCHMARK.md) or **Benchmark** in the app. The counts cover this fixture only.

### A second speaker

Mateo describes the same crowd. He allows classroom use and forbids public use. After Lina’s withdrawal, staff in **Classroom** can still say the crowd carried blue ribbons, citing Mateo. Visitors cannot. Lina never agreed to classroom use, so her reason stays out of lessons. Databases created before this audience was added are refused at startup. Set `REVOKE_DB` to a new file.

### Reading a consent letter

The offline reader matches plain English wording. A refusal wins over a permission for the same audience unless the letter states an exception, and unclear sentences are returned for a person to decide. With a configured provider, an admin can choose to send the letter to the model instead. The server accepts only known audiences and exact quotations. Both paths only propose changes.

### Before and after

The comparison runs on a fresh in-memory copy of the fixture, always offline, so it never alters the live archive and does not include imported sources. Its verdicts read source permissions directly instead of trusting the graph projection. Select an audience or **Changes only** to narrow the comparison. Totals always cover the entire replay. On phones select a stage above the table. **Inspect** opens the proof for a source or artifact. **Audit lab** groups cases and lets you search expected and observed answers.

### Reset and development

The default database is `museum.sqlite` in the launch directory. Override it with `REVOKE_DB` before startup. **Reset demo** replaces the fixture, imported material, cached answers, audit and event history. It advances the epoch and preserves the latest benchmark. The E2E script always uses a separate in-memory database. For frontend hot reload, start the backend, then run `npm --prefix frontend run dev` and open the local Vite address. Use a single backend process for each database.

## How evidence becomes an answer

1. [graph.py](backend/graph.py) validates source spans, versions, non-empty supports and a directed acyclic graph. Claims require approval. Every member in a justification must hold. Each alternative justification is sufficient on its own. A copied source must also have an authorized origin. Deterministic support order picks a root proof.
2. [store.py](backend/store.py) keeps the topology and three projections in memory. SQLite WAL persists versioned JSON records, per-audience proof rows, policy and edition counters, events and cached claim orderings. Startup checks persisted projections against a fresh evaluation. The length of a row’s valid support list is its support count. The proof stamp incorporates member versions, selected justification and policy revisions. Each derivative stores the exact proof for each claim plus its parent generation. Static audio files are never created.
3. Preview evaluates only descendants of the changed source against a read-only overlay. Apply requires the base epoch. The UI also submits the edition number so a concurrent rebuild invalidates an old preview. One transaction updates policy, affected rows, stale or blocked generations, selectively invalidated cache entries and the event record. A failure rolls back and reloads the committed view. Policy edits propagate incrementally and scan cached plans for changed proof stamps in the affected scope. Grants also evict incomplete selections and lexical import results that may gain new evidence. Unaffected `PRIVATE_RESEARCH` and `PUBLIC` timetable-only cache entries survive with live stamp re-validation. Import, review and reset rebuild the topology and all projections and flush the cache globally.
4. [answers.py](backend/answers.py) uses the server-derived role and purpose to select a projection **before** ranking. English and Spanish intents (including accent-free Spanish and common paraphrase/probe terms) handle the fixture, with token overlap for general approved imports. Missing facts produce a neutral partial answer or abstention. Staff exhibit requests always use the public view. Explicit English or Spanish publication terms also narrow staff research requests to public evidence. Risk-adaptive routing classifies requests as `strict`, `grounded`, or `extractive`. Requests flagged as suspicious, incomplete, private, or translated use strict local rendering. A configured provider can order eligible English clauses for complete public multi-fact `grounded` requests. Only a permutation of the permitted IDs is accepted. When a public question matches no built-in topic and no probe term, a configured provider may instead match it to approved public facts (`interpreted`). It sees the question and up to 60 currently approved public claims, and returns claim IDs plus whether they fully answer the question. The server validates the IDs and rechecks the policy. Model prose never reaches the visitor.
5. The service reselects authorized claims on cache hits, validates the stored order and proof stamps, and rebuilds text and citations locally. Generation retries once on a policy conflict and then fails closed. [main.py](backend/main.py) buffers API responses and serializes final session and epoch checks and ASGI publication with policy writes. No streaming begins before verification. Rebuilding selects currently permitted claims from scratch. Fixed Spanish templates feed [offline eSpeak NG narration](backend/speech.py). The player requests current WAV bytes by protected ID. Polling every 1.2 seconds clears displayed answers and stops playback on an observed consent change. A separate edition counter refreshes exhibits and protects in-flight audio when a new version replaces it at the same epoch.
6. [audit.py](backend/audit.py) tests the same answer service after consent changes, including newspaper activation. Expectations are computed from fixture policies separately from the graph. Audit cache writes run in a rolled-back savepoint. Admin reports contain synthetic ground truth and observed behavior. Public clients cannot fetch them.

### Import and optional inference

**Sources → Import document** accepts pasted synthetic text, TXT, Markdown, a JSON array of strings or a JSON object with a string `body`. Enter a title and explicitly confirm independence or select a parent source. The offline path stages up to 50 distinct nonempty lines with exact character offsets. Review each evidence span and approve or reject it. Grant the desired policy separately through Consent control. Neither approval alone nor permission alone suffices. An exact normalized duplicate document, including one used as a claim inside a mixed upload, requires a matching ancestor. Reimport copied segments separately with the correct origin. Overlap warnings help review other independent uploads. An admin must assess paraphrases, independence, metadata and entailment. Imported statements remain separate and do not automatically merge into the curated museum claims.

Optional live mode uses a server-side HTTPS Chat Completions-compatible endpoint with a bearer key. Set `REVOKE_CHAT_URL` to the full chat completions URL, `REVOKE_MODEL` to an accessible model ID and `REVOKE_MODEL_KEY` to a valid inference key. Export these variables in the launching shell. The supplied `.env.example` is a template. A local .env is ignored by Git. On Windows, `powershell -ExecutionPolicy Bypass -File scripts\start.ps1` loads its `REVOKE_*` values and starts the app. With `start.sh`, load it into the shell explicitly. No key belongs in the frontend.

- **Live enabled** indicates configuration only. Each answer reports its mode, service latency and provider attempts. A cache hit reuses its original ordering mode and needs no new call. The API reports validated usage for the selected response in `tokens` and the sum of known usage across ordering attempts in `reported_tokens` when complete. Missing usage stays null. Invalid JSON, unapproved IDs, timeouts and provider errors fall back to approved clauses. Each HTTP operation uses a five-second timeout and no automatic retries.
- **Send for extraction** is a separate opt-in administrator action. Only the submitted synthetic document is sent for this request. The app validates unique verbatim spans and requires human review. An invalid suggestion can be replaced with offline line review. The public ordering request only sends selected, authorized fixture claims. The question-matching request also sends the visitor's question and approved public claims, which can include approved imported sentences. Both exclude chat history, withdrawn or unapproved claims, source documents and audit data. Research questions are never sent. A consent letter is sent only when an admin ticks the box for it.
- To smoke-test with your own authorized provider, ask the first public suggestion from a fresh administrator session and expand **Technical details**. In the administrator import form, try a short synthetic paragraph and inspect the pending quotes before approving. Live requests may incur charges. No live call was made during this build.

## Tests and measurements

Run after setup. Clear provider variables in the test shell so ordinary tests stay offline. Browser tests require a Playwright Chromium installation or a compatible executable specified with `CHROMIUM_PATH`.

```bash
unset REVOKE_MODEL_KEY REVOKE_CHAT_URL REVOKE_MODEL
.venv/bin/python -m pytest -q
.venv/bin/ruff check backend tests
npm --prefix frontend run build
(cd frontend && npx playwright install chromium)
bash scripts/e2e.sh
.venv/bin/python -m backend.benchmark
```

The E2E script uses port 8129 by default, configurable with `REVOKE_TEST_PORT`. It launches three isolated contexts, checks API payloads, the DOM, browser errors, actual WAV playback, stale links, import, reset and narrow layouts. It writes [browser.json](results/browser.json) and [screenshots](results/screenshots/). To exercise installation in a fresh temporary directory, run `bash scripts/clean-check.sh` on a separate port (8130 by default, configurable with `REVOKE_CLEAN_PORT`). This additionally needs curl and tar.

The CLI writes [the report](results/BENCHMARK.md), [CSV](results/benchmark.csv) and [JSON](results/benchmark.json). **Benchmark → Run benchmark** runs the same comparison and stores that run in SQLite. In-memory timings compare projection and artifact invalidation against a full traversal of the identical graph. Single in-memory SQLite commit timings and fixture behavior are reported separately. The Overview activity timer stops before writing the event and committing the transaction. Latencies vary with hardware and load.

### API map

Every route is under `/api`. For writes send a JSON body, `X-Revoke: 1` and the signed session cookie after login. Send an empty JSON object for actions without arguments.

| Routes | Use |
|---|---|
| GET health, auth/me · POST auth/login, auth/logout | Login takes username and password |
| GET public/sources · POST chat | Chat takes question, purpose (visitor, research, classroom or exhibit) and language (en or es) |
| GET artifacts, artifacts/{id}, artifacts/{id}/audio · POST artifacts/translate | Default scope is public. Staff can request research lists or items with the purpose query parameter. Translation always uses public scope |
| GET admin/graph, admin/sources, admin/artifacts, admin/events | Management data and privileged traces |
| POST admin/consent/preview, admin/consent/apply | Send source_id, audience (PUBLIC, PRIVATE_RESEARCH or CLASSROOM) and allowed. Apply takes expected_epoch and optional expected_edition from preview. Stale values return 409 |
| POST admin/consent/letter, admin/compare | Letter takes source_id, letter and optional use_model, and only proposes changes. Compare takes question and language |
| POST admin/scenarios/add-newspaper, admin/scenarios/reset | Newspaper takes expected_epoch. Preview the newspaper with its graph ID, allowed and stage set true |
| POST admin/suggestions, admin/sources, admin/claims/review | Optional quote extraction takes body. Import takes title, body, origin or independent confirmation and optional quotes. Approval requires claim_id, approve and evidence_checked |
| POST admin/audit/run, admin/benchmark/run · GET admin/audit/results, admin/benchmark/results | Privileged local evaluation |

## Scope and attribution

The engineering contribution is the integration of proof replacement, sparse audience projections, selective proof-aware cache invalidation, revocation simulation, verified publication and reproducible behavioral checks. This is application-level access control. It leaves model weights unchanged. Evidence and blocked generations remain in the local database. The app cannot recall screenshots, previously delivered bytes, network buffers, already heard audio or copies held elsewhere. Browser polling can lag, particularly in background tabs. The demo trusts the local machine, review decisions and configured provider. Use synthetic data only. It supplies no production identity management, distributed revocation guarantees, general semantic verification or proof of non-disclosure.

Conceptual influences include [de Kleer’s assumption-based TMS](https://doi.org/10.1016/0004-3702(86)90080-9), [TOFU](https://arxiv.org/abs/2401.06121) and [mixed forget/retain evaluation](https://blog.ml.cmu.edu/2025/04/18/llm-unlearning-benchmarks-are-weak-measures-of-progress/). [SISA](https://arxiv.org/abs/1912.03817) and [LoRA](https://arxiv.org/abs/2106.09685) are background reading for optional research extensions. No training experiments are part of the demo.

Built with FastAPI, Pydantic, Starlette, Uvicorn, itsdangerous, SQLite, HTTPX, React, TypeScript, Vite, Lucide, Inter via Fontsource, eSpeak NG via espeakng-loader, pytest, Ruff, Prettier and Playwright. See the Python requirements and npm lockfile for versions.
