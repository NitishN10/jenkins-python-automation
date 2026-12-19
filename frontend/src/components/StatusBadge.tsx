import {
  CheckCircle2,
  Clock,
  HelpCircle,
  Loader2,
  Slash,
  XCircle,
} from "lucide-react";
import type { BuildStatusType, StageStatusType, TriggerType } from "../types/ci";

export function StatusBadge({
  status,
  size = "md",
}: {
  status: BuildStatusType | StageStatusType;
  size?: "sm" | "md";
}) {
  const styles: Record<string, { classes: string; icon: typeof CheckCircle2; spin?: boolean }> = {
    SUCCESS: {
      classes: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
      icon: CheckCircle2,
    },
    FAILURE: {
      classes: "border-rose-500/30 bg-rose-500/10 text-rose-400",
      icon: XCircle,
    },
    RUNNING: {
      classes: "border-amber-500/30 bg-amber-500/10 text-amber-300",
      icon: Loader2,
      spin: true,
    },
    QUEUED: {
      classes: "border-amber-500/30 bg-amber-500/10 text-amber-300",
      icon: Clock,
    },
    PENDING: {
      classes: "border-slate-700 bg-slate-800/70 text-slate-400",
      icon: Clock,
    },
    ABORTED: {
      classes: "border-slate-600/50 bg-slate-700/30 text-slate-300",
      icon: Slash,
    },
    SKIPPED: {
      classes: "border-slate-700 bg-slate-800/60 text-slate-400",
      icon: Slash,
    },
    UNKNOWN: {
      classes: "border-slate-700 bg-slate-800/60 text-slate-400",
      icon: HelpCircle,
    },
  };

  const config = styles[status] ?? styles.UNKNOWN;
  const Icon = config.icon;
  const padding = size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-medium ${padding} ${config.classes}`}
    >
      <Icon className={`h-3.5 w-3.5 ${config.spin ? "animate-spin" : ""}`} />
      <span>{status}</span>
    </span>
  );
}

export function TriggerBadge({ trigger }: { trigger: TriggerType }) {
  const isGithub = trigger === "GitHub Push";
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
        isGithub
          ? "border-violet-500/30 bg-violet-500/10 text-violet-300"
          : trigger === "Manual"
            ? "border-blue-500/30 bg-blue-500/10 text-blue-300"
            : "border-slate-700 bg-slate-800 text-slate-400"
      }`}
    >
      {trigger}
    </span>
  );
}
