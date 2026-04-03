import type { ProfileReportSignals } from "@/features/profile-reports/demo-state";
import type {
  FounderJourneyStage,
  FounderJourneyStageId,
  FounderJourneyTopic,
  FounderJourneyTopicStatus,
  ReportDailyBrief,
} from "@/features/profile-reports/types";

export type TopicAvailability = {
  isAvailable: boolean;
  label: "Ready now" | "Needs setup" | "Token only" | "Coming later";
  helper: string;
};

export type TopicMetric = {
  value: string;
  label: string;
  helper: string;
  signalLabel: string;
  signalTone: "positive" | "warning" | "critical" | "neutral";
};

export type TopicState = {
  availability: TopicAvailability;
  metric: TopicMetric;
};

export type StagePillLabel =
  | "Start here"
  | "Ready now"
  | "Needs setup"
  | "Coming later";

export type StageMeta = {
  primaryStagePill: StagePillLabel;
  secondaryStagePill: string;
};

export function getTopicStatusVariant(status: FounderJourneyTopicStatus) {
  if (status === "start-here") return "red" as const;
  if (status === "improving" || status === "strong") return "green" as const;
  if (status === "needs-work" || status === "token-only") return "yellow" as const;
  if (status === "later") return "blue" as const;
  return "subtle" as const;
}

export function getTopicStatusLabel(status: FounderJourneyTopicStatus) {
  if (status === "start-here") return "Start here";
  if (status === "not-started") return "Not started";
  if (status === "needs-work") return "Needs work";
  if (status === "improving") return "Improving";
  if (status === "strong") return "Strong";
  if (status === "later") return "Later";
  return "Token only";
}

export function getSuggestedStageId(
  signals: ProfileReportSignals
): FounderJourneyStageId {
  if (!signals.audiences || !signals.competitors) {
    return "market-basics";
  }

  return "engagement-trust";
}

export function getStageDisplayState(
  stageIndex: number,
  activeStageIndex: number
): "complete" | "active" | "upcoming" {
  if (stageIndex < activeStageIndex) return "complete";
  if (stageIndex === activeStageIndex) return "active";
  return "upcoming";
}

function getTopicReportId(topic: FounderJourneyTopic) {
  if (topic.href === "/data-room/target-users") return "target-users";
  if (topic.href === "/data-room/community") return "community";
  if (topic.href === "/competitors/performance") return "competitors";
  return null;
}

export function getTopicMetric(
  topic: FounderJourneyTopic,
  dailyBrief: ReportDailyBrief
): TopicMetric {
  const reportId = getTopicReportId(topic);
  const mover = reportId
    ? dailyBrief.movers.find((candidate) => candidate.reportId === reportId)
    : null;

  if (mover) {
    const signalTone =
      topic.id === "journey-competitive-gaps"
        ? "warning"
        : topic.status === "improving" || topic.status === "strong"
          ? "positive"
          : topic.status === "start-here" || topic.status === "needs-work"
            ? "critical"
            : "neutral";

    return {
      value: mover.value,
      label: topic.kpiLabel,
      helper: mover.changeLabel,
      signalLabel: mover.changeLabel,
      signalTone,
    };
  }

  if (topic.status === "start-here") {
    return {
      value: "Now",
      label: "Priority",
      helper: "This is the first thing to get right.",
      signalLabel: "Needs attention",
      signalTone: "critical",
    };
  }

  if (topic.status === "improving" || topic.status === "strong") {
    return {
      value: "Live",
      label: "State",
      helper: "There is enough data here to make a decision.",
      signalLabel: "Trending well",
      signalTone: "positive",
    };
  }

  if (topic.status === "later" || topic.status === "token-only") {
    return {
      value: "Later",
      label: "Stage",
      helper: "Keep this in view, but do not spend time here yet.",
      signalLabel: "Review later",
      signalTone: "neutral",
    };
  }

  return {
    value: "Next",
    label: "Stage",
    helper: "Come back once the earlier stage is working.",
    signalLabel: "Next up",
    signalTone: "neutral",
  };
}

export function getTopicAvailability(
  topic: FounderJourneyTopic,
  signals: ProfileReportSignals
): TopicAvailability {
  if (topic.id === "journey-competitive-gaps" && !signals.competitors) {
    return {
      isAvailable: false,
      label: "Needs setup",
      helper: "Add competitor accounts to open this report.",
    };
  }

  if (topic.id === "journey-strategy-readiness" && !signals.workflows) {
    return {
      isAvailable: false,
      label: "Needs setup",
      helper: "Create a workflow before this report becomes useful.",
    };
  }

  if (topic.id === "journey-token-buyer-demand" && !signals.canAccessTargetTokenBuyers) {
    return {
      isAvailable: false,
      label: "Token only",
      helper: "This report only appears for eligible token projects.",
    };
  }

  if (!topic.href) {
    return {
      isAvailable: false,
      label: "Coming later",
      helper: "This report is still a roadmap placeholder.",
    };
  }

  return {
    isAvailable: true,
    label: "Ready now",
    helper: "You can open this report today.",
  };
}

export function createTopicStateById(
  stages: FounderJourneyStage[],
  signals: ProfileReportSignals,
  dailyBrief: ReportDailyBrief
) {
  return Object.fromEntries(
    stages.flatMap((stage) =>
      stage.topics.map((topic) => [
        topic.id,
        {
          availability: getTopicAvailability(topic, signals),
          metric: getTopicMetric(topic, dailyBrief),
        },
      ])
    )
  ) as Record<string, TopicState>;
}

export function createStageMetaById(
  stages: FounderJourneyStage[],
  topicStateById: Record<string, TopicState>,
  suggestedStageId: FounderJourneyStageId
) {
  return Object.fromEntries(
    stages.map((stage) => {
      const topicStates = stage.topics.map((topic) => topicStateById[topic.id]);
      const availableTopicCount = topicStates.filter(
        ({ availability }) => availability.isAvailable
      ).length;
      const setupTopicCount = topicStates.filter(
        ({ availability }) => availability.label === "Needs setup"
      ).length;
      const primaryStagePill: StagePillLabel =
        stage.id === suggestedStageId
          ? "Start here"
          : availableTopicCount > 0
            ? "Ready now"
            : setupTopicCount > 0
              ? "Needs setup"
              : "Coming later";
      const secondaryStagePill =
        availableTopicCount > 0
          ? `${availableTopicCount} ready now`
          : setupTopicCount > 0
            ? "Needs setup"
            : "Coming later";

      return [
        stage.id,
        {
          primaryStagePill,
          secondaryStagePill,
        },
      ];
    })
  ) as Record<FounderJourneyStageId, StageMeta>;
}
