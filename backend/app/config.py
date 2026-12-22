from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict

# Resolve backend/.env relative to this file so the server finds it no matter
# which directory it is started from.
ENV_FILE = Path(__file__).resolve().parent.parent / ".env"


class Settings(BaseSettings):
    # Optional: when set, the paid Google Cloud Translation v2 API is used.
    google_translate_api_key: str = ""
    google_translate_endpoint: str = (
        "https://translation.googleapis.com/language/translate/v2"
    )
    # Free, key-less provider used by default.
    mymemory_endpoint: str = "https://api.mymemory.translated.net/get"
    # Optional: a contact email raises MyMemory's free daily quota (5k -> 50k chars).
    mymemory_email: str = ""
    frontend_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    max_text_length: int = 5000
    request_timeout: float = 15.0

    model_config = SettingsConfigDict(
        env_file=ENV_FILE,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.frontend_origins.split(",") if origin.strip()]

    @property
    def provider(self) -> Literal["google", "mymemory"]:
        return "google" if self.google_translate_api_key.strip() else "mymemory"


@lru_cache
def get_settings() -> Settings:
    return Settings()
