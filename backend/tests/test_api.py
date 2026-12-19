"""Unit and API tests for the FastAPI backend and JenkinsClient integration."""

from __future__ import annotations

import json
import pytest
from fastapi.testclient import TestClient
import httpx

from app.config import Settings
from app.main import create_app
from app.services.jenkins_client import JenkinsClient


def _make_settings(**overrides) -> Settings:
    """Create isolated test Settings without relying on local .env."""
    defaults = {
        "jenkins_url": "http://localhost:8080",
        "jenkins_user": "admin",
        "jenkins_api_token": "test-token",
        "jenkins_job_name": "python-ci-pipeline",
        "github_repo_url": "https://github.com/example/devops-mini-proj",
        "cors_origins": "http://localhost:5173",
        "request_timeout_seconds": 5.0,
    }
    defaults.update(overrides)
    return Settings(**defaults)


def _mock_transport(handler) -> httpx.MockTransport:
    """Build an httpx MockTransport from a request handler."""
    return httpx.MockTransport(handler)


def _client_with_mock(handler, settings: Settings | None = None) -> TestClient:
    """Create a FastAPI TestClient wired to a mocked Jenkins HTTP transport."""
    cfg = settings or _make_settings()
    app = create_app()
    client = JenkinsClient(cfg)
    client._client = httpx.AsyncClient(
        base_url=cfg.jenkins_url,
        transport=_mock_transport(handler),
        timeout=5.0,
    )
    app.state.jenkins_client = client
    return TestClient(app)


def test_health_endpoint() -> None:
    """Verify GET /api/health returns ok status."""
    app = create_app()
    with TestClient(app) as test_client:
        res = test_client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["service"] == "jenkins-python-ci-backend"


def test_jenkins_status_disconnected() -> None:
    """Verify /api/jenkins/status returns disconnected message on ConnectError."""

    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("Connection refused", request=request)

    test_client = _client_with_mock(handler)
    res = test_client.get("/api/jenkins/status")
    assert res.status_code == 200
    body = res.json()
    assert body["connected"] is False
    assert body["github_connected"] is False
    assert "Jenkins is currently disconnected" in body["message"]


def test_jenkins_status_connected_and_github_linked() -> None:
    """Verify /api/jenkins/status reports connected state and GitHub linkage."""

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/api/json":
            return httpx.Response(
                200,
                headers={"X-Jenkins": "2.492.1"},
                json={"nodeDescription": "Jenkins controller", "mode": "NORMAL"},
            )
        if request.url.path == "/job/python-ci-pipeline/api/json":
            return httpx.Response(
                200,
                json={
                    "name": "python-ci-pipeline",
                    "lastBuild": {
                        "number": 4,
                        "actions": [
                            {"remoteUrls": ["https://github.com/example/devops-mini-proj.git"]}
                        ],
                    },
                },
            )
        return httpx.Response(404)

    test_client = _client_with_mock(handler)
    res = test_client.get("/api/jenkins/status")
    assert res.status_code == 200
    body = res.json()
    assert body["connected"] is True
    assert body["authenticated"] is True
    assert body["job_exists"] is True
    assert body["jenkins_version"] == "2.492.1"
    assert body["github_connected"] is True
    assert "github.com/example/devops-mini-proj" in body["github_repo_url"]


def test_builds_and_latest_parsing() -> None:
    """Verify /api/builds and /api/builds/latest parse Git, trigger, and stages."""
    sample_build = {
        "number": 12,
        "displayName": "#12",
        "url": "http://localhost:8080/job/python-ci-pipeline/12/",
        "result": "SUCCESS",
        "building": False,
        "timestamp": 1734600000000,
        "duration": 8450,
        "estimatedDuration": 8000,
        "actions": [
            {
                "causes": [
                    {
                        "_class": "com.cloudbees.jenkins.GitHubPushCause",
                        "shortDescription": "Started by GitHub push by nitish",
                    }
                ]
            },
            {
                "lastBuiltRevision": {
                    "SHA1": "a1b2c3d4e5f67890",
                    "branch": [{"name": "refs/remotes/origin/main"}],
                },
                "remoteUrls": ["https://github.com/example/devops-mini-proj.git"],
            },
        ],
        "changeSets": [
            {
                "items": [
                    {
                        "commitId": "a1b2c3d4e5f67890",
                        "msg": "Add decimal edge case tests",
                        "author": {"fullName": "Nitish"},
                    }
                ]
            }
        ],
    }

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/job/python-ci-pipeline/api/json":
            return httpx.Response(
                200,
                json={
                    "name": "python-ci-pipeline",
                    "inQueue": False,
                    "lastBuild": {"number": 12},
                    "builds": [sample_build],
                },
            )
        if request.url.path == "/job/python-ci-pipeline/12/api/json":
            return httpx.Response(200, json=sample_build)
        if request.url.path == "/job/python-ci-pipeline/12/wfapi/describe":
            return httpx.Response(
                200,
                json={
                    "stages": [
                        {"id": "1", "name": "Checkout", "status": "SUCCESS", "durationMillis": 900},
                        {"id": "2", "name": "Testing", "status": "SUCCESS", "durationMillis": 1200},
                    ]
                },
            )
        return httpx.Response(404)

    test_client = _client_with_mock(handler)

    list_res = test_client.get("/api/builds")
    assert list_res.status_code == 200
    builds = list_res.json()["builds"]
    assert len(builds) == 1
    assert builds[0]["build_number"] == 12
    assert builds[0]["status"] == "SUCCESS"
    assert builds[0]["trigger_type"] == "GitHub Push"
    assert builds[0]["branch"] == "main"
    assert builds[0]["short_commit_id"] == "a1b2c3d"

    latest_res = test_client.get("/api/builds/latest")
    assert latest_res.status_code == 200
    latest = latest_res.json()
    assert latest["commit"]["author"] == "Nitish"
    assert latest["stages_available"] is True
    assert [s["name"] for s in latest["stages"]] == ["Checkout", "Testing"]


def test_trigger_build_with_csrf_crumb() -> None:
    """Verify POST /api/builds/trigger fetches CSRF crumb and resolves build number."""
    seen_crumb = {"value": None}

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/crumbIssuer/api/json":
            return httpx.Response(
                200,
                json={"crumbRequestField": "Jenkins-Crumb", "crumb": "crumb-xyz"},
            )
        if request.url.path == "/job/python-ci-pipeline/build" and request.method == "POST":
            seen_crumb["value"] = request.headers.get("Jenkins-Crumb")
            return httpx.Response(
                201,
                headers={"Location": "http://localhost:8080/queue/item/42/"},
            )
        if request.url.path == "/queue/item/42/api/json":
            return httpx.Response(200, json={"executable": {"number": 13}})
        return httpx.Response(404)

    test_client = _client_with_mock(handler)
    res = test_client.post("/api/builds/trigger")
    assert res.status_code == 202
    assert seen_crumb["value"] == "crumb-xyz"
    body = res.json()
    assert body["triggered"] is True
    assert body["build_number"] == 13
    assert body["queue_id"] == 42


def test_console_and_test_report_endpoints() -> None:
    """Verify console log analysis and JUnit test report parsing."""

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/job/python-ci-pipeline/5/api/json":
            return httpx.Response(200, json={"number": 5, "building": False, "result": "FAILURE"})
        if request.url.path == "/job/python-ci-pipeline/5/consoleText":
            return httpx.Response(
                200,
                text="Started by user admin\nWARNING: pip cache miss\nERROR: test_division failed\n",
            )
        if request.url.path == "/job/python-ci-pipeline/5/testReport/api/json":
            return httpx.Response(
                200,
                json={
                    "passCount": 16,
                    "failCount": 1,
                    "skipCount": 0,
                    "totalCount": 17,
                    "duration": 0.42,
                    "suites": [
                        {
                            "name": "pytest",
                            "cases": [
                                {
                                    "className": "tests.test_operations",
                                    "name": "test_normal_addition",
                                    "status": "PASSED",
                                    "duration": 0.01,
                                },
                                {
                                    "className": "tests.test_operations",
                                    "name": "test_division_by_zero",
                                    "status": "FAILED",
                                    "duration": 0.02,
                                    "errorDetails": "AssertionError: expected error",
                                },
                            ],
                        }
                    ],
                },
            )
        return httpx.Response(404)

    test_client = _client_with_mock(handler)

    console_res = test_client.get("/api/builds/5/console")
    assert console_res.status_code == 200
    console_body = console_res.json()
    assert console_body["error_count"] == 1
    assert console_body["warning_count"] == 1
    assert console_body["status"] == "FAILURE"

    tests_res = test_client.get("/api/builds/5/tests")
    assert tests_res.status_code == 200
    tests_body = tests_res.json()
    assert tests_body["available"] is True
    assert tests_body["total"] == 17
    assert tests_body["passed"] == 16
    assert tests_body["failed"] == 1
    assert len(tests_body["cases"]) == 2
    assert tests_body["cases"][1]["status"] == "FAILED"


def test_invalid_build_number_validation() -> None:
    """Verify FastAPI rejects build_number < 1 with HTTP 422."""
    app = create_app()
    with TestClient(app) as test_client:
        res = test_client.get("/api/builds/0")
    assert res.status_code == 422


def test_settings_rejects_invalid_jenkins_url() -> None:
    """Verify non-http(s) Jenkins URLs are rejected."""
    with pytest.raises(ValueError):
        _make_settings(jenkins_url="ftp://jenkins.internal")
