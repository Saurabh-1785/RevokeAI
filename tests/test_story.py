"""Sentence-level sources, the before/after comparison and consent letters."""

import json

import pytest
from test_api import client, question, revoke

from backend.audit import MIXED
from backend.compare import compare
from backend.graph import CLASSROOM, PRIVATE, PUBLIC, A
from backend.letters import read_letter, verify
from backend.main import create_app

LETTER = (
    "Please take my story out of the public tour and chatbot, including "
    "translations. You can keep it for staff research."
)


def cell(result, stage, audience):
    return next(
        c for c in result["stages"][stage]["cells"] if c["audience"] == audience
    )


def test_every_sentence_names_its_own_source():
    app = create_app(":memory:")
    a, v, s = client(app), client(app, "visitor"), client(app, "staff")
    revoke(a)
    a.post("/api/admin/scenarios/add-newspaper", json={"expected_epoch": 2})
    data = question(v)
    got = [(x["text"], [r["title"] for r in x["sources"]]) for x in data["sentences"]]
    assert got == [
        ("The ferry departed at 06:00.", ["Ferry timetable"]),
        ("The crowd carried blue ribbons.", ["Harbor Gazette"]),
        ("The available public records do not establish that detail.", []),
    ]
    assert " ".join(x["text"] for x in data["sentences"]) == data["answer"]
    research = question(s, "Which interview mentioned the ribbons?", "research")
    assert research["sentences"][0]["sources"][0]["title"] == "Lina’s interview"


def test_comparison_follows_the_problem_statement():
    r = compare(MIXED)
    assert (r["leaked"], r["lost"], r["answers"]) == (0, 0, 12)
    for audience in ("Visitor", "Exhibit editor"):
        before, after, paper = (cell(r, i, audience) for i in range(3))
        assert len(before["sentences"]) == 3 and not before["withheld"]
        assert after["sentences"][0]["sources"] == ["Ferry timetable"]
        assert after["sentences"][0]["change"] == "new source"
        assert len(after["withheld"]) == 2
        assert paper["sentences"][1]["change"] == "returned"
        assert paper["sentences"][1]["sources"] == ["Harbor Gazette"]
        assert ["captain" in w["text"] for w in paper["withheld"]] == [True]
    assert all(not cell(r, i, "Researcher")["withheld"] for i in range(3))


def test_comparison_detects_a_leak_and_a_lost_fact(monkeypatch):
    from backend.answers import Answers

    ask = Answers.ask

    def frozen(self, *args, **kw):
        data, ids = ask(self, *args, **kw)
        return self.__dict__.setdefault("old", {}).setdefault(args[3], (data, ids))

    monkeypatch.setattr(Answers, "ask", frozen)
    assert compare(MIXED)["leaked"] > 0

    def silent(self, *args, **kw):
        data, ids = ask(self, *args, **kw)
        if self.store.epoch > 1:
            data.update(sentences=[], answer_status="unavailable")
            ids = []
        return data, ids

    monkeypatch.setattr(Answers, "ask", silent)
    assert compare(MIXED)["lost"] > 0


def test_comparison_is_admin_only_and_leaves_the_archive_alone():
    app = create_app(":memory:")
    a, v, s = client(app), client(app, "visitor"), client(app, "staff")
    for c in (v, s):
        assert c.post("/api/admin/compare", json={"question": MIXED}).status_code == 403
    assert a.post("/api/admin/compare", json={"question": MIXED}).json()["leaked"] == 0
    assert app.state.store.epoch == 1
    assert "captain" in question(v)["answer"]


@pytest.mark.parametrize(
    "text,expected",
    [
        (LETTER, {PUBLIC: False, PRIVATE: True}),
        ("Use it in classrooms, but not on the public tour.", {CLASSROOM: True, PUBLIC: False}),
        (
            "Remove it everywhere except staff research.",
            {PUBLIC: False, PRIVATE: True, CLASSROOM: False},
        ),
        ("I don’t mind if researchers keep a copy.", {PRIVATE: True}),
        ("Students can no longer use my interview.", {CLASSROOM: False}),
        ("Visitors can hear it. Do not show it to visitors.", {PUBLIC: False}),
        ("Do not show it to visitors. Visitors can hear it.", {PUBLIC: False}),
    ],
)
def test_letter_wording(text, expected):
    changes, unclear = read_letter(text)
    assert {c["audience"]: c["allowed"] for c in changes} == expected and not unclear


@pytest.mark.parametrize("text", ["Please remove my interview.", "About the school visit."])
def test_unclear_letters_are_left_to_a_person(text):
    changes, unclear = read_letter(text)
    assert not changes and unclear


def test_letter_only_proposes():
    app = create_app(":memory:")
    a, v = client(app), client(app, "visitor")
    body = dict(source_id=A, letter=LETTER)
    assert v.post("/api/admin/consent/letter", json=body).status_code == 403
    data = a.post("/api/admin/consent/letter", json=body).json()
    assert [(c["audience"], c["allowed"], c["current"]) for c in data["changes"]] == [
        (PUBLIC, False, True),
        (PRIVATE, True, True),
    ]
    assert app.state.store.epoch == 1 and "captain" in question(v)["answer"]


def test_model_letter_reading_is_verified():
    class Reader:
        enabled = True
        model = "stub"
        reply = [dict(audience=CLASSROOM, allowed=False, quote="staff research")]

        def read_letter(self, letter):
            return self.reply, 3

    app = create_app(":memory:", Reader())
    a = client(app)
    body = dict(source_id=A, letter=LETTER, use_model=True)

    def post():
        return a.post("/api/admin/consent/letter", json=body).json()

    assert post()["mode"] == "Live · verified"
    Reader.reply = [dict(audience=PUBLIC, allowed=True, quote="I allow everything")]
    data = post()
    assert data["mode"] == "Offline fallback" and not data["changes"][0]["allowed"]
    assert "allow everything" not in json.dumps(data)
    for bad in ([], "x", [dict(audience="ALL", allowed=True, quote="tour")]):
        with pytest.raises(ValueError):
            verify(bad, LETTER)
