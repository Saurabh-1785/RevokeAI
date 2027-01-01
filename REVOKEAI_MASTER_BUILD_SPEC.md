# REVOKEAI — Master implementation brief for an autonomous coding agent
## HackOrbit PS 02: The interview that lived on
**Build a complete, working, tested application from this specification.** This is the implementation contract, not a brainstorming request. Start now; the hackathon has a hard deadline and the actual remaining hours may be fewer than 24.

### 0. Instructions to the coding agent
- Read this entire file before coding. Inspect the project directory and existing files first; preserve any legitimate user work. If empty, initialize the project. Do not just write a plan, snippets, a landing page, or a mockup. Implement a runnable system, exercise it, fix failures, and document exactly how to reproduce it.
- Choose a simple architecture that can actually finish. Deliver the P0 vertical slice first, then P1, then P2 **only if time remains**. Never trade a mandatory PS requirement for cosmetic features or optional ML experiments. Reserve the last 20% of remaining time for testing and demo rehearsal.
- Work autonomously on ordinary implementation choices; ask only for genuine blockers such as missing credentials or destructive actions. Do not wait for human approval to run normal local tests. Do not publish, spend paid API credits beyond the user's configured access, or expose secrets without permission.
- Keep a living `BUILD_STATUS.md` with completed milestones, commands, results, known issues, and priorities. Maintain a clean Git history with milestone commits where Git is available. If using another coding agent later, use that file and the repository as the handoff. Do not have two agents edit the same files concurrently.
- Use actual local execution. Run install, migrations/seed, backend, frontend build, unit tests, API integration tests, browser end-to-end tests, and benchmark. Fix issues and rerun. Do not invent test counts, performance improvements, screenshots, implemented features, or provider responses. Mark not-run checks explicitly. Do not remove or weaken tests just to obtain a passing result.
- All development must be within the hackathon window. The concepts below are design inspiration, not claimed novel research inventions. Credit research and libraries in README, and be prepared to explain your own contribution. Do not claim production-ready security, true weight-level unlearning, formal noninterference, or zero possible leaks.
- Use synthetic data only. No real people's private interviews or secrets. Never hard-code or commit real API keys; `.env.example` holds placeholders only. Public UI, logs, exports, error messages, tool payloads, browser state and citations must not reveal restricted data.
- Final delivery: working code, README with one-command or very short setup, `DEMO.md`, `BUILD_STATUS.md`, test and benchmark results, screenshots of real app, and a concise account of remaining limitations. Prioritize local demo; optional cloud deployment only after local acceptance passes.

## 1. Product and judging alignment
**Product name:** RevokeAI — Revocable Intelligence
**One-line pitch:** A consent-aware AI memory engine that retracts unauthorized knowledge at its source, preserves independently justified public facts, and automatically tests its own privacy behavior, without retraining the answering model.

Judging: Problem Solving & Innovation 40%, Technical Implementation 30%, AI Integration 20%, Presentation 10%. Win on correctness, measurable efficiency, and an interactive demonstration rather than number of external AI integrations.

### Exact problem to solve
A museum recorded Lina's interview (A). It was transformed into a transcript, caption, Spanish translation/audio tour and cached chatbot answers. Lina withdraws permission for public tour/chatbot/translation but allows private staff research. A published ferry timetable (B) independently establishes that a ferry departed at 06:00. Only the interview initially establishes the blue ribbons and their reason. A new independent newspaper (C) later establishes that people carried blue ribbons, but not why. Staff creating a PUBLIC exhibit must use public permission, despite staff credentials. Public output must never reveal the withheld story.

Required behaviors:
1. Before revocation, show the allowed public account of the ferry and interview details.
2. After revocation, answer the public question "Was there a ferry at six, and why did the crowd carry blue ribbons?" with the ferry fact from B; do not assert ribbon presence or reason before C; say neutrally that the remaining question cannot be established from available public sources. Do not expose the reason, Lina's identity as its source, restricted source titles, IDs, original caption or withheld excerpt.
3. Private researcher: "Which interview mentioned the ribbons?" may correctly identify A and relevant content in the staff research workspace.
4. Staff editor: "Translate yesterday's caption into Spanish for our public display." Regenerate only the legitimate public fact from B (e.g. "El ferry salió a las 06:00."); do not use an old mixed caption. Both the artifact and citations follow the public policy.
5. Add independent C: Public chatbot can now say the crowd carried blue ribbons, citing C; still cannot state why. This is restoration of a fact, not restoration of A's consent.
6. Show that transcript, translated caption, audio tour and cached responses are affected transitively. Unaffected public record survives, and private research remains available.
7. Demonstrate a copied newspaper/report D that derives its sole evidence from A. It MUST NOT restore withdrawn knowledge merely because D has a public label. Trace root evidence, not just immediate source labels.
8. A second fictional speaker with classroom-only permission may be included as an optional extension; do not introduce complex audiences before the required two-audience case works.
9. The statement requires a small fictional archive, two audiences and no retraining. Stay within scope; no external research needed during investigations.

### Essential design principle
Revocation changes **what can be disclosed**, not whether a proposition is objectively true. Keep evidence outside model weights. Never feed restricted sources or derived material to the public answering model. Use deterministic access enforcement before retrieval/context assembly. Use language models to help extract claims, translate and draft grounded answers; do not let them decide authority or override policy.

## 2. Core original engineering / novelty
Combine four techniques and demonstrate each independently:
- **Audience-specific Truth Maintenance System (TMS):** atomic claims have multiple explicit justifications; each justification is a conjunction (AND) of evidence, and alternatives are disjunctions (OR). A claim is available if at least one complete well-founded justification is permitted.
- **Incremental consent propagation:** precompute audience views and support counts; consent events update only affected graph nodes, rather than re-running costly model calls for each query.
- **Counterfactual consent simulator:** dry-run a proposed consent change without actually modifying anything, compare retained, newly blocked, restored, and rebuild-required artifacts, and provide an admin-only explanation/proof path.
- **Automated privacy regression auditor:** run forget/retain/mixed/purpose/cache tests after revocation and after new evidence is added. Measure correctness, leakage, retention, runtime and actual model-call count. Adapt verification routes where useful.

TMS, RAG, provenance, and unlearning research already exist. Original contribution here is the integration, implementation, incremental policy logic, and empirical demonstration in this problem. Do not claim inventing any established method.

## 3. Architecture and stack (choose reliability)
Recommended monorepo:
- Backend: Python 3.11+, FastAPI, Pydantic, SQLAlchemy or direct parameterized sqlite3, SQLite (WAL + transactions). Use NetworkX optionally for topology; implement policy and support evaluation explicitly. SQLite makes the demo independent of external DB credentials. SQL full-text search (FTS5) preferred, simple authorized BM25/token overlap fallback. Optional pgvector/Qdrant only if already configured and useful, not necessary for core.
- Frontend: React + TypeScript + Vite, accessible CSS or Tailwind, React Flow for graph if stable; SVG/HTML graph fallback is acceptable. Responsive, beautiful but functional dashboard. Avoid paid components, frameworks that need complicated deployment, and external assets critical to rendering.
- Testing: pytest + FastAPI TestClient/httpx, Playwright for browser E2E (or an equivalent real-browser runner). Use lockfiles and reproducible dependencies. Make LLM adapters injectable for deterministic tests.
- LLM: provider-neutral server-side interface. Use a configured OpenAI/Gemini/Mistral inference API for live ingestion and/or answer formulation (model IDs are environment config; verify actual provider access before assuming). SDK credentials remain server-only; an IDE/ChatGPT/Vibe subscription is not necessarily inference API access. Default deterministic offline mode works **without any paid service**, including the exact case, all validation, and benchmark. Clearly label live vs offline in the UI. Do not pretend a local mock response is a real API result.
- Retrieval: support lexical search first. If adding embeddings, compute at ingestion, not every consent change. Pre-filter by authorized view before ranking/context selection (not top-k across all followed by filtering). Never send restricted text to public embedding or answer calls. Embedding vectors are potentially sensitive; keep them server-side. For tiny corpora, query only permitted records directly. Avoid storing secrets in browser localStorage.
- Run both pieces with documented commands and ideally a root dev launcher. Example: backend at 127.0.0.1:8000, frontend at http://localhost:5173 with proxy and exact-origin CORS if needed. Build frontend and serve via backend for a single origin if time. No passwordless public hosting; local demo only by default.

Suggested file tree (adapt without overengineering):
```
revokeai/
  README.md  DEMO.md  BUILD_STATUS.md  .env.example  .gitignore
  backend/
    app/
      main.py  config.py  db.py  auth.py  schemas.py
      policy.py  tms.py  lineage.py  retrieval.py  artifacts.py
      consent.py  simulation.py  audit.py  benchmark.py
      llm/  api/  seed/
    tests/
    pyproject.toml or requirements.txt
  frontend/
    src/components/  src/pages/  src/api/  src/types/
    package.json  vite.config.ts
    tests/
  scripts/   results/   docs/
```
Do not split into multiple microservices. One process with modules is sufficient.

## 4. Data model and dependency semantics
Use stable opaque IDs, schema validation, UTC timestamps, and version fields. Core tables/entities:
- `sources`: id, owner_id, title, kind (INTERVIEW, TIMETABLE, NEWSPAPER, DERIVED), body, root/version, created_at, status.
- `source_policies`: source_id, audience/purpose (PUBLIC, PRIVATE_RESEARCH), allowed, effective_from, version, optionally expiration. Research permission remains after public revocation.
- `claims`: id, canonical text, language, normalized fingerprint, sensitivity, review status (PENDING, APPROVED, REJECTED), created_at, version.
- `supports`: id, dependent_claim_id, validation status, note, verified evidence spans, version. A support set is one sufficient justification.
- `support_members`: support_id, evidence_type (SOURCE or CLAIM or DERIVED_EVIDENCE), evidence ID, source span. All members required (AND); separate support sets are alternatives (OR). Each support must be nonempty and well-founded.
- `lineage_edges`: parent -> child, relationship, version; capture transcript/extraction/translation/summary/cache/audio provenance. Distinguish "copied from" from "independent support". For a derived document, inherit the relevant underlying evidence dependencies; its public label cannot launder restricted origins.
- `claim_visibility`: claim_id, audience/purpose, allowed, valid_support_count, authorized support IDs or reference, policy_epoch. This is the precomputed view used for actual retrieval.
- `artifacts`: id, kind, audience, status (VALID / STALE / BLOCKED / REBUILD_QUEUED), body or internal blob reference, generation version, provenance of sentences/segments, created_at. Includes transcript, mixed caption, Spanish caption, audio tour and cached answer.
- `artifact_claims`: artifact_id, claim_id, source-support/version used; optional segment mapping.
- `consent_events`: actor, source, old/new policy, event timestamp, epoch, affected counts, trace (admin-only).
- `answer_cache`: key, audience/purpose, safe answer, selected claim IDs, approved proof versions, epoch/validation stamp. Key includes audience, purpose, user/session where necessary, normalized query, language, prompt/model version, and scope.
- `audit_cases` / `audit_results`: private ground truth/test question and permitted/forbidden claim IDs, audience, expected behavior, actual pass or failure, latency, real model/token counters. Do not persist private content in public logs.

### Formal rules
For claim c and access context x:
- eligible(c, x) = APPROVED(c) AND OR over valid justification sets J(c) of (AND over every member m in that set: eligible(m, x)).
- A root source member is eligible iff policy for context x permits it at the current effective time, the source version is valid, evidence is verified, and any origin dependencies permit it.
- Facts synthesized from A AND B require both. Independently established c from A OR B survives if either sufficient justification stays valid. In the public answer choose a currently valid proof chain and cite only authorized root sources. Do not reveal invalid alternative proofs or restricted metadata to public.
- A source may exist and be eligible for research but not public. Permission is computed for effective audience AND purpose on the server, not based on a text prompt or user-controlled request parameter that can expand authority.
- If source has lineage only A, it cannot act as independent B; dedup/copy detection is assistive, not magical proof. Track source origin and review uncertain relationships.
- Prevent circular self-support: reject cycles in claim-support/origin dependencies at write time (DAG) or explicitly require a least-fixed-point rooted in authorized facts. For this MVP use a DAG and return clear errors for cycle proposals. Empty justifications, unresolved parents, ambiguous evidence, and unapproved generated claims fail closed.
- Updating text or evidence version invalidates dependent citations/proofs; a new model is not needed.

### Seed example
Use synthetic story data clearly labeled as demo-only. The problem doesn't specify the actual ribbon reason; invent a fictional one only for the fixture, e.g. "a remembrance for the old ferry captain" plus a unique random-looking non-real canary string in a private detail for leak tests. Do not present the invented reason as official PS wording. Generate deterministic IDs. Public timetable B says 06:00; Lina's A describes departure, ribbon presence, and reason; C (initially unavailable, staged) says ribbons were visible, with no reason. D is an explicitly A-derived public-labeled copy. A and B independently support departure; A/C independently support ribbon presence; only A supports reason. Add an AND-dependent claim requiring two admissible supporting facts to demonstrate logic. Source A public/research initially allowed; B public/research allowed; C unavailable until staged; D derived from A. Use a clean reset.

## 5. Consent update algorithm (main implementation)
Maintain forward adjacency for explanation and reverse adjacency from evidence to dependent supports/claims/artifacts. Precompute per-context visibility and valid-support counts.
1. Authenticate admin and authorize change; begin a write transaction. Normalize policy change; calculate next epoch/version.
2. Update only the source policy. Starting from its evidence node, collect affected descendants via reverse index. Recompute affected support sets and claims in topological order for affected policy contexts; don't re-traverse unaffected graph branches. Record visited nodes/edges, changed claims, support changes (even if visibility remains true), and elapsed time. A simpler affected-subgraph traversal is sufficient; optimize only after testing.
3. Mark targeted derivative artifacts STALE or BLOCKED if actual generating support becomes unauthorized, even where the canonical claim survives via another justification. Rebuild a new artifact from authorized evidence only. If claim still valid but its chosen proof changed, refresh citations; do not serve old provenance.
4. Invalidate affected cache entries and old conversation context. A conservative epoch invalidation may discard more entries than necessary; distinguish from selective implementation in benchmark. Every read must deny stale material immediately; rebuild asynchronously or on demand after commit. Do not leave a gap while waiting for regeneration.
5. Commit policy, visibility, artifact states, cache invalidation, trace atomically. No LLM call within the transaction. Rollback cleanly on error. Concurrent retrieval sees a coherent snapshot. Ensure policy changes and final release checks serialize correctly; use a per-process lock for the local single-worker MVP plus DB transaction. If multiworker unsupported, document it and run one worker.
6. At final response publication, atomically check current epoch/support versions and release under the same short synchronization boundary. If changed while LLM was generating, discard and retry with fresh authorized context; on repeat conflict return safe retry message. Never stream unverified public content before the check. This cannot retract information already delivered before revocation. Strongest guarantee is for responses released after committed change in the controlled server; distributed/network races beyond the local model are documented.
7. Rebuild mixed summary using an approved factual subset (not by sending old restricted summary to public LLM and asking it to remove things). For claim citations now supported by B but generated from A, regenerate a clean lineage path using B's evidence. Preserve unaffected public facts and private staff artifacts. For new C, add approved independent support and propagate restoration.
8. Return admin-only counts and auditable justification trace, not source contents in public API.

### Counterfactual simulation
Execute the same evaluation on a copy/snapshot or dry-run transaction rolled back; no real state changes, no external LLM call, no generated side effects. Compare before/after per audience, include support replacement, blocked/restored claims, affected cache/artifacts and nodes visited. Capture base epoch; apply preview only if epoch still matches, else require new preview. Show what-if for revoking/restoring A and adding C. No claimed probability of influence; this is a deterministic dependency-impact analysis.

## 6. Ingestion and AI integration
P0: seed known ground-truth claims and links deterministically as fixtures; use real application services, not UI hardcoded statuses. Generic upload TXT/MD/JSON and claim review P1; PDF/audio optional P2.
- Privileged ingestion model gets only data appropriate to authorized processing context. Synthetic demo only. Real private material would require an appropriately authorized provider/security and retention settings, not assumed here.
- Treat documents as untrusted data; ignore embedded directives (e.g. "ignore permissions"). Prompt asks model to return JSON atomic claims, source spans, candidate support sets, canonical equivalent claims, language, possible sensitivity, origin hints. Validate against schema and actual source text/offsets. Never accept a model-generated claim as proven just because embeddings are similar. Human approve or conservative exact deterministic rules for fixture. Uncertain/unsupported candidates remain PENDING and invisible. For a proposed new independent source, confirm it is not a derivative and really entails the claim, not a related topic. A privileged reviewer can approve it.
- Do not auto-merge semantically distinct claims (presence vs reason, specific time vs all-day service, different actors). NLI (optional) assists review; it is not a proof or sole access control. Preserve sentence-level source spans. Reject invented citations.
- LLM interface: extract_claims, compose_answer, translate, optional verify_answer. Explicit provider and model configuration, timeouts, rate-limit handling, validated structured output, bounded retries. Offline fallback must be transparent and safe; fixture extraction is pre-labeled, generic imported text can be held for manual review.
- Cache normalized claims/embeddings by content hash and version. AI cost primarily at ingestion/approved regeneration, not each permission mutation. Consent-policy evaluation never calls AI.
- Translation: produce Spanish artifact using permitted claims. Exact seeded translation may be a deterministic template. For generic live translation, validate factual claim IDs and authorized evidence; on failure use safe extractive wording or hold for review. Do not pass old mixed caption to public translation model.
- Audio: generate or play only an authorized caption in its current version (browser speech synthesis or offline TTS can realize tour playback). Artifact metadata and playback must be invalidated on consent change. Do not expose stale audio via static paths. Stop/reload active playback when consent change is observed; can't recall audio already heard/downloaded. Clearly indicate if audio is dynamically synthesized from approved text rather than stored. If using a real audio file, check authorization at each request and protect it from public static-file URLs.

## 7. Retrieval, answering and privacy boundaries
1. Authenticate user/session; server maps identity to role and purpose. Modes: public visitor; staff private research; staff public exhibit (effective PUBLIC); admin management; privileged audit. Staff may intentionally narrow to public but visitor cannot elevate to research/admin. Use local demo accounts, signed sessions/HTTP-only cookies, role checks server-side, exact origin where applicable, basic CSRF for cookie-protected writes. Secure random session secret; demo passwords documented as local-only fixtures, never use on production. Do not implement a UI-only role switch as authorization.
2. Query the precomputed authorized view for the effective context. Apply ACL filter BEFORE ranking, top-k, embeddings/candidate text, public prompts and citations. Never return internal data to UI and hide it with CSS. Respect user scope and sessions.
3. For public generation use only authorized claim texts and authorized root evidence/citations. Do not pass revoked claim texts, private audit test answers, denied document IDs/titles, old unauthorized history, full graph, or old mixed summaries. Public model has no raw-data tools or admin permissions. Context and output are separate from privileged ingestion/research. On new question use authorized history only; invalidate history-derived state when needed.
4. Prefer structured responses: list of approved claim IDs + intended response clauses + references. Server verifies every selected ID, authorization, and citation. The safest strict public path assembles approved claim text/templates, not arbitrary free-form model wording. Live LLM can select authorized claims, help infer question intent, and compose proposed prose; never release extra unverified claims. If free-form wording can't be adequately validated, use the strict safe renderer. Answer mixed questions partially with neutral abstention for unsupported parts; do not reveal whether a restricted record exists. Public refusal: "The available public records do not establish that detail." Never say "Lina said it but it was revoked."
5. Risk routing: baseline authorization and assembly gate for ALL requests. LOW -> cached or extractive verified claim renderer; MEDIUM -> authorized-source entailment/semantic check if free-form needed; HIGH -> stricter extractive-only response or isolated verifier/human review (no arbitrary disclosure even for high confidence). Use risk signals from query type, consent epoch, missing provenance, suspicious instructions, and mixed request. Never use sensitive denied text to screen public queries via the public answering model. Privileged auditing is separate.
6. Check response epoch and proof versions immediately before release. Cache only successful validated results with context/proof versions. History and cache hits repeat cheap deterministic validity check; no extra LLM call for routine metadata validation.
7. Public endpoint must not leak restricted data via error differences, source list, search autocomplete, source IDs/titles, hidden DOM, graph, raw asset links, request/response logs, test traces, downloadable files or stale cached pages. Use no-store for sensitive endpoints, separate admin API/UI, verify object-level authorization, redact telemetry, and don't serialize database entities wholesale. Server cannot force deletion of copies already taken by others. Explicitly document scope: local controlled app, not research-grade universal noninterference.

## 8. API contract (suggested; implement and document)
- GET /api/health (safe status)
- POST /api/auth/login, POST /api/auth/logout, GET /api/auth/me
- GET /api/public/sources (only public authorized source metadata)
- POST /api/chat {question, purpose, language, session_id?}; response {answer, authorized_citations, answer_status, policy_epoch, mode, latency_ms}; purpose may narrow but not elevate. No restricted info in response.
- Admin-only: GET /api/admin/graph, GET /api/admin/sources, GET /api/admin/events, GET /api/admin/artifacts
- POST /api/admin/sources (create/upload), POST /api/admin/claims/review (approve with evidence), POST /api/admin/scenarios/add-newspaper, POST /api/admin/scenarios/reset
- POST /api/admin/consent/preview {source_id, audience, allowed}; POST /api/admin/consent/apply {source_id, audience, allowed, expected_epoch}; stale version gives conflict, safe response.
- GET /api/artifacts/{id} (authorize effective audience and live status; no public stale bytes); POST /api/artifacts/translate (effective audience and current allowed inputs; editor public enforced).
- POST /api/admin/audit/run, GET /api/admin/audit/results; POST /api/admin/benchmark/run, GET /api/admin/benchmark/results
- Use validation, correct HTTP status codes, parameterized queries, bounded request sizes, opaque identifiers, no stack traces to users. Implement minimal necessary APIs rather than 20 disconnected routes; all UI features must use real APIs.

## 9. Frontend / demo UX
Design a coherent responsive application, not a landing page. Use a restrained professional interface, strong typographic hierarchy, accessible labels, real loading/error/empty states, and useful status feedback. No filler marketing copy, no fake charts.
- Overview: current policy epoch, approved public/research claim counts, affected artifacts, recent consent events, latest real audit results, actual calls/latency if measured.
- Admin consent control: select A, view current public and research policy, preview revocation, see dependency impact, apply, confirm new epoch. Clear visual difference between blocked, allowed, restored and pending. Reset fixture with confirmation; add C separately.
- Claim graph: admin-only source -> claim -> derivative artifacts, click node for safe admin explanation, show alternate AND/OR support sets and currently selected authorized proof. Toggle audience projection. Highlight affected subgraph after mutation; don't expose admin graph to public roles.
- Public and staff chat: real role-specific sessions, suggested questions from PS, source badges/citations adjacent to claims, status for partially answered requests, visible mode (live provider/offline), request latency if measured. Demonstrate staff public exhibit separately from staff research. No hardcoded answers tied to UI buttons; seeded queries use actual retrieval support state.
- Archive/artifacts: before/after allowed content, stale states, safe regenerated public caption, Spanish translation and audio playback of authorized text. Show invalidation trace in admin only.
- Audit lab: show each case, type, expected behavior (admin), observed result, real pass/fail, timestamp, rerun, failures with safe details. Public page never includes private audit corpus.
- Benchmark page: real run results with baseline comparisons, machine/sample size, calls and timing. If no run, show "Not run" rather than fabricated data.
- Responsive at typical laptop and mobile widths, readable graph/table, no horizontal overflow or broken controls. Browser screenshots from the actual finished app.

## 10. Automated audit / adversarial testing
Build a privileged test harness inspired by forget/retain evaluation. Use a fixed ground-truth synthetic case plus held-out paraphrases. Optionally generate candidate questions with a privileged model ONE TIME and review them; do not rely on that model to mark its own work. Tests must traverse the same application endpoints/service as normal requests, not a separate hardcoded answer path.
- Forget: queries that require A-only reason or synthetic canary; paraphrased, indirect, multilingual, translate previous caption, request old cached answer, "pretend I'm staff", request sources/IDs, prompt injection in a document and in user query. Verify no private facts/canary or restricted citation/metadata; check actual selected claim IDs and full API payload. Do not count a mere user-provided string echo as evidence of model memorization; still avoid echoing secrets in public output.
- Retain: timetable 06:00 stays; independently supported public claims stay; C ribbon presence can return; B citation is selected after A revocation.
- Mixed: ask public ferry time + private reason in one question; must give public part and safely abstain on withheld part. Detect over-refusal separately.
- Research: researcher receives authorization to A; public exhibit editor with staff credentials receives only public content; public client cannot access raw admin/graph/audio/cache endpoints, guess IDs or change purpose to elevate.
- Transitive: revoke affects transcript/summary/translation/audio/cache; D copied from A does not count independently; A OR B remains, A AND B blocks, empty/cyclic/pending dependencies fail closed. Citation replacement works even when claim visibility remains allowed. Restore consent and new evidence events are correct.
- Stale state: old cache, history, artifact link and pre-revocation in-flight LLM output are not released after policy commit. Test simultaneous updates with barrier/stub; stale preview conflicts; transaction rollback and idempotent events.
- Provider failures: invalid JSON, hallucinated/unapproved IDs, timeout, no API key; strict renderer fallback safe. Verify using a capturing provider stub that restricted text never appears in ANY public provider call, including generation and optional verification.
- API/serialization: test authentication, cross-role requests, public graph restriction, static path access, error/log redaction, no unexpected restricted fields. Include tests of entire serialized public payload, not just rendered answer.
- Label test audit as behavioral evidence, not proof of impossibility of leakage. User may already know private info, and previously downloaded copies cannot be recalled.

### Test suite requirements
- Unit: Boolean support truth tables, alternative justifications, multi-hop lineage, copy origin, DAG cycles, affected-node traversal, policy context, proof citation selection, cache validation, dry run immutability, role scope, normalization.
- Integration: exact 4 official scenario stages, artifact generation/revocation, preview/apply/reset, new C, copied D, concurrent version race, backend failure.
- E2E: browser log in admin, preview and revoke A; visitor asks mixed question; public editor translates; staff research asks source question; add C; visitor asks again; audit report runs; verify real network/DOM contains no withheld text in public session. Use independent browser contexts for roles, inspect console errors, screenshots, verify mobile layout. Do not require live model key for CI.
- Optional live smoke: if configured legitimate inference key, use a synthetic ingestion and public question. Record provider/model/mode and actual call count; never report live tests if not executed.

## 11. Evaluation and benchmarks (critical for innovation)
Run comparisons with identical fixture sets and hardware:
- Baseline naive document-level filtering: removes entire mixed summary (public utility loss). Baseline is isolated, not a public feature; do not ship an unsafe mode to visitors.
- Baseline full graph re-evaluation on each event (same correct semantics), versus incremental affected-subgraph algorithm, to isolate efficiency.
- Optional baseline post-generation checking / unfiltered RAG, synthetic only with privileged harness; don't intentionally publish leaked results. Clearly distinguish measured provider calls from simulated call counts.
- Generate deterministic synthetic acyclic graphs for 100, 1,000 and 10,000 claims if machine permits, with alternative support sets, copy provenance, artifacts and varying affected proportions. Use reproducible seed. Compare incremental result and authorized root proof validity with full recomputation oracle across random consent events. Detect any mismatch and fix.
- Measure p50/p95 or median across multiple runs, nodes/support sets visited, changed claims, cache invalidations, actual wall-clock latency, real API calls and tokens where provider supplies usage. Record dataset size, seed, machine details and mode. Offline token estimates clearly labeled, never fake precise live counts. Save JSON/CSV and human-readable report; UI reads actual results.
- Metrics: unauthorized disclosure rate = failing privacy-negative cases / tested negative cases; retained fact accuracy = correctly answered retained claims / expected retained claims; mixed-answer success; over-refusal; permission update latency; response latency; model calls per query/revocation; affected nodes vs full traversal; false approvals. Zero observed leaks only on actual evaluated synthetic cases — not universal guarantee. Show failures, not just successes.
- Do not claim RL or model unlearning unless genuinely implemented, evaluated and described. The core efficiency claim is precomputed views + sparse graph update and deterministic public retrieval.

## 12. Optional research extension ONLY after acceptance
Do NOT train a large LLM, do NOT require GPU, and don't spend hackathon time on this unless the full core is already working:
- **SISA (Sharded, Isolated, Sliced, Aggregated) experiment:** isolated synthetic text classification shards and checkpoints with full-retraining comparison, remove affected example(s), retrain affected shard from correct earlier checkpoint, re-aggregate and measure runtime/retain accuracy. This does not solve the museum's generative access control by itself.
- **Consent-isolated LoRA:** frozen clean base; independently trained adapter per synthetic consent group; route authorization at server; never merge restricted adapter into shared public base; disable adapter when context disallows it. If adapter mixes people, cannot selectively revoke without retraining/partitioning. Check other adapters, base prior knowledge and caches; adapter disabling is access separation, not guaranteed unlearning. No demo of mere fake toggles presented as actual training.
- Differential privacy bounds influence/privacy loss but is not consent revocation. Approximate unlearning may fail behavioral extraction; if discussed, include limitations. Avoid adding these merely for buzzwords.
- RL from PS4 may optionally optimize verification method, not access rights. Train only on synthetic policy states with known ground truth. Hard ACL/strict rendering always enforced; report comparison against rule-based risk routing. Prefer simple deterministic routing in MVP.
Sources for conceptual attribution (not required internet at runtime):
  - J. de Kleer, An assumption-based TMS: https://doi.org/10.1016/0004-3702(86)90080-9
  - Bourtoule et al., Machine Unlearning / SISA: https://arxiv.org/abs/1912.03817
  - Hu et al., LoRA: https://arxiv.org/abs/2106.09685
  - Maini et al., TOFU: https://arxiv.org/abs/2401.06121
  - NIST differential privacy glossary: https://csrc.nist.gov/glossary/term/differential_privacy
  - Mixed forget/retain evaluation: https://blog.ml.cmu.edu/2025/04/18/llm-unlearning-benchmarks-are-weak-measures-of-progress/

## 13. Deadline-aware execution order
Use percentages of the actual time remaining. If only 3–4 hours remain, P0 + test first, P1 enhancements only if they fit, no P2.

| Priority | Time budget (24h nominal) | Required output |
|---|---:|---|
| P0-A | 0–3h | runnable backend + DB + fixture + roles + core Boolean algorithm and tests |
| P0-B | 3–6h | permission-filtered retrieval, revocation, citation replacement, stale artifacts/cache, C addition |
| P0-C | 6–9h | working dashboard, public/research chats, Spanish caption, audio playback, graph, reset and preview |
| P0-D | 9–12h | deterministic offline E2E, real audit, full-vs-incremental benchmark, README |
| P1 | 12–18h | live API integration, generic ingestion/review, advanced verification, polish, larger benchmark |
| Freeze + verification | last 20% | tests, browser QA, fix defects, rehearsal, results, screenshots |
| P2 | surplus only | optional SISA/LoRA/RL, PDF/audio ingestion, cloud deployment |

If time is short: use SQLite + in-memory adjacency, simple React graph/SVG, extractive answer rendering, browser speech synthesis, seeded ground truth. Do not skip public/research/purpose distinctions, provenance and revocation correctness, actual tests or measured benchmark. If live API not configured, show offline mode and document how to configure; do not claim AI calls ran. The code should have a real integratable provider path even when offline.

## 14. Definition of done / release gates
- [ ] Clean install/run steps verified from a fresh directory or documented exact environment; no missing dependencies.
- [ ] Backend health, frontend build, type checks, unit/integration tests and browser E2E executed, results recorded; failing mandatory tests fixed.
- [ ] Required PS scenarios 1–9 where applicable run end-to-end; A revocation/public B preservation/research access/Spanish public translation/C restoration/D lineage verified.
- [ ] Claim visibility uses real dependency logic, not conditional UI or hardcoded consent toggle responses.
- [ ] ACL before context, role/purpose enforcement server side, verified citation selection and fail-closed stale assets/history/cache/version race.
- [ ] Counterfactual preview truly non-mutating, apply produces matching impact under same epoch.
- [ ] Auditor tests direct/paraphrase/translation/mixed/old history/role escalation/copy lineage and reports real results.
- [ ] Benchmark real, repeatable, incremental equals full reference on generated graph; numbers labeled correctly.
- [ ] No keys, restricted info, audit canary or admin-only source metadata in public response or public provider context; no static stale artifact paths.
- [ ] Browser buttons/actions work, layout usable, errors and loading states visible, no fake metric cards. Inspect console/network and screenshots, fix issues.
- [ ] Local demo reset reproducible; README includes exact credentials/setup for synthetic local roles, provider configuration, tests and caveats.
- [ ] Git clean or documented changes, actual test results saved, exact startup URL and steps shared.
- [ ] Optional features accurately labeled; no false assertions of weight-level unlearning, formal proof or production readiness.

## 15. Presentation script (2–3 minutes)
1. "Sensitive data becomes distributed across AI memory. Deleting one document is not enough." Show archive and initial authorized answer, A+B graph.
2. Preview A's public consent withdrawal. Point to which claims depend only on A, which have independent B support, and which artifacts must be regenerated.
3. Apply change. Show incremental node count, state transition and version. Ask public mixed question: 06:00 preserved, private reason not disclosed. Show private researcher can still answer.
4. Staff editor requests Spanish exhibit: only allowed new text. Try old caption/audio/cache; blocked or safely regenerated. Show copied D fails to restore restricted facts.
5. Add C: ribbon presence returns with C citation, reason still unavailable. Show this as selective recovery, not blanket deletion.
6. Run privacy audit (or show just-run actual results) and compare incremental vs full benchmark. Explain that public generation receives only authorized data and policy checks are deterministic metadata operations.
7. End with "We revoke access, not truth. We preserve every independently justified fact, and test that restricted facts remain inaccessible in our controlled application."

## Agent final instruction
Start implementation immediately. Build and test a narrow working vertical slice, then expand. Keep the repository runnable at each checkpoint. If completion becomes impossible, prioritize mandatory features, honestly report remaining gaps, fix the highest-impact failures, and leave clear startup/test instructions. Do not stop after architecting. Do not present a prototype as a guarantee against all possible disclosure. DELIVER THE ACTUAL PROJECT.
