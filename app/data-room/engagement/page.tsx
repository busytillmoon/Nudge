"use client";

import { useMemo } from "react";
import { Loader2 } from "@/components/icons";
import {
  EngagementScoreCard,
  type EngagementBreakdown,
} from "./components/EngagementScoreCard";
import { EngagementValueSection } from "./components/EngagementValueSection";
import {
  useMockCommunityAudienceDashboard,
  useMockContentDashboard,
  useMockEngagementDashboard,
} from "@/features/engagement/api";
import { useUser } from "@/lib/auth/context/user-context";
import { DataRoomPageIntro } from "../components/DataRoomPageIntro";
import type {
  DashboardKpiCard,
  RelationshipTabData,
  CommunityFollowerSegmentBreakdown,
} from "@/features/engagement/types";

function getKpiValue(kpis: DashboardKpiCard[] | undefined, id: string): number {
  return kpis?.find((kpi) => kpi.id === id)?.value ?? 0;
}

function buildEngagementBreakdownFromTabs(
  tabs: RelationshipTabData[] | undefined
): EngagementBreakdown {
  const breakdown: EngagementBreakdown = {
    likes: 0,
    comments: 0,
    reposts: 0,
    saves: 0,
    quotes: 0,
  };

  if (!tabs?.length) {
    return breakdown;
  }

  tabs.forEach((tab) => {
    Object.entries(tab.actionBreakdown).forEach(([label, value]) => {
      const normalized = label.toLowerCase();
      if (normalized.includes("like")) breakdown.likes += value;
      if (normalized.includes("repl")) breakdown.comments += value;
      if (normalized.includes("repost")) breakdown.reposts += value;
      if (normalized.includes("save")) breakdown.saves += value;
      if (normalized.includes("quote")) breakdown.quotes += value;
    });
  });

  return breakdown;
}

function buildTopTagsData(
  segments: CommunityFollowerSegmentBreakdown[] | undefined
): Record<string, number> | null {
  if (!segments?.length) {
    return null;
  }

  return segments.reduce<Record<string, number>>((acc, segment) => {
    acc[segment.segment] = segment.count;
    return acc;
  }, {});
}

export default function EngagementPage() {
  const { user } = useUser();
  const activeHandle = user?.x_handle;
  const { data: engagementData, isLoading: isEngagementLoading } =
    useMockEngagementDashboard(activeHandle);
  const { data: communityData, isLoading: isCommunityLoading } =
    useMockCommunityAudienceDashboard(activeHandle);
  const { data: contentData, isLoading: isContentLoading } =
    useMockContentDashboard(activeHandle);

  const isLoading = isEngagementLoading || isCommunityLoading || isContentLoading;

  const engagementBreakdown = useMemo(
    () => buildEngagementBreakdownFromTabs(engagementData?.tabs),
    [engagementData?.tabs]
  );

  const topTagsData = useMemo(
    () => buildTopTagsData(communityData?.segments),
    [communityData?.segments]
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-6 h-6 text-red animate-spin" />
      </div>
    );
  }

  const engagementScore = Number(
    getKpiValue(contentData?.kpis, "avg_engagement_rate").toFixed(1)
  );
  const engagementMax = 10;
  const contentInsight = contentData?.tips?.[0]?.action;

  return (
    <div className="page-stack">
      <DataRoomPageIntro
        title="Engagement"
        subtitle="Track interaction quality and account resonance so you can improve conversion, retention, and repeat engagement."
      />

      <EngagementScoreCard
        score={engagementScore}
        max={engagementMax}
        contentInsight={contentInsight}
        engagementBreakdown={engagementBreakdown}
        topTagsData={topTagsData}
      />

      <EngagementValueSection handle={activeHandle} />
    </div>
  );
}
