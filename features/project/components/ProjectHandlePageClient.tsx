"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Building2,
  Coins,
  Loader2,
  RadioTower,
  Target,
  Users,
} from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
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
  const audienceSubtitle =
    tab === "icp"
      ? "Accounts ranked by how well they fit your ICP. Click DM on any row to open a pre-written outreach message."
      : `Token holders already in @${handle}'s orbit — sorted by buyer intent with message starters ready to send.`;

  const icpRows = ICP_COVERAGE_TOP_MATCHES.slice(0, AUDIENCE_TABLE_PREVIEW);
  const tokenRows = TOKEN_BUYER_TOP_MATCHES.slice(0, AUDIENCE_TABLE_PREVIEW);
  const tabTriggerClassName =
    "group h-9 rounded-full border border-transparent px-4 py-2 text-[13px] font-medium text-secondary-text transition-all duration-150 hover:text-primary-text data-[state=active]:border-[var(--table-chip-border)] data-[state=active]:bg-primary-card data-[state=active]:text-primary-text data-[state=active]:shadow-[0_1px_6px_rgba(15,23,42,0.10)]";

  return (
    <section className="border-b border-subtle-border pb-8" data-testid="project-audience-table-tabs">
      <Tabs value={tab} onValueChange={setTab} className="w-full">
        <div className="space-y-3">
          <TabsList className="table-chip h-auto rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] p-1 shadow-[var(--table-chip-shadow)]">
            <TabsTrigger value="icp" className={tabTriggerClassName}>
              <Target className="h-3.5 w-3.5" aria-hidden />
              ICP Coverage
            </TabsTrigger>
            <TabsTrigger value="token-buyers" className={tabTriggerClassName}>
              <Coins className="h-3.5 w-3.5" aria-hidden />
              Token buyers
            </TabsTrigger>
          </TabsList>
          <p className="section-subtitle max-w-2xl">{audienceSubtitle}</p>
        </div>
        <TabsContent value="icp" className="mt-4 focus-visible:outline-none">
          <IcpCoverageDmTable rows={icpRows} />
        </TabsContent>
        <TabsContent value="token-buyers" className="mt-4 focus-visible:outline-none">
          <IcpCoverageDmTable rows={tokenRows} suggestedDmSnippets={TOKEN_BUYER_DM_SNIPPETS} />
        </TabsContent>
      </Tabs>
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
  const touched = formatFull(ICP_COVERAGE_SNAPSHOT.contactedAccounts);
  const replied = formatFull(ICP_COVERAGE_SNAPSHOT.repliedAccounts);
  const engaged = formatFull(ICP_COVERAGE_SNAPSHOT.engagedAccounts);

  return (
    <div
      className="border-b border-subtle-border pb-8"
      data-testid="project-coverage-hero"
    >
      <div className="flex flex-col gap-8 sm:gap-10 lg:flex-row lg:items-start lg:justify-between lg:gap-16">
        <div className="min-w-0 flex-1 text-center lg:text-left">
          <Badge
            variant="red"
            className="mx-auto w-fit px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] lg:mx-0"
          >
            ETHCC edition
          </Badge>
          <p className="mt-4 font-seasonMix text-2xl font-medium tracking-[-0.04em] text-primary-text sm:text-4xl">
            Your target map
          </p>
          <p className="mt-2 text-sm text-secondary-text sm:text-base">
            Who to reach. Who to skip. Exactly what to say.
          </p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-tertiary-text lg:mx-0">
            AI-ranked accounts filtered to your ideal customer profile, with suggested DM openers ready to deploy — no manual research needed.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 lg:justify-start">
            <div className="flex flex-col items-center lg:items-start">
              <span className="text-lg font-bold leading-none text-red">{touched}</span>
              <span className="mt-1 text-[11px] font-medium uppercase tracking-wider text-tertiary-text">Touched</span>
            </div>
            <div className="h-8 w-px bg-subtle-border" />
            <div className="flex flex-col items-center lg:items-start">
              <span className="text-lg font-bold leading-none text-primary-text">{replied}</span>
              <span className="mt-1 text-[11px] font-medium uppercase tracking-wider text-tertiary-text">Replied</span>
            </div>
            <div className="h-8 w-px bg-subtle-border" />
            <div className="flex flex-col items-center lg:items-start">
              <span className="text-lg font-bold leading-none text-primary-text">{engaged}</span>
              <span className="mt-1 text-[11px] font-medium uppercase tracking-wider text-tertiary-text">Engaged</span>
            </div>
          </div>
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
      className="space-y-4 border-b border-subtle-border pb-8"
      data-testid="project-live-campaigns-section"
      aria-labelledby="project-live-campaigns-heading"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2
            id="project-live-campaigns-heading"
            className="text-base font-semibold leading-snug text-primary-text"
          >
            Live campaigns
          </h2>
          <p className="section-subtitle mt-1">Active campaigns currently running for @{handle}.</p>
        </div>
        <Badge variant="red" className="w-fit shrink-0">
          Live
        </Badge>
      </div>

      {isLoading && quests.length === 0 ? (
        <div className="table-surface flex min-h-[160px] items-center justify-center rounded-[20px] px-4 py-8">
          <div className="flex items-center gap-3 text-sm text-secondary-text">
            <Loader2 className="h-5 w-5 animate-spin text-red" />
            <span>Loading live campaigns…</span>
          </div>
        </div>
      ) : quests.length > 0 ? (
        <div aria-label="Live campaign rows">
          <div className="table-surface overflow-hidden rounded-[20px]">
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
        <div className="table-surface rounded-[20px] px-4 py-10 text-center">
          <RadioTower className="mx-auto h-10 w-10 text-light-tertiary" />
          <p className="mt-3 text-sm font-semibold text-primary-text">No active campaigns</p>
          <p className="mt-1 text-sm text-secondary-text">
            Campaigns run by this project will appear here when live.
          </p>
          <Link
            href="/studio/campaigns"
            className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-subtle-border bg-primary-card px-4 py-2 text-[13px] font-medium text-primary-text transition-colors hover:border-primary-border"
          >
            Browse all campaigns
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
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
        description="ICP coverage, token buyer signals, and live campaign activity — all in one place."
        action={
          <Badge variant="red" className="gap-1.5 px-4 py-[9px] text-[13px]">
            <Building2 className="h-3.5 w-3.5" aria-hidden />
            <span>Project</span>
          </Badge>
        }
      />

      <div className="mt-4 space-y-10">
        <ProjectCoverageHero />
        <ProjectCoverageAudienceTabs handle={normalizedHandle} />
        <ProjectLiveCampaignsSection handle={normalizedHandle} />
      </div>
    </div>
  );
}
