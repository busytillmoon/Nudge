"use client";

import { useToast } from "@/hooks/use-toast";
import { useMultiChainQuest } from "@/hooks/useMultiChainQuest";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { getChainConfig } from "@/lib/chain-config";
import { QuestDetails } from "@/lib/types";
import { calculateTotalWithFee } from "@/lib/constants";
import { useConnectWallet, useWallets } from "@privy-io/react-auth";
import { useWallets as useSolanaWallets } from "@privy-io/react-auth/solana";
import { useCallback, useMemo, useRef, useState } from "react";
import { ethers } from "ethers";
import { Step } from "@/features/campaign/components/transaction-modal";
import { buildDmServiceAddonCreatePayload } from "@/features/campaign/addons/dm-service";
import { DmServiceCampaignConfig } from "@/features/campaign/create/addons-rules";

type QuestFlowStepTitles = {
  save: string;
  approve?: string;
  launch: string;
  finalize: string;
};

type PendingDmAddonRetry = {
  addonQuestId?: string;
  createPayload: Record<string, unknown>;
  feeBaseAmount: number;
  selectedChain: "base" | "solana";
  isBaseChain: boolean;
  flowSteps: QuestFlowStepTitles;
  idempotencyKey: string;
};

const FINAL_SUCCESS_STEP_TITLE = "DM service publishing complete";
const DM_ADDON_CREATE_OPERATION_SCOPE = "quest_dm_addon_create";

const getFlowStepTitles = (
  flowLabel: string,
  isBaseChain: boolean
): QuestFlowStepTitles => ({
  save: `Saving ${flowLabel} campaign...`,
  approve: isBaseChain ? `Approving ${flowLabel} payment...` : undefined,
  launch: `Launching ${flowLabel} campaign...`,
  finalize: `Finalizing ${flowLabel} campaign...`,
});

const buildFlowSteps = (flowSteps: QuestFlowStepTitles): Step[] => [
  {
    title: flowSteps.save,
    status: "pending",
    message: "~10 seconds",
  },
  ...(flowSteps.approve
    ? [
        {
          title: flowSteps.approve,
          status: "pending" as const,
          message: "Confirm in wallet (~30 seconds)",
        },
      ]
    : []),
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
    message: "DM service will be live.",
  },
];

const getRewardAmountForChain = (
  feeBaseAmount: number,
  isBaseChain: boolean
): bigint =>
  isBaseChain
    ? ethers.parseUnits(calculateTotalWithFee(feeBaseAmount).toFixed(6), 6)
    : BigInt(Math.floor(calculateTotalWithFee(feeBaseAmount) * 1_000_000));

function getQuestChainId(chain?: QuestDetails["chain"]) {
  return chain === "solana" ? "solana-mainnet" : "base-mainnet";
}

function useDmServiceAddonPublisher({
  quest,
  onSuccess,
}: {
  quest: QuestDetails;
  onSuccess?: () => Promise<void> | void;
}) {
  const { toast } = useToast();
  const { connectWallet } = useConnectWallet({
    onSuccess: () => {
      toast({
        title: "Wallet connected",
        description: "Your wallet is ready for DM service payment.",
      });
    },
    onError: (error) => {
      console.error("Failed to connect wallet for DM service:", error);
      toast({
        title: "Connection Error",
        description: "Failed to connect wallet. Please try again.",
        variant: "destructive",
      });
    },
  });
  const selectedChainId = useMemo(() => getQuestChainId(quest.chain), [quest.chain]);
  const chainConfig = getChainConfig(selectedChainId);
  const {
    createMultiChainQuest: createQuestUnified,
    approveTokens,
    checkAllowance,
    walletProvider,
    ensureInitialized,
  } = useMultiChainQuest(selectedChainId);
  const { wallets } = useWallets();
  const { wallets: solanaWallets } = useSolanaWallets();

  const evmWallet = wallets.find((wallet) => wallet.type === "ethereum");
  const solanaWallet = solanaWallets.find(
    (wallet) => wallet.address !== undefined && wallet.address !== null
  );

  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [transactionSteps, setTransactionSteps] = useState<Step[]>(
    buildFlowSteps(getFlowStepTitles("DM service", quest.chain !== "solana"))
  );
  const [transactionError, setTransactionError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingRetry, setPendingRetry] = useState<PendingDmAddonRetry | null>(null);
  const pendingRetryRef = useRef<PendingDmAddonRetry | null>(null);

  const isBaseChain = quest.chain !== "solana";

  const setTransactionStepStatus = useCallback(
    (title: string, status: Step["status"], message?: string) => {
      setTransactionSteps((prevSteps) =>
        prevSteps.map((step) =>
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

  const resetTransactionSteps = useCallback(() => {
    setTransactionSteps(buildFlowSteps(getFlowStepTitles("DM service", isBaseChain)));
  }, [isBaseChain]);

  const markFinalStepSuccess = useCallback(
    (message: string) => {
      setTransactionStepStatus(FINAL_SUCCESS_STEP_TITLE, "success", message);
    },
    [setTransactionStepStatus]
  );

  const isAppropriateWalletConnected = useCallback(() => {
    if (chainConfig.type === "EVM") {
      return !!evmWallet;
    }

    if (chainConfig.type === "SOLANA") {
      return !!solanaWallet;
    }

    return false;
  }, [chainConfig.type, evmWallet, solanaWallet]);

  const checkRequiredNetwork = useCallback(async () => {
    if (chainConfig.type !== "EVM" || !walletProvider) {
      return true;
    }

    try {
      const network = await walletProvider.getNetwork();
      return network.chainId === BigInt(chainConfig.chainId || 8453);
    } catch (error) {
      console.error("Error checking network:", error);
      return false;
    }
  }, [chainConfig.chainId, chainConfig.type, walletProvider]);

  const switchToRequiredNetwork = useCallback(async () => {
    if (chainConfig.type !== "EVM" || !evmWallet || !chainConfig.chainId) {
      return;
    }

    await evmWallet.switchChain(chainConfig.chainId);
  }, [chainConfig.chainId, chainConfig.type, evmWallet]);

  const approveBasePaymentAmount = useCallback(
    async ({
      amount,
      stepTitle,
    }: {
      amount: bigint;
      stepTitle: string;
    }) => {
      if (amount <= BigInt(0)) {
        setTransactionStepStatus(stepTitle, "success", "No token approval required.");
        return;
      }

      const hasSufficientAllowance = await checkAllowance(
        chainConfig.tokens.usdc,
        amount
      );

      if (hasSufficientAllowance) {
        setTransactionStepStatus(
          stepTitle,
          "success",
          "Token allowance already sufficient."
        );
        return;
      }

      await approveTokens(
        chainConfig.tokens.usdc,
        amount,
        (_step: string, status: Step["status"], message?: string) => {
          setTransactionStepStatus(stepTitle, status, message);
        }
      );
    },
    [approveTokens, chainConfig.tokens.usdc, checkAllowance, setTransactionStepStatus]
  );

  const publishQuestFlow = useCallback(
    async ({
      parentQuestId,
      createPayload,
      feeBaseAmount,
      selectedChain,
      isBaseChain,
      flowSteps,
      idempotencyKey,
      existingAddonQuestId,
    }: {
      parentQuestId: string;
      createPayload: Record<string, unknown>;
      feeBaseAmount: number;
      selectedChain: "base" | "solana";
      isBaseChain: boolean;
      flowSteps: QuestFlowStepTitles;
      idempotencyKey: string;
      existingAddonQuestId?: string;
    }) => {
      const rewardAmount = getRewardAmountForChain(feeBaseAmount, isBaseChain);
      const deadline = BigInt(
        Math.floor(new Date(String(createPayload.end_date)).getTime() / 1000)
      );
      const maxWinners = BigInt(Number(createPayload.total_users_to_reward) + 1);
      let addonQuestId = existingAddonQuestId ? String(existingAddonQuestId) : "";

      if (addonQuestId) {
        setTransactionStepStatus(
          flowSteps.save,
          "success",
          "DM service campaign already exists in database."
        );
      } else {
        setTransactionStepStatus(
          flowSteps.save,
          "processing",
          "Creating campaign in database..."
        );

        const token = await getClerkToken();
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };

        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }

        headers["x-idempotency-key"] = idempotencyKey;
        headers["x-operation-scope"] = DM_ADDON_CREATE_OPERATION_SCOPE;

        const apiResponse = await fetch(`/api/quests/${parentQuestId}/addons/action`, {
          method: "POST",
          headers,
          body: JSON.stringify(createPayload),
        });

        if (!apiResponse.ok) {
          let errorMessage = "Failed to create DM service campaign in database";
          try {
            const errorData = await apiResponse.json();
            errorMessage = errorData.error || errorMessage;
          } catch {
            // Ignore parse errors.
          }
          setTransactionStepStatus(flowSteps.save, "error", errorMessage);
          throw new Error(errorMessage);
        }

        const apiData = await apiResponse.json();
        const createdQuestId =
          apiData?.data?.id ??
          apiData?.data?.quest_id ??
          apiData?.data?.quest?.id ??
          apiData?.data?.addon_quest?.id ??
          apiData?.id ??
          apiData?.quest_id;

        addonQuestId = createdQuestId ? String(createdQuestId) : "";

        if (!addonQuestId) {
          const errorMessage =
            "Failed to resolve DM service campaign ID from create response.";
          setTransactionStepStatus(flowSteps.save, "error", errorMessage);
          throw new Error(errorMessage);
        }

        const nextRetryState: PendingDmAddonRetry = {
          addonQuestId,
          createPayload,
          feeBaseAmount,
          selectedChain,
          isBaseChain,
          flowSteps,
          idempotencyKey,
        };
        pendingRetryRef.current = nextRetryState;
        setPendingRetry(nextRetryState);

        setTransactionStepStatus(
          flowSteps.save,
          "success",
          "DM service campaign created in database successfully."
        );
      }

      let txHash = "";
      let questAccountAddress: string | undefined;

      if (isBaseChain) {
        if (flowSteps.approve) {
          await approveBasePaymentAmount({
            amount: rewardAmount,
            stepTitle: flowSteps.approve,
          });
        }

        setTransactionStepStatus(
          flowSteps.launch,
          "processing",
          `Creating DM service campaign on ${selectedChain} blockchain...`
        );

        try {
          const txResult = await createQuestUnified({
            questId: addonQuestId,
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
          setTransactionStepStatus(flowSteps.launch, "error", "DM service campaign launch failed.");
          throw error;
        }
      } else {
        setTransactionStepStatus(
          flowSteps.launch,
          "processing",
          `Creating DM service campaign on ${selectedChain} blockchain...`
        );

        await ensureInitialized();

        try {
          const txResult = await createQuestUnified({
            questId: addonQuestId,
            tokenAddress: chainConfig.tokens.usdc,
            amount: rewardAmount,
            deadline,
            maxWinners,
            onStepChange: (_step, status, message) => {
              setTransactionStepStatus(flowSteps.launch, status, message);
            },
          });
          txHash = txResult.txHash;
          questAccountAddress = txResult.questAccountAddress;
        } catch (error) {
          setTransactionStepStatus(flowSteps.launch, "error", "DM service campaign launch failed.");
          throw error;
        }
      }

      if (!txHash) {
        const errorMessage = "Missing transaction hash from blockchain creation.";
        setTransactionStepStatus(flowSteps.finalize, "error", errorMessage);
        throw new Error(errorMessage);
      }

      setTransactionStepStatus(
        flowSteps.finalize,
        "processing",
        "Updating campaign status in database..."
      );

      const updatePayload: Record<string, unknown> = {
        status: "active",
        txn_hash: txHash,
        contract_status: 1,
        blockchain: selectedChain,
      };

      if (!isBaseChain && questAccountAddress) {
        updatePayload.quest_account_address = questAccountAddress;
      }

      const updateResponse = await fetch(`/api/quests/${addonQuestId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updatePayload),
      });

      if (!updateResponse.ok) {
        const errorMessage = "Failed to finalize DM service campaign in database.";
        setTransactionStepStatus(flowSteps.finalize, "error", errorMessage);
        throw new Error(errorMessage);
      }

      setTransactionStepStatus(
        flowSteps.finalize,
        "success",
        "DM service campaign is active."
      );

      return { addonQuestId };
    },
    [
      approveBasePaymentAmount,
      chainConfig.tokens.usdc,
      createQuestUnified,
      ensureInitialized,
      setTransactionStepStatus,
    ]
  );

  const resumeDraftAddon = useCallback(
    async ({
      addonId,
      feeBaseAmount,
    }: {
      addonId: string;
      feeBaseAmount: number;
    }) => {
      if (!isAppropriateWalletConnected()) {
        await connectWallet();
        return;
      }

      if (chainConfig.type === "EVM") {
        const isCorrectNetwork = await checkRequiredNetwork();
        if (!isCorrectNetwork) {
          await switchToRequiredNetwork();
          return;
        }
      }

      const selectedChain = quest.chain === "solana" ? "solana" : "base";
      const flowSteps = getFlowStepTitles("DM service", isBaseChain);
      const resumeRetryState: PendingDmAddonRetry = {
        addonQuestId: addonId,
        createPayload: {
          end_date: quest.end_date,
          total_users_to_reward: quest.total_users_to_reward,
        },
        feeBaseAmount,
        selectedChain,
        isBaseChain,
        flowSteps,
        idempotencyKey: crypto.randomUUID(),
      };

      pendingRetryRef.current = resumeRetryState;
      setPendingRetry(resumeRetryState);
      setTransactionError(null);
      setIsSubmitting(true);
      setIsTransactionModalOpen(true);
      setTransactionSteps(buildFlowSteps(flowSteps));

      try {
        await publishQuestFlow({
          parentQuestId: quest.id,
          createPayload: resumeRetryState.createPayload,
          feeBaseAmount,
          selectedChain,
          isBaseChain,
          flowSteps,
          idempotencyKey: resumeRetryState.idempotencyKey,
          existingAddonQuestId: addonId,
        });

        markFinalStepSuccess("Campaign and DM service are live.");
        pendingRetryRef.current = null;
        setPendingRetry(null);
        setTransactionError(null);
        await onSuccess?.();
      } catch (error: unknown) {
        console.error("Failed to resume DM service add-on:", error);
        setTransactionError(
          error instanceof Error
            ? error.message
            : "DM service resume failed."
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      chainConfig.type,
      checkRequiredNetwork,
      connectWallet,
      isAppropriateWalletConnected,
      isBaseChain,
      markFinalStepSuccess,
      publishQuestFlow,
      quest,
      switchToRequiredNetwork,
      onSuccess,
    ]
  );

  const launchDmService = useCallback(
    async ({
      feeBaseAmount,
      addonCampaign,
      dmRewardPerAction,
      dmDopePointsPerAction,
      dmReachCount,
      dmMessage,
    }: {
      feeBaseAmount: number;
      addonCampaign?: DmServiceCampaignConfig;
      dmRewardPerAction?: number | null;
      dmDopePointsPerAction?: number | null;
      dmReachCount?: number | null;
      dmMessage?: string;
    }) => {
      if (feeBaseAmount <= 0) {
        toast({
          title: "Add-on Not Available",
          description: "DM service requires at least one eligible KOL.",
          variant: "destructive",
        });
        return;
      }

      if (!isAppropriateWalletConnected()) {
        await connectWallet();
        return;
      }

      if (chainConfig.type === "EVM") {
        const isCorrectNetwork = await checkRequiredNetwork();
        if (!isCorrectNetwork) {
          await switchToRequiredNetwork();
          return;
        }
      }

      const selectedChain = quest.chain === "solana" ? "solana" : "base";
      const flowSteps = getFlowStepTitles("DM service", isBaseChain);
      const createPayload = buildDmServiceAddonCreatePayload({
        campaign: {
          creator_x_handle: quest.creator_x_handle,
          title: quest.title,
          start_date: quest.start_date,
          end_date: quest.end_date,
          eligibleKolListData:
            quest.eligible_kol_list && quest.eligible_kol_list.length > 0
              ? quest.eligible_kol_list
              : quest.kol_data,
          addon_campaign: addonCampaign,
        },
        rewardPool: feeBaseAmount,
        selectedChain,
        tokenAddress: chainConfig.tokens.usdc,
        defaultMessage: dmMessage,
        submitValues: {
          addons: {
            dm_reward_per_action:
              dmRewardPerAction ??
              (typeof quest.addons === "object" &&
              quest.addons !== null &&
              "dm_reward_per_action" in quest.addons
                ? (quest.addons as { dm_reward_per_action?: number | null })
                    .dm_reward_per_action
                : null),
            dm_dope_points_per_action:
              dmDopePointsPerAction ??
              (typeof quest.addons === "object" &&
              quest.addons !== null &&
              "dm_dope_points_per_action" in quest.addons
                ? (quest.addons as {
                    dm_dope_points_per_action?: number | null;
                  }).dm_dope_points_per_action
                : null),
            dm_reach_count: dmReachCount ?? null,
          },
        },
      });

      const idempotencyKey = pendingRetryRef.current?.idempotencyKey || crypto.randomUUID();
      const nextRetryState: PendingDmAddonRetry = {
        addonQuestId: pendingRetryRef.current?.addonQuestId,
        createPayload,
        feeBaseAmount,
        selectedChain,
        isBaseChain,
        flowSteps,
        idempotencyKey,
      };

      pendingRetryRef.current = nextRetryState;
      setPendingRetry(nextRetryState);
      setTransactionError(null);
      setIsSubmitting(true);
      setIsTransactionModalOpen(true);
      setTransactionSteps(buildFlowSteps(flowSteps));

      try {
        await publishQuestFlow({
          parentQuestId: quest.id,
          createPayload,
          feeBaseAmount,
          selectedChain,
          isBaseChain,
          flowSteps,
          idempotencyKey,
          existingAddonQuestId: pendingRetryRef.current?.addonQuestId,
        });

        markFinalStepSuccess("Campaign and DM service are live.");
        pendingRetryRef.current = null;
        setPendingRetry(null);
        setTransactionError(null);
        await onSuccess?.();
      } catch (error: unknown) {
        console.error("Failed to launch DM service add-on:", error);
        setTransactionError(
          error instanceof Error
            ? error.message
            : "Campaign is live, but DM service failed."
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      chainConfig.tokens.usdc,
      chainConfig.type,
      checkRequiredNetwork,
      connectWallet,
      isAppropriateWalletConnected,
      isBaseChain,
      markFinalStepSuccess,
      publishQuestFlow,
      quest,
      switchToRequiredNetwork,
      toast,
      onSuccess,
    ]
  );

  const retryLaunch = useCallback(async () => {
    if (!pendingRetryRef.current) {
      return;
    }

    const currentRetry = pendingRetryRef.current;
    setTransactionError(null);
    setIsSubmitting(true);
    setTransactionSteps(buildFlowSteps(currentRetry.flowSteps));

    try {
      await publishQuestFlow({
        parentQuestId: quest.id,
        createPayload: currentRetry.createPayload,
        feeBaseAmount: currentRetry.feeBaseAmount,
        selectedChain: currentRetry.selectedChain,
        isBaseChain: currentRetry.isBaseChain,
        flowSteps: currentRetry.flowSteps,
        idempotencyKey: currentRetry.idempotencyKey,
        existingAddonQuestId: currentRetry.addonQuestId,
      });

      markFinalStepSuccess("Campaign and DM service are live.");
      pendingRetryRef.current = null;
      setPendingRetry(null);
      setTransactionError(null);
      await onSuccess?.();
    } catch (error: unknown) {
      console.error("Failed to retry DM service add-on:", error);
      setTransactionError(
        error instanceof Error
          ? error.message
          : "Campaign is live, but DM service retry failed."
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [markFinalStepSuccess, onSuccess, publishQuestFlow, quest.id]);

  const closeTransactionModal = useCallback(() => {
    setIsTransactionModalOpen(false);
    if (!pendingRetryRef.current) {
      setTransactionError(null);
      resetTransactionSteps();
    }
  }, [resetTransactionSteps]);

  return {
    chainConfig,
    isSubmitting,
    isTransactionModalOpen,
    transactionSteps,
    transactionError,
    launchDmService,
    resumeDraftAddon,
    retryLaunch,
    closeTransactionModal,
    isAppropriateWalletConnected,
    pendingRetry,
  };
}

export { useDmServiceAddonPublisher };
