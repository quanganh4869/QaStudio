from functools import lru_cache
from pathlib import Path
from typing import ClassVar, Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_DEV_JWT_SECRET = "qastudio-dev-jwt-secret-key-2026-change-in-production-9f8e7d6c5b4a"
_DEV_ENCRYPTION_KEY = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY="
_DEV_EMAIL_PEPPER = "qastudio-dev-email-hmac-pepper-2026-change-in-production"


class Settings(BaseSettings):
    # Points to root directory (same level as backend/ and frontend/)
    ROOT_DIR: ClassVar[Path] = Path(__file__).resolve().parents[3]

    model_config = SettingsConfigDict(
        env_file=str(ROOT_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    PROJECT_NAME: str = "QAStudio Backend"
    ENVIRONMENT: Literal["unittest", "develop", "testing", "staging", "production"] = "develop"
    PORT: int = 8000
    BACKEND_CORS_ORIGINS: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]
    BACKEND_CORS_METHODS: list[str] = ["GET", "POST", "PUT", "OPTIONS", "PATCH", "DELETE"]

    # Database settings (PostgreSQL in prod; SQLite fallback for local dev/tests)
    POSTGRES_SERVER: str = ""
    POSTGRES_PORT: int = 5432
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = "postgres"
    POSTGRES_DB: str = "qastudio"
    SQLITE_URL: str = "sqlite+aiosqlite:///./qastudio.db"
    DB_ECHO: bool = False
    DB_INIT: bool = True

    # Security & Cryptography
    JWT_SECRET: str = _DEV_JWT_SECRET
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    DATA_ENCRYPTION_KEY: str = _DEV_ENCRYPTION_KEY
    EMAIL_INDEX_PEPPER: str = _DEV_EMAIL_PEPPER

    @model_validator(mode="after")
    def validate_production_secrets(self) -> "Settings":
        if self.ENVIRONMENT in ("staging", "production"):
            if self.JWT_SECRET == _DEV_JWT_SECRET or len(self.JWT_SECRET) < 32:
                raise ValueError("JWT_SECRET must be a strong non-default secret (>=32 chars) in staging/production")
            if self.DATA_ENCRYPTION_KEY == _DEV_ENCRYPTION_KEY or len(self.DATA_ENCRYPTION_KEY) < 32:
                raise ValueError("DATA_ENCRYPTION_KEY must be a non-default 32-byte key in staging/production")
            if self.EMAIL_INDEX_PEPPER == _DEV_EMAIL_PEPPER or len(self.EMAIL_INDEX_PEPPER) < 32:
                raise ValueError("EMAIL_INDEX_PEPPER must be a strong non-default secret (>=32 chars) in staging/production")
        return self

    # Admin Allowlist (comma-separated emails)
    ADMIN_ALLOWLIST_EMAILS: str = "quaanganhqb04@gmail.com,quanganhqb04@gmail.com"

    # Rate Limiting
    AUTH_RATE_LIMIT_PER_MINUTE: int = 20

    # Google OAuth 2.0
    FRONTEND_URL: str = "http://localhost:5173"
    GOOGLE_OAUTH_CLIENT_ID: str = ""
    GOOGLE_OAUTH_CLIENT_SECRET: str = ""
    GOOGLE_OAUTH_REDIRECT_URI: str = "http://localhost:8000/api/v1/auth/google/callback"
    GOOGLE_OAUTH_AUTH_URL: str = "https://accounts.google.com/o/oauth2/v2/auth"
    GOOGLE_OAUTH_TOKEN_URL: str = "https://oauth2.googleapis.com/token"
    GOOGLE_OAUTH_USERINFO_URL: str = "https://openidconnect.googleapis.com/v1/userinfo"

    @property
    def admin_email_set(self) -> set[str]:
        return {
            e.strip().lower()
            for e in self.ADMIN_ALLOWLIST_EMAILS.split(",")
            if e.strip()
        }

    @property
    def cookie_secure(self) -> bool:
        return self.ENVIRONMENT in ("staging", "production")


@lru_cache
def get_settings() -> Settings:
    return Settings()
