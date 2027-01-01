# Synthetic evaluation

2027-01-01T19:44:02.989644+00:00 · Linux 6.6.114.1-microsoft-standard-WSL2 x86_64 · Python 3.14.8 · seed 2042 · 25 events per graph · offline, 0 inference calls. No token estimates.

Times in ms cover in-memory proof evaluation and artifact invalidation detection. Construction, validation, persistence, cache flushing and rebuilding are excluded. Counts are medians except total nodes, mismatches and false approvals.

| Claims | Nodes / total | Supports | Changed | Incremental p50 / p95 | Full p50 / p95 | Mismatches | False approvals |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 7 / 121 | 8 | 5 | 0.0176 / 0.1076 | 0.1533 / 0.2228 | 0 | 0 |
| 1000 | 50 / 1021 | 78 | 45 | 0.117 / 0.855 | 1.9327 / 2.895 | 0 | 0 |
| 10000 | 542 / 10021 | 821 | 487 | 1.9752 / 10.9824 | 31.4325 / 58.0857 | 0 | 0 |

Each graph has 20 roots, one copy, alternative and conjunctive supports, and an artifact per ten claims. Three high-impact toggles precede seeded random toggles. The reference evaluates all rows using the same Boolean rules. All proof stamps, valid alternatives, roots and invalidated artifacts are compared.

## Museum fixture

After withdrawal, whole-document filtering retained 0/1 eligible facts from the mixed caption. Claim regeneration retained 1/1.

| Stage | Tests | Observed disclosures / privacy checks | Retained / expected | Mixed | Over-refusals | Median response ms |
|---|---:|---:|---:|---:|---:|---:|
| initial | 35/35 | 0/31 | 45/45 | 3/3 | 0 | 0.037 |
| withdrawn | 35/35 | 0/34 | 11/11 | 3/3 | 0 | 0.019 |
| newspaper | 35/35 | 0/34 | 28/28 | 3/3 | 0 | 0.022 |

Single in-memory SQLite commits with selective cache eviction, excluding automatic audit — withdrawn: 0.3311 ms (1/2 cleared, 1 preserved), newspaper: 0.1665 ms (1/3 cleared, 2 preserved).

Every chat payload is checked for the private accession mark and disallowed evidence. The privacy denominator also includes access denials and protected artifact checks. Retention counts expected fact occurrences across questions. These synthetic cases do not prove the absence of disclosures.
