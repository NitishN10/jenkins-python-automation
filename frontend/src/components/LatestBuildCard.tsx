import { ArrowRight, Clock, GitBranch, GitCommitHorizontal } from "lucide-react";
import { Link } from "react-router-dom";
import type { BuildDetail } from "../types/ci";
import { formatDuration, formatRelativeTime, formatTimestamp } from "../utils/format";
import { StatusBadge, TriggerBadge } from "./StatusBadge";

interface LatestBuildCardProps {
  build: BuildDetail | null;
  inQueue: boolean;
  connected: boolean;
}

export function LatestBuildCard({ build, inQueue, connected }: LatestBuildCardProps) {
  return (
    <section className="rounded-xl border border-slate-800 bg-[#0f1522] p-5">
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-3.5">
        <h2 className="text-sm font-semibold text-slate-100">Latest Build Status</h2>
        {inQueue && <StatusBadge status="QUEUED" size="sm" />}
      </div>

      {!connected ? (
        <div className="py-8 text-center text-sm text-slate-400">
          Connect Jenkins to view live build status.
        </div>
      ) : !build ? (
        <div className="py-8 text-center text-sm text-slate-400">
          No builds have been executed for this job yet. Trigger a build to get started.
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="font-mono text-lg font-semibold text-slate-100">
                #{build.build_number}
              </span>
              <StatusBadge status={build.status} />
              <TriggerBadge trigger={build.trigger_type} />
            </div>

            <Link
              to={`/builds/${build.build_number}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 transition-colors hover:text-blue-300"
            >
              <span>Inspect Build</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div className="rounded-lg border border-slate-800/90 bg-[#0b0f17] p-3">
              <div className="flex items-center gap-1.5 text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                <span>Duration</span>
              </div>
              <div className="mt-1.5 font-mono text-sm font-medium text-slate-100">
                {build.building ? "In Progress" : formatDuration(build.duration_ms)}
              </div>
            </div>

            <div className="rounded-lg border border-slate-800/90 bg-[#0b0f17] p-3">
              <div className="text-slate-400">Timestamp</div>
              <div
                className="mt-1.5 text-sm font-medium text-slate-100"
                title={formatTimestamp(build.started_at)}
              >
                {formatRelativeTime(build.started_at)}
              </div>
            </div>

            <div className="rounded-lg border border-slate-800/90 bg-[#0b0f17] p-3">
              <div className="flex items-center gap-1.5 text-slate-400">
                <GitBranch className="h-3.5 w-3.5" />
                <span>Branch</span>
              </div>
              <div className="mt-1.5 truncate font-mono text-sm font-medium text-slate-100">
                {build.branch ?? "—"}
              </div>
            </div>

            <div className="rounded-lg border border-slate-800/90 bg-[#0b0f17] p-3">
              <div className="flex items-center gap-1.5 text-slate-400">
                <GitCommitHorizontal className="h-3.5 w-3.5" />
                <span>Commit</span>
              </div>
              <div
                className="mt-1.5 truncate font-mono text-sm font-medium text-slate-100"
                title={build.commit_id ?? undefined}
              >
                {build.short_commit_id ?? "—"}
              </div>
            </div>
          </div>

          {build.commit?.message && (
            <div className="rounded-lg border border-slate-800/80 bg-[#0b0f17] px-3.5 py-2.5 text-xs text-slate-300">
              <span className="font-medium text-slate-400">Commit message: </span>
              <span>{build.commit.message}</span>
              {build.commit.author && (
                <span className="text-slate-500"> — {build.commit.author}</span>
              )}
            </div>
          )}

          {build.stages.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {build.stages.map((stage) => (
                <span
                  key={stage.id}
                  className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                    stage.status === "SUCCESS"
                      ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                      : stage.status === "FAILURE"
                        ? "border-rose-500/25 bg-rose-500/10 text-rose-300"
                        : stage.status === "RUNNING"
                          ? "border-amber-500/25 bg-amber-500/10 text-amber-300"
                          : "border-slate-700 bg-slate-800/70 text-slate-400"
                  }`}
                >
                  {stage.name}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
