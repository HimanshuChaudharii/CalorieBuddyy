import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
ROOT_DIR = BASE_DIR.parent

# Load backend/.env.local, backend/.env, root .env.local, and root .env if present
load_dotenv(BASE_DIR / ".env.local")
load_dotenv(BASE_DIR / ".env")
load_dotenv(ROOT_DIR / ".env.local")
load_dotenv(ROOT_DIR / ".env")


class Settings:
    PROJECT_NAME: str = "CalorieBuddy"
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    PORT: int = int(os.getenv("PORT", "8000"))
    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:5173")

    # MongoDB
    MONGO_URI: str = os.getenv("MONGO_URI", "mongodb://localhost:27017")
    MONGO_DB_NAME: str = os.getenv("MONGO_DB_NAME", "nutriscan_ai")
    USE_MOCK_DB: bool = os.getenv("USE_MOCK_DB", "false").lower() == "true"

    # JWT
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "nutriscan-dev-secret-change-in-production")
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("JWT_ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))

    # Gemini AI
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-3.8-flash").strip()
    USDA_API_KEY: str = os.getenv("USDA_API_KEY", "").strip()

    # Image storage
    IMAGE_STORAGE_MODE: str = os.getenv("IMAGE_STORAGE_MODE", "local").lower()
    UPLOAD_DIR: Path = BASE_DIR / "uploads"
    CLOUDINARY_CLOUD_NAME: str = os.getenv("CLOUDINARY_CLOUD_NAME", "").strip()
    CLOUDINARY_API_KEY: str = os.getenv("CLOUDINARY_API_KEY", "").strip()
    CLOUDINARY_API_SECRET: str = os.getenv("CLOUDINARY_API_SECRET", "").strip()


settings = Settings()
settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def get_gemini_api_key() -> str:
    """Return configured GEMINI_API_KEY, reloading .env/.env.local if added after server startup."""
    if settings.ENVIRONMENT == "test":
        return os.getenv("GEMINI_API_KEY", "").strip()
    if settings.GEMINI_API_KEY:
        return settings.GEMINI_API_KEY
    load_dotenv(BASE_DIR / ".env.local", override=True)
    load_dotenv(BASE_DIR / ".env", override=True)
    load_dotenv(ROOT_DIR / ".env.local", override=True)
    load_dotenv(ROOT_DIR / ".env", override=True)
    return os.getenv("GEMINI_API_KEY", "").strip()
