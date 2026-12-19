import { useState } from "react";
import { Check, Copy, RefreshCw } from "lucide-react";
import type { ConsoleLogResponse } from "../types/ci";
import { StatusBadge } from "./StatusBadge";

interface ConsoleViewerProps {
  consoleData: ConsoleLogResponse | null;
  loading: boolean;
  error: string | null;
  onRefresh?: () => void;
}

const ERROR_REGEX = /\b(error|exception|traceback|failed|fatal)\b/i;
const WARNING_REGEX = /\b(warning|warn|deprecated)\b/i;

export function ConsoleViewer({
  consoleData,
  loading,
  error,
  onRefresh,
}: ConsoleViewerProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!consoleData?.log) return;
    await navigator.clipboard.writeText(consoleData.log);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const lines = consoleData?.log ? consoleData.log.split("\n") : [];

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0f1522]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-sm font-semibold text-slate-100">
            Console Output {consoleData ? `#${consoleData.build_number}` : ""}
          </h3>
          {consoleData && <StatusBadge status={consoleData.status} size="sm" />}
          {consoleData && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400">{consoleData.line_count} lines</span>
              {consoleData.error_count > 0 && (
                <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-rose-300">
                  {consoleData.error_count} errors
                </span>
              )}
              {consoleData.warning_count > 0 && (
                <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-300">
                  {consoleData.warning_count} warnings
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/70 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>{consoleData?.building ? "Live" : "Refresh"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            disabled={!consoleData?.log}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/70 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? "Copied" : "Copy Log"}</span>
          </button>
        </div>
      </div>

      {error ? (
        <div className="p-4 text-sm text-rose-300">{error}</div>
      ) : loading && !consoleData ? (
        <div className="p-6 text-center text-sm text-slate-400">Loading console output...</div>
      ) : !consoleData || lines.length === 0 ? (
        <div className="p-6 text-center text-sm text-slate-400">No console output available.</div>
      ) : (
        <div className="max-h-[28rem] overflow-auto bg-[#080b11] p-3 font-mono text-xs leading-5">
          {lines.map((line, index) => {
            const isError = ERROR_REGEX.test(line);
            const isWarning = !isError && WARNING_REGEX.test(line);
            const lineClass = isError
              ? "bg-rose-500/10 text-rose-300"
              : isWarning
                ? "bg-amber-500/10 text-amber-200"
                : "text-slate-300";

            return (
              <div key={index} className={`flex gap-3 rounded px-2 py-0.5 ${lineClass}`}>
                <span className="w-9 shrink-0 select-none text-right text-slate-600">
                  {index + 1}
                </span>
                <span className="whitespace-pre-wrap break-all">{line || " "}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
