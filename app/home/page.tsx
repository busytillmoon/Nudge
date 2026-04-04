"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { ArrowUpRight, Loader2, Plus, Trophy, Users } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader, PageHeaderIconChip } from "@/components/ui/page-header";
import {
  PageBody,
  PageSection,
  PageTableArea,
  PageViewport,
} from "@/components/ui/page-shell";
import { useBrandsInfiniteQuery } from "@/features/studio/api";
import type { ProjectWithStats } from "@/features/studio/types";
import { cn } from "@/lib/utils";

const HOSTS_PER_PAGE = 12;
const NEW_PROJECT_ONBOARDING_URL =
  "/onboarding?mode=new-project&flow=brand&origin=%2Fhome";

function formatUsd(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatPercent(value: number) {
  return `${value.toFixed(1)}%`;
}

function getProjectInitials(handle: string) {
  return handle.slice(0, 2).toUpperCase();
}

function getSegmentLabel(host: ProjectWithStats) {
  const followersCount = host.profile?.followers_count ?? 0;

  if (followersCount >= 7_500) return "Web3 growth teams";
  if (followersCount >= 3_000) return "Established communities";
  if (followersCount >= 1_000) return "Community-led brands";
  if (host.total_campaigns >= 4) return "Campaign-ready teams";
  return "Early-stage projects";
}

function getAudienceReach(host: ProjectWithStats) {
  const followersCount = host.profile?.followers_count;
  if (!followersCount || followersCount <= 0) return null;

  const reach = (host.total_participants / followersCount) * 100;
  return formatPercent(Math.min(Math.max(reach, 0.1), 99.9));
}

function getSegmentPills(host: ProjectWithStats) {
  const pills = [getSegmentLabel(host)];
  const followersCount = host.profile?.followers_count ?? 0;
  const audienceReach = getAudienceReach(host);

  if (followersCount >= 5_000) {
    pills.push("Scaled audience");
  } else if (followersCount >= 1_000) {
    pills.push("Growing audience");
  } else {
    pills.push("Niche audience");
  }

  if ((host.total_participants || 0) >= 200) {
    pills.push("High-response community");
  } else if (audienceReach) {
    pills.push("Steady participation");
  } else {
    pills.push("Early traction");
  }

  return pills;
}

function getRewardSnapshot(host: ProjectWithStats) {
  const distributed = Math.max(host.total_rewards_distributed_usd, 0);
  const averageRewardPerCampaign =
    host.total_campaigns > 0 ? distributed / host.total_campaigns : distributed;
  const budgetLeft = Math.max(
    1_000,
    Math.round(Math.max(averageRewardPerCampaign, 0) / 100) * 100,
  );
  const rewardTarget = distributed + budgetLeft;
  const remaining = Math.max(rewardTarget - distributed, 0);
  const isLowRemaining =
    rewardTarget > 0 && remaining / rewardTarget < 0.2;

  return {
    distributed,
    rewardTarget,
    budgetLeft,
    isLowRemaining,
  };
}

function stableHash(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 33 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function formatUrgencyHoursRemaining(totalHours: number): string {
  if (totalHours < 24) {
    return `${totalHours}h remaining`;
  }
  const days = Math.floor(totalHours / 24);
  const rest = totalHours % 24;
  if (rest === 0) {
    return `${days}d remaining`;
  }
  return `${days}d ${rest}h remaining`;
}

/** Display-only urgency window; stable per host. Shorter when the modeled pool is almost gone. */
function getUrgencyRemainingLabel(
  host: ProjectWithStats,
  rewardSnapshot: { isLowRemaining: boolean },
): string {
  const hash = stableHash(
    `${host.project_handle}:${host.total_campaigns}:${host.total_participants}`,
  );
  const hours = rewardSnapshot.isLowRemaining
    ? 6 + (hash % 19)
    : 30 + (hash % 67);
  return formatUrgencyHoursRemaining(hours);
}

/** Modeled outreach pool for the card footer line (participants vs addressable slice). */
function getPeopleContactedLine(host: ProjectWithStats): {
  contacted: number;
  target: number;
} {
  const followers = host.profile?.followers_count ?? 0;
  const target =
    followers > 0
      ? Math.min(Math.max(followers, 200), 99_999)
      : Math.max(450, host.total_participants * 2 || 450);
  const contacted = Math.min(host.total_participants, target);
  return { contacted, target };
}

export default function HomePage() {
  const router = useRouter();
  const observerTarget = useRef<HTMLDivElement>(null);
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useBrandsInfiniteQuery({
      limit: HOSTS_PER_PAGE,
      sortBy: "total_campaigns",
      sortOrder: "desc",
    });

  const hosts = useMemo(() => {
    const allHosts = data?.pages.flatMap((page) => page.projects) ?? [];
    const seen = new Set<string>();

    return allHosts.filter((host) => {
      const key = host.project_handle.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [data]);

  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [entry] = entries;

      if (entry?.isIntersecting && hasNextPage && !isFetchingNextPage) {
        void fetchNextPage();
      }
    },
    [fetchNextPage, hasNextPage, isFetchingNextPage],
  );

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const element = observerTarget.current;
    if (!element || !hasNextPage) return;

    const observer = new IntersectionObserver(handleObserver, {
      root: null,
      rootMargin: "20px",
      threshold: 0.1,
    });

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [handleObserver, hasNextPage]);

  return (
    <PageViewport className="table-region-fill">
      <PageSection className="section-heading">
        <PageHeader
          title={
            <span className="flex items-center gap-2.5">
              <PageHeaderIconChip
                iconSrc="/icons/building.2.fill.svg"
                className="bg-muted text-red"
              />
              Reach Out to Your Customers
            </span>
          }
          description="List of projects that have hosted ambassador outreach campaign"
          size="md"
          titleClassName="text-[28px] leading-[1.08] tracking-normal"
          className="mb-0"
          action={
            <Button
              type="button"
              size="sm"
              className="gap-1.5 rounded-full"
              onClick={() => {
                router.push(NEW_PROJECT_ONBOARDING_URL);
              }}
            >
              <Plus className="h-4 w-4" />
              <span>List your project</span>
            </Button>
          }
        />
      </PageSection>

      <PageBody className="gap-0">
        <PageTableArea className="mt-6 overflow-visible pb-4">
          {isLoading && hosts.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 py-12 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-secondary-text" />
              <p className="text-lg text-secondary-text">Loading campaign hosts...</p>
            </div>
          ) : hosts.length > 0 ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {hosts.map((host) => {
                  const handleDisplay = `@${host.project_handle}`;
                  const displayName = host.profile?.name?.trim()
                    ? host.profile.name.trim()
                    : null;
                  const titleForAlt = displayName ?? handleDisplay;
                  const profileImageUrl = host.profile?.profile_image_url;
                  const segmentPills = getSegmentPills(host);
                  const visibleSegmentPills = segmentPills.slice(0, 2);
                  const hiddenSegmentCount = Math.max(segmentPills.length - 2, 0);
                  const rewardSnapshot = getRewardSnapshot(host);
                  const urgencyLabel = getUrgencyRemainingLabel(host, rewardSnapshot);
                  const { contacted: peopleContacted, target: peopleTarget } =
                    getPeopleContactedLine(host);
                  const summaryText =
                    host.profile?.bio?.trim() || "No project summary available yet.";
                  const rewardProgressPct =
                    rewardSnapshot.rewardTarget > 0
                      ? Math.min(
                          100,
                          (rewardSnapshot.distributed / rewardSnapshot.rewardTarget) * 100,
                        )
                      : 0;

                  return (
                    <Link
                      key={host.project_handle}
                      href={`/project/${encodeURIComponent(host.project_handle)}`}
                      className="group flex h-full flex-col overflow-hidden rounded-[24px] border border-card-border/70 bg-white px-5 py-5 shadow-[0_14px_36px_rgba(15,23,42,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-border hover:shadow-[0_22px_44px_rgba(15,23,42,0.12)] dark:border-[rgba(146,164,187,0.14)] dark:bg-[rgba(20,22,26,0.92)] dark:hover:shadow-[0_20px_40px_rgba(0,0,0,0.3)] sm:px-6 sm:py-6"
                    >
                      <div className="flex h-full min-h-0 flex-col gap-5">
                        <div className="flex items-start gap-3">
                          {profileImageUrl ? (
                            <img
                              src={profileImageUrl}
                              alt={`${titleForAlt} profile image`}
                              className="h-12 w-12 shrink-0 rounded-xl border border-black/10 object-cover dark:border-white/10"
                              loading="lazy"
                            />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-black/10 bg-secondary-bg text-xs font-semibold leading-none text-primary-text dark:border-white/10 dark:bg-[#171c23]">
                              {getProjectInitials(host.project_handle)}
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="mb-1.5 flex justify-end">
                              <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-red/20 bg-red-bg px-2.5 py-1 text-[13px] font-semibold tabular-nums leading-none text-red dark:border-red/30 dark:text-red">
                                {urgencyLabel}
                              </span>
                            </div>
                            <h2 className="truncate text-lg font-semibold leading-tight tracking-normal text-primary-text">
                              {displayName ?? handleDisplay}
                            </h2>
                            {displayName ? (
                              <p className="mt-0.5 truncate text-sm font-normal leading-snug text-secondary-text">
                                {handleDisplay}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        <p className="line-clamp-1 text-[13px] leading-snug text-secondary-text">
                          {summaryText}
                        </p>

                        <div className="flex min-w-0 flex-nowrap items-center gap-2 overflow-hidden">
                          <Badge
                            variant="red"
                            className="shrink-0 px-4 py-[9px] text-[13px]"
                          >
                            Project
                          </Badge>
                          {visibleSegmentPills.map((pill) => (
                            <span
                              key={pill}
                              className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-full bg-blue-bg px-3 py-1 text-[12px] font-medium text-blue dark:bg-blue-500/15 dark:text-blue-400"
                            >
                              {pill}
                            </span>
                          ))}
                          {hiddenSegmentCount > 0 ? (
                            <span className="inline-flex shrink-0 items-center rounded-full border border-subtle-border bg-secondary-bg px-3 py-1 text-[12px] font-medium text-secondary-text">
                              +{hiddenSegmentCount}
                            </span>
                          ) : null}
                        </div>

                        <div className="rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4 dark:bg-secondary-bg/40">
                          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-tertiary-text">
                            Rewards distributed
                          </p>
                          <div className="mt-3 flex flex-wrap items-baseline gap-x-1">
                            <span
                              className={cn(
                                "font-heading text-[1.75rem] font-medium leading-none tracking-[-0.03em]",
                                rewardSnapshot.isLowRemaining
                                  ? "text-red"
                                  : "text-primary-text",
                              )}
                            >
                              {formatUsd(rewardSnapshot.distributed)}
                            </span>
                            <span
                              className={cn(
                                "text-base font-normal leading-none text-secondary-text",
                                rewardSnapshot.isLowRemaining ? "text-red" : undefined,
                              )}
                            >
                              {" "}
                              / {formatUsd(rewardSnapshot.rewardTarget)}
                            </span>
                          </div>
                          <div
                            className="mt-3 w-full overflow-hidden rounded-full bg-primary-text/10 dark:bg-white/15"
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.round(rewardProgressPct)}
                          >
                            <div
                              className="h-[3px] rounded-full bg-primary-text transition-[width] duration-300 dark:bg-white"
                              style={{ width: `${rewardProgressPct}%` }}
                            />
                          </div>
                          <p className="mt-3 text-sm text-secondary-text">
                            {peopleContacted.toLocaleString()} of{" "}
                            {peopleTarget.toLocaleString()} people contacted
                          </p>
                        </div>

                        <div className="mt-auto flex items-center justify-between gap-4 border-t border-subtle-border pt-4">
                          <span className="flex items-center gap-2 text-[13px] font-medium text-primary-text">
                            <Users className="h-[15px] w-[15px] shrink-0 text-secondary-text" />
                            {host.total_participants.toLocaleString()} participants
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary-text opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-0.5 group-hover:opacity-100 group-focus-within:translate-x-0.5 group-focus-within:opacity-100">
                            Open ICP coverage
                            <ArrowUpRight className="h-[15px] w-[15px] shrink-0" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {hasNextPage ? (
                <div
                  ref={observerTarget}
                  className="flex items-center justify-center py-4"
                >
                  {isFetchingNextPage ? (
                    <Loader2 className="h-6 w-6 animate-spin text-primary-text" />
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="py-12 text-center">
              <Trophy className="mx-auto mb-4 h-16 w-16 text-light-tertiary" />
              <h2 className="mb-2 text-lg font-semibold text-light-tertiary">
                No campaign hosts found
              </h2>
              <p className="text-muted-foreground">
                Once hosts are available from the campaign host API, they will appear here.
              </p>
            </div>
          )}
        </PageTableArea>
      </PageBody>
    </PageViewport>
  );
}
