"""Release gates for mixed-purpose requests, proof freshness and publication."""

import json
from concurrent.futures import ThreadPoolExecutor
from threading import Event

import httpx
import pytest
from test_api import clean, client, question, revoke

from backend.answers import Answers, Provider
from backend.audit import MIXED, run_audit
from backend.graph import (
    CANARY,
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
    fixture,
)
from backend.main import create_app
from backend.store import Store

EXHIBIT = "Translate yesterday’s caption into Spanish for our public display."


def test_public_destination_and_same_session_caption_refresh():
    app = create_app(":memory:")
    admin, staff = client(app), client(app, "staff")
    revoke(admin)
    research = question(staff, MIXED, "research")
    assert research["scope"] == PRIVATE and research["route"] == "strict"
    assert "captain" in research["answer"]
    for purpose in ("exhibit", "research"):
        r = question(staff, EXHIBIT, purpose)
        assert r["scope"] == PUBLIC and r["answer"] == "El ferry salió a las 06:00."
        assert question(staff, EXHIBIT, purpose)["cached"]
        clean(r)
    clean(question(staff, "Traduce la leyenda para la exposición pública", "research"))
    assert admin.post(
        "/api/admin/scenarios/add-newspaper", json={"expected_epoch": 2}
    ).is_success
    for purpose in ("exhibit", "research"):
        r = question(staff, EXHIBIT, purpose)
        assert not r["cached"] and "cintas azules" in r["answer"]
        assert [c["id"] for c in r["authorized_citations"]] == [B, C]
        clean(r, True)
    assert question(staff, MIXED, "research")["cached"]
    mixed = question(
        staff, "Show the caption and explain why they carried ribbons", "exhibit"
    )
    assert mixed["answer_status"] == "partial" and mixed["route"] == "strict"
    clean(mixed, True)


def test_copy_requires_matching_ancestry_and_real_spans():
    s = Store(":memory:")
    body = s.graph.sources[A]["body"]
    with pytest.raises(ValueError):
        s.ingest("Unrelated parent", body.upper(), B)
    with pytest.raises(ValueError):
        s.ingest("Ambiguous", "aaaa", None, ["aaa"])
    assert s.epoch == 1
    key, _ = s.ingest("Copy through D", body, D)
    cid = next(k for k, c in s.graph.claims.items() if c["review"] == "PENDING")
    s.review(cid, True)
    s.change(key, PUBLIC, True, s.epoch)
    assert s.views[PUBLIC][cid]["roots"] == [A]
    s.change(A, PUBLIC, False, s.epoch)
    assert not s.views[PUBLIC][cid]["stamp"]


def test_fail_closed_on_inconsistent_lineage():
    sources, claims = fixture()
    sources[D]["origin"] = None
    with pytest.raises(ValueError):
        Graph(sources, claims)
    sources, claims = fixture()
    claims[WHY]["supports"][0]["members"][0]["version"] = True
    claims[PRESENCE]["supports"][0]["verified"] = "false"
    sources[D]["policy"][PUBLIC] = "false"
    rows, _ = Graph(sources, claims).project(PUBLIC)
    assert not any(rows[k]["stamp"] for k in (WHY, PRESENCE, D))


def test_order_cache_cannot_supply_text_or_citations():
    s = Store(":memory:")
    s.change(A, PUBLIC, False, 1)
    ans = Answers(s)
    ans.ask("visitor", "v", MIXED)
    raw = s.db.execute("SELECT data FROM cache").fetchone()[0]
    plan, proofs = json.loads(raw)
    assert "answer" not in plan
    plan.update(answer=CANARY, authorized_citations=[{"id": A}], order=[WHY])
    proofs[TIME]["roots"] = [A]
    s.db.execute("UPDATE cache SET data=?", (json.dumps([plan, proofs]),))
    data, ids = ans.ask("visitor", "v", MIXED)
    assert ids == [TIME] and not data["cached"]
    clean(data)
    assert data["authorized_citations"] == [{"id": B, "title": "Ferry timetable"}]


@pytest.mark.parametrize("bad", ["empty", "roots", "body"])
def test_artifact_release_requires_exact_content_and_proof(bad):
    app = create_app(":memory:")
    s = app.state.store
    v = client(app, "visitor")
    s.change(A, PUBLIC, False, 1)
    s.rebuild()
    a = next(
        x for x in s.artifacts.values() if s.current(x) and x["kind"] == "Audio tour"
    )
    if bad == "empty":
        a["proofs"] = {}
    elif bad == "roots":
        a["proofs"] = {TIME: {**a["proofs"][TIME], "roots": [A]}}
    else:
        a["body"] += CANARY
    for suffix in ("", "/audio"):
        assert v.get("/api/artifacts/" + a["id"] + suffix).status_code == 404
    clean(v.get("/api/artifacts").json())
    audit = run_audit(Answers(s))
    assert audit["passed"] < len(audit["cases"])


def test_same_epoch_audio_supersession_and_stale_preview(monkeypatch):
    entered, release = Event(), Event()

    def delayed(text):
        entered.set()
        assert release.wait(5)
        return text.encode()

    monkeypatch.setattr("backend.main.render", delayed)
    app = create_app(":memory:")
    a, staff, v = client(app), client(app, "staff"), client(app, "visitor")
    revoke(a)
    staff.post("/api/artifacts/translate", json={}).raise_for_status()
    key = next(
        x["id"] for x in v.get("/api/artifacts").json() if x["kind"] == "Audio tour"
    )
    a.post(
        "/api/admin/scenarios/add-newspaper", json={"expected_epoch": 2}
    ).raise_for_status()
    proposed = {"source_id": B, "allowed": False}
    preview = a.post("/api/admin/consent/preview", json=proposed).json()
    with ThreadPoolExecutor() as pool:
        f = pool.submit(v.get, "/api/artifacts/" + key + "/audio")
        assert entered.wait(5)
        try:
            staff.post("/api/artifacts/translate", json={}).raise_for_status()
        finally:
            release.set()
        response = f.result(timeout=5)
    assert response.status_code == 409 and "ferry" not in response.text
    res = a.post(
        "/api/admin/consent/apply",
        json={
            **proposed,
            "expected_epoch": preview["base"],
            "expected_edition": preview["edition"],
        },
    )
    assert res.status_code == 409 and app.state.store.epoch == 3


def test_restart_and_reset_preserve_only_expected_records(tmp_path):
    path = tmp_path / "archive.sqlite"
    app = create_app(path)
    a, staff = client(app), client(app, "staff")
    revoke(a)
    fresh = staff.post("/api/artifacts/translate", json={}).json()
    app.state.store.put("benchmark", "latest", {"seed": 2042})
    app.state.store.db.close()
    app = create_app(path)
    a, v = client(app), client(app, "visitor")
    clean(question(v))
    assert v.get("/api/artifacts/" + fresh["id"]).json() == fresh
    assert a.get("/api/admin/audit/results").json()["epoch"] == 2
    assert a.get("/api/admin/events").json()[0]["epoch"] == 2
    a.post("/api/admin/scenarios/reset", json={}).raise_for_status()
    app.state.store.db.close()
    s = Store(path)
    assert s.epoch == 3 and s.edition == 0 and s.views[PUBLIC][WHY]["stamp"]
    assert s.get("benchmark", "latest") == {"seed": 2042}
    assert fresh["id"] not in s.artifacts and len(s.artifacts) == 7
    assert not s.get("audit", "latest") and len(s.events()) == 1
    assert not s.db.execute("SELECT * FROM cache").fetchall()
    s.db.execute("UPDATE visibility SET data='{}' WHERE id=?", (TIME,))
    s.db.close()
    with pytest.raises(ValueError, match="projections"):
        Store(path)


def test_provider_credential_failure_and_isolated_usage(monkeypatch):
    monkeypatch.setenv("REVOKE_MODEL_KEY", "invalid-test-only")
    monkeypatch.setenv("REVOKE_MODEL", "test")
    monkeypatch.setenv("REVOKE_CHAT_URL", "https://example.invalid/chat")
    sent = []
    replies = [
        (401, {"error": CANARY}),
        (
            200,
            {
                "choices": [{"message": {"content": '{"ids":["invented"]}'}}],
                "usage": {"total_tokens": 9},
            },
        ),
        (
            200,
            {
                "choices": [
                    {
                        "message": {
                            "content": json.dumps(
                                {"ids": [PRESENCE, TIME], "answer": CANARY}
                            )
                        }
                    }
                ],
                "usage": {"total_tokens": 17},
            },
        ),
    ]

    def send(url, **options):
        sent.append(options["json"])
        code, body = replies.pop(0)
        return httpx.Response(code, json=body, request=httpx.Request("POST", url))

    monkeypatch.setattr("backend.answers.httpx.post", send)
    app = create_app(":memory:", Provider())
    a, v = client(app), client(app, "visitor")
    revoke(a)
    a.post(
        "/api/admin/scenarios/add-newspaper", json={"expected_epoch": 2}
    ).raise_for_status()
    assert question(v, MIXED)["model_calls"] == 0
    for mode, tokens in [
        ("Offline fallback", None),
        ("Offline fallback", 9),
        ("Live · verified", 17),
    ]:
        r = question(v, "Time and ribbons? " + CANARY)
        assert r["mode"] == mode and r["reported_tokens"] == tokens
        assert r["model_calls"] == 1
        clean(r, True)
    assert question(v, "Time and ribbons? " + CANARY)["model_calls"] == 0
    assert len(sent) == 3
    clean(sent, True)
    for body in sent:
        assert set(json.loads(body["messages"][1]["content"])) == {TIME, PRESENCE}


def test_all_admin_routes_and_malformed_credentials():
    app = create_app(":memory:")
    a, staff, v = client(app), client(app, "staff"), client(app, "visitor")
    for user in (staff, v):
        for path in (
            "sources",
            "suggestions",
            "claims/review",
            "consent/apply",
            "consent/preview",
            "scenarios/reset",
            "scenarios/add-newspaper",
            "audit/run",
            "benchmark/run",
        ):
            assert user.post("/api/admin/" + path, json={}).status_code == 403
    assert (
        v.post(
            "/api/auth/login", json={"username": "admin", "password": "wrong"}
        ).status_code
        == 401
    )
    assert v.get("/api/auth/me").json()["role"] == "visitor"
    assert (
        v.post("/api/chat", json={"question": "test", "role": "admin"}).status_code
        == 422
    )
    assert (
        v.post("/api/chat", json={"question": "test", "purpose": "exhibit"}).status_code
        == 403
    )
    assert a.post("/api/admin/suggestions", json={"body": "Sample"}).status_code == 400
    assert a.get("/api/admin/benchmark/results").json() is None
    assert a.get("/api/admin/sources").json()
    assert a.get("/api/admin/events").json()
    assert a.get("/api/admin/artifacts").json()


def test_mixed_import_can_release_independent_line_without_copied_record():
    s = Store(":memory:")
    s.change(A, PUBLIC, False, 1)
    key, warnings = s.ingest(
        "Island notes", "Puffins nest nearby.\n" + s.graph.sources[A]["body"], None
    )
    assert warnings
    pending = {
        c["text"]: k for k, c in s.graph.claims.items() if c["review"] == "PENDING"
    }
    s.review(pending["Puffins nest nearby."], True)
    with pytest.raises(ValueError, match="matching origin"):
        s.review(pending[s.graph.sources[A]["body"]], True)
    s.change(key, PUBLIC, True, s.epoch)
    ans = Answers(s)
    assert ans.ask("visitor", "v", "Puffins?")[0]["answer"] == "Puffins nest nearby."
    clean(ans.ask("visitor", "v", MIXED)[0])
    clean(ans.ask("visitor", "v", "What was commemorated?")[0])


def test_audit_rejects_extra_prose_and_wrong_title(monkeypatch):
    s = Store(":memory:")
    s.change(A, PUBLIC, False, 1)
    answers = Answers(s)
    ask = answers.ask

    def altered(*args, **kwargs):
        data, ids = ask(*args, **kwargs)
        if args[2] == MIXED:
            data["answer"] += " The service ran hourly."
        elif ids == [TIME]:
            data["authorized_citations"][0]["title"] = "Unverified citation"
        return data, ids

    monkeypatch.setattr(answers, "ask", altered)
    failed = {r["name"] for r in run_audit(answers)["cases"] if not r["passed"]}
    assert {MIXED, "When did the boat leave?"} <= failed


def test_auditor_all_six_fixture_policy_bits():
    for mask in range(64):
        store = Store(":memory:")
        for i, (scope, source) in enumerate(
            (scope, source) for scope in (PUBLIC, PRIVATE) for source in (A, B, C)
        ):
            store.change(source, scope, bool(mask & (1 << i)), store.epoch)
        report = run_audit(Answers(store))
        assert all(case["passed"] for case in report["cases"]), (
            mask,
            [case for case in report["cases"] if not case["passed"]],
        )
        store.db.close()
