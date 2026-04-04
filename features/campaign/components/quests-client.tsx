"use client";

import Link from "next/link";
import { QuestsGrid } from "@/features/campaign/components/quests-grid";
import { QuestsTable } from "@/features/campaign/components/quest-table";
import { useUser } from "@/lib/auth/context/user-context";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import { Quest, QuestTask } from "@/lib/types";
import { ChevronDown, ChevronUp, Loader2, Plus, Trophy } from "@/components/icons";
import { TgIcon } from "@/public/icons/TgIcon";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { getTransactionUrl } from "@/lib/utils";
import { useJobActions } from "@/contexts/JobContext";
import { Button } from "@/components/ui/button";
import { FollowXPopup, useFollowXPopup } from "@/components/FollowXPopup";
import { getIntentUrl } from "@/features/task/helpers";
import { TTask } from "@/features/task/domain";
import {
  questsSorter,
  getQuests,
  useQuestsInfiniteQuery,
} from "@/features/campaign/api";
import { noop } from "@tanstack/react-table";
import { CelebrationModalRoot } from "./celebration-modal";
import { QuestsClientFilter } from "./quests-client-filter";
import TelegramBotJoin from "@/components/TelegramBotJoin";
import { useQuestEligibility } from "@/features/campaign/hooks/useQuestEligibility";
import { matchesCampaignActionFilter } from "@/features/campaign/action-filter";
import { PageHeader, PageHeaderIconChip } from "@/components/ui/page-header";
import {
  PageBody,
  PageSection,
  PageTableArea,
  PageViewport,
} from "@/components/ui/page-shell";

const QUEST_PER_PAGE = 10;

interface SortConfig {
  key: "reward_amount" | "claimed_by" | "time_left" | null;
  direction: "asc" | "desc";
}

export function QuestsClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  // Extract filter values from searchParams to avoid unnecessary re-renders
  const statusParam = searchParams.get("status");
  const creatorParam = searchParams.get("creator");
  const rewardSystemParam = searchParams.get("reward_system");
  const rewardSystemFilterParam = searchParams.get("reward_system_filter");
  const actionFilterParam = searchParams.get("action_filter");
  const sortByParam = searchParams.get("sort_by");
  const sortOrderParam = searchParams.get("sort_order") as
    | "asc"
    | "desc"
    | null;
  const showConcludedCampaigns = statusParam === "all";
  const normalizedStatusParam = showConcludedCampaigns ? "all" : "active";

  const [verifyingQuestId, setVerifyingQuestId] = useState<string | null>(null);
  const [lastVerificationTimestamps, setLastVerificationTimestamps] = useState<
    Record<string, number>
  >({});

  const [pageFromUrl, setPageFromUrl] = useState(1);
  const { user } = useUser();
  const { isUserEligible, getEligibilityReason } = useQuestEligibility({ user });
  const { getTwitterHandle, isAuthenticated, login, isProcessing } =
    useTwitterDatabaseSync();
  const { toast } = useToast();
  const { upsertJob } = useJobActions();
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const { shouldShowPopup, dismissPopup } = useFollowXPopup(user);

  // data fetching
  const [quests__, setQuests] = useState<Quest[]>([]);
  const {
    data,
    isLoading: loading,
    fetchNextPage: loadMore,
    hasNextPage: hasMore,
  } = useQuestsInfiniteQuery({
    statusParam: normalizedStatusParam,
    creatorParam,
    rewardSystemParam,
    rewardSystemFilterParam,
    sortByParam,
    sortOrderParam,
    limit: 10,
  });

  const quests = useMemo(
    () => data?.pages.flatMap((page) => page) ?? [],
    [data],
  );

  const [isSorting, setIsSorting] = useState(false);
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    key: null,
    direction: "asc",
  });

  const sortedQuests = useMemo(() => {
    return quests.toSorted(questsSorter(sortConfig.key, sortConfig.direction));
  }, [quests, sortConfig.key, sortConfig.direction]);

  const filteredQuests = useMemo(() => {
    return sortedQuests.filter((quest) =>
      matchesCampaignActionFilter(quest, actionFilterParam),
    );
  }, [sortedQuests, actionFilterParam]);

  // Handle sort column click
  const handleSort = useCallback((key: SortConfig["key"]) => {
    setIsSorting(true);
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
    // Small delay to show loading state
    setTimeout(() => setIsSorting(false), 100);
  }, []);

  // Get sort icon for column
  const getSortIcon = useCallback(
    (key: SortConfig["key"]) => {
      if (isSorting && sortConfig.key === key) {
        return <Loader2 className="w-4 h-4 animate-spin text-tertiary-text" />;
      }
      if (sortConfig.key !== key) {
        return (
          <div className="flex flex-col -space-y-1">
            <ChevronUp className="w-3 h-3 text-light-tertiary" />
            <ChevronDown className="w-3 h-3 text-light-tertiary" />
          </div>
        );
      }
      return sortConfig.direction === "asc" ? (
        <ChevronUp className="w-4 h-4 text-tertiary-text" />
      ) : (
        <ChevronDown className="w-4 h-4 text-tertiary-text" />
      );
    },
    [sortConfig.key, sortConfig.direction, isSorting],
  );

  const hasUnderReviewTask = useCallback(
    (quest: Quest) =>
      quest.tasks?.some((t) => t.user_status === "under_review") || false,
    [],
  );

  const handleVerifyQuest = useCallback(
    async (quest: Quest) => {
      try {
        setVerifyingQuestId(quest.id);
        const token = await getClerkToken();
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (token) headers["Authorization"] = `Bearer ${token}`;

        const response = await fetch(
          `/api/quests/verification/quest/${encodeURIComponent(
            quest.id,
          )}/verify`,
          {
            method: "POST",
            headers,
            body: JSON.stringify({ user_handle: user?.x_handle }),
          },
        );

        const data = await response.json();
        if (!response.ok || data?.success === false) {
          throw new Error(data?.error || "Verification failed");
        }

        // Seed / update quest reward job in the job store if present
        // New-style response: data.data.reward_job_id
        const rewardJobId: string | undefined = data?.data?.reward_job_id;
        if (rewardJobId) {
          upsertJob({
            jobId: rewardJobId,
            jobType: "quest_reward",
            status: "pending",
            questId: quest.id,
          });
        }

        // Merge verification results into current campaigns if present
        if (data?.data?.verification_results) {
          setQuests((prevQuests) =>
            prevQuests.map((q: Quest) => {
              if (q.id !== quest.id) return q;
              return {
                ...(q as any),
                user_tx_hash: data?.data?.user_tx_hash,
                user_tokens_earned: data?.data?.user_tokens_earned,
                tasks: q.tasks.map((task: QuestTask) => {
                  const vr = data.data.verification_results.find(
                    (r: any) => r.task_id === task.task_id,
                  );
                  return vr ? { ...task, verification_result: vr } : task;
                }),
              } as any;
            }),
          );
        }

        // Show reward toast if a transaction hash is present
        const txHash: string | undefined = data?.data?.user_tx_hash;
        const tokensEarned: number | undefined = data?.data?.user_tokens_earned;
        if (txHash) {
          const explorerUrl = getTransactionUrl(
            quest.chain === "base" ? "base" : "solana",
            txHash,
          );
          toast({
            title: "Reward received",
            description: tokensEarned
              ? `You earned ${tokensEarned} tokens. View tx: ${explorerUrl}`
              : `Your reward transaction has been submitted. View tx: ${explorerUrl}`,
          });
        }

        // Silent refresh to keep other data updated
        const start = (pageFromUrl - 1) * QUEST_PER_PAGE;
        const result = await getQuests({
          status: showConcludedCampaigns ? undefined : "active",
          creator: creatorParam || undefined,
          reward_system:
            rewardSystemParam === "all"
              ? undefined
              : rewardSystemParam || undefined,
          reward_system_filter:
            rewardSystemFilterParam === "all"
              ? undefined
              : rewardSystemFilterParam || undefined,
          sort_by: sortByParam || undefined,
          sort_order: sortOrderParam || undefined,
          start,
          limit: QUEST_PER_PAGE,
        });
        setQuests(result.quests);
      } catch (error) {
        console.error("verify quest error", error);
      } finally {
        setVerifyingQuestId(null);
      }
    },
    [
      user?.x_handle,
      statusParam,
      creatorParam,
      rewardSystemParam,
      rewardSystemFilterParam,
      pageFromUrl,
      sortByParam,
      sortOrderParam,
      showConcludedCampaigns,
    ],
  );

  useEffect(() => {
    // This effect handles the initial 1-minute delay for the very first verification
    const questsToVerify = quests.filter(
      (q) => hasUnderReviewTask(q) && !lastVerificationTimestamps[q.id],
    );

    if (questsToVerify.length > 0) {
      const timer = setTimeout(() => {
        const questToVerify = questsToVerify[0];
        setLastVerificationTimestamps((prev) => ({
          ...prev,
          [questToVerify.id]: Date.now(),
        }));
        handleVerifyQuest(questToVerify);
      }, 10 * 1000); // 10 seconds delay

      return () => clearTimeout(timer); // Cleanup timer
    }
  }, [
    quests,
    hasUnderReviewTask,
    handleVerifyQuest,
    lastVerificationTimestamps,
  ]);

  // Ensure both sort params exist together, or clear both
  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    const hasSortBy = params.has("sort_by");
    const hasSortOrder = params.has("sort_order");

    // If only one exists, clear both to prevent invalid state
    if ((hasSortBy && !hasSortOrder) || (!hasSortBy && hasSortOrder)) {
      params.delete("sort_by");
      params.delete("sort_order");
      const newUrl = `${pathname}?${params.toString()}`;
      router.replace(newUrl);
    }
  }, [searchParams, pathname, router]);

  const handleOpenTelegramBot = useCallback(async () => {
    if (!isAuthenticated) {
      login();
      return;
    }

    const twitterHandle = getTwitterHandle();
    if (!twitterHandle) return;

    try {
      const response = await fetch("/api/encrypt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: twitterHandle }),
      });

      if (!response.ok) throw new Error("Failed to encrypt handle");

      const { encryptedText } = await response.json();
      window.open(`https://t.me/dopamynfunbot?start=${encryptedText}`, "_blank");
    } catch {
      // silently fail - user can retry from the button
    }
  }, [getTwitterHandle, isAuthenticated, login]);

  return (
    <PageViewport className="table-region-fill">
      <PageSection className="section-heading">
        <PageHeader
          title={
            <span className="flex items-center gap-2.5">
              <PageHeaderIconChip
                iconSrc="/icons/campaigns-antenna.svg"
                className="bg-muted text-red"
              />
              Campaigns
            </span>
          }
          description={
            verifyingQuestId
              ? "Verifying campaign tasks..."
              : "Discover active campaigns, complete tasks, and launch your own campaigns."
          }
          size="md"
          className="mb-0"
          action={
            <div className="flex items-center gap-2">
              <Button
                asChild
                size="sm"
                className="flex h-8 gap-1.5 rounded-full px-3.5 text-[13px] font-medium"
              >
                <Link href="/studio/campaigns/create/new">
                  <Plus className="h-3.5 w-3.5" />
                  Create Campaign
                </Link>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="hidden h-8 gap-1.5 rounded-full px-3 text-[13px] font-medium sm:flex"
                onClick={handleOpenTelegramBot}
              >
                <TgIcon className="h-3.5 w-3.5" />
                <span>Notifications</span>
              </Button>
            </div>
          }
        />
      </PageSection>

      <PageBody className="gap-0">
        <PageSection>
          <QuestsClientFilter
            actionFilterParam={actionFilterParam}
            rewardSystemFilterParam={rewardSystemFilterParam}
            sortByParam={sortByParam}
            sortOrderParam={sortOrderParam}
            statusParam={statusParam}
            viewMode={viewMode}
            onViewModeChange={(nextViewMode) => setViewMode(nextViewMode)}
          />
        </PageSection>

        <PageTableArea className="mt-6 overflow-visible pb-4">
          {loading ? (
            <div className="text-center py-12 flex flex-col items-center justify-center gap-4">
              <Loader2 className="w-8 h-8 animate-spin text-secondary-text" />
              <p className="text-secondary-text text-lg">Loading campaigns...</p>
            </div>
          ) : filteredQuests.length > 0 ? (
            viewMode === "grid" ? (
              <QuestsGrid
                quests={filteredQuests}
                loading={loading}
                user={user}
                isUserEligible={isUserEligible}
                getEligibilityReason={getEligibilityReason}
                openTaskModal={noop}
                hasUnderReviewTask={hasUnderReviewTask}
                verifyingQuestId={verifyingQuestId}
                login={login}
                isProcessing={isProcessing}
                openingTaskModalQuestId={null}
                hasMore={hasMore}
                onLoadMore={loadMore}
                handleSort={handleSort}
                getSortIcon={getSortIcon}
              />
            ) : (
              <QuestsTable
                quests={filteredQuests}
                loading={loading}
                user={user}
                isUserEligible={isUserEligible}
                getEligibilityReason={getEligibilityReason}
                openTaskModal={noop}
                hasUnderReviewTask={hasUnderReviewTask}
                verifyingQuestId={verifyingQuestId}
                login={login}
                isProcessing={isProcessing}
                openingTaskModalQuestId={null}
                hasMore={hasMore}
                onLoadMore={loadMore}
                handleSort={handleSort}
                getSortIcon={getSortIcon}
              />
            )
          ) : (
            <div className="text-center py-12">
              <Trophy className="w-16 h-16 text-light-tertiary mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-light-tertiary mb-2">
                No campaigns found
              </h3>
              <p className="text-muted-foreground mb-4">
                Get started by creating your first campaign
              </p>
              <Button asChild>
                <Link href="/studio/campaigns/create/new">
                  <Plus className="h-4 w-4" />
                  Create Campaign
                </Link>
              </Button>
            </div>
          )}
        </PageTableArea>
      </PageBody>

      <CelebrationModalRoot />
      <TelegramBotJoin />

      {/* Follow X Popup */}
      <FollowXPopup isOpen={shouldShowPopup} onClose={dismissPopup} />
    </PageViewport>
  );
}
