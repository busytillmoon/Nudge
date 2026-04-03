"use client";

import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { useHeader } from "@/contexts/HeaderContext";
import { DopamynSettings } from "@/features/settings/components/DopamynSettings";
import apiClient from "@/lib/api";
import { Loader2, Target, Users, Link2, Network, Rocket } from "@/components/icons";
import { useUser } from "@/lib/auth/context/user-context";
import { useUser as useClerkUser } from "@clerk/nextjs";
import { ForYouPageHeader } from "./components/ForYouPageHeader";
import { ScoreCard } from "./components/ScoreCard";
import { GrowthSection, type SuggestedAccount } from "./components/GrowthSection";
import {
  useCompetitors,
} from "@/features/competitors/api";
import { AddCompetitorDialog } from "@/features/competitors/components/AddCompetitorDialog";
import { useAudiencesList } from "@/features/audiences/api";
import { getQuests } from "@/features/campaign/api";
import { normalizeHandle } from "@/features/competitors/utils";

interface UserInfoData {
  curated_data?: {
    individual_role?: string;
    token_symbol?: string;
    token_status?: string;
    token_chain?: string;
    flow_type?: "brand" | "individual";
    score?: number;
    country_code?: string;
  };
  engagement_summary?: {
    followers_count?: number;
    smart_followers_count?: number;
  };
}

export function ForYouClient() {
  const { setBreadcrumbOverride } = useHeader();
  const { user: authUser } = useUser();
  const { user: clerkUser } = useClerkUser();
  const [userInfo, setUserInfo] = useState<UserInfoData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showAddCompetitorDialog, setShowAddCompetitorDialog] = useState(false);
  const [campaignCount, setCampaignCount] = useState<number | null>(null);

  const { data: competitorsData } = useCompetitors();
  const { data: audiencesListData } = useAudiencesList();
  const normalizedUserHandle = normalizeHandle(authUser?.x_handle);

  const userCompetitors = useMemo(
    () =>
      (competitorsData?.competitors ?? []).filter(
        (competitor) => normalizeHandle(competitor.handle) !== normalizedUserHandle
      ),
    [competitorsData?.competitors, normalizedUserHandle]
  );
  const competitiveAccountsForSection: SuggestedAccount[] = useMemo(() => {
    return userCompetitors.map((c) => ({
      handle: c.handle.replace(/^@/, ""),
      profileImage: c.profile_image_url,
    }));
  }, [userCompetitors]);

  const hasCompetitors = userCompetitors.length > 0;
  const competitorCount = userCompetitors.length;
  const audienceListsCount = audiencesListData?.audiences?.length ?? 0;
  const hasAudienceLists = audienceListsCount > 0;

  const nonXConnectedCount = useMemo(() => {
    if (!clerkUser?.externalAccounts?.length) return 0;
    return clerkUser.externalAccounts.filter((account) => {
      const provider = account.provider?.toLowerCase() ?? "";
      const isVerified = account.verification?.status === "verified";
      const isX = provider === "twitter" || provider === "custom_x" || provider === "x";
      return isVerified && !isX;
    }).length;
  }, [clerkUser?.externalAccounts]);
  const hasLinkedAdditionalSocial = nonXConnectedCount > 0;

  useEffect(() => {
    setBreadcrumbOverride([{ label: "For You" }]);
    return () => setBreadcrumbOverride(null);
  }, [setBreadcrumbOverride]);

  useEffect(() => {
    const fetchUserInfo = async () => {
      try {
        const res = await apiClient.get("/user-info");
        if (res.data?.success) {
          setUserInfo(res.data.data);
        }
      } catch (error) {
        console.error("Failed to fetch user info:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchUserInfo();
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const fetchCampaignCount = async () => {
      if (!authUser?.x_handle) {
        setCampaignCount(0);
        return;
      }

      try {
        const result = await getQuests({
          creator: authUser.x_handle,
          start: 0,
          limit: 1,
        });
        if (!isCancelled) {
          setCampaignCount(result.total ?? result.quests.length ?? 0);
        }
      } catch (error) {
        if (!isCancelled) {
          setCampaignCount(0);
        }
        console.error("Failed to fetch campaign count:", error);
      }
    };

    fetchCampaignCount();
    return () => {
      isCancelled = true;
    };
  }, [authUser?.x_handle]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-6 h-6 text-red animate-spin" />
      </div>
    );
  }

  const curatedData = userInfo?.curated_data;
  const engagement = userInfo?.engagement_summary;
  const individualRole = curatedData?.individual_role;

  const hasCampaigns = (campaignCount ?? 0) > 0;

  const setupCards = [
    {
      id: "competitive",
      title: "Competitive accounts",
      isDone: hasCompetitors,
      props: {
        title: "Competitive accounts",
        icon: <Target className="w-4 h-4" />,
        emptyStateText: hasCompetitors
          ? `${competitorCount} competitor${competitorCount !== 1 ? "s" : ""} added`
          : "No competitors added yet",
        description:
          "Add a few accounts you think are similar to you and identify",
        bullets: ["Audience overlap", "Positioning gaps", "Growth opportunities"],
        suggestedAccounts: competitiveAccountsForSection,
        ctaLabel: hasCompetitors ? "Manage competitors" : "Add competitor",
        ctaHref: "/competitors/performance",
        ctaOnClick: hasCompetitors ? undefined : () => setShowAddCompetitorDialog(true),
        displayMode: hasCompetitors ? ("inline" as const) : ("list" as const),
        totalCount: hasCompetitors ? competitorCount : undefined,
        emptyStateRightText: "No competitors added yet. Add competitors to start benchmarking.",
      },
    },
    {
      id: "network",
      title: "Network",
      isDone: hasAudienceLists,
      props: {
        title: "Network",
        icon: <Network className="w-4 h-4" />,
        emptyStateText: hasAudienceLists
          ? `${audienceListsCount} list${audienceListsCount !== 1 ? "s" : ""} created`
          : "Structure Your Audience",
        description:
          "Right now your followers are unorganized. Creating lists lets you identify whales, smart followers, and strategic targets.",
        bullets: ["Whales", "Smart followers", "Strategic targets"],
        suggestedAccounts: [],
        ctaLabel: hasAudienceLists ? "Manage lists" : "Create your first list",
        ctaHref: "/data-room/follower-analytics",
        emptyStateRightText: "Create lists to identify whales and targets",
      },
    },
    {
      id: "strategy",
      title: "Strategy",
      isDone: hasCampaigns,
      props: {
        title: "Strategy",
        icon: <Rocket className="w-4 h-4" />,
        emptyStateText: hasCampaigns
          ? `${campaignCount ?? 0} campaign${(campaignCount ?? 0) !== 1 ? "s" : ""} created`
          : "Build Targeted Influence",
        description:
          "Your Dope Score improves faster with focused campaigns. Running your first campaign activates dormant segments and increases momentum velocity.",
        bullets: ["Focused campaigns", "Dormant segments", "Momentum velocity"],
        suggestedAccounts: [],
        ctaLabel: hasCampaigns ? "Manage campaigns" : "Launch your first campaign",
        ctaHref: hasCampaigns ? "/studio/campaigns/my-campaigns" : "/studio/campaigns/strategies",
        emptyStateRightText: "Run campaigns to activate dormant segments",
      },
    },
    {
      id: "socials",
      title: "Audience analysis",
      isDone: hasLinkedAdditionalSocial,
      props: {
        title: "Audience analysis",
        icon: <Users className="w-4 h-4" />,
        emptyStateText: hasLinkedAdditionalSocial
          ? `${nonXConnectedCount} additional platform${nonXConnectedCount !== 1 ? "s" : ""} linked`
          : "Connect your social accounts",
        description:
          "Link 𝕏 and other platforms to unlock deeper audience insights. Or browse Web3 communities to grow your reach.",
        bullets: ["Cross-platform insights", "Community discovery", "Audience analytics"],
        suggestedAccounts: [],
        ctaLabel: hasLinkedAdditionalSocial ? "Manage socials" : "Link Socials",
        ctaHref: "/for-you",
        ctaOnClick: () => setShowSettings(true),
        emptyStateRightText: "Link 𝕏 and other platforms in Settings",
        ctaIcon: <Link2 className="w-3.5 h-3.5 mr-1" />,
      },
    },
  ];

  const totalCards = setupCards.length;
  const completedCards = setupCards.filter((card) => card.isDone).length;
  const completedSetupCards = setupCards.filter((card) => card.isDone);
  const actionableSetupCards = setupCards.filter((card) => !card.isDone);
  const nextActionCardId = actionableSetupCards[0]?.id ?? null;
  const orderedSetupCards = [
    ...actionableSetupCards.filter((card) => card.id === nextActionCardId),
    ...actionableSetupCards.filter((card) => card.id !== nextActionCardId),
    ...completedSetupCards,
  ];

  return (
    <>
      <div className="space-y-8 pt-0">
        <ForYouPageHeader
          individualRole={individualRole}
          tokenStatus={curatedData?.token_status}
          tokenSymbol={curatedData?.token_symbol}
          followersCount={engagement?.followers_count}
          smartFollowersCount={engagement?.smart_followers_count}
          countryCode={curatedData?.country_code}
          onEditProfile={() => setShowSettings(true)}
        />

        {/* Dope Score */}
        <ScoreCard
          score={curatedData?.score}
        />

        {/* Growth Snapshot */}
        <section className="space-y-4 pt-1">
          <div className="section-heading">
            <h2 className="section-title">Growth Snapshot</h2>
            <p className="section-subtitle body-readable">
              Complete each step to unlock reports, lists, and campaigns.
            </p>
          </div>

          <div className="space-y-5">
            {/* Progress header */}
            <div className="rounded-2xl border border-subtle-border bg-primary-card p-3.5 shadow-[var(--shadow-xs)] sm:p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-3">
                  <span className="text-2xl font-heading font-semibold tabular-nums text-primary-text">{completedCards}/{totalCards}</span>
                  <span className="text-sm text-secondary-text">steps completed</span>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  {setupCards.map((card) => {
                    const isActive = card.id === nextActionCardId && !card.isDone;
                    return (
                      <span
                        key={card.id}
                        className={cn(
                          "inline-flex items-center rounded-full border px-2.5 py-1 text-xs",
                          card.isDone
                            ? "border-green/20 bg-green/[0.08] text-green"
                            : isActive
                              ? "border-red/20 bg-red/[0.08] text-red animate-shimmer"
                              : "border-subtle-border bg-secondary-bg text-tertiary-text"
                        )}
                      >
                        {isActive && (
                          <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-red animate-pulse" />
                        )}
                        {card.title}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary-bg">
                <div
                  className="h-full rounded-full bg-red transition-all duration-500"
                  style={{
                    width: `${completedCards === 0 ? 0 : (completedCards / totalCards) * 100}%`,
                  }}
                />
              </div>
            </div>

            {/* Cards */}
            <div className="space-y-3">
              {orderedSetupCards.map((card) => {
                const status = card.isDone
                  ? "done"
                  : card.id === nextActionCardId
                    ? "active"
                    : "pending";

                return (
                  <GrowthSection
                    key={card.id}
                    {...card.props}
                    status={status}
                    featured={status === "active"}
                  />
                );
              })}

              {actionableSetupCards.length === 0 && (
                <div className="rounded-2xl border border-green/20 bg-green/5 p-5 text-center">
                  <p className="text-sm font-medium text-green">All setup actions are complete — your profile is fully optimized.</p>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {showSettings && (
        <DopamynSettings
          mode="overlay"
          defaultTab="profile"
          onClose={() => setShowSettings(false)}
        />
      )}

      <AddCompetitorDialog
        open={showAddCompetitorDialog}
        onOpenChange={setShowAddCompetitorDialog}
        watchlistShortId={competitorsData?.short_id ?? null}
      />
    </>
  );
}
