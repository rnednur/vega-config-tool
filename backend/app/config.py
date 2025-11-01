"""
Configuration management for the backend service
"""

import os
from typing import List
from pydantic_settings import BaseSettings
from dotenv import load_dotenv

load_dotenv()


class Settings(BaseSettings):
    """Application settings"""

    # API Configuration
    api_host: str = os.getenv("API_HOST", "0.0.0.0")
    api_port: int = int(os.getenv("API_PORT", "8000"))
    cors_origins: List[str] = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:5176"
    ).split(",")

    # Google Cloud Configuration
    google_application_credentials: str = os.getenv("GOOGLE_APPLICATION_CREDENTIALS", "")
    google_cloud_project: str = os.getenv("GOOGLE_CLOUD_PROJECT", "")

    # Voice Service Configuration
    voice_service_provider: str = os.getenv("VOICE_SERVICE_PROVIDER", "google")
    stt_language_code: str = os.getenv("STT_LANGUAGE_CODE", "en-US")
    tts_language_code: str = os.getenv("TTS_LANGUAGE_CODE", "en-US")
    tts_voice_name: str = os.getenv("TTS_VOICE_NAME", "en-US-Neural2-F")

    # Development
    debug: bool = os.getenv("DEBUG", "True").lower() == "true"

    class Config:
        env_file = ".env"


settings = Settings()
