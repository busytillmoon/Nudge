"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ArrowUpRight, Loader2, Plus, Trophy, Users } from "@/components/icons";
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

/**
 * Curated Web3 host list shown first on /home for the demo. These are prepended
 * to whatever the live brands API returns so judges always see recognizable
 * projects with realistic metrics above any partially-populated entries.
 */
const DEMO_HOSTS: ProjectWithStats[] = [
  {
    project_handle: "Uniswap",
    total_campaigns: 9,
    total_participants: 2_480,
    total_rewards_distributed_usd: 18_400,
    profile: {
      handle: "Uniswap",
      name: "Uniswap",
      bio: "The largest decentralized trading protocol. Swap, earn, and build on the leading DEX on Ethereum and beyond.",
      profile_image_url: "https://unavatar.io/twitter/Uniswap",
      followers_count: 1_320_000,
      is_verified: true,
    },
  },
  {
    project_handle: "aave",
    total_campaigns: 7,
    total_participants: 1_812,
    total_rewards_distributed_usd: 14_200,
    profile: {
      handle: "aave",
      name: "Aave",
      bio: "The open-source liquidity protocol where users can participate as suppliers, borrowers, or liquidators.",
      profile_image_url: "https://unavatar.io/twitter/aave",
      followers_count: 585_000,
      is_verified: true,
    },
  },
  {
    project_handle: "arbitrum",
    total_campaigns: 6,
    total_participants: 3_105,
    total_rewards_distributed_usd: 22_800,
    profile: {
      handle: "arbitrum",
      name: "Arbitrum",
      bio: "The fastest, most vibrant, and most secure Ethereum Layer 2. Home to top DeFi, NFT, and gaming dApps.",
      profile_image_url: "https://unavatar.io/twitter/arbitrum",
      followers_count: 920_000,
      is_verified: true,
    },
  },
  {
    project_handle: "Optimism",
    total_campaigns: 5,
    total_participants: 2_640,
    total_rewards_distributed_usd: 16_500,
    profile: {
      handle: "Optimism",
      name: "Optimism",
      bio: "Ethereum, scaled. Building the Superchain — a network of OP Stack chains sharing security, communication, and a common development stack.",
      profile_image_url: "https://unavatar.io/twitter/Optimism",
      followers_count: 760_000,
      is_verified: true,
    },
  },
  {
    project_handle: "base",
    total_campaigns: 8,
    total_participants: 4_120,
    total_rewards_distributed_usd: 28_300,
    profile: {
      handle: "base",
      name: "Base",
      bio: "Base is a secure, low-cost, builder-friendly Ethereum L2 built to bring the next billion users onchain.",
      profile_image_url: "https://unavatar.io/twitter/base",
      followers_count: 1_050_000,
      is_verified: true,
    },
  },
  {
    project_handle: "LidoFinance",
    total_campaigns: 4,
    total_participants: 980,
    total_rewards_distributed_usd: 9_200,
    profile: {
      handle: "LidoFinance",
      name: "Lido",
      bio: "Liquid staking for digital tokens. Lido lets users stake their assets while keeping them liquid through stTokens.",
      profile_image_url: "https://unavatar.io/twitter/LidoFinance",
      followers_count: 468_000,
      is_verified: true,
    },
  },
  {
    project_handle: "eigenlayer",
    total_campaigns: 5,
    total_participants: 1_540,
    total_rewards_distributed_usd: 12_700,
    profile: {
      handle: "eigenlayer",
      name: "EigenLayer",
      bio: "The restaking collective. Securing the decentralized future via programmable trust across Ethereum and beyond.",
      profile_image_url: "https://unavatar.io/twitter/eigenlayer",
      followers_count: 412_000,
      is_verified: true,
    },
  },
  {
    project_handle: "JupiterExchange",
    total_campaigns: 6,
    total_participants: 3_860,
    total_rewards_distributed_usd: 19_100,
    profile: {
      handle: "JupiterExchange",
      name: "Jupiter",
      bio: "The best swap aggregator and liquidity infrastructure on Solana. Trade any token with the best price, for everyone.",
      profile_image_url: "https://unavatar.io/twitter/JupiterExchange",
      followers_count: 688_000,
      is_verified: true,
    },
  },
  {
    project_handle: "ethena_labs",
    total_campaigns: 4,
    total_participants: 1_220,
    total_rewards_distributed_usd: 11_400,
    profile: {
      handle: "ethena_labs",
      name: "Ethena",
      bio: "The internet bond and a crypto-native synthetic dollar, USDe. Delivering a truly crypto-native yield for the masses.",
      profile_image_url: "https://unavatar.io/twitter/ethena_labs",
      followers_count: 395_000,
      is_verified: true,
    },
  },
];

/**
 * Curated pill sets per demo host handle so the grid reads with variety
 * instead of every card falling into the same "Web3 growth teams / Scaled
 * audience / High-response community" bucket from the stats-driven logic.
 * Keys are lowercased project handles.
 */
const DEMO_HOST_PILLS: Record<string, string[]> = {
  uniswap: ["DeFi bluechips", "Liquidity providers", "High-intent traders"],
  aave: ["DeFi power users", "Yield strategists", "Multi-chain depositors"],
  arbitrum: ["L2 native builders", "Arbitrum degens", "Cross-chain bridgers"],
  optimism: ["Superchain communities", "OP stack teams", "Retroactive backers"],
  base: ["Onchain consumer apps", "Creator economy", "New wallet cohort"],
  lidofinance: ["Liquid staking", "ETH holders", "Long-horizon stakers"],
  eigenlayer: ["Restaking pioneers", "AVS operators", "Security researchers"],
  jupiterexchange: ["Solana power users", "Perp traders", "Mobile-first audience"],
  ethena_labs: ["Synthetic dollar users", "Delta-neutral yield", "Stablecoin natives"],
};

const SEGMENT_PILL_CLASS = "segment-pill";

/** Matches Tailwind `gap-2` for width math in the row below. */
const SEGMENT_PILL_ROW_GAP_PX = 8;

function HostSegmentPillsRow({ pills }: { pills: string[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const pillsRef = useRef(pills);
  pillsRef.current = pills;
  const [visibleCount, setVisibleCount] = useState(() => pills.length);

  const pillsSignature = pills.join("\u0001");

  const recompute = useCallback(() => {
    const list = pillsRef.current;
    const wrap = wrapRef.current;
    const measure = measureRef.current;
    if (!wrap || !measure || list.length === 0) {
      setVisibleCount(list.length);
      return;
    }

    const pillEls = measure.querySelectorAll<HTMLElement>("[data-pill-label]");
    const widths = [...pillEls].map((el) => el.getBoundingClientRect().width);

    if (
      pillEls.length !== list.length ||
      widths.length !== list.length ||
      widths.every((w) => !Number.isFinite(w) || w < 1)
    ) {
      setVisibleCount(Math.min(2, list.length));
      return;
    }

    const avail = wrap.clientWidth;
    if (avail < 4) {
      setVisibleCount(Math.min(2, list.length));
      return;
    }

    const gap = SEGMENT_PILL_ROW_GAP_PX;

    const measurePlusWidth = (hidden: number) => {
      const span = document.createElement("span");
      span.setAttribute("class", SEGMENT_PILL_CLASS);
      span.textContent = `+${hidden}`;
      measure.appendChild(span);
      const w = span.getBoundingClientRect().width;
      measure.removeChild(span);
      return w;
    };

    let bestK = 0;
    for (let k = list.length; k >= 0; k -= 1) {
      let total = 0;
      for (let i = 0; i < k; i += 1) {
        total += widths[i] ?? 0;
        if (i > 0) total += gap;
      }
      const hidden = list.length - k;
      if (hidden > 0) {
        total += gap + measurePlusWidth(hidden);
      }
      if (total <= avail + 1) {
        bestK = k;
        break;
      }
    }

    setVisibleCount(bestK);
  }, []);

  useLayoutEffect(() => {
    recompute();
    const wrap = wrapRef.current;
    if (!wrap || typeof ResizeObserver === "undefined") return;

    const ro = new ResizeObserver(() => {
      recompute();
    });
    ro.observe(wrap);
    return () => {
      ro.disconnect();
    };
  }, [pillsSignature, recompute]);

  const hiddenCount = pills.length - visibleCount;

  return (
    <div ref={wrapRef} className="relative min-w-0 w-full">
      <div
        ref={measureRef}
        className="pointer-events-none absolute left-0 top-0 -z-10 flex w-max gap-2 opacity-0 select-none"
        aria-hidden
      >
        {pills.map((pill, index) => (
          <span key={`${pill}-${index}`} data-pill-label className={SEGMENT_PILL_CLASS}>
            {pill}
          </span>
        ))}
      </div>
      <div
        className="flex min-w-0 flex-nowrap items-center gap-2"
        data-slot="host-segment-pills-visible"
      >
        {pills.slice(0, visibleCount).map((pill, index) => (
          <span key={`${pill}-${index}`} className={SEGMENT_PILL_CLASS}>
            {pill}
          </span>
        ))}
        {hiddenCount > 0 ? (
          <span className={SEGMENT_PILL_CLASS}>+{hiddenCount}</span>
        ) : null}
      </div>
    </div>
  );
}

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
    return `${totalHours}h`;
  }
  const days = Math.floor(totalHours / 24);
  const rest = totalHours % 24;
  if (rest === 0) {
    return `${days}d`;
  }
  return `${days}d ${rest}h`;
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
    const apiHosts = data?.pages.flatMap((page) => page.projects) ?? [];
    const allHosts = [...DEMO_HOSTS, ...apiHosts];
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
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {hosts.map((host) => {
                  const handleDisplay = `@${host.project_handle}`;
                  const displayName = host.profile?.name?.trim()
                    ? host.profile.name.trim()
                    : null;
                  const titleForAlt = displayName ?? handleDisplay;
                  const profileImageUrl = host.profile?.profile_image_url;
                  const segmentPills =
                    DEMO_HOST_PILLS[host.project_handle.toLowerCase()] ??
                    getSegmentPills(host);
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
                      className="group relative flex h-full flex-col overflow-hidden rounded-[28px] border border-black/[0.06] bg-gradient-to-br from-white via-white to-[#f4f6fa] px-6 py-6 shadow-[0_2px_8px_rgba(15,23,42,0.04),0_8px_28px_rgba(15,23,42,0.06)] transition-all duration-250 hover:-translate-y-1 hover:border-black/[0.10] hover:shadow-[0_8px_36px_rgba(15,23,42,0.12)] dark:border-white/[0.07] dark:bg-none dark:bg-[rgba(22,22,22,0.96)] dark:[background-image:linear-gradient(135deg,rgba(28,28,28,0.98),rgba(18,18,18,0.96))] dark:hover:shadow-[0_8px_36px_rgba(0,0,0,0.44)]"
                    >
                      <div className="flex h-full min-h-0 flex-col gap-5">
                        {/* Header: avatar + name + urgency */}
                        <div className="flex items-center gap-3">
                          {profileImageUrl ? (
                            <img
                              src={profileImageUrl}
                              alt={`${titleForAlt} profile image`}
                              className="h-11 w-11 shrink-0 rounded-full border border-black/[0.08] object-cover shadow-sm dark:border-white/[0.08]"
                              loading="lazy"
                            />
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/[0.08] bg-secondary-bg text-[12px] font-semibold leading-none text-primary-text dark:border-white/[0.08] dark:bg-[#1a1a1a]">
                              {getProjectInitials(host.project_handle)}
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <h2 className="truncate text-[15px] font-semibold leading-tight tracking-[-0.01em] text-primary-text">
                                {displayName ?? handleDisplay}
                              </h2>
                              {urgencyLabel ? (
                                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red/[0.08] px-2 py-0.5">
                                  <span
                                    className="h-[11px] w-[11px] shrink-0 bg-red"
                                    style={{
                                      maskImage: "url(/icons/clock.fill.svg)",
                                      WebkitMaskImage: "url(/icons/clock.fill.svg)",
                                      maskSize: "contain",
                                      WebkitMaskSize: "contain",
                                      maskRepeat: "no-repeat",
                                      WebkitMaskRepeat: "no-repeat",
                                      maskPosition: "center",
                                      WebkitMaskPosition: "center",
                                    }}
                                  />
                                  <span className="text-[12px] font-[600] leading-none text-red">{urgencyLabel}</span>
                                </span>
                              ) : null}
                            </div>
                            {displayName ? (
                              <p className="mt-0.5 truncate text-[12px] leading-none text-tertiary-text">
                                {handleDisplay}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        <p
                          className="line-clamp-1 min-w-0 text-[13px] leading-relaxed text-secondary-text"
                          title={summaryText}
                        >
                          {summaryText}
                        </p>

                        <HostSegmentPillsRow pills={segmentPills} />

                        {/* Reward / budget section — no box */}
                        <div className="space-y-3 border-t border-black/[0.05] pt-4 dark:border-white/[0.06]">
                          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-tertiary-text">
                            Distributed&ensp;/&ensp;Pool
                          </p>
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                            <span
                              className={cn(
                                "font-seasonMix text-[2rem] font-medium leading-none tracking-[-0.02em]",
                                rewardSnapshot.isLowRemaining
                                  ? "text-red"
                                  : "text-primary-text",
                              )}
                            >
                              {formatUsd(rewardSnapshot.distributed)}
                            </span>
                            <span
                              className={cn(
                                "text-base font-normal leading-none",
                                rewardSnapshot.isLowRemaining
                                  ? "text-red/40"
                                  : "text-tertiary-text",
                              )}
                            >
                              /
                            </span>
                            <span
                              className={cn(
                                "font-seasonMix text-[1.1rem] font-normal leading-none tracking-tight",
                                rewardSnapshot.isLowRemaining
                                  ? "text-red/50"
                                  : "text-tertiary-text dark:text-secondary-text",
                              )}
                            >
                              {formatUsd(rewardSnapshot.rewardTarget)}
                            </span>
                          </div>
                          <div
                            className="h-[3px] w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]"
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.round(rewardProgressPct)}
                          >
                            <div
                              className="h-full rounded-full bg-red transition-[width] duration-500"
                              style={{ width: `${rewardProgressPct}%` }}
                            />
                          </div>
                        </div>

                        <div className="mt-auto flex items-center justify-between gap-3 pt-1">
                          <span className="flex items-center gap-1.5 text-[13px] text-secondary-text">
                            <Users className="h-[13px] w-[13px] shrink-0 text-secondary-text" />
                            <span className="font-medium">{host.total_participants.toLocaleString()}</span>
                            &nbsp;participants
                          </span>
                          <ArrowUpRight className="h-4 w-4 shrink-0 text-tertiary-text transition-colors duration-200 group-hover:text-red" />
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
