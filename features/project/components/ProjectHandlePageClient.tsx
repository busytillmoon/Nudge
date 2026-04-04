"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Info, Loader2, RadioTower, Users } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuestsInfiniteQuery } from "@/features/campaign/api";
import {
  IcpCoverageDmTable,
  IcpCoverageSummaryCardWithCta,
  TOKEN_BUYER_DM_SNIPPETS,
} from "@/features/profile-reports/components/IcpCoveragePage";
import {
  formatFull,
  ICP_COVERAGE_SNAPSHOT,
  ICP_COVERAGE_TOP_MATCHES,
  TOKEN_BUYER_TOP_MATCHES,
} from "@/features/profile-reports/demo-state";
import { getBrandByHandle, getCreatorByHandle } from "@/features/studio/api";
import { getBestProfileImageUrl } from "@/lib/profile-image";
import type { Quest } from "@/lib/types";
import { cn } from "@/lib/utils";

function normalizeHandle(handle: string) {
  return handle.trim().replace(/^@/, "");
}

function buildUnavatarXImage(handle: string): string {
  const normalized = normalizeHandle(handle);
  return `https://unavatar.io/x/${encodeURIComponent(normalized)}?fallback=false`;
}

async function resolveProjectHeaderProfile(handle: string): Promise<{
  displayName: string;
  imageUrl: string;
}> {
  const normalized = normalizeHandle(handle);
  const handleFallback = `@${normalized}`;

  const brand = await getBrandByHandle(normalized).catch(() => null);
  if (brand) {
    const name = brand.profile?.name?.trim() || brand.project_handle || normalized;
    const fromApi = getBestProfileImageUrl(brand.profile?.profile_image_url ?? null);
    return {
      displayName: name,
      imageUrl: fromApi ?? buildUnavatarXImage(normalized),
    };
  }

  const creator = await getCreatorByHandle(normalized).catch(() => null);
  if (creator) {
    const name =
      creator.profile?.name?.trim() || creator.creator_x_handle || normalized;
    const fromApi = getBestProfileImageUrl(creator.profile?.profile_image_url ?? null);
    return {
      displayName: name,
      imageUrl: fromApi ?? buildUnavatarXImage(normalized),
    };
  }

  try {
    const res = await fetch(
      `/api/user/get-user-profile?handle=${encodeURIComponent(normalized)}`,
      { signal: AbortSignal.timeout(20000) },
    );
    if (res.ok) {
      const data = (await res.json()) as {
        result?: { activity_data?: { profile_image?: string } };
      };
      const raw = data?.result?.activity_data?.profile_image;
      const fromActivity = getBestProfileImageUrl(raw ?? null);
      return {
        displayName: handleFallback,
        imageUrl: fromActivity ?? buildUnavatarXImage(normalized),
      };
    }
  } catch {
    /* best-effort */
  }

  return {
    displayName: handleFallback,
    imageUrl: buildUnavatarXImage(normalized),
  };
}

const AUDIENCE_TABLE_PREVIEW = 5;

function ProjectCoverageAudienceTabs({ handle }: { handle: string }) {
  const [tab, setTab] = useState("icp");
  const icpTooltip =
    "Accounts that match your ICP, ranked by fit. Each row includes a suggested opener for your DM.";
  const tokenTooltip = `Measure how much of @${handle}'s ideal token-buyer market is already within reach, then launch the action most likely to close the gap.`;

  const icpRows = ICP_COVERAGE_TOP_MATCHES.slice(0, AUDIENCE_TABLE_PREVIEW);
  const tokenRows = TOKEN_BUYER_TOP_MATCHES.slice(0, AUDIENCE_TABLE_PREVIEW);

  return (
    <section className="border-b border-subtle-border pb-8" data-testid="project-audience-table-tabs">
      <div className="rounded-[28px] border border-subtle-border bg-primary-card p-6 shadow-[0_24px_56px_rgba(25,28,29,0.08),0_8px_24px_rgba(25,28,29,0.04)] sm:p-8 dark:shadow-[0_20px_48px_rgba(0,0,0,0.38),0_2px_10px_rgba(0,0,0,0.28)]">
        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <div className="flex flex-wrap items-center gap-2">
            <TabsList className="h-auto rounded-full bg-subtle-bg/80 p-1">
              <TabsTrigger
                value="icp"
                className="rounded-full px-4 py-2 text-[14px] font-medium data-[state=active]:shadow-sm"
              >
                ICP Coverage
              </TabsTrigger>
              <TabsTrigger
                value="token-buyers"
                className="rounded-full px-4 py-2 text-[14px] font-medium data-[state=active]:shadow-sm"
              >
                Token buyers
              </TabsTrigger>
            </TabsList>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className="shrink-0 rounded-md p-1 text-tertiary-text transition-colors hover:bg-secondary-bg hover:text-primary-text"
                  aria-label="About this audience table"
                  data-testid="project-audience-table-tooltip-trigger"
                >
                  <Info className="h-4 w-4" aria-hidden />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs text-left text-sm leading-snug">
                {tab === "icp" ? icpTooltip : tokenTooltip}
              </TooltipContent>
            </Tooltip>
          </div>
          <TabsContent value="icp" className="mt-4 focus-visible:outline-none">
            <IcpCoverageDmTable rows={icpRows} />
          </TabsContent>
          <TabsContent value="token-buyers" className="mt-4 focus-visible:outline-none">
            <IcpCoverageDmTable rows={tokenRows} suggestedDmSnippets={TOKEN_BUYER_DM_SNIPPETS} />
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
}

function formatUsd(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function ProjectCoverageHero() {
  const total = ICP_COVERAGE_SNAPSHOT.totalAddressableUsers;
  const contacted = ICP_COVERAGE_SNAPSHOT.contactedAccounts;
  const reachedPct = Math.max(
    0,
    Math.round((contacted / Math.max(total, 1)) * 100),
  );

  return (
    <div
      className="border-b border-subtle-border pb-8"
      data-testid="project-coverage-hero"
    >
      <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between lg:gap-10">
        <div className="min-w-0 flex-1">
          <p className="font-seasonMix text-2xl font-medium tracking-tight text-primary-text sm:text-3xl">
            You have {formatFull(total)} accounts to reach · ~{reachedPct}% reached
          </p>
          <p className="mt-2 text-sm text-secondary-text sm:text-base">
            They match your target
          </p>
        </div>
        <IcpCoverageSummaryCardWithCta
          ctaTestId="icp-primary-cta"
          className="shrink-0 self-center lg:self-start"
        />
      </div>
    </div>
  );
}

function ProjectLiveCampaignsSection({ handle }: { handle: string }) {
  const {
    data,
    isLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useQuestsInfiniteQuery({
    statusParam: "active",
    creatorParam: handle,
    limit: 6,
  });

  const quests = useMemo(
    () =>
      (data?.pages.flatMap((page) => page) ?? []).filter(
        (quest) => quest.creator_x_handle?.replace(/^@/, "").toLowerCase() === handle.toLowerCase(),
      ),
    [data, handle],
  );

  return (
    <section
      className="space-y-4"
      data-testid="project-live-campaigns-section"
      aria-labelledby="project-live-campaigns-heading"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2">
          <h2
            id="project-live-campaigns-heading"
            className="text-base font-semibold leading-snug text-primary-text"
          >
            Live campaigns
          </h2>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className="shrink-0 rounded-md p-1 text-tertiary-text transition-colors hover:bg-secondary-bg hover:text-primary-text"
                aria-label="About live campaigns"
                data-testid="project-live-campaigns-tooltip-trigger"
              >
                <Info className="h-4 w-4" aria-hidden />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs text-left text-sm leading-snug">
              Active campaigns for @{handle}.
            </TooltipContent>
          </Tooltip>
        </div>
        <Badge variant="red" className="w-fit shrink-0">
          Live
        </Badge>
      </div>

      {isLoading && quests.length === 0 ? (
        <div className="flex min-h-[160px] items-center justify-center rounded-xl border border-subtle-border bg-primary-card px-4 py-8">
          <div className="flex items-center gap-3 text-sm text-secondary-text">
            <Loader2 className="h-5 w-5 animate-spin text-red" />
            <span>Loading live campaigns…</span>
          </div>
        </div>
      ) : quests.length > 0 ? (
        <div aria-label="Live campaign rows">
          <div className="overflow-hidden rounded-xl border border-subtle-border bg-primary-card">
            <div
              className={cn(
                "hidden border-b border-[var(--table-row-border)] bg-secondary-bg/50 px-4 py-2 sm:grid",
                "grid-cols-[minmax(0,1.4fr)_minmax(0,0.75fr)_minmax(0,0.75fr)_minmax(0,0.55fr)_auto] text-xs font-medium uppercase tracking-wide text-tertiary-text",
              )}
            >
              <span>Campaign</span>
              <span className="text-center">Pool</span>
              <span className="text-center">Participants</span>
              <span className="text-center">Progress</span>
              <span className="text-right" aria-hidden>
                {" "}
              </span>
            </div>
            {quests.map((quest, index) => (
              <LiveCampaignDmStyleRow
                key={quest.id}
                quest={quest}
                showDivider={index < quests.length - 1 || hasNextPage}
              />
            ))}
          </div>
          {hasNextPage ? (
            <button
              type="button"
              onClick={() => {
                void fetchNextPage();
              }}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-subtle-border bg-primary-card py-3 text-sm font-medium text-primary-text transition-colors hover:border-primary-border"
            >
              {isFetchingNextPage ? (
                <Loader2 className="h-4 w-4 animate-spin text-red" />
              ) : (
                <ArrowUpRight className="h-4 w-4" />
              )}
              {isFetchingNextPage ? "Loading more…" : "Load more live campaigns"}
            </button>
          ) : null}
        </div>
      ) : (
        <div className="rounded-xl border border-subtle-border bg-primary-card px-4 py-10 text-center">
          <RadioTower className="mx-auto h-10 w-10 text-light-tertiary" />
          <p className="mt-3 text-sm font-medium text-primary-text">No live campaigns</p>
          <p className="mt-1 text-sm text-secondary-text">
            This project does not have any active campaigns right now.
          </p>
        </div>
      )}
    </section>
  );
}

function LiveCampaignDmStyleRow({
  quest,
  showDivider,
}: {
  quest: Quest;
  showDivider: boolean;
}) {
  const host = quest.creator_x_handle?.replace(/^@/, "") || "host";
  const claimed = quest.total_claimed || 0;
  const cap = quest.total_users_to_reward || 0;
  const taskCount = quest.tasks?.length ?? 0;

  return (
    <div
      className={cn(
        showDivider && "border-b border-[var(--table-row-border)]",
        "sm:bg-transparent",
      )}
    >
      <div
        className={cn(
          "flex flex-col gap-3 p-4 sm:grid sm:grid-cols-[minmax(0,1.4fr)_minmax(0,0.75fr)_minmax(0,0.75fr)_minmax(0,0.55fr)_auto] sm:items-center sm:gap-0 sm:p-0",
        )}
      >
        <div className="min-w-0 sm:px-4 sm:py-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="green" className="text-[11px]">
              Active
            </Badge>
            <span className="text-xs text-tertiary-text">
              {taskCount} task{taskCount === 1 ? "" : "s"}
            </span>
          </div>
          <Link
            href={`/studio/campaigns/${quest.sharable_id}`}
            className="mt-1 block truncate text-sm font-medium text-primary-text hover:underline sm:text-[13px]"
          >
            {quest.title}
          </Link>
          <p className="mt-0.5 text-xs text-secondary-text">@{host}</p>
        </div>
        <div className="sm:px-4 sm:py-3">
          <p className="text-xs text-tertiary-text sm:hidden">Pool</p>
          <div className="flex items-center gap-2 sm:justify-center">
            <img src="/usd_base.svg" alt="" className="h-4 w-4 shrink-0 object-contain" aria-hidden />
            <p className="text-sm font-medium tabular-nums text-primary-text sm:text-[13px]">
              {formatUsd(quest.reward_pool || 0)}
            </p>
          </div>
        </div>
        <div className="sm:px-4 sm:py-3">
          <p className="text-xs text-tertiary-text sm:hidden">Participants</p>
          <p className="flex items-center gap-1.5 text-sm font-medium text-primary-text sm:justify-center sm:text-[13px]">
            <Users className="h-3.5 w-3.5 shrink-0 text-secondary-text" aria-hidden />
            {(quest.total_participants || 0).toLocaleString()}
          </p>
        </div>
        <div className="sm:px-4 sm:py-3">
          <p className="text-xs text-tertiary-text sm:hidden">Progress</p>
          <p className="text-sm tabular-nums text-secondary-text sm:text-center sm:text-[13px]">
            {claimed.toLocaleString()}/{cap.toLocaleString()}
          </p>
        </div>
        <div className="sm:px-4 sm:py-3 sm:text-right">
          <Link
            href={`/studio/campaigns/${quest.sharable_id}`}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-subtle-border px-3 text-xs font-medium text-primary-text transition-colors hover:border-primary-border sm:border-0 sm:px-2 sm:text-[12px]"
          >
            Open
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ProjectHandlePageClient({ handle }: { handle: string }) {
  const normalizedHandle = normalizeHandle(handle);
  const [headerTitle, setHeaderTitle] = useState(`@${normalizedHandle}`);
  const [avatarSrc, setAvatarSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setHeaderTitle(`@${normalizedHandle}`);
    setAvatarSrc(null);
    void resolveProjectHeaderProfile(normalizedHandle).then(({ displayName, imageUrl }) => {
      if (cancelled) return;
      setHeaderTitle(displayName);
      setAvatarSrc(imageUrl);
    });
    return () => {
      cancelled = true;
    };
  }, [normalizedHandle]);

  return (
    <div className="page-stack">
      <PageHeader
        leading={
          avatarSrc ? (
            // eslint-disable-next-line @next/next/no-img-element -- unavatar.io is not in next/image remotePatterns
            <img
              src={avatarSrc}
              alt={headerTitle}
              width={56}
              height={56}
              className="h-14 w-14 shrink-0 rounded-2xl border border-subtle-border bg-secondary-bg object-cover"
            />
          ) : (
            <div
              className="h-14 w-14 shrink-0 rounded-2xl border border-subtle-border bg-secondary-bg"
              aria-hidden
            />
          )
        }
        title={headerTitle}
        description="Project intelligence across market coverage, target token buyers, and live campaign activity."
        action={<Badge variant="red">Project page</Badge>}
      />

      <TooltipProvider delayDuration={200}>
        <div className="mt-2 space-y-10">
          <ProjectCoverageHero />
          <ProjectCoverageAudienceTabs handle={normalizedHandle} />
          <ProjectLiveCampaignsSection handle={normalizedHandle} />
        </div>
      </TooltipProvider>
    </div>
  );
}
