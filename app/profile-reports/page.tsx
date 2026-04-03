"use client";

import { useMemo } from "react";
import { PageHeader, PageHeaderIconChip } from "@/components/ui/page-header";
import { useAudiencesList } from "@/features/audiences/api";
import { useCompetitors } from "@/features/competitors/api";
import { useProfileReportAccessState } from "@/features/profile-reports/access";
import { ProfileReportsBriefPanels } from "@/features/profile-reports/components/profile-reports-brief-panels";
import { ProfileReportsOperatingSnapshot } from "@/features/profile-reports/components/profile-reports-operating-snapshot";
import { ProfileReportsStageRail } from "@/features/profile-reports/components/profile-reports-stage-rail";
import { ProfileReportsStageSection } from "@/features/profile-reports/components/profile-reports-stage-section";
import {
  buildDailyBrief,
  buildFounderJourney,
  type ProfileReportSignals,
} from "@/features/profile-reports/demo-state";
import {
  createStageMetaById,
  createTopicStateById,
  getStageDisplayState,
  getSuggestedStageId,
} from "@/features/profile-reports/view-model";
import { useProfileReportsStageNavigation } from "@/features/profile-reports/use-profile-reports-stage-navigation";
import { useWorkflows } from "@/features/workflows";
const STAGE_SECTION_SCROLL_MARGIN = "calc(var(--app-sticky-top) + 6.8rem)";

export default function ProfileReportsPage() {
  const { data: competitors } = useCompetitors();
  const { data: audiences } = useAudiencesList({});
  const { data: workflows = [] } = useWorkflows();
  const { canAccessTargetTokenBuyers } = useProfileReportAccessState();

  const signals = useMemo<ProfileReportSignals>(
    () => ({
      competitors: (competitors?.competitors?.length ?? 0) > 0,
      audiences: (audiences?.audiences?.length ?? 0) > 0,
      workflows: workflows.length > 0,
      canAccessTargetTokenBuyers,
      competitorCount: competitors?.competitors?.length ?? 0,
      audienceCount: audiences?.audiences?.length ?? 0,
      workflowCount: workflows.length,
    }),
    [
      audiences?.audiences?.length,
      canAccessTargetTokenBuyers,
      competitors?.competitors?.length,
      workflows.length,
    ]
  );

  const dailyBrief = useMemo(() => buildDailyBrief(signals), [signals]);
  const founderJourney = useMemo(() => buildFounderJourney(signals), [signals]);
  const suggestedStageId = getSuggestedStageId(signals);
  const isOnboarded = signals.audiences && signals.competitors && signals.workflows;
  const {
    activeStageId,
    expandedStageIds,
    handleStageSelect,
    stageNavRef,
    stageSectionRefs,
    toggleStage,
  } = useProfileReportsStageNavigation(founderJourney.stages, suggestedStageId);

  const activeStage =
    founderJourney.stages.find((stage) => stage.id === activeStageId) ??
    founderJourney.stages[0];
  const activeStageIndex = founderJourney.stages.findIndex(
    (stage) => stage.id === activeStage.id
  );
  const topicStateById = useMemo(
    () => createTopicStateById(founderJourney.stages, signals, dailyBrief),
    [dailyBrief, founderJourney.stages, signals]
  );
  const stageMetaById = useMemo(
    () => createStageMetaById(founderJourney.stages, topicStateById, suggestedStageId),
    [founderJourney.stages, suggestedStageId, topicStateById]
  );

  const pageDescription =
    "Your growth roadmap: what to do next, why it matters, and how it’s going.";

  return (
    <div className="page-stack">
      <div data-testid="reports-hero">
        <PageHeader
          title={
            <span className="flex items-center gap-2.5">
              <PageHeaderIconChip
                iconSrc="/icons/dopamyn-sidebar-12.svg"
                className="bg-muted text-red"
              />
              Profile Reports
            </span>
          }
          size="md"
          className="mb-0"
          reserveDescriptionSpace={false}
        />
        <p className="page-header-subtitle mb-4">{pageDescription}</p>
      </div>

      <ProfileReportsStageRail
        activeStageId={activeStage.id}
        activeStageIndex={activeStageIndex}
        navRef={stageNavRef}
        onStageSelect={handleStageSelect}
        stages={founderJourney.stages}
      />

      <div className="relative">
        {isOnboarded ? <ProfileReportsOperatingSnapshot dailyBrief={dailyBrief} /> : null}

        <div className="relative">
          <div className="pointer-events-none absolute bottom-8 left-4 top-4 hidden w-px bg-gradient-to-b from-primary via-outline-variant to-transparent md:left-8 md:block" />

          {founderJourney.stages.map((stage, stageIndex) => {
            const sectionId = `stage-${stage.id}`;

            return (
              <ProfileReportsStageSection
                key={stage.id}
                displayState={getStageDisplayState(stageIndex, activeStageIndex)}
                id={sectionId}
                isExpanded={expandedStageIds.includes(stage.id)}
                onToggle={() => toggleStage(stage.id)}
                scrollMarginTop={STAGE_SECTION_SCROLL_MARGIN}
                sectionRef={(node) => {
                  stageSectionRefs.current[stage.id] = node;
                }}
                stage={stage}
                stageIndex={stageIndex}
                stageMeta={stageMetaById[stage.id]}
                topicStateById={topicStateById}
              />
            );
          })}
        </div>

        <ProfileReportsBriefPanels dailyBrief={dailyBrief} />
      </div>
    </div>
  );
}
