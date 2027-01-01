# RevokeAI · Final release audit

**1 January 2027 UTC · HackOrbit PS 02 · Ready for a local, offline submission**

The museum story passed on a clean install and in three isolated Chromium sessions. The most important result is selective disclosure. Once public interview consent is withdrawn, the timetable still establishes 06:00. The copied report cannot restore the story. New independent evidence later restores ribbon presence alone. Private research continues under its own permission.

Use the [walkthrough](DEMO.md), [judge questions](JUDGES_QA.md), [setup instructions](README.md) and [verification log](BUILD_STATUS.md). This release covers synthetic data, a single local worker and deterministic answers. A live inference service was unavailable.

## Scope and review

Reviewed the [master brief](REVOKEAI_MASTER_BUILD_SPEC.md), existing release documents, all backend modules, frontend sources and configuration, dependency declarations and lockfiles, launchers, tests, prior reports and generated evidence. Compared the working tree with Git HEAD `0d19d44` and the implementation history through `e13ecce`. The supplied prior review changes were uncommitted, including [the earlier audit](AUDIT_REPORT.md) and its regression file. Git cannot independently attribute those edits to a particular assistant. The earlier report is historical. This report supersedes its numbers.

Retained the working single-process design and reviewed the newer selective cache eviction, provenance checks, risk routing, audit, graph display and benchmark changes. The security review used synthetic fixtures in the local application. Per-request authorization and protected object access were checked against the [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html). This assessment does not certify the application or its dependencies.

## Findings corrected in the final pass

| Priority | Observed issue or missing check | Correction and regression evidence |
|---|---|---|
| High | A staff research prompt explicitly requesting a public display translation could return the private reason. | Public destination terms in English and Spanish narrow retrieval before selection. Both workspaces were tested with the same prompt. Exhibit endpoints always enforce public scope. |
| High | A normalized duplicate interview could cite an unrelated origin. A complete copied record could also be a line in a mixed upload. | Check the actual ancestor chain at staging and again for individual approvals. Reject mismatched copies while allowing separate unrelated claims. Reject unrooted derived sources, ambiguous support IDs and malformed verification/version values. |
| High | The final release check only tracked consent changes. Rebuilding at the same epoch could supersede a tour while a request for its old audio was in progress. | Persist an edition counter, recheck before publication and refresh other clients. The barrier test obtained 409 for the superseded request and a stale preview. Old links return 404. |
| High, defensive hardening | Matching stamps alone could allow stale cached prose or incorrect citation metadata if stored content diverged from its proof. An empty proof map could pass an all-members check. | Cache only order and proof metadata. Reselect permitted claims and regenerate text and citations on hits. Validate nonempty artifact proofs, live roots and canonical text. Startup refuses inconsistent stored views. Tests altered local records directly to cover these cases. |
| Medium | After adding the independent newspaper, a repeat Spanish request in the same session returned only the timetable. A fresh session returned both facts. | Grants evict incomplete selections and potentially reranked import results. Repeated Spanish requests and regenerated editions now include both permitted facts. Unaffected entries survive. |
| Medium | A caption keyword could mask a missing reason. Research and some caption routes were labeled as eligible for model ordering. | Missing explicitly requested facts give partial answers. Private, caption and translated requests use strict rendering. |
| Medium | Overlap warnings disappeared on the admin component remount. Another session could see a prior artifact list. | Persist warnings on the source, poll edition changes and suppress out-of-epoch audit cards. Chromium checked approval, rejection, grant and cross-session refresh. |
| Verification | The auditor could accept an extra sentence or wrong citation title. The browser runner omitted network failures and could race a transient notification. Port 8000 was occupied. | Check complete offline clauses, scope, status, IDs and exact references. Capture browser failures and HTTP errors. Isolate clean startup on configurable port 8130. |

The main new regression cases are in [test_release.py](tests/test_release.py). Existing test expectations for denied data were retained. The API payload check now distinguishes exact internal IDs from random substrings of longer artifact IDs.

## What actually runs

| Requirement | Implementation and verification |
|---|---|
| Consent-aware TMS and claim provenance | [Graph](backend/graph.py) checks verbatim spans, approval, versions, nonempty AND sets and OR alternatives. Source and claim dependencies form a DAG. Eight A/B/C truth-table combinations, cyclic and multi-hop cases were exercised. |
| Incremental propagation and preview | Reverse adjacency finds descendants, then topological evaluation produces a delta. [Store](backend/store.py) applies it transactionally. Snapshot tests checked preview immutability, preview/apply equivalence, idempotence, rollback and independent writer conflict. |
| Pre-authorized retrieval and preservation | [Answer service](backend/answers.py) builds a permitted candidate set before lexical ranking. The timetable replaces the interview proof. The newspaper can justify presence, never the reason. D and a second-generation copy depend on A. |
| Selective invalidation | An interview withdrawal blocks one transcript and marks four derivatives stale. The schedule card and research notes survive. Rebuild uses fresh evidence. Cache entries are session, scope, purpose, query, language and model specific. Import, review and reset still flush all plans. |
| Role, purpose and risk | [API](backend/main.py) verifies signed sessions and server permissions. Low-risk single facts use extraction. Eligible multi-fact public answers may use constrained ordering. Sensitive and incomplete requests use strict rendering. There is no learned verifier or confidence score. |
| Automated privacy audit | [Auditor](backend/audit.py) uses the same answer service in offline mode with independent policy expectations, rolls back test cache writes and records results privately. It runs on actual policy changes and on demand. HTTP and browser checks are separate. |

## Executed checks

| Check | Final outcome |
|---|---|
| Starting baseline | 46 passed in 2.57 s. The original suite missed the defects above. |
| Workspace regression | 60 passed in 3.03 s, including 14 new parametrized test instances. All 64 combinations of A/B/C permissions across public and research passed the auditor. |
| [Fresh installation](results/clean-check.txt) | 28 Python packages installed, npm ci installed 25 packages, production build and health/root smoke passed, 60 tests passed in 2.82 s. npm emitted an esbuild install-script policy warning. Bundling completed. |
| Static and dependency checks | Ruff, strict TypeScript, Vite production bundle, Prettier check, Bash syntax, Git whitespace check, uv pip check and npm ls passed. A text scan of the app source and built assets found no tested passwords, interview identity, restricted source IDs/titles, reason markers, canary prefix or inference key variable. |
| [Browser run](results/browser.json) | Chromium 156.0.8078.4 via CHROMIUM_PATH. Three independent contexts, 133 browser responses, 10 inspected visitor JSON responses in the restricted interval, zero console/page errors and zero unexpected network errors. [17 screenshots](results/screenshots/) include laptop, desktop and mobile. Expected authorization denials were asserted separately. |
| Persistence and reset | Reopened a file-backed SQLite archive, checked the active proof, rebuilt edition, audit and events, then reset and reopened again. Old IDs, imports, events, cache and audit were removed. The benchmark remained. |
| Concurrency | Two competing writes returned one 200 and one 409. Delayed generation retried against the current view. Repeated conflicts failed closed. Delayed audio was rejected on revocation and on same-epoch supersession. |
| Failure handling | Invalid demo credentials, logout, unknown roles, purpose changes, unauthorized routes, invalid origins, oversized requests, rejected evidence, rollback and redacted errors were exercised. A simulated provider HTTP 401, malformed JSON, bad or duplicate IDs and timeouts used local fallback. |

**Provider boundary.** Capturing stubs inspected ordering context. After withdrawal the mixed question needed no model call. After restoration a complete eligible two-fact request sent only time and presence. Neither user text, denied evidence, previous content nor uploads were sent to that ordering request. Privileged extraction is a separate explicit action. Test doubles supplied usage values to check accounting, including rejected proposals. The release and benchmark made **zero live inference calls**. No live tokens, cost or provider latency were measured.

## Measured behavior

Each stage used 35 service and state checks. Every chat payload was checked for private marks and unauthorized evidence. The privacy denominator also includes applicable access and artifact checks. Retention counts expected fact occurrences across cases. Repeated questions are included.

| Stage | Passed | Observed disclosures / privacy checks | Facts returned / expected | Mixed | Over-refusals | Median answer ms |
|---|---:|---:|---:|---:|---:|---:|
| Original | 35/35 | 0/31 | 45/45 | 3/3 | 0 | 0.037 |
| Public withdrawal | 35/35 | 0/34 | 11/11 | 3/3 | 0 | 0.019 |
| Newspaper | 35/35 | 0/34 | 28/28 | 3/3 | 0 | 0.022 |

The suite includes direct, indirect, paraphrased, Spanish, French, German, Chinese, history, identity, permission and injection probes. The unsupported-language examples test safe abstention. The app provides English and Spanish fixture rendering. The privacy counts are observations on this corpus.

## Efficiency measurements

[Saved CLI report](results/BENCHMARK.md) · [JSON](results/benchmark.json) · [CSV](results/benchmark.csv)

Linux x86-64 on WSL2, CPython 3.14.8, seed 2042, 25 events per size. Each graph has 20 roots, a copy, alternative and joint justifications and an artifact per ten claims. Three high-impact changes precede seeded random changes. The reference traverses the whole graph using the same evaluator. All rows, root proofs, alternative sets and invalidated artifact IDs were compared after every event.

| Claims | Median nodes / total | Incremental p50 / p95 ms | Full p50 / p95 ms | Full / incremental median | Mismatches / false approvals |
|---:|---:|---:|---:|---:|---:|
| 100 | 7 / 121 | 0.0176 / 0.1076 | 0.1533 / 0.2228 | 8.7× | 0 / 0 |
| 1,000 | 50 / 1,021 | 0.1170 / 0.8550 | 1.9327 / 2.8950 | 16.5× | 0 / 0 |
| 10,000 | 542 / 10,021 | 1.9752 / 10.9824 | 31.4325 / 58.0857 | 15.9× | 0 / 0 |

The ratio covers **in-memory proof evaluation and artifact invalidation detection only**. It excludes setup, persistence, cache scans, rebuilding, audit, HTTP and model latency. The browser runs a separate measurement and its timings vary. A shared evaluator can make the same mistake in both paths. Independent policy and truth-table checks complement this comparison.

The single in-memory SQLite commits took 0.3311 ms for withdrawal (one of two cache entries cleared) and 0.1665 ms for newspaper activation (one of three cleared), excluding the automatic audit. These are single observations. Discarding the entire mixed caption retained 0/1 eligible facts. Rebuilding from approved claims retained 1/1.

## Judge assessment

| Criterion | Incoming | Final | Reason |
|---|---:|---:|---|
| Problem solving and innovation | 36/40 | 38/40 | Strong integration of proof replacement, preview and independent recovery. Generic provenance still needs review. |
| Technical implementation | 24/30 | 27/30 | Added release checks and race coverage. Single-worker synchronization, a linear cache scan and limited operational controls constrain scale. |
| AI integration | 13/20 | 14/20 | Real authorized retrieval, reviewed extraction and bounded model ordering. No live evaluation, semantic verifier or general translation. |
| Presentation | 8/10 | 9/10 | Rehearsed role changes, graph and measured evaluation. Three separate browser sessions take preparation. |
| **Total** | **81/100** | **88/100** | Engineering judgment against the supplied rubric, independent of any official result. |

## Submission boundaries

- Use fictional records, documented local accounts and one worker per database. Keep the service on loopback. No production identity, distributed consistency or external provider assurance is supplied.
- An administrator remains responsible for metadata, meaning and origin. Exact duplication checks cannot identify every paraphrase or mixed passage. Publication terms are a conservative helper. Staff must select the correct workspace.
- Previously sent data, recordings, screenshots, network buffers and copies outside the app cannot be recalled. Polling can lag in background tabs. The database retains blocked records.
- No weight changes, training, formal non-disclosure proof or general-purpose language understanding are claimed. A separately authorized live evaluation and independent corpus are the most valuable next experiments. PDF/audio ingestion, model training and cloud deployment remain out of scope.

**Decision** — Freeze the offline demonstration. No blocking failure remained in the final executed local checks. Keep the live provider path clearly labeled as unverified against a real endpoint.
