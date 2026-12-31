from __future__ import annotations

from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import JSONResponse, RedirectResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.configuration.settings import get_settings
from app.core.common.api_response import ApiResponse
from app.core.security.crypto import generate_opaque_token
from app.core.security.dependencies import AuthenticatedContext, get_current_auth
from app.db.db_connection import Database
from app.db.models import LoginHistory, UserSession
from app.db.models.user import utcnow
from app.schemas.auth_schema import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    ResetPasswordRequest,
)
from app.services.auth_service import AuthService

router = APIRouter()

REFRESH_COOKIE_NAME = "qastudio_refresh"
ACCESS_COOKIE_NAME = "qastudio_access"
OAUTH_STATE_COOKIE = "qastudio_oauth_state"
OAUTH_NEXT_COOKIE = "qastudio_oauth_next"


def _attach_auth_cookies(
    response: JSONResponse | RedirectResponse, access_token: str, refresh_token: str
) -> None:
    settings = get_settings()
    response.set_cookie(
        key=ACCESS_COOKIE_NAME,
        value=access_token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=refresh_token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400,
        path="/api/v1/auth",
    )


def _clear_auth_cookies(response: JSONResponse) -> None:
    response.delete_cookie(key=ACCESS_COOKIE_NAME, path="/")
    response.delete_cookie(key=REFRESH_COOKIE_NAME, path="/api/v1/auth")


@router.get("/google/status")
async def google_oauth_status():
    settings = get_settings()
    configured = bool(settings.GOOGLE_OAUTH_CLIENT_ID and settings.GOOGLE_OAUTH_CLIENT_SECRET)
    return ApiResponse.success(data={"configured": configured})


@router.get("/google/login")
async def google_login(next_path: str = Query(default="/", alias="next", max_length=200)):
    settings = get_settings()
    if not settings.GOOGLE_OAUTH_CLIENT_ID or not settings.GOOGLE_OAUTH_CLIENT_SECRET:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google OAuth is not configured yet. Add GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET to .env.",
        )

    state = generate_opaque_token(24)
    safe_next = next_path if next_path.startswith("/") and not next_path.startswith("//") else "/"
    params = urlencode(
        {
            "client_id": settings.GOOGLE_OAUTH_CLIENT_ID,
            "redirect_uri": settings.GOOGLE_OAUTH_REDIRECT_URI,
            "response_type": "code",
            "scope": "openid email profile",
            "state": state,
            "prompt": "select_account",
        }
    )
    resp = RedirectResponse(url=f"{settings.GOOGLE_OAUTH_AUTH_URL}?{params}", status_code=302)
    resp.set_cookie(
        key=OAUTH_STATE_COOKIE,
        value=state,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        max_age=600,
        path="/api/v1/auth/google",
    )
    resp.set_cookie(
        key=OAUTH_NEXT_COOKIE,
        value=safe_next,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        max_age=600,
        path="/api/v1/auth/google",
    )
    return resp


async def _fetch_google_userinfo(code: str) -> dict:
    settings = get_settings()
    async with httpx.AsyncClient(timeout=10.0) as client:
        token_resp = await client.post(
            settings.GOOGLE_OAUTH_TOKEN_URL,
            data={
                "code": code,
                "client_id": settings.GOOGLE_OAUTH_CLIENT_ID,
                "client_secret": settings.GOOGLE_OAUTH_CLIENT_SECRET,
                "redirect_uri": settings.GOOGLE_OAUTH_REDIRECT_URI,
                "grant_type": "authorization_code",
            },
        )
        if token_resp.status_code != 200:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Failed to exchange Google authorization code",
            )
        access_token = token_resp.json().get("access_token")
        if not access_token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Google token response missing access_token",
            )

        info_resp = await client.get(
            settings.GOOGLE_OAUTH_USERINFO_URL,
            headers={"Authorization": f"Bearer {access_token}"},
        )
        if info_resp.status_code != 200:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Failed to fetch Google user profile",
            )
        return info_resp.json()


@router.get("/google/callback")
async def google_callback(
    request: Request,
    code: str | None = Query(default=None),
    state: str | None = Query(default=None),
    error: str | None = Query(default=None),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    settings = get_settings()
    if error:
        return RedirectResponse(url=f"{settings.FRONTEND_URL}/?auth_error={error}", status_code=302)

    expected_state = request.cookies.get(OAUTH_STATE_COOKIE)
    if not code or not state or not expected_state or state != expected_state:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid OAuth state or authorization code",
        )

    userinfo = await _fetch_google_userinfo(code)
    email = userinfo.get("email")
    if not email or not userinfo.get("email_verified", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Verified Gmail / Google email is required",
        )

    client_ip = request.client.host if request.client else "127.0.0.1"
    user_agent = request.headers.get("user-agent", "")
    result, is_new_user = await AuthService.login_or_register_google(
        db,
        email=email,
        display_name=userinfo.get("name", ""),
        client_ip=client_ip,
        user_agent=user_agent,
    )

    next_path = request.cookies.get(OAUTH_NEXT_COOKIE) or "/"
    if not next_path.startswith("/") or next_path.startswith("//"):
        next_path = "/"
    target_path = (
        f"/character-creator?next={next_path}" if is_new_user and not result["user"]["hasCharacter"] else next_path
    )

    resp = RedirectResponse(url=f"{settings.FRONTEND_URL}{target_path}", status_code=302)
    _attach_auth_cookies(resp, result["accessToken"], result["refreshToken"])
    resp.delete_cookie(key=OAUTH_STATE_COOKIE, path="/api/v1/auth/google")
    resp.delete_cookie(key=OAUTH_NEXT_COOKIE, path="/api/v1/auth/google")
    return resp


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(
    payload: RegisterRequest,
    request: Request,
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    client_ip = request.client.host if request.client else "127.0.0.1"
    user_agent = request.headers.get("user-agent", "")
    result = await AuthService.register(
        db,
        email=str(payload.email),
        password=payload.password,
        display_name=payload.display_name,
        client_ip=client_ip,
        user_agent=user_agent,
    )
    resp = ApiResponse.success(
        data=result,
        message="Account created successfully",
        status_code=status.HTTP_201_CREATED,
    )
    _attach_auth_cookies(resp, result["accessToken"], result["refreshToken"])
    return resp


@router.post("/login")
async def login(
    payload: LoginRequest,
    request: Request,
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    client_ip = request.client.host if request.client else "127.0.0.1"
    user_agent = request.headers.get("user-agent", "")
    result = await AuthService.login(
        db,
        email=str(payload.email),
        password=payload.password,
        client_ip=client_ip,
        user_agent=user_agent,
    )
    resp = ApiResponse.success(data=result, message="Signed in successfully")
    _attach_auth_cookies(resp, result["accessToken"], result["refreshToken"])
    return resp


@router.post("/refresh")
async def refresh_token(
    request: Request,
    payload: RefreshRequest | None = None,
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    raw_refresh = (payload.refresh_token if payload else None) or request.cookies.get(
        REFRESH_COOKIE_NAME
    )
    if not raw_refresh:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing refresh token",
        )
    result = await AuthService.refresh(db, refresh_token=raw_refresh)
    resp = ApiResponse.success(data=result, message="Session refreshed")
    _attach_auth_cookies(resp, result["accessToken"], result["refreshToken"])
    return resp


@router.get("/me")
async def current_user(
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    user_payload = await AuthService.build_user_payload(db, auth.user, auth.email)
    return ApiResponse.success(data=user_payload)


@router.post("/logout")
async def logout(
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    await AuthService.logout(db, auth.session)
    resp = ApiResponse.success(data={"loggedOut": True}, message="Signed out")
    _clear_auth_cookies(resp)
    return resp


@router.post("/logout-all")
async def logout_all_devices(
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    revoked = await AuthService.logout_all(db, auth.user)
    resp = ApiResponse.success(
        data={"loggedOut": True, "revokedSessions": revoked},
        message="Signed out from all devices",
    )
    _clear_auth_cookies(resp)
    return resp


@router.post("/change-password")
async def change_password(
    payload: ChangePasswordRequest,
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    data = await AuthService.change_password(
        db,
        user=auth.user,
        current_session=auth.session,
        current_password=payload.current_password,
        new_password=payload.new_password,
    )
    return ApiResponse.success(data=data, message="Password updated")


@router.post("/forgot-password")
async def forgot_password(
    payload: ForgotPasswordRequest,
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    await AuthService.request_password_reset(db, email=str(payload.email))
    # Never reveal whether an account exists for the supplied email
    return ApiResponse.success(
        data={"accepted": True},
        message="If an account exists for this email, reset instructions have been issued",
    )


@router.post("/reset-password")
async def reset_password(
    payload: ResetPasswordRequest,
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    data = await AuthService.reset_password(
        db,
        raw_token=payload.token,
        new_password=payload.new_password,
    )
    return ApiResponse.success(data=data, message="Password has been reset")


@router.get("/login-history")
async def my_login_history(
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    rows = (
        await db.execute(
            select(LoginHistory)
            .where(LoginHistory.user_id == auth.user.id)
            .order_by(LoginHistory.created_at.desc())
            .limit(20)
        )
    ).scalars().all()
    return ApiResponse.success(
        data=[
            {
                "id": h.id,
                "provider": h.provider,
                "success": h.success,
                "failureReason": h.failure_reason,
                "ipMasked": h.ip_masked,
                "userAgent": h.user_agent,
                "createdAt": h.created_at.isoformat(),
            }
            for h in rows
        ]
    )


@router.get("/sessions")
async def list_my_sessions(
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    rows = (
        await db.execute(
            select(UserSession)
            .where(UserSession.user_id == auth.user.id)
            .order_by(UserSession.created_at.desc())
        )
    ).scalars().all()
    return ApiResponse.success(
        data=[
            {
                "id": s.id,
                "status": s.status,
                "ipMasked": s.ip_masked,
                "userAgent": s.user_agent,
                "current": s.id == auth.session.id,
                "createdAt": s.created_at.isoformat(),
                "expiresAt": s.expires_at.isoformat(),
            }
            for s in rows
        ]
    )


@router.delete("/sessions/{session_id}")
async def revoke_my_session(
    session_id: str,
    auth: AuthenticatedContext = Depends(get_current_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    sess = (
        await db.execute(
            select(UserSession).where(
                UserSession.id == session_id, UserSession.user_id == auth.user.id
            )
        )
    ).scalar_one_or_none()
    if not sess:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")
    sess.status = "revoked"
    sess.revoked_at = utcnow()
    await db.commit()
    return ApiResponse.success(data={"id": sess.id, "status": "revoked"})
