"""Jenkins connection status endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.dependencies import get_jenkins_client
from app.schemas import JenkinsStatusResponse
from app.services.jenkins_client import JenkinsClient

router = APIRouter(prefix="/api/jenkins", tags=["jenkins"])


@router.get("/status", response_model=JenkinsStatusResponse)
async def jenkins_status(
    client: JenkinsClient = Depends(get_jenkins_client),
) -> JenkinsStatusResponse:
    """Check whether Jenkins is reachable, authenticated, and linked to GitHub."""
    return await client.get_status()
