export type BuildStatusType =
  | "SUCCESS"
  | "FAILURE"
  | "RUNNING"
  | "QUEUED"
  | "ABORTED"
  | "UNKNOWN";

export type StageStatusType =
  | "SUCCESS"
  | "FAILURE"
  | "RUNNING"
  | "PENDING"
  | "ABORTED"
  | "SKIPPED"
  | "UNKNOWN";

export type TriggerType = "Manual" | "GitHub Push" | "Unknown";

export interface HealthResponse {
  status: "ok";
  service: string;
  timestamp: string;
}

export interface JenkinsStatusResponse {
  connected: boolean;
  authenticated: boolean;
  job_exists: boolean;
  job_name: string;
  jenkins_version: string | null;
  message: string;
  github_connected: boolean;
  github_repo_url: string | null;
  github_message: string;
}

export interface CommitInfo {
  sha: string | null;
  short_sha: string | null;
  branch: string | null;
  message: string | null;
  author: string | null;
}

export interface BuildSummary {
  build_number: number;
  status: BuildStatusType;
  building: boolean;
  duration_ms: number;
  estimated_duration_ms: number | null;
  timestamp_ms: number;
  started_at: string;
  finished_at: string | null;
  trigger_type: TriggerType;
  trigger_description: string | null;
  branch: string | null;
  commit_id: string | null;
  short_commit_id: string | null;
  url: string | null;
}

export interface PipelineStage {
  id: string;
  name: string;
  status: StageStatusType;
  start_time_ms: number | null;
  duration_ms: number;
}

export interface BuildDetail extends BuildSummary {
  display_name: string | null;
  commit: CommitInfo | null;
  stages: PipelineStage[];
  stages_available: boolean;
  error_summary: string | null;
}

export interface BuildListResponse {
  job_name: string;
  in_queue: boolean;
  builds: BuildSummary[];
}

export interface TriggerBuildResponse {
  triggered: boolean;
  queued: boolean;
  job_name: string;
  queue_id: number | null;
  build_number: number | null;
  message: string;
}

export interface ConsoleLogResponse {
  build_number: number;
  building: boolean;
  status: BuildStatusType;
  log: string;
  line_count: number;
  error_count: number;
  warning_count: number;
}

export interface TestCaseResult {
  name: string;
  class_name: string;
  status: "PASSED" | "FAILED" | "SKIPPED";
  duration_seconds: number;
  error_details: string | null;
  error_stack_trace: string | null;
}

export interface TestReportResponse {
  build_number: number;
  available: boolean;
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  duration_seconds: number;
  message: string | null;
  cases: TestCaseResult[];
}

export interface PipelineStatusResponse {
  job_name: string;
  in_queue: boolean;
  is_running: boolean;
  latest_build_number: number | null;
  latest_status: BuildStatusType | null;
  active_build: BuildSummary | null;
  stages: PipelineStage[];
  stages_available: boolean;
}
