import type {
  BuildDetail,
  BuildListResponse,
  ConsoleLogResponse,
  HealthResponse,
  JenkinsStatusResponse,
  PipelineStatusResponse,
  TestReportResponse,
  TriggerBuildResponse,
} from "../types/ci";

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let detail = `Request failed with status ${response.status}`;
    try {
      const payload = (await response.json()) as { detail?: string };
      if (payload.detail) {
        detail = payload.detail;
      }
    } catch {
      // Preserve fallback message if response body is not JSON.
    }
    throw new ApiError(response.status, detail);
  }

  return (await response.json()) as T;
}

export function fetchHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/api/health");
}

export function fetchJenkinsStatus(): Promise<JenkinsStatusResponse> {
  return requestJson<JenkinsStatusResponse>("/api/jenkins/status");
}

export function fetchBuilds(limit = 15): Promise<BuildListResponse> {
  return requestJson<BuildListResponse>(`/api/builds?limit=${limit}`);
}

export function fetchLatestBuild(): Promise<BuildDetail | null> {
  return requestJson<BuildDetail | null>("/api/builds/latest");
}

export function fetchBuildDetail(buildNumber: number): Promise<BuildDetail> {
  return requestJson<BuildDetail>(`/api/builds/${buildNumber}`);
}

export function triggerBuild(): Promise<TriggerBuildResponse> {
  return requestJson<TriggerBuildResponse>("/api/builds/trigger", {
    method: "POST",
  });
}

export function fetchConsoleOutput(buildNumber: number): Promise<ConsoleLogResponse> {
  return requestJson<ConsoleLogResponse>(`/api/builds/${buildNumber}/console`);
}

export function fetchTestReport(buildNumber: number): Promise<TestReportResponse> {
  return requestJson<TestReportResponse>(`/api/builds/${buildNumber}/tests`);
}

export function fetchPipelineStatus(): Promise<PipelineStatusResponse> {
  return requestJson<PipelineStatusResponse>("/api/pipeline/status");
}
