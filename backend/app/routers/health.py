"""Backend health endpoint."""

from __future__ import annotations

from datetime import datetime, timezone
from fastapi import APIRouter

from app.schemas import HealthResponse

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """Verify that the FastAPI backend is running."""
    return HealthResponse(timestamp=datetime.now(timezone.utc).isoformat())
