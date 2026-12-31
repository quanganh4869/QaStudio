from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.configuration.logger.config import log
from app.core.common.api_response import ApiResponse
from app.db.db_connection import Database

router = APIRouter()


@router.get("/health")
async def health_check():
    return ApiResponse.success(data={"status": "ok"}, message="QAStudio API is healthy")


@router.get("/health/live")
async def liveness_probe():
    return ApiResponse.success(data={"status": "alive"}, message="Process is alive")


@router.get("/health/ready")
async def readiness_probe(db: AsyncSession = Depends(Database.get_async_db_session)):
    try:
        await db.execute(text("SELECT 1"))
    except Exception as exc:  # noqa: BLE001
        log.error(f"Readiness check failed: {type(exc).__name__}")
        return ApiResponse.error(
            message="Database unavailable",
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        )
    return ApiResponse.success(
        data={"status": "ready", "database": "ok"},
        message="QAStudio API is ready",
    )
