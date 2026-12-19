"""FastAPI application entrypoint configuring routers, CORS, and lifecycle."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routers import builds, health, jenkins, pipeline
from app.services.jenkins_client import JenkinsClient


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize and cleanly tear down shared HTTPX Jenkins client."""
    settings = get_settings()
    client = JenkinsClient(settings)
    app.state.jenkins_client = client
    try:
        yield
    finally:
        await client.close()


def create_app() -> FastAPI:
    """Build and configure the FastAPI application instance."""
    settings = get_settings()
    application = FastAPI(
        title="Jenkins Python CI/CD Backend",
        description="Backend REST API bridging the React dashboard with Jenkins LTS.",
        version="1.0.0",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
    )

    application.include_router(health.router)
    application.include_router(jenkins.router)
    application.include_router(builds.router)
    application.include_router(pipeline.router)
    return application


app = create_app()
