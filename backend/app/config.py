from pydantic_settings import BaseSettings
from typing import Optional
import os

class Settings(BaseSettings):
    PROJECT_NAME: str = "Telemedicine Platform API"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "supersecret_telemedicine_jwt_key_2026")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours for dev convenience
    
    # Database
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", 
        "sqlite+aiosqlite:///./telemedicine.db"  # Fallback to async SQLite for zero-setup local dev/test
    )
    
    # Redis
    REDIS_URL: Optional[str] = os.getenv("REDIS_URL", None)
    TURN_URLS: Optional[str] = os.getenv("TURN_URLS", None)
    TURN_USERNAME: Optional[str] = os.getenv("TURN_USERNAME", None)
    TURN_CREDENTIAL: Optional[str] = os.getenv("TURN_CREDENTIAL", None)
    
    # Razorpay
    RAZORPAY_KEY_ID: str = os.getenv("RAZORPAY_KEY_ID", "rzp_test_telemed123")
    RAZORPAY_KEY_SECRET: str = os.getenv("RAZORPAY_KEY_SECRET", "test_secret_abc123")
    ENABLE_MOCK_PAYMENT: bool = os.getenv("ENABLE_MOCK_PAYMENT", "true").lower() in ("true", "1")
    
    # Storage
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "./uploads")

    # Automation & Notifications
    SLOT_LOCK_TTL_MINUTES: int = int(os.getenv("SLOT_LOCK_TTL_MINUTES", "5"))
    SCHEDULER_POLL_SECONDS: int = int(os.getenv("SCHEDULER_POLL_SECONDS", "60"))
    ENABLE_BACKGROUND_SCHEDULER: bool = os.getenv("ENABLE_BACKGROUND_SCHEDULER", "true").lower() in ("true", "1")
    NOTIFICATION_PROVIDER: str = os.getenv("NOTIFICATION_PROVIDER", "console")
    EMAIL_PROVIDER: str = os.getenv("EMAIL_PROVIDER", "mock")
    SMTP_HOST: Optional[str] = os.getenv("SMTP_HOST", None)
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USER: Optional[str] = os.getenv("SMTP_USER", None)
    SMTP_PASSWORD: Optional[str] = os.getenv("SMTP_PASSWORD", None)
    SMTP_FROM_EMAIL: str = os.getenv("SMTP_FROM_EMAIL", "noreply@telemedcare.local")
    SMTP_USE_TLS: bool = os.getenv("SMTP_USE_TLS", "true").lower() in ("true", "1")
    SMS_PROVIDER: str = os.getenv("SMS_PROVIDER", "mock")
    TWILIO_ACCOUNT_SID: Optional[str] = os.getenv("TWILIO_ACCOUNT_SID", None)
    TWILIO_AUTH_TOKEN: Optional[str] = os.getenv("TWILIO_AUTH_TOKEN", None)
    TWILIO_FROM_NUMBER: Optional[str] = os.getenv("TWILIO_FROM_NUMBER", None)
    NOTIFICATION_MAX_ATTEMPTS: int = int(os.getenv("NOTIFICATION_MAX_ATTEMPTS", "3"))
    NOTIFICATION_RETRY_DELAY_SECONDS: int = int(os.getenv("NOTIFICATION_RETRY_DELAY_SECONDS", "60"))

    # AI Agent (Backend-only LLM key via backend/.env or environment variables: AI_API_KEY, GEMINI_API_KEY, or OPENAI_API_KEY)
    AI_API_KEY: Optional[str] = None
    GEMINI_API_KEY: Optional[str] = None
    OPENAI_API_KEY: Optional[str] = None
    AI_MODEL: str = "gemini-2.5-flash"
    AI_PROVIDER_URL: str = "https://generativelanguage.googleapis.com/v1beta/models"

    @property
    def resolved_ai_api_key(self) -> Optional[str]:
        return (self.AI_API_KEY or self.GEMINI_API_KEY or self.OPENAI_API_KEY or "").strip() or None

    class Config:
        env_file = (".env", "backend/.env")
        extra = "ignore"
        case_sensitive = True

settings = Settings()
