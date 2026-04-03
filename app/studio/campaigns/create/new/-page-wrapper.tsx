"use client";

import { TemplateEditModal } from "@/features/campaign/template/components/template-edit-modal";
import {
  Step,
  TransactionModal,
} from "@/features/campaign/components/transaction-modal";
import { AppLoaderIcon } from "@/components/icons/app-loader-icon";
import { PromotionalBanner } from "@/components/PromotionalBanner";
import { Stepper } from "@/components/stepper";
import { SuccessPopup } from "@/components/SuccessPopup";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { toast } from "@/hooks/use-toast";
import { updateQuestDetails } from "@/features/campaign/api";
import { SaveCampaignDraftButton } from "@/features/campaign/components/update-campaign-button";
import { CampaignForm } from "@/features/campaign/create/components/form";
import { Step1 } from "@/features/campaign/create/components/form-step-1";
import { Step2 } from "@/features/campaign/create/components/form-step-2";
import { StepAddons } from "@/features/campaign/create/components/form-step-addons";
import { Step3 } from "@/features/campaign/create/components/form-step-3";
import { buildDmServiceAddonCreatePayload } from "@/features/campaign/addons/dm-service";
import {
  ERROR_MIN_REWARD_RAFFLE,
  validateMinRewardRaffle,
  validateMinPer4HhourRewardRaffle,
} from "@/features/campaign/domain";
import { fromCampaign } from "@/features/campaign/dto";
import { getDynamicMinRewardPerUser } from "@/features/campaign/helpers";
import { campaignSchema, TCampaign } from "@/features/campaign/schema";
import {
  DEFAULT_CAMPAIGN_ADDONS,
  DEFAULT_DM_SERVICE_CAMPAIGN_CONFIG,
  getCampaignAddonsAmount,
  isAddonsStepAvailable,
  isCampaignAddonAvailable,
  normalizeCampaignAddons,
  normalizeCampaignAddonsConfig,
} from "@/features/campaign/create/addons-rules";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAutoSaveDraft } from "@/hooks/useAutoSaveDraft";
import { useMultiChainQuest } from "@/hooks/useMultiChainQuest";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import {
  getAvailableChains,
  getChainConfig,
  getDefaultChain,
} from "@/lib/chain-config";
import {
  calculateServiceFee,
  calculateTotalWithFee,
  MIN_DM_REWARD_DISPLAY,
  MIN_REWARD_POOL,
  SERVICE_FEE_PERCENT,
} from "@/lib/constants";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { isDateLessThan } from "@/lib/date.utils";
import {
  createDraft,
  deleteDraft,
  getDraft,
  QuestFormData,
  updateDraft,
} from "@/lib/draftManager";
import { getTemplateById } from "@/lib/questTemplates";
import { CreateQuestResult } from "@/lib/solana-types";
import { normalizeXHandle } from "@/lib/x-handle";
import { zodResolver } from "@hookform/resolvers/zod";
import { useConnectWallet, useWallets } from "@privy-io/react-auth";
import { useWallets as useSolanaWallets } from "@privy-io/react-auth/solana";
import { addDays, isValid } from "date-fns";
import { ethers } from "ethers";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from "@/components/icons";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCampaignModals } from "./hooks/useCampaignModals";
import { useForm, useWatch } from "react-hook-form";
import * as z from "zod";
import { campaignTaskSchema } from "@/features/campaign/schema";

// ERC20 ABI for balance checking
// const ERC20_ABI = [
//   "function balanceOf(address owner) view returns (uint256)",
//   "function decimals() view returns (uint8)",
// ];

const toIsoUtcString = (date: Date): string => {
  return date.toISOString();
};

// Compute the dynamic minimum reward per user based on number of tasks
// Rules:
// - Per user must be at least $0.2
// - Per task must be at least $0.1, so e.g. 3 tasks => $0.3 minimum per user
// - With 1–2 tasks, the per-user minimum remains $0.2

// Helper function to validate end date is after start date
const isEndDateValid = (
  startDate: string | undefined,
  endDate: string | undefined,
): boolean => {
  if (!startDate || !endDate) return true;

  return isDateLessThan(startDate, endDate);
};

const formSchema = campaignSchema
  .refine(
    (data) => {
      if (!data.start_date || !data.end_date) return true;
      const start = new Date(data.start_date);
      const end = new Date(data.end_date);
      return end > start;
    },
    {
      path: ["end_date"],
      message: "End date must be after start date",
    },
  )
  .refine(
    (data) => {
      if (data.reward_system === "custom" && data.kolListData) {
        const totalKolAmount = data.kolListData.reduce(
          (sum, kol) => sum + kol.amount,
          0,
        );
        return Math.abs(totalKolAmount - data.reward_pool) < 0.01; // Allow small floating point differences
      }
      return true;
    },
    {
      path: ["reward_pool"],
      message: "Reward pool must match the total amount in the KOL list",
    },
  )
  .refine(
    (data) => {
      if (data.reward_system === "custom" && data.kolListData) {
        return data.total_users_to_reward === data.kolListData.length;
      }
      return true;
    },
    {
      path: ["total_users_to_reward"],
      message:
        "Total users to reward must match the number of KOLs in the list",
    },
  )
  .refine(
    (data) => {
      // For first_come and raffle: check reward per winner
      if (
        (data.reward_system === "first_come" ||
          data.reward_system === "raffle") &&
        data.reward_pool > 0 &&
        data.total_users_to_reward > 0
      ) {
        const taskCount = data.tasks?.length ?? 0;
        const minPerUser = getDynamicMinRewardPerUser(taskCount);
        const rewardPerWinner = data.reward_pool / data.total_users_to_reward;
        return rewardPerWinner >= minPerUser;
      }
      // For custom: check each KOL's amount
      if (data.reward_system === "custom" && data.kolListData) {
        const taskCount = data.tasks?.length ?? 0;
        const minPerUser = getDynamicMinRewardPerUser(taskCount);
        return data.kolListData.every((kol) => kol.amount >= minPerUser);
      }
      return true;
    },
    {
      path: ["reward_pool"],
      message:
        "Reward per user is too low. It must be at least $0.2 per user and $0.1 per task (e.g. 3 tasks ⇒ $0.3 per user).",
    },
  )
  .refine((data) => validateMinRewardRaffle(data), {
    path: ["reward_pool"],
    message: ERROR_MIN_REWARD_RAFFLE,
  });

export type CampaignFormValues = z.infer<typeof formSchema>;

type QuestFlowStepTitles = {
  save: string;
  approve?: string;
  launch: string;
  finalize: string;
};

type QuestFlowRunParams = {
  createPayload: Record<string, any>;
  createEndpoint?: string;
  feeBaseAmount: number;
  approvalAmount?: bigint;
  selectedChain: "base" | "solana";
  isBaseChain: boolean;
  flowSteps: QuestFlowStepTitles;
  flowLabel: string;
  skipApprovalCheck?: boolean;
  skipDatabaseCreate?: boolean;
  existingQuestId?: string;
  onQuestCreated?: (questId: string) => void;
  idempotencyKey?: string;
  operationScope?: string;
};

type PublishIdempotencyKeys = {
  mainCreateKey: string;
  dmCreateKey: string;
};

type PendingXdmRetry = {
  questId?: string;
  idempotencyKey?: string;
  createPayload: Record<string, any>;
  createEndpoint: string;
  feeBaseAmount: number;
  selectedChain: "base" | "solana";
  isBaseChain: boolean;
  flowSteps: QuestFlowStepTitles;
};

type PendingMainRetry = {
  questId: string;
  createPayload: Record<string, any>;
  feeBaseAmount: number;
  selectedChain: "base" | "solana";
  isBaseChain: boolean;
  flowSteps: QuestFlowStepTitles;
  includeXdmFlow: boolean;
  idempotencyKeys: PublishIdempotencyKeys;
};

type PersistedPendingRetryState = {
  mainQuestId?: string;
  idempotencyKeys?: PublishIdempotencyKeys;
  pendingMainRetry?: PendingMainRetry;
  pendingXdmRetry?: PendingXdmRetry;
};

const FINAL_SUCCESS_STEP_TITLE = "Campaign publishing complete";
const PENDING_RETRY_STORAGE_KEY_PREFIX = "campaign_pending_retry_v2";
const MAIN_CREATE_OPERATION_SCOPE = "quest_main_create";
const DM_ADDON_CREATE_OPERATION_SCOPE = "quest_dm_addon_create";

const getPendingRetryStorageKey = (draftId: string) =>
  `${PENDING_RETRY_STORAGE_KEY_PREFIX}:${draftId}`;

const readPendingRetryStateFromStorage = (
  draftId: string
): PersistedPendingRetryState | null => {
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem(getPendingRetryStorageKey(draftId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return null;
    }
    return parsed as PersistedPendingRetryState;
  } catch (error) {
    console.error("Failed to read pending retry state:", error);
    return null;
  }
};

const writePendingRetryStateToStorage = (
  draftId: string,
  data: PersistedPendingRetryState
) => {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(getPendingRetryStorageKey(draftId), JSON.stringify(data));
  } catch (error) {
    console.error("Failed to persist pending retry state:", error);
  }
};

const clearPendingRetryStateFromStorage = (draftId: string) => {
  if (typeof window === "undefined") return;

  try {
    localStorage.removeItem(getPendingRetryStorageKey(draftId));
  } catch (error) {
    console.error("Failed to clear pending retry state:", error);
  }
};

const arePublishIdempotencyKeysEqual = (
  a: PublishIdempotencyKeys | null | undefined,
  b: PublishIdempotencyKeys | null | undefined
) =>
  !!a &&
  !!b &&
  a.mainCreateKey === b.mainCreateKey &&
  a.dmCreateKey === b.dmCreateKey;

const getFlowStepTitleSet = (flowSteps: QuestFlowStepTitles) =>
  new Set<string>([
    flowSteps.save,
    flowSteps.launch,
    flowSteps.finalize,
    ...(flowSteps.approve ? [flowSteps.approve] : []),
  ]);

const buildPendingXdmRetryTimeline = (pendingRetry: PendingXdmRetry) => {
  const timeline = buildTransactionTimeline({
    isBaseChain: pendingRetry.isBaseChain,
    includeXdmFlow: true,
  });
  const mainFlowStepTitleSet = getFlowStepTitleSet(timeline.mainFlowSteps);
  const resumedSteps = timeline.steps.map((step) =>
    mainFlowStepTitleSet.has(step.title) ||
      (pendingRetry.questId && step.title === pendingRetry.flowSteps.save)
      ? {
        ...step,
        status: "success" as const,
        ...(pendingRetry.questId && step.title === pendingRetry.flowSteps.save
          ? { message: "DM service campaign already created in database." }
          : {}),
      }
      : step
  );

  return {
    templateSteps: timeline.steps,
    resumedSteps,
  };
};

const buildPendingMainRetryTimeline = (pendingRetry: PendingMainRetry) => {
  const timeline = buildTransactionTimeline({
    isBaseChain: pendingRetry.isBaseChain,
    includeXdmFlow: pendingRetry.includeXdmFlow,
  });
  const resumedSteps = timeline.steps.map((step) =>
    step.title === pendingRetry.flowSteps.save
      ? {
        ...step,
        status: "success" as const,
        message: "Main campaign already created in database.",
      }
      : step
  );

  return {
    templateSteps: timeline.steps,
    resumedSteps,
  };
};

const COMBINED_APPROVAL_STEP_TITLE = "Approving payment";

const getFlowStepTitles = (
  flowLabel: string,
  isBaseChain: boolean,
  options?: {
    includeApproval?: boolean;
    approvalTitle?: string;
  }
): QuestFlowStepTitles => ({
  save: `Saving ${flowLabel} campaign...`,
  approve:
    isBaseChain && (options?.includeApproval ?? true)
      ? options?.approvalTitle ?? `Approving ${flowLabel} payment...`
      : undefined,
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
];

const buildTransactionTimeline = ({
  isBaseChain,
  includeXdmFlow,
}: {
  isBaseChain: boolean;
  includeXdmFlow: boolean;
}) => {
  const shouldUseCombinedBaseApproval = isBaseChain && includeXdmFlow;
  const mainFlowSteps = getFlowStepTitles("main", isBaseChain, {
    approvalTitle: shouldUseCombinedBaseApproval
      ? COMBINED_APPROVAL_STEP_TITLE
      : undefined,
  });
  const xdmFlowSteps = includeXdmFlow
    ? getFlowStepTitles("DM service", isBaseChain, {
      includeApproval: !shouldUseCombinedBaseApproval,
    })
    : null;

  const steps: Step[] = [
    ...buildFlowSteps(mainFlowSteps),
    ...(xdmFlowSteps ? buildFlowSteps(xdmFlowSteps) : []),
    {
      title: FINAL_SUCCESS_STEP_TITLE,
      status: "pending",
      message: includeXdmFlow
        ? "Campaign + DM service  will be live."
        : "Your campaign will be live.",
    },
  ];

  return {
    steps,
    mainFlowSteps,
    xdmFlowSteps,
  };
};

const getRewardAmountForChain = (
  feeBaseAmount: number,
  isBaseChain: boolean
): bigint =>
  isBaseChain
    ? ethers.parseUnits(calculateTotalWithFee(feeBaseAmount).toFixed(6), 6)
    : BigInt(Math.floor(calculateTotalWithFee(feeBaseAmount) * 1_000_000));

const getActualRewardPool = (values: CampaignFormValues): number => {
  if (values.reward_system === "custom" && values.kolListData) {
    return values.kolListData.reduce(
      (sum: number, kol: any) => sum + (kol.amount || 0),
      0
    );
  }

  return values.reward_pool;
};

const normalizeRewardKolListData = (
  list: CampaignFormValues["kolListData"] | undefined
) =>
  (list || []).map((item: any) => ({
    ...item,
    handle: normalizeXHandle(item?.handle),
  }));

const normalizeEligibleKolListData = (
  list: CampaignFormValues["eligibleKolListData"] | undefined
) =>
  (list || []).map((item: any) =>
    typeof item === "string"
      ? normalizeXHandle(item)
      : {
        ...item,
        handle: normalizeXHandle(item?.handle),
      }
  );

const createDefaultSelfFollowTask = (creatorHandle: string) => ({
  id: Date.now(),
  task_type: "follow" as const,
  task_follow_handle: creatorHandle,
  task_description: "Follow our account to participate",
  task_count: 1,
  criteria: [],
});

const shouldUseCreatorHandleFallback = (value?: string | null) => {
  const normalized = normalizeXHandle(value).toLowerCase();
  return !normalized || normalized === "yourhandle";
};

const normalizeTasksWithCreatorHandle = (
  tasks: CampaignFormValues["tasks"] | undefined,
  creatorHandle: string,
  context?: {
    reward_system?: CampaignFormValues["reward_system"];
    eligibility_type?: CampaignFormValues["eligibility_type"];
    eligibleKolListData?: CampaignFormValues["eligibleKolListData"];
    shouldDefaultToCreatorHandle?: boolean;
  }
) => {
  const normalizedTasks = (tasks || []).map((task: any) => ({
    ...task,
    task_follow_handle:
      context?.shouldDefaultToCreatorHandle && task?.task_type === "follow"
        ? shouldUseCreatorHandleFallback(task?.task_follow_handle)
          ? creatorHandle
          : normalizeXHandle(task?.task_follow_handle)
        : normalizeXHandle(task?.task_follow_handle),
    task_tweet_handle: normalizeXHandle(task?.task_tweet_handle),
  }));

  const shouldAutoInsertSelfFollowTask =
    !!context?.shouldDefaultToCreatorHandle &&
    !!creatorHandle &&
    (context?.reward_system === "first_come" ||
      context?.reward_system === "raffle") &&
    context?.eligibility_type === "kol_list" &&
    (context?.eligibleKolListData?.length || 0) > 0 &&
    !normalizedTasks.some((task: any) => task?.task_type === "follow");

  if (shouldAutoInsertSelfFollowTask) {
    return [createDefaultSelfFollowTask(creatorHandle), ...normalizedTasks];
  }

  return normalizedTasks;
};

const normalizeCampaignFormState = (
  values: Partial<CampaignFormValues>,
  options?: {
    fallbackCreatorHandle?: string;
    shouldDefaultToCreatorHandle?: boolean;
  }
) => {
  const shouldDefaultToCreatorHandle =
    options?.shouldDefaultToCreatorHandle ?? false;
  const creatorHandle =
    normalizeXHandle(values.creator_x_handle) ||
    normalizeXHandle(options?.fallbackCreatorHandle);
  const normalizedEligibleKolListData = normalizeEligibleKolListData(
    values.eligibleKolListData
  );
  const normalizedAddons = normalizeCampaignAddonsConfig(values.addons);
  const normalizedDmServiceCampaignEligibleKolListData =
    normalizeEligibleKolListData(
      values.addons?.dm_service_campaign?.eligibleKolListData as
      | CampaignFormValues["eligibleKolListData"]
      | undefined
    );

  return {
    ...values,
    creator_x_handle: creatorHandle,
    kolListData: normalizeRewardKolListData(values.kolListData),
    eligibleKolListData: normalizedEligibleKolListData,
    addons: values.addons
      ? {
        ...normalizedAddons,
        dm_service_campaign: normalizedAddons.dm_service_campaign
          ? {
            ...DEFAULT_DM_SERVICE_CAMPAIGN_CONFIG,
            ...normalizedAddons.dm_service_campaign,
            eligibleKolListData:
              normalizedDmServiceCampaignEligibleKolListData,
          }
          : undefined,
      }
      : values.addons,
    tasks: normalizeTasksWithCreatorHandle(values.tasks, creatorHandle, {
      reward_system: values.reward_system,
      eligibility_type: values.eligibility_type,
      eligibleKolListData: normalizedEligibleKolListData,
      shouldDefaultToCreatorHandle,
    }),
  };
};

const mapTasksForApi = (tasks: CampaignFormValues["tasks"]) =>
  (tasks || []).map((task: any) => {
    if (task?.task_type !== "custom") return task;

    const customConfig =
      task?.task_custom_config && typeof task.task_custom_config === "object"
        ? task.task_custom_config
        : {};
    const requiredFields = Array.isArray(task?.required_fields)
      ? task.required_fields
      : Array.isArray(customConfig.required_fields)
        ? customConfig.required_fields
        : [];
    let taskTitleForCustomConfig = "";
    if (typeof customConfig.task_title === "string") {
      taskTitleForCustomConfig = customConfig.task_title;
    }
    if (typeof task?.task_title === "string") {
      taskTitleForCustomConfig = task.task_title;
    }
    let taskQuestionnaireDescriptionForCustomConfig = "";
    if (typeof customConfig.description === "string") {
      taskQuestionnaireDescriptionForCustomConfig = customConfig.description;
    }
    if (
      !taskQuestionnaireDescriptionForCustomConfig &&
      typeof task?.task_subtitle === "string"
    ) {
      taskQuestionnaireDescriptionForCustomConfig = task.task_subtitle;
    }

    return {
      ...task,
      task_custom_config: {
        ...customConfig,
        task_title: taskTitleForCustomConfig,
        description: taskQuestionnaireDescriptionForCustomConfig,
        required_fields: requiredFields,
      },
      required_fields: undefined,
    };
  });

const buildXdmCreatePayload = ({
  submitValues,
  submitAddonsAmount,
  selectedChain,
  tokenAddress,
}: {
  submitValues: CampaignFormValues;
  submitAddonsAmount: number;
  selectedChain: "base" | "solana";
  tokenAddress: string;
}) =>
  buildDmServiceAddonCreatePayload({
    campaign: {
      creator_x_handle: submitValues.creator_x_handle,
      title: submitValues.title,
      start_date: submitValues.start_date,
      end_date: submitValues.end_date,
      eligibleKolListData: submitValues.eligibleKolListData,
      addon_campaign: submitValues.addons?.dm_service_campaign,
    },
    rewardPool: submitAddonsAmount,
    selectedChain,
    tokenAddress,
    submitValues,
  });

function PageWrapper({ campaign }: { campaign: TCampaign }) {
  const searchParams = useSearchParams();
  const campaignId = searchParams.get("campaignId");
  const isFromAudienceList = searchParams.get("fromList") === "1";
  const isUpdateAction = !!campaignId;

  const router = useRouter();
  const isMobile = useIsMobile();
  const [currentDraftId, setCurrentDraftId] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);

  const [isDraftSaved, setIsDraftSaved] = useState(false);
  const { isAuthenticated, dbUser, login } = useTwitterDatabaseSync();

  // Modal state (task modal + template edit modal)
  const {
    isModalOpen,
    setIsModalOpen,
    editingTaskIndex,
    setEditingTaskIndex,
    isTemplateEditModalOpen,
    setIsTemplateEditModalOpen,
    pendingTemplate,
    setPendingTemplate,
  } = useCampaignModals();

  // Chain selection state
  const [selectedChainId, setSelectedChainId] = useState(
    isUpdateAction
      ? getChainConfig(`${campaign.blockchain}-mainnet`).id
      : getDefaultChain().id,
  );

  // Multi-chain quest hook
  const {
    chainConfig,
    createMultiChainQuest: createQuestUnified,
    approveTokens,
    checkAllowance,
    walletProvider,
    // connectWallet: connectQuestWallet,
    ensureInitialized,
  } = useMultiChainQuest(selectedChainId);

  const { wallets } = useWallets();
  const { wallets: solanaWallets } = useSolanaWallets();

  // Detect connected wallet types
  const evmWallet = wallets.find((w) => w.type === "ethereum");
  const solanaWallet = solanaWallets.find(
    (w) => w.address !== undefined && w.address !== null,
  );

  // Check if appropriate wallet is connected for selected chain
  const isAppropriateWalletConnected = useCallback(() => {
    if (chainConfig.type === "EVM") {
      return !!evmWallet;
    } else if (chainConfig.type === "SOLANA") {
      return !!solanaWallet;
    }
    return false;
  }, [chainConfig.type, evmWallet, solanaWallet]);

  const isWalletConnected = wallets.length > 0;
  const [walletBalances, setWalletBalances] = useState<{
    usdc_balance: number;
    native_balance: number;
    chain: string;
    native_token: string;
  } | null>(null);
  const [isBaseNetwork, setIsBaseNetwork] = useState(false);
  const defaultTimeline = buildTransactionTimeline({
    isBaseChain: true,
    includeXdmFlow: false,
  });

  // Bulk operations states for custom KOL list
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [transactionSteps, setTransactionSteps] = useState<Step[]>(
    defaultTimeline.steps
  );
  const [transactionError, setTransactionError] = useState<string | null>(null);
  const [activeIdempotencyKeys, setActiveIdempotencyKeys] =
    useState<PublishIdempotencyKeys | null>(null);
  const [pendingMainRetry, setPendingMainRetry] = useState<PendingMainRetry | null>(
    null
  );
  const [pendingXdmRetry, setPendingXdmRetry] = useState<PendingXdmRetry | null>(
    null
  );
  const transactionTemplateStepsRef = useRef<Step[]>(defaultTimeline.steps);
  const restoredPendingRetryDraftIdRef = useRef<string | null>(null);

  const applyPendingXdmRetryTimeline = useCallback((pendingRetry: PendingXdmRetry) => {
    const { templateSteps, resumedSteps } = buildPendingXdmRetryTimeline(pendingRetry);
    transactionTemplateStepsRef.current = templateSteps;
    setTransactionSteps(resumedSteps);
  }, []);

  const applyPendingMainRetryTimeline = useCallback((pendingRetry: PendingMainRetry) => {
    const { templateSteps, resumedSteps } = buildPendingMainRetryTimeline(pendingRetry);
    transactionTemplateStepsRef.current = templateSteps;
    setTransactionSteps(resumedSteps);
  }, []);

  const clearPersistedPendingRetry = useCallback(() => {
    if (!currentDraftId) return;
    clearPendingRetryStateFromStorage(currentDraftId);
  }, [currentDraftId]);

  const getOrCreatePublishIdempotencyKeys = useCallback((): PublishIdempotencyKeys => {
    if (activeIdempotencyKeys) {
      return activeIdempotencyKeys;
    }

    if (currentDraftId) {
      const persisted = readPendingRetryStateFromStorage(currentDraftId);
      if (persisted?.idempotencyKeys) {
        setActiveIdempotencyKeys(persisted.idempotencyKeys);
        return persisted.idempotencyKeys;
      }
    }

    const generated: PublishIdempotencyKeys = {
      mainCreateKey: crypto.randomUUID(),
      dmCreateKey: crypto.randomUUID(),
    };
    setActiveIdempotencyKeys(generated);

    if (currentDraftId) {
      const persisted = readPendingRetryStateFromStorage(currentDraftId);
      writePendingRetryStateToStorage(currentDraftId, {
        ...persisted,
        idempotencyKeys: generated,
      });
    }

    return generated;
  }, [activeIdempotencyKeys, currentDraftId]);

  // Success popup state
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [createdQuestId, setCreatedQuestId] = useState<string | null>(null);

  const handleCloseModal = () => {
    setIsTransactionModalOpen(false);
    // Reset submission state if user closes modal mid-transaction
    if (isSubmitting) {
      setIsSubmitting(false);
    }
    if (!pendingXdmRetry && !pendingMainRetry) {
      setTransactionError(null);
      const resetTimeline = buildTransactionTimeline({
        isBaseChain: true,
        includeXdmFlow: false,
      });
      transactionTemplateStepsRef.current = resetTimeline.steps;
      setTransactionSteps(resetTimeline.steps);
    }
  };

  const { connectWallet } = useConnectWallet({
    onSuccess: () => {
      toast({
        title: "Wallet Connected",
        description: "Your wallet has been connected successfully!",
      });
    },
    onError: (error) => {
      console.error("Error connecting wallet:", error);

      // More specific error messages
      let errorMessage = "Failed to connect wallet. Please try again.";
      if (error.toString().includes("generic_connect_wallet_error")) {
        errorMessage =
          "Phantom wallet connection failed. Please check:\n1. Phantom is unlocked\n2. Phantom is on Devnet\n3. Browser allows popups";
      } else if (error.toString().includes("User rejected")) {
        errorMessage = "Connection was cancelled. Please try again.";
      }

      toast({
        title: "Connection Error",
        description: errorMessage,
      });
    },
  });
  void connectWallet;

  // Note: With Privy, network switching is handled by Privy's UI
  // Users can connect their Solana wallet through Privy, which handles all network configurations

  // Simplified wallet connection - now handled by EnhancedWalletManager
  // const handleConnectWallet = async () => {
  //   // This function is now mainly for backward compatibility
  //   // The actual wallet connection is handled by EnhancedWalletManager
  //   connectQuestWallet();
  // };

  // Note: Balance fetching is now handled by EnhancedWalletManager component

  // Function to check if connected to Base network
  const checkBaseNetwork = useCallback(async () => {
    if (!isWalletConnected || !walletProvider) {
      setIsBaseNetwork(false);
      return;
    }

    try {
      const network = await walletProvider.getNetwork();
      const isBase = network.chainId === BigInt(8453); // Base mainnet chainId
      const isBaseDevnet = network.chainId === BigInt(84532); // Base devnet chainId
      setIsBaseNetwork(isBase || isBaseDevnet);

      // Get network name for display
      if (isBase) {
      } else {
        // Try to get network name from common chain IDs
        const chainId = Number(network.chainId);
        switch (chainId) {
          case 1:
            break;
          case 11155111:
            break;
          case 84532:
            break;
          default:
        }
      }
    } catch (error) {
      console.error("Error checking network:", error);
      setIsBaseNetwork(false);
    }
  }, [isWalletConnected, walletProvider]);

  // Function to switch to Base network
  const switchToBaseNetwork = async (
    e?: React.MouseEvent<HTMLButtonElement>,
  ) => {
    if (!isWalletConnected) return;
    if (e) {
      e.preventDefault();
    }

    await wallets[0].switchChain(8453);
  };

  // Add refs for managing form data
  const formDataRef = useRef<z.infer<typeof formSchema> | null>(null);
  // Track the last draftIdParam we processed to prevent duplicate draft creation
  const lastProcessedDraftIdRef = useRef<string | null>(null);
  const prevAddonsEnabledRef = useRef(false);

  // Check network when wallet provider changes
  useEffect(() => {
    checkBaseNetwork();
  }, [checkBaseNetwork]);

  // Scroll to top when step changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [currentStep]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: campaign,
  });

  // Check authentication and redirect if not logged in
  useEffect(() => {
    if (!isAuthenticated) {
      toast({
        title: "Authentication Required",
        description: "Please log in to create a quest.",
      });
      return;
    }
  }, [isAuthenticated, router]);

  // Set creator_x_handle when user is authenticated
  useEffect(() => {
    if (!isAuthenticated || !dbUser?.x_handle) return;

    const creatorHandle = normalizeXHandle(dbUser.x_handle);
    const currentValues = form.getValues();
    const nextValues = normalizeCampaignFormState(
      {
        ...currentValues,
        creator_x_handle:
          isUpdateAction && currentValues.creator_x_handle
            ? currentValues.creator_x_handle
            : creatorHandle,
      },
      {
        fallbackCreatorHandle: creatorHandle,
        shouldDefaultToCreatorHandle: isFromAudienceList,
      }
    );

    const currentSnapshot = JSON.stringify({
      creator_x_handle: normalizeXHandle(currentValues.creator_x_handle),
      tasks: currentValues.tasks || [],
      kolListData: currentValues.kolListData || [],
      eligibleKolListData: currentValues.eligibleKolListData || [],
    });
    const nextSnapshot = JSON.stringify({
      creator_x_handle: nextValues.creator_x_handle,
      tasks: nextValues.tasks || [],
      kolListData: nextValues.kolListData || [],
      eligibleKolListData: nextValues.eligibleKolListData || [],
    });

    if (currentSnapshot !== nextSnapshot) {
      form.reset(
        {
          ...currentValues,
          ...nextValues,
        },
        {
          keepDefaultValues: true,
        }
      );
    }
  }, [dbUser?.x_handle, form, isAuthenticated, isFromAudienceList, isUpdateAction]);

  // Set start_date to current time and end_date to 3 days later when component mounts
  useEffect(() => {
    const currentTimeUTC = toIsoUtcString(new Date());
    const currentStart = form.getValues("start_date");
    const currentEnd = form.getValues("end_date");

    // Only set if not already set or invalid
    if (!currentStart || !isValid(new Date(currentStart))) {
      form.setValue("start_date", currentTimeUTC);
    }

    // Set end_date to 3 days later if not already set or invalid
    if (!currentEnd || !isValid(new Date(currentEnd))) {
      const threeDaysLater = addDays(new Date(), 3);
      form.setValue("end_date", toIsoUtcString(threeDaysLater));
    }
  }, [form]);

  // Auto-clear end date if it becomes invalid when start date changes
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === "start_date" && value.start_date && value.end_date) {
        if (!isEndDateValid(value.start_date, value.end_date)) {
          form.setValue("end_date", "");
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [form]);

  // Update formDataRef when form data changes
  useEffect(() => {
    const subscription = form.watch((data) => {
      formDataRef.current = data as z.infer<typeof formSchema>;
    });
    return () => subscription.unsubscribe();
  }, [form]);

  // Auto-save draft hook
  useAutoSaveDraft({
    draftId: currentDraftId,
    getFormData: () => {
      const formValues = normalizeCampaignFormState(
        form.getValues(),
        {
          fallbackCreatorHandle: dbUser?.x_handle || "",
          shouldDefaultToCreatorHandle: isFromAudienceList,
        }
      ) as CampaignFormValues;
      // Convert form values to QuestFormData format
      return {
        title: formValues.title || "",
        blockchain: formValues.blockchain || "base",
        creator_x_handle: formValues.creator_x_handle || "",
        reward_pool: formValues.reward_pool || 1,
        total_users_to_reward: formValues.total_users_to_reward || 1,
        start_date: formValues.start_date || "",
        end_date: formValues.end_date || "",
        tasks: formValues.tasks || [],
        criteria: formValues.criteria,
        reward_system: formValues.reward_system || ("" as any), // Keep empty if not selected
        kolListData: formValues.kolListData || [],
        eligibility_type: formValues.eligibility_type || "filters",
        is_raffle: formValues.is_raffle || false,
        min_followers: formValues.min_followers,
        min_smart_followers: formValues.min_smart_followers,
        is_smart_account: formValues.is_smart_account || false,
        is_verified_account: formValues.is_verified_account || false,
        eligibleKolListData: formValues.eligibleKolListData || [],
        addons: normalizeCampaignAddonsConfig(formValues.addons),
        target_locations: formValues.target_locations || [],
        account_age: formValues.account_age,
      } as QuestFormData;
    },
    getCurrentStep: () => currentStep,
    getChainId: () => selectedChainId,
    enabled: !!currentDraftId && !isSubmitting,
  });

  useEffect(() => {
    if (!currentDraftId) return;
    if (restoredPendingRetryDraftIdRef.current === currentDraftId) return;
    restoredPendingRetryDraftIdRef.current = currentDraftId;

    const persistedRetry = readPendingRetryStateFromStorage(currentDraftId);
    if (!persistedRetry) return;

    let restoredIdempotencyKeys = persistedRetry.idempotencyKeys;
    if (!restoredIdempotencyKeys) {
      restoredIdempotencyKeys = {
        mainCreateKey: crypto.randomUUID(),
        dmCreateKey: crypto.randomUUID(),
      };
      writePendingRetryStateToStorage(currentDraftId, {
        ...persistedRetry,
        idempotencyKeys: restoredIdempotencyKeys,
      });
    }

    setActiveIdempotencyKeys((prev) =>
      arePublishIdempotencyKeysEqual(prev, restoredIdempotencyKeys)
        ? prev
        : restoredIdempotencyKeys
    );

    if (persistedRetry.mainQuestId) {
      setCreatedQuestId(persistedRetry.mainQuestId);
    }
    if (persistedRetry.pendingMainRetry) {
      const hydratedPendingMainRetry: PendingMainRetry = {
        ...persistedRetry.pendingMainRetry,
        idempotencyKeys:
          persistedRetry.pendingMainRetry.idempotencyKeys ||
          restoredIdempotencyKeys,
      };
      setPendingMainRetry(hydratedPendingMainRetry);
      applyPendingMainRetryTimeline(hydratedPendingMainRetry);
      setTransactionError(
        "Campaign saved in database, but launch transaction failed. Retry to continue publishing this campaign."
      );
      return;
    }

    if (persistedRetry.pendingXdmRetry) {
      const hydratedPendingXdmRetry: PendingXdmRetry = {
        ...persistedRetry.pendingXdmRetry,
        idempotencyKey:
          persistedRetry.pendingXdmRetry.idempotencyKey ||
          restoredIdempotencyKeys.dmCreateKey,
      };
      setPendingXdmRetry(hydratedPendingXdmRetry);
      applyPendingXdmRetryTimeline(hydratedPendingXdmRetry);
      setTransactionError(
        "Campaign is live, but DM service failed. Retry to launch the DM service campaign."
      );
    }
  }, [
    applyPendingMainRetryTimeline,
    applyPendingXdmRetryTimeline,
    currentDraftId,
  ]);

  // Helper function to map blockchain name to chain ID
  // Prefers available chains (e.g., solana-devnet if available over solana-mainnet)
  const getChainIdFromBlockchain = (blockchain: string): string => {
    const blockchainLower = blockchain.toLowerCase();
    const availableChains = getAvailableChains();

    // For Solana, check which Solana chain is available
    if (blockchainLower === "solana") {
      // Prefer devnet if available, otherwise mainnet
      const solanaDevnet = availableChains.find(
        (c) => c.id === "solana-devnet",
      );
      if (solanaDevnet) return "solana-devnet";
      const solanaMainnet = availableChains.find(
        (c) => c.id === "solana-mainnet",
      );
      if (solanaMainnet) return "solana-mainnet";
    }

    // For other blockchains, use standard mapping
    const blockchainMap: Record<string, string> = {
      base: "base-mainnet",
      ethereum: "ethereum-mainnet",
      polygon: "polygon-mainnet",
    };

    const mappedChainId = blockchainMap[blockchainLower];
    if (mappedChainId) {
      // Verify the chain is available
      const availableChain = availableChains.find(
        (c) => c.id === mappedChainId,
      );
      if (availableChain) return mappedChainId;
    }

    // Fallback to default chain
    return getDefaultChain().id;
  };

  // Load template or draft from URL params on mount
  useEffect(() => {
    const templateIdParam = searchParams.get("templateId");
    const draftIdParam = searchParams.get("draftId");
    const campaignIdParam = searchParams.get("campaignId");

    // update campaign logic
    if (campaignIdParam) {
      form.reset(
        normalizeCampaignFormState(campaign, {
          fallbackCreatorHandle: dbUser?.x_handle || "",
          shouldDefaultToCreatorHandle: isFromAudienceList,
        })
      );
      return;
    }

    // end of update campaign logic

    // Handle template loading first (templates take precedence over drafts)
    if (templateIdParam) {
      // Prevent duplicate template loading
      if (lastProcessedDraftIdRef.current === templateIdParam) {
        return; // Already processed this template
      }

      const template = getTemplateById(templateIdParam);
      if (template) {
        // Check if template requires editing (grow-followers or grow-verified-followers)
        const requiresEditing =
          templateIdParam === "grow-followers" ||
          templateIdParam === "grow-verified-followers";

        if (requiresEditing) {
          // Show edit modal instead of loading directly
          setPendingTemplate({ template, templateId: templateIdParam });
          setIsTemplateEditModalOpen(true);
          lastProcessedDraftIdRef.current = templateIdParam;
          return; // Exit early, wait for user to edit
        }

        // For other templates (like boost-tweet), load directly
        // Create a new draft for the template
        const newDraftId = createDraft();
        setCurrentDraftId(newDraftId);
        setCurrentStep(1);
        lastProcessedDraftIdRef.current = templateIdParam;

        // Map blockchain to chain ID and set it
        const chainId = getChainIdFromBlockchain(
          template.data.blockchain || "base",
        );
        setSelectedChainId(chainId);

        // Load form data from template
        const templateData = template.data;
        form.reset(normalizeCampaignFormState({
          title: templateData.title || "",
          blockchain: templateData.blockchain || "base",
          creator_x_handle: templateData.creator_x_handle || dbUser?.x_handle || "",
          reward_pool: templateData.reward_pool || 1,
          total_users_to_reward: templateData.total_users_to_reward || 1,
          start_date: templateData.start_date || toIsoUtcString(new Date()),
          end_date:
            templateData.end_date || toIsoUtcString(addDays(new Date(), 3)),
          tasks: templateData.tasks || [],
          criteria: templateData.criteria,
          reward_system: templateData.reward_system || ("" as any),
          kolListData: templateData.kolListData || [],
          eligibility_type: templateData.eligibility_type || "filters",
          is_raffle: templateData.is_raffle || false,
          min_followers: templateData.min_followers,
          min_smart_followers: templateData.min_smart_followers,
          is_smart_account: templateData.is_smart_account || false,
          is_verified_account: templateData.is_verified_account || false,
          eligibleKolListData: templateData.eligibleKolListData || [],
          addons: normalizeCampaignAddonsConfig(templateData.addons),
          target_locations: templateData.target_locations || [],
          account_age: templateData.account_age,
          kolListFile: null,
          eligibleKolListFile: null,
        }, {
          fallbackCreatorHandle: dbUser?.x_handle || "",
          shouldDefaultToCreatorHandle: isFromAudienceList,
        }));
        return; // Exit early, template loaded
      } else {
        console.error(`Template ${templateIdParam} not found`);
      }
    }

    // Only initialize once if we don't have a current draft ID
    if (currentDraftId && currentDraftId === draftIdParam) {
      return; // Already loaded this draft
    }

    // Prevent duplicate draft creation - if we've already processed this draftIdParam, skip
    // Use a special marker for "no draftIdParam" to track when we've created a new draft
    const processedKey = draftIdParam || "__NEW_DRAFT__";
    if (lastProcessedDraftIdRef.current === processedKey) {
      return; // Already processed this draftIdParam, don't create duplicate
    }

    if (draftIdParam) {
      const draft = getDraft(draftIdParam);
      if (draft) {
        setCurrentDraftId(draftIdParam);
        setCurrentStep(draft.currentStep);
        lastProcessedDraftIdRef.current = draftIdParam;

        // Load form data from draft
        const draftFormData = draft.formData;

        // Restore chain selection - use stored chainId if available, otherwise derive from blockchain
        const blockchain = draftFormData.blockchain || "base";
        const chainId = draft.chainId || getChainIdFromBlockchain(blockchain);
        setSelectedChainId(chainId);

        form.reset(normalizeCampaignFormState({
          title: draftFormData.title || "",
          blockchain: blockchain,
          creator_x_handle: draftFormData.creator_x_handle || dbUser?.x_handle || "",
          reward_pool: draftFormData.reward_pool || 1,
          total_users_to_reward: draftFormData.total_users_to_reward || 1,
          start_date: draftFormData.start_date || toIsoUtcString(new Date()),
          end_date:
            draftFormData.end_date || toIsoUtcString(addDays(new Date(), 3)),
          tasks: draftFormData.tasks || [],
          criteria: draftFormData.criteria,
          reward_system: draftFormData.reward_system || ("" as any),
          kolListData: draftFormData.kolListData || [],
          eligibility_type: draftFormData.eligibility_type || "filters",
          is_raffle: draftFormData.is_raffle || false,
          min_followers: draftFormData.min_followers,
          min_smart_followers: draftFormData.min_smart_followers,
          is_smart_account: draftFormData.is_smart_account || false,
          is_verified_account: draftFormData.is_verified_account || false,
          eligibleKolListData: draftFormData.eligibleKolListData || [],
          addons: normalizeCampaignAddonsConfig(draftFormData.addons),
          target_locations: draftFormData.target_locations || [],
          account_age: draftFormData.account_age,
          kolListFile: null, // Files can't be restored from localStorage
          eligibleKolListFile: null, // Files can't be restored from localStorage
        }, {
          fallbackCreatorHandle: dbUser?.x_handle || "",
          shouldDefaultToCreatorHandle: isFromAudienceList,
        }));
      } else {
        console.error(`Draft ${draftIdParam} not found`);
        // Create a new draft if the specified one doesn't exist
        const newDraftId = createDraft();
        setCurrentDraftId(newDraftId);
        setCurrentStep(1);
        lastProcessedDraftIdRef.current = draftIdParam;
      }
    } else if (!currentDraftId) {
      // No draft ID in URL and no current draft, create a new draft
      const draftId = createDraft();
      setCurrentDraftId(draftId);
      setCurrentStep(1);
      lastProcessedDraftIdRef.current = "__NEW_DRAFT__";
      // Reset form to defaults
      const creatorHandle = normalizeXHandle(dbUser?.x_handle);
      form.reset(normalizeCampaignFormState({
        title: "",
        blockchain: "base",
        creator_x_handle: creatorHandle,
        reward_pool: 1,
        total_users_to_reward: 1,
        start_date: toIsoUtcString(new Date()),
        end_date: toIsoUtcString(addDays(new Date(), 3)),
        tasks: [],
        reward_system: "" as any, // Start with no selection for better UX
        kolListFile: null,
        kolListData: [],
        eligibility_type: "filters",
        is_raffle: false,
        min_followers: 0,
        min_smart_followers: 0,
        is_smart_account: false,
        is_verified_account: false,
        eligibleKolListFile: null,
        eligibleKolListData: [],
        addons: {
          ...DEFAULT_CAMPAIGN_ADDONS,
        },
      }, {
        fallbackCreatorHandle: creatorHandle,
        shouldDefaultToCreatorHandle: isFromAudienceList,
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, dbUser?.x_handle]);

  // Handle template edit modal apply
  const handleTemplateEditApply = (editedData: {
    projectHandle: string;
    rewardPool: number;
    totalWinners: number;
    rewardSystem: "first_come" | "raffle";
  }) => {
    if (!pendingTemplate) return;

    const { template, templateId } = pendingTemplate;

    // Create a new draft for the template
    const newDraftId = createDraft();
    setCurrentDraftId(newDraftId);

    // Map blockchain to chain ID and set it
    const chainId = getChainIdFromBlockchain(
      template.data.blockchain || "base",
    );
    setSelectedChainId(chainId);

    // Update template data with user's inputs
    const updatedTasks = template.data.tasks.map((task: any) => {
      if (task.task_type === "follow") {
        return {
          ...task,
          task_follow_handle: editedData.projectHandle,
        };
      }
      return task;
    });

    // Update title with project handle
    const projectName = editedData.projectHandle.replace("@", "");
    const updatedTitle = `${template.data.title} - ${projectName}`;

    // Load form data with edited values
    form.reset(normalizeCampaignFormState({
      title: updatedTitle,
      blockchain: template.data.blockchain || "base",
      creator_x_handle: template.data.creator_x_handle || dbUser?.x_handle || "",
      reward_pool: editedData.rewardPool,
      total_users_to_reward: editedData.totalWinners,
      start_date: template.data.start_date || toIsoUtcString(new Date()),
      end_date:
        template.data.end_date || toIsoUtcString(addDays(new Date(), 7)),
      tasks: updatedTasks,
      criteria: template.data.criteria,
      reward_system: editedData.rewardSystem,
      kolListData: template.data.kolListData || [],
      eligibility_type: template.data.eligibility_type || "filters",
      is_raffle: editedData.rewardSystem === "raffle",
      min_followers: template.data.min_followers || 0,
      min_smart_followers: template.data.min_smart_followers || 0,
      is_smart_account: template.data.is_smart_account || false,
      is_verified_account: template.data.is_verified_account || false,
      eligibleKolListData: template.data.eligibleKolListData || [],
      addons: normalizeCampaignAddonsConfig(template.data.addons),
      target_locations: template.data.target_locations || [],
      account_age: template.data.account_age,
      kolListFile: null,
      eligibleKolListFile: null,
    }, {
      fallbackCreatorHandle: dbUser?.x_handle || "",
      shouldDefaultToCreatorHandle: isFromAudienceList,
    }));

    // For grow-followers and grow-verified-followers, skip to review step
    if (
      templateId === "grow-followers" ||
      templateId === "grow-verified-followers"
    ) {
      const isTemplateAddonsEnabled = isAddonsStepAvailable({
        reward_system: editedData.rewardSystem,
        eligibility_type: template.data.eligibility_type || "filters",
        eligibleKolListData: template.data.eligibleKolListData || [],
        is_smart_account: template.data.is_smart_account || false,
        is_verified_account: template.data.is_verified_account || false,
      });
      setCurrentStep(isTemplateAddonsEnabled ? 4 : 3);
    } else {
      setCurrentStep(1);
    }

    // Close modal and clear pending template
    setIsTemplateEditModalOpen(false);
    setPendingTemplate(null);
  };

  // Function to manually save draft
  const handleSaveDraft = () => {
    let draftIdToUse = currentDraftId;

    if (!draftIdToUse) {
      // Create a new draft if one doesn't exist
      draftIdToUse = createDraft();
      setCurrentDraftId(draftIdToUse);
    }

    try {
      const formValues = normalizeCampaignFormState(
        form.getValues(),
        {
          fallbackCreatorHandle: dbUser?.x_handle || "",
          shouldDefaultToCreatorHandle: isFromAudienceList,
        }
      ) as CampaignFormValues;
      const formData: QuestFormData = {
        title: formValues.title || "",
        blockchain: formValues.blockchain || "base",
        creator_x_handle: formValues.creator_x_handle || "",
        reward_pool: formValues.reward_pool || 1,
        total_users_to_reward: formValues.total_users_to_reward || 1,
        start_date: formValues.start_date || "",
        end_date: formValues.end_date || "",
        tasks: (formValues.tasks as any) || [],
        criteria: formValues.criteria as any[],
        reward_system: formValues.reward_system || ("" as any), // Keep empty if not selected
        kolListData: formValues.kolListData || [],
        eligibility_type: formValues.eligibility_type || "filters",
        is_raffle: formValues.is_raffle || false,
        min_followers: formValues.min_followers,
        min_smart_followers: formValues.min_smart_followers,
        is_smart_account: formValues.is_smart_account || false,
        is_verified_account: formValues.is_verified_account || false,
        eligibleKolListData: formValues.eligibleKolListData || [],
        addons: normalizeCampaignAddonsConfig(formValues.addons),
        target_locations: formValues.target_locations || [],
        account_age: formValues.account_age,
      };

      updateDraft(draftIdToUse, {
        formData,
        currentStep,
        title: formData.title || "Untitled Campaign",
        chainId: selectedChainId,
      });

      // Show visual feedback
      setIsDraftSaved(true);
      setTimeout(() => {
        setIsDraftSaved(false);
      }, 2000); // Hide after 2 seconds

      toast({
        title: "Draft saved",
        description: "Your campaign draft has been saved successfully.",
      });
    } catch (error) {
      console.error("Error saving draft:", error);
      toast({
        title: "Error saving draft",
        description: "Failed to save draft. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Note: Balance fetching is now handled by EnhancedWalletManager component
  // It fetches balances when wallet/blockchain changes and provides a manual refresh button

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

  const markFinalStepSuccess = useCallback(
    (message: string) => {
      setTransactionStepStatus(FINAL_SUCCESS_STEP_TITLE, "success", message);
    },
    [setTransactionStepStatus]
  );

  const approveBasePaymentAmount = useCallback(
    async ({
      amount,
      stepTitle,
      sufficientAllowanceMessage = "Token allowance already sufficient.",
    }: {
      amount: bigint;
      stepTitle: string;
      sufficientAllowanceMessage?: string;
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
          sufficientAllowanceMessage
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
    [
      approveTokens,
      chainConfig.tokens.usdc,
      checkAllowance,
      setTransactionStepStatus,
    ]
  );

  const publishQuestFlow = useCallback(
    async ({
      createPayload,
      createEndpoint = "/api/quests/create-quest",
      feeBaseAmount,
      approvalAmount,
      selectedChain,
      isBaseChain,
      flowSteps,
      flowLabel,
      skipApprovalCheck = false,
      skipDatabaseCreate = false,
      existingQuestId,
      onQuestCreated,
      idempotencyKey,
      operationScope,
    }: QuestFlowRunParams) => {
      const rewardAmount = getRewardAmountForChain(feeBaseAmount, isBaseChain);
      const deadline = BigInt(
        Math.floor(new Date(createPayload.end_date).getTime() / 1000)
      );
      const maxWinners = BigInt(Number(createPayload.total_users_to_reward) + 1);
      let questId = existingQuestId ? String(existingQuestId) : "";

      if (skipDatabaseCreate) {
        if (!questId) {
          const errorMessage = `Missing existing ${flowLabel} campaign ID for retry flow.`;
          setTransactionStepStatus(flowSteps.save, "error", errorMessage);
          throw new Error(errorMessage);
        }
        setTransactionStepStatus(
          flowSteps.save,
          "success",
          `${flowLabel} campaign already exists in database.`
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
        if (idempotencyKey) {
          headers["x-idempotency-key"] = idempotencyKey;
        }
        if (operationScope) {
          headers["x-operation-scope"] = operationScope;
        }

        const apiResponse = await fetch(createEndpoint, {
          method: "POST",
          headers,
          body: JSON.stringify(createPayload),
        });

        if (!apiResponse.ok) {
          let errorMessage = `Failed to create ${flowLabel} campaign in database`;
          try {
            const errorData = await apiResponse.json();
            errorMessage = errorData.error || errorMessage;
          } catch {
            // ignore JSON parsing error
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
        questId = createdQuestId ? String(createdQuestId) : "";

        if (!questId) {
          const errorMessage = `Failed to resolve ${flowLabel} campaign ID from create response.`;
          setTransactionStepStatus(flowSteps.save, "error", errorMessage);
          throw new Error(errorMessage);
        }

        onQuestCreated?.(questId);

        setTransactionStepStatus(
          flowSteps.save,
          "success",
          `${flowLabel} campaign created in database successfully.`
        );
      }

      let txResult: CreateQuestResult;
      let txnHash = "";
      let questAccountAddress: string | undefined;
      const requiredApprovalAmount = approvalAmount ?? rewardAmount;

      if (isBaseChain) {
        if (flowSteps.approve && !skipApprovalCheck) {
          await approveBasePaymentAmount({
            amount: requiredApprovalAmount,
            stepTitle: flowSteps.approve,
            sufficientAllowanceMessage:
              requiredApprovalAmount > rewardAmount
                ? "Combined allowance already covers campaign and DM service."
                : "Token allowance already sufficient.",
          });
        }

        setTransactionStepStatus(
          flowSteps.launch,
          "processing",
          `Creating ${flowLabel} campaign on ${selectedChain} blockchain...`
        );

        try {
          txResult = await createQuestUnified({
            questId,
            tokenAddress: chainConfig.tokens.usdc,
            amount: rewardAmount,
            deadline,
            maxWinners,
            onStepChange: (
              _step: string,
              status: Step["status"],
              message?: string,
            ) => {
              setTransactionStepStatus(flowSteps.launch, status, message);
            },
          });
          txnHash = txResult.txHash;
        } catch (error) {
          setTransactionStepStatus(
            flowSteps.launch,
            "error",
            `${flowLabel} campaign launch failed.`
          );
          throw error;
        }
      } else {
        setTransactionStepStatus(
          flowSteps.launch,
          "processing",
          `Creating ${flowLabel} campaign on ${selectedChain} blockchain...`
        );

        if (!isAppropriateWalletConnected()) {
          const message = `${chainConfig.name} wallet not connected. Please connect via Privy.`;
          setTransactionStepStatus(flowSteps.launch, "error", message);
          throw new Error(message);
        }

        await ensureInitialized();

        try {
          txResult = await createQuestUnified({
            questId,
            tokenAddress: chainConfig.tokens.usdc,
            amount: rewardAmount,
            deadline,
            maxWinners,
            onStepChange: (
              _step: string,
              status: Step["status"],
              message?: string,
            ) => {
              setTransactionStepStatus(flowSteps.launch, status, message);
            },
          });
          txnHash = txResult.txHash;
          questAccountAddress = txResult.questAccountAddress;
        } catch (error) {
          setTransactionStepStatus(
            flowSteps.launch,
            "error",
            `${flowLabel} campaign launch failed.`
          );
          throw error;
        }
      }

      setTransactionStepStatus(
        flowSteps.launch,
        "success",
        `${flowLabel} campaign created on ${selectedChain} blockchain.`
      );

      if (!txnHash) {
        setTransactionStepStatus(
          flowSteps.finalize,
          "error",
          "Missing transaction hash from blockchain creation."
        );
        throw new Error("No transaction hash received");
      }

      setTransactionStepStatus(
        flowSteps.finalize,
        "processing",
        "Updating campaign status in database..."
      );

      const updatePayload: Record<string, any> = {
        status: "active",
        txn_hash: txnHash,
        contract_status: 1,
        blockchain: selectedChain,
      };

      if (!isBaseChain && questAccountAddress) {
        updatePayload.quest_account_address = questAccountAddress;
      }

      const updateResponse = await fetch(`/api/quests/${questId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updatePayload),
      });

      if (!updateResponse.ok) {
        const errorMessage = `Failed to finalize ${flowLabel} campaign in database.`;
        setTransactionStepStatus(flowSteps.finalize, "error", errorMessage);
        throw new Error(errorMessage);
      }

      setTransactionStepStatus(
        flowSteps.finalize,
        "success",
        `${flowLabel} campaign is active.`
      );

      return { questId };
    },
    [
      approveBasePaymentAmount,
      chainConfig.name,
      chainConfig.tokens.usdc,
      createQuestUnified,
      ensureInitialized,
      isAppropriateWalletConnected,
      setTransactionStepStatus,
    ]
  );

  // Bulk operations for custom KOL list
  const onSubmit = async (values: CampaignFormValues) => {
    // Double-check minimum reward per winner validation (should already be caught by form.trigger, but safety net)
    if (
      values.reward_system === "first_come" ||
      values.reward_system === "raffle"
    ) {
      if (values.reward_pool > 0 && values.total_users_to_reward > 0) {
        const taskCount = values.tasks?.length ?? 0;
        const minPerUser = getDynamicMinRewardPerUser(taskCount);
        const rewardPerWinner =
          values.reward_pool / values.total_users_to_reward;
        if (rewardPerWinner < minPerUser) {
          toast({
            title: "Validation Error",
            description: `Reward per user is too low. It must be at least $${minPerUser.toFixed(
              2,
            )} based on ${taskCount} task(s). Current: $${rewardPerWinner.toFixed(
              2,
            )}.`,
            variant: "destructive",
          });
          return;
        }
      }
    } else if (values.reward_system === "custom" && values.kolListData) {
      const taskCount = values.tasks?.length ?? 0;
      const minPerUser = getDynamicMinRewardPerUser(taskCount);
      const invalidKols = values.kolListData.filter(
        (kol) => kol.amount > 0 && kol.amount < minPerUser,
      );
      if (invalidKols.length > 0) {
        toast({
          title: "Validation Error",
          description: `${invalidKols.length
            } user(s) have rewards below the minimum of $${minPerUser.toFixed(
              2,
            )} per user based on ${taskCount} task(s). Please update their amounts.`,
          variant: "destructive",
        });
        return;
      }
    }

    // const sanitizedAddons = normalizeCampaignAddons(values.addons);
    const sanitizedAddons = normalizeCampaignAddonsConfig(values.addons);
    const submitAddonContext = {
      reward_system: values.reward_system,
      eligibility_type: values.eligibility_type || "filters",
      eligibleKolListData: values.eligibleKolListData || [],
      is_smart_account: !!values.is_smart_account,
      is_verified_account: !!values.is_verified_account,
      dm_reward_per_action: sanitizedAddons.dm_reward_per_action,
    };
    const isDmAddonAvailableForSubmit = isCampaignAddonAvailable(
      "dm_service",
      submitAddonContext
    );

    if (sanitizedAddons.dm_service && !isDmAddonAvailableForSubmit) {
      toast({
        title: "Add-on Not Available",
        description:
          "DM service is currently available only for campaigns with an Eligible KOL list.",
        variant: "destructive",
      });
      return;
    }

    const isDmAddonAudienceValidForSubmit =
      sanitizedAddons.dm_service_campaign?.eligibility_type !== "kol_list" ||
      (sanitizedAddons.dm_service_campaign?.eligibleKolListData?.length || 0) > 0;

    if (sanitizedAddons.dm_service && !isDmAddonAudienceValidForSubmit) {
      toast({
        title: "Add-on Audience Required",
        description:
          "Add at least one eligible KOL for the DM service campaign audience or switch it back to Everyone.",
        variant: "destructive",
      });
      return;
    }

    const submitValues = normalizeCampaignFormState(
      {
        ...values,
        addons: sanitizedAddons,
      },
      {
        fallbackCreatorHandle: dbUser?.x_handle || "",
        shouldDefaultToCreatorHandle: isFromAudienceList,
      }
    ) as CampaignFormValues;

    const submitAddonsAmount = getCampaignAddonsAmount(
      sanitizedAddons,
      submitAddonContext
    );

    // Update campaign
    if (isUpdateAction) {
      setIsSubmitting(true);
      try {
        const payload = fromCampaign(submitValues);
        await updateQuestDetails(campaignId, payload);
      } catch {
        toast({
          title: "Server Error",
          description: "Failed to update the campaign",
          variant: "destructive",
        });
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    const selectedChain = submitValues.blockchain;
    const isBaseChain = selectedChain === "base";
    const shouldCreateXdmCampaign =
      sanitizedAddons.dm_service && submitAddonsAmount > 0;
    const timeline = buildTransactionTimeline({
      isBaseChain,
      includeXdmFlow: shouldCreateXdmCampaign,
    });
    const publishIdempotencyKeys = getOrCreatePublishIdempotencyKeys();

    setIsTransactionModalOpen(true);
    setTransactionError(null);
    setPendingMainRetry(null);
    setPendingXdmRetry(null);
    clearPersistedPendingRetry();
    if (currentDraftId) {
      writePendingRetryStateToStorage(currentDraftId, {
        idempotencyKeys: publishIdempotencyKeys,
      });
    }
    transactionTemplateStepsRef.current = timeline.steps;
    setTransactionSteps(timeline.steps);
    let createdMainQuestId: string | null = null;

    try {
      setIsSubmitting(true);

      const actualRewardPool = getActualRewardPool(submitValues);
      const shouldUseCombinedBaseApproval = isBaseChain && shouldCreateXdmCampaign;
      const tasksForApi = mapTasksForApi(submitValues.tasks);

      const mainCreatePayload = {
        ...submitValues,
        addons: undefined,
        tasks: tasksForApi,
        reward_system:
          submitValues.reward_system === "raffle"
            ? "first_come"
            : submitValues.reward_system,
        is_raffle: submitValues.reward_system === "raffle",
        status: "draft",
        blockchain: selectedChain,
        token_address: chainConfig.tokens.usdc,
        service_fee: calculateServiceFee(actualRewardPool),
        fee_percentage: SERVICE_FEE_PERCENT,
      };
      const combinedApprovalAmount = shouldUseCombinedBaseApproval
        ? getRewardAmountForChain(actualRewardPool, true) +
        getRewardAmountForChain(submitAddonsAmount, true)
        : undefined;

      const mainResult = await publishQuestFlow({
        createPayload: mainCreatePayload,
        feeBaseAmount: actualRewardPool,
        approvalAmount: combinedApprovalAmount,
        selectedChain,
        isBaseChain,
        flowSteps: timeline.mainFlowSteps,
        flowLabel: "Main",
        onQuestCreated: (questId) => {
          createdMainQuestId = questId;
          setCreatedQuestId(questId);
          const nextPendingMainRetry: PendingMainRetry = {
            questId,
            createPayload: mainCreatePayload,
            feeBaseAmount: actualRewardPool,
            selectedChain,
            isBaseChain,
            flowSteps: timeline.mainFlowSteps,
            includeXdmFlow: shouldCreateXdmCampaign,
            idempotencyKeys: publishIdempotencyKeys,
          };
          setPendingMainRetry(nextPendingMainRetry);
          if (currentDraftId) {
            writePendingRetryStateToStorage(currentDraftId, {
              mainQuestId: questId,
              idempotencyKeys: publishIdempotencyKeys,
              pendingMainRetry: nextPendingMainRetry,
            });
          }
        },
        idempotencyKey: publishIdempotencyKeys.mainCreateKey,
        operationScope: MAIN_CREATE_OPERATION_SCOPE,
      });

      setCreatedQuestId(mainResult.questId);
      setPendingMainRetry(null);
      if (currentDraftId) {
        writePendingRetryStateToStorage(currentDraftId, {
          mainQuestId: mainResult.questId,
          idempotencyKeys: publishIdempotencyKeys,
        });
      }

      if (shouldCreateXdmCampaign && timeline.xdmFlowSteps) {
        const xdmFlowSteps = timeline.xdmFlowSteps;
        const xdmCreatePayload = buildXdmCreatePayload({
          submitValues,
          submitAddonsAmount,
          selectedChain,
          tokenAddress: chainConfig.tokens.usdc,
        });
        let createdXdmQuestId: string | null = null;

        try {
          await publishQuestFlow({
            createPayload: xdmCreatePayload,
            createEndpoint: `/api/quests/${mainResult.questId}/addons/action`,
            feeBaseAmount: submitAddonsAmount,
            selectedChain,
            isBaseChain,
            flowSteps: xdmFlowSteps,
            flowLabel: "DM service",
            skipApprovalCheck: shouldUseCombinedBaseApproval,
            idempotencyKey: publishIdempotencyKeys.dmCreateKey,
            operationScope: DM_ADDON_CREATE_OPERATION_SCOPE,
            onQuestCreated: (questId) => {
              createdXdmQuestId = questId;
              const nextPendingXdmRetry: PendingXdmRetry = {
                questId,
                idempotencyKey: publishIdempotencyKeys.dmCreateKey,
                createPayload: xdmCreatePayload,
                createEndpoint: `/api/quests/${mainResult.questId}/addons/action`,
                feeBaseAmount: submitAddonsAmount,
                selectedChain,
                isBaseChain,
                flowSteps: xdmFlowSteps,
              };
              setPendingXdmRetry(nextPendingXdmRetry);
              if (currentDraftId) {
                writePendingRetryStateToStorage(currentDraftId, {
                  mainQuestId: mainResult.questId,
                  idempotencyKeys: publishIdempotencyKeys,
                  pendingXdmRetry: nextPendingXdmRetry,
                });
              }
            },
          });
        } catch (error: any) {
          const addonErrorMessage = error?.message
            ? `Campaign is live. ${error.message}`
            : "Campaign is live, but DM service failed. Retry to launch the DM service campaign.";
          const nextPendingXdmRetry: PendingXdmRetry = {
            questId: createdXdmQuestId ?? undefined,
            idempotencyKey: publishIdempotencyKeys.dmCreateKey,
            createPayload: xdmCreatePayload,
            createEndpoint: `/api/quests/${mainResult.questId}/addons/action`,
            feeBaseAmount: submitAddonsAmount,
            selectedChain,
            isBaseChain,
            flowSteps: xdmFlowSteps,
          };
          setPendingXdmRetry(nextPendingXdmRetry);
          if (currentDraftId) {
            writePendingRetryStateToStorage(currentDraftId, {
              mainQuestId: mainResult.questId,
              idempotencyKeys: publishIdempotencyKeys,
              pendingXdmRetry: nextPendingXdmRetry,
            });
          }
          setTransactionError(addonErrorMessage);
          return;
        }
      }

      markFinalStepSuccess(
        shouldCreateXdmCampaign
          ? "Campaign and DM service  are live."
          : "Campaign created successfully."
      );
      setShowSuccessPopup(true);
      setIsTransactionModalOpen(false);
      setPendingXdmRetry(null);
      clearPersistedPendingRetry();
      setActiveIdempotencyKeys(null);

      // Clean up draft after successful quest creation
      if (currentDraftId) {
        deleteDraft(currentDraftId);
        setCurrentDraftId(null);
      }
    } catch (error: any) {
      console.error("Error creating campaign:", error);
      if (createdMainQuestId) {
        const errorMessage = error?.message
          ? `Campaign saved. ${error.message}`
          : "Campaign saved, but launch transaction failed. Retry to continue publishing this campaign.";
        setTransactionError(errorMessage);
        return;
      }
      setTransactionError(error.message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };
  const handleMainButtonClick = async () => {
    if (!isUpdateAction && pendingMainRetry) {
      applyPendingMainRetryTimeline(pendingMainRetry);
      setIsTransactionModalOpen(true);
      await handleTransactionRetry();
      return;
    }

    if (!isUpdateAction && pendingXdmRetry) {
      applyPendingXdmRetryTimeline(pendingXdmRetry);
      setIsTransactionModalOpen(true);
      await handleTransactionRetry();
      return;
    }

    // Validate form - creator_x_handle should already be set correctly via useEffect
    // Ensure creator_x_handle is set before validation
    if (!form.getValues("creator_x_handle") && dbUser?.x_handle) {
      form.setValue("creator_x_handle", normalizeXHandle(dbUser.x_handle));
    }

    const isValid = await form.trigger();
    if (!isValid) {
      // Get form errors
      const errors = form.formState.errors;
      if (errors.reward_pool) {
        toast({
          title: "Validation Error",
          description:
            errors.reward_pool.message || "Please check reward pool settings",
          variant: "destructive",
        });
      } else if (errors.kolListData) {
        toast({
          title: "Validation Error",
          description:
            errors.kolListData.message || "Please check KOL list settings",
          variant: "destructive",
        });
      } else if (errors.creator_x_handle) {
        // This shouldn't happen now, but handle it gracefully
        toast({
          title: "Validation Error",
          description: "Please ensure your 𝕏 handle is set correctly",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Validation Error",
          description: "Please complete all required fields correctly",
          variant: "destructive",
        });
      }
      // Don't throw, just return - the toast will inform the user
      return;
    }

    // If validation passes, proceed with submission
    const values = form.getValues();
    await onSubmit(values);
  };

  const handleTransactionRetry = async () => {
    if (pendingMainRetry) {
      const { templateSteps, resumedSteps } =
        buildPendingMainRetryTimeline(pendingMainRetry);

      const retryStepTitles = new Set<string>([
        pendingMainRetry.flowSteps.launch,
        pendingMainRetry.flowSteps.finalize,
        FINAL_SUCCESS_STEP_TITLE,
        ...(pendingMainRetry.flowSteps.approve
          ? [pendingMainRetry.flowSteps.approve]
          : []),
      ]);
      const templateStepsByTitle = new Map(
        templateSteps.map((step) => [step.title, step]),
      );
      transactionTemplateStepsRef.current = templateSteps;

      setTransactionError(null);
      setIsSubmitting(true);
      setTransactionSteps(
        resumedSteps.map((step) => {
          if (!retryStepTitles.has(step.title)) {
            return step;
          }

          const templateStep = templateStepsByTitle.get(step.title);
          return {
            ...step,
            status: "pending",
            message: templateStep?.message,
          };
        }),
      );

      try {
        const retryFormValues = form.getValues() as CampaignFormValues;
        // const retryAddons = normalizeCampaignAddons(retryFormValues.addons);
        const retryAddons = normalizeCampaignAddonsConfig(
          retryFormValues.addons
        );
        const retryAddonContext = {
          reward_system: retryFormValues.reward_system,
          eligibility_type: retryFormValues.eligibility_type || "filters",
          eligibleKolListData: retryFormValues.eligibleKolListData || [],
          is_smart_account: !!retryFormValues.is_smart_account,
          is_verified_account: !!retryFormValues.is_verified_account,
          dm_reward_per_action: retryAddons.dm_reward_per_action,
        };
        const retryAddonsAmount = getCampaignAddonsAmount(
          retryAddons,
          retryAddonContext
        );
        const shouldCreateXdmCampaign =
          retryAddons.dm_service && retryAddonsAmount > 0;
        const shouldUseCombinedBaseApproval =
          pendingMainRetry.isBaseChain && shouldCreateXdmCampaign;
        const combinedApprovalAmount = shouldUseCombinedBaseApproval
          ? getRewardAmountForChain(pendingMainRetry.feeBaseAmount, true) +
          getRewardAmountForChain(retryAddonsAmount, true)
          : undefined;

        const mainResult = await publishQuestFlow({
          createPayload: pendingMainRetry.createPayload,
          feeBaseAmount: pendingMainRetry.feeBaseAmount,
          approvalAmount: combinedApprovalAmount,
          selectedChain: pendingMainRetry.selectedChain,
          isBaseChain: pendingMainRetry.isBaseChain,
          flowSteps: pendingMainRetry.flowSteps,
          flowLabel: "Main",
          skipDatabaseCreate: true,
          existingQuestId: pendingMainRetry.questId,
        });

        setCreatedQuestId(mainResult.questId);
        setPendingMainRetry(null);
        clearPersistedPendingRetry();
        if (currentDraftId) {
          writePendingRetryStateToStorage(currentDraftId, {
            mainQuestId: mainResult.questId,
            idempotencyKeys: pendingMainRetry.idempotencyKeys,
          });
        }

        if (shouldCreateXdmCampaign) {
          const xdmFlowSteps = getFlowStepTitles(
            "DM service",
            pendingMainRetry.isBaseChain,
            {
              includeApproval: !shouldUseCombinedBaseApproval,
            }
          );
          const xdmCreatePayload = buildXdmCreatePayload({
            submitValues: {
              ...retryFormValues,
              addons: retryAddons,
            },
            submitAddonsAmount: retryAddonsAmount,
            selectedChain: pendingMainRetry.selectedChain,
            tokenAddress: chainConfig.tokens.usdc,
          });
          let createdXdmQuestId: string | null = null;

          try {
            await publishQuestFlow({
              createPayload: xdmCreatePayload,
              createEndpoint: `/api/quests/${mainResult.questId}/addons/action`,
              feeBaseAmount: retryAddonsAmount,
              selectedChain: pendingMainRetry.selectedChain,
              isBaseChain: pendingMainRetry.isBaseChain,
              flowSteps: xdmFlowSteps,
              flowLabel: "DM service",
              skipApprovalCheck: shouldUseCombinedBaseApproval,
              idempotencyKey: pendingMainRetry.idempotencyKeys.dmCreateKey,
              operationScope: DM_ADDON_CREATE_OPERATION_SCOPE,
              onQuestCreated: (questId) => {
                createdXdmQuestId = questId;
                const nextPendingXdmRetry: PendingXdmRetry = {
                  questId,
                  idempotencyKey: pendingMainRetry.idempotencyKeys.dmCreateKey,
                  createPayload: xdmCreatePayload,
                  createEndpoint: `/api/quests/${mainResult.questId}/addons/action`,
                  feeBaseAmount: retryAddonsAmount,
                  selectedChain: pendingMainRetry.selectedChain,
                  isBaseChain: pendingMainRetry.isBaseChain,
                  flowSteps: xdmFlowSteps,
                };
                setPendingXdmRetry(nextPendingXdmRetry);
                if (currentDraftId) {
                  writePendingRetryStateToStorage(currentDraftId, {
                    mainQuestId: mainResult.questId,
                    idempotencyKeys: pendingMainRetry.idempotencyKeys,
                    pendingXdmRetry: nextPendingXdmRetry,
                  });
                }
              },
            });
          } catch (error: any) {
            const addonErrorMessage = error?.message
              ? `Campaign is live. ${error.message}`
              : "Campaign is live, but DM service failed. Retry to launch the DM service campaign.";
            const nextPendingXdmRetry: PendingXdmRetry = {
              questId: createdXdmQuestId ?? undefined,
              idempotencyKey: pendingMainRetry.idempotencyKeys.dmCreateKey,
              createPayload: xdmCreatePayload,
              createEndpoint: `/api/quests/${mainResult.questId}/addons/action`,
              feeBaseAmount: retryAddonsAmount,
              selectedChain: pendingMainRetry.selectedChain,
              isBaseChain: pendingMainRetry.isBaseChain,
              flowSteps: xdmFlowSteps,
            };
            setPendingXdmRetry(nextPendingXdmRetry);
            if (currentDraftId) {
              writePendingRetryStateToStorage(currentDraftId, {
                mainQuestId: mainResult.questId,
                idempotencyKeys: pendingMainRetry.idempotencyKeys,
                pendingXdmRetry: nextPendingXdmRetry,
              });
            }
            setTransactionError(addonErrorMessage);
            return;
          }
        }

        markFinalStepSuccess(
          shouldCreateXdmCampaign
            ? "Campaign and DM service are live."
            : "Campaign created successfully."
        );
        setPendingXdmRetry(null);
        clearPersistedPendingRetry();
        setActiveIdempotencyKeys(null);
        setShowSuccessPopup(true);
        setIsTransactionModalOpen(false);

        if (currentDraftId) {
          deleteDraft(currentDraftId);
          setCurrentDraftId(null);
        }
      } catch (error: any) {
        console.error("Error retrying main campaign:", error);
        setTransactionError(
          error?.message ||
          "Campaign saved, but launch transaction retry failed.",
        );
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!pendingXdmRetry) {
      await onSubmit(form.getValues());
      return;
    }

    const { templateSteps, resumedSteps } =
      buildPendingXdmRetryTimeline(pendingXdmRetry);

    const retryStepTitles = new Set<string>([
      ...(pendingXdmRetry.questId ? [] : [pendingXdmRetry.flowSteps.save]),
      pendingXdmRetry.flowSteps.launch,
      pendingXdmRetry.flowSteps.finalize,
      FINAL_SUCCESS_STEP_TITLE,
      ...(pendingXdmRetry.flowSteps.approve
        ? [pendingXdmRetry.flowSteps.approve]
        : []),
    ]);
    const templateStepsByTitle = new Map(
      templateSteps.map((step) => [step.title, step]),
    );
    transactionTemplateStepsRef.current = templateSteps;

    setTransactionError(null);
    setIsSubmitting(true);
    setTransactionSteps(
      resumedSteps.map((step) => {
        if (!retryStepTitles.has(step.title)) {
          return step;
        }

        const templateStep = templateStepsByTitle.get(step.title);
        return {
          ...step,
          status: "pending",
          message: templateStep?.message,
        };
      }),
    );

    try {
      await publishQuestFlow({
        createPayload: pendingXdmRetry.createPayload,
        createEndpoint: pendingXdmRetry.createEndpoint,
        feeBaseAmount: pendingXdmRetry.feeBaseAmount,
        selectedChain: pendingXdmRetry.selectedChain,
        isBaseChain: pendingXdmRetry.isBaseChain,
        flowSteps: pendingXdmRetry.flowSteps,
        flowLabel: "DM service",
        skipDatabaseCreate: !!pendingXdmRetry.questId,
        existingQuestId: pendingXdmRetry.questId,
        idempotencyKey: pendingXdmRetry.idempotencyKey,
        operationScope: DM_ADDON_CREATE_OPERATION_SCOPE,
      });

      markFinalStepSuccess("Campaign and DM service are live.");
      setPendingXdmRetry(null);
      clearPersistedPendingRetry();
      setActiveIdempotencyKeys(null);
      setShowSuccessPopup(true);
      setIsTransactionModalOpen(false);

      if (currentDraftId) {
        deleteDraft(currentDraftId);
        setCurrentDraftId(null);
      }
    } catch (error: any) {
      console.error("Error retrying DM service:", error);
      setTransactionError(
        error?.message ||
        "Campaign is live, but DM service retry failed.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Use useWatch to ensure component re-renders when form values change
  const watchedStep1 = useWatch({
    control: form.control,
    name: ["title", "start_date", "end_date", "tasks"],
  });
  const [title, startDate, endDate, tasks] = watchedStep1 ?? [];

  const watchedStep2 = useWatch({
    control: form.control,
    name: [
      "reward_system",
      "reward_pool",
      "total_users_to_reward",
      "kolListData",
      "eligibility_type",
      "eligibleKolListData",
      "is_smart_account",
      "is_verified_account",
      "addons",
      "addons.dm_service_campaign.eligibility_type",
      "addons.dm_service_campaign.eligibleKolListData",
    ],
  });
  const [
    rewardSystem,
    rewardPool,
    totalUsersToReward,
    kolListData,
    eligibilityType,
    eligibleKolListData,
    isSmartAccount,
    isVerifiedAccount,
    addons,
    dmServiceCampaignEligibilityType,
    dmServiceCampaignEligibleKolListData,
  ] = watchedStep2 ?? [];
  const normalizedAddons = useMemo(
    () => normalizeCampaignAddonsConfig(addons),
    [addons]
  );
  const dmServiceCampaignConfig = useMemo(() => ({
    ...DEFAULT_DM_SERVICE_CAMPAIGN_CONFIG,
    ...(normalizedAddons.dm_service_campaign || {}),
    eligibility_type:
      dmServiceCampaignEligibilityType ||
      normalizedAddons.dm_service_campaign?.eligibility_type ||
      "filters",
    eligibleKolListData:
      dmServiceCampaignEligibleKolListData ||
      normalizedAddons.dm_service_campaign?.eligibleKolListData ||
      [],
  }), [normalizedAddons, dmServiceCampaignEligibilityType, dmServiceCampaignEligibleKolListData]);

  const isAddonsEnabledForCampaign = useMemo(
    () => isAddonsStepAvailable({
      reward_system: rewardSystem,
      eligibility_type: eligibilityType || "filters",
      eligibleKolListData: eligibleKolListData || [],
      is_smart_account: !!isSmartAccount,
      is_verified_account: !!isVerifiedAccount,
    }),
    [rewardSystem, eligibilityType, eligibleKolListData, isSmartAccount, isVerifiedAccount]
  );
  const isDmAddonEligible = useMemo(
    () => isCampaignAddonAvailable("dm_service", {
      reward_system: rewardSystem,
      eligibility_type: eligibilityType || "filters",
      eligibleKolListData: eligibleKolListData || [],
      is_smart_account: !!isSmartAccount,
      is_verified_account: !!isVerifiedAccount,
    }),
    [rewardSystem, eligibilityType, eligibleKolListData, isSmartAccount, isVerifiedAccount]
  );
  const isDmAddonAudienceValid = useMemo(
    () =>
      dmServiceCampaignConfig.eligibility_type !== "kol_list" ||
      (dmServiceCampaignConfig.eligibleKolListData?.length || 0) > 0,
    [dmServiceCampaignConfig.eligibility_type, dmServiceCampaignConfig.eligibleKolListData]
  );
  const isDmRewardValid = useMemo(
    () =>
      !normalizedAddons.dm_service ||
      normalizedAddons.dm_reward_per_action === null ||
      normalizedAddons.dm_reward_per_action >= MIN_DM_REWARD_DISPLAY,
    [normalizedAddons.dm_service, normalizedAddons.dm_reward_per_action]
  );
  const isAddonsStepValid = useMemo(
    () => (!normalizedAddons.dm_service || (isDmAddonEligible && isDmAddonAudienceValid)) && isDmRewardValid,
    [normalizedAddons.dm_service, isDmAddonEligible, isDmAddonAudienceValid, isDmRewardValid]
  );

  // reviewStepNumber declared here so handleNext and getContinueButtonState can both use it
  const reviewStepNumber = useMemo(
    () => (isAddonsEnabledForCampaign ? 4 : 3),
    [isAddonsEnabledForCampaign]
  );

  // Validation for each step
  const isStep1Valid = useMemo(() => {
    if (!title || !startDate || !endDate || !tasks || tasks.length === 0) {
      return false;
    }
    if (!isEndDateValid(startDate, endDate)) {
      return false;
    }
    const areTasksValid = tasks.every(
      (task) => campaignTaskSchema.safeParse(task).success,
    );
    return areTasksValid;
  }, [title, startDate, endDate, tasks]);

  const isStep2Valid = useMemo(() => {
    if (!isStep1Valid) {
      return false;
    }
    const pool = rewardPool ?? 0;
    const winners = totalUsersToReward ?? 0;
    const rewardsValid =
      rewardSystem &&
      (rewardSystem === "custom"
        ? kolListData && (kolListData?.length || 0) > 0
        : pool >= MIN_REWARD_POOL && winners > 0);

    if (!rewardsValid) return false;

    if (rewardSystem === "first_come" || rewardSystem === "raffle") {
      if (pool > 0 && winners > 0) {
        const taskList = tasks || [];
        const minPerUser = getDynamicMinRewardPerUser(taskList.length);
        const rewardPerWinner = pool / winners;
        if (rewardPerWinner < minPerUser) return false;
      }

      const eligibility = eligibilityType || "filters";
      if (eligibility === "kol_list") {
        const eligibleCount = eligibleKolListData?.length || 0;
        if (eligibleCount === 0) return false;
      }

      if (rewardSystem === "raffle") {
        const formValues = form.getValues();
        const isValidPerDay = validateMinRewardRaffle(formValues);
        const isValidPer4Hours = validateMinPer4HhourRewardRaffle(formValues);
        return isValidPerDay && isValidPer4Hours;
      }
      return validateMinRewardRaffle(form.getValues());
    }

    if (rewardSystem === "custom") {
      const list = kolListData || [];
      if (list.length > 0) {
        const taskList = tasks || [];
        const minPerUser = getDynamicMinRewardPerUser(taskList.length);
        const hasInvalidAmount = list.some(
          (kol: any) => (kol?.amount ?? 0) < minPerUser,
        );
        if (hasInvalidAmount) return false;
      }
    }

    return true;
  }, [isStep1Valid, rewardSystem, rewardPool, totalUsersToReward, kolListData, eligibilityType, eligibleKolListData, tasks, form]);

  // Check if user has sufficient balance for the quest (required validation)
  const hasSufficientBalance = useMemo(() => {
    if (!walletBalances) {
      return false;
    }

    // Check native balance (minimum 0.0005 ETH/SOL required)
    const availableNative = Number(walletBalances.native_balance);
    const hasEnoughNative = availableNative >= 0.0005;

    // Check USDC balance for quest rewards + add-ons + service fee (required)
    const formValues = form.getValues();
    let baseRewardPool = formValues.reward_pool || 0;
    if (formValues.reward_system === "custom" && Array.isArray(formValues.kolListData)) {
      baseRewardPool = formValues.kolListData.reduce(
        (sum: number, kol: any) => sum + (kol.amount || 0),
        0
      );
    }
    const addonsAmount = getCampaignAddonsAmount(
      formValues.addons,
      {
        reward_system: formValues.reward_system,
        eligibility_type: formValues.eligibility_type || "filters",
        eligibleKolListData: formValues.eligibleKolListData || [],
        is_smart_account: !!formValues.is_smart_account,
        is_verified_account: !!formValues.is_verified_account,
        dm_reward_per_action: normalizeCampaignAddons(formValues.addons).dm_reward_per_action,
      }
    );
    const requiredUSDC = calculateTotalWithFee(baseRewardPool + addonsAmount);
    if (requiredUSDC <= 0) return hasEnoughNative;

    const availableUSDC = Number(walletBalances.usdc_balance);
    const hasEnoughUSDC = availableUSDC >= requiredUSDC;

    return hasEnoughNative && hasEnoughUSDC;
  }, [walletBalances, rewardSystem, rewardPool, kolListData, addons, eligibilityType, eligibleKolListData, isSmartAccount, isVerifiedAccount, form]);

  useEffect(() => {
    const wasAddonsEnabled = prevAddonsEnabledRef.current;
    const selectedAddons = normalizeCampaignAddons(form.getValues("addons"));

    if (!isAddonsEnabledForCampaign && selectedAddons.dm_service) {
      form.setValue("addons", { ...DEFAULT_CAMPAIGN_ADDONS }, { shouldDirty: true });
      if (wasAddonsEnabled) {
        toast({
          title: "Add-ons Removed",
          description:
            "Add-ons were removed because this campaign type doesn't support them.",
        });
      }
    }

    prevAddonsEnabledRef.current = isAddonsEnabledForCampaign;
  }, [form, isAddonsEnabledForCampaign]);

  const handleNext = () => {
    if (currentStep === 1) {
      if (isStep1Valid) {
        setCurrentStep((s) => s + 1);
      } else {
        // Provide specific feedback for time validation issues
        const startDate = form.watch("start_date");
        const endDate = form.watch("end_date");

        if (startDate && endDate) {
          if (!isEndDateValid(startDate, endDate)) {
            toast({
              title: "Invalid Date Range",
              description:
                "End date must be after start date. Please adjust your dates.",
            });
            return;
          }
        }

        // Generic validation error
        toast({
          title: "Validation Error",
          description:
            "Please complete all required fields and ensure dates are valid before continuing.",
        });
      }
    }
    if (currentStep === 2) {
      if (isStep2Valid) {
        setCurrentStep((s) => s + 1);
      } else {
        // Check if step 1 validation failed (dates became invalid)
        if (!isStep1Valid) {
          toast({
            title: "Date Validation Failed",
            description:
              "Your start or end dates have become invalid. Please return to step 1 and fix the date issues.",
          });
          setCurrentStep(1); // Force user back to step 1
          return;
        }

        // Check if reward system is not selected
        if (!form.watch("reward_system")) {
          toast({
            title: "Select Distribution Method",
            description:
              "Please select a reward distribution method (First Come First Serve, Raffle, or Custom) to continue.",
          });
          return;
        }

        // Step 2 specific validation error
        toast({
          title: "Step 2 Validation Error",
          description:
            "Please complete all required fields in rewards and eligibility before continuing.",
        });
      }
    }
    if (isAddonsEnabledForCampaign && currentStep === 3) {
      if (isAddonsStepValid) {
        setCurrentStep(4);
      } else if (!isDmRewardValid) {
        toast({
          title: "Invalid Reward Amount",
          description: `Reward per action must be at least $${MIN_DM_REWARD_DISPLAY.toFixed(2)} USDC. Please update the value before continuing.`,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Add-on Not Available",
          description:
            "DM service is currently available only for campaigns with an Eligible KOL list.",
        });
      }
      return;
    }
    if (currentStep === reviewStepNumber) {
      // Handle wallet connection check for selected chain
      if (!isAppropriateWalletConnected()) {
        toast({
          title: "Wallet Required",
          description: `Please connect your ${chainConfig.name} wallet using the wallet manager above.`,
        });
        return;
      }

      // For EVM chains, check network
      if (chainConfig.type === "EVM" && !isBaseNetwork) {
        switchToBaseNetwork();
        return;
      }

      // Call handleMainButtonClick - it will handle validation and errors internally
      handleMainButtonClick().catch((error) => {
        console.error("Error in handleMainButtonClick:", error);
        toast({
          title: "Error",
          description:
            error instanceof Error
              ? error.message
              : "An unexpected error occurred. Please try again.",
          variant: "destructive",
        });
      });
    }
  };

  const handleBack = () => {
    setCurrentStep((s) => s - 1);
  };

  const { disabled: isContinueDisabled, text: continueButtonText } = useMemo(() => {
    if (currentStep === 1) return { disabled: !isStep1Valid, text: "Continue" };
    if (currentStep === 2) {
      return { disabled: !isStep2Valid, text: "Continue" };
    }
    if (isAddonsEnabledForCampaign && currentStep === 3) {
      return { disabled: !isAddonsStepValid, text: "Continue" };
    }
    if (currentStep === reviewStepNumber) {
      // Check if appropriate wallet is connected for selected chain
      if (!isAppropriateWalletConnected()) {
        return {
          disabled: true,
          text: `Connect ${chainConfig.name} Wallet First`,
        };
      }

      // For EVM chains, check network
      if (chainConfig.type === "EVM" && !isBaseNetwork) {
        return {
          disabled: false,
          text: "Switch to Base Network",
        };
      }

      // Check if step 2 validation still passes (including minimum reward per winner)
      if (!isStep2Valid) {
        return {
          disabled: true,
          text: "Fix Validation Errors",
        };
      }

      if (isUpdateAction)
        return {
          disabled: false, // sufficient balances to publish not required when updating
          text: "Publish Campaign",
        };

      return {
        disabled: !hasSufficientBalance || !walletBalances, // Require sufficient balances to publish
        text: "Publish Campaign",
      };
    }
    return { disabled: true, text: "Continue" };
  }, [currentStep, isStep1Valid, isStep2Valid, isAddonsEnabledForCampaign, isAddonsStepValid, reviewStepNumber, isAppropriateWalletConnected, chainConfig, isBaseNetwork, isUpdateAction, hasSufficientBalance, walletBalances]);

  const campaignSteps = useMemo(() => [
    { title: "Details", shortTitle: "Details" },
    { title: "Rewards", shortTitle: "Rewards" },
    ...(isAddonsEnabledForCampaign
      ? [{ title: "Add-ons", shortTitle: "Add-ons" }]
      : []),
    { title: "Review & Publish", shortTitle: "Review" },
  ], [isAddonsEnabledForCampaign]);
  const totalSteps = campaignSteps.length;
  const currentStepLabel = useMemo(
    () => campaignSteps[currentStep - 1]?.title ?? "Details",
    [campaignSteps, currentStep]
  );

  useEffect(() => {
    if (currentStep > totalSteps) {
      setCurrentStep(totalSteps);
    }
  }, [currentStep, totalSteps]);

  useEffect(() => {
    if (isMobile || typeof window === "undefined") return;

    const sidebar = document.querySelector<HTMLElement>(
      '[data-desktop-sidebar="true"]',
    );
    if (!sidebar) return;

    const updateSidebarState = () => {
      setIsSidebarExpanded(sidebar.getBoundingClientRect().width > 80);
    };

    updateSidebarState();

    const resizeObserver = new ResizeObserver(updateSidebarState);
    resizeObserver.observe(sidebar);
    window.addEventListener("resize", updateSidebarState);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateSidebarState);
    };
  }, [isMobile]);

  // Show loading state while checking authentication
  if (!isAuthenticated) {
    return (
      <div className="container py-8 space-y-8 mx-auto">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-text mx-auto mb-4"></div>
            <p className="text-tertiary-text">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  // Show authentication prompt if not logged in
  if (!isAuthenticated) {
    return (
      <div className="container py-8 space-y-8 mx-auto">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center max-w-md">
            <h1 className="text-2xl font-bold text-primary-text mb-4">
              Authentication Required
            </h1>
            <p className="text-tertiary-text mb-6">
              You need to be logged in to create a campaign. Please connect your
              wallet and Twitter account.
            </p>
            <Button
              onClick={login}
              className="bg-primary-text text-primary-bg hover:bg-secondary-bg"
            >
              Connect Wallet & Login
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Show loading state while user data is being fetched
  if (!dbUser?.x_handle) {
    // TODO remove unused classes
    return (
      <div className="container py-8 space-y-8 mx-auto">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-text mx-auto mb-4"></div>
            <p className="text-tertiary-text">Loading user data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div
        className={`${isMobile
          ? "space-y-4 px-4 pb-20"
          : "space-y-6 pb-8 sm:space-y-8 sm:pb-10"
          }`}
      >
        <div className="sticky top-[var(--app-sticky-top)] z-20 -mx-4 border-b border-subtle-border bg-primary-bg px-4 pb-4 backdrop-blur supports-[backdrop-filter]:bg-primary-bg sm:mx-0 sm:px-0">
          <PageHeader
            title={isUpdateAction ? "Update Campaign" : "Create New Campaign"}
            titleClassName="text-2xl leading-8 font-normal"
            className="mb-0"
            reserveDescriptionSpace={false}
            action={
              !isUpdateAction ? (
                <SaveCampaignDraftButton
                  isSaved={isDraftSaved}
                  onClick={handleSaveDraft}
                />
              ) : null
            }
          />

          {isMobile ? (
            <p className="mt-2 text-xs font-medium text-secondary-text">
              Step {currentStep} of {totalSteps}: {currentStepLabel}
            </p>
          ) : (
            <div className="mt-4">
              <Stepper
                currentStep={currentStep}
                setCurrentStep={setCurrentStep}
                steps={campaignSteps}
              />
            </div>
          )}
        </div>

        {/* Promotional Banner - Option 1: Top of page (always visible) */}
        <div className="mb-2">
          <PromotionalBanner
            dismissible={true}
            variant="gradient"
            size={isMobile ? "sm" : "md"}
            endDate="December 31, 2025"
          />
        </div>

        <div className="w-full">
          <main>
            <CampaignForm isUpdateAction={isUpdateAction} {...form}>
              <form className="space-y-8">
                {/* Step 1: Quest Details */}

                {currentStep === 1 ? (
                  <Step1
                    {...{
                      isModalOpen,
                      setIsModalOpen,
                      setEditingTaskIndex,
                      editingTaskIndex,
                    }}
                  />
                ) : currentStep === 2 ? (
                  <Step2
                    {...{
                      selectedChainId,
                      setSelectedChainId,
                    }}
                  />
                ) : isAddonsEnabledForCampaign && currentStep === 3 ? (
                  <StepAddons />
                ) : currentStep === reviewStepNumber ? (
                  <Step3
                    {...{
                      isAdmin: !!dbUser.is_admin,
                      setWalletBalances,
                    }}
                  />
                ) : null}

                <div
                  className={`${isMobile ? "mt-6" : "mt-12"
                    } flex justify-between items-center`}
                >
                  <Button
                    type="button"
                    onClick={handleBack}
                    size={isMobile ? "sm" : "sm"}
                    variant="secondary"
                    disabled={currentStep === 1}
                    className={isMobile ? "text-xs px-3 py-1" : ""}
                  >
                    <ChevronLeft className="w-3 h-3 mr-1" />
                    Previous
                  </Button>
                  {/* Conditional rendering based on wallet and network state */}
                  <Button
                    type="button"
                    onClick={handleNext}
                    size={isMobile ? "sm" : "sm"}
                    disabled={
                      isContinueDisabled ||
                      isSubmitting ||
                      (currentStep === reviewStepNumber &&
                        !dbUser.is_admin &&
                        form.watch("reward_pool") < MIN_REWARD_POOL)
                    }
                    className={`flex items-center ${isMobile ? "space-x-1 text-xs px-3 py-1" : "space-x-2"
                      }`}
                  >
                    {isUpdateAction ? (
                      isSubmitting ? (
                        <>
                          <AppLoaderIcon className="border-primary-text size-[1.2em]" />
                          {isMobile ? "Updating..." : "Updating Campaign..."}
                        </>
                      ) : currentStep < totalSteps ? (
                        <span>Continue</span>
                      ) : (
                        <>
                          <span>Update</span>
                          <ArrowRight />
                        </>
                      )
                    ) : isSubmitting ? (
                      <>
                        <AppLoaderIcon className="border-primary-text size-[1.2em]" />
                        {isMobile ? "Creating..." : "Creating Campaign..."}
                      </>
                    ) : (
                      <>
                        <span>{continueButtonText}</span>
                        {currentStep < totalSteps && (
                          <ArrowRight
                            className={isMobile ? "w-3 h-3" : "w-5 h-5"}
                          />
                        )}
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CampaignForm>
          </main>
        </div>
      </div>

      {/* Fixed Navigation Arrows */}
      {!isMobile && (
        <>
          {/* Left Arrow - Previous Step */}
          <button
            type="button"
            onClick={handleBack}
            disabled={currentStep === 1}
            className={`fixed ${isSidebarExpanded ? "left-64" : "left-4"} top-1/2 -translate-y-1/2 z-50 w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg ${currentStep === 1
              ? "bg-secondary-bg border border-subtle-border text-tertiary-text cursor-not-allowed opacity-50"
              : "bg-secondary-bg border border-subtle-border text-primary-text hover:bg-tertiary-bg hover:border-red hover:text-red"
              }`}
            aria-label="Previous step"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          {/* Right Arrow - Next Step */}
          <button
            type="button"
            onClick={handleNext}
            disabled={
              isContinueDisabled ||
              isSubmitting ||
              (currentStep === reviewStepNumber &&
                !dbUser.is_admin &&
                form.watch("reward_pool") < MIN_REWARD_POOL)
            }
            className={`fixed right-4 top-1/2 -translate-y-1/2 z-50 w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg ${isContinueDisabled ||
              isSubmitting ||
              (currentStep === reviewStepNumber &&
                !dbUser.is_admin &&
                form.watch("reward_pool") < MIN_REWARD_POOL)
              ? "bg-secondary-bg border border-subtle-border text-tertiary-text cursor-not-allowed opacity-50"
              : "bg-secondary-bg border border-subtle-border text-primary-text hover:bg-tertiary-bg hover:border-red hover:text-red"
              }`}
            aria-label="Next step"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </>
      )}

      <SuccessPopup
        isOpen={showSuccessPopup}
        onClose={() => setShowSuccessPopup(false)}
        onCheckQuest={() => {
          setShowSuccessPopup(false);
          if (createdQuestId) {
            router.push(`/studio/campaigns/${createdQuestId}`);
          } else {
            router.push("/studio/campaigns");
          }
        }}
      />

      <TransactionModal
        isOpen={isTransactionModalOpen}
        onClose={handleCloseModal}
        steps={transactionSteps}
        error={transactionError}
        onRetry={handleTransactionRetry}
      />

      {pendingTemplate && (
        <TemplateEditModal
          isOpen={isTemplateEditModalOpen}
          onClose={() => {
            setIsTemplateEditModalOpen(false);
            setPendingTemplate(null);
            // Navigate back to create page if user cancels
            router.push("/studio/campaigns/strategies");
          }}
          template={pendingTemplate.template}
          onApply={handleTemplateEditApply}
        />
      )}
    </div>
  );
}

export { PageWrapper };
