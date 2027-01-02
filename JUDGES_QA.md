# RevokeAI · Questions from judges

### Why does the museum need a graph?

The interview has been copied, translated and cached. A document blacklist cannot tell which sentences in a mixed answer still have independent support. Here each claim has one or more sufficient evidence sets. Every member of a set must be authorized. An alternative set can keep the claim available when one proof fails.

### What survives when the interview is withdrawn?

| Public statement | Initially | After withdrawal | After adding the newspaper |
|---|---|---|---|
| 06:00 departure | Interview or timetable | Timetable | Timetable |
| Crowd carried blue ribbons | Interview, also repeated by its copy | Withheld | Newspaper |
| Reason for the ribbons | Interview | Withheld | Withheld |
| Interview and timetable agree | Both required | Withheld | Withheld |

The copied report inherits the interview’s policy. Its label alone cannot supply independent evidence. Research retains access under its separate permission.

### What is the innovation?

We integrated existing ideas from truth maintenance, retrieval and privacy evaluation. One evidence graph drives the preview, commit, retrieval filter, citation replacement and invalidation of downstream editions. A separate set of fixture expectations tests the resulting behavior.

### Where is the AI?

The offline demo uses curated claims, lexical retrieval, intent rules, bilingual templates and local speech synthesis. With an inference endpoint, the administrator can request extractive proposals for human review. A second request type can order authorized public clauses. A third matches reworded visitor questions to approved public facts when the built-in topics do not recognize them. A fourth reads a speaker’s consent letter and proposes permission changes for an admin to approve. The release was evaluated offline and with provider stubs. We made no live inference calls.

### What does the public model actually see?

For ordering, it sees only the selected approved fixture claim IDs and texts on eligible multi-fact English requests. The server accepts a permutation of all selected IDs. For a question the built-in topics do not recognize, it sees that question and currently approved public claims, including approved imported sentences. It can only return IDs from that list. Questions containing known probe terms and research questions are not sent. It never receives history, full documents, the source catalog, audit data, or withdrawn or rejected evidence. It assembles the final wording and citations itself. Unknown IDs, duplicates and provider failures fall back to local ordering.

### Can a letter change permissions by itself?

No. Reading a letter only proposes changes, each with the exact words that support it. An admin previews the impact and applies it. Offline wording rules can misread unusual phrasing, so unclear sentences are flagged for a person.

### Can a prompt grant research access?

The signed session and requested purpose determine the allowed view before ranking. The staff exhibit and translation endpoint always use public evidence. Explicit publication terms can also narrow a research chat. The application cannot determine every user’s real intention or stop authorized staff from copying a private answer elsewhere.

### How do you detect disguised copies?

Declared origins must form an acyclic chain. A normalized exact duplicate needs a matching ancestor, including when an entire record appears as one proposed claim. Overlap warnings assist review. A reviewer must still establish independence and check the title and meaning. Paraphrase detection is incomplete.

### What if consent changes during inference or playback?

The server rechecks proofs and the epoch, retries generation once and serializes final API publication with writes. A changed edition can also stop an in-flight audio response. Conflicts can return HTTP 409. The browser polls every 1.2 seconds. Data already delivered, queued outside the server or heard cannot be recalled.

### Can the preview disagree with the commit?

They share one evaluation path. Apply rejects a stale policy epoch. The UI also sends the edition number to detect a rebuild. Cache counts describe the instant of preview. Other sessions can ask questions before apply, so eviction is recalculated at commit.

### What does the speed ratio measure?

The saved run compared 25 source changes at each of three graph sizes. At 10,000 claims, median times were 3.9009 ms incremental and 65.3931 ms full, a ratio of about 16.8. Both paths checked artifact invalidation. Construction, SQLite, cache scanning, rebuilding, auditing and network time were excluded. Broad changes can touch most of the graph. [Review the data](results/BENCHMARK.md).

### Does 40/40 mean complete privacy?

It means 40 specified behavioral checks passed in that fixture state. Separate API and browser tests exercise access controls and races. The two graph paths share Boolean rules, so agreement alone cannot validate those rules. Truth-table tests and policy-derived expectations add independent checks. No finite suite establishes universal privacy.

### Did the model forget anything?

No weights changed. Revocation limits evidence use inside this application. Records and historical editions remain in local storage. Independent evidence can restore a claim without restoring consent. There is no training, differential privacy or weight-level unlearning claim.

### What would you do before a real deployment?

Replace demo credentials, protect local records and provider access, define retention and deletion rules, coordinate revocation across workers, and evaluate retrieval on independently labeled archives and more languages. Those are future tasks.
