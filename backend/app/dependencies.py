"""Shared FastAPI dependencies and exception mapping."""

from __future__ import annotations

from fastapi import HTTPException, Request, status

from app.services.jenkins_client import (
    JenkinsAPIError,
    JenkinsAuthError,
    JenkinsClient,
    JenkinsConnectionError,
    JenkinsNotFoundError,
    JenkinsServiceError,
)


def get_jenkins_client(request: Request) -> JenkinsClient:
    """Retrieve the lifespan-managed JenkinsClient from FastAPI app state."""
    return request.app.state.jenkins_client


def raise_http_for_jenkins_error(exc: JenkinsServiceError) -> None:
    """Translate domain Jenkins exceptions into appropriate HTTP responses."""
    if isinstance(exc, JenkinsConnectionError):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    if isinstance(exc, JenkinsAuthError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
        ) from exc
    if isinstance(exc, JenkinsNotFoundError):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    if isinstance(exc, JenkinsAPIError):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail=str(exc),
    ) from exc
