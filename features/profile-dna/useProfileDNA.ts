"use client";

import { useEffect, useMemo, useState } from "react";
import { getUserInfo } from "@/features/onboarding/api";
import type { OnboardingState } from "@/features/onboarding/types";
import { useUser } from "@/lib/auth/context/user-context";
import { buildProfileDNA } from "./model";

export function useProfileDNA() {
  const { user } = useUser();
  const [onboardingState, setOnboardingState] = useState<Partial<OnboardingState> | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    async function loadProfileContext() {
      if (!user?.x_handle) {
        setOnboardingState(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      try {
        const result = await getUserInfo();
        if (!isCancelled) {
          setOnboardingState(result.success ? result.data ?? null : null);
        }
      } catch (error) {
        if (!isCancelled) {
          setOnboardingState(null);
        }
        console.error("Failed to build profile DNA from onboarding data:", error);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadProfileContext();

    return () => {
      isCancelled = true;
    };
  }, [user?.x_handle]);

  const dna = useMemo(
    () => buildProfileDNA({ user, onboarding: onboardingState }),
    [onboardingState, user]
  );

  return {
    dna,
    isLoading,
    onboardingState,
  };
}
