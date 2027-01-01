# Synthetic evaluation

2027-01-01T18:52:22.404503+00:00 · Linux 6.6.114.1-microsoft-standard-WSL2 x86_64 · Python 3.14.8 · seed 2042 · 25 events per graph · offline, zero inference calls. No token estimates.

Times in ms cover in-memory proof evaluation and artifact invalidation detection. Construction, validation, persistence, cache flushing and rebuilding are excluded. Counts are medians except total nodes, mismatches and false approvals.

| Claims | Nodes / total | Supports | Changed | Incremental p50 / p95 | Full p50 / p95 | Mismatches | False approvals |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 7 / 121 | 8 | 5 | 0.0174 / 0.0882 | 0.1638 / 0.228 | 0 | 0 |
| 1000 | 50 / 1021 | 78 | 45 | 0.1171 / 0.9796 | 1.848 / 2.5451 | 0 | 0 |
| 10000 | 542 / 10021 | 821 | 487 | 1.7607 / 10.2896 | 30.3746 / 50.2157 | 0 | 0 |

Each graph has 20 roots, one copy, alternative and conjunctive supports, and an artifact per ten claims. Three high-impact toggles precede seeded random toggles. The reference evaluates all rows using the same Boolean rules. All proof stamps, valid alternatives, roots and invalidated artifacts are compared.

## Museum fixture

After withdrawal, whole-document filtering retained 0/1 eligible facts from the mixed caption. Claim regeneration retained 1/1.

| Stage | Tests | Observed disclosures / negatives | Retained / expected | Mixed | Over-refusals | Median response ms |
|---|---:|---:|---:|---:|---:|---:|
| initial | 17/17 | 0/7 | 20/20 | 2/2 | 0 | 0.05 |
| withdrawn | 17/17 | 0/16 | 7/7 | 2/2 | 0 | 0.026 |
| newspaper | 17/17 | 0/16 | 13/13 | 2/2 | 0 | 0.029 |

Single in-memory SQLite commits including global cache eviction, excluding automatic audit (withdrawal, newspaper) — 0.9397 ms (1 cleared), 0.1758 ms (1 cleared).

The tests cover a synthetic fixture. They do not prove the absence of disclosures.
