import { CheckSquare, Info, Loader2, Play, TerminalSquare } from "lucide-react";

interface QuickActionsProps {
  canTriggerBuild: boolean;
  triggering: boolean;
  hasLatestBuild: boolean;
  onRequestRunBuild: () => void;
  onViewConsole: () => void;
  onViewResults: () => void;
  onAboutProject: () => void;
}

export function QuickActions({
  canTriggerBuild,
  triggering,
  hasLatestBuild,
  onRequestRunBuild,
  onViewConsole,
  onViewResults,
  onAboutProject,
}: QuickActionsProps) {
  return (
    <section aria-label="Quick Actions" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* 1. Run Build */}
      <button
        type="button"
        onClick={onRequestRunBuild}
        disabled={!canTriggerBuild || triggering}
        className="group flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0f1522] p-4 text-left transition-all hover:border-blue-500/40 hover:bg-[#131b2c] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <div className="flex items-center justify-between">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-500/30 bg-blue-500/10 text-blue-400">
            {triggering ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          </span>
          <span className="text-xs font-medium text-blue-400 opacity-0 transition-opacity group-hover:opacity-100">
            Trigger
          </span>
        </div>
        <div className="mt-4">
          <h2 className="text-sm font-semibold text-slate-100">
            {triggering ? "Triggering Build..." : "Run Build"}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Execute the Jenkins Python CI pipeline manually.
          </p>
        </div>
      </button>

      {/* 2. View Console */}
      <button
        type="button"
        onClick={onViewConsole}
        disabled={!hasLatestBuild}
        className="group flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0f1522] p-4 text-left transition-all hover:border-violet-500/40 hover:bg-[#131b2c] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <div className="flex items-center justify-between">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-violet-500/30 bg-violet-500/10 text-violet-400">
            <TerminalSquare className="h-4 w-4" />
          </span>
          <span className="text-xs font-medium text-violet-400 opacity-0 transition-opacity group-hover:opacity-100">
            Logs
          </span>
        </div>
        <div className="mt-4">
          <h2 className="text-sm font-semibold text-slate-100">View Console</h2>
          <p className="mt-1 text-xs text-slate-400">
            Inspect live Jenkins execution logs and warnings.
          </p>
        </div>
      </button>

      {/* 3. View Results */}
      <button
        type="button"
        onClick={onViewResults}
        disabled={!hasLatestBuild}
        className="group flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0f1522] p-4 text-left transition-all hover:border-emerald-500/40 hover:bg-[#131b2c] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <div className="flex items-center justify-between">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <CheckSquare className="h-4 w-4" />
          </span>
          <span className="text-xs font-medium text-emerald-400 opacity-0 transition-opacity group-hover:opacity-100">
            Pytest
          </span>
        </div>
        <div className="mt-4">
          <h2 className="text-sm font-semibold text-slate-100">View Results</h2>
          <p className="mt-1 text-xs text-slate-400">
            Review JUnit test counts and per-case outcomes.
          </p>
        </div>
      </button>

      {/* 4. About Project */}
      <button
        type="button"
        onClick={onAboutProject}
        className="group flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0f1522] p-4 text-left transition-all hover:border-slate-600 hover:bg-[#131b2c]"
      >
        <div className="flex items-center justify-between">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300">
            <Info className="h-4 w-4" />
          </span>
          <span className="text-xs font-medium text-slate-300 opacity-0 transition-opacity group-hover:opacity-100">
            Docs
          </span>
        </div>
        <div className="mt-4">
          <h2 className="text-sm font-semibold text-slate-100">About Project</h2>
          <p className="mt-1 text-xs text-slate-400">
            Architecture, Jenkins stages, and GitHub webhook flow.
          </p>
        </div>
      </button>
    </section>
  );
}
