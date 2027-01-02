import json
import sqlite3
import threading
import time
import uuid
from contextlib import contextmanager
from copy import deepcopy

from .graph import (
    CANARY,
    PRESENCE,
    PRIVATE,
    PUBLIC,
    SCOPES,
    TIME,
    WHY,
    A,
    B,
    C,
    Graph,
    claim,
    fixture,
    normalize,
    now,
    source,
    span,
)


class Conflict(Exception):
    pass


class OriginMismatch(ValueError):
    pass


def uid():
    return uuid.uuid4().hex[:16]


def encode(data):
    return json.dumps(data, ensure_ascii=False)


class Store:
    def __init__(self, path):
        self.lock = threading.RLock()
        self.db = sqlite3.connect(path, check_same_thread=False, isolation_level=None)
        self.db.execute("PRAGMA journal_mode=WAL")
        self.db.executescript("""
        CREATE TABLE IF NOT EXISTS records(kind TEXT,id TEXT,data TEXT NOT NULL,PRIMARY KEY(kind,id));
        CREATE TABLE IF NOT EXISTS visibility(scope TEXT,id TEXT,epoch INTEGER,data TEXT NOT NULL, PRIMARY KEY(scope,id));
        CREATE TABLE IF NOT EXISTS cache(key TEXT PRIMARY KEY,scope TEXT,epoch INTEGER,data TEXT);
        CREATE TABLE IF NOT EXISTS events(epoch INTEGER PRIMARY KEY,data TEXT);
        """)
        self.epoch = 0
        if self.get("meta", "epoch") is None:
            self.reset()
        else:
            self.load()

    def put(self, kind, key, data):
        self.db.execute(
            "INSERT OR REPLACE INTO records VALUES (?,?,?)", (kind, key, encode(data))
        )

    def get(self, kind, key):
        row = self.db.execute(
            "SELECT data FROM records WHERE kind=? AND id=?", (kind, key)
        ).fetchone()
        return json.loads(row[0]) if row else None

    def all(self, kind):
        return {
            k: json.loads(data)
            for k, data in self.db.execute(
                "SELECT id,data FROM records WHERE kind=? ORDER BY rowid", (kind,)
            )
        }

    def load(self):
        self.epoch = self.get("meta", "epoch")
        self.edition = self.get("meta", "edition") or 0
        self.graph = Graph(self.all("source"), self.all("claim"))
        if any(set(s["policy"]) != set(SCOPES) for s in self.graph.sources.values()):
            raise ValueError(
                "Archive was created with different audiences. Set REVOKE_DB to a new file."
            )
        self.views = {
            s: {
                k: json.loads(d)
                for k, d in self.db.execute(
                    "SELECT id,data FROM visibility WHERE scope=?", (s,)
                )
            }
            for s in SCOPES
        }
        # Refuse to serve an inconsistent persisted projection after a restart.
        if any(self.views[s] != self.graph.project(s)[0] for s in SCOPES):
            raise ValueError("Archive projections do not match the evidence")
        self.artifacts = self.all("artifact")
        self.index_artifacts()

    @contextmanager
    def transaction(self):
        with self.lock:
            self.db.execute("BEGIN IMMEDIATE")
            try:
                yield
                self.db.commit()
            except BaseException:
                self.db.rollback()
                self.load()
                raise

    def write_rows(self, scope, rows):
        self.db.executemany(
            "INSERT OR REPLACE INTO visibility VALUES(?,?,?,?)",
            ((scope, k, self.epoch, encode(v)) for k, v in rows.items()),
        )

    def record(self, action, **impact):
        self.put("meta", "epoch", self.epoch)
        self.db.execute(
            "INSERT INTO events VALUES (?,?)",
            (
                self.epoch,
                encode(
                    dict(
                        epoch=self.epoch,
                        actor="admin",
                        action=action,
                        at=now(),
                        **impact,
                    )
                ),
            ),
        )

    def events(self):
        return [
            json.loads(d)
            for (d,) in self.db.execute("SELECT data FROM events ORDER BY epoch DESC")
        ]

    def refresh(self, graph):
        self.graph = graph
        self.views = {}
        for scope in SCOPES:
            self.views[scope] = graph.project(scope)[0]
            self.write_rows(scope, self.views[scope])
        self.db.execute("DELETE FROM cache")

    def reset(self):
        with self.transaction():
            self.epoch += 1
            self.edition = 0
            self.db.execute("DELETE FROM records WHERE kind!='benchmark'")
            self.db.execute("DELETE FROM events")
            self.db.execute("DELETE FROM visibility")
            sources, claims = fixture()
            for k, v in sources.items():
                self.put("source", k, v)
            for k, v in claims.items():
                self.put("claim", k, v)
            self.refresh(Graph(sources, claims))
            self.artifacts = {}
            self.index_artifacts()
            ids = [TIME, PRESENCE, WHY]
            for kind, scope, selected, parent in [
                ("Transcript", PUBLIC, ids, None),
                ("Exhibit caption", PUBLIC, ids, "Transcript"),
                ("Spanish caption", PUBLIC, ids, "Exhibit caption"),
                ("Audio tour", PUBLIC, ids, "Spanish caption"),
                ("Cached answer", PUBLIC, ids, "Exhibit caption"),
                ("Schedule card", PUBLIC, [TIME], None),
                ("Research notes", PRIVATE, ids, None),
            ]:
                self.generate(kind, scope, selected, parent)
            self.record("Archive initialized")

    def index_artifacts(self):
        self.by_claim = {}
        self.by_parent = {}
        for a in self.artifacts.values():
            for k in a["proofs"]:
                self.by_claim.setdefault(k, set()).add(a["id"])
            if a["parent"]:
                self.by_parent.setdefault(a["parent"], set()).add(a["id"])

    def generate(self, kind, scope, selected, parent=None):
        view = self.views[scope]
        claims = self.graph.claims
        lang = "es" if kind in ("Spanish caption", "Audio tour") else "text"
        ids = [k for k in selected if view[k]["stamp"] and claims[k][lang]]
        if not ids:
            raise ValueError("No eligible content")
        proofs = {k: view[k] for k in ids}
        if kind == "Schedule card":
            if not view[B]["stamp"]:
                raise ValueError("No eligible content")
            proofs = {
                TIME: dict(stamp=view[B]["stamp"], roots=[B], valid=[TIME + "-1"])
            }
        parent_id = next(
            (
                k
                for k, v in self.artifacts.items()
                if v["kind"] == parent
                and v["status"] == "VALID"
                and v["proofs"] == proofs
            ),
            None,
        )
        item = dict(
            id=uid(),
            kind=kind,
            scope=scope,
            status="VALID",
            generation=self.epoch,
            created=now(),
            parent=parent_id,
            body=" ".join(claims[k][lang] for k in ids),
            proofs=proofs,
        )
        if kind == "Research notes":
            item["body"] += " Private accession mark " + CANARY
        self.artifacts[item["id"]] = item
        self.put("artifact", item["id"], item)
        self.index_artifacts()
        return item

    def current(self, a):
        view = self.views[a["scope"]]
        if a["status"] != "VALID" or not a["proofs"]:
            return False
        schedule = a["kind"] == "Schedule card"
        if schedule and list(a["proofs"]) != [TIME]:
            return False
        field = "es" if a["kind"] in ("Spanish caption", "Audio tour") else "text"
        parts = []
        for k, proof in a["proofs"].items():
            live = view.get(B if schedule else k)
            if (
                not live
                or not live["stamp"]
                or live["stamp"] != proof.get("stamp")
                or live["roots"] != proof.get("roots")
                or k not in self.graph.claims
                or not self.graph.claims[k][field]
            ):
                return False
            parts.append(self.graph.claims[k][field])
        if a["kind"] == "Research notes":
            if a["scope"] != PRIVATE:
                return False
            parts.append("Private accession mark " + CANARY)
        return a["body"] == " ".join(parts)

    def rebuild(self):
        with self.transaction():
            before = len(self.artifacts)
            ids = [TIME, PRESENCE, WHY]
            if not any(self.views[PUBLIC][k]["stamp"] for k in ids):
                raise ValueError("No eligible content")
            # New generations get new IDs. Keep blocked links dead after re-grant.
            for kind, root, selected in [
                ("Transcript", A, ids),
                ("Schedule card", B, [TIME]),
            ]:
                if self.views[PUBLIC][root]["stamp"] and not any(
                    a["kind"] == kind and self.current(a)
                    for a in self.artifacts.values()
                ):
                    self.generate(kind, PUBLIC, selected)
            previous = "Transcript"
            for kind in (
                "Exhibit caption",
                "Spanish caption",
                "Audio tour",
                "Cached answer",
            ):
                existing = next(
                    (
                        v
                        for v in self.artifacts.values()
                        if v["kind"] == kind
                        and v["generation"] == self.epoch
                        and self.current(v)
                    ),
                    None,
                )
                item = existing or self.generate(kind, PUBLIC, ids, previous)
                if not existing:
                    for old in list(self.artifacts.values()):
                        if (
                            old["id"] != item["id"]
                            and old["scope"] == PUBLIC
                            and old["kind"] == kind
                            and old["status"] == "VALID"
                        ):
                            old["status"] = "STALE"
                            self.put("artifact", old["id"], old)
                if kind == "Spanish caption":
                    result = item
                previous = "Exhibit caption" if kind == "Audio tour" else kind
            if len(self.artifacts) != before:
                self.edition += 1
                self.put("meta", "edition", self.edition)
            return result

    def impact(self, source_id, scope, allowed):
        view = self.views[scope]
        delta, stats = self.graph.project(scope, view, {source_id: allowed})

        def current(k):
            return delta.get(k, view[k])

        changes = {
            k: dict(before=view[k], after=row)
            for k, row in delta.items()
            if row != view[k]
        }
        affected = {}
        queue = [id for k in delta for id in self.by_claim.get(k, ())]
        while queue:
            id = queue.pop()
            a = self.artifacts[id]
            if id in affected or a["scope"] != scope or a["status"] != "VALID":
                continue
            if a["parent"] in affected or any(
                current(B if a["kind"] == "Schedule card" else k)["stamp"] != p["stamp"]
                for k, p in a["proofs"].items()
            ):
                affected[id] = (
                    "STALE"
                    if a["kind"]
                    not in ("Transcript", "Schedule card", "Research notes")
                    and any(current(k)["stamp"] for k in a["proofs"])
                    else "BLOCKED"
                )
                queue.extend(self.by_parent.get(id, ()))
        groups = {key: [] for key in ("blocked", "restored", "retained", "replaced")}
        for k in delta:
            if k not in self.graph.claims:
                continue
            old, new = view[k]["stamp"], current(k)["stamp"]
            if old and new:
                groups["retained"].append(k)
                if old != new:
                    groups["replaced"].append(k)
            elif old:
                groups["blocked"].append(k)
            elif new:
                groups["restored"].append(k)
        return delta, dict(**groups, artifacts=affected, changes=changes, **stats)

    def stale_cache_keys(self, updates, allowed_map):
        """A grant may fill an omitted caption clause or change lexical ranking."""
        stale = []
        rows = self.db.execute("SELECT key,scope,data FROM cache").fetchall()
        for key, scope, raw in rows:
            if scope not in updates:
                continue
            delta = updates[scope]
            view = self.views[scope]
            payload, proofs = json.loads(raw)
            if (
                not proofs
                or any(
                    not p.get("stamp")
                    or delta.get(k, view.get(k, {})).get("stamp") != p["stamp"]
                    for k, p in proofs.items()
                )
                or (allowed_map[scope] and payload.get("refresh_on_grant", True))
            ):
                stale.append(key)
        return stale, len(rows)

    def change(
        self, key, scope, allowed, expected=None, stage=False, expected_edition=None
    ):
        with self.lock:
            start = time.perf_counter()
            if expected is not None and expected != self.epoch:
                raise Conflict
            if expected_edition is not None and expected_edition != self.edition:
                raise Conflict
            if key not in self.graph.sources or (stage and (key != C or not allowed)):
                raise ValueError("Unknown scenario")
            src = self.graph.sources[key]
            scopes = SCOPES if stage else [scope]
            updates = {}
            report = {}
            allowed_map = {}
            for s in SCOPES:
                if s in scopes and src["policy"][s] != allowed:
                    updates[s], report[s] = self.impact(key, s, allowed)
                    allowed_map[s] = allowed
            stale_keys, cache_total = (
                self.stale_cache_keys(updates, allowed_map)
                if updates
                else ([], self.db.execute("SELECT count(*) FROM cache").fetchone()[0])
            )
            trace = dict(
                base=self.epoch,
                edition=self.edition,
                source_id=key,
                allowed=allowed,
                prior=src["policy"].copy(),
                views=report,
                cache=len(stale_keys),
                cache_total=cache_total,
                cache_preserved=cache_total - len(stale_keys),
            )
            if expected is None or not updates:
                return trace
            with self.transaction():
                self.epoch += 1
                for s, rows in updates.items():
                    src["policy"][s] = allowed
                    src["revision"][s] += 1
                    self.views[s].update(rows)
                    self.write_rows(s, rows)
                    for id, status in report[s]["artifacts"].items():
                        a = self.artifacts[id]
                        a["status"] = status
                        self.put("artifact", id, a)
                self.put("source", key, src)
                if stale_keys:
                    self.db.executemany(
                        "DELETE FROM cache WHERE key=?", ((k,) for k in stale_keys)
                    )
                trace.update(
                    epoch=self.epoch, ms=round((time.perf_counter() - start) * 1000, 3)
                )
                self.record(
                    "Newspaper added"
                    if stage
                    else ("Access granted" if allowed else "Access withdrawn"),
                    **{k: v for k, v in trace.items() if k != "epoch"},
                )
            return trace

    def overlap_warnings(self, body, origin):
        if origin is not None:
            return []
        incoming_tokens = set(normalize(body).split())
        incoming_sentences = {
            normalize(s) for s in body.replace("!", ".").replace("?", ".").split(".")
        }
        incoming_sentences.discard("")
        warnings = []
        for s in self.graph.sources.values():
            existing_tokens = set(normalize(s["body"]).split())
            existing_sentences = {
                normalize(x)
                for x in s["body"].replace("!", ".").replace("?", ".").split(".")
            }
            existing_sentences.discard("")
            shared_sentences = incoming_sentences & existing_sentences
            jaccard = (
                len(incoming_tokens & existing_tokens)
                / len(incoming_tokens | existing_tokens)
                if incoming_tokens and existing_tokens
                else 0
            )
            if shared_sentences or jaccard >= 0.6:
                warnings.append(
                    f"Overlaps existing source '{s['title']}' — verify independence before approving."
                )
        return warnings

    def check_origin(self, body, origin, exclude=None):
        """A matching document must actually be in the proposed ancestry."""
        ancestors = set()
        parent = origin
        while parent is not None:
            if parent not in self.graph.sources:
                raise ValueError("Unknown origin")
            ancestors.add(parent)
            parent = self.graph.sources[parent]["origin"]
        normalized = normalize(body)
        matches = {
            k
            for k, s in self.graph.sources.items()
            if k != exclude and normalize(s["body"]) == normalized
        }
        if matches and matches.isdisjoint(ancestors):
            raise OriginMismatch("Identical document requires its matching origin")

    def ingest(self, title, body, origin, quotes=None):
        with self.transaction():
            src = source(uid(), title, body, origin=origin, enabled=False)
            self.check_origin(body, origin)
            if quotes is not None:
                if not quotes or any(
                    not q.strip()
                    or body.find(q.strip()) < 0
                    or body.find(q.strip()) != body.rfind(q.strip())
                    for q in quotes
                ):
                    raise ValueError(
                        "Proposals must match unambiguous verbatim evidence"
                    )
                lines = [
                    (line.strip(), span(src, line.strip()))
                    for line in dict.fromkeys(q.strip() for q in quotes)
                    if normalize(line)
                ]
            else:
                lines = []
                seen = set()
                cursor = 0
                for raw in body.splitlines(keepends=True):
                    stripped = raw.strip()
                    if normalize(stripped) and stripped not in seen:
                        seen.add(stripped)
                        lead = raw.index(stripped)
                        start = cursor + lead
                        lines.append(
                            (
                                stripped,
                                dict(
                                    id=src["id"],
                                    start=start,
                                    end=start + len(stripped),
                                    quote=stripped,
                                    version=src["version"],
                                ),
                            )
                        )
                    cursor += len(raw)
            candidates = [
                claim(uid(), line[:45], line, None, [[sp]], "PENDING")
                for line, sp in lines
            ]
            if not candidates or len(candidates) > 50:
                raise ValueError("Provide 1–50 nonempty lines")
            warnings = self.overlap_warnings(body, origin)
            src["warnings"] = warnings
            graph = Graph(
                {**self.graph.sources, src["id"]: src},
                {**self.graph.claims, **{c["id"]: c for c in candidates}},
            )
            self.epoch += 1
            self.put("source", src["id"], src)
            for c in candidates:
                self.put("claim", c["id"], c)
            self.refresh(graph)
            self.record(
                "Document staged", source_id=src["id"], candidates=len(candidates)
            )
            return src["id"], warnings

    def review(self, key, approve):
        with self.transaction():
            if (
                key not in self.graph.claims
                or self.graph.claims[key]["review"] != "PENDING"
            ):
                raise ValueError("No pending claim")
            c = deepcopy(self.graph.claims[key])
            if approve:
                # A complete record copied into one segment of a mixed import
                # still needs its origin. Other segments can be approved alone.
                src = self.graph.sources[c["supports"][0]["members"][0]["id"]]
                self.check_origin(c["text"], src["origin"], exclude=src["id"])
            c["review"] = "APPROVED" if approve else "REJECTED"
            c["version"] += 1
            c["supports"][0]["verified"] = approve
            self.epoch += 1
            self.put("claim", key, c)
            self.refresh(Graph(self.graph.sources, {**self.graph.claims, key: c}))
            self.record("Claim " + c["review"].lower())
