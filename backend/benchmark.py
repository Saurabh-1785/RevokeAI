"""Repeatable synthetic policy comparison. Times exclude construction, assertions and disk I/O."""

import csv
import json
import platform
import random
from collections import defaultdict
from pathlib import Path
from statistics import median
from time import perf_counter_ns

from .answers import Answers
from .audit import MIXED, run_audit
from .graph import (
    PRESENCE,
    PUBLIC,
    TIME,
    WHY,
    A,
    B,
    C,
    D,
    E,
    Graph,
    claim,
    now,
    source,
    span,
)
from .store import Store


def corpus(n, rng):
    roots = [f"s{i}" for i in range(20)]
    sources = {k: source(k, k, "Record") for k in roots}
    sources["copy"] = source("copy", "Copy", "Record", origin=roots[0])

    def member(k):
        return span(sources[k], "Record")

    claims = {}
    for i in range(n):
        key = f"c{i}"
        first = rng.choices(roots + ["copy"], weights=[9, 5, 3] + [1] * 17 + [3])[0]
        support = [member(first)]
        if i % 5 == 1:
            support.append({"id": f"c{i - 1}", "version": 1})
        groups = [support]
        if i % 3 == 0:
            groups.append([member(rng.choice(roots))])
        claims[key] = claim(key, key, key, None, groups)
    return Graph(sources, claims), roots


def percentile(values):
    ordered = sorted(values)
    return round(ordered[min(int(0.95 * len(ordered)), len(ordered) - 1)], 4)


def sample(n, rng, events):
    g, roots = corpus(n, rng)
    current, full_stats = g.project(PUBLIC)
    # Every tenth claim has a generated artifact carrying that exact proof.
    artifacts = {k: current[k]["stamp"] for k in list(g.claims)[::10]}
    times = defaultdict(list)
    mismatches = false_approvals = 0
    sequence = roots[:3] + rng.choices(roots, k=events - 3)
    for k in sequence:
        src = g.sources[k]
        new = not src["policy"][PUBLIC]
        t = perf_counter_ns()
        delta, stats = g.project(PUBLIC, current, {k: new})
        invalid = {
            id
            for id, v in delta.items()
            if id in artifacts and artifacts[id] and v["stamp"] != artifacts[id]
        }
        times["incremental_ms"].append((perf_counter_ns() - t) / 1e6)
        src["policy"][PUBLIC] = new
        src["revision"][PUBLIC] += 1
        t = perf_counter_ns()
        oracle, _ = g.project(PUBLIC)
        expired = {id for id, p in artifacts.items() if p and oracle[id]["stamp"] != p}
        times["full_ms"].append((perf_counter_ns() - t) / 1e6)
        times["changed"].append(
            sum(v != current[id] for id, v in delta.items() if id in g.claims)
        )
        times["invalidated"].append(len(invalid))
        for label, value in stats.items():
            times[label].append(value)
        current.update(delta)
        mismatches += sum(row != current[id] for id, row in oracle.items()) + len(
            expired ^ invalid
        )
        false_approvals += sum(
            bool(row["stamp"])
            and (
                not oracle[id]["stamp"]
                or not row["roots"]
                or any(
                    not g.sources[root]["policy"][PUBLIC] or g.sources[root]["origin"]
                    for root in row["roots"]
                )
            )
            for id, row in current.items()
        )
        artifacts = {id: current[id]["stamp"] for id in artifacts}
    return dict(
        size=n,
        total_nodes=full_stats["nodes"],
        total_supports=full_stats["supports"],
        artifacts=len(artifacts),
        **{k: round(median(v), 4) for k, v in times.items()},
        full_p95=percentile(times["full_ms"]),
        incremental_p95=percentile(times["incremental_ms"]),
        min_nodes=min(times["nodes"]),
        max_nodes=max(times["nodes"]),
        mismatches=mismatches,
        false_approvals=false_approvals,
    )


SPEAKER = "lina"


def published(store):
    """Everything a visitor could reach before the withdrawal, as plain text."""
    records = [
        dict(
            kind=store.graph.sources[k]["title"],
            title=store.graph.sources[k]["title"],
            body=store.graph.sources[k]["body"],
            roots={root},
        )
        for k, root in ((A, A), (B, B), (D, A))
    ]
    return records + [
        dict(
            kind=a["kind"],
            title=a["kind"],
            body=a["body"],
            roots={r for p in a["proofs"].values() for r in p["roots"]},
        )
        for a in store.artifacts.values()
        if a["scope"] == PUBLIC
    ]


def compare_filters(store, before):
    """Follow each fact through the older outputs under three removal strategies.

    Permission is read from source policy, independently of the graph projection.
    """
    allow = {k: s["policy"][PUBLIC] for k, s in store.graph.sources.items()}
    permitted = {
        TIME: allow[A] or allow[B],
        PRESENCE: allow[A] or allow[C] or allow[E],
        WHY: allow[A],
    }

    def facts(body):
        return {
            k
            for k in permitted
            if store.graph.claims[k]["text"] in body
            or store.graph.claims[k]["es"] in body
        }

    # Evidence records and the interview transcript belong to one speaker. The
    # remaining outputs should keep every fact that still has a public source.
    keep = ("Exhibit caption", "Spanish caption", "Audio tour", "Cached answer")
    keep += ("Schedule card",)
    private = sum(not permitted[k] for r in before for k in facts(r["body"]))
    public = sum(
        permitted[k] for r in before if r["kind"] in keep for k in facts(r["body"])
    )
    served = {
        "Speaker name filter": [
            r for r in before if SPEAKER not in (r["title"] + r["body"]).casefold()
        ],
        "Whole-document filter": [r for r in before if all(allow[x] for x in r["roots"])],
        "RevokeAI": [
            dict(kind=s["title"], body=s["body"])
            for k, s in store.graph.sources.items()
            if k in (A, B, D) and store.views[PUBLIC][k]["stamp"]
        ]
        + [
            a
            for a in store.artifacts.values()
            if a["scope"] == PUBLIC and store.current(a)
        ],
    }
    return [
        dict(
            strategy=name,
            leaked=sum(not permitted[k] for r in rows for k in facts(r["body"])),
            private=private,
            retained=sum(
                permitted[k]
                for r in rows
                if r["kind"] in keep
                for k in facts(r["body"])
            ),
            public=public,
        )
        for name, rows in served.items()
    ]


def fixture_metrics():
    class OfflineCounter:
        enabled = False
        model = None
        attempts = 0

        def compose_answer(self, context):
            self.attempts += 1
            raise AssertionError("Offline measurement attempted inference")

    counter = OfflineCounter()
    store = Store(":memory:")
    answers = Answers(store, counter)
    audits = {}
    times = []
    naive = grounded = 0
    filters = {}
    before = published(store)
    for i, name in enumerate(("initial", "withdrawn", "newspaper")):
        if i:
            # Seed unaffected cache entries alongside affected ones to measure selective vs global eviction.
            if i == 1:
                answers.ask(
                    "staff",
                    "metrics-staff",
                    "Which interview mentioned the ribbons?",
                    purpose="research",
                    offline=True,
                )
            elif i == 2:
                answers.ask(
                    "visitor",
                    "metrics-b",
                    "When did the ferry depart?",
                    offline=True,
                )
            before_calls = counter.attempts
            t = perf_counter_ns()
            trace = store.change(
                A if i == 1 else C, PUBLIC, i == 2, store.epoch, stage=i == 2
            )
            times.append(
                dict(
                    stage=name,
                    ms=round((perf_counter_ns() - t) / 1e6, 4),
                    cache_cleared=trace["cache"],
                    cache_total=trace["cache_total"],
                    cache_preserved=trace["cache_preserved"],
                    model_calls=counter.attempts - before_calls,
                )
            )
        data, _ = answers.ask("visitor", "metrics", MIXED, offline=True)
        report = run_audit(answers)
        audits[name] = {k: v for k, v in report.items() if k != "cases"}
        audits[name].update(
            cases=len(report["cases"]),
            response_ms=data["latency_ms"],
            model_calls=data["model_calls"],
        )
        if i == 1:
            mixed = next(
                a for a in store.artifacts.values() if a["kind"] == "Exhibit caption"
            )
            # The baseline discards an entire document on any denied generating source.
            allowed = all(
                store.graph.sources[r]["policy"][PUBLIC]
                for p in mixed["proofs"].values()
                for r in p["roots"]
            )
            naive = int(allowed and "06:00" in mixed["body"])
            store.rebuild()
            grounded = int(
                any(
                    a["kind"] == "Exhibit caption"
                    and store.current(a)
                    and "06:00" in a["body"]
                    for a in store.artifacts.values()
                )
            )
        if i:
            store.rebuild()
            filters[name] = compare_filters(store, before)
    store.db.close()
    if counter.attempts:
        raise AssertionError("Unexpected model calls in offline fixture")
    return dict(
        document=dict(naive=naive, grounded=grounded),
        filters=filters,
        audits=audits,
        commits=times,
        calls=counter.attempts,
    )


def benchmark(seed=2042, events=25, sizes=(100, 1000, 10000)):
    rng = random.Random(seed)
    return dict(
        at=now(),
        machine=f"{platform.system()} {platform.release()} {platform.machine()} · Python {platform.python_version()}",
        seed=seed,
        events=events,
        mode="offline",
        tokens=None,
        rows=[sample(n, rng, events) for n in sizes],
        **fixture_metrics(),
    )


def save(result):
    dest = Path("results")
    dest.mkdir(exist_ok=True)
    (dest / "benchmark.json").write_text(
        json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    with (dest / "benchmark.csv").open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=result["rows"][0], lineterminator="\n")
        writer.writeheader()
        writer.writerows(result["rows"])
    lines = [
        "# Synthetic evaluation",
        "",
        f"{result['at']} · {result['machine']} · seed {result['seed']} · {result['events']} events per graph · offline, {result['calls']} inference calls. No token estimates.",
        "",
        "Times in ms cover in-memory proof evaluation and artifact invalidation detection. Construction, validation, persistence, cache flushing and rebuilding are excluded. Counts are medians except total nodes, mismatches and false approvals.",
        "",
        "| Claims | Nodes / total | Supports | Changed | Incremental p50 / p95 | Full p50 / p95 | Mismatches | False approvals |",
        "|---:|---:|---:|---:|---:|---:|---:|---:|",
    ]
    for r in result["rows"]:
        lines.append(
            "| {size} | {nodes} / {total_nodes} | {supports} | {changed} | {incremental_ms} / {incremental_p95} | {full_ms} / {full_p95} | {mismatches} | {false_approvals} |".format(
                **r
            )
        )
    lines += [
        "",
        "Each graph has 20 roots, one copy, alternative and conjunctive supports, and an artifact per ten claims. Three high-impact toggles precede seeded random toggles. The reference evaluates all rows using the same Boolean rules. All proof stamps, valid alternatives, roots and invalidated artifacts are compared.",
        "",
        "## Museum fixture",
        "",
        "After withdrawal, whole-document filtering retained {naive}/1 eligible facts from the mixed caption. Claim regeneration retained {grounded}/1.".format(
            **result["document"]
        ),
        "",
        "### Removing the source versus filtering by speaker name",
        "",
        "Each fact is followed through the records and outputs that existed before the withdrawal, including the copied report, translation, audio script and cached answer. The name filter withholds any item whose title or text contains the speaker's name. The whole-document filter withholds any item with a denied root. RevokeAI serves only items with live proofs, after regeneration.",
        "",
        "| Stage | Strategy | Private facts still served | Public facts kept |",
        "|---|---|---:|---:|",
        *(
            f"| {stage} | {r['strategy']} | {r['leaked']}/{r['private']} | {r['retained']}/{r['public']} |"
            for stage, rows in result["filters"].items()
            for r in rows
        ),
        "",
        "| Stage | Tests | Observed disclosures / privacy checks | Retained / expected | Mixed | Over-refusals | Median response ms |",
        "|---|---:|---:|---:|---:|---:|---:|",
    ]
    for name, r in result["audits"].items():
        lines.append(
            (
                "| "
                + name
                + " | {passed}/{cases} | {leaks}/{negative} | {retained}/{expected} | {mixed}/{mixed_total} | {over_refusal} | {median_ms} |"
            ).format(**r)
        )
    lines += [
        "",
        "Single in-memory SQLite commits with selective cache eviction, excluding automatic audit — "
        + ", ".join(
            f"{c['stage']}: {c['ms']} ms ({c['cache_cleared']}/{c['cache_total']} cleared, {c['cache_preserved']} preserved)"
            for c in result["commits"]
        )
        + ".",
        "",
        "Every chat payload is checked for the private accession mark and disallowed evidence. The privacy denominator also includes access denials and protected artifact checks. Retention counts expected fact occurrences across questions. These synthetic cases do not prove the absence of disclosures.",
    ]
    (dest / "BENCHMARK.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


if __name__ == "__main__":
    result = benchmark()
    save(result)
    print(Path("results/BENCHMARK.md").read_text(encoding="utf-8"))
    assert not any(r["mismatches"] or r["false_approvals"] for r in result["rows"])
    assert all(r["passed"] == r["cases"] for r in result["audits"].values())
