"use client";

import KolListBuilder from "@/components/KolListBuilder";
import { AccountAgeSelector } from "@/components/account-age-selector";
import { KolTableContent, KolTableFooter } from "@/components/KolTable";
import LocationSelector from "@/components/LocationSelector";
import {
  BotIcon,
  CheckCircle2Icon,
  ChevronDown,
  ChevronUp,
  InfoIcon,
  MessageSquareIcon,
  PencilIcon,
  PlusIcon,
  UsersIcon,
} from "@/components/icons";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { FormCard } from "@/features/campaign/components/form-card";
import { TransactionModal } from "@/features/campaign/components/transaction-modal";
import { CampaignAddonCard } from "@/features/campaign/components/campaign-addon-card";
import { useDmServiceAddonPublisher } from "@/features/campaign/addons/use-dm-service-addon-publisher";
import { useQuestAddonsQuery, useAddonTargetsQuery } from "@/features/campaign/api";
import {
  DEFAULT_DM_SERVICE_CAMPAIGN_CONFIG,
  DmServiceCampaignConfig,
  getDmServiceAddonAmount,
  getDmUnitPrice,
  isCampaignAddonAvailable,
  normalizeCampaignAddons,
} from "@/features/campaign/create/addons-rules";
import { useToast } from "@/hooks/use-toast";
import {
  calculateServiceFee,
  calculateTotalWithFee,
  getServiceFeeLabel,
  MIN_DM_REWARD_DISPLAY,
} from "@/lib/constants";
import { AddonTarget, QuestAddonDetails, QuestDetails } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useConnectWallet } from "@privy-io/react-auth";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type CampaignAddonsTabProps = {
  quest: QuestDetails;
  onQuestUpdate?: () => Promise<void>;
};

type DmServiceDraft = {
  isOpen: boolean;
  dmConfig: DmServiceCampaignConfig;
  dmRewardPerAction: number;
  dmDopePointsPerAction: number | null;
  dmReachCount: number | null;
  dmMessage: string;
};


type ActiveAddonCardItem = {
  id: string;
  addonKey: "dm_service";
  title: string;
  eligibleKolCount: number;
  totalPrice: number;
  dmUnitPrice: number;
  completedTargets: number;
  availableTargets: number;
  dopePointsPerAction: number | null;
};

function asNumber(value: unknown, fallback = 0) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function getQuestAddonId(addon: QuestAddonDetails, index: number) {
  return addon.id || addon.quest_id || `addon-${index}`;
}

function getAddonActionKind(addon: QuestAddonDetails) {
  return addon.action_kind || addon.action_config?.action_kind || null;
}

function getAddonRewardPerAction(addon: QuestAddonDetails) {
  return (
    addon.reward_per_action ??
    addon.action_config?.config_json?.reward_per_action ??
    null
  );
}

function getAddonDopePointsPerAction(addon: QuestAddonDetails) {
  return (
    addon.dope_points_per_action ??
    addon.action_config?.config_json?.dope_points_per_action ??
    null
  );
}

function getAddonEligibleKolCount(addon: QuestAddonDetails) {
  return Math.max(
    asNumber(addon.action_target_stats?.total_targets, 0) ||
      asNumber(addon.total_users_to_reward, 0),
    0
  );
}

function AddonTargetsList({ addonId }: { addonId: string }) {
  const { data: targets = [], isLoading } = useAddonTargetsQuery(addonId);

  if (isLoading) {
    return (
      <div className="space-y-2 pt-2">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-8 animate-pulse rounded-md bg-primary-bg" />
        ))}
      </div>
    );
  }

  if (targets.length === 0) {
    return (
      <p className="pt-2 text-sm text-tertiary-text">No targets found for this add-on.</p>
    );
  }

  return (
    <div className="mt-3 max-h-72 overflow-y-auto rounded-lg border border-subtle-border">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-secondary-bg">
          <tr className="border-b border-subtle-border">
            <th className="px-3 py-2 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-tertiary-text">
              Handle
            </th>
            <th className="px-3 py-2 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-tertiary-text">
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {targets.map((target: AddonTarget, idx: number) => (
            <tr
              key={target.handle ?? idx}
              className="border-b border-subtle-border last:border-0 hover:bg-primary-bg/50"
            >
              <td className="px-3 py-2 font-medium text-primary-text">
                @{target.handle}
              </td>
              <td className="px-3 py-2 text-right">
                {target.status === "completed" ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-green-500/30 bg-green-500/10 px-2 py-0.5 text-[11px] font-medium text-green-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
                    Completed
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-subtle-border bg-primary-bg px-2 py-0.5 text-[11px] font-medium text-tertiary-text">
                    <span className="h-1.5 w-1.5 rounded-full bg-tertiary-text/60" />
                    Pending
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CompactActiveAddonCard({
  addon,
}: {
  addon: ActiveAddonCardItem;
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="rounded-xl border border-neutral-border bg-secondary-bg p-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="rounded-md border border-subtle-border bg-primary-bg p-2">
            <MessageSquareIcon className="h-4 w-4 text-secondary-text" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="truncate text-[15px] font-semibold text-primary-text">
                {addon.title}
              </p>
              <span className="inline-flex items-center rounded-full border border-subtle-border bg-primary-bg px-2.5 py-1 text-[11px] font-medium text-secondary-text">
                Active
              </span>
            </div>
            <p className="mt-1 text-sm text-secondary-text">
              DM outreach add-on
            </p>
          </div>
        </div>

        {addon.eligibleKolCount > 0 && (
          <button
            onClick={() => setIsExpanded((v) => !v)}
            className="flex shrink-0 items-center gap-1.5 rounded-lg border border-subtle-border bg-primary-bg px-3 py-1.5 text-xs font-medium text-secondary-text transition-colors hover:border-red/40 hover:text-primary-text"
          >
            {isExpanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
            {addon.eligibleKolCount} handles
          </button>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-5">
        <div className="rounded-lg border border-subtle-border bg-primary-bg px-3 py-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-tertiary-text">
            Unit price
          </p>
          <p className="mt-1 text-sm font-semibold text-secondary-text">
            ${addon.dmUnitPrice.toFixed(2)}
          </p>
        </div>
        <div className="rounded-lg border border-subtle-border bg-primary-bg px-3 py-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-tertiary-text">
            Targets
          </p>
          <p className="mt-1 text-sm font-semibold text-secondary-text">
            {addon.eligibleKolCount}
          </p>
        </div>
        <div className="rounded-lg border border-subtle-border bg-primary-bg px-3 py-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-tertiary-text">
            Total
          </p>
          <p className="mt-1 text-sm font-semibold text-secondary-text">
            ${addon.totalPrice.toFixed(2)}
          </p>
        </div>
        <div className="rounded-lg border border-subtle-border bg-primary-bg px-3 py-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-tertiary-text">
            Completed
          </p>
          <p className="mt-1 text-sm font-semibold text-secondary-text">
            {addon.completedTargets}
          </p>
        </div>
        <div className="rounded-lg border border-subtle-border bg-primary-bg px-3 py-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-tertiary-text">
            Remaining
          </p>
          <p className="mt-1 text-sm font-semibold text-secondary-text">
            {addon.availableTargets}
          </p>
        </div>
        {addon.dopePointsPerAction != null && addon.dopePointsPerAction > 0 && (
          <div className="rounded-lg border border-subtle-border bg-primary-bg px-3 py-2">
            <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-tertiary-text">
              Dope / DM
            </p>
            <p className="mt-1 text-sm font-semibold text-secondary-text">
              {addon.dopePointsPerAction}
            </p>
          </div>
        )}
      </div>

      {isExpanded && addon.id !== "dm-service-fallback" && (
        <div className="mt-4 border-t border-subtle-border pt-3">
          <AddonTargetsList addonId={addon.id} />
        </div>
      )}
    </div>
  );
}

function normalizeActiveAddonCards(addons: QuestAddonDetails[]): ActiveAddonCardItem[] {
  return addons.flatMap((addon, index) => {
    if (getAddonActionKind(addon) !== "x_dm") {
      return [];
    }

    const eligibleKolCount = getAddonEligibleKolCount(addon);
    const dmUnitPrice = getDmUnitPrice(getAddonRewardPerAction(addon));
    const totalPrice =
      asNumber(addon.reward_pool, 0) > 0
        ? asNumber(addon.reward_pool, 0)
        : eligibleKolCount * dmUnitPrice;
    const completedTargets = Math.max(
      asNumber(addon.action_target_stats?.completed_targets, 0),
      0
    );
    const availableTargets = Math.max(
      asNumber(addon.action_target_stats?.available_targets, 0),
      0
    );
    const dopePointsPerAction = getAddonDopePointsPerAction(addon);

    return [
      {
        id: getQuestAddonId(addon, index),
        addonKey: "dm_service",
        title: addon.title || "DM Service",
        eligibleKolCount,
        totalPrice,
        dmUnitPrice,
        completedTargets,
        availableTargets,
        dopePointsPerAction,
      },
    ];
  });
}

function SectionBadge({
  label,
  tone,
}: {
  label: string;
  tone: "success" | "neutral" | "warning";
}) {
  const toneClassName =
    tone === "success"
      ? "border-red/30 bg-red/10 text-primary-text"
      : tone === "warning"
        ? "border-subtle-border bg-secondary-bg text-secondary-text"
        : "border-subtle-border bg-primary-bg text-secondary-text";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium ${toneClassName}`}
    >
      {label}
    </span>
  );
}

function DmAudienceTabButton({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative h-8 px-4 text-sm font-medium transition-all cursor-pointer whitespace-nowrap -mb-[2px]",
        selected
          ? "text-primary-text border-b-2 border-red"
          : "text-tertiary-text hover:text-primary-text"
      )}
    >
      {children}
    </button>
  );
}

export default function CampaignAddonsTab({
  quest,
  onQuestUpdate,
}: CampaignAddonsTabProps) {
  const { toast } = useToast();
  const {
    data: fetchedQuestAddons = [],
    isLoading: isQuestAddonsLoading,
    refetch: refetchQuestAddons,
  } = useQuestAddonsQuery(quest.id);
  const selectedAddons = useMemo(
    () => normalizeCampaignAddons(quest.addons),
    [quest.addons]
  );
  const defaultDmRewardPerAction = useMemo(
    () => getDmUnitPrice(selectedAddons.dm_reward_per_action),
    [selectedAddons.dm_reward_per_action]
  );
  const defaultDmDopePointsPerAction = useMemo(
    () => selectedAddons.dm_dope_points_per_action ?? null,
    [selectedAddons.dm_dope_points_per_action]
  );
  const draftStorageKey = useMemo(
    () => `campaign-dm-service-draft:${quest.id}`,
    [quest.id]
  );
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
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [isEligibilityKolDialogOpen, setIsEligibilityKolDialogOpen] =
    useState(false);
  const [isConnectingWallet, setIsConnectingWallet] = useState(false);
  const [dmConfig, setDmConfig] = useState<DmServiceCampaignConfig>({
    ...DEFAULT_DM_SERVICE_CAMPAIGN_CONFIG,
  });
  const [dmRewardPerAction, setDmRewardPerAction] = useState<number>(
    defaultDmRewardPerAction
  );
  const [dmDopePointsPerAction, setDmDopePointsPerAction] = useState<
    number | null
  >(defaultDmDopePointsPerAction);
  const [dmReachCount, setDmReachCount] = useState<number | null>(null);
  const [dmMessage, setDmMessage] = useState<string>("");
  const [isDeletingAddon, setIsDeletingAddon] = useState(false);
  const [isDmAddonCancelled, setIsDmAddonCancelled] = useState(false);
  const hasHydratedDraftRef = useRef(false);
  const isConnectingWalletRef = useRef(false);

  const resetDmDraft = useCallback(
    (open = false) => {
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem(draftStorageKey);
      }

      setIsConfigModalOpen(open);
      setIsEligibilityKolDialogOpen(false);
      setDmConfig({ ...DEFAULT_DM_SERVICE_CAMPAIGN_CONFIG });
      setDmRewardPerAction(defaultDmRewardPerAction);
      setDmDopePointsPerAction(defaultDmDopePointsPerAction);
      setDmReachCount(null);
      setDmMessage("");
    },
    [
      defaultDmDopePointsPerAction,
      defaultDmRewardPerAction,
      draftStorageKey,
    ]
  );

  useEffect(() => {
    if (typeof window === "undefined") return;

    const rawDraft = window.sessionStorage.getItem(draftStorageKey);

    if (!rawDraft) {
      resetDmDraft(false);
      hasHydratedDraftRef.current = true;
      return;
    }

    try {
      const parsedDraft = JSON.parse(rawDraft) as Partial<DmServiceDraft>;

      setIsConfigModalOpen(parsedDraft.isOpen === true);
      setDmConfig({
        ...DEFAULT_DM_SERVICE_CAMPAIGN_CONFIG,
        ...(parsedDraft.dmConfig || {}),
      });
      setDmRewardPerAction(
        typeof parsedDraft.dmRewardPerAction === "number" &&
          Number.isFinite(parsedDraft.dmRewardPerAction)
          ? parsedDraft.dmRewardPerAction
          : defaultDmRewardPerAction
      );
      setDmDopePointsPerAction(
        parsedDraft.dmDopePointsPerAction === null ||
          typeof parsedDraft.dmDopePointsPerAction === "number"
          ? (parsedDraft.dmDopePointsPerAction ?? null)
          : defaultDmDopePointsPerAction
      );
      setDmReachCount(
        typeof parsedDraft.dmReachCount === "number"
          ? parsedDraft.dmReachCount
          : null
      );
      setDmMessage(
        typeof parsedDraft.dmMessage === "string" ? parsedDraft.dmMessage : ""
      );
    } catch (error) {
      console.error("Failed to restore DM service draft:", error);
      resetDmDraft(false);
    } finally {
      hasHydratedDraftRef.current = true;
    }
  }, [
    defaultDmDopePointsPerAction,
    defaultDmRewardPerAction,
    draftStorageKey,
    resetDmDraft,
  ]);

  useEffect(() => {
    if (!hasHydratedDraftRef.current || typeof window === "undefined") return;

    const draft: DmServiceDraft = {
      isOpen: isConfigModalOpen,
      dmConfig,
      dmRewardPerAction,
      dmDopePointsPerAction,
      dmReachCount,
      dmMessage,
    };

    window.sessionStorage.setItem(draftStorageKey, JSON.stringify(draft));
  }, [
    dmConfig,
    dmDopePointsPerAction,
    dmMessage,
    dmReachCount,
    dmRewardPerAction,
    draftStorageKey,
    isConfigModalOpen,
  ]);

  const handleLaunchSuccess = useCallback(async () => {
    resetDmDraft(false);

    try {
      await refetchQuestAddons();
      await onQuestUpdate?.();
    } catch (error) {
      console.error("Failed to refresh quest after adding DM service:", error);
    }
    toast({
      title: "DM service added",
      description: "The DM service add-on is now active for this campaign.",
    });
  }, [onQuestUpdate, refetchQuestAddons, resetDmDraft, toast]);

  const {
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
  } = useDmServiceAddonPublisher({
    quest,
    onSuccess: handleLaunchSuccess,
  });

  const eligibleKolListData = useMemo(
    () =>
      quest.eligible_kol_list && quest.eligible_kol_list.length > 0
        ? quest.eligible_kol_list
        : quest.kol_data,
    [quest.eligible_kol_list, quest.kol_data]
  );
  const eligibleKolCount = eligibleKolListData.length;
  const dmAddonAmount = getDmServiceAddonAmount(
    eligibleKolListData,
    selectedAddons.dm_reward_per_action
  );
  const dmUnitPrice = getDmUnitPrice(selectedAddons.dm_reward_per_action);
  const activeAddonCards = useMemo(() => {
    const normalizedCards = normalizeActiveAddonCards(
      fetchedQuestAddons.filter((a) => a.status === "active")
    );

    if (normalizedCards.length > 0 || isQuestAddonsLoading) {
      return normalizedCards;
    }

    // Only fall back to the stale parent flag when the server returned no
    // addon records at all. If it returned records (even all cancelled) trust
    // that data instead of the stale has_dm_service_addon boolean.
    const hasFallbackDmAddon =
      fetchedQuestAddons.length === 0 &&
      !isDmAddonCancelled &&
      (quest.has_dm_service_addon ?? selectedAddons.dm_service);

    if (!hasFallbackDmAddon) {
      return [];
    }

    return [
      {
        id: "dm-service-fallback",
        addonKey: "dm_service" as const,
        title: "DM Service",
        eligibleKolCount,
        totalPrice: dmAddonAmount,
        dmUnitPrice,
        completedTargets: 0,
        availableTargets: 0,
        dopePointsPerAction: null,
      },
    ];
  }, [
    dmAddonAmount,
    dmUnitPrice,
    eligibleKolCount,
    fetchedQuestAddons,
    isDmAddonCancelled,
    isQuestAddonsLoading,
    quest.has_dm_service_addon,
    selectedAddons.dm_service,
  ]);
  const draftAddon = fetchedQuestAddons.find((a) => a.status === "draft");
  const isDmAddonDraft = !!draftAddon;
  const activeAddonsCount = activeAddonCards.length;

  const baseAvailability = isCampaignAddonAvailable("dm_service", {
    reward_system: quest.reward_system,
    eligibility_type:
      quest.eligibility_type ||
      (eligibleKolCount > 0 ? "kol_list" : "filters"),
    eligibleKolListData,
  });
  const hasCampaignEnded = new Date(quest.end_date).getTime() <= Date.now();

  let unavailableReason: string | null = null;
  if (quest.status !== "active") {
    unavailableReason = "DM service can only be added to active campaigns.";
  } else if (hasCampaignEnded) {
    unavailableReason = "This campaign has already ended.";
  } else if (!baseAvailability) {
    unavailableReason =
      "DM service is currently available only for first-come or raffle campaigns with an Eligible KOL list.";
  }

  const canAddDmService = !unavailableReason;
  const shouldShowAvailableAddons = true;
  const addButtonLabel = isSubmitting
    ? isDmAddonDraft ? "Completing payment..." : "Launching..."
    : isConnectingWallet
      ? `Connecting ${chainConfig.name} Wallet...`
    : !isAppropriateWalletConnected()
      ? `Connect ${chainConfig.name} Wallet`
      : isDmAddonDraft
        ? "Complete Payment"
        : "Add DM Service";

  const openConfigModal = useCallback(() => {
    setIsConfigModalOpen(true);
  }, []);

  const dmEligibilityType = dmConfig.eligibility_type || "filters";
  const dmEligibleKolList = dmConfig.eligibleKolListData || [];
  const isDmConfigValid =
    dmEligibilityType !== "kol_list" || dmEligibleKolList.length > 0;
  const isDmRewardInvalid = dmRewardPerAction < MIN_DM_REWARD_DISPLAY;
  const effectiveReachCount =
    dmReachCount != null
      ? Math.min(dmReachCount, eligibleKolCount)
      : eligibleKolCount;
  const configuredDmAddonAmount = getDmServiceAddonAmount(
    eligibleKolListData,
    dmRewardPerAction,
    dmReachCount
  );
  const configuredServiceFee = calculateServiceFee(configuredDmAddonAmount);
  const configuredTotalPayable = calculateTotalWithFee(configuredDmAddonAmount);

  const handleConnectWallet = useCallback(async () => {
    isConnectingWalletRef.current = true;
    setIsConnectingWallet(true);

    try {
      await connectWallet();
    } catch (error) {
      console.error("Wallet connection request failed:", error);
    } finally {
      isConnectingWalletRef.current = false;
      setIsConnectingWallet(false);
    }
  }, [connectWallet]);

  const handleConfigModalOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen && isConnectingWalletRef.current) {
        return;
      }

      setIsConfigModalOpen(nextOpen);
    },
    []
  );

  const handleConfirmAddService = useCallback(async () => {
    if (isDmRewardInvalid) {
      toast({
        title: "Reward Too Low",
        description: `Reward per user must be at least $${MIN_DM_REWARD_DISPLAY.toFixed(2)}.`,
        variant: "destructive",
      });
      return;
    }

    if (!isDmConfigValid) {
      toast({
        title: "Add-on Audience Required",
        description:
          "Add at least one eligible KOL for the DM service audience or switch it to Everyone.",
        variant: "destructive",
      });
      return;
    }

    if (!isAppropriateWalletConnected()) {
      await handleConnectWallet();
      return;
    }

    setIsConfigModalOpen(false);

    try {
      if (isDmAddonDraft) {
        const addonId = draftAddon?.id ?? draftAddon?.quest_id;
        const feeBaseAmount = draftAddon?.reward_pool ?? 0;
        if (addonId) {
          await resumeDraftAddon({ addonId, feeBaseAmount });
        }
      } else {
        await launchDmService({
          feeBaseAmount: configuredDmAddonAmount,
          addonCampaign: dmConfig,
          dmRewardPerAction,
          dmDopePointsPerAction,
          dmReachCount,
          dmMessage,
        });
      }
    } catch (error) {
      console.error("Failed to launch DM service from add-ons tab:", error);
    }
  }, [
    configuredDmAddonAmount,
    dmConfig,
    dmDopePointsPerAction,
    dmMessage,
    dmReachCount,
    dmRewardPerAction,
    draftAddon,
    handleConnectWallet,
    isAppropriateWalletConnected,
    isDmAddonDraft,
    isDmConfigValid,
    isDmRewardInvalid,
    launchDmService,
    resumeDraftAddon,
    toast,
  ]);

  const handleResumeDraftAddon = useCallback(async () => {
    const addonId = draftAddon?.id ?? draftAddon?.quest_id;
    const feeBaseAmount = draftAddon?.reward_pool ?? 0;
    if (!addonId) return;
    try {
      await resumeDraftAddon({ addonId, feeBaseAmount });
    } catch (error) {
      console.error("Failed to resume draft DM service addon:", error);
    }
  }, [draftAddon, resumeDraftAddon]);

  const handleDeleteDraftAddon = useCallback(async () => {
    const addonId = draftAddon?.id ?? draftAddon?.quest_id;
    if (!addonId) return;
    setIsDeletingAddon(true);
    try {
      const { getClerkToken } = await import("@/lib/auth/clerk-token");
      const token = await getClerkToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(`/api/quests/${addonId}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ status: "cancelled" }),
      });

      if (!res.ok) throw new Error("Failed to cancel draft addon");

      setIsDmAddonCancelled(true);
      await refetchQuestAddons();
      await onQuestUpdate?.();
      toast({
        title: "Draft removed",
        description: "The draft DM service add-on has been removed.",
      });
    } catch (error) {
      console.error("Failed to delete draft DM service addon:", error);
      toast({
        title: "Error",
        description: "Could not remove the draft. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDeletingAddon(false);
    }
  }, [draftAddon, onQuestUpdate, refetchQuestAddons, toast]);

  return (
    <>
      <div className="space-y-6">
        {(activeAddonsCount > 0 || isDmAddonDraft) && (
          <FormCard className="p-6 border-neutral-border">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-semibold text-primary-text">
                  {isDmAddonDraft ? "Incomplete Add-ons" : "Active Add-ons"}
                </h3>
                <p className="mt-1 text-sm text-tertiary-text">
                  {isDmAddonDraft
                    ? "This add-on was created but payment was not completed. Resume to activate it or remove the draft."
                    : "See what is already attached to this campaign and add new services when available."}
                </p>
              </div>
              <SectionBadge
                label={isDmAddonDraft ? "Incomplete" : `${activeAddonsCount} active`}
                tone={isDmAddonDraft ? "warning" : "success"}
              />
            </div>

              <div className="space-y-3">
                {activeAddonCards.map((addon) => (
                  <CompactActiveAddonCard key={addon.id} addon={addon} />
                ))}
                {isDmAddonDraft && (
                  <div className="rounded-xl border border-subtle-border bg-secondary-bg p-4 shadow-sm">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="rounded-md border border-subtle-border bg-primary-bg p-2">
                          <MessageSquareIcon className="h-4 w-4 text-secondary-text" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <p className="truncate text-[15px] font-semibold text-primary-text">
                              DM Service
                            </p>
                            <SectionBadge label="Draft" tone="warning" />
                          </div>
                          <p className="mt-1 text-sm text-secondary-text">
                            Payment not completed. Complete the payment to activate DM outreach.
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setIsConfigModalOpen(true)}
                          disabled={isSubmitting || isDeletingAddon}
                          className="min-w-[120px]"
                        >
                          Edit Draft
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={handleDeleteDraftAddon}
                          disabled={isSubmitting || isDeletingAddon}
                          className="border-subtle-border text-secondary-text hover:text-primary-text"
                        >
                          {isDeletingAddon ? "Removing..." : "Remove Draft"}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
          </FormCard>
        )}

        {shouldShowAvailableAddons && (
          <FormCard className="p-6 border-neutral-border">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-semibold text-primary-text">
                  Available Add-ons
                </h3>
                <p className="mt-1 text-sm text-tertiary-text">
                  Add optional services without editing the original campaign
                  setup.
                </p>
              </div>
              <SectionBadge
                label={canAddDmService ? "Ready to add" : "Unavailable"}
                tone={canAddDmService ? "success" : "warning"}
              />
            </div>

            <CampaignAddonCard
              addonKey="dm_service"
              eligibleKolCount={eligibleKolCount}
              totalPrice={dmAddonAmount}
              dmUnitPrice={dmUnitPrice}
              isSelected={false}
              statusBadge={
                <SectionBadge
                  label={canAddDmService ? "Available" : "Unavailable"}
                  tone={canAddDmService ? "success" : "warning"}
                />
              }
              helperText={
                canAddDmService
                  ? "Optional add-on. Configure and launch DM outreach as a separate add-on campaign."
                  : unavailableReason || "This add-on is not available for this campaign."
              }
              action={
                canAddDmService ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={openConfigModal}
                    disabled={isSubmitting}
                    className="min-w-[164px]"
                  >
                    <PlusIcon className="mr-1.5 h-4 w-4" />
                    Add Service
                  </Button>
                ) : (
                  <div className="inline-flex items-center rounded-md border border-subtle-border bg-primary-bg px-3 py-2 text-sm font-medium text-secondary-text">
                    Not available
                  </div>
                )
              }
            />
          </FormCard>
        )}
      </div>

      <Dialog open={isConfigModalOpen} onOpenChange={handleConfigModalOpenChange}>
        <DialogContent
          className="w-[95vw] max-h-[85vh] max-w-4xl overflow-y-auto rounded-2xl border border-subtle-border bg-primary-bg p-6 shadow-2xl"
          onEscapeKeyDown={(event) => {
            if (isConnectingWalletRef.current) {
              event.preventDefault();
            }
          }}
          onInteractOutside={(event) => {
            if (isConnectingWalletRef.current) {
              event.preventDefault();
            }
          }}
          onPointerDownOutside={(event) => {
            if (isConnectingWalletRef.current) {
              event.preventDefault();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>Configure DM Service</DialogTitle>
          </DialogHeader>

          <div className="space-y-5">
            <div className="space-y-3">
              <div>
                <h4 className="text-sm font-semibold text-primary-text">
                  DM Campaign Rewards
                </h4>
                <p className="mt-1 text-xs text-tertiary-text">
                  Set reward per user and optional Dope points before
                  configuring DM campaign eligibility.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label
                    htmlFor="dmRewardPerUser"
                    className="text-sm font-medium text-secondary-text"
                  >
                    Reward per user (USDC)
                  </label>
                  <input
                    id="dmRewardPerUser"
                    type="number"
                    min="0"
                    step="0.01"
                    value={dmRewardPerAction}
                    onChange={(e) =>
                      setDmRewardPerAction(
                        Number(e.target.value || MIN_DM_REWARD_DISPLAY)
                      )
                    }
                    className={cn(
                      "h-10 w-full rounded-lg border bg-surface-secondary-bg px-3 text-sm text-primary-text focus:border-red focus:outline-none transition-all",
                      isDmRewardInvalid
                        ? "border-red text-red"
                        : "border-subtle-border"
                    )}
                  />
                  {isDmRewardInvalid ? (
                    <p className="text-xs text-red">
                      Minimum should be ${MIN_DM_REWARD_DISPLAY.toFixed(2)}.
                    </p>
                  ) : (
                    <p className="text-xs text-tertiary-text">
                      Minimum reward is $
                      {MIN_DM_REWARD_DISPLAY.toFixed(2)} per user.
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="dmDopePoints"
                    className="text-sm font-medium text-secondary-text"
                  >
                    Dope Points per DM
                  </label>
                  <input
                    id="dmDopePoints"
                    type="number"
                    min="0"
                    step="1"
                    value={dmDopePointsPerAction ?? ""}
                    onChange={(e) => {
                      const value = e.target.value.trim();
                      setDmDopePointsPerAction(
                        value === "" ? null : parseInt(value, 10) || 0
                      );
                    }}
                    placeholder="Optional"
                    className="h-10 w-full rounded-lg border border-subtle-border bg-surface-secondary-bg px-3 text-sm text-primary-text focus:border-red focus:outline-none transition-all"
                  />
                  <p className="text-xs text-tertiary-text">
                    Optional bonus Dope points awarded for each completed DM
                    action.
                  </p>
                </div>
              </div>

              {eligibleKolCount > 0 && (
                <div className="space-y-2">
                  <label
                    htmlFor="dmReachCount"
                    className="text-sm font-medium text-secondary-text"
                  >
                    KOLs to Reach (out of {eligibleKolCount})
                  </label>
                  <input
                    id="dmReachCount"
                    type="number"
                    min="1"
                    max={eligibleKolCount}
                    step="1"
                    value={dmReachCount ?? ""}
                    onChange={(e) => {
                      const value = e.target.value.trim();
                      setDmReachCount(
                        value === "" ? null : Math.min(parseInt(value, 10) || 1, eligibleKolCount)
                      );
                    }}
                    placeholder={`All ${eligibleKolCount}`}
                    className="h-10 w-full rounded-lg border border-subtle-border bg-surface-secondary-bg px-3 text-sm text-primary-text focus:border-red focus:outline-none transition-all"
                  />
                  <p className="text-xs text-tertiary-text">
                    Leave empty to reach all {eligibleKolCount} eligible KOLs.
                    Setting a lower number reduces the budget.
                  </p>
                </div>
              )}
            </div>

            <div className="border-t border-subtle-border pt-5 space-y-2">
              <div>
                <h4 className="text-sm font-semibold text-primary-text">
                  DM Message
                </h4>
                <p className="mt-1 text-xs text-tertiary-text">
                  The default message sent to KOLs when they complete the DM task.
                  Use variables to personalise each message.
                </p>
              </div>
              <textarea
                id="dm-message-textarea"
                rows={3}
                value={dmMessage}
                onChange={(e) => setDmMessage(e.target.value)}
                placeholder="Hey {{name}}! We are reaching out from the campaign community."
                className="w-full rounded-lg border border-subtle-border bg-surface-secondary-bg px-3 py-2 text-sm text-primary-text placeholder:text-tertiary-text focus:border-red focus:outline-none transition-all resize-none"
              />
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-tertiary-text">Insert:</span>
                {[
                  { label: "{{name}}", hint: "Display name" },
                  { label: "{{username}}", hint: "X handle" },
                ].map((v) => (
                  <button
                    key={v.label}
                    type="button"
                    onClick={() => {
                      const el = document.getElementById("dm-message-textarea") as HTMLTextAreaElement | null;
                      if (!el) {
                        setDmMessage((prev) => prev + v.label);
                        return;
                      }
                      const start = el.selectionStart ?? dmMessage.length;
                      const end = el.selectionEnd ?? start;
                      const next = dmMessage.slice(0, start) + v.label + dmMessage.slice(end);
                      setDmMessage(next);
                      requestAnimationFrame(() => {
                        el.focus();
                        const cursor = start + v.label.length;
                        el.setSelectionRange(cursor, cursor);
                      });
                    }}
                    className="rounded-md border border-subtle-border bg-primary-card px-2 py-0.5 text-xs text-secondary-text hover:bg-subtle-bg hover:text-primary-text transition-colors"
                    title={v.hint}
                  >
                    {v.label}
                  </button>
                ))}
                <span className="text-[11px] text-tertiary-text">
                  Replaced with each recipient&apos;s info when sent
                </span>
              </div>
            </div>

            <div className="border-t border-subtle-border pt-5">
              <div>
                <h4 className="text-sm font-semibold text-primary-text">
                  DM Service Campaign Eligibility
                </h4>
                <p className="mt-1 text-xs text-tertiary-text">
                  Configure who can participate in the DM add-on campaign
                  separately from the main campaign.
                </p>
              </div>

              <div className="mt-4 inline-flex min-w-fit self-start border-b border-subtle-border">
                <DmAudienceTabButton
                  selected={dmEligibilityType === "filters"}
                  onClick={() =>
                    setDmConfig((prev) => ({
                      ...prev,
                      eligibility_type: "filters",
                    }))
                  }
                >
                  Everyone
                </DmAudienceTabButton>

                <DmAudienceTabButton
                  selected={dmEligibilityType === "kol_list"}
                  onClick={() =>
                    setDmConfig((prev) => ({
                      ...prev,
                      eligibility_type: "kol_list",
                    }))
                  }
                >
                  Specific KOLs
                </DmAudienceTabButton>
              </div>
            </div>

            {dmEligibilityType === "filters" && (
              <div className="space-y-4 animate-in fade-in-0 slide-in-from-top-2 duration-200">
                <Alert className="flex items-center gap-2 border-subtle-border bg-surface-secondary-bg px-3 py-2 [&>svg+div]:translate-y-0 [&>svg]:left-auto [&>svg]:top-auto [&>svg]:static [&>svg~*]:pl-0">
                  <InfoIcon className="h-4 w-4 text-tertiary-text" />
                  <AlertDescription className="text-xs text-tertiary-text">
                    These filters apply only to the DM add-on campaign audience
                    and do not change the main campaign eligibility.
                  </AlertDescription>
                </Alert>

                <div className="flex items-center gap-4">
                  <label
                    htmlFor="dmMinFollowers"
                    className="flex-grow text-sm font-medium text-secondary-text"
                  >
                    Minimum X Account Followers
                  </label>
                  <input
                    type="number"
                    id="dmMinFollowers"
                    placeholder="e.g. 100"
                    min="0"
                    value={dmConfig.min_followers || ""}
                    onChange={(e) =>
                      setDmConfig((prev) => ({
                        ...prev,
                        min_followers: parseInt(e.target.value, 10) || 0,
                      }))
                    }
                    className="h-9 w-32 rounded-lg border border-subtle-border bg-surface-secondary-bg px-3 text-sm focus:border-red focus:outline-none transition-all"
                  />
                </div>

                <div className="flex items-center gap-4">
                  <label
                    htmlFor="dmMinSmartFollowers"
                    className="flex-grow text-sm font-medium text-secondary-text"
                  >
                    Minimum Smart Followers
                  </label>
                  <input
                    type="number"
                    id="dmMinSmartFollowers"
                    placeholder="e.g. 50"
                    min="0"
                    value={dmConfig.min_smart_followers || ""}
                    onChange={(e) =>
                      setDmConfig((prev) => ({
                        ...prev,
                        min_smart_followers:
                          parseInt(e.target.value, 10) || 0,
                      }))
                    }
                    className="h-9 w-32 rounded-lg border border-subtle-border bg-surface-secondary-bg px-3 text-sm focus:border-red focus:outline-none transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-secondary-text">
                    Target Locations (Optional)
                  </label>
                  <LocationSelector
                    locations={dmConfig.target_locations || []}
                    onChange={(locations) =>
                      setDmConfig((prev) => ({
                        ...prev,
                        target_locations: locations,
                      }))
                    }
                    placeholder="Search and select locations"
                    maxLocations={10}
                  />
                  <p className="text-xs text-tertiary-text">
                    DM add-on campaign will only be available to users from
                    selected locations.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-secondary-text">
                    Minimum Account Age (in months)
                  </label>
                  <AccountAgeSelector
                    ageInMonths={dmConfig.account_age}
                    onChange={(age) =>
                      setDmConfig((prev) => ({
                        ...prev,
                        account_age: age,
                      }))
                    }
                    placeholder="e.g. 6"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex items-center gap-3 rounded-lg border border-subtle-border bg-secondary-bg p-3">
                    <BotIcon className="h-5 w-5 text-tertiary-text" />
                    <label className="flex-grow text-sm font-medium text-secondary-text">
                      Smart Account Only
                    </label>
                    <Switch
                      checked={dmConfig.is_smart_account || false}
                      onCheckedChange={(checked) =>
                        setDmConfig((prev) => ({
                          ...prev,
                          is_smart_account: !!checked,
                        }))
                      }
                    />
                  </div>
                  <div className="flex items-center gap-3 rounded-lg border border-subtle-border bg-secondary-bg p-3">
                    <CheckCircle2Icon className="h-5 w-5 text-tertiary-text" />
                    <label className="flex-grow text-sm font-medium text-secondary-text">
                      Verified Account Only
                    </label>
                    <Switch
                      checked={dmConfig.is_verified_account || false}
                      onCheckedChange={(checked) =>
                        setDmConfig((prev) => ({
                          ...prev,
                          is_verified_account: !!checked,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {dmEligibilityType === "kol_list" && (
              <div className="space-y-4 animate-in fade-in-0 slide-in-from-top-2 duration-200">
                {dmEligibleKolList.length > 0 ? (
                  <>
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <h4 className="mb-1 text-sm font-medium text-secondary-text">
                          Eligible KOLs
                        </h4>
                        <p className="text-xs text-tertiary-text">
                          Manage your DM add-on campaign audience list
                        </p>
                      </div>
                      <Button
                        type="button"
                        onClick={() => setIsEligibilityKolDialogOpen(true)}
                        variant="outline"
                        className="flex items-center gap-2 border-neutral-border text-primary-text hover:bg-primary-bg"
                      >
                        <PencilIcon className="h-4 w-4" />
                        Edit List
                      </Button>
                    </div>

                    <KolTableContent>
                      <table className="w-full">
                        <thead className="sticky top-0 bg-surface-secondary-bg">
                          <tr>
                            <th className="px-4 py-2 text-left text-xs font-medium text-tertiary-text">
                              Handle
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-dark-secondary">
                          {dmEligibleKolList.map((item, index: number) => {
                            const rawHandle =
                              typeof item === "string" ? item : item.handle;
                            const displayHandle = (rawHandle || "")
                              .replace(/^@+/, "")
                              .trim();
                            const profileImageUrl =
                              typeof item === "string"
                                ? null
                                : item.profile_image_url;

                            return (
                              <tr key={index} className="hover:bg-tertiary-bg">
                                <td className="px-4 py-2 text-sm font-medium text-secondary-text">
                                  <div className="flex items-center gap-2">
                                    {profileImageUrl && profileImageUrl.trim() ? (
                                      <img
                                        src={profileImageUrl}
                                        alt={displayHandle}
                                        className="h-6 w-6 rounded-full object-cover"
                                        onError={(e) => {
                                          e.currentTarget.src =
                                            "/placeholder.svg?height=24&width=24";
                                        }}
                                      />
                                    ) : (
                                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-tertiary-bg text-xs text-tertiary-text">
                                        {displayHandle
                                          ? displayHandle.charAt(0).toUpperCase()
                                          : "@"}
                                      </div>
                                    )}
                                    <span>
                                      {displayHandle
                                        ? `@${displayHandle}`
                                        : rawHandle || ""}
                                    </span>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </KolTableContent>
                    <KolTableFooter>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-tertiary-text">
                          {dmEligibleKolList.length} Eligible KOLs
                        </span>
                      </div>
                    </KolTableFooter>
                  </>
                ) : (
                  <div className="rounded-lg border border-neutral-border bg-surface-secondary-bg p-8 text-center">
                    <UsersIcon className="mx-auto mb-3 h-12 w-12 opacity-30 text-tertiary-text" />
                    <p className="mb-4 text-sm text-tertiary-text">
                      No eligible KOLs added yet
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setIsEligibilityKolDialogOpen(true)}
                    >
                      <UsersIcon className="mr-2 h-4 w-4" />
                      Add KOLs
                    </Button>
                  </div>
                )}
              </div>
            )}

            <div className="rounded-xl border border-subtle-border bg-secondary-bg p-4">
              <div className="mb-3">
                <h4 className="text-sm font-semibold text-primary-text">
                  Price Breakdown
                </h4>
                <p className="mt-1 text-xs text-tertiary-text">
                  Review the DM add-on cost before payment and launch.
                </p>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between text-secondary-text">
                  <span>Reward per user</span>
                  <span className="font-medium text-primary-text">
                    ${dmRewardPerAction.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-secondary-text">
                  <span>Eligible KOLs</span>
                  <span className="font-medium text-primary-text">
                    {eligibleKolCount}
                  </span>
                </div>
                {dmReachCount != null && dmReachCount !== eligibleKolCount && (
                  <div className="flex items-center justify-between text-secondary-text">
                    <span>Reach target</span>
                    <span className="font-medium text-primary-text">
                      {effectiveReachCount}
                    </span>
                  </div>
                )}
                {dmDopePointsPerAction != null && dmDopePointsPerAction > 0 && (
                  <div className="flex items-center justify-between text-secondary-text">
                    <span>Dope points per DM</span>
                    <span className="font-medium text-primary-text">
                      {dmDopePointsPerAction}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-secondary-text">
                  <span>Add-on subtotal</span>
                  <span className="font-medium text-primary-text">
                    ${configuredDmAddonAmount.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-secondary-text">
                  <span>{getServiceFeeLabel()} service fee</span>
                  <span className="font-medium text-primary-text">
                    ${configuredServiceFee.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-subtle-border pt-3">
                <span className="text-sm font-semibold text-secondary-text">
                  Total payable
                </span>
                <span className="text-lg font-semibold text-primary-text">
                  ${configuredTotalPayable.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-subtle-border pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsConfigModalOpen(false)}
                disabled={isConnectingWallet}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleConfirmAddService}
                disabled={isConnectingWallet || isSubmitting}
              >
                {addButtonLabel}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isEligibilityKolDialogOpen}
        onOpenChange={setIsEligibilityKolDialogOpen}
      >
        <DialogContent
          className="w-[95vw] max-h-[85vh] max-w-6xl overflow-y-auto rounded-2xl border border-subtle-border bg-primary-bg p-6 shadow-2xl"
          onEscapeKeyDown={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>Manage DM Campaign Eligible KOL List</DialogTitle>
          </DialogHeader>

          <KolListBuilder
            mode="eligibility"
            existingList={dmEligibleKolList}
            onApply={(kols) => {
              setDmConfig((prev) => ({
                ...prev,
                eligibleKolListData: kols as DmServiceCampaignConfig["eligibleKolListData"],
              }));

              toast({
                title: "DM campaign KOL list updated",
                description: `Successfully updated DM add-on audience with ${kols.length} KOLs`,
              });

              setIsEligibilityKolDialogOpen(false);
            }}
            onClose={() => setIsEligibilityKolDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <TransactionModal
        isOpen={isTransactionModalOpen}
        onClose={closeTransactionModal}
        steps={transactionSteps}
        error={transactionError}
        onRetry={retryLaunch}
      />
    </>
  );
}
