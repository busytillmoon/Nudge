import type { LucideIcon } from "@/components/icons";

export type ReportAccessTier = "free" | "requires_input" | "subscriber";
export type ReportCategory = "community" | "content" | "strategy";
export type ReportRoadmapStage = "flagship" | "next" | "later" | "token-only";
export type FounderJourneyStageId =
  | "market-basics"
  | "reach-awareness"
  | "engagement-trust"
  | "sales-bd"
  | "scale-maturity";
export type FounderJourneyTopicStatus =
  | "start-here"
  | "not-started"
  | "needs-work"
  | "improving"
  | "strong"
  | "later"
  | "token-only";

export type ProfileReportDefinition = {
  id: string;
  title: string;
  uiTitle: string;
  uiSubtitle: string;
  description: string;
  northStarLabel: string;
  briefSummary: string;
  primaryMetricLabel: string;
  statusLabel: string;
  roadmapStage: ReportRoadmapStage;
  isFlagship: boolean;
  landingPriority: number;
  category: ReportCategory;
  tier: ReportAccessTier;
  unlockSignal: "competitors" | "audiences" | "workflows" | null;
  href: string;
};

export type ProfileReportRoadmapItem = {
  id: string;
  title: string;
  description: string;
  stage: Exclude<ReportRoadmapStage, "flagship">;
  href?: string;
};

export type ReportKpiDelta = {
  id: string;
  reportId: string;
  label: string;
  value: string;
  changeLabel: string;
  trend: "up" | "down" | "steady";
  insight: string;
  href: string;
};

export type ReportRecommendedAction = {
  id: string;
  reportId: string;
  title: string;
  description: string;
  impactLabel: string;
  ctaLabel: string;
  ctaHref: string;
  status: string;
  priority: number;
  icon: LucideIcon;
};

export type ReportActivityItem = {
  id: string;
  reportId: string;
  title: string;
  detail: string;
  statusLabel: string;
  timeLabel: string;
  impact: string;
};

export type ReportDailyBrief = {
  headline: string;
  subheadline: string;
  movers: ReportKpiDelta[];
  recommendedActions: ReportRecommendedAction[];
  activity: ReportActivityItem[];
};

export type FounderJourneyTopic = {
  id: string;
  title: string;
  stageId: FounderJourneyStageId;
  kpiLabel: string;
  description: string;
  whyItMatters: string;
  goodLooksLike: string;
  decisionPrompt: string;
  status: FounderJourneyTopicStatus;
  href?: string;
};

export type FounderJourneyStage = {
  id: FounderJourneyStageId;
  title: string;
  subtitle: string;
  learningGoal: string;
  topics: FounderJourneyTopic[];
};

export type FounderJourneyBrief = {
  headline: string;
  subheadline: string;
  currentStageTitle: string;
  bottleneck: string;
  stages: FounderJourneyStage[];
  startHere: FounderJourneyTopic & {
    whatThisMeans: string;
    doNextAction: ReportRecommendedAction;
  };
};
