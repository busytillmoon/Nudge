"use client";

import type { RefObject } from "react";
import type {
  FounderJourneyStage,
  FounderJourneyStageId,
} from "@/features/profile-reports/types";
import { getStageDisplayState } from "@/features/profile-reports/view-model";
import { cn } from "@/lib/utils";

type ProfileReportsStageRailProps = {
  activeStageId: FounderJourneyStageId;
  activeStageIndex: number;
  navRef: RefObject<HTMLDivElement | null>;
  onStageSelect: (stageId: FounderJourneyStageId) => void;
  stages: FounderJourneyStage[];
};

export function ProfileReportsStageRail({
  activeStageId,
  activeStageIndex,
  navRef,
  onStageSelect,
  stages,
}: ProfileReportsStageRailProps) {
  return (
    <div
      className="sticky z-30 -mx-1 pb-2 pt-1"
      style={{ top: "calc(var(--app-sticky-top) + 0.35rem)" }}
    >
      <div className="pointer-events-none absolute inset-x-0 -top-3 h-10 bg-gradient-to-b from-primary-bg via-primary-bg/95 to-transparent" />

      <div
        ref={navRef}
        data-testid="journey-stage-nav"
        className="table-chip relative flex w-full min-w-0 items-center rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] p-1 shadow-[var(--table-chip-shadow)]"
      >
        <div className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto scrollbar-none">
          {stages.map((stage, stageIndex) => {
            const isActive = stage.id === activeStageId;
            const state = getStageDisplayState(stageIndex, activeStageIndex);
            const sectionId = `stage-${stage.id}`;

            return (
              <button
                key={stage.id}
                type="button"
                data-testid="guided-stage-card"
                aria-controls={sectionId}
                aria-current={isActive ? "step" : undefined}
                aria-label={`Jump to stage ${stageIndex + 1}: ${stage.title}`}
                title={`Jump to ${stage.title}`}
                onClick={() => onStageSelect(stage.id)}
                className={cn(
                  "group relative flex h-10 min-w-fit shrink-0 items-center rounded-full px-4 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20",
                  isActive
                    ? "bg-muted text-red shadow-sm"
                    : state === "complete"
                      ? "text-primary-text hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_80%,white_20%)]"
                      : "text-secondary-text hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_80%,white_20%)] hover:text-primary-text"
                )}
              >
                <span
                  className={cn(
                    "whitespace-nowrap text-[14px] font-body font-medium leading-none",
                    isActive
                      ? "text-red"
                      : state === "complete"
                        ? "text-primary-text"
                        : "text-secondary-text"
                  )}
                >
                  {stage.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
