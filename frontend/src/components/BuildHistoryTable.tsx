import { ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import type { BuildSummary } from "../types/ci";
import { formatDuration, formatTimestamp } from "../utils/format";
import { StatusBadge, TriggerBadge } from "./StatusBadge";

interface BuildHistoryTableProps {
  builds: BuildSummary[];
  connected: boolean;
}

export function BuildHistoryTable({ builds, connected }: BuildHistoryTableProps) {
  return (
    <section className="rounded-xl border border-slate-800 bg-[#0f1522]">
      <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
        <h2 className="text-sm font-semibold text-slate-100">Recent Build History</h2>
        {builds.length > 0 && (
          <span className="text-xs text-slate-400">Showing {builds.length} builds</span>
        )}
      </div>

      {!connected ? (
        <div className="px-5 py-10 text-center text-sm text-slate-400">
          Build history cannot be loaded while Jenkins is disconnected.
        </div>
      ) : builds.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-slate-400">
          No builds recorded yet. Trigger a manual build or push to GitHub to create the first run.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800/80 bg-[#0b0f17]/60 text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">Build</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">Trigger</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Branch</th>
                <th className="hidden px-4 py-3 font-medium lg:table-cell">Commit</th>
                <th className="px-4 py-3 font-medium">Duration</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Date &amp; Time</th>
                <th className="px-5 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {builds.map((build) => (
                <tr
                  key={build.build_number}
                  className="transition-colors hover:bg-slate-800/30"
                >
                  <td className="px-5 py-3.5 font-mono font-medium text-slate-100">
                    #{build.build_number}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={build.status} size="sm" />
                  </td>
                  <td className="hidden px-4 py-3.5 sm:table-cell">
                    <TriggerBadge trigger={build.trigger_type} />
                  </td>
                  <td className="hidden px-4 py-3.5 font-mono text-slate-300 md:table-cell">
                    {build.branch ?? "—"}
                  </td>
                  <td
                    className="hidden px-4 py-3.5 font-mono text-slate-400 lg:table-cell"
                    title={build.commit_id ?? undefined}
                  >
                    {build.short_commit_id ?? "—"}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-slate-300">
                    {build.building ? "Running..." : formatDuration(build.duration_ms)}
                  </td>
                  <td className="hidden px-4 py-3.5 text-slate-400 md:table-cell">
                    {formatTimestamp(build.started_at)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      to={`/builds/${build.build_number}`}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/60 px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:border-blue-500/40 hover:text-blue-300"
                    >
                      <span>View Details</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
