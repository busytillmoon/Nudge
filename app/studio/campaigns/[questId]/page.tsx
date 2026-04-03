"use client";

import { showErrorToast, showSuccessToast } from "@/components/ui/custom-toast";
import { useHeader } from "@/contexts/HeaderContext";
import { useQuestDetailsQuery } from "@/features/campaign/api";
import { QuestNotFound } from "@/features/campaign/components/campaign-not-found";
import { QuestCard } from "@/features/campaign/components/quest-card";
import { useQuestEligibility } from "@/features/campaign/hooks/useQuestEligibility";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import { useUser } from "@/lib/auth/context/user-context";
import { useToast } from "@/hooks/use-toast";
import { APP_URL } from "@/lib/constants";

import { Quest, QuestDetails } from "@/lib/types";
import { useConnectWallet } from "@privy-io/react-auth";
import { Loader2 } from "@/components/icons";
import { use, useCallback, useEffect, useState } from "react";
import { SolanaAtaBanner } from "./-components/solana-ata-banner";
import { QuestTabsContainer } from "./-components/tabs/quest-tabs-container";
import { useAtaStatus } from "./-hook/useAtaStatus";

export default function QuestDetailsPage({
  params,
}: {
  params: Promise<{ questId: string }>;
}) {
  const { connectWallet } = useConnectWallet({
    onSuccess: () => {
      showSuccessToast("Wallet connected successfully!");
    },
    onError: (error) => {
      console.error("Wallet connection error:", error);
      showErrorToast("Failed to connect wallet. Please try again.");
    },
  });

  const { questId: shareableId } = use(params);
  const { setBreadcrumbOverride } = useHeader();
  const { login } = useTwitterDatabaseSync();
  const { user } = useUser();
  const { toast } = useToast();
  const [verifyingQuestId, setVerifyingQuestId] = useState<string | null>(null);

  // React Query for data fetching
  const { data: quest, isLoading: loading, isError, refetch } = useQuestDetailsQuery(shareableId);

  // Eligibility hook
  const { isUserEligible, getEligibilityReason } = useQuestEligibility({
    user,
  });
  const getEligibilityReasonText = useCallback(
    (q: QuestDetails | Quest) => {
      const reason = getEligibilityReason(q);
      return Array.isArray(reason) ? reason.join(", ") : reason;
    },
    [getEligibilityReason]
  );

  // ATA status hook
  const {
    hasAta,
    ataCheckInProgress,
    userSolanaWalletAddress,
    connectedWalletAddress,
    showMissingAtaBackendFlag,
    wallet,
    createAta,
  } = useAtaStatus({ quest: quest ?? null, user });

  const handleVerifyQuest = useCallback((q: QuestDetails | Quest) => {
    setVerifyingQuestId(q.id);
  }, []);

  const campaignName = quest
    ? (quest as { title?: string; quest_title?: string })?.title ||
    (quest as { title?: string; quest_title?: string })?.quest_title ||
    "Campaign"
    : null;

  const handleShareLink = useCallback(async () => {
    const base = `${APP_URL}/studio/campaigns/${shareableId}`;
    const shareUrl = user?.referral_code ? `${base}?referral_code=${user.referral_code}` : base;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast({ title: "Link copied", description: "Share this campaign link to invite others." });
    } catch {
      toast({ title: "Error", description: "Failed to copy link.", variant: "destructive" });
    }
  }, [shareableId, user?.referral_code, toast]);

  useEffect(() => {
    if (campaignName) {
      setBreadcrumbOverride([
        { label: "Campaigns", href: "/studio/campaigns" },
        { label: campaignName },
      ]);
    }
    return () => setBreadcrumbOverride(null);
  }, [campaignName, setBreadcrumbOverride]);

  if (loading) {
    return (
      <div className="min-h-screen bg-primary-bg flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-primary-text">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span className="text-lg font-medium">Loading Data...</span>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen bg-primary-bg flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-primary-text mb-4">
            Something went wrong
          </h1>
          <p className="text-secondary-text mb-6">
            Failed to load campaign details. Please try again.
          </p>
          <button
            onClick={() => refetch()}
            className="px-6 py-3 bg-brand text-secondary-text rounded-xl font-semibold hover:opacity-90 transition-opacity"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!quest) {
    return <QuestNotFound />;
  }

  return (
    <div className="flex flex-col gap-[var(--app-page-gap)] rounded-xl bg-secondary-bg p-2 sm:p-6">
      <div className="mb-0 w-full">
        <QuestCard
          quest={quest}
          user={user}
          isUserEligible={isUserEligible}
          getEligibilityReason={getEligibilityReasonText}
          openTaskModal={() => { }}
          hasUnderReviewTask={() => false}
          handleVerifyQuest={handleVerifyQuest}
          verifyingQuestId={verifyingQuestId}
          login={login}
          isProcessing={false}
          isFullWidth={true}
          onShareLink={handleShareLink}
        />
      </div>

      {/* ATA Banner for Solana quests */}
      <SolanaAtaBanner
        quest={quest}
        hasAta={hasAta}
        ataCheckInProgress={ataCheckInProgress}
        userSolanaWalletAddress={userSolanaWalletAddress}
        connectedWalletAddress={connectedWalletAddress}
        showMissingAtaBackendFlag={showMissingAtaBackendFlag}
        wallet={wallet}
        onConnectWallet={connectWallet}
        onCreateAta={createAta}
      />

      {/* Tabs Section */}
      <QuestTabsContainer
        quest={quest}
        shareableId={shareableId}
        questId={quest.id}
        login={login}
        hasAta={quest.chain === "solana" ? hasAta : true}
      />
    </div>
  );
}
