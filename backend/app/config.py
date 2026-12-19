"""Application configuration loaded safely from backend environment variables."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import List
from urllib.parse import urlparse

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_ROOT_ENV = Path(__file__).resolve().parents[2] / ".env"
_BACKEND_ENV = Path(__file__).resolve().parents[1] / ".env"


class Settings(BaseSettings):
    """Environment-backed settings for Jenkins integration and CORS."""

    jenkins_url: str = "http://localhost:8080"
    jenkins_user: str = ""
    jenkins_api_token: str = ""
    jenkins_job_name: str = "python-ci-pipeline"
    github_repo_url: str = ""
    cors_origins: str = "http://localhost:5173"
    request_timeout_seconds: float = 10.0

    model_config = SettingsConfigDict(
        env_file=[str(_ROOT_ENV), str(_BACKEND_ENV)],
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @field_validator("jenkins_url")
    @classmethod
    def validate_jenkins_url(cls, value: str) -> str:
        """Ensure configured Jenkins URL uses http or https and has no trailing slash."""
        cleaned = value.strip().rstrip("/")
        if not cleaned:
            return "http://localhost:8080"
        parsed = urlparse(cleaned)
        if parsed.scheme not in {"http", "https"} or not parsed.netloc:
            raise ValueError("JENKINS_URL must be a valid http:// or https:// URL.")
        return cleaned

    @field_validator("request_timeout_seconds")
    @classmethod
    def validate_timeout(cls, value: float) -> float:
        """Clamp timeout to a sane positive range."""
        if value <= 0 or value > 60:
            raise ValueError("REQUEST_TIMEOUT_SECONDS must be between 0 and 60.")
        return value

    @property
    def cors_origin_list(self) -> List[str]:
        """Parse comma-separated CORS origins."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def has_jenkins_credentials(self) -> bool:
        """Return True when username, API token, and job name are configured."""
        return bool(
            self.jenkins_user.strip()
            and self.jenkins_api_token.strip()
            and self.jenkins_job_name.strip()
        )


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
