from fastapi import APIRouter

from app.api.admin import router as admin_router
from app.api.auth import router as auth_router
from app.api.games import router as games_router
from app.api.health_check import router as health_check_router
from app.api.operations import router as operations_router
from app.api.profile import router as profile_router
from app.api.reports import router as reports_router

router = APIRouter()

router.include_router(health_check_router, tags=["health-check"])
router.include_router(auth_router, prefix="/auth", tags=["auth"])
router.include_router(games_router, prefix="/games", tags=["games"])
router.include_router(profile_router, prefix="/profile", tags=["profile"])
router.include_router(reports_router, prefix="/reports", tags=["reports"])
router.include_router(admin_router, prefix="/admin", tags=["admin"])

router.include_router(operations_router, tags=["operations"])
