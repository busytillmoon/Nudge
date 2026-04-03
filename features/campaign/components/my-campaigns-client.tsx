"use client";

import { QuestsGrid } from "@/features/campaign/components/quests-grid";
import { useUser } from "@/lib/auth/context/user-context";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import { Quest, QuestTask } from "@/lib/types";
import { ChevronDown, ChevronUp, Loader2, Plus, Trophy } from "@/components/icons";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { SearchModal } from "./search-modal";
import { useToast } from "@/hooks/use-toast";
import { getTransactionUrl } from "@/lib/utils";
import { useJobActions } from "@/contexts/JobContext";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  questsSorter,
  getQuests,
  useQuestsInfiniteQuery,
} from "@/features/campaign/api";
import { noop } from "@tanstack/react-table";
import { CelebrationModalRoot } from "./celebration-modal";
import { MyCampaignsFilter } from "./my-campaigns-filter";
import { useQuestEligibility } from "@/features/campaign/hooks/useQuestEligibility";
import { PageHeader, PageHeaderIconChip } from "@/components/ui/page-header";

const QUEST_PER_PAGE = 10;

interface SortConfig {
  key: "reward_amount" | "claimed_by" | "time_left" | null;
  direction: "asc" | "desc";
}

export function MyCampaignsClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const isMobile = useIsMobile();

  // Extract filter values from searchParams
  const statusParam = searchParams.get("status");
  const creatorParam = searchParams.get("creator");
  const rewardSystemParam = searchParams.get("reward_system");
  const rewardSystemFilterParam = searchParams.get("reward_system_filter");
  const participatedParam = searchParams.get("participated");
  const eligibleParam = searchParams.get("eligible");
  const missedParam = searchParams.get("missed");
  const sortByParam = searchParams.get("sort_by");
  const sortOrderParam = searchParams.get("sort_order") as
    | "asc"
    | "desc"
    | null;

  const [verifyingQuestId, setVerifyingQuestId] = useState<string | null>(null);
  const [lastVerificationTimestamps, setLastVerificationTimestamps] = useState<
    Record<string, number>
  >({});

  const [pageFromUrl, setPageFromUrl] = useState(1);
  const { user } = useUser();
  const { isUserEligible, getEligibilityReason } = useQuestEligibility({ user });
  const { login, isProcessing } = useTwitterDatabaseSync();
  const { toast } = useToast();
  const { upsertJob } = useJobActions();
  const [showSearchModal, setShowSearchModal] = useState(false);

  // Data fetching using shared hook
  const [quests__, setQuests] = useState<Quest[]>([]);
  const {
    data,
    isLoading: loading,
    fetchNextPage: loadMore,
    hasNextPage: hasMore,
  } = useQuestsInfiniteQuery({
    statusParam,
    creatorParam,
    rewardSystemParam,
    rewardSystemFilterParam,
    participatedParam,
    eligibleParam,
    missedParam,
    sortByParam,
    sortOrderParam,
    limit: QUEST_PER_PAGE,
  });

  const quests = useMemo(
    () => data?.pages.flatMap((page) => page) ?? [],
    [data],
  );

  // Sorting state
  const [isSorting, setIsSorting] = useState(false);
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    key: null,
    direction: "asc",
  });

  const sortedQuests = useMemo(() => {
    return quests.toSorted(questsSorter(sortConfig.key, sortConfig.direction));
  }, [quests, sortConfig.key, sortConfig.direction]);

  // Handle sort column click
  const handleSort = useCallback((key: SortConfig["key"]) => {
    setIsSorting(true);
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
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
          `/api/quests/verification/quest/${encodeURIComponent(quest.id)}/verify`,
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
          status: statusParam === "all" ? undefined : statusParam || undefined,
          creator: creatorParam || undefined,
          reward_system:
            rewardSystemParam === "all" ? undefined : rewardSystemParam || undefined,
          participated: participatedParam || undefined,
          eligible: eligibleParam === "true" ? true : undefined,
          missed: missedParam === "true" ? true : undefined,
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
      participatedParam,
      eligibleParam,
      missedParam,
      upsertJob,
      toast,
    ],
  );

  // Auto-verify quests with tasks under review
  useEffect(() => {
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

      return () => clearTimeout(timer);
    }
  }, [quests, hasUnderReviewTask, handleVerifyQuest, lastVerificationTimestamps]);

  // Ensure both sort params exist together, or clear both
  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    const hasSortBy = params.has("sort_by");
    const hasSortOrder = params.has("sort_order");

    if ((hasSortBy && !hasSortOrder) || (!hasSortBy && hasSortOrder)) {
      params.delete("sort_by");
      params.delete("sort_order");
      const newUrl = `${pathname}?${params.toString()}`;
      router.replace(newUrl);
    }
  }, [searchParams, pathname, router]);

  return (
    <div>
      <div className="min-h-screen">
        {/* Header Section */}
        <PageHeader
          title={
            <span className="flex items-center gap-2.5">
              <PageHeaderIconChip iconSrc="/icons/dopamyn-sidebar-15.svg" />
              My Campaigns
            </span>
          }
          size="md"
          className="mb-4"
          description={
            verifyingQuestId
              ? "Verifying campaign tasks..."
              : "Track campaigns you've launched, monitor participation, and manage rewards in one place."
          }
          action={
            user ? (
              <div className="flex flex-row gap-2 sm:w-auto">
                <Link href="/studio/campaigns/strategies" className="flex sm:flex-none">
                  <Button variant={"secondary"} size={"sm"}>
                    <span>{isMobile ? "Create" : "Create Campaign"}</span>
                    <Plus className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            ) : (
              <Button
                variant={"secondary"}
                onClick={login}
                disabled={isProcessing}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <span>{isMobile ? "Create" : "Create Campaign"}</span>
                    <Plus className="w-4 h-4" />
                  </>
                )}
              </Button>
            )
          }
        />

        {/* Filters Toolbar - Using dedicated My Campaigns filter */}
        <MyCampaignsFilter
          statusParam={statusParam}
          creatorParam={creatorParam}
          rewardSystemFilterParam={rewardSystemFilterParam}
          sortByParam={sortByParam}
          sortOrderParam={sortOrderParam}
          onSearchClick={() => setShowSearchModal(true)}
        />

        {/* Grid Section */}
        <div className="">
          {loading ? (
            <div className="text-center py-12 flex flex-col items-center justify-center gap-4">
              <Loader2 className="w-8 h-8 animate-spin text-secondary-text" />
              <p className="text-secondary-text text-lg">
                Loading campaigns...
              </p>
            </div>
          ) : quests && quests.length > 0 ? (
            <QuestsGrid
              quests={sortedQuests}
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
            <div className="text-center py-12">
              <Trophy className="w-16 h-16 text-light-tertiary mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-light-tertiary mb-2">
                No campaigns found
              </h3>
              <p className="text-muted-foreground mb-4">
                Get started by creating your first campaign
              </p>
            </div>
          )}
        </div>

        <CelebrationModalRoot />

        {/* Quest Search Modal */}
        <SearchModal open={showSearchModal} onOpenChange={setShowSearchModal} />
      </div>
    </div>
  );
}
