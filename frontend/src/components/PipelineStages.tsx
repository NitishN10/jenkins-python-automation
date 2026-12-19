import type { PipelineStage, StageStatusType } from "../types/ci";
import { formatDuration } from "../utils/format";
import { StatusBadge } from "./StatusBadge";

interface PipelineStagesProps {
  stages: PipelineStage[];
  stagesAvailable: boolean;
}

const EXPECTED_STAGES = [
  { label: "Checkout", match: ["checkout"] },
  { label: "Environment Setup", match: ["environment setup", "env"] },
  { label: "Dependency Installation", match: ["install dependencies", "dependency"] },
  { label: "Build Checks", match: ["build", "build checks"] },
  { label: "Testing", match: ["testing", "test"] },
  { label: "Report Generation", match: ["report", "report generation"] },
];

export function PipelineStages({ stages, stagesAvailable }: PipelineStagesProps) {
  const displayStages = EXPECTED_STAGES.map((expected, idx) => {
    const matched = stages.find((s) =>
      expected.match.some((key) => s.name.toLowerCase().includes(key))
    );
    return {
      step: idx + 1,
      name: expected.label,
      jenkinsName: matched?.name ?? expected.label,
      status: (matched?.status ?? "PENDING") as StageStatusType,
      duration_ms: matched?.duration_ms ?? 0,
      hasData: Boolean(matched),
    };
  });

  return (
    <section className="rounded-xl border border-slate-800 bg-[#0f1522] p-5">
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-3.5">
        <h2 className="text-sm font-semibold text-slate-100">Pipeline Stages</h2>
        {!stagesAvailable && (
          <span className="text-xs text-slate-400">
            Stage View API unavailable; showing expected stages
          </span>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {displayStages.map((stage) => (
          <div
            key={stage.step}
            className="flex items-center justify-between rounded-lg border border-slate-800/90 bg-[#0b0f17] p-3.5"
          >
            <div>
              <div className="text-xs text-slate-500">Stage {stage.step}</div>
              <div className="mt-0.5 text-sm font-medium text-slate-100">{stage.name}</div>
              <div className="mt-1 font-mono text-xs text-slate-400">
                {stage.hasData ? formatDuration(stage.duration_ms) : "—"}
              </div>
            </div>
            <StatusBadge status={stage.status} size="sm" />
          </div>
        ))}
      </div>
    </section>
  );
}
