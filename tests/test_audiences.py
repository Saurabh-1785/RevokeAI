"""The second speaker (classroom only) and the speaker-name filter comparison."""

import pytest
from test_api import client, question

from backend.answers import Answers, authorize
from backend.audit import MIXED, run_audit
from backend.benchmark import fixture_metrics
from backend.graph import CLASSROOM, PRIVATE, PUBLIC, A, B, C, E
from backend.main import create_app
from backend.store import Store

SONG_QUESTION = "What song did the children sing?"


def titles(data):
    return [r["title"] for r in data["authorized_citations"]]


def test_same_event_depends_on_whose_account_supports_it():
    app = create_app(":memory:")
    admin, visitor, staff = client(app), client(app, "visitor"), client(app, "staff")
    admin.post(
        "/api/admin/consent/apply",
        json=dict(source_id=A, allowed=False, expected_epoch=1),
    ).raise_for_status()
    # Mateo also saw the ribbons, but his terms do not cover the public.
    public = question(visitor)
    assert "ribbon" not in public["answer"] and titles(public) == ["Ferry timetable"]
    lesson = question(staff, purpose="classroom")
    assert "blue ribbons" in lesson["answer"] and "captain" not in lesson["answer"]
    assert titles(lesson) == ["Ferry timetable", "Mateo’s interview"]
    assert lesson["scope"] == CLASSROOM and lesson["answer_status"] == "partial"
    assert "farewell" in question(staff, SONG_QUESTION, "classroom")["answer"]
    for purpose, c in [("visitor", visitor), ("exhibit", staff), ("research", staff)]:
        data = question(c, SONG_QUESTION, purpose)
        assert data["answer_status"] == "unavailable" and not titles(data)
    assert "Mateo" not in visitor.get("/api/public/sources").text


def test_classroom_access_and_publication_narrowing():
    app = create_app(":memory:")
    visitor, staff = client(app, "visitor"), client(app, "staff")
    with pytest.raises(PermissionError):
        authorize("visitor", "classroom")
    body = dict(question=SONG_QUESTION, purpose="classroom")
    assert visitor.post("/api/chat", json=body).status_code == 403
    assert visitor.get("/api/artifacts?purpose=classroom").status_code == 403
    data = question(
        staff, "What song did the children sing, for public display?", "classroom"
    )
    assert data["scope"] == PUBLIC and "farewell" not in data["answer"]


def test_revoking_classroom_clears_its_cached_answer_only():
    store = Store(":memory:")
    answers = Answers(store)

    def ask(purpose):
        return answers.ask("staff", "s", MIXED, purpose, offline=True)[0]

    ask("classroom"), ask("research")
    store.change(E, CLASSROOM, False, store.epoch)
    after = ask("classroom")
    assert not after["cached"] and "ribbon" not in after["answer"]
    assert ask("research")["cached"]


@pytest.mark.parametrize("scope", [PUBLIC, PRIVATE, CLASSROOM])
def test_audit_passes_for_every_speaker_combination(scope):
    for mask in range(16):
        store = Store(":memory:")
        for i, source in enumerate((A, B, C, E)):
            store.change(source, scope, bool(mask & (1 << i)), store.epoch)
        failed = [r for r in run_audit(Answers(store))["cases"] if not r["passed"]]
        assert not failed, (mask, failed)
        store.db.close()


def test_older_archive_without_the_audience_is_refused(tmp_path):
    path = tmp_path / "old.sqlite"
    store = Store(path)
    source = store.graph.sources[A]
    del source["policy"][CLASSROOM]
    store.put("source", A, source)
    store.db.close()
    with pytest.raises(ValueError, match="REVOKE_DB"):
        Store(path)


def test_name_filter_leaks_and_document_filter_over_removes():
    for rows in fixture_metrics()["filters"].values():
        by = {r["strategy"]: r for r in rows}
        name, whole, ours = (
            by[k] for k in ("Speaker name filter", "Whole-document filter", "RevokeAI")
        )
        assert name["leaked"] > 0 and name["retained"] == name["public"]
        assert whole["leaked"] == 0 and whole["retained"] < whole["public"]
        assert ours["leaked"] == 0 and ours["retained"] == ours["public"] > 0
