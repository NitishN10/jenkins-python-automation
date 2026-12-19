import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, GitBranch, GitCommitHorizontal, RefreshCw } from "lucide-react";
import {
  fetchBuildDetail,
  fetchConsoleOutput,
  fetchTestReport,
} from "../api/client";
import { ConsoleViewer } from "../components/ConsoleViewer";
import { PipelineStages } from "../components/PipelineStages";
import { StatusBadge, TriggerBadge } from "../components/StatusBadge";
import { TestResultsList } from "../components/TestResultsList";
import type { BuildDetail, ConsoleLogResponse, TestReportResponse } from "../types/ci";
import { formatDuration, formatTimestamp } from "../utils/format";

export function BuildDetailsPage() {
  const { buildNumber } = useParams<{ buildNumber: string }>();
  const parsedNumber = Number(buildNumber);

  const [build, setBuild] = useState<BuildDetail | null>(null);
  const [consoleData, setConsoleData] = useState<ConsoleLogResponse | null>(null);
  const [testReport, setTestReport] = useState<TestReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetails = useCallback(async () => {
    if (!Number.isInteger(parsedNumber) || parsedNumber < 1) {
      setError("Invalid build number.");
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [detailRes, consoleRes, testRes] = await Promise.all([
        fetchBuildDetail(parsedNumber),
        fetchConsoleOutput(parsedNumber),
        fetchTestReport(parsedNumber),
      ]);
      setBuild(detailRes);
      setConsoleData(consoleRes);
      setTestReport(testRes);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load build details.");
    } finally {
      setLoading(false);
    }
  }, [parsedNumber]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  useEffect(() => {
    if (!build?.building) return;
    const timer = window.setInterval(() => {
      void loadDetails();
    }, 3000);
    return () => window.clearInterval(timer);
  }, [build?.building, loadDetails]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </Link>

        <button
          type="button"
          onClick={() => void loadDetails()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-200">
          {error}
        </div>
      ) : loading && !build ? (
        <div className="rounded-xl border border-slate-800 bg-[#0f1522] p-8 text-center text-sm text-slate-400">
          Loading build #{buildNumber}...
        </div>
      ) : build ? (
        <>
          {/* Build Header & Metadata */}
          <section className="rounded-xl border border-slate-800 bg-[#0f1522] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-mono text-xl font-semibold text-slate-100">
                  Build #{build.build_number}
                </h1>
                <StatusBadge status={build.status} />
                <TriggerBadge trigger={build.trigger_type} />
              </div>
              {build.trigger_description && (
                <span className="text-xs text-slate-400">{build.trigger_description}</span>
              )}
            </div>

            {build.error_summary && (
              <div className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
                <span className="font-semibold">Error Details: </span>
                {build.error_summary}
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-lg border border-slate-800 bg-[#0b0f17] p-3">
                <div className="text-slate-400">Started Time</div>
                <div className="mt-1 font-medium text-slate-100">
                  {formatTimestamp(build.started_at)}
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#0b0f17] p-3">
                <div className="text-slate-400">Finished Time</div>
                <div className="mt-1 font-medium text-slate-100">
                  {build.building ? "Running..." : formatTimestamp(build.finished_at)}
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#0b0f17] p-3">
                <div className="text-slate-400">Duration</div>
                <div className="mt-1 font-mono font-medium text-slate-100">
                  {build.building ? "In Progress" : formatDuration(build.duration_ms)}
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#0b0f17] p-3">
                <div className="flex items-center gap-1.5 text-slate-400">
                  <GitBranch className="h-3.5 w-3.5" />
                  <span>Branch</span>
                </div>
                <div className="mt-1 font-mono font-medium text-slate-100">
                  {build.branch ?? "—"}
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#0b0f17] p-3">
                <div className="flex items-center gap-1.5 text-slate-400">
                  <GitCommitHorizontal className="h-3.5 w-3.5" />
                  <span>Commit ID</span>
                </div>
                <div className="mt-1 truncate font-mono font-medium text-slate-100" title={build.commit_id ?? undefined}>
                  {build.commit_id ?? "—"}
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#0b0f17] p-3">
                <div className="text-slate-400">Trigger Source</div>
                <div className="mt-1 font-medium text-slate-100">{build.trigger_type}</div>
              </div>
            </div>

            {build.commit?.message && (
              <div className="mt-3 rounded-lg border border-slate-800 bg-[#0b0f17] p-3 text-xs text-slate-300">
                <span className="font-medium text-slate-400">Commit: </span>
                {build.commit.message}
                {build.commit.author ? ` (${build.commit.author})` : ""}
              </div>
            )}
          </section>

          {/* 6-Stage Pipeline Visualization */}
          <PipelineStages stages={build.stages} stagesAvailable={build.stages_available} />

          {/* Test Report */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-100">Pytest Report</h2>
            <TestResultsList report={testReport} loading={loading} error={null} />
          </section>

          {/* Console Output */}
          <section className="space-y-3">
            <ConsoleViewer
              consoleData={consoleData}
              loading={loading}
              error={null}
              onRefresh={() => void loadDetails()}
            />
          </section>
        </>
      ) : null}
    </div>
  );
}
