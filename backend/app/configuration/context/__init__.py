from contextlib import asynccontextmanager
from typing import AsyncGenerator

from fastapi import FastAPI
from sqlalchemy import text

from app.api.routes import router
from app.configuration.logger.config import log
from app.configuration.middleware import register_middlewares
from app.configuration.settings import get_settings
from app.core.exception_handler import register_exception_handlers
from app.db.db_connection import Database
from app.db.seed import seed_initial_data


class AppLifespanManager:
    @asynccontextmanager
    async def run(self, app: FastAPI) -> AsyncGenerator[None, None]:
        await self._startup()
        try:
            yield
        finally:
            await self._shutdown()

    async def _startup(self) -> None:
        settings = get_settings()
        if settings.DB_INIT:
            await Database.create_tables()
            session_factory = Database.get_sessionmaker()
            async with session_factory() as session:
                await session.execute(text("SELECT 1"))
                await seed_initial_data(session)
            log.info("Database ready & initial seed verified")
        log.info("QAStudio Backend startup complete.")

    async def _shutdown(self) -> None:
        await Database.dispose()
        log.info("QAStudio Backend shutdown complete.")


def create_app() -> FastAPI:
    settings = get_settings()
    lifespan_manager = AppLifespanManager()

    app = FastAPI(
        title=settings.PROJECT_NAME,
        version="0.2.0",
        lifespan=lifespan_manager.run,
    )
    app.include_router(router, prefix="/api/v1")
    register_middlewares(app)
    register_exception_handlers(app)
    log.info("FastAPI application created successfully")
    return app
