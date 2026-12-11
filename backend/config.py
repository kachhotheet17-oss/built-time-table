"""Application configuration loaded from environment variables."""

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")
load_dotenv(Path(__file__).resolve().parent / ".env")


class Config:
    """Central configuration for Flask and MySQL."""

    SECRET_KEY = os.getenv("SECRET_KEY", "dev-modern-timetable-secret-change-in-prod")
    DB_HOST = os.getenv("DB_HOST", "localhost")
    DB_PORT = int(os.getenv("DB_PORT", "3306"))
    DB_USER = os.getenv("DB_USER", "root")
    DB_PASSWORD = os.getenv("DB_PASSWORD", "")
    DB_NAME = os.getenv("DB_NAME", "modern_timetable_db")
    DB_SSL = os.getenv("DB_SSL", "false").lower() in ("1", "true", "yes")
    PORT = int(os.getenv("PORT", "5000"))
    TOKEN_EXPIRY_SECONDS = int(os.getenv("TOKEN_EXPIRY_SECONDS", str(60 * 60 * 24 * 7)))
