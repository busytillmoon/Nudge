"use client";

import { useQuery } from "@tanstack/react-query";
import { getUserInfo } from "@/features/onboarding/api";
import type { OnboardingState } from "@/features/onboarding/types";

const TOKEN_BUYERS_ELIGIBLE_STATUSES = new Set(["pre-tge", "post-tge"]);

type OnboardingSnapshot = Partial<OnboardingState> | null;

type QueryToggleOptions = {
  enabled?: boolean;
};

export function isProjectAccount(state: OnboardingSnapshot): boolean {
  if (!state) return false;

  return (
    state.brandType === "brand-project" ||
    state.role === "project" ||
    Boolean(state.roles?.includes("project"))
  );
}

export function hasPlannedOrLaunchedToken(state: OnboardingSnapshot): boolean {
  if (!state) return false;

  const tokenStatus =
    state.token?.tokenStatus ?? state.brandStageDetails?.launchStatus;

  return Boolean(tokenStatus && TOKEN_BUYERS_ELIGIBLE_STATUSES.has(tokenStatus));
}

export function canAccessTargetTokenBuyersReport(
  state: OnboardingSnapshot
): boolean {
  return isProjectAccount(state) && hasPlannedOrLaunchedToken(state);
}

export function useProfileReportAccessState(options: QueryToggleOptions = {}) {
  const { data: onboardingState = null, isLoading } = useQuery({
    queryKey: ["profile-reports", "onboarding-access"],
    queryFn: async () => {
      const result = await getUserInfo();
      return result.data ?? null;
    },
    staleTime: 5 * 60 * 1000,
    enabled: options.enabled ?? true,
  });

  return {
    onboardingState,
    isLoading,
    isProjectAccount: isProjectAccount(onboardingState),
    hasPlannedOrLaunchedToken: hasPlannedOrLaunchedToken(onboardingState),
    canAccessTargetTokenBuyers: canAccessTargetTokenBuyersReport(onboardingState),
  };
}
