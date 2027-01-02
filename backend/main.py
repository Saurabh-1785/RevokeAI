import asyncio
import os
import secrets
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from itsdangerous import BadSignature, URLSafeTimedSerializer
from pydantic import BaseModel, ConfigDict, Field
from starlette.concurrency import run_in_threadpool
from starlette.datastructures import MutableHeaders
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .answers import Answers, artifact_payload, authorize
from .audit import run_audit
from .compare import compare
from .graph import PUBLIC, A, C
from .letters import read_letter, verify
from .speech import render
from .store import Conflict, OriginMismatch, Store


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, strict=True)


class Login(Input):
    username: str = Field(max_length=32)
    password: str = Field(max_length=100)


class Question(Input):
    question: str = Field(min_length=1, max_length=1000)
    purpose: Literal["visitor", "research", "exhibit", "classroom"] = "visitor"
    language: Literal["en", "es"] = "en"


class Change(Input):
    source_id: str
    audience: Literal["PUBLIC", "PRIVATE_RESEARCH", "CLASSROOM"] = PUBLIC
    allowed: bool
    stage: bool = False


class Apply(Change):
    expected_epoch: int
    expected_edition: int | None = None


class Epoch(Input):
    expected_epoch: int


class Proposal(Input):
    body: str = Field(min_length=1, max_length=16000)


class Letter(Input):
    source_id: str
    letter: str = Field(min_length=1, max_length=4000)
    use_model: bool = False


class Comparison(Input):
    question: str = Field(min_length=1, max_length=1000)
    language: Literal["en", "es"] = "en"


class Upload(Input):
    title: str = Field(min_length=1, max_length=80)
    body: str = Field(min_length=1, max_length=16000)
    origin: str | None = None
    independent: bool = False
    quotes: list[str] | None = Field(default=None, max_length=50)


class Review(Input):
    claim_id: str
    approve: bool
    evidence_checked: bool = False


def create_app(path=None, provider=None):
    store = Store(path or os.getenv("REVOKE_DB", "museum.sqlite"))
    answers = Answers(store, provider)
    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
    app.state.store = store
    sessions = {}
    signer = URLSafeTimedSerializer(secrets.token_hex(32))
    release = asyncio.Lock()
    passwords = {
        "visitor": os.getenv("REVOKE_VISITOR_PASSWORD") or "123456",
        "staff": os.getenv("REVOKE_STAFF_PASSWORD") or "123456",
        "admin": os.getenv("REVOKE_ADMIN_PASSWORD") or "123456",
    }
    cookie_secure = os.getenv("REVOKE_COOKIE_SECURE", "").strip().lower() in (
        "1",
        "true",
        "yes",
    )
    extra_hosts = [
        h.strip().removeprefix("https://").removeprefix("http://").strip("/")
        for h in [
            *os.getenv("REVOKE_ALLOWED_HOSTS", "").split(","),
            os.getenv("RENDER_EXTERNAL_HOSTNAME", ""),  # Set by Render
        ]
        if h.strip()
    ]
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=["localhost", "127.0.0.1", "testserver", *extra_hosts],
    )

    security_headers = {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": (
            "default-src 'self'; style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data:; object-src 'none'; base-uri 'none'; "
            "form-action 'self'; frame-ancestors 'none'"
        ),
    }

    def error(status, message):
        return JSONResponse(
            {"detail": message},
            status_code=status,
            headers=security_headers,
        )

    # Buffer each API result. A single ASGI lock serializes epoch changes and final send,
    # while retrieval/provider work remains outside that lock.
    class Boundary:
        def __init__(self, app):
            self.app = app

        async def __call__(self, scope, receive, send):
            if scope["type"] != "http":
                return await self.app(scope, receive, send)
            req = Request(scope, receive)
            api = req.url.path.startswith("/api/")

            async def secure(message):
                if message["type"] == "http.response.start":
                    MutableHeaders(scope=message).update(security_headers)
                await send(message)

            if not api:
                return await self.app(scope, receive, secure)
            if req.method != "GET":
                if (
                    req.headers.get("origin")
                    not in (None, str(req.base_url).rstrip("/"))
                    or req.headers.get("x-revoke") != "1"
                ):
                    return await error(403, "Request denied")(scope, receive, send)
                size = req.headers.get("content-length", "")
                if (
                    not size.isdigit()
                    or len(size) > 6
                    or int(size) > 65536
                    or "transfer-encoding" in req.headers
                ):
                    return await error(413, "Invalid payload size")(
                        scope, receive, send
                    )
            messages = []

            async def capture(message):
                messages.append(message)

            async def run():
                try:
                    await self.app(scope, receive, capture)
                except Exception:
                    messages.clear()
                    await error(500, "Request failed safely")(scope, receive, capture)

            async def publish():
                if (
                    getattr(req.state, "epoch", store.epoch) != store.epoch
                    or getattr(req.state, "edition", store.edition) != store.edition
                    or getattr(req.state, "sid", None)
                    and req.state.sid not in sessions
                ):
                    return await error(409, "Session or policy changed. Retry.")(
                        scope, receive, send
                    )
                for m in messages:
                    await secure(m)

            if (
                req.method == "POST"
                and req.url.path != "/api/chat"
                and req.url.path
                not in (
                    "/api/admin/benchmark/run",
                    "/api/admin/suggestions",
                    "/api/admin/consent/letter",
                    "/api/admin/compare",
                )
            ):
                async with release:
                    await run()
                    await publish()
            else:
                await run()
                async with release:
                    await publish()

    app.add_middleware(Boundary)

    @app.exception_handler(RequestValidationError)
    async def invalid(req, exc):
        return error(422, "Invalid request")

    @app.exception_handler(ValueError)
    async def rejected(req, exc):
        return error(400, "Invalid evidence or unavailable content")

    @app.exception_handler(OriginMismatch)
    async def duplicate(req, exc):
        return error(
            400,
            "This text duplicates an existing record. Import it separately with its matching origin.",
        )

    @app.exception_handler(PermissionError)
    async def denied(req, exc):
        return error(403, "Access denied")

    @app.exception_handler(Conflict)
    async def conflict(req, exc):
        return error(409, "Policy changed. Refresh and retry.")

    def identity(request):
        try:
            sid = signer.loads(request.cookies.get("revoke", ""), max_age=28800)
        except BadSignature:
            return None, None
        return sid, sessions.get(sid)

    async def user(request: Request):
        sid, role = identity(request)
        if not role:
            raise HTTPException(401, "Sign in required")
        request.state.sid = sid
        request.state.epoch = store.epoch
        if request.url.path.startswith("/api/artifacts") and request.method == "GET":
            request.state.edition = store.edition
        return role

    async def manager(role=Depends(user)):
        if role != "admin":
            raise PermissionError

    def info(role):
        return dict(
            role=role,
            epoch=store.epoch,
            edition=store.edition,
            mode="Live enabled" if answers.provider.enabled else "Offline",
        )

    @app.get("/api/health")
    async def health():
        return {"status": "ok"}

    @app.get("/api/auth/me")
    async def me(request: Request):
        return info(identity(request)[1])

    @app.post("/api/auth/login")
    async def login(request: Request, item: Login):
        expected = passwords.get(item.username, "invalid-placeholder-password")
        ok = secrets.compare_digest(expected.encode(), item.password.encode())
        if item.username not in passwords or not ok:
            raise HTTPException(401, "Invalid credentials")
        sessions.pop(identity(request)[0], None)
        sid = secrets.token_urlsafe(24)
        sessions[sid] = item.username
        response = JSONResponse(info(item.username))
        response.set_cookie(
            "revoke",
            signer.dumps(sid),
            httponly=True,
            samesite="strict",
            secure=cookie_secure,
            max_age=28800,
        )
        return response

    @app.post("/api/auth/logout")
    async def logout(request: Request):
        sessions.pop(identity(request)[0], None)
        response = JSONResponse({"ok": True})
        response.delete_cookie(
            "revoke",
            httponly=True,
            samesite="strict",
            secure=cookie_secure,
        )
        return response

    @app.get("/api/public/sources")
    async def sources(role=Depends(user)):
        # Only approved root evidence is discoverable, even after a document grant.
        visible = store.views[PUBLIC]
        roots = {r for k in store.graph.claims for r in visible[k]["roots"]}
        return [
            dict(id=k, title=s["title"])
            for k, s in store.graph.sources.items()
            if visible[k]["stamp"]
            and not s["origin"]
            and (k in roots or s["kind"] != "DOCUMENT")
        ]

    @app.post("/api/chat")
    async def chat(request: Request, item: Question, role=Depends(user)):
        payload, _ = await run_in_threadpool(
            answers.ask,
            role,
            request.state.sid,
            item.question,
            item.purpose,
            item.language,
        )
        request.state.epoch = payload["policy_epoch"]
        for sentence in payload["sentences"]:
            del sentence["claim"]  # Internal graph ID
        return payload

    @app.get("/api/artifacts")
    async def artifacts(role=Depends(user), purpose: str = "visitor"):
        scope = authorize(role, purpose)
        return [
            artifact_payload(store, a)
            for a in reversed(list(store.artifacts.values()))
            if a["scope"] == scope and store.current(a)
        ]

    @app.get("/api/artifacts/{key}")
    async def artifact(key: str, role=Depends(user), purpose: str = "visitor"):
        scope = authorize(role, purpose)
        a = store.artifacts.get(key)
        if not a or scope != a["scope"] or not store.current(a):
            raise HTTPException(404, "Unavailable")
        return artifact_payload(store, a)

    @app.get("/api/artifacts/{key}/audio")
    async def audio(key: str, role=Depends(user)):
        a = store.artifacts.get(key)
        if (
            not a
            or a["scope"] != PUBLIC
            or a["kind"] != "Audio tour"
            or not store.current(a)
        ):
            raise HTTPException(404, "Unavailable")
        return Response(
            await run_in_threadpool(render, a["body"]), media_type="audio/wav"
        )

    @app.post("/api/artifacts/translate")
    async def translate(role=Depends(user)):
        authorize(role, "exhibit")
        return artifact_payload(store, store.rebuild())

    admin = APIRouter(prefix="/api/admin", dependencies=[Depends(manager)])

    def inventory_artifacts():
        return [
            {**a, "body": a["body"] if store.current(a) else ""}
            for a in store.artifacts.values()
        ]

    @admin.get("/graph")
    async def graph():
        return dict(
            epoch=store.epoch,
            edition=store.edition,
            sources=store.graph.sources,
            claims=store.graph.claims,
            views=store.views,
            artifacts=inventory_artifacts(),
            events=store.events(),
            interview=A,
            newspaper=C,
            audit=store.get("audit", "latest"),
            benchmark=store.get("benchmark", "latest"),
        )

    @admin.get("/sources")
    async def inventory():
        return list(store.graph.sources.values())

    @admin.get("/events")
    async def events():
        return store.events()

    @admin.get("/artifacts")
    async def archive():
        return inventory_artifacts()

    @admin.post("/consent/preview")
    async def preview(item: Change):
        return store.change(
            item.source_id, item.audience, item.allowed, stage=item.stage
        )

    @admin.post("/consent/apply")
    async def apply(request: Request, item: Apply):
        trace = store.change(
            item.source_id,
            item.audience,
            item.allowed,
            item.expected_epoch,
            item.stage,
            item.expected_edition,
        )
        request.state.epoch = store.epoch
        trace["audit_ran"] = bool(trace["views"])
        if trace["views"]:
            run_audit(answers)
        return trace

    @admin.post("/consent/letter")
    async def letter(item: Letter):
        """Propose changes only. Each one still needs a preview and an admin's approval."""
        if item.source_id not in store.graph.sources:
            raise ValueError
        mode, unclear = "Offline", []
        model = answers.provider
        changes = None
        if item.use_model and model.enabled:
            try:
                found, _ = await run_in_threadpool(model.read_letter, item.letter)
                changes, mode = verify(found, item.letter), "Live · verified"
            except Exception:
                mode = "Offline fallback"
        if changes is None:
            changes, unclear = read_letter(item.letter)
        policy = store.graph.sources[item.source_id]["policy"]
        return dict(
            source_id=item.source_id,
            changes=[{**c, "current": policy[c["audience"]]} for c in changes],
            unclear=unclear,
            mode=mode,
        )

    @admin.post("/compare")
    async def before_after(item: Comparison):
        return await run_in_threadpool(compare, item.question, item.language)

    @admin.post("/scenarios/add-newspaper")
    async def add(request: Request, item: Epoch):
        return await apply(
            request,
            Apply(
                source_id=C,
                allowed=True,
                stage=True,
                expected_epoch=item.expected_epoch,
            ),
        )

    @admin.post("/scenarios/reset")
    async def reset(request: Request):
        store.reset()
        request.state.epoch = store.epoch
        return info("admin")

    @admin.post("/suggestions")
    async def suggest(item: Proposal):
        model = answers.provider
        if not model.enabled:
            raise HTTPException(400, "Model unavailable. Use line review.")
        try:
            quotes, tokens = await run_in_threadpool(model.extract_claims, item.body)
            if (
                not isinstance(quotes, list)
                or not 1 <= len(quotes) <= 50
                or any(
                    not isinstance(q, str)
                    or not q.strip()
                    or q != q.strip()
                    or item.body.find(q) < 0
                    or item.body.find(q) != item.body.rfind(q)
                    for q in quotes
                )
            ):
                raise ValueError
            return {
                "quotes": list(dict.fromkeys(quotes)),
                "model_calls": 1,
                "tokens": tokens if type(tokens) is int and tokens >= 0 else None,
            }
        except Exception:
            raise HTTPException(
                502, "No verified suggestions. Use line review."
            ) from None

    @admin.post("/sources")
    async def ingest(request: Request, item: Upload):
        if bool(item.origin) == item.independent:
            raise ValueError
        key, warnings = store.ingest(item.title, item.body, item.origin, item.quotes)
        request.state.epoch = store.epoch
        return {"id": key, "warnings": warnings}

    @admin.post("/claims/review")
    async def review(request: Request, item: Review):
        if item.approve and not item.evidence_checked:
            raise ValueError
        store.review(item.claim_id, item.approve)
        request.state.epoch = store.epoch
        return info("admin")

    @admin.post("/audit/run")
    async def audit():
        return run_audit(answers)

    @admin.get("/audit/results")
    async def results():
        return store.get("audit", "latest")

    @admin.post("/benchmark/run")
    async def bench():
        from .benchmark import benchmark

        report = await run_in_threadpool(benchmark)
        with store.lock:
            store.put("benchmark", "latest", report)
        return report

    @admin.get("/benchmark/results")
    async def metrics():
        return store.get("benchmark", "latest")

    app.include_router(admin)
    dist = Path(__file__).resolve().parents[1] / "frontend/dist"
    if dist.is_dir():
        app.mount("/", StaticFiles(directory=dist, html=True))
    return app
