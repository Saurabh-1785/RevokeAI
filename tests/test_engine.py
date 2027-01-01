from copy import deepcopy

import pytest

from backend.answers import Answers, authorize
from backend.graph import (
    BOTH,
    PRESENCE,
    PRIVATE,
    PUBLIC,
    TIME,
    WHY,
    A,
    B,
    C,
    D,
    Graph,
    claim,
    fixture,
    normalize,
)
from backend.store import Conflict, Store


@pytest.mark.parametrize(
    "a,b,c", [(bool(i & 1), bool(i & 2), bool(i & 4)) for i in range(8)]
)
def test_truth(a, b, c):
    s = Store(":memory:")
    for k, on in [(A, a), (B, b), (C, c)]:
        s.change(k, PUBLIC, on, s.epoch)
    view = s.views[PUBLIC]
    for k, allowed in [
        (TIME, a or b),
        (PRESENCE, a or c),
        (WHY, a),
        (D, a),
        (BOTH, a and b),
    ]:
        assert bool(view[k]["stamp"]) == allowed
    assert view == s.graph.project(PUBLIC)[0]
    assert s.views[PRIVATE][WHY]["stamp"]
    assert len(view[TIME]["valid"]) == a + b


def test_dependency():
    sources, claims = fixture()
    claims["next"] = claim("next", "label", "text", None, [[{"id": WHY, "version": 1}]])
    g = Graph(sources, claims)
    v = g.project(PUBLIC)[0]
    assert v["next"]["roots"] == [A]
    assert "next" in g.descendants([A]) and B not in g.descendants([A])
    assert not g.project(PUBLIC, v, {A: False})[0]["next"]["stamp"]
    sources[A]["version"] += 1
    assert not g.project(PUBLIC)[0]["next"]["stamp"]
    for group in [
        [],
        [{"id": "next", "version": 1}],
        [{"id": "missing", "version": 1}],
    ]:
        claims["next"]["supports"][0]["members"] = group
        with pytest.raises(ValueError):
            Graph(sources, claims)
    sources, claims = fixture()
    sources[A]["origin"] = D
    with pytest.raises(ValueError):
        Graph(sources, claims)


def test_preview_rollback(tmp_path, monkeypatch):
    s = Store(tmp_path / "case.sqlite")
    before = deepcopy(s.views)
    snapshot = list(s.db.iterdump())
    preview = s.change(A, PUBLIC, False)
    assert snapshot == list(s.db.iterdump()) and s.views == before
    with monkeypatch.context() as m:
        m.setattr(s, "record", lambda *a, **kw: 1 / 0)
        with pytest.raises(ZeroDivisionError):
            s.change(A, PUBLIC, False, 1)
    assert s.views == before and s.epoch == 1
    trace = s.change(A, PUBLIC, False, 1)
    assert trace["views"] == preview["views"]
    assert len(trace["views"][PUBLIC]["artifacts"]) == 5
    s.change(A, PUBLIC, False, 2)
    assert s.epoch == 2
    with pytest.raises(Conflict):
        s.change(A, PUBLIC, True, 1)
    assert Store(tmp_path / "case.sqlite").views == s.views


def test_roles_cache():
    s = Store(":memory:")
    ask = Answers(s).ask
    assert normalize("  FERRY?  ") == "ferry"
    assert authorize("staff", "exhibit") == PUBLIC
    with pytest.raises(PermissionError):
        authorize("visitor", "research")
    assert not ask("visitor", "a", "ferry?")[0]["cached"]
    assert ask("visitor", "a", "Ferry")[0]["cached"]
    assert not ask("visitor", "b", "ferry")[0]["cached"]
    s.change(A, PUBLIC, False, 1)
    result = ask("visitor", "a", "ferry")[0]
    assert not result["cached"] and result["authorized_citations"][0]["id"] == B


def test_repeated_conflict_discards_replies():
    store = Store(":memory:")

    class Conflicting:
        model = "stub"
        enabled = True

        def compose_answer(self, context):
            store.change(C, PUBLIC, store.epoch == 1, store.epoch)
            return list(context), 12

    with pytest.raises(Conflict):
        Answers(store, Conflicting()).ask("visitor", "session", "Ferry and ribbons?")
    assert store.epoch == 3
    assert not store.db.execute("SELECT * FROM cache").fetchone()


def test_other_scope_and_origin_chain():
    s = Store(":memory:")
    key, _ = s.ingest("Second copy", "Signal flags fluttered.", D)
    id = next(k for k, c in s.graph.claims.items() if c["review"] == "PENDING")
    s.review(id, True)
    s.change(key, PUBLIC, True, s.epoch)
    assert s.views[PUBLIC][id]["roots"] == [A]
    s.change(A, PUBLIC, False, s.epoch)
    assert not s.views[PUBLIC][id]["stamp"]
    s.change(A, PRIVATE, False, s.epoch)
    assert not any(s.current(a) and a["scope"] == PRIVATE for a in s.artifacts.values())
    s.change(A, PUBLIC, True, s.epoch)
    s.rebuild()
    assert (
        len(
            [
                a
                for a in s.artifacts.values()
                if s.current(a) and a["kind"] == "Transcript"
            ]
        )
        == 1
    )


def test_stale_cache_stamp():
    import json

    s = Store(":memory:")
    service = Answers(s)
    service.ask("visitor", "sample", "ferry")
    key, data = s.db.execute("SELECT key,data FROM cache").fetchone()
    payload, proofs = json.loads(data)
    proofs[TIME]["stamp"] = "wrong"
    payload["answer"] = "stale"
    s.db.execute(
        "UPDATE cache SET data=? WHERE key=?", (json.dumps([payload, proofs]), key)
    )
    result, _ = service.ask("visitor", "sample", "ferry")
    assert not result["cached"] and "06:00" in result["answer"]


def test_generated_graph():
    from backend.benchmark import benchmark

    bench = benchmark(seed=42, events=12, sizes=(100, 500))
    assert all(
        not row["mismatches"] and not row["false_approvals"] for row in bench["rows"]
    )
    assert bench["document"] == {"naive": 0, "grounded": 1}
