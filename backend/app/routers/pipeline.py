"""Pipeline execution status and stage overview endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.dependencies import get_jenkins_client, raise_http_for_jenkins_error
from app.schemas import PipelineStatusResponse
from app.services.jenkins_client import JenkinsClient, JenkinsServiceError

router = APIRouter(prefix="/api/pipeline", tags=["pipeline"])


@router.get("/status", response_model=PipelineStatusResponse)
async def pipeline_status(
    client: JenkinsClient = Depends(get_jenkins_client),
) -> PipelineStatusResponse:
    """Retrieve current pipeline execution status and stage breakdown."""
    try:
        return await client.get_pipeline_status()
    except JenkinsServiceError as exc:
        raise_http_for_jenkins_error(exc)
        raise
