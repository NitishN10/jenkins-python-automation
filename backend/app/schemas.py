"""Pydantic response and request schemas for the CI/CD backend API."""

from __future__ import annotations

from typing import List, Literal, Optional
from pydantic import BaseModel, Field

BuildStatusType = Literal[
    "SUCCESS",
    "FAILURE",
    "RUNNING",
    "QUEUED",
    "ABORTED",
    "UNKNOWN",
]

StageStatusType = Literal[
    "SUCCESS",
    "FAILURE",
    "RUNNING",
    "PENDING",
    "ABORTED",
    "SKIPPED",
    "UNKNOWN",
]

TriggerType = Literal["Manual", "GitHub Push", "Unknown"]


class HealthResponse(BaseModel):
    """Backend health check response."""

    status: Literal["ok"] = "ok"
    service: str = "jenkins-python-ci-backend"
    timestamp: str


class JenkinsStatusResponse(BaseModel):
    """Connection status for Jenkins and GitHub repository integration."""

    connected: bool
    authenticated: bool
    job_exists: bool
    job_name: str
    jenkins_version: Optional[str] = None
    message: str
    github_connected: bool
    github_repo_url: Optional[str] = None
    github_message: str


class CommitInfo(BaseModel):
    """Git commit metadata extracted from a Jenkins build."""

    sha: Optional[str] = None
    short_sha: Optional[str] = None
    branch: Optional[str] = None
    message: Optional[str] = None
    author: Optional[str] = None


class BuildSummary(BaseModel):
    """Summary representation of a Jenkins build."""

    build_number: int
    status: BuildStatusType
    building: bool
    duration_ms: int
    estimated_duration_ms: Optional[int] = None
    timestamp_ms: int
    started_at: str
    finished_at: Optional[str] = None
    trigger_type: TriggerType
    trigger_description: Optional[str] = None
    branch: Optional[str] = None
    commit_id: Optional[str] = None
    short_commit_id: Optional[str] = None
    url: Optional[str] = None


class PipelineStage(BaseModel):
    """Execution status and timing for a single Jenkinsfile stage."""

    id: str
    name: str
    status: StageStatusType
    start_time_ms: Optional[int] = None
    duration_ms: int = 0


class BuildDetail(BuildSummary):
    """Detailed information for a specific build, including stages and commits."""

    display_name: Optional[str] = None
    commit: Optional[CommitInfo] = None
    stages: List[PipelineStage] = Field(default_factory=list)
    stages_available: bool = False
    error_summary: Optional[str] = None


class BuildListResponse(BaseModel):
    """Paginated/recent list of Jenkins builds."""

    job_name: str
    in_queue: bool = False
    builds: List[BuildSummary] = Field(default_factory=list)


class TriggerBuildResponse(BaseModel):
    """Response returned after requesting a manual Jenkins build."""

    triggered: bool
    queued: bool
    job_name: str
    queue_id: Optional[int] = None
    build_number: Optional[int] = None
    message: str


class ConsoleLogResponse(BaseModel):
    """Jenkins console output for a specific build."""

    build_number: int
    building: bool
    status: BuildStatusType
    log: str
    line_count: int
    error_count: int
    warning_count: int


class TestCaseResult(BaseModel):
    """Single Pytest test case outcome parsed from Jenkins JUnit report."""

    name: str
    class_name: str
    status: Literal["PASSED", "FAILED", "SKIPPED"]
    duration_seconds: float
    error_details: Optional[str] = None
    error_stack_trace: Optional[str] = None


class TestReportResponse(BaseModel):
    """Aggregated and per-test Pytest report from Jenkins."""

    build_number: int
    available: bool
    total: int = 0
    passed: int = 0
    failed: int = 0
    skipped: int = 0
    duration_seconds: float = 0.0
    message: Optional[str] = None
    cases: List[TestCaseResult] = Field(default_factory=list)


class PipelineStatusResponse(BaseModel):
    """Current pipeline execution state and stage breakdown."""

    job_name: str
    in_queue: bool
    is_running: bool
    latest_build_number: Optional[int] = None
    latest_status: Optional[BuildStatusType] = None
    active_build: Optional[BuildSummary] = None
    stages: List[PipelineStage] = Field(default_factory=list)
    stages_available: bool = False
