"""Replay one question for every audience before and after the consent story.

Uses a fresh in-memory copy of the fixture, so the live archive never changes.
Verdicts read source policies directly rather than trusting the graph projection.
"""

from .answers import Answers
from .graph import CLASSROOM, PRIVATE, PUBLIC, A, C
from .store import Store

STAGES = (
    ("Before withdrawal", "Lina’s interview is public."),
    ("After Lina withdraws", "Her interview stays available for staff research."),
    ("After the newspaper", "An independent clipping is added."),
)
AUDIENCES = (
    ("Visitor", "visitor", "visitor", PUBLIC),
    ("Exhibit editor", "staff", "exhibit", PUBLIC),
    ("Classroom", "staff", "classroom", CLASSROOM),
    ("Researcher", "staff", "research", PRIVATE),
)


def source_allowed(store, key, scope):
    """A source counts only while it and everything it was copied from are allowed."""
    while key:
        source = store.graph.sources[key]
        if not source["policy"][scope]:
            return False
        key = source["origin"]
    return True


def entitled(store, claim, scope):
    return any(
        all(source_allowed(store, m["id"], scope) for m in j["members"])
        for j in store.graph.claims[claim]["supports"]
    )


def compare(question, language="en"):
    store = Store(":memory:")
    try:
        answers = Answers(store)
        seen = {name: {} for name, *_ in AUDIENCES}
        stages = []
        leaked = lost = 0
        for i, (title, note) in enumerate(STAGES):
            if i == 1:
                store.change(A, PUBLIC, False, store.epoch)
            elif i == 2:
                store.change(C, PUBLIC, True, store.epoch, stage=True)
            cells = []
            for name, role, purpose, _ in AUDIENCES:
                data, ids = answers.ask(
                    role, "compare", question, purpose, language, offline=True
                )
                scope = data["scope"]
                history = seen[name]
                field = "es" if language == "es" else "text"
                shown = {}
                sentences = []
                for s in data["sentences"]:
                    titles = [r["title"] for r in s["sources"]]
                    key = s["claim"]
                    change = None
                    if key:
                        shown[key] = titles
                        if i and key not in history:
                            change = "new"
                        elif i and not history[key]["shown"]:
                            change = "returned"
                        elif i and history[key]["sources"] != titles:
                            change = "new source"
                    sentences.append(dict(text=s["text"], sources=titles, change=change))
                leaks = [k for k in ids if not entitled(store, k, scope)]
                gone = [k for k in history if k not in shown]
                missing = [k for k in gone if entitled(store, k, scope)]
                leaked += len(leaks)
                lost += len(missing)
                cells.append(
                    dict(
                        audience=name,
                        status=data["answer_status"],
                        scope=scope,
                        sentences=sentences,
                        withheld=[
                            dict(
                                text=store.graph.claims[k][field]
                                or store.graph.claims[k]["text"],
                                sources=history[k]["sources"],
                            )
                            for k in gone
                        ],
                        leaked=len(leaks),
                        lost=len(missing),
                    )
                )
                for k in history:
                    history[k]["shown"] = k in shown
                for k, titles in shown.items():
                    history[k] = dict(shown=True, sources=titles)
            stages.append(dict(title=title, note=note, cells=cells))
        return dict(
            question=question,
            stages=stages,
            answers=len(STAGES) * len(AUDIENCES),
            leaked=leaked,
            lost=lost,
        )
    finally:
        store.db.close()
