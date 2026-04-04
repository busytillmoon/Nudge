"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowUpRight, Loader2, RadioTower, Users } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuestsInfiniteQuery } from "@/features/campaign/api";
import { IcpCoveragePage } from "@/features/profile-reports/components/IcpCoveragePage";
import type { Quest } from "@/lib/types";

function normalizeHandle(handle: string) {
  return handle.trim().replace(/^@/, "");
}

function formatUsd(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function ProjectLiveCampaignsTab({ handle }: { handle: string }) {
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
    <div className="space-y-6">
      <PageHeader
        title={`@${handle} Live Campaigns`}
        description={`Active campaigns currently running for @${handle}.`}
        action={<Badge variant="red">Live view</Badge>}
      />

      {isLoading && quests.length === 0 ? (
        <section className="section-surface flex min-h-[260px] items-center justify-center">
          <div className="flex items-center gap-3 text-secondary-text">
            <Loader2 className="h-6 w-6 animate-spin text-red" />
            <span>Loading live campaigns...</span>
          </div>
        </section>
      ) : quests.length > 0 ? (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {quests.map((quest) => (
            <LiveCampaignCard key={quest.id} quest={quest} />
          ))}
          {hasNextPage ? (
            <button
              type="button"
              onClick={() => {
                void fetchNextPage();
              }}
              className="section-surface flex min-h-[220px] items-center justify-center text-center transition-colors hover:border-primary-border"
            >
              <div>
                {isFetchingNextPage ? (
                  <Loader2 className="mx-auto h-6 w-6 animate-spin text-red" />
                ) : (
                  <ArrowUpRight className="mx-auto h-6 w-6 text-primary-text" />
                )}
                <p className="mt-3 text-sm font-medium text-primary-text">
                  {isFetchingNextPage ? "Loading more..." : "Load more live campaigns"}
                </p>
              </div>
            </button>
          ) : null}
        </section>
      ) : (
        <section className="section-surface text-center">
          <RadioTower className="mx-auto h-12 w-12 text-light-tertiary" />
          <h2 className="mt-4 text-xl font-medium text-primary-text">
            No live campaigns
          </h2>
          <p className="mt-2 text-sm text-secondary-text">
            This project does not have any active campaigns right now.
          </p>
        </section>
      )}
    </div>
  );
}

function LiveCampaignCard({ quest }: { quest: Quest }) {
  return (
    <Link
      href={`/studio/campaigns/${quest.sharable_id}`}
      className="section-surface group flex h-full flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-border"
    >
      <div className="flex items-start justify-between gap-3">
        <Badge variant="green">Active</Badge>
        <span className="text-xs text-tertiary-text">
          {quest.tasks?.length ?? 0} task{(quest.tasks?.length ?? 0) === 1 ? "" : "s"}
        </span>
      </div>

      <h3 className="mt-4 text-lg font-medium text-primary-text">
        {quest.title}
      </h3>
      <p className="mt-2 text-sm text-secondary-text">
        @{quest.creator_x_handle?.replace(/^@/, "") || "host"}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4">
          <p className="text-xs uppercase tracking-[0.08em] text-tertiary-text">
            Reward pool
          </p>
          <p className="mt-2 text-base font-medium text-primary-text">
            {formatUsd(quest.reward_pool || 0)}
          </p>
        </div>
        <div className="rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4">
          <p className="text-xs uppercase tracking-[0.08em] text-tertiary-text">
            Participants
          </p>
          <p className="mt-2 flex items-center gap-2 text-base font-medium text-primary-text">
            <Users className="h-4 w-4 text-secondary-text" />
            {(quest.total_participants || 0).toLocaleString()}
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-subtle-border pt-4 text-sm">
        <span className="text-secondary-text">
          {(quest.total_claimed || 0).toLocaleString()}/
          {(quest.total_users_to_reward || 0).toLocaleString()} winners
        </span>
        <span className="font-medium text-primary-text transition-transform duration-200 group-hover:translate-x-0.5">
          Open campaign
        </span>
      </div>
    </Link>
  );
}

export function ProjectHandlePageClient({ handle }: { handle: string }) {
  const normalizedHandle = normalizeHandle(handle);

  return (
    <div className="page-stack">
      <PageHeader
        title={`@${normalizedHandle}`}
        description="Project intelligence across market coverage, target token buyers, and live campaign activity."
        action={<Badge variant="red">Project page</Badge>}
      />

      <Tabs defaultValue="icp-coverage" className="w-full">
        <div className="sticky top-0 z-10 w-full overflow-x-auto overflow-y-hidden border-b border-subtle-border bg-primary-bg/95 backdrop-blur-sm">
          <TabsList className="h-auto w-full justify-start rounded-none border-b border-subtle-border bg-transparent p-0">
            <TabsTrigger
              value="icp-coverage"
              className="relative h-11 rounded-none border-b-2 border-transparent px-4 text-sm font-medium text-secondary-text data-[state=active]:border-red data-[state=active]:bg-transparent data-[state=active]:text-primary-text data-[state=active]:shadow-none"
            >
              ICP Coverage
            </TabsTrigger>
            <TabsTrigger
              value="target-token-buyers"
              className="relative h-11 rounded-none border-b-2 border-transparent px-4 text-sm font-medium text-secondary-text data-[state=active]:border-red data-[state=active]:bg-transparent data-[state=active]:text-primary-text data-[state=active]:shadow-none"
            >
              Target Token Buyers
            </TabsTrigger>
            <TabsTrigger
              value="live-campaigns"
              className="relative h-11 rounded-none border-b-2 border-transparent px-4 text-sm font-medium text-secondary-text data-[state=active]:border-red data-[state=active]:bg-transparent data-[state=active]:text-primary-text data-[state=active]:shadow-none"
            >
              Live Campaigns
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="icp-coverage" className="mt-6">
          <IcpCoveragePage handle={normalizedHandle} reportTitle="ICP Coverage" />
        </TabsContent>

        <TabsContent value="target-token-buyers" className="mt-6">
          <IcpCoveragePage
            handle={normalizedHandle}
            reportTitle="Target Token Buyers"
            reportDescription={`Measure how much of @${normalizedHandle}'s ideal token-buyer market is already within reach, then launch the action most likely to close the gap.`}
          />
        </TabsContent>

        <TabsContent value="live-campaigns" className="mt-6">
          <ProjectLiveCampaignsTab handle={normalizedHandle} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
