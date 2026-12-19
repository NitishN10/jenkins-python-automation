import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import {
  ApiError,
  fetchBuilds,
  fetchConsoleOutput,
  fetchJenkinsStatus,
  fetchLatestBuild,
  fetchTestReport,
  triggerBuild,
} from "../api/client";
import { BuildHistoryTable } from "../components/BuildHistoryTable";
import { ConfirmBuildModal } from "../components/ConfirmBuildModal";
import { ConsoleViewer } from "../components/ConsoleViewer";
import { DashboardHeader } from "../components/DashboardHeader";
import { LatestBuildCard } from "../components/LatestBuildCard";
import { QuickActions } from "../components/QuickActions";
import { TestResultsList } from "../components/TestResultsList";
import { TestSummaryCard } from "../components/TestSummaryCard";
import type {
  BuildDetail,
  BuildSummary,
  ConsoleLogResponse,
  JenkinsStatusResponse,
  TestReportResponse,
} from "../types/ci";

interface HomePageProps {
  onStatusChange?: (status: JenkinsStatusResponse | null, backendHealthy: boolean) => void;
}

export function HomePage({ onStatusChange }: HomePageProps) {
  const navigate = useNavigate();

  const [jenkinsStatus, setJenkinsStatus] = useState<JenkinsStatusResponse | null>(null);
  const [latestBuild, setLatestBuild] = useState<BuildDetail | null>(null);
  const [builds, setBuilds] = useState<BuildSummary[]>([]);
  const [inQueue, setInQueue] = useState(false);
  const [testSummary, setTestSummary] = useState<TestReportResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  // Run Build modal & feedback
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [triggering, setTriggering] = useState(false);
  const [triggerNotice, setTriggerNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  // Quick Action inspection drawers (View Console / View Results)
  const [activePanel, setActivePanel] = useState<"none" | "console" | "results">("none");
  const [consoleData, setConsoleData] = useState<ConsoleLogResponse | null>(null);
  const [consoleLoading, setConsoleLoading] = useState(false);
  const [consoleError, setConsoleError] = useState<string | null>(null);

  const [resultsData, setResultsData] = useState<TestReportResponse | null>(null);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [resultsError, setResultsError] = useState<string | null>(null);

  const inFlightTriggerRef = useRef(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const statusRes = await fetchJenkinsStatus();
      setJenkinsStatus(statusRes);
      setApiError(null);
      onStatusChange?.(statusRes, true);

      if (!statusRes.connected || !statusRes.authenticated || !statusRes.job_exists) {
        setLatestBuild(null);
        setBuilds([]);
        setInQueue(false);
        setTestSummary(null);
        return;
      }

      const [buildsRes, latestRes] = await Promise.all([
        fetchBuilds(15),
        fetchLatestBuild(),
      ]);

      setBuilds(buildsRes.builds);
      setInQueue(buildsRes.in_queue);
      setLatestBuild(latestRes);

      if (latestRes) {
        try {
          const testRes = await fetchTestReport(latestRes.build_number);
          setTestSummary(testRes);
        } catch {
          setTestSummary(null);
        }
      } else {
        setTestSummary(null);
      }
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : "Unable to reach the FastAPI backend. Ensure Uvicorn is running on port 8000.";
      setApiError(message);
      onStatusChange?.(null, false);
    } finally {
      setLoading(false);
    }
  }, [onStatusChange]);

  const loadConsoleForLatest = useCallback(async (buildNumber: number) => {
    setConsoleLoading(true);
    setConsoleError(null);
    try {
      const data = await fetchConsoleOutput(buildNumber);
      setConsoleData(data);
    } catch (err) {
      setConsoleError(err instanceof Error ? err.message : "Failed to load console logs.");
    } finally {
      setConsoleLoading(false);
    }
  }, []);

  const loadResultsForLatest = useCallback(async (buildNumber: number) => {
    setResultsLoading(true);
    setResultsError(null);
    try {
      const data = await fetchTestReport(buildNumber);
      setResultsData(data);
    } catch (err) {
      setResultsError(err instanceof Error ? err.message : "Failed to load test results.");
    } finally {
      setResultsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  // Poll faster when a build is running or queued; slower when idle.
  useEffect(() => {
    const isRunning = Boolean(latestBuild?.building || inQueue);
    const intervalMs = isRunning ? 3000 : 15000;

    const timer = window.setInterval(() => {
      void loadDashboard();
      if (activePanel === "console" && latestBuild) {
        void loadConsoleForLatest(latestBuild.build_number);
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [latestBuild, inQueue, activePanel, loadDashboard, loadConsoleForLatest]);

  const handleConfirmTrigger = async () => {
    if (inFlightTriggerRef.current) return;
    inFlightTriggerRef.current = true;
    setTriggering(true);
    setTriggerNotice(null);

    try {
      const result = await triggerBuild();
      setTriggerNotice({
        kind: "success",
        text: result.build_number
          ? `Triggered Build #${result.build_number} successfully.`
          : result.message,
      });
      setConfirmModalOpen(false);
      await loadDashboard();
    } catch (err) {
      setTriggerNotice({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to trigger Jenkins build.",
      });
      setConfirmModalOpen(false);
    } finally {
      setTriggering(false);
      inFlightTriggerRef.current = false;
    }
  };

  const handleOpenConsole = () => {
    if (!latestBuild) return;
    setActivePanel("console");
    void loadConsoleForLatest(latestBuild.build_number);
  };

  const handleOpenResults = () => {
    if (!latestBuild) return;
    setActivePanel("results");
    void loadResultsForLatest(latestBuild.build_number);
  };

  const isJenkinsReady = Boolean(
    jenkinsStatus?.connected && jenkinsStatus?.authenticated && jenkinsStatus?.job_exists
  );

  return (
    <div className="space-y-6">
      <DashboardHeader
        status={jenkinsStatus}
        loading={loading}
        onRefresh={() => void loadDashboard()}
      />

      {apiError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {apiError}
        </div>
      )}

      {triggerNotice && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
            triggerNotice.kind === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
              : "border-rose-500/30 bg-rose-500/10 text-rose-200"
          }`}
        >
          <span>{triggerNotice.text}</span>
          <button
            type="button"
            onClick={() => setTriggerNotice(null)}
            className="rounded p-1 hover:bg-white/10"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <QuickActions
        canTriggerBuild={isJenkinsReady}
        triggering={triggering}
        hasLatestBuild={Boolean(latestBuild)}
        onRequestRunBuild={() => setConfirmModalOpen(true)}
        onViewConsole={handleOpenConsole}
        onViewResults={handleOpenResults}
        onAboutProject={() => navigate("/about")}
      />

      {activePanel === "console" && latestBuild && (
        <section aria-label="Console Output Panel" className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Active Console Inspection — Build #{latestBuild.build_number}
            </span>
            <button
              type="button"
              onClick={() => setActivePanel("none")}
              className="text-xs text-slate-400 hover:text-slate-200"
            >
              Close Panel
            </button>
          </div>
          <ConsoleViewer
            consoleData={consoleData}
            loading={consoleLoading}
            error={consoleError}
            onRefresh={() => void loadConsoleForLatest(latestBuild.build_number)}
          />
        </section>
      )}

      {activePanel === "results" && latestBuild && (
        <section aria-label="Test Results Panel" className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Pytest Results — Build #{latestBuild.build_number}
            </span>
            <button
              type="button"
              onClick={() => setActivePanel("none")}
              className="text-xs text-slate-400 hover:text-slate-200"
            >
              Close Panel
            </button>
          </div>
          <TestResultsList
            report={resultsData}
            loading={resultsLoading}
            error={resultsError}
          />
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <LatestBuildCard
            build={latestBuild}
            inQueue={inQueue}
            connected={isJenkinsReady}
          />
        </div>
        <div className="lg:col-span-5">
          <TestSummaryCard report={testSummary} connected={isJenkinsReady} />
        </div>
      </div>

      <BuildHistoryTable builds={builds} connected={isJenkinsReady} />

      <ConfirmBuildModal
        open={confirmModalOpen}
        jobName={jenkinsStatus?.job_name ?? "python-ci-pipeline"}
        loading={triggering}
        onCancel={() => setConfirmModalOpen(false)}
        onConfirm={() => void handleConfirmTrigger()}
      />
    </div>
  );
}
