"""Immutable evidence topology and sparse, versioned audience projections."""

import hashlib
import re
import unicodedata
from collections import defaultdict
from datetime import UTC, datetime
from graphlib import CycleError, TopologicalSorter

CANARY = "MX7Q-V9N2-ZT48"
PUBLIC, PRIVATE, CLASSROOM = SCOPES = ("PUBLIC", "PRIVATE_RESEARCH", "CLASSROOM")
A, B, C, D, E = "fe01", "ae02", "cd03", "bb04", "ec05"
TIME, PRESENCE, WHY, BOTH, SONG = "71fc", "72ef", "73fa", "74bc", "75da"


def now():
    return datetime.now(UTC).isoformat()


def normalize(text):
    return " ".join(re.findall(r"\w+", unicodedata.normalize("NFKC", text).casefold()))


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def source(id, title, body, kind="DOCUMENT", origin=None, enabled=True):
    return dict(
        id=id,
        title=title,
        kind=kind,
        body=body,
        origin=origin,
        version=1,
        created=now(),
        policy={s: enabled for s in SCOPES},
        revision={s: 1 for s in SCOPES},
    )


def claim(id, label, text, es, sets, review="APPROVED"):
    return dict(
        id=id,
        label=label,
        text=text,
        es=es,
        review=review,
        created=now(),
        version=1,
        fingerprint=digest(normalize(text)),
        supports=[
            dict(
                id=f"{id}-{i}",
                members=members,
                verified=review == "APPROVED",
                version=1,
            )
            for i, members in enumerate(sets)
        ],
    )


def span(src, quote):
    start = src["body"].index(quote)
    return dict(
        id=src["id"],
        start=start,
        end=start + len(quote),
        quote=quote,
        version=src["version"],
    )


def fixture():
    t = "The ferry departed at 06:00."
    p = "The crowd carried blue ribbons."
    w = "The blue ribbons commemorated the old ferry captain."
    a = source(A, "Lina’s interview", f"{t} {p} {w}", "INTERVIEW")
    b = source(B, "Ferry timetable", t, "TIMETABLE")
    c = source(
        C,
        "Harbor Gazette",
        "On the pier, the crowd carried blue ribbons.",
        "NEWSPAPER",
        enabled=False,
    )
    d = source(D, "Copied report", p, "DERIVED", A)
    # A second speaker describes the same event under different terms.
    song = "Children sang a farewell song on the landing."
    e = source(E, "Mateo’s interview", f"{p} {song}", "INTERVIEW", enabled=False)
    e["policy"][CLASSROOM] = True
    # Lina agreed to the public tour and staff research, never to classroom use.
    a["policy"][CLASSROOM] = False
    claims = [
        claim(
            TIME,
            "Ferry departure",
            t,
            "El ferry salió a las 06:00.",
            [[span(a, t)], [span(b, t)]],
        ),
        claim(
            PRESENCE,
            "Blue ribbons",
            p,
            "La multitud llevaba cintas azules.",
            [
                [span(a, p)],
                [span(c, "the crowd carried blue ribbons.")],
                [span(d, p)],
                [span(e, p)],
            ],
        ),
        claim(
            WHY,
            "Ribbon meaning",
            w,
            "Las cintas azules conmemoraban al antiguo capitán del ferry.",
            [[span(a, w)]],
        ),
        claim(
            BOTH,
            "Corroborated account",
            "The interview and timetable agree on the 06:00 departure.",
            "La entrevista y el horario coinciden en la salida de las 06:00.",
            [[span(a, t), span(b, t)]],
        ),
        claim(
            SONG,
            "Farewell song",
            song,
            "Los niños cantaron una canción de despedida en el embarcadero.",
            [[span(e, song)]],
        ),
    ]
    return {x["id"]: x for x in [a, b, c, d, e]}, {x["id"]: x for x in claims}


class Graph:
    def __init__(self, sources, claims):
        self.sources, self.claims = sources, claims
        self.children = defaultdict(set)
        parents = {}
        for k, s in sources.items():
            origin = s["origin"]
            if not k or s["id"] != k or (s["kind"] == "DERIVED" and not origin):
                raise ValueError("Invalid source or missing origin")
            if origin is not None and origin not in sources:
                raise ValueError("Unknown origin")
            parents[k] = [origin] if origin is not None else []
        for k, c in claims.items():
            if not k or c["id"] != k or k in parents or not c["supports"]:
                raise ValueError("Invalid claim")
            if len({j["id"] for j in c["supports"]}) != len(c["supports"]):
                raise ValueError("Ambiguous support")
            parents[k] = []
            for j in c["supports"]:
                if not j["members"]:
                    raise ValueError("Empty justification")
                for m in j["members"]:
                    parent = m["id"]
                    if parent not in sources and parent not in claims:
                        raise ValueError("Unknown parent")
                    if parent in sources:
                        body = sources[parent]["body"]
                        if not (
                            type(m["start"]) is int
                            and type(m["end"]) is int
                            and 0 <= m["start"] < m["end"] <= len(body)
                            and body[m["start"] : m["end"]] == m["quote"]
                        ):
                            raise ValueError("Unverified evidence span")
                    parents[k].append(parent)
        for child, ps in parents.items():
            for p in ps:
                self.children[p].add(child)
        try:
            self.order = list(TopologicalSorter(parents).static_order())
        except CycleError:
            raise ValueError("Circular evidence dependency") from None
        self.index = {k: i for i, k in enumerate(self.order)}

    def descendants(self, seeds):
        stack = list(seeds)
        seen = set()
        while stack:
            k = stack.pop()
            if k not in seen:
                seen.add(k)
                stack.extend(self.children.get(k, ()))
        return sorted(seen, key=self.index.get)

    def project(self, scope, base=None, changes=None):
        """Return only newly evaluated rows. No mutation, including for previews."""
        changes = changes or {}
        order = self.order if base is None else self.descendants(changes)
        rows = {}
        edges = count = 0

        def read(k):
            return rows[k] if k in rows else base[k]

        for k in order:
            valid = []
            roots = []
            stamp = ""
            if k in self.sources:
                s = self.sources[k]
                origin = s["origin"]
                edges += int(bool(origin))
                allowed = changes.get(k, s["policy"][scope])
                rev = s["revision"][scope] + int(allowed != s["policy"][scope])
                if allowed is True and (not origin or read(origin)["stamp"]):
                    roots = read(origin)["roots"] if origin else [k]
                    stamp = digest(
                        f"{k}/{s['version']}/{rev}/"
                        + (read(origin)["stamp"] if origin else "")
                    )
                    valid = [k]
            else:
                c = self.claims[k]
                for j in c["supports"]:
                    count += 1
                    members = j["members"]
                    edges += len(members)
                    if c["review"] != "APPROVED" or j["verified"] is not True:
                        continue
                    if all(
                        read(m["id"])["stamp"]
                        and type(m.get("version")) is int
                        and m.get("version")
                        == self.sources.get(m["id"], self.claims.get(m["id"]))[
                            "version"
                        ]
                        for m in members
                    ):
                        valid.append(j["id"])
                        if not stamp:
                            roots = list(
                                dict.fromkeys(
                                    r for m in members for r in read(m["id"])["roots"]
                                )
                            )
                            stamp = digest(
                                f"{j['id']}/{j['version']}/{c['version']}/"
                                + "".join(read(m["id"])["stamp"] for m in members)
                            )
            rows[k] = dict(valid=valid, roots=roots, stamp=stamp)
        return rows, dict(nodes=len(order), edges=edges, supports=count)
