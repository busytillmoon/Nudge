/**
 * Mock API functions for onboarding
 * 
 * TODO: Replace with React Query hooks that call real backend APIs
 */

import { ProfileAnalysisResult, OnboardingState } from "./types";
import apiClient from "@/lib/api";

/**
 * API payload types for user-info endpoint
 */

export interface TeamMember {
  name?: string;
  role?: string;
  twitter?: string;
  telegram?: string;
  linkedin?: string;
  bio?: string;
}

export interface Competitor {
  competitor_handle?: string;
  match_score?: number;
  technical_score?: number;
  community_score?: number;
  financial_score?: number;
  is_recommended?: boolean;
  recommendation_reason?: string;
}

export interface TwitterProfile {
  bio?: string;
  profile_image_url?: string;
  url_in_bio?: string;
  followers_count?: number;
  is_verified?: boolean;
}

export interface SocialLinks {
  twitter?: string;
  website?: string;
  telegram?: string;
  discord?: string;
  github?: string;
  youtube?: string;
  tiktok?: string;
  medium?: string;
  instagram?: string;
  linktree?: string;
  whitepaper?: string;
  // Support for additional custom links (other_link_1, other_link_2, etc.)
  [key: `other_link_${number}`]: string;
}

export interface CuratedData {
  handle?: string;
  persona?: ("project" | "founder" | "creator" | "agency" | "marketeer" | "kol")[];
  token_id?: string;
  token_symbol?: string;
  token_name?: string;
  token_type?: string;
  token_icon?: string;
  token_website?: string;
  token_chain?: string;
  token_status?: string;
  narratives?: string[];
  social_links?: SocialLinks;
  team_members?: TeamMember[];
  competitors?: Competitor[];
  twitter_profile?: TwitterProfile;
  // New onboarding v2 fields
  flow_type?: "brand" | "individual";
  brand_type?: string;
  brand_stage?: string;
  brand_stage_details?: {
    cashtag?: string;
    chain?: string;
    market_cap_band?: string;
    launch_status?: string;
    funding_stage?: string;
    website_or_app_link?: string;
  };
  individual_role?: string;
  affiliation?: string;
  affiliation_project?: string;
  trading_status?: string;
  wallet_address?: string;
  goals?: string[];
  // Onboarding progress fields
  onboarding_current_step_id?: string;
  onboarding_completed_steps?: string[];
  onboarding_completed?: boolean;
  score?: number;
}

export interface UserInfoApiPayload {
  curated_data: CuratedData;
}

export interface UserInfoApiResponse {
  curated_data?: CuratedData;
  onboarding_current_step_id?: string;
  onboarding_completed_steps?: string[];
  onboarding_completed?: boolean | string | number;
  flow_type?: "brand" | "individual";
}

/**
 * Transform API format to OnboardingState
 */
function normalizeBooleanFlag(value: unknown): boolean | undefined {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    if (value === 1) return true;
    if (value === 0) return false;
    return undefined;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true" || normalized === "1") return true;
    if (normalized === "false" || normalized === "0") return false;
  }

  return undefined;
}

function transformApiFormatToState(apiData: UserInfoApiResponse): Partial<OnboardingState> {
  const state: Partial<OnboardingState> = {};
  const curatedData = apiData.curated_data || {};

  // Map persona (roles)
  if (curatedData.persona && Array.isArray(curatedData.persona)) {
    state.roles = curatedData.persona;
    state.role = curatedData.persona[0]; // Legacy single role field
  }

  // Map token information
  if (curatedData.token_id || curatedData.token_symbol || curatedData.token_name ||
    curatedData.token_type || curatedData.token_icon || curatedData.token_website ||
    curatedData.token_chain || curatedData.token_status) {
    state.token = {};
    if (curatedData.token_id) {
      state.token.contractAddress = curatedData.token_id;
    }
    if (curatedData.token_symbol) {
      state.token.ticker = curatedData.token_symbol;
    }
    if (curatedData.token_chain) {
      state.token.blockchain = curatedData.token_chain;
    }
    if (curatedData.token_status) {
      state.token.tokenStatus = curatedData.token_status;
    }
    // Note: token_name, token_type, token_icon, token_website are stored in API but
    // not currently mapped to OnboardingState.token - they can be added if needed
  }

  // Map narratives
  if (curatedData.narratives && Array.isArray(curatedData.narratives)) {
    state.narratives = curatedData.narratives;
    state.narrative = curatedData.narratives[0]; // Legacy single narrative field
  }

  // Map social links
  if (curatedData.social_links) {
    const socialLinks: Record<string, string> = {};
    const apiSocialLinks = curatedData.social_links;

    // Map all fields from API format (SocialLinks) back to our format (Record<string, string>)
    Object.keys(apiSocialLinks).forEach((key) => {
      const value = apiSocialLinks[key as keyof SocialLinks];
      if (value && typeof value === "string") {
        // Map known fields directly
        if (["twitter", "website", "telegram", "discord", "github", "youtube", "tiktok", "medium", "instagram", "linktree", "whitepaper"].includes(key)) {
          socialLinks[key] = value;
        } else if (key.startsWith("other_link_")) {
          // Keep other_link_* fields as-is, they'll be handled by the UI
          socialLinks[key] = value;
        } else {
          // For any other fields, add them as-is
          socialLinks[key] = value;
        }
      }
    });

    if (Object.keys(socialLinks).length > 0) {
      state.socialLinks = socialLinks;
    }
  }

  // Map onboarding progress from curated_data
  const onboardingCurrentStepId =
    curatedData.onboarding_current_step_id ?? apiData.onboarding_current_step_id;
  if (onboardingCurrentStepId) {
    state.currentStepId = onboardingCurrentStepId;
  }
  const onboardingCompletedSteps =
    curatedData.onboarding_completed_steps ?? apiData.onboarding_completed_steps;
  if (onboardingCompletedSteps) {
    state.completedSteps = onboardingCompletedSteps;
  }
  const onboardingCompleted = normalizeBooleanFlag(
    curatedData.onboarding_completed ?? apiData.onboarding_completed
  );
  if (onboardingCompleted !== undefined) {
    state.onboardingCompleted = onboardingCompleted;
  }

  // Map new v2 onboarding fields
  const flowType = curatedData.flow_type ?? apiData.flow_type;
  if (flowType) {
    state.flowType = flowType;
  }
  if (curatedData.brand_type) {
    state.brandType = curatedData.brand_type as any;
  }
  if (curatedData.brand_stage) {
    state.brandStage = curatedData.brand_stage as any;
  }
  if (curatedData.brand_stage_details) {
    state.brandStageDetails = {
      cashtag: curatedData.brand_stage_details.cashtag,
      chain: curatedData.brand_stage_details.chain,
      marketCapBand: curatedData.brand_stage_details.market_cap_band,
      launchStatus: curatedData.brand_stage_details.launch_status,
      fundingStage: curatedData.brand_stage_details.funding_stage,
      websiteOrAppLink: curatedData.brand_stage_details.website_or_app_link,
    };
  }
  if (curatedData.individual_role) {
    state.individualRole = curatedData.individual_role as any;
  }
  if (curatedData.affiliation) {
    state.affiliation = curatedData.affiliation as any;
  }
  if (curatedData.affiliation_project) {
    state.affiliationProject = curatedData.affiliation_project;
  }
  if (curatedData.trading_status) {
    state.tradingStatus = curatedData.trading_status as "yes" | "no";
  }
  if (curatedData.wallet_address) {
    state.walletAddress = curatedData.wallet_address;
  }
  if (curatedData.goals && Array.isArray(curatedData.goals)) {
    state.goals = curatedData.goals;
  }

  return state;
}

/**
 * Store the last fetched user info response
 */
let lastFetchedUserInfo: UserInfoApiResponse | null = null;

/**
 * Get the score from the last fetched user info
 */
export function getScore(): number | undefined {
  return lastFetchedUserInfo?.curated_data?.score;
}

/**
 * Transform OnboardingState to API format for PUT /user-info
 */
function transformStateToApiFormat(state: OnboardingState): UserInfoApiPayload {
  const curatedData: CuratedData = {};

  // Map persona (roles)
  if (state.roles && state.roles.length > 0) {
    curatedData.persona = state.roles;
  }

  // Map token information
  if (state.token) {
    if (state.token.contractAddress) {
      curatedData.token_id = state.token.contractAddress;
    }
    if (state.token.ticker) {
      curatedData.token_symbol = state.token.ticker;
    }
    if (state.token.blockchain) {
      curatedData.token_chain = state.token.blockchain;
    }
    if (state.token.tokenStatus) {
      curatedData.token_status = state.token.tokenStatus;
    }
    // Note: token_name, token_type, token_icon, token_website are part of CuratedData type
    // but not currently stored in OnboardingState.token - they can be added if needed
  }

  // Map narratives
  if (state.narratives && state.narratives.length > 0) {
    curatedData.narratives = state.narratives;
  }

  // Map social links
  if (state.socialLinks) {
    // Transform socialLinks object to match API format (SocialLinks)
    const socialLinks: Partial<SocialLinks> & Record<string, string> = {};
    const socialLinksData = state.socialLinks; // Store in local variable for type narrowing

    // Map common social link fields
    if (socialLinksData.twitter) socialLinks.twitter = socialLinksData.twitter;
    if (socialLinksData.website) socialLinks.website = socialLinksData.website;
    if (socialLinksData.telegram) socialLinks.telegram = socialLinksData.telegram;
    if (socialLinksData.discord) socialLinks.discord = socialLinksData.discord;
    if (socialLinksData.github) socialLinks.github = socialLinksData.github;
    if (socialLinksData.youtube) socialLinks.youtube = socialLinksData.youtube;
    if (socialLinksData.tiktok) socialLinks.tiktok = socialLinksData.tiktok;
    if (socialLinksData.medium) socialLinks.medium = socialLinksData.medium;
    if (socialLinksData.instagram) socialLinks.instagram = socialLinksData.instagram;
    if (socialLinksData.linktree) socialLinks.linktree = socialLinksData.linktree;
    if (socialLinksData.whitepaper) socialLinks.whitepaper = socialLinksData.whitepaper;

    // Map other_link_1, other_link_2, etc.
    Object.keys(socialLinksData).forEach((key) => {
      if (!["twitter", "website", "telegram", "discord", "github", "youtube", "tiktok", "medium", "instagram", "linktree", "whitepaper"].includes(key)) {
        // For any other links, try to map them to other_link_1, other_link_2, etc.
        const otherLinkIndex = Object.keys(socialLinks).filter(k => k.startsWith("other_link_")).length + 1;
        const otherLinkKey = `other_link_${otherLinkIndex}` as `other_link_${number}`;
        socialLinks[otherLinkKey] = socialLinksData[key];
      }
    });

    if (Object.keys(socialLinks).length > 0) {
      curatedData.social_links = socialLinks as SocialLinks;
    }
  }

  // Map new v2 onboarding fields
  if (state.flowType) {
    curatedData.flow_type = state.flowType;
  }
  if (state.brandType) {
    curatedData.brand_type = state.brandType;
  }
  if (state.brandStage) {
    curatedData.brand_stage = state.brandStage;
  }
  if (state.brandStageDetails) {
    curatedData.brand_stage_details = {
      cashtag: state.brandStageDetails.cashtag,
      chain: state.brandStageDetails.chain,
      market_cap_band: state.brandStageDetails.marketCapBand,
      launch_status: state.brandStageDetails.launchStatus,
      funding_stage: state.brandStageDetails.fundingStage,
      website_or_app_link: state.brandStageDetails.websiteOrAppLink,
    };
  }
  if (state.individualRole) {
    curatedData.individual_role = state.individualRole;
  }
  if (state.affiliation) {
    curatedData.affiliation = state.affiliation;
  }
  if (state.affiliationProject) {
    curatedData.affiliation_project = state.affiliationProject;
  }
  if (state.tradingStatus) {
    curatedData.trading_status = state.tradingStatus;
  }
  if (state.walletAddress) {
    curatedData.wallet_address = state.walletAddress;
  }
  if (state.goals && state.goals.length > 0) {
    curatedData.goals = state.goals;
  }

  // Include onboarding progress in curated_data
  if (state.currentStepId) {
    curatedData.onboarding_current_step_id = state.currentStepId;
  }
  if (state.completedSteps) {
    curatedData.onboarding_completed_steps = state.completedSteps;
  }
  if (state.onboardingCompleted !== undefined) {
    curatedData.onboarding_completed = state.onboardingCompleted;
  }

  return {
    curated_data: curatedData,
  };
}

/**
 * Get user info - fetches existing user data to prefill onboarding form
 */
export async function getUserInfo(): Promise<{
  success: boolean;
  data?: Partial<OnboardingState>;
  apiResponse?: any;
}> {
  try {
    const response = await apiClient.get("/user-info");

    if (response.data?.success && response.data?.data) {
      const userInfoData = response.data.data as UserInfoApiResponse;
      // Save the API response for later comparison
      lastFetchedUserInfo = userInfoData;
      const stateData = transformApiFormatToState(userInfoData);
      return {
        success: true,
        data: stateData,
        apiResponse: response.data,
      };
    }

    return {
      success: true,
      data: {},
      apiResponse: response.data,
    };
  } catch (error: any) {
    console.error("Failed to get user info:", error);
    // Don't throw - we want onboarding to continue even if API call fails
    // Return empty state so user can still fill the form
    return {
      success: false,
      data: {},
    };
  }
}

/**
 * Deep comparison helper to detect changed keys
 */
function getChangedKeys(
  newData: CuratedData,
  oldData: CuratedData | undefined
): Partial<CuratedData> {
  if (!oldData) {
    return newData; // If no old data, all keys are new
  }

  const changedKeys: Partial<CuratedData> = {};

  // Compare each key in newData with oldData
  for (const key in newData) {
    const newValue = newData[key as keyof CuratedData];
    const oldValue = oldData[key as keyof CuratedData];

    // Deep comparison for objects and arrays
    if (JSON.stringify(newValue) !== JSON.stringify(oldValue)) {
      (changedKeys as any)[key] = newValue;
    }
  }

  return changedKeys;
}

/**
 * Upsert user info - called on every continue click to update the JSON progressively
 */
export async function upsertUserInfo(
  state: OnboardingState
): Promise<{ success: boolean; data?: any }> {
  try {
    // Transform current state to API format
    const newCuratedData = transformStateToApiFormat(state).curated_data;

    // Get the saved user info
    const savedCuratedData = lastFetchedUserInfo?.curated_data;

    // Detect only changed keys
    const changedKeys = getChangedKeys(newCuratedData, savedCuratedData);

    // Merge saved data with changed keys (so we send all keys, but only update changed ones)
    const mergedCuratedData: CuratedData = savedCuratedData
      ? { ...savedCuratedData, ...changedKeys }
      : newCuratedData;

    const payload: UserInfoApiPayload = {
      curated_data: mergedCuratedData,
    };

    const response = await apiClient.put("/user-info", payload);

    // Update saved user info with the response
    if (response.data?.success && response.data?.data) {
      lastFetchedUserInfo = response.data.data as UserInfoApiResponse;
    }

    return {
      success: true,
      data: response.data,
    };
  } catch (error: any) {
    console.error("Failed to upsert user info:", error);
    // Don't throw - we want onboarding to continue even if API call fails
    // The error will be logged but won't block the user
    return {
      success: false,
    };
  }
}

/**
 * Mock submit onboarding data API
 */
export async function submitOnboardingData(
  data: OnboardingState
): Promise<{ success: boolean }> {
  // Simulate API call
  await new Promise((resolve) => setTimeout(resolve, 1000));

  // TODO: Replace with actual API call
  // await fetch('/api/onboarding', { method: 'POST', body: JSON.stringify(data) })

  console.log("Submitting onboarding data:", data);
  return { success: true };
}

