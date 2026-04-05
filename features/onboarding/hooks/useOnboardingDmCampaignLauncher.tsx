"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { ethers } from "ethers";
import { useRouter } from "next/navigation";
import { useConnectWallet, useWallets } from "@privy-io/react-auth";
import { useToast } from "@/hooks/use-toast";
import { useMultiChainQuest } from "@/hooks/useMultiChainQuest";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { getChainConfig } from "@/lib/chain-config";
import { calculateTotalWithFee } from "@/lib/constants";
import { buildStandaloneDmActionCreatePayload } from "@/features/campaign/addons/dm-service";
import { Step } from "@/features/campaign/components/transaction-modal";
import { readHackathonIcpSession } from "@/features/onboarding/icp-session";

type LaunchOnboardingDmCampaignInput = {
  handle: string;
  budgetAmount: number;
  messageTemplate: string;
  recipientCount: number;
};

type PendingLaunchState = {
  createPayload: Record<string, unknown>;
  feeBaseAmount: number;
  idempotencyKey: string;
  existingQuestId?: string;
};

type FlowStepTitles = {
  save: string;
  approve: string;
  launch: string;
  finalize: string;
};

const SELECTED_CHAIN_ID = "hedera-testnet";
const SELECTED_CHAIN = "hedera";
const SELECTED_CHAIN_LABEL = "Hedera Testnet";
const FINAL_SUCCESS_STEP_TITLE = "DM campaign publishing complete";

// WHBAR on Hedera uses 8 decimals (same as native HBAR), not 6 like USDC.
const WHBAR_DECIMALS = 8;

function getRewardAmount(amount: number) {
  return ethers.parseUnits(calculateTotalWithFee(amount).toFixed(WHBAR_DECIMALS), WHBAR_DECIMALS);
}

function getFlowStepTitles(): FlowStepTitles {
  return {
    save: "Saving DM campaign...",
    approve: "Approving DM payment...",
    launch: "Launching DM campaign...",
    finalize: "Finalizing DM campaign...",
  };
}

function buildFlowSteps(flowSteps: FlowStepTitles): Step[] {
  return [
    {
      title: flowSteps.save,
      status: "pending",
      message: "~10 seconds",
    },
    {
      title: flowSteps.approve,
      status: "pending",
      message: "Confirm in wallet (~30 seconds)",
    },
    {
      title: flowSteps.launch,
      status: "pending",
      message: "Confirm in wallet (~30 seconds)",
    },
    {
      title: flowSteps.finalize,
      status: "pending",
      message: "~5 seconds",
    },
    {
      title: FINAL_SUCCESS_STEP_TITLE,
      status: "pending",
      message: "DM campaign will be live.",
    },
  ];
}

export function useOnboardingDmCampaignLauncher() {
  const router = useRouter();
  const { toast } = useToast();
  const chainConfig = getChainConfig(SELECTED_CHAIN_ID);
  const { wallets } = useWallets();
  const { connectWallet } = useConnectWallet({
    onSuccess: () => {
      toast({
        title: "Wallet connected",
        description: "Your wallet is ready for DM campaign payment.",
      });
    },
    onError: (error) => {
      console.error("Failed to connect wallet for onboarding DM campaign:", error);
      toast({
        title: "Connection Error",
        description: "Failed to connect wallet. Please try again.",
        variant: "destructive",
      });
    },
  });
  const {
    createMultiChainQuest,
    approveTokens,
    checkAllowance,
    walletProvider,
  } = useMultiChainQuest(SELECTED_CHAIN_ID);
  const evmWallet = wallets.find((wallet) => wallet.type === "ethereum");
  const flowSteps = useMemo(() => getFlowStepTitles(), []);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [transactionSteps, setTransactionSteps] = useState<Step[]>(
    buildFlowSteps(flowSteps)
  );
  const [transactionError, setTransactionError] = useState<string | null>(null);
  const [completedQuestId, setCompletedQuestId] = useState<string | null>(null);
  const [pendingRetry, setPendingRetry] = useState<PendingLaunchState | null>(null);
  const pendingRetryRef = useRef<PendingLaunchState | null>(null);

  const setTransactionStepStatus = useCallback(
    (title: string, status: Step["status"], message?: string) => {
      setTransactionSteps((previous) =>
        previous.map((step) =>
          step.title === title
            ? {
                ...step,
                status,
                ...(message !== undefined ? { message } : {}),
              }
            : step
        )
      );
    },
    []
  );

  const resetTransactionState = useCallback(() => {
    setTransactionSteps(buildFlowSteps(flowSteps));
    setTransactionError(null);
    setCompletedQuestId(null);
  }, [flowSteps]);

  const checkRequiredNetwork = useCallback(async () => {
    if (!walletProvider) {
      return true;
    }

    try {
      const network = await walletProvider.getNetwork();
      return network.chainId === BigInt(chainConfig.chainId || 8453);
    } catch (error) {
      console.error("Error checking onboarding DM campaign network:", error);
      return false;
    }
  }, [chainConfig.chainId, walletProvider]);

  const switchToRequiredNetwork = useCallback(async () => {
    if (!evmWallet || !chainConfig.chainId) {
      return;
    }

    await evmWallet.switchChain(chainConfig.chainId);
  }, [chainConfig.chainId, evmWallet]);

  const approvePayment = useCallback(
    async (amount: bigint) => {
      const hasSufficientAllowance = await checkAllowance(
        chainConfig.tokens.usdc,
        amount
      );

      if (hasSufficientAllowance) {
        setTransactionStepStatus(
          flowSteps.approve,
          "success",
          "Token allowance already sufficient."
        );
        return;
      }

      await approveTokens(
        chainConfig.tokens.usdc,
        amount,
        (_step: string, status: Step["status"], message?: string) => {
          setTransactionStepStatus(flowSteps.approve, status, message);
        }
      );
    },
    [
      approveTokens,
      chainConfig.tokens.usdc,
      checkAllowance,
      flowSteps.approve,
      setTransactionStepStatus,
    ]
  );

  const runLaunchFlow = useCallback(
    async ({
      createPayload,
      feeBaseAmount,
      idempotencyKey,
      existingQuestId,
    }: PendingLaunchState) => {
      const rewardAmount = getRewardAmount(feeBaseAmount);
      const deadline = BigInt(
        Math.floor(new Date(String(createPayload.end_date)).getTime() / 1000)
      );
      const maxWinners = BigInt(Number(createPayload.total_users_to_reward) + 1);
      let questId = existingQuestId ? String(existingQuestId) : "";

      if (questId) {
        setTransactionStepStatus(
          flowSteps.save,
          "success",
          "DM campaign already exists in database."
        );
      } else {
        setTransactionStepStatus(
          flowSteps.save,
          "processing",
          "Creating DM campaign in database..."
        );

        const token = await getClerkToken();
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          "x-idempotency-key": idempotencyKey,
        };

        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }

        const response = await fetch("/api/quests/create", {
          method: "POST",
          headers,
          body: JSON.stringify(createPayload),
        });

        if (!response.ok) {
          let errorMessage = "Failed to create DM campaign in database.";
          try {
            const errorData = await response.json();
            errorMessage = errorData.error || errorMessage;
          } catch {
            // Ignore parse failures and use fallback copy.
          }
          setTransactionStepStatus(flowSteps.save, "error", errorMessage);
          throw new Error(errorMessage);
        }

        const responseData = await response.json();
        const createdQuestId =
          responseData?.data?.id ??
          responseData?.data?.quest_id ??
          responseData?.data?.quest?.id ??
          responseData?.data?.addon_quest?.id ??
          responseData?.id ??
          responseData?.quest_id;

        questId = createdQuestId ? String(createdQuestId) : "";

        if (!questId) {
          const errorMessage =
            "Failed to resolve DM campaign ID from create response.";
          setTransactionStepStatus(flowSteps.save, "error", errorMessage);
          throw new Error(errorMessage);
        }

        const nextPendingRetry = {
          createPayload,
          feeBaseAmount,
          idempotencyKey,
          existingQuestId: questId,
        };
        pendingRetryRef.current = nextPendingRetry;
        setPendingRetry(nextPendingRetry);
        setTransactionStepStatus(
          flowSteps.save,
          "success",
          "DM campaign created in database successfully."
        );
      }

      await approvePayment(rewardAmount);

      setTransactionStepStatus(
        flowSteps.launch,
        "processing",
        `Creating DM campaign on ${SELECTED_CHAIN_LABEL}...`
      );

      let txHash = "";
      try {
        const txResult = await createMultiChainQuest({
          questId,
          tokenAddress: chainConfig.tokens.usdc,
          amount: rewardAmount,
          deadline,
          maxWinners,
          onStepChange: (_step, status, message) => {
            setTransactionStepStatus(flowSteps.launch, status, message);
          },
        });
        txHash = txResult.txHash;
      } catch (error) {
        setTransactionStepStatus(
          flowSteps.launch,
          "error",
          "DM campaign launch failed."
        );
        throw error;
      }

      if (!txHash) {
        const errorMessage = "Missing transaction hash from blockchain creation.";
        setTransactionStepStatus(flowSteps.finalize, "error", errorMessage);
        throw new Error(errorMessage);
      }

      setTransactionStepStatus(
        flowSteps.finalize,
        "processing",
        "Updating DM campaign status in database..."
      );

      const updateResponse = await fetch(`/api/quests/${questId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: "active",
          txn_hash: txHash,
          contract_status: 1,
          blockchain: SELECTED_CHAIN,
        }),
      });

      if (!updateResponse.ok) {
        const errorMessage = "Failed to finalize DM campaign in database.";
        setTransactionStepStatus(flowSteps.finalize, "error", errorMessage);
        throw new Error(errorMessage);
      }

      setTransactionStepStatus(
        flowSteps.finalize,
        "success",
        "DM campaign is active."
      );
      setTransactionStepStatus(
        FINAL_SUCCESS_STEP_TITLE,
        "success",
        "DM campaign is live."
      );
      setCompletedQuestId(questId);
      pendingRetryRef.current = null;
      setPendingRetry(null);
      setTransactionError(null);
      toast({
        title: "DM campaign launched",
        description: `Your onboarding DM campaign is live on ${SELECTED_CHAIN_LABEL}.`,
      });
    },
    [
      approvePayment,
      chainConfig.tokens.usdc,
      createMultiChainQuest,
      flowSteps.finalize,
      flowSteps.launch,
      flowSteps.save,
      setTransactionStepStatus,
      toast,
    ]
  );

  const launchCampaign = useCallback(
    async ({
      handle,
      budgetAmount,
      messageTemplate,
      recipientCount,
    }: LaunchOnboardingDmCampaignInput) => {
      if (budgetAmount <= 0 || recipientCount <= 0 || !messageTemplate.trim()) {
        return;
      }

      if (!evmWallet) {
        await connectWallet();
        return;
      }

      const isCorrectNetwork = await checkRequiredNetwork();
      if (!isCorrectNetwork) {
        await switchToRequiredNetwork();
        return;
      }

      const startDate = new Date();
      const endDate = new Date(startDate.getTime() + 3 * 24 * 60 * 60 * 1000);
      const icpSession = readHackathonIcpSession(handle);
      const icpBioSearchQuery =
        icpSession?.directoryFilters?.status === "ready"
          ? (icpSession.directoryFilters.bioSearchQuery ?? null)
          : null;
      const createPayload = buildStandaloneDmActionCreatePayload({
        creatorXHandle: handle,
        title: `DM outreach for @${handle.replace(/^@+/, "")}`,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        rewardPool: budgetAmount,
        tokenAddress: chainConfig.tokens.usdc,
        selectedChain: SELECTED_CHAIN,
        defaultMessage: messageTemplate,
        totalUsersToReward: recipientCount,
        icpBioSearchQuery,
      });
      const pendingLaunch = {
        createPayload,
        feeBaseAmount: budgetAmount,
        idempotencyKey: crypto.randomUUID(),
      };

      pendingRetryRef.current = pendingLaunch;
      setPendingRetry(pendingLaunch);
      setIsSubmitting(true);
      setIsTransactionModalOpen(true);
      setTransactionError(null);
      setTransactionSteps(buildFlowSteps(flowSteps));

      try {
        await runLaunchFlow(pendingLaunch);
      } catch (error: unknown) {
        console.error("Failed to launch onboarding DM campaign:", error);
        setTransactionError(
          error instanceof Error
            ? error.message
            : "DM campaign launch failed."
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      chainConfig.tokens.usdc,
      checkRequiredNetwork,
      connectWallet,
      evmWallet,
      flowSteps,
      runLaunchFlow,
      switchToRequiredNetwork,
    ]
  );

  const retryLaunch = useCallback(async () => {
    if (!pendingRetryRef.current) {
      return;
    }

    if (!evmWallet) {
      await connectWallet();
      return;
    }

    const isCorrectNetwork = await checkRequiredNetwork();
    if (!isCorrectNetwork) {
      await switchToRequiredNetwork();
      return;
    }

    setIsSubmitting(true);
    setTransactionError(null);
    setTransactionSteps(buildFlowSteps(flowSteps));

    try {
      await runLaunchFlow(pendingRetryRef.current);
    } catch (error: unknown) {
      console.error("Failed to retry onboarding DM campaign launch:", error);
      setTransactionError(
        error instanceof Error
          ? error.message
          : "DM campaign retry failed."
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [
    checkRequiredNetwork,
    connectWallet,
    evmWallet,
    flowSteps,
    runLaunchFlow,
    switchToRequiredNetwork,
  ]);

  const closeTransactionModal = useCallback(() => {
    setIsTransactionModalOpen(false);

    if (completedQuestId) {
      router.push(`/studio/campaigns/${completedQuestId}`);
      return;
    }

    resetTransactionState();
  }, [completedQuestId, resetTransactionState, router]);

  return {
    closeTransactionModal,
    isSubmitting,
    isTransactionModalOpen,
    launchCampaign,
    retryLaunch,
    transactionError,
    transactionSteps,
  };
}
