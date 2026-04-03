"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { useTwitterAuth } from "@/lib/auth/context/auth-context";
import { useUser } from "@/lib/auth/context/user-context";
import { isAuthenticationErrorMessage } from "@/lib/auth-error";
import { normalizeXHandle } from "@/lib/x-handle";
import { CommunityScoreCard } from "./components/CommunityScoreCard";
import { FollowerProfiles } from "@/features/followers-analytics/components/profiles-tab";
import { PageHeader } from "@/components/ui/page-header";
import { buildCommunityQualityInsight } from "@/features/profile-reports/demo-state";

interface CommunityScoreData {
  score: number;
  max: number;
  sub_metrics: Record<
    string,
    { score: number; max: number; detail: string }
  >;
}

interface CommunitySummaryTotals {
  followersTotal: number;
  smartsTotal: number;
  kolsTotal: number;
  tradersTotal: number;
  verifiedTotal: number;
}

export default function CommunityPage() {
  const searchParams = useSearchParams();
  const { user, isLoading: isUserLoading, refreshUser } = useUser();
  const {
    user: twitterUser,
    isAuthenticated,
    isLoading: isAuthLoading,
    login,
  } = useTwitterAuth();
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const [isCommunityScoreLoading, setIsCommunityScoreLoading] = useState(false);
  const [hasRequestedSummary, setHasRequestedSummary] = useState(false);
  const [hasRequestedCommunityScore, setHasRequestedCommunityScore] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [communityScoreError, setCommunityScoreError] = useState<string | null>(null);
  const [communityScore, setCommunityScore] = useState<CommunityScoreData | null>(
    null
  );
  const [topRegions, setTopRegions] = useState<Record<string, number> | null>(
    null
  );
  const [categoryData, setCategoryData] = useState<Record<string, number> | null>(
    null
  );
  const [valueAccountsData, setValueAccountsData] = useState<
    Record<string, number> | null
  >(null);
  const [summaryTotals, setSummaryTotals] = useState<CommunitySummaryTotals | null>(
    null
  );

  const activeHandle =
    normalizeXHandle(searchParams.get("handle")) ||
    normalizeXHandle(user?.x_handle) ||
    normalizeXHandle(twitterUser?.username);

  const fetchSummary = useCallback(async () => {
    if (!activeHandle) {
      setSummaryError("We couldn't resolve an X handle for this page.");
      return;
    }

    setHasRequestedSummary(true);
    setIsSummaryLoading(true);
    setSummaryError(null);

    try {
      const token = await getClerkToken();
      if (!token) {
        setSummaryError("Authentication required to load community analytics.");
        return;
      }

      const response = await fetch(
        `/api/user/analytics/followers/${encodeURIComponent(activeHandle)}/summary`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        setSummaryError(
          errorData.error || `Failed to load community summary (HTTP ${response.status}).`
        );
        return;
      }

      const json = await response.json();
      const data = json?.data || json?.result;
      const followers = data?.followers;
      const regionalDist = followers?.regional_distribution;
      const followersTotal = followers?.total ?? 0;
      const kolsTotal = data?.kols?.total ?? 0;
      const tradersTotal = data?.traders?.total ?? 0;
      const verifiedTotal = data?.verified?.total ?? 0;
      const smartsTotal = data?.smarts?.total ?? 0;
      const categorySegments = data?.category_segments;

      if (regionalDist && typeof regionalDist === "object") {
        const regionTotals = Object.entries(regionalDist)
          .map(([name, region]: [string, unknown]) => {
            const total = (region as { total?: number })?.total ?? 0;
            return { name, total };
          })
          .filter((region) => region.total > 0)
          .sort((a, b) => b.total - a.total);

        const top3 = regionTotals.slice(0, 3);
        const rest = regionTotals.slice(3);
        const othersTotal =
          rest.length > 0 ? rest.reduce((sum, region) => sum + region.total, 0) : 0;

        const chartData: Record<string, number> = {};
        top3.forEach((region) => {
          chartData[region.name] = region.total;
        });
        if (regionTotals.length > 3 && othersTotal > 0) {
          chartData.Others = othersTotal;
        }
        setTopRegions(Object.keys(chartData).length > 0 ? chartData : null);
      } else {
        setTopRegions(null);
      }

      const kolsCategoryTotal = Number(categorySegments?.kol ?? 0);
      const tradersCategoryTotal = Number(categorySegments?.traders ?? 0);
      const vcCategoryTotal = Number(categorySegments?.vc ?? 0);
      const projectsCategoryTotal = Number(categorySegments?.project ?? 0);
      const explicitTaggedUniqueTotal = Number(
        categorySegments?.explicit_tagged_unique_total ?? 0
      );
      const othersTotal = Math.max(0, followersTotal - explicitTaggedUniqueTotal);
      const nextCategoryData: Record<string, number> = {};
      if (kolsCategoryTotal > 0) nextCategoryData.KOLs = kolsCategoryTotal;
      if (projectsCategoryTotal > 0) nextCategoryData.Projects = projectsCategoryTotal;
      if (tradersCategoryTotal > 0) nextCategoryData.Traders = tradersCategoryTotal;
      if (vcCategoryTotal > 0) nextCategoryData.VCs = vcCategoryTotal;
      if (othersTotal > 0) nextCategoryData.Others = othersTotal;
      setCategoryData(
        Object.keys(nextCategoryData).length > 0 ? nextCategoryData : null
      );

      const highValue = kolsTotal + verifiedTotal;
      const midValue = smartsTotal + tradersTotal;
      const lowValue = Math.max(
        0,
        followersTotal - kolsTotal - verifiedTotal - smartsTotal - tradersTotal
      );
      const nextValueAccountsData: Record<string, number> = {};
      if (highValue > 0) nextValueAccountsData["High Value"] = highValue;
      if (midValue > 0) nextValueAccountsData["Mid Value"] = midValue;
      if (lowValue > 0) nextValueAccountsData["Low Value"] = lowValue;
      setValueAccountsData(
        Object.keys(nextValueAccountsData).length > 0 ? nextValueAccountsData : null
      );

      setSummaryTotals({
        followersTotal,
        smartsTotal,
        kolsTotal,
        tradersTotal,
        verifiedTotal,
      });
    } catch (err) {
      setSummaryError(
        err instanceof Error ? err.message : "Failed to load community summary."
      );
      console.error("Error fetching summary:", err);
    } finally {
      setIsSummaryLoading(false);
    }
  }, [activeHandle]);

  const fetchCommunityScore = useCallback(async () => {
    if (!activeHandle) {
      setCommunityScoreError("We couldn't resolve an X handle for this page.");
      return;
    }

    setHasRequestedCommunityScore(true);
    setIsCommunityScoreLoading(true);
    setCommunityScoreError(null);

    try {
      const token = await getClerkToken();
      if (!token) {
        setCommunityScoreError("Authentication required to load community analytics.");
        return;
      }

      const response = await fetch(
        `/api/user/analytics/${encodeURIComponent(activeHandle)}/dope-score`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        setCommunityScoreError(
          errorData.error || `Failed to load community score (HTTP ${response.status}).`
        );
        return;
      }

      const json = await response.json();
      const result = json?.result;
      const pillars = result?.pillars;
      if (pillars?.community_strength) {
        const communityStrength = pillars.community_strength;
        setCommunityScore({
          score: communityStrength.score ?? 0,
          max: communityStrength.max ?? 10,
          sub_metrics: communityStrength.sub_metrics ?? {},
        });
      }
    } catch (err) {
      setCommunityScoreError(
        err instanceof Error ? err.message : "Failed to load community score."
      );
      console.error("Error fetching community score:", err);
    } finally {
      setIsCommunityScoreLoading(false);
    }
  }, [activeHandle]);

  useEffect(() => {
    setCommunityScore(null);
    setTopRegions(null);
    setCategoryData(null);
    setValueAccountsData(null);
    setSummaryTotals(null);
    setSummaryError(null);
    setCommunityScoreError(null);
    setHasRequestedSummary(false);
    setHasRequestedCommunityScore(false);
    setIsSummaryLoading(false);
    setIsCommunityScoreLoading(false);
  }, [activeHandle]);

  useEffect(() => {
    void fetchCommunityScore();
  }, [fetchCommunityScore]);

  useEffect(() => {
    void fetchSummary();
  }, [fetchSummary]);

  const engagementMetric = communityScore
    ? Object.values(communityScore.sub_metrics)?.[0]?.detail
    : undefined;

  const communityInsight = useMemo(() => {
    if (!communityScore || !summaryTotals) return null;

    return buildCommunityQualityInsight({
      score: communityScore.score,
      max: communityScore.max,
      followersTotal: summaryTotals.followersTotal,
      smartsTotal: summaryTotals.smartsTotal,
      kolsTotal: summaryTotals.kolsTotal,
      tradersTotal: summaryTotals.tradersTotal,
      verifiedTotal: summaryTotals.verifiedTotal,
      topRegions,
      categoryData,
      valueAccountsData,
      engagementMetric,
    });
  }, [
    categoryData,
    communityScore,
    engagementMetric,
    summaryTotals,
    topRegions,
    valueAccountsData,
  ]);

  const shouldShowCommunityScoreSkeleton =
    isUserLoading ||
    (Boolean(activeHandle) &&
      (!hasRequestedCommunityScore || (isCommunityScoreLoading && !communityScore)));

  const shouldShowSummarySkeleton =
    isUserLoading ||
    (Boolean(activeHandle) &&
      (!hasRequestedSummary || (isSummaryLoading && !summaryTotals)));

  const isBootstrapLoading = isUserLoading || isAuthLoading;
  const missingHandleMessage =
    !activeHandle && !isBootstrapLoading
      ? isAuthenticated
        ? "We couldn't resolve your connected X handle. Refresh your profile or open this page with ?handle=yourname."
        : "Sign in to load community analytics."
      : null;
  const pageError =
    !communityScore && !summaryTotals ? summaryError || communityScoreError : null;
  const recoveryMessage = missingHandleMessage || pageError;
  const shouldReauthenticate = isAuthenticationErrorMessage(recoveryMessage);
  const recoveryActionLabel = !isAuthenticated
    ? "Sign in"
    : shouldReauthenticate
      ? "Sign in again"
      : activeHandle
        ? "Retry"
        : "Refresh profile";

  const handleRecoveryAction = useCallback(async () => {
    if (!isAuthenticated || shouldReauthenticate) {
      login();
      return;
    }

    if (!activeHandle) {
      await refreshUser();
      return;
    }

    await Promise.all([fetchCommunityScore(), fetchSummary()]);
  }, [
    activeHandle,
    fetchCommunityScore,
    fetchSummary,
    isAuthenticated,
    login,
    refreshUser,
    shouldReauthenticate,
  ]);

  return (
    <div className="page-stack">
      <PageHeader
        title="Community Quality"
        description="Diagnose whether the current audience can compound growth, then route the next action to the pockets that matter most."
        size="md"
        action={<Badge variant="red">Flagship report</Badge>}
      />

      {recoveryMessage && !isBootstrapLoading ? (
        <section>
          <article className="surface-card rounded-2xl p-5">
            <p className="text-sm font-medium text-primary-text">
              Community analytics are unavailable right now.
            </p>
            <p className="mt-2 text-sm leading-snug text-secondary-text">
              {recoveryMessage}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button type="button" onClick={() => void handleRecoveryAction()}>
                {recoveryActionLabel}
              </Button>
            </div>
          </article>
        </section>
      ) : null}

      {!recoveryMessage && communityScore && communityInsight ? (
        <section className="surface-card-strong rounded-[30px] p-6 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="subtle">{communityInsight.scoreBand}</Badge>
            <Badge variant="green">{communityInsight.scoreDeltaLabel}</Badge>
            <Badge variant="blue">Live audience signal</Badge>
          </div>

          <div className="mt-8 grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_320px]">
            <div>
              <p className="text-sm text-secondary-text">North-star KPI</p>
              <p className="mt-3 text-6xl font-heading font-medium tracking-[-0.05em] text-primary-text sm:text-7xl">
                {communityScore.score.toFixed(1)}
                <span className="text-4xl text-secondary-text sm:text-5xl">/{communityScore.max}</span>
              </p>
              <p className="mt-4 max-w-2xl text-base leading-7 text-secondary-text">
                {communityInsight.summary}
              </p>
            </div>

            <div className="rounded-[28px] border border-subtle-border bg-primary-card/75 p-5">
              <p className="text-sm text-secondary-text">What changes the score next</p>
              <div className="mt-4 space-y-3">
                {communityInsight.blockers.map((blocker) => (
                  <div key={blocker} className="rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4">
                    <p className="text-sm leading-6 text-primary-text">{blocker}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <section className="space-y-4">
        {shouldShowCommunityScoreSkeleton ? (
          <article className="surface-card rounded-2xl p-5 animate-pulse">
            <div className="h-5 w-40 rounded bg-subtle-bg" />
            <div className="mt-5 h-12 w-28 rounded bg-subtle-bg" />
            <div className="mt-5 h-2.5 w-full rounded bg-subtle-bg" />
            <div className="mt-4 h-5 w-40 rounded bg-subtle-bg" />
          </article>
        ) : communityScore ? (
          <CommunityScoreCard
            score={communityScore.score}
            max={communityScore.max}
            engagementMetric={engagementMetric}
            topRegions={topRegions}
            categoryData={categoryData}
            valueAccountsData={valueAccountsData}
          />
        ) : null}

        {shouldShowSummarySkeleton ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((item) => (
              <article
                key={item}
                className="surface-card rounded-2xl p-5 min-h-[150px] h-full animate-pulse"
              >
                <div className="h-4 w-28 rounded bg-subtle-bg" />
                <div className="mt-3 h-10 w-24 rounded bg-subtle-bg" />
                <div className="mt-6 h-4 w-5/6 rounded bg-subtle-bg" />
              </article>
            ))}
          </div>
        ) : communityInsight ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {communityInsight.kpis.map((card) => (
              <article
                key={card.id}
                className="surface-card rounded-2xl p-5 min-h-[160px] h-full"
              >
                <p className="text-sm text-secondary-text">{card.label}</p>
                <p className="mt-2 text-3xl leading-none font-heading font-medium text-primary-text tabular-nums">
                  {card.value}
                </p>
                <p className="mt-4 text-sm leading-snug text-tertiary-text">
                  {card.helperText}
                </p>
              </article>
            ))}
          </div>
        ) : null}
      </section>

      {communityInsight ? (
        <section className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_360px]">
          <div className="section-surface">
            <div className="section-heading">
              <h2 className="section-title">Next actions</h2>
              <p className="section-subtitle">
                Direct moves the agent can take to strengthen the current audience mix.
              </p>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {communityInsight.recommendedActions.map((action) => (
                <article key={action.id} className="rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4">
                  <Badge variant={action.status === "ready" ? "red" : "yellow"}>
                    {action.status === "ready" ? "Do next" : "Setup"}
                  </Badge>
                  <h3 className="mt-4 text-lg font-heading font-medium text-primary-text">
                    {action.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-secondary-text">
                    {action.description}
                  </p>
                  <p className="mt-4 text-sm font-medium text-primary-text">{action.impactLabel}</p>
                  <Button asChild className="mt-5 w-full" variant="outline">
                    <a href={action.ctaHref}>{action.ctaLabel}</a>
                  </Button>
                </article>
              ))}
            </div>
          </div>

          <aside className="section-surface">
            <div className="section-heading">
              <h2 className="section-title">Agent activity</h2>
              <p className="section-subtitle">
                The work behind the next community-score move.
              </p>
            </div>

            <div className="mt-4 space-y-3">
              {communityInsight.activity.map((item) => (
                <article key={item.id} className="rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <Badge variant="subtle">{item.statusLabel}</Badge>
                    <span className="text-xs text-tertiary-text">{item.timeLabel}</span>
                  </div>
                  <h3 className="mt-4 text-base font-heading font-medium text-primary-text">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-secondary-text">{item.detail}</p>
                  <p className="mt-3 text-sm font-medium text-primary-text">{item.impact}</p>
                </article>
              ))}
            </div>
          </aside>
        </section>
      ) : null}

      {isUserLoading ? (
        <section className="space-y-4">
          <div className="h-8 w-56 rounded bg-subtle-bg animate-pulse" />
          <div className="h-8 w-[420px] max-w-full rounded-full bg-subtle-bg animate-pulse" />
          <div className="surface-card rounded-2xl p-4">
            <div className="space-y-3">
              <div className="h-6 w-full rounded bg-subtle-bg animate-pulse" />
              <div className="h-12 w-full rounded bg-subtle-bg animate-pulse" />
              <div className="h-12 w-full rounded bg-subtle-bg animate-pulse" />
              <div className="h-12 w-full rounded bg-subtle-bg animate-pulse" />
            </div>
          </div>
        </section>
      ) : activeHandle ? (
        <section>
          <FollowerProfiles variant="community" activeHandle={activeHandle} />
        </section>
      ) : null}
    </div>
  );
}
