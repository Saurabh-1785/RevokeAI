"""Turn a speaker's letter into proposed permission changes. Nothing here applies them."""

import re

from .graph import CLASSROOM, PRIVATE, PUBLIC, SCOPES

WORDS = {
    PUBLIC: r"public|publicly|tours?|chat ?bots?|visitors?|website|online|exhibits?|exhibitions?|displays?|captions?|translations?|audio",
    PRIVATE: r"research|researchers?|staff|scholars?|academic|internal|internally",
    CLASSROOM: r"class|classes|classrooms?|schools?|students?|teach|teaching|teachers?|lessons?|education|educational",
}
AUDIENCE = {k: re.compile(rf"\b(?:{v})\b", re.I) for k, v in WORDS.items()}
EVERYWHERE = re.compile(
    r"\b(?:everywhere|everything|anywhere|anything|completely|entirely|altogether|all uses)\b",
    re.I,
)
CONSENTING = re.compile(
    r"\b(?:(?:do not|don't) mind|no (?:problem|objection)s?|not a problem)\b", re.I
)
DENY = re.compile(
    r"\b(?:remove|withdraw|revoke|delete|erase|stop|pull|forbid|not|never|cannot|no longer"
    r"|out of|take (?:\S+ ){1,6}(?:out|down|off))\b|n't\b",
    re.I,
)
GRANT = re.compile(
    r"\b(?:keep|can|may|allow|permit|fine|ok|okay|happy|welcome|agree|continue|use|share)\b",
    re.I,
)
SENTENCE = re.compile(r"[^.;!?\n]+[.;!?]?")
TURN = re.compile(r"\b(but|however|although|except(?: for)?|and (?=you (?:can|may)\b))", re.I)


def clauses(letter):
    for sentence in SENTENCE.finditer(letter):
        start, joiner = sentence.start(), ""
        for turn in TURN.finditer(letter, sentence.start(), sentence.end()):
            yield letter[start : turn.start()].strip(" ,\n"), joiner
            start, joiner = turn.end(), turn.group(1).lower()
        yield letter[start : sentence.end()].strip(" ,\n"), joiner


def read_letter(letter):
    """Plain wording rules. Anything unclear is returned for a person to decide."""
    found, unclear = {}, []
    previous = None
    for quote, joiner in clauses(letter.replace("’", "'")):
        if not quote:
            continue
        named = [k for k in SCOPES if AUDIENCE[k].search(quote)]
        if not named and EVERYWHERE.search(quote):
            named = list(SCOPES)
        exception = joiner.startswith("except") and previous is not None
        if exception:
            allowed = not previous
        elif CONSENTING.search(quote):
            allowed = True
        elif DENY.search(quote):
            allowed = False
        elif GRANT.search(quote):
            allowed = True
        else:
            allowed = None
        if not named or allowed is None:
            if named or allowed is not None:
                unclear.append(quote)
            previous = allowed if allowed is not None else previous
            continue
        for k in named:
            # A refusal wins over a permission unless the letter states an exception.
            if exception or k not in found or not allowed:
                found[k] = dict(audience=k, allowed=allowed, quote=quote)
        previous = allowed
    return [found[k] for k in SCOPES if k in found], unclear


def verify(changes, letter):
    """Accept model proposals only with known audiences and exact quotations."""
    if not isinstance(changes, list) or not 1 <= len(changes) <= 10:
        raise ValueError
    found = {}
    for c in changes:
        if (
            not isinstance(c, dict)
            or c.get("audience") not in SCOPES
            or type(c.get("allowed")) is not bool
            or not isinstance(c.get("quote"), str)
            or not c["quote"].strip()
            or c["quote"] not in letter
        ):
            raise ValueError
        k = c["audience"]
        if k not in found or not c["allowed"]:
            found[k] = dict(audience=k, allowed=c["allowed"], quote=c["quote"].strip())
    return [found[k] for k in SCOPES if k in found]
