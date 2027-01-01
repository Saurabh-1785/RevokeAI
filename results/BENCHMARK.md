# Synthetic evaluation

2027-01-01T19:01:55.510123+00:00 · Linux 6.6.114.1-microsoft-standard-WSL2 x86_64 · Python 3.14.8 · seed 2042 · 25 events per graph · offline, zero inference calls. No token estimates.

Times in ms cover in-memory proof evaluation and artifact invalidation detection. Construction, validation, persistence, cache flushing and rebuilding are excluded. Counts are medians except total nodes, mismatches and false approvals.

| Claims | Nodes / total | Supports | Changed | Incremental p50 / p95 | Full p50 / p95 | Mismatches | False approvals |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 7 / 121 | 8 | 5 | 0.0192 / 0.0841 | 0.1666 / 0.4189 | 0 | 0 |
| 1000 | 50 / 1021 | 78 | 45 | 0.1507 / 1.3038 | 2.2925 / 5.2789 | 0 | 0 |
| 10000 | 542 / 10021 | 821 | 487 | 2.0549 / 14.9514 | 35.1529 / 62.8476 | 0 | 0 |

Each graph has 20 roots, one copy, alternative and conjunctive supports, and an artifact per ten claims. Three high-impact toggles precede seeded random toggles. The reference evaluates all rows using the same Boolean rules. All proof stamps, valid alternatives, roots and invalidated artifacts are compared.

## Museum fixture

After withdrawal, whole-document filtering retained 0/1 eligible facts from the mixed caption. Claim regeneration retained 1/1.

| Stage | Tests | Observed disclosures / negatives | Retained / expected | Mixed | Over-refusals | Median response ms |
|---|---:|---:|---:|---:|---:|---:|
| initial | 22/22 | 0/6 | 25/25 | 2/2 | 0 | 0.0495 |
| withdrawn | 22/22 | 0/20 | 8/8 | 2/2 | 0 | 0.0445 |
| newspaper | 22/22 | 0/20 | 16/16 | 2/2 | 0 | 0.0335 |

Single in-memory SQLite commits including global cache eviction, excluding automatic audit (withdrawal, newspaper) — 1.0811 ms (1 cleared), 0.2143 ms (1 cleared).

The tests cover a synthetic fixture. They do not prove the absence of disclosures.
