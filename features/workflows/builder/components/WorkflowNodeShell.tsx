"use client";

import { AlertCircle, CheckCircle2 } from "@/components/icons";
import { Handle, Position } from "@xyflow/react";
import { cn } from "@/lib/utils";
import type { WorkflowNodeShellProps } from "../core/types";

export function WorkflowNodeShell({ selected, view }: WorkflowNodeShellProps) {
  const isWarning = view.tone === "warning";
  const isGood = view.tone === "good";

  return (
    <div
      className={cn(
        "relative w-[320px] rounded-xl border bg-secondary-bg/95 shadow-sm transition-all cursor-pointer overflow-hidden",
        isWarning && "border-yellow/60",
        isGood && "border-green/40",
        !isWarning && !isGood && "border-subtle-border",
        selected && "ring-2 ring-green/40 shadow-md",
      )}
    >
      <Handle
        id="target"
        position={Position.Top}
        type="target"
        className="!h-3 !w-3 !border-2 !border-secondary-bg !bg-green"
      />

      {/* Colored left accent bar */}
      <div
        className={cn(
          "absolute left-0 top-0 bottom-0 w-1 rounded-l-xl",
          isWarning && "bg-yellow",
          isGood && "bg-green",
          !isWarning && !isGood && "bg-subtle-border",
        )}
      />

      <div className="pl-4 pr-4 py-3.5">
        {/* Header row: title + status icon */}
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <p className="text-xs font-medium uppercase tracking-wider text-secondary-text">
            {view.title}
          </p>
          {isWarning && (
            <div className="flex items-center gap-1.5 text-yellow">
              <AlertCircle className="h-3.5 w-3.5" />
              <span className="text-2xs font-semibold uppercase tracking-wide">
                {view.badge || "Needs input"}
              </span>
            </div>
          )}
          {isGood && (
            <div className="flex items-center gap-1.5 text-green">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span className="text-2xs font-semibold uppercase tracking-wide">
                {view.badge || "Ready"}
              </span>
            </div>
          )}
          {!isWarning && !isGood && view.badge && (
            <span className="text-2xs font-medium uppercase tracking-wide text-secondary-text">
              {view.badge}
            </span>
          )}
        </div>

        {/* Value */}
        <p className="text-base font-semibold text-primary-text leading-snug">{view.value}</p>

        {/* Subtitle */}
        <p className="text-xs text-secondary-text mt-1.5 leading-relaxed">{view.subtitle}</p>
      </div>

      <Handle
        id="source"
        position={Position.Bottom}
        type="source"
        className="!h-3 !w-3 !border-2 !border-secondary-bg !bg-green"
      />
    </div>
  );
}
