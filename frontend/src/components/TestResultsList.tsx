import { CheckCircle2, MinusCircle, XCircle } from "lucide-react";
import type { TestReportResponse } from "../types/ci";

interface TestResultsListProps {
  report: TestReportResponse | null;
  loading: boolean;
  error: string | null;
}

export function TestResultsList({ report, loading, error }: TestResultsListProps) {
  if (error) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
        {error}
      </div>
    );
  }

  if (loading && !report) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#0f1522] p-6 text-center text-sm text-slate-400">
        Loading Pytest report...
      </div>
    );
  }

  if (!report || !report.available) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#0f1522] p-6 text-center text-sm text-slate-400">
        {report?.message ?? "No Pytest JUnit report available for this build."}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-slate-800 bg-[#0b0f17] p-3">
          <div className="text-xs text-slate-400">Total Cases</div>
          <div className="mt-1 font-mono text-lg font-semibold text-slate-100">{report.total}</div>
        </div>
        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
          <div className="text-xs text-emerald-400">Passed</div>
          <div className="mt-1 font-mono text-lg font-semibold text-emerald-400">{report.passed}</div>
        </div>
        <div className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3">
          <div className="text-xs text-rose-400">Failed</div>
          <div className="mt-1 font-mono text-lg font-semibold text-rose-400">{report.failed}</div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-[#0b0f17] p-3">
          <div className="text-xs text-slate-400">Skipped</div>
          <div className="mt-1 font-mono text-lg font-semibold text-slate-300">{report.skipped}</div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0f1522]">
        <div className="border-b border-slate-800/80 px-4 py-3 text-xs font-medium text-slate-400">
          Individual Test Results ({report.cases.length})
        </div>
        <div className="divide-y divide-slate-800/70">
          {report.cases.map((tc, index) => (
            <div key={`${tc.class_name}.${tc.name}-${index}`} className="px-4 py-3 text-xs">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  {tc.status === "PASSED" ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : tc.status === "FAILED" ? (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  ) : (
                    <MinusCircle className="h-4 w-4 shrink-0 text-slate-400" />
                  )}
                  <div className="min-w-0">
                    <div className="truncate font-mono font-medium text-slate-100">{tc.name}</div>
                    <div className="truncate text-slate-500">{tc.class_name}</div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="font-mono text-slate-400">
                    {tc.duration_seconds.toFixed(3)}s
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 font-medium ${
                      tc.status === "PASSED"
                        ? "bg-emerald-500/10 text-emerald-400"
                        : tc.status === "FAILED"
                          ? "bg-rose-500/10 text-rose-400"
                          : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {tc.status}
                  </span>
                </div>
              </div>
              {tc.error_details && (
                <pre className="mt-2 overflow-x-auto rounded-lg border border-rose-500/20 bg-[#080b11] p-2.5 font-mono text-[11px] text-rose-300">
                  {tc.error_details}
                  {tc.error_stack_trace ? `\n${tc.error_stack_trace}` : ""}
                </pre>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
