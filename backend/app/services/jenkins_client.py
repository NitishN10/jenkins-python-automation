"""Async HTTPX client and response parsers for Jenkins REST API integration."""

from __future__ import annotations

import asyncio
from datetime import datetime, timezone
import re
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import quote

import httpx

from app.config import Settings
from app.schemas import (
    BuildDetail,
    BuildListResponse,
    BuildStatusType,
    BuildSummary,
    CommitInfo,
    ConsoleLogResponse,
    JenkinsStatusResponse,
    PipelineStage,
    PipelineStatusResponse,
    StageStatusType,
    TestCaseResult,
    TestReportResponse,
    TriggerBuildResponse,
    TriggerType,
)


class JenkinsServiceError(Exception):
    """Base exception for Jenkins integration errors."""


class JenkinsConnectionError(JenkinsServiceError):
    """Raised when Jenkins cannot be reached or times out."""


class JenkinsAuthError(JenkinsServiceError):
    """Raised when Jenkins rejects credentials or lacks permissions."""


class JenkinsNotFoundError(JenkinsServiceError):
    """Raised when the requested Jenkins job or build does not exist."""


class JenkinsAPIError(JenkinsServiceError):
    """Raised when Jenkins returns an unexpected error response."""


def _ms_to_iso(timestamp_ms: int) -> str:
    """Convert epoch milliseconds to UTC ISO-8601 string."""
    if timestamp_ms <= 0:
        return datetime.now(timezone.utc).isoformat()
    return datetime.fromtimestamp(timestamp_ms / 1000.0, tz=timezone.utc).isoformat()


def _normalize_branch(raw_branch: Optional[str]) -> Optional[str]:
    """Normalize git ref names like 'refs/remotes/origin/main' to 'main'."""
    if not raw_branch:
        return None
    cleaned = raw_branch.strip()
    for prefix in ("refs/remotes/origin/", "refs/heads/", "origin/"):
        if cleaned.startswith(prefix):
            cleaned = cleaned[len(prefix) :]
            break
    return cleaned or None


def _map_build_status(building: bool, result: Optional[str]) -> BuildStatusType:
    """Map Jenkins building/result flags to canonical dashboard statuses."""
    if building:
        return "RUNNING"
    if not result:
        return "UNKNOWN"
    normalized = result.upper()
    if normalized == "SUCCESS":
        return "SUCCESS"
    if normalized in {"FAILURE", "UNSTABLE"}:
        return "FAILURE"
    if normalized == "ABORTED":
        return "ABORTED"
    return "UNKNOWN"


def _map_stage_status(raw_status: Optional[str]) -> StageStatusType:
    """Map Jenkins wfapi stage status to canonical stage status."""
    if not raw_status:
        return "UNKNOWN"
    mapping: Dict[str, StageStatusType] = {
        "SUCCESS": "SUCCESS",
        "FAILED": "FAILURE",
        "UNSTABLE": "FAILURE",
        "IN_PROGRESS": "RUNNING",
        "PAUSED_PENDING_INPUT": "PENDING",
        "ABORTED": "ABORTED",
        "NOT_EXECUTED": "SKIPPED",
    }
    return mapping.get(raw_status.upper(), "UNKNOWN")


def _extract_trigger(actions: List[Dict[str, Any]]) -> Tuple[TriggerType, Optional[str]]:
    """Determine whether a build was triggered manually or via GitHub Push."""
    for action in actions:
        causes = action.get("causes")
        if not isinstance(causes, list):
            continue
        for cause in causes:
            if not isinstance(cause, dict):
                continue
            cause_class = str(cause.get("_class", "")).lower()
            desc = str(cause.get("shortDescription", "")).strip()
            desc_lower = desc.lower()
            if (
                "githubpush" in cause_class
                or "scmtrigger" in cause_class
                or "github" in desc_lower
                or "scm change" in desc_lower
            ):
                return "GitHub Push", desc or "Triggered by GitHub push"
            if "useridcause" in cause_class or "started by user" in desc_lower:
                return "Manual", desc or "Started manually by user"
            if desc:
                return "Unknown", desc
    return "Unknown", None


def _extract_git_info(
    actions: List[Dict[str, Any]],
    change_sets: Optional[List[Dict[str, Any]]] = None,
) -> Tuple[Optional[str], Optional[str], Optional[str], Optional[str], Optional[str]]:
    """Extract branch, SHA, commit message, author, and remote URL from build actions."""
    sha: Optional[str] = None
    branch: Optional[str] = None
    remote_url: Optional[str] = None
    message: Optional[str] = None
    author: Optional[str] = None

    for action in actions:
        if not isinstance(action, dict):
            continue
        revision = action.get("lastBuiltRevision")
        if isinstance(revision, dict):
            sha = revision.get("SHA1") or sha
            branches = revision.get("branch")
            if isinstance(branches, list) and branches:
                first_branch = branches[0]
                if isinstance(first_branch, dict):
                    branch = _normalize_branch(first_branch.get("name")) or branch
        remote_urls = action.get("remoteUrls")
        if isinstance(remote_urls, list) and remote_urls and not remote_url:
            remote_url = str(remote_urls[0])

    if isinstance(change_sets, list):
        for change_set in change_sets:
            if not isinstance(change_set, dict):
                continue
            items = change_set.get("items")
            if isinstance(items, list) and items:
                latest_item = items[0]
                if isinstance(latest_item, dict):
                    message = latest_item.get("msg") or message
                    sha = latest_item.get("commitId") or sha
                    item_author = latest_item.get("author")
                    if isinstance(item_author, dict):
                        author = item_author.get("fullName") or author
                break

    return branch, sha, message, author, remote_url


_ERROR_PATTERN = re.compile(r"\b(error|exception|traceback|failed|fatal)\b", re.IGNORECASE)
_WARNING_PATTERN = re.compile(r"\b(warning|warn|deprecated)\b", re.IGNORECASE)


class JenkinsClient:
    """Service client encapsulating authenticated communication with Jenkins."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._client: Optional[httpx.AsyncClient] = None
        self._crumb_cache: Optional[Tuple[str, str]] = None

    def _get_client(self) -> httpx.AsyncClient:
        """Return a persistent AsyncClient configured with Basic Auth and timeouts."""
        if self._client is None or self._client.is_closed:
            auth = None
            if self._settings.jenkins_user and self._settings.jenkins_api_token:
                auth = httpx.BasicAuth(
                    self._settings.jenkins_user,
                    self._settings.jenkins_api_token,
                )
            self._client = httpx.AsyncClient(
                base_url=self._settings.jenkins_url,
                auth=auth,
                timeout=httpx.Timeout(self._settings.request_timeout_seconds),
                follow_redirects=True,
            )
        return self._client

    async def close(self) -> None:
        """Close the underlying HTTPX client."""
        if self._client is not None and not self._client.is_closed:
            await self._client.aclose()
            self._client = None

    @property
    def _encoded_job(self) -> str:
        """URL-encode the configured Jenkins job name."""
        return quote(self._settings.jenkins_job_name, safe="")

    def _ensure_credentials_configured(self) -> None:
        """Fail early with a clear auth error if backend env vars are missing."""
        if not self._settings.has_jenkins_credentials:
            raise JenkinsAuthError(
                "Jenkins credentials are not configured. Set JENKINS_USER, JENKINS_API_TOKEN, and JENKINS_JOB_NAME in .env."
            )

    async def _request(
        self,
        method: str,
        path: str,
        *,
        headers: Optional[Dict[str, str]] = None,
        allow_404: bool = False,
    ) -> Optional[httpx.Response]:
        """Execute an HTTP request against Jenkins with uniform error handling."""
        client = self._get_client()
        try:
            response = await client.request(method, path, headers=headers)
        except httpx.TimeoutException as exc:
            raise JenkinsConnectionError(
                "Jenkins request timed out. Check that Jenkins is running and responsive."
            ) from exc
        except httpx.RequestError as exc:
            raise JenkinsConnectionError(
                "Jenkins is currently disconnected. Start Jenkins and check your connection settings."
            ) from exc

        if response.status_code in {401, 403}:
            raise JenkinsAuthError(
                "Jenkins rejected authentication or CSRF token. Verify JENKINS_USER and JENKINS_API_TOKEN."
            )
        if response.status_code == 404:
            if allow_404:
                return None
            raise JenkinsNotFoundError(f"Requested Jenkins resource not found: {path}")
        if response.status_code >= 400:
            raise JenkinsAPIError(
                f"Jenkins returned HTTP {response.status_code} for {path}."
            )
        return response

    async def _get_crumb_header(self, force_refresh: bool = False) -> Dict[str, str]:
        """Fetch and cache the Jenkins CSRF crumb header if CSRF protection is active."""
        if self._crumb_cache and not force_refresh:
            field, value = self._crumb_cache
            return {field: value}

        response = await self._request("GET", "/crumbIssuer/api/json", allow_404=True)
        if response is None:
            self._crumb_cache = None
            return {}
        data = response.json()
        field = data.get("crumbRequestField")
        crumb = data.get("crumb")
        if field and crumb:
            self._crumb_cache = (str(field), str(crumb))
            return {str(field): str(crumb)}
        return {}

    def _parse_build_summary(self, raw: Dict[str, Any]) -> BuildSummary:
        """Convert a Jenkins build JSON payload into BuildSummary."""
        actions = raw.get("actions") or []
        building = bool(raw.get("building", False))
        duration_ms = int(raw.get("duration") or 0)
        timestamp_ms = int(raw.get("timestamp") or 0)
        estimated = raw.get("estimatedDuration")
        estimated_ms = int(estimated) if isinstance(estimated, (int, float)) and estimated > 0 else None

        trigger_type, trigger_desc = _extract_trigger(actions)
        branch, sha, _, _, _ = _extract_git_info(actions)

        finished_at: Optional[str] = None
        if not building and timestamp_ms > 0 and duration_ms >= 0:
            finished_at = _ms_to_iso(timestamp_ms + duration_ms)

        return BuildSummary(
            build_number=int(raw["number"]),
            status=_map_build_status(building, raw.get("result")),
            building=building,
            duration_ms=duration_ms,
            estimated_duration_ms=estimated_ms,
            timestamp_ms=timestamp_ms,
            started_at=_ms_to_iso(timestamp_ms),
            finished_at=finished_at,
            trigger_type=trigger_type,
            trigger_description=trigger_desc,
            branch=branch,
            commit_id=sha,
            short_commit_id=sha[:7] if sha else None,
            url=raw.get("url"),
        )

    async def get_status(self) -> JenkinsStatusResponse:
        """Check Jenkins reachability, authentication, job existence, and GitHub linkage."""
        job_name = self._settings.jenkins_job_name
        configured_github = self._settings.github_repo_url.strip() or None

        if not self._settings.has_jenkins_credentials:
            return JenkinsStatusResponse(
                connected=False,
                authenticated=False,
                job_exists=False,
                job_name=job_name,
                message="Jenkins credentials are not configured on the backend (.env).",
                github_connected=False,
                github_repo_url=configured_github,
                github_message="Configure Jenkins and GitHub repository settings to verify connection.",
            )

        try:
            root_resp = await self._request("GET", "/api/json?tree=nodeDescription,mode")
        except JenkinsConnectionError:
            return JenkinsStatusResponse(
                connected=False,
                authenticated=False,
                job_exists=False,
                job_name=job_name,
                message="Jenkins is currently disconnected. Start Jenkins and check your connection settings.",
                github_connected=False,
                github_repo_url=configured_github,
                github_message="Cannot verify GitHub SCM status while Jenkins is disconnected.",
            )
        except JenkinsAuthError as exc:
            return JenkinsStatusResponse(
                connected=True,
                authenticated=False,
                job_exists=False,
                job_name=job_name,
                message=str(exc),
                github_connected=False,
                github_repo_url=configured_github,
                github_message="Authenticate Jenkins to verify GitHub SCM configuration.",
            )

        jenkins_version = root_resp.headers.get("X-Jenkins") if root_resp else None

        job_resp = await self._request(
            "GET",
            f"/job/{self._encoded_job}/api/json?tree=name,url,lastBuild[number,actions[remoteUrls]]",
            allow_404=True,
        )
        if job_resp is None:
            return JenkinsStatusResponse(
                connected=True,
                authenticated=True,
                job_exists=False,
                job_name=job_name,
                jenkins_version=jenkins_version,
                message=f"Connected to Jenkins, but job '{job_name}' was not found.",
                github_connected=bool(configured_github and "github.com" in configured_github.lower()),
                github_repo_url=configured_github,
                github_message=(
                    f"Job '{job_name}' not found in Jenkins yet."
                    if configured_github
                    else "GitHub repository is not configured."
                ),
            )

        job_data = job_resp.json()
        scm_remote: Optional[str] = None
        last_build = job_data.get("lastBuild")
        if isinstance(last_build, dict):
            _, _, _, _, scm_remote = _extract_git_info(last_build.get("actions") or [])

        repo_url = scm_remote or configured_github
        github_connected = bool(repo_url and "github.com" in repo_url.lower())
        if github_connected:
            github_msg = f"Linked to {repo_url}"
        elif repo_url:
            github_msg = f"SCM remote configured ({repo_url}), not a GitHub URL."
        else:
            github_msg = "GitHub repository is not yet linked to this Jenkins pipeline."

        return JenkinsStatusResponse(
            connected=True,
            authenticated=True,
            job_exists=True,
            job_name=job_name,
            jenkins_version=jenkins_version,
            message=f"Connected to Jenkins ({job_name})",
            github_connected=github_connected,
            github_repo_url=repo_url,
            github_message=github_msg,
        )

    async def get_builds(self, limit: int = 15) -> BuildListResponse:
        """Retrieve recent builds for the configured Jenkins job."""
        self._ensure_credentials_configured()
        tree = (
            "name,inQueue,"
            "builds[number,url,result,building,timestamp,duration,estimatedDuration,"
            f"actions[_class,causes[_class,shortDescription],lastBuiltRevision[SHA1,branch[name]],remoteUrls]]{{0,{limit}}}"
        )
        resp = await self._request("GET", f"/job/{self._encoded_job}/api/json?tree={tree}")
        assert resp is not None
        data = resp.json()
        raw_builds = data.get("builds") or []
        builds = [self._parse_build_summary(item) for item in raw_builds if isinstance(item, dict)]
        return BuildListResponse(
            job_name=self._settings.jenkins_job_name,
            in_queue=bool(data.get("inQueue", False)),
            builds=builds,
        )

    async def get_latest_build(self) -> Optional[BuildDetail]:
        """Retrieve detailed information for the latest build, or None if no builds exist."""
        self._ensure_credentials_configured()
        job_resp = await self._request(
            "GET",
            f"/job/{self._encoded_job}/api/json?tree=lastBuild[number]",
        )
        assert job_resp is not None
        last_build = job_resp.json().get("lastBuild")
        if not isinstance(last_build, dict) or last_build.get("number") is None:
            return None
        return await self.get_build_detail(int(last_build["number"]))

    async def get_build_stages(self, build_number: int) -> Tuple[List[PipelineStage], bool]:
        """Fetch stage breakdown using Jenkins Workflow API (wfapi/describe)."""
        resp = await self._request(
            "GET",
            f"/job/{self._encoded_job}/{build_number}/wfapi/describe",
            allow_404=True,
        )
        if resp is None:
            return [], False
        data = resp.json()
        raw_stages = data.get("stages") or []
        stages: List[PipelineStage] = []
        for idx, stage in enumerate(raw_stages):
            if not isinstance(stage, dict):
                continue
            stages.append(
                PipelineStage(
                    id=str(stage.get("id") or idx + 1),
                    name=str(stage.get("name") or f"Stage {idx + 1}"),
                    status=_map_stage_status(stage.get("status")),
                    start_time_ms=stage.get("startTimeMillis"),
                    duration_ms=int(stage.get("durationMillis") or 0),
                )
            )
        return stages, True

    async def get_build_detail(self, build_number: int) -> BuildDetail:
        """Retrieve comprehensive metadata, commit info, and stage status for a build."""
        self._ensure_credentials_configured()
        tree = (
            "number,displayName,url,result,building,timestamp,duration,estimatedDuration,"
            "actions[_class,causes[_class,shortDescription],lastBuiltRevision[SHA1,branch[name]],remoteUrls],"
            "changeSets[items[commitId,msg,author[fullName]]]"
        )
        resp = await self._request(
            "GET",
            f"/job/{self._encoded_job}/{build_number}/api/json?tree={tree}",
        )
        assert resp is not None
        raw = resp.json()
        summary = self._parse_build_summary(raw)
        actions = raw.get("actions") or []
        change_sets = raw.get("changeSets") or []
        branch, sha, commit_msg, author, _ = _extract_git_info(actions, change_sets)

        stages, stages_available = await self.get_build_stages(build_number)

        error_summary: Optional[str] = None
        if summary.status == "FAILURE":
            failed_stages = [s.name for s in stages if s.status == "FAILURE"]
            if failed_stages:
                error_summary = f"Failed in stage: {', '.join(failed_stages)}"
            else:
                error_summary = "Build failed. Inspect console logs and JUnit report for details."

        commit_info: Optional[CommitInfo] = None
        if any([sha, branch, commit_msg, author]):
            commit_info = CommitInfo(
                sha=sha,
                short_sha=sha[:7] if sha else None,
                branch=branch,
                message=commit_msg,
                author=author,
            )

        return BuildDetail(
            **summary.model_dump(),
            display_name=raw.get("displayName"),
            commit=commit_info,
            stages=stages,
            stages_available=stages_available,
            error_summary=error_summary,
        )

    async def trigger_build(self) -> TriggerBuildResponse:
        """Trigger a new Jenkins build with CSRF crumb protection and queue tracking."""
        self._ensure_credentials_configured()
        crumb_headers = await self._get_crumb_header()
        try:
            resp = await self._request(
                "POST",
                f"/job/{self._encoded_job}/build",
                headers=crumb_headers,
            )
        except JenkinsAuthError:
            # Refresh CSRF crumb once in case the cached crumb expired.
            crumb_headers = await self._get_crumb_header(force_refresh=True)
            resp = await self._request(
                "POST",
                f"/job/{self._encoded_job}/build",
                headers=crumb_headers,
            )

        assert resp is not None
        location = resp.headers.get("Location", "")
        queue_id: Optional[int] = None
        match = re.search(r"/queue/item/(\d+)/?", location)
        if match:
            queue_id = int(match.group(1))

        build_number: Optional[int] = None
        if queue_id is not None:
            for _ in range(3):
                await asyncio.sleep(0.5)
                q_resp = await self._request(
                    "GET",
                    f"/queue/item/{queue_id}/api/json",
                    allow_404=True,
                )
                if q_resp is None:
                    break
                q_data = q_resp.json()
                executable = q_data.get("executable")
                if isinstance(executable, dict) and executable.get("number") is not None:
                    build_number = int(executable["number"])
                    break

        if build_number is not None:
            msg = f"Triggered build #{build_number}."
        elif queue_id is not None:
            msg = f"Build queued (queue item #{queue_id}). Waiting for executor assignment."
        else:
            msg = "Build request accepted by Jenkins."

        return TriggerBuildResponse(
            triggered=True,
            queued=build_number is None,
            job_name=self._settings.jenkins_job_name,
            queue_id=queue_id,
            build_number=build_number,
            message=msg,
        )

    async def get_console_output(self, build_number: int) -> ConsoleLogResponse:
        """Retrieve actual Jenkins console output and build state for a build."""
        self._ensure_credentials_configured()
        meta_resp = await self._request(
            "GET",
            f"/job/{self._encoded_job}/{build_number}/api/json?tree=building,result",
        )
        assert meta_resp is not None
        meta = meta_resp.json()
        building = bool(meta.get("building", False))
        status = _map_build_status(building, meta.get("result"))

        log_resp = await self._request(
            "GET",
            f"/job/{self._encoded_job}/{build_number}/consoleText",
        )
        assert log_resp is not None
        log_text = log_resp.text
        lines = log_text.splitlines()
        error_count = sum(1 for line in lines if _ERROR_PATTERN.search(line))
        warning_count = sum(1 for line in lines if _WARNING_PATTERN.search(line))

        return ConsoleLogResponse(
            build_number=build_number,
            building=building,
            status=status,
            log=log_text,
            line_count=len(lines),
            error_count=error_count,
            warning_count=warning_count,
        )

    async def get_test_report(self, build_number: int) -> TestReportResponse:
        """Retrieve actual JUnit/Pytest results from Jenkins for a build."""
        self._ensure_credentials_configured()
        # Verify build exists first so nonexistent builds return 404.
        await self._request(
            "GET",
            f"/job/{self._encoded_job}/{build_number}/api/json?tree=number",
        )

        tree = (
            "failCount,passCount,skipCount,totalCount,duration,"
            "suites[name,duration,cases[className,name,status,duration,errorDetails,errorStackTrace]]"
        )
        resp = await self._request(
            "GET",
            f"/job/{self._encoded_job}/{build_number}/testReport/api/json?tree={tree}",
            allow_404=True,
        )
        if resp is None:
            return TestReportResponse(
                build_number=build_number,
                available=False,
                message="No JUnit test report is available for this build yet.",
            )

        data = resp.json()
        cases: List[TestCaseResult] = []
        for suite in data.get("suites") or []:
            if not isinstance(suite, dict):
                continue
            for case in suite.get("cases") or []:
                if not isinstance(case, dict):
                    continue
                raw_status = str(case.get("status", "")).upper()
                if raw_status in {"PASSED", "FIXED"}:
                    mapped_status = "PASSED"
                elif raw_status in {"FAILED", "REGRESSION"}:
                    mapped_status = "FAILED"
                else:
                    mapped_status = "SKIPPED"
                cases.append(
                    TestCaseResult(
                        name=str(case.get("name") or "unnamed_test"),
                        class_name=str(case.get("className") or suite.get("name") or ""),
                        status=mapped_status,
                        duration_seconds=float(case.get("duration") or 0.0),
                        error_details=case.get("errorDetails"),
                        error_stack_trace=case.get("errorStackTrace"),
                    )
                )

        passed = int(data.get("passCount") or 0)
        failed = int(data.get("failCount") or 0)
        skipped = int(data.get("skipCount") or 0)
        total = int(data.get("totalCount") or (passed + failed + skipped))

        return TestReportResponse(
            build_number=build_number,
            available=True,
            total=total,
            passed=passed,
            failed=failed,
            skipped=skipped,
            duration_seconds=float(data.get("duration") or 0.0),
            cases=cases,
        )

    async def get_pipeline_status(self) -> PipelineStatusResponse:
        """Retrieve overall pipeline execution state and latest build stages."""
        self._ensure_credentials_configured()
        job_resp = await self._request(
            "GET",
            f"/job/{self._encoded_job}/api/json?tree=name,inQueue,lastBuild[number]",
        )
        assert job_resp is not None
        job_data = job_resp.json()
        in_queue = bool(job_data.get("inQueue", False))
        last_build = job_data.get("lastBuild")
        if not isinstance(last_build, dict) or last_build.get("number") is None:
            return PipelineStatusResponse(
                job_name=self._settings.jenkins_job_name,
                in_queue=in_queue,
                is_running=False,
            )

        latest_num = int(last_build["number"])
        detail = await self.get_build_detail(latest_num)
        return PipelineStatusResponse(
            job_name=self._settings.jenkins_job_name,
            in_queue=in_queue,
            is_running=detail.building,
            latest_build_number=detail.build_number,
            latest_status=detail.status,
            active_build=BuildSummary(**detail.model_dump(include=set(BuildSummary.model_fields))),
            stages=detail.stages,
            stages_available=detail.stages_available,
        )
