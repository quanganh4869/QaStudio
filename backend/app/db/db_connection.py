from __future__ import annotations

from typing import AsyncGenerator, Optional

from sqlalchemy import event
from sqlalchemy.engine import URL
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlmodel import SQLModel

from app.configuration.logger.config import log
from app.configuration.settings import get_settings


class Database:
    _engine: Optional[AsyncEngine] = None
    _sessionmaker: Optional[async_sessionmaker[AsyncSession]] = None
    _override_url: Optional[str] = None

    @classmethod
    def set_url_override(cls, url: Optional[str]) -> None:
        """Used by test suite to inject an isolated in-memory or temp SQLite DB."""
        cls._override_url = url
        cls._engine = None
        cls._sessionmaker = None

    @classmethod
    def get_url(cls) -> URL | str:
        if cls._override_url:
            return cls._override_url
        settings = get_settings()
        if settings.POSTGRES_SERVER:
            return URL.create(
                drivername="postgresql+asyncpg",
                username=settings.POSTGRES_USER,
                password=settings.POSTGRES_PASSWORD,
                host=settings.POSTGRES_SERVER,
                port=settings.POSTGRES_PORT,
                database=settings.POSTGRES_DB,
            )
        return settings.SQLITE_URL

    @classmethod
    def get_async_engine(cls) -> AsyncEngine:
        if cls._engine is None:
            settings = get_settings()
            url = cls.get_url()
            kwargs: dict = {"echo": settings.DB_ECHO, "future": True}
            if isinstance(url, str) and url.startswith("sqlite"):
                kwargs["connect_args"] = {"check_same_thread": False}
            else:
                kwargs["pool_pre_ping"] = True
            cls._engine = create_async_engine(url, **kwargs)
            if isinstance(url, str) and url.startswith("sqlite"):
                @event.listens_for(cls._engine.sync_engine, "connect")
                def _enable_sqlite_fks(dbapi_conn, _connection_record):
                    cursor = dbapi_conn.cursor()
                    cursor.execute("PRAGMA foreign_keys=ON")
                    cursor.close()
        return cls._engine

    @classmethod
    def get_sessionmaker(cls) -> async_sessionmaker[AsyncSession]:
        if cls._sessionmaker is None:
            engine = cls.get_async_engine()
            cls._sessionmaker = async_sessionmaker(
                bind=engine,
                expire_on_commit=False,
                autoflush=False,
            )
        return cls._sessionmaker

    @classmethod
    async def create_tables(cls) -> None:
        # Import all models so SQLModel.metadata registers every table
        import app.db.models  # noqa: F401

        engine = cls.get_async_engine()
        async with engine.begin() as conn:
            await conn.run_sync(SQLModel.metadata.create_all)

    @classmethod
    async def dispose(cls) -> None:
        if cls._engine is not None:
            await cls._engine.dispose()
            cls._engine = None
            cls._sessionmaker = None

    @classmethod
    async def get_async_db_session(cls) -> AsyncGenerator[AsyncSession, None]:
        session_maker = cls.get_sessionmaker()
        async with session_maker() as async_session:
            try:
                yield async_session
            except Exception as exc:  # noqa: BLE001
                await async_session.rollback()
                log.error(f"Database session error: {type(exc).__name__}")
                raise
