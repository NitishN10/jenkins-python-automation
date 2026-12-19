"""Build history, trigger, console log, and test report endpoints."""

from __future__ import annotations

from typing import Optional
from fastapi import APIRouter, Depends, Path, Query

from app.dependencies import get_jenkins_client, raise_http_for_jenkins_error
from app.schemas import (
    BuildDetail,
    BuildListResponse,
    ConsoleLogResponse,
    TestReportResponse,
    TriggerBuildResponse,
)
from app.services.jenkins_client import JenkinsClient, JenkinsServiceError

router = APIRouter(prefix="/api/builds", tags=["builds"])


@router.get("", response_model=BuildListResponse)
async def list_builds(
    limit: int = Query(default=15, ge=1, le=50),
    client: JenkinsClient = Depends(get_jenkins_client),
) -> BuildListResponse:
    """Retrieve recent Jenkins build history."""
    try:
        return await client.get_builds(limit=limit)
    except JenkinsServiceError as exc:
        raise_http_for_jenkins_error(exc)
        raise


@router.get("/latest", response_model=Optional[BuildDetail])
async def latest_build(
    client: JenkinsClient = Depends(get_jenkins_client),
) -> Optional[BuildDetail]:
    """Retrieve the latest Jenkins build details, or null if no builds exist yet."""
    try:
        return await client.get_latest_build()
    except JenkinsServiceError as exc:
        raise_http_for_jenkins_error(exc)
        raise


@router.post("/trigger", response_model=TriggerBuildResponse, status_code=202)
async def trigger_build(
    client: JenkinsClient = Depends(get_jenkins_client),
) -> TriggerBuildResponse:
    """Trigger a new Jenkins pipeline execution."""
    try:
        return await client.trigger_build()
    except JenkinsServiceError as exc:
        raise_http_for_jenkins_error(exc)
        raise


@router.get("/{build_number}", response_model=BuildDetail)
async def get_build(
    build_number: int = Path(..., ge=1),
    client: JenkinsClient = Depends(get_jenkins_client),
) -> BuildDetail:
    """Retrieve information and stage breakdown for a specific build."""
    try:
        return await client.get_build_detail(build_number)
    except JenkinsServiceError as exc:
        raise_http_for_jenkins_error(exc)
        raise


@router.get("/{build_number}/console", response_model=ConsoleLogResponse)
async def get_build_console(
    build_number: int = Path(..., ge=1),
    client: JenkinsClient = Depends(get_jenkins_client),
) -> ConsoleLogResponse:
    """Retrieve actual Jenkins console output for a specific build."""
    try:
        return await client.get_console_output(build_number)
    except JenkinsServiceError as exc:
        raise_http_for_jenkins_error(exc)
        raise


@router.get("/{build_number}/tests", response_model=TestReportResponse)
async def get_build_tests(
    build_number: int = Path(..., ge=1),
    client: JenkinsClient = Depends(get_jenkins_client),
) -> TestReportResponse:
    """Retrieve actual Pytest/JUnit test report results from Jenkins."""
    try:
        return await client.get_test_report(build_number)
    except JenkinsServiceError as exc:
        raise_http_for_jenkins_error(exc)
        raise
