from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    database_url: str = ""
    shared_dir: Path = Path(__file__).resolve().parents[3] / "shared"
    environment: str = "development"
    site_url: str = "http://localhost:3000"
    session_days: int = 14
    cookie_secure: bool = False  # set true behind HTTPS
    preview_days: int = 14
    # Media: "local" stores files in media_dir; "s3" uses any S3-compatible service.
    storage: str = "local"
    media_dir: Path = Path(__file__).resolve().parents[2] / "media"
    s3_bucket: str = ""
    s3_endpoint: str = ""
    s3_region: str = ""
    s3_access_key: str = ""
    s3_secret_key: str = ""
    # Optional: tells you on Telegram when a payment is waiting for review.
    telegram_bot_token: str = ""
    telegram_chat_id: str = ""
    # Automatic payment detection through the National Bank of Cambodia's Bakong Open API.
    bakong_token: str = ""
    bakong_email: str = ""  # the email registered with Bakong; lets an expired token renew itself
    bakong_base_url: str = "https://api-bakong.nbc.gov.kh"  # or your own relay inside Cambodia
    bakong_relay_key: str = ""
    payment_watch_seconds: int = 20  # 0 turns the background check off


settings = Settings()
