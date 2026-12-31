import uvicorn

from app.configuration.logger.config import log
from app.configuration.settings import get_settings
from app.main import app

settings = get_settings()

if __name__ == "__main__":
    log.info(f"Starting {settings.PROJECT_NAME} on port {settings.PORT}...")
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",  # noqa: S104
        port=settings.PORT,
        reload=settings.ENVIRONMENT == "develop",
    )
