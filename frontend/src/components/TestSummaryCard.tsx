import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { TestReportResponse } from "../types/ci";

interface TestSummaryCardProps {
  report: TestReportResponse | null;
  connected: boolean;
}

export function TestSummaryCard({ report, connected }: TestSummaryCardProps) {
  const hasActualTests = Boolean(report && report.available && report.total > 0);

  const chartData = hasActualTests && report
    ? [
        { name: "Passed", value: report.passed, color: "#10b981" },
        { name: "Failed", value: report.failed, color: "#f43f5e" },
        { name: "Skipped", value: report.skipped, color: "#64748b" },
      ].filter((item) => item.value > 0)
    : [];

  return (
    <section className="rounded-xl border border-slate-800 bg-[#0f1522] p-5">
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-3.5">
        <h2 className="text-sm font-semibold text-slate-100">Test Summary</h2>
        {report?.available && (
          <span className="font-mono text-xs text-slate-400">Build #{report.build_number}</span>
        )}
      </div>

      {!connected ? (
        <div className="py-8 text-center text-sm text-slate-400">
          Test data unavailable while Jenkins is disconnected.
        </div>
      ) : !report || !report.available ? (
        <div className="py-8 text-center text-sm text-slate-400">
          {report?.message ?? "No Pytest JUnit results available for the latest build."}
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
          <div className="grid w-full flex-1 grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-slate-800/90 bg-[#0b0f17] p-3">
              <div className="text-slate-400">Total Tests</div>
              <div className="mt-1 font-mono text-lg font-semibold text-slate-100">
                {report.total}
              </div>
            </div>
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
              <div className="text-emerald-400/90">Passed</div>
              <div className="mt-1 font-mono text-lg font-semibold text-emerald-400">
                {report.passed}
              </div>
            </div>
            <div className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3">
              <div className="text-rose-400/90">Failed</div>
              <div className="mt-1 font-mono text-lg font-semibold text-rose-400">
                {report.failed}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800/90 bg-[#0b0f17] p-3">
              <div className="text-slate-400">Skipped</div>
              <div className="mt-1 font-mono text-lg font-semibold text-slate-300">
                {report.skipped}
              </div>
            </div>
          </div>

          {hasActualTests && chartData.length > 0 && (
            <div className="h-36 w-36 shrink-0" aria-label="Test result distribution">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={36}
                    outerRadius={56}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0b0f17",
                      borderColor: "#1e293b",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                      color: "#e2e8f0",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
