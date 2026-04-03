import type { TCampaign } from "@/features/campaign/schema";
import { MIN_DM_REWARD_DISPLAY } from "@/lib/constants";

export type CampaignAudienceMode =
  | "open"
  | "eligible_kol_list"
  | "verified_only"
  | "smart_only";

export type CampaignAddonKey = "dm_service";

export type CampaignAddonsState = {
  dm_service: boolean;
  dm_reward_per_action: number | null;
  dm_dope_points_per_action?: number | null;
  dm_reach_count?: number | null;
};

export type CampaignEligibleKolEntry =
  | string
  | {
      handle: string;
      profile_image_url?: string;
      name?: string;
    };

export type CampaignAddonsConfig = CampaignAddonsState & {
  dm_service_campaign?: DmServiceCampaignConfig;
};

export type DmServiceCampaignConfig = {
  eligibility_type: "filters" | "kol_list";
  min_followers?: number;
  min_smart_followers?: number;
  is_smart_account?: boolean;
  is_verified_account?: boolean;
  eligibleKolListData?: CampaignEligibleKolEntry[];
  target_locations?: string[];
  account_age?: number;
};

export type CampaignAddonsInput =
  | CampaignAddonsConfig
  | string[]
  | (Partial<CampaignAddonsState> & {
      dm_service_campaign?: Partial<DmServiceCampaignConfig>;
    })
  | null
  | undefined;

type CampaignContext = {
  reward_system?: TCampaign["reward_system"];
  eligibility_type?: TCampaign["eligibility_type"];
  eligibleKolListData?: Array<unknown>;
  is_verified_account?: TCampaign["is_verified_account"];
  is_smart_account?: TCampaign["is_smart_account"];
  dm_reward_per_action?: number | null;
};

type CampaignAddonRule = {
  label: string;
  description: string;
  supportedAudienceModes: CampaignAudienceMode[];
  highlights: string[];
};

export const DEFAULT_CAMPAIGN_ADDONS: CampaignAddonsState = {
  dm_service: false,
  dm_reward_per_action: MIN_DM_REWARD_DISPLAY,
  dm_dope_points_per_action: null,
  dm_reach_count: null,
};

export const DEFAULT_DM_SERVICE_CAMPAIGN_CONFIG: DmServiceCampaignConfig = {
  eligibility_type: "filters",
  min_followers: 0,
  min_smart_followers: 0,
  is_smart_account: false,
  is_verified_account: false,
  eligibleKolListData: [],
  target_locations: [],
  account_age: undefined,
};

export const CAMPAIGN_ADDON_RULES: Record<CampaignAddonKey, CampaignAddonRule> =
{
  dm_service: {
    label: "DM Service",
    description:
      "Send campaign DM outreach to all eligible KOLs in your selected list.",
    supportedAudienceModes: ["eligible_kol_list"],
    highlights: [
      "Dopamyn team executes outreach to your eligible list.",
      "Only charges for selected eligible KOL count.",
    ],
  },
};

export function normalizeCampaignAddons(
  addons: CampaignAddonsInput
): CampaignAddonsState {
  const a = addons as CampaignAddonsState | null | undefined;
  return {
    dm_service: !!a?.dm_service,
    dm_reward_per_action: a?.dm_reward_per_action ?? null,
    dm_dope_points_per_action: a?.dm_dope_points_per_action ?? null,
    dm_reach_count: a?.dm_reach_count ?? null,
  };
}

export function normalizeCampaignAddonsConfig(
  addons: CampaignAddonsInput
): CampaignAddonsConfig {
  const normalizedAddons = normalizeCampaignAddons(addons);

  if (!addons || Array.isArray(addons)) {
    return normalizedAddons;
  }

  return {
    ...normalizedAddons,
    dm_service_campaign: addons.dm_service_campaign
      ? {
          ...DEFAULT_DM_SERVICE_CAMPAIGN_CONFIG,
          ...addons.dm_service_campaign,
          eligibleKolListData:
            addons.dm_service_campaign.eligibleKolListData || [],
          target_locations: addons.dm_service_campaign.target_locations || [],
        }
      : undefined,
  };
}

export function getCampaignAudienceMode(
  context: CampaignContext
): CampaignAudienceMode {
  const hasEligibleKolList =
    context.eligibility_type === "kol_list" &&
    (context.eligibleKolListData?.length || 0) > 0;

  if (hasEligibleKolList) {
    return "eligible_kol_list";
  }

  if (context.is_verified_account) {
    return "verified_only";
  }

  if (context.is_smart_account) {
    return "smart_only";
  }

  return "open";
}

export function isCampaignAddonAvailable(
  addonKey: CampaignAddonKey,
  context: CampaignContext
): boolean {
  if (context.reward_system !== "first_come" && context.reward_system !== "raffle") {
    return false;
  }

  const audienceMode = getCampaignAudienceMode(context);
  const rule = CAMPAIGN_ADDON_RULES[addonKey];
  return rule.supportedAudienceModes.includes(audienceMode);
}

export function isAddonsStepAvailable(context: CampaignContext): boolean {
  return (Object.keys(CAMPAIGN_ADDON_RULES) as CampaignAddonKey[]).some(
    (addonKey) => isCampaignAddonAvailable(addonKey, context)
  );
}

export function getDmUnitPrice(dm_reward_per_action: number | null | undefined): number {
  return dm_reward_per_action ?? MIN_DM_REWARD_DISPLAY;
}

export function getDmServiceAddonAmount(
  eligibleKolListData: CampaignContext["eligibleKolListData"],
  dm_reward_per_action?: number | null,
  dm_reach_count?: number | null
): number {
  const eligibleKolCount = eligibleKolListData?.length || 0;
  const effectiveCount =
    dm_reach_count != null
      ? Math.min(dm_reach_count, eligibleKolCount)
      : eligibleKolCount;
  return effectiveCount * getDmUnitPrice(dm_reward_per_action);
}

export function getCampaignAddonsAmount(
  addons: CampaignAddonsInput,
  context: CampaignContext
): number {
  const normalizedAddons = normalizeCampaignAddons(addons);
  if (!normalizedAddons.dm_service) {
    return 0;
  }

  return getDmServiceAddonAmount(
    context.eligibleKolListData,
    context.dm_reward_per_action,
    normalizedAddons.dm_reach_count
  );
}
