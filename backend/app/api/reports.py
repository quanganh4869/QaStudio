from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.common.api_response import ApiResponse
from app.core.security.crypto import encrypt_email
from app.core.security.dependencies import AuthenticatedContext, get_optional_auth
from app.db.db_connection import Database
from app.db.models import ActivityLog, FeatureFlag, UserReport
from app.schemas.profile_schema import ReportCreateRequest

router = APIRouter()


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_report(
    payload: ReportCreateRequest,
    auth: AuthenticatedContext | None = Depends(get_optional_auth),
    db: AsyncSession = Depends(Database.get_async_db_session),
):
    flag = await db.get(FeatureFlag, "enable_reports")
    if flag and not flag.enabled:
        raise HTTPException(503, "Hệ thống đang tạm ngưng nhận phản hồi.")
    report = UserReport(
        user_id=auth.user.id if auth else None,
        topic=payload.topic,
        game_id=payload.gameId,
        contact_email_encrypted=encrypt_email(str(payload.email)) if payload.email else None,
        message=payload.message.strip(),
        status="New",
    )
    db.add(report)
    db.add(ActivityLog(user_id=report.user_id, game_id=report.game_id, action="report"))
    await db.commit()
    await db.refresh(report)
    return ApiResponse.success(
        data={"id": report.id, "status": report.status},
        message="Report received",
        status_code=status.HTTP_201_CREATED,
    )
