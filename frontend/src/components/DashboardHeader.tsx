import { GitBranch, RefreshCw, Server, Wifi, WifiOff } from "lucide-react";
import type { JenkinsStatusResponse } from "../types/ci";

interface DashboardHeaderProps {
  status: JenkinsStatusResponse | null;
  loading: boolean;
  onRefresh: () => void;
}

export function DashboardHeader({ status, loading, onRefresh }: DashboardHeaderProps) {
  const jenkinsOk = Boolean(status?.connected && status?.authenticated);
  const githubOk = Boolean(status?.github_connected);

  return (
    <section className="rounded-xl border border-slate-800 bg-[#0f1522] p-5 sm:p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-100 sm:text-2xl">
            Jenkins Python CI/CD
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Automated Build and Testing Pipeline
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Jenkins Connection Pill */}
          <div
            className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium ${
              jenkinsOk
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-rose-500/30 bg-rose-500/10 text-rose-300"
            }`}
            title={status?.message ?? "Checking Jenkins status..."}
          >
            {jenkinsOk ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            <Server className="h-3.5 w-3.5 opacity-80" />
            <span>
              Jenkins: {jenkinsOk ? "Connected" : "Disconnected"}
              {status?.jenkins_version ? ` (v${status.jenkins_version})` : ""}
            </span>
          </div>

          {/* GitHub Connection Pill */}
          <div
            className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium ${
              githubOk
                ? "border-violet-500/30 bg-violet-500/10 text-violet-300"
                : "border-slate-700 bg-slate-800/80 text-slate-400"
            }`}
            title={status?.github_message ?? "GitHub connection status"}
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>GitHub: {githubOk ? "Connected" : "Disconnected"}</span>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {status && !status.connected && (
        <div className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          Jenkins is currently disconnected. Start Jenkins and check your connection settings.
        </div>
      )}

      {status && status.connected && !status.authenticated && (
        <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          {status.message}
        </div>
      )}

      {status && status.connected && status.authenticated && !status.job_exists && (
        <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          {status.message}
        </div>
      )}
    </section>
  );
}
