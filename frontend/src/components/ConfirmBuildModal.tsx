import { Loader2, Play, X } from "lucide-react";

interface ConfirmBuildModalProps {
  open: boolean;
  jobName: string;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmBuildModal({
  open,
  jobName,
  loading,
  onCancel,
  onConfirm,
}: ConfirmBuildModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-build-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-800 bg-[#0f1522] p-5 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <h3 id="confirm-build-title" className="text-base font-semibold text-slate-100">
              Trigger Jenkins Build?
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              This will start a manual pipeline run for job{" "}
              <span className="font-mono text-slate-200">{jobName}</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-lg border border-slate-800 bg-[#0b0f17] p-3 text-xs text-slate-300">
          Jenkins will fetch the latest repository code, set up the Python virtual environment,
          install dependencies, run build checks, and execute Pytest.
        </div>

        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-lg border border-slate-700 bg-slate-800/70 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            <span>{loading ? "Triggering..." : "Confirm & Run"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
