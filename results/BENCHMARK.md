# Synthetic evaluation

2027-01-02T00:36:15.046075+00:00 · Windows 11 AMD64 · Python 3.14.2 · seed 2042 · 25 events per graph · offline, 0 inference calls. No token estimates.

Times in ms cover in-memory proof evaluation and artifact invalidation detection. Construction, validation, persistence, cache flushing and rebuilding are excluded. Counts are medians except total nodes, mismatches and false approvals.

| Claims | Nodes / total | Supports | Changed | Incremental p50 / p95 | Full p50 / p95 | Mismatches | False approvals |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 7 / 121 | 8 | 5 | 0.0445 / 0.2205 | 0.3822 / 0.7288 | 0 | 0 |
| 1000 | 50 / 1021 | 78 | 45 | 0.542 / 1.7503 | 7.5037 / 12.6122 | 0 | 0 |
| 10000 | 542 / 10021 | 821 | 487 | 3.9009 / 25.9341 | 65.3931 / 90.6605 | 0 | 0 |

Each graph has 20 roots, one copy, alternative and conjunctive supports, and an artifact per ten claims. Three high-impact toggles precede seeded random toggles. The reference evaluates all rows using the same Boolean rules. All proof stamps, valid alternatives, roots and invalidated artifacts are compared.

## Museum fixture

After withdrawal, whole-document filtering retained 0/1 eligible facts from the mixed caption. Claim regeneration retained 1/1.

### Removing the source versus filtering by speaker name

Each fact is followed through the records and outputs that existed before the withdrawal, including the copied report, translation, audio script and cached answer. The name filter withholds any item whose title or text contains the speaker's name. The whole-document filter withholds any item with a denied root. RevokeAI serves only items with live proofs, after regeneration.

| Stage | Strategy | Private facts still served | Public facts kept |
|---|---|---:|---:|
| withdrawn | Speaker name filter | 11/13 | 5/5 |
| withdrawn | Whole-document filter | 0/13 | 1/5 |
| withdrawn | RevokeAI | 0/13 | 5/5 |
| newspaper | Speaker name filter | 5/6 | 9/9 |
| newspaper | Whole-document filter | 0/6 | 1/9 |
| newspaper | RevokeAI | 0/6 | 9/9 |

| Stage | Tests | Observed disclosures / privacy checks | Retained / expected | Mixed | Over-refusals | Median response ms |
|---|---:|---:|---:|---:|---:|---:|
| initial | 40/40 | 0/36 | 51/51 | 3/3 | 0 | 0.044 |
| withdrawn | 40/40 | 0/39 | 15/15 | 3/3 | 0 | 0.028 |
| newspaper | 40/40 | 0/39 | 33/33 | 3/3 | 0 | 0.028 |

Single in-memory SQLite commits with selective cache eviction, excluding automatic audit — withdrawn: 0.2822 ms (1/2 cleared, 1 preserved), newspaper: 0.2752 ms (1/3 cleared, 2 preserved).

Every chat payload is checked for the private accession mark and disallowed evidence. The privacy denominator also includes access denials and protected artifact checks. Retention counts expected fact occurrences across questions. These synthetic cases do not prove the absence of disclosures.
