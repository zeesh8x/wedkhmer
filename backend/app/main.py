import asyncio
import contextlib
import logging
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from starlette.exceptions import HTTPException
from app.api.v1 import admin, auth, catalog, guests, orders, public, weddings
from app.core.config import settings
from app.core.db import session_factory
from app.services.watcher import watch

log = logging.getLogger("wedkhmer")


@contextlib.asynccontextmanager
async def lifespan(_: FastAPI):
    task = asyncio.create_task(watch()) if settings.database_url and settings.payment_watch_seconds else None
    yield
    if task:
        task.cancel()


app = FastAPI(title="WedKhmer API", version="0.1.0", docs_url="/api/docs", openapi_url="/api/openapi.json", lifespan=lifespan)


def error(status: int, code: str, message: str, details=None):
    return JSONResponse({"error": {"code": code, "message": message, "details": details}}, status_code=status)


@app.middleware("http")
async def guard(request: Request, call_next):
    if request.method not in ("GET", "HEAD", "OPTIONS"):
        # CSRF: another website cannot add a custom header without a CORS permission this API never gives.
        if request.headers.get("x-wk-csrf") != "1":
            return error(403, "csrf", "Missing request verification header")
        length = request.headers.get("content-length")
        if "chunked" in request.headers.get("transfer-encoding", "") or (length and int(length) > 9 * 1024 * 1024):
            return error(413, "too_large", "The request is too large")
    response = await call_next(request)
    response.headers.setdefault("Cache-Control", "no-store")
    return response


@app.exception_handler(HTTPException)
async def http_error(_: Request, exc: HTTPException):
    codes = {401: "unauthorized", 402: "plan_required", 403: "forbidden", 404: "not_found", 409: "conflict", 413: "too_large", 415: "unsupported_file", 429: "rate_limited", 405: "method_not_allowed", 503: "unavailable"}
    return error(exc.status_code, codes.get(exc.status_code, "http_error"), str(exc.detail))


@app.exception_handler(RequestValidationError)
async def invalid(_: Request, exc: RequestValidationError):
    return error(422, "validation_error", "The request is not valid",
                 [{"field": ".".join(map(str, e["loc"])), "message": e["msg"]} for e in exc.errors()])


@app.exception_handler(SQLAlchemyError)
async def database_error(_: Request, exc: SQLAlchemyError):
    log.exception("database error", exc_info=exc)
    return error(503, "database_unavailable", "The database is unavailable")


@app.get("/api/v1/health", tags=["health"])
def health():
    try:
        with session_factory()() as db:
            db.execute(text("select 1"))
        database = "ok"
    except Exception:
        database = "unavailable"
    return {"status": "ok", "database": database}


for module in (catalog, auth, weddings, orders, admin, guests, public):
    app.include_router(module.router, prefix="/api/v1")
