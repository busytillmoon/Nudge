import {
  calculateServiceFee,
  SERVICE_FEE_PERCENT,
} from "@/lib/constants";
import { normalizeXHandle } from "@/lib/x-handle";

type EligibleKolLike = string | { handle?: string | null } | null | undefined;

type DmServiceAddonCampaignAudience = {
  eligibility_type?: "filters" | "kol_list";
  min_followers?: number;
  min_smart_followers?: number;
  is_smart_account?: boolean;
  is_verified_account?: boolean;
  eligibleKolListData?: EligibleKolLike[];
  target_locations?: string[];
  account_age?: number;
};

type DmServiceAddonSource = {
  creator_x_handle?: string | null;
  title?: string | null;
  start_date?: string;
  end_date: string;
  eligibleKolListData?: EligibleKolLike[];
  addon_campaign?: DmServiceAddonCampaignAudience;
};

function resolveDmServiceTargetHandles(
  eligibleKolListData: DmServiceAddonSource["eligibleKolListData"],
  creatorXHandle?: string | null
) {
  const xdmTargetHandles = Array.from(
    new Set(
      (eligibleKolListData || [])
        .map((item) =>
          typeof item === "string"
            ? item
            : typeof item?.handle === "string"
              ? item.handle
              : ""
        )
        .map((handle) => handle.trim().replace(/^@+/, ""))
        .filter((handle) => handle.length > 0)
    )
  );

  const fallbackHandle = String(creatorXHandle || "")
    .trim()
    .replace(/^@+/, "");

  if (xdmTargetHandles.length > 0 && xdmTargetHandles.every(Boolean)) {
    return xdmTargetHandles;
  }

  return fallbackHandle ? [fallbackHandle] : [];
}

function normalizeEligibleKolList(
  eligibleKolListData: EligibleKolLike[] | undefined
) {
  return (eligibleKolListData || [])
    .map((item) =>
      typeof item === "string"
        ? normalizeXHandle(item)
        : item && typeof item === "object"
          ? {
              ...item,
              handle: normalizeXHandle(item.handle),
            }
          : null
    )
    .filter(Boolean);
}

function buildDmServiceAddonCreatePayload({
  campaign,
  rewardPool,
  selectedChain,
  tokenAddress,
  defaultMessage,
  submitValues
}: {
  campaign: DmServiceAddonSource;
  rewardPool: number;
  selectedChain: "base" | "solana" | "hedera";
  tokenAddress: string;
  defaultMessage?: string;
  submitValues?: {
    addons?: {
      dm_reward_per_action?: number | null;
      dm_dope_points_per_action?: number | null;
      dm_reach_count?: number | null;
    };
  };
}) {
  const addonCampaignAudience = campaign.addon_campaign || {};
  const resolvedXdmTargetHandles = resolveDmServiceTargetHandles(
    addonCampaignAudience.eligibleKolListData,
    campaign.creator_x_handle
  );
  const normalizedAddonCampaignEligibleKolList = normalizeEligibleKolList(
    addonCampaignAudience.eligibleKolListData
  );

  return {
    creator_x_handle: normalizeXHandle(campaign.creator_x_handle),
    title: `${campaign.title} - DM Service`,
    reward_pool: rewardPool,
    total_users_to_reward: Math.max(
      1,
      submitValues?.addons?.dm_reach_count != null
        ? Math.min(submitValues.addons.dm_reach_count, resolvedXdmTargetHandles.length)
        : resolvedXdmTargetHandles.length
    ),
    start_date: campaign.start_date,
    end_date: campaign.end_date,
    reward_system: "first_come",
    status: "draft",
    blockchain: selectedChain,
    token_address: tokenAddress,
    eligibility_type: addonCampaignAudience.eligibility_type || "filters",
    min_followers: addonCampaignAudience.min_followers ?? 0,
    min_smart_followers: addonCampaignAudience.min_smart_followers ?? 0,
    is_smart_account: !!addonCampaignAudience.is_smart_account,
    is_verified_account: !!addonCampaignAudience.is_verified_account,
    eligibleKolListData: normalizedAddonCampaignEligibleKolList,
    target_locations: addonCampaignAudience.target_locations || [],
    account_age: addonCampaignAudience.account_age,
    service_fee: calculateServiceFee(rewardPool),
    fee_percentage: SERVICE_FEE_PERCENT,
    action_config: {
      action_kind: "x_dm",
      reward_timing: "pending_claim",
      assignment_mode: "exclusive_target",
      ...(submitValues?.addons?.dm_reward_per_action != null && {
        reward_per_action: submitValues.addons.dm_reward_per_action,
      }),
      ...(submitValues?.addons?.dm_dope_points_per_action != null && {
        dope_points_per_action: submitValues.addons.dm_dope_points_per_action,
      }),
      config_json: {
        instructions: "Mention this is community-driven outreach.",
        default_message:
          defaultMessage?.trim() ||
          "Hey! We are reaching out from the campaign community.",
        ...(submitValues?.addons?.dm_reward_per_action != null && {
          reward_per_action: submitValues.addons.dm_reward_per_action,
        }),
        ...(submitValues?.addons?.dm_dope_points_per_action != null && {
          dope_points_per_action: submitValues.addons.dm_dope_points_per_action,
        }),
      },
    },
    action_targets: resolvedXdmTargetHandles.map((handle) => ({
      target_key: handle,
    })),
  };
}

function buildStandaloneDmActionCreatePayload({
  creatorXHandle,
  title,
  startDate,
  endDate,
  rewardPool,
  selectedChain,
  tokenAddress,
  defaultMessage,
  totalUsersToReward,
  icpBioSearchQuery,
}: {
  creatorXHandle: string;
  title: string;
  startDate: string;
  endDate: string;
  rewardPool: number;
  selectedChain: "base" | "solana" | "hedera";
  tokenAddress: string;
  defaultMessage?: string;
  totalUsersToReward: number;
  icpBioSearchQuery?: string | null;
}) {
  const clampedCount = Math.max(1, Math.floor(totalUsersToReward));
  const rewardPerAction = rewardPool / clampedCount;
  const bioSearchQuery = icpBioSearchQuery?.trim() || null;

  return {
    creator_x_handle: normalizeXHandle(creatorXHandle),
    title: title.trim(),
    reward_pool: rewardPool,
    total_users_to_reward: clampedCount,
    start_date: startDate,
    end_date: endDate,
    reward_system: "first_come",
    status: "draft",
    blockchain: selectedChain,
    token_address: tokenAddress,
    service_fee: calculateServiceFee(rewardPool),
    fee_percentage: SERVICE_FEE_PERCENT,
    action_config: {
      action_kind: "x_dm",
      reward_per_action: rewardPerAction,
      dope_points_per_action: 200,
      reward_timing: "pending_claim",
      assignment_mode: "exclusive_target",
      required_actions_per_target: 1,
      config_json: {
        instructions:
          defaultMessage?.trim() ||
          "Hey! We are reaching out from the campaign community.",
      },
    },
    ...(bioSearchQuery
      ? {
          action_targets_filter: {
            filter: { bio_search_key: bioSearchQuery },
            sort_by: "quality_score_desc",
            max_targets: clampedCount,
          },
        }
      : {}),
  };
}

export {
  buildDmServiceAddonCreatePayload,
  buildStandaloneDmActionCreatePayload,
  resolveDmServiceTargetHandles,
};
