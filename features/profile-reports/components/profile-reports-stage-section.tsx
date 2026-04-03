"use client";

import { Check, ChevronDown, Circle, Target } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import type {
  FounderJourneyStage,
} from "@/features/profile-reports/types";
import type {
  StageMeta,
  TopicState,
} from "@/features/profile-reports/view-model";
import { ProfileReportsTopicCard } from "@/features/profile-reports/components/profile-reports-topic-card";
import { cn } from "@/lib/utils";

type ProfileReportsStageSectionProps = {
  displayState: "complete" | "active" | "upcoming";
  id: string;
  isExpanded: boolean;
  onToggle: () => void;
  scrollMarginTop: string;
  sectionRef: (node: HTMLElement | null) => void;
  stage: FounderJourneyStage;
  stageIndex: number;
  stageMeta: StageMeta;
  topicStateById: Record<string, TopicState>;
};

export function ProfileReportsStageSection({
  displayState,
  id,
  isExpanded,
  onToggle,
  scrollMarginTop,
  sectionRef,
  stage,
  stageIndex,
  stageMeta,
  topicStateById,
}: ProfileReportsStageSectionProps) {
  return (
    <section
      id={id}
      ref={sectionRef}
      className="relative z-10 mb-16 pl-12 md:pl-20"
      data-testid="journey-stage-section"
      style={{ scrollMarginTop }}
    >
      <div
        className={cn(
          "absolute left-0 top-1 flex h-10 w-10 items-center justify-center rounded-full ring-4 ring-primary-bg md:left-4",
          displayState === "active"
            ? "bg-primary text-white shadow-lg"
            : displayState === "complete"
              ? "border-2 border-outline-variant bg-secondary-bg text-secondary-text"
              : "border-2 border-outline-variant bg-primary-bg text-secondary-text"
        )}
      >
        {displayState === "active" ? (
          <Target className="h-4 w-4" />
        ) : displayState === "complete" ? (
          <Check className="h-4 w-4" />
        ) : (
          <Circle className="h-3 w-3" />
        )}
      </div>

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            Stage {stageIndex + 1}
          </p>
          <h2 className="page-header-title mt-2">{stage.title}</h2>
          <p className="page-header-subtitle mt-3 max-w-3xl">{stage.subtitle}</p>

          <div className="mt-4 flex items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-none">
            <Badge
              variant={
                stageMeta.primaryStagePill === "Start here"
                  ? "red"
                  : stageMeta.primaryStagePill === "Ready now"
                    ? "green"
                    : stageMeta.primaryStagePill === "Needs setup"
                      ? "yellow"
                      : "subtle"
              }
            >
              {stageMeta.primaryStagePill}
            </Badge>
            <Badge
              variant={
                stageMeta.secondaryStagePill === "Needs setup" ? "yellow" : "subtle"
              }
            >
              {stageMeta.secondaryStagePill}
            </Badge>
          </div>
        </div>

        <button
          type="button"
          data-testid="guided-stage-toggle"
          onClick={onToggle}
          className="inline-flex items-center justify-center gap-2 self-start rounded-full border border-subtle-border bg-primary-card px-4 py-2.5 text-sm font-medium text-secondary-text transition-colors hover:text-primary-text"
        >
          {isExpanded ? "Hide reports" : "See reports"}
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform duration-200",
              isExpanded ? "rotate-180" : ""
            )}
          />
        </button>
      </div>

      {isExpanded ? (
        <div className="space-y-4">
          {stage.topics.map((topic) => (
            <ProfileReportsTopicCard
              key={topic.id}
              topic={topic}
              topicState={topicStateById[topic.id]}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
