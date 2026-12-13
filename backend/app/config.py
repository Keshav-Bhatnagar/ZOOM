import os
from pathlib import Path


def _parse_origins(raw: str, fallback_origin: str) -> list[str]:
    origins = [origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip()]
    if not origins:
        origins = [fallback_origin]
    if "*" not in origins and fallback_origin and fallback_origin not in origins:
        origins.append(fallback_origin)
    return origins


def _normalize_database_url(raw: str) -> str:
    url = raw.strip()
    if url.startswith("postgres://"):
        return "postgresql://" + url[len("postgres://") :]
    return url


FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:3000").strip().rstrip("/")
ALLOWED_ORIGINS: list[str] = _parse_origins(
    os.getenv("ALLOWED_ORIGINS", FRONTEND_URL),
    FRONTEND_URL,
)
DATABASE_URL: str = _normalize_database_url(
    os.getenv("DATABASE_URL", "sqlite:///./zoom_clone.db")
)
RECORDINGS_DIR: Path = Path(os.getenv("RECORDINGS_DIR", "recordings"))
ENABLE_RECORDINGS = os.getenv("ENABLE_RECORDINGS", "").strip().lower() == "true"
