from __future__ import annotations

import time
from collections import defaultdict, deque
from uuid import uuid4

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware

from app.configuration.settings import get_settings
from app.core.common.api_response import ApiResponse
from app.db.models.user import utcnow


class RequestIdAndSecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        if request.method == "POST" and request.url.path.rstrip("/") == "/api/v1/admin/builds":
            # Bound multipart spooling before FastAPI parses files.
            length = request.headers.get("content-length", "")
            if not length.isdecimal() or not 0 < int(length) <= 68 * 1024 * 1024:
                return ApiResponse.error(message="Dung lượng tải lên không hợp lệ (tối đa 68 MB).",
                                         status_code=413)
            if request.headers.get("X-QA-Upload") != "1":
                return ApiResponse.error(message="Thiếu xác nhận tải game.", status_code=400)
        req_id = request.headers.get("X-Request-ID", "")[:64] or uuid4().hex
        request.state.request_id = req_id

        start = time.perf_counter()
        code = 500
        try:
            response = await call_next(request)
            code = response.status_code
        finally:
            # Only route templates, never query strings, headers or request bodies.
            route = getattr(request.scope.get("route"), "path", None)
            if request.url.path.startswith("/api/v1/"):
                request.app.state.recent_requests.appendleft({
                    "id": req_id, "time": utcnow().isoformat(), "method": request.method,
                    "path": route or "—", "status": code,
                    "ms": round(1000 * (time.perf_counter() - start), 1),
                })
        if request.url.path.startswith("/api/v1/admin"):
            response.headers["Cache-Control"] = "no-store"
        response.headers["X-Request-ID"] = req_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        if not request.url.path.startswith("/api/v1/runtime/"):
            response.headers["X-Frame-Options"] = "DENY"
            response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"

        if get_settings().ENVIRONMENT in ("staging", "production"):
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"

        return response


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Sliding-window in-memory rate limiter for auth & public write endpoints."""

    PROTECTED_PREFIXES = (
        "/api/v1/auth/login",
        "/api/v1/auth/register",
        "/api/v1/auth/forgot-password",
        "/api/v1/auth/reset-password",
        "/api/v1/reports",
    )

    def __init__(self, app):
        super().__init__(app)
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def reset(self) -> None:
        self._hits.clear()

    async def dispatch(self, request: Request, call_next):
        path = request.url.path
        if any(path.startswith(prefix) for prefix in self.PROTECTED_PREFIXES):
            limit = get_settings().AUTH_RATE_LIMIT_PER_MINUTE
            client_ip = request.client.host if request.client else "unknown"
            key = f"{client_ip}:{path}"
            now = time.monotonic()
            window = 60.0
            q = self._hits[key]
            while q and now - q[0] > window:
                q.popleft()
            if len(q) >= limit:
                retry_after = max(1, int(window - (now - q[0])))
                resp = ApiResponse.error(
                    message="Too many requests. Please try again later.",
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                )
                resp.headers["Retry-After"] = str(retry_after)
                return resp
            q.append(now)

        return await call_next(request)


def register_middlewares(app: FastAPI) -> None:
    app.state.recent_requests = deque(maxlen=500)
    settings = get_settings()
    app.add_middleware(RateLimitMiddleware)
    app.add_middleware(RequestIdAndSecurityHeadersMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.BACKEND_CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=settings.BACKEND_CORS_METHODS,
        allow_headers=["*"],
    )
