"use client";

import { ExternalLink, X } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { RunsTrayProps } from "../core/types";

function formatTimestamp(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export function RunsTray({
  open,
  onClose,
  runs,
  selectedRunId,
  onSelectRun,
  onOpenRunsTab,
}: RunsTrayProps) {
  const selectedRun =
    runs.find((run) => run.id === selectedRunId) || runs[0] || null;

  return (
    <aside
      className={cn(
        "absolute top-0 right-0 h-full w-[360px] border-l border-subtle-border bg-secondary-bg transition-transform duration-200 z-20",
        open ? "translate-x-0" : "translate-x-full pointer-events-none",
      )}
      aria-hidden={!open}
    >
      <div className="p-4 border-b border-subtle-border flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-primary-text">Recent Runs</h3>
          <p className="text-xs text-secondary-text mt-1">
            Quick run timeline while staying in editor.
          </p>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="p-3 space-y-2 max-h-[calc(100%-240px)] overflow-auto">
        {runs.map((run) => (
          <button
            key={run.id}
            type="button"
            onClick={() => onSelectRun(run.id)}
            className={cn(
              "w-full rounded-lg border p-3 text-left",
              selectedRunId === run.id
                ? "border-green/40 bg-green-bg/20"
                : "border-subtle-border bg-primary-bg hover:bg-subtle-bg",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-xs text-primary-text">{run.id.slice(0, 8)}</p>
              <Badge variant="subtle">{run.status}</Badge>
            </div>
            <p className="text-xs text-secondary-text mt-1">{formatTimestamp(run.started_at)}</p>
            {run.error_message && <p className="text-xs text-red mt-1">{run.error_message}</p>}
          </button>
        ))}
        {runs.length === 0 && <p className="text-sm text-secondary-text px-1 py-2">No runs yet.</p>}
      </div>

      {selectedRun && (
        <div className="px-3 pb-3">
          <div className="rounded-lg border border-subtle-border bg-primary-bg p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-xs text-primary-text">{selectedRun.id}</p>
              <Badge variant="subtle">{selectedRun.status}</Badge>
            </div>
            <p className="text-xs text-secondary-text mt-1">
              Triggered by {selectedRun.triggered_by}
            </p>
            <p className="text-xs text-secondary-text mt-1">
              Started {formatTimestamp(selectedRun.started_at)}
            </p>
          </div>
        </div>
      )}

      <div className="p-3 border-t border-subtle-border">
        <Button variant="outline" className="w-full" onClick={onOpenRunsTab}>
          <ExternalLink className="h-4 w-4 mr-1" />
          Open Runs Tab
        </Button>
      </div>
    </aside>
  );
}
