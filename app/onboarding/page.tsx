"use client";

import { OnboardingFlow } from "@/features/onboarding/components/OnboardingFlow";
import { OnboardingStepLoader } from "@/features/onboarding/components/OnboardingStepLoader";
import { useEffect } from "react";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTwitterAuth } from "@/lib/auth/context/auth-context";
import { useUser } from "@/lib/auth/context/user-context";

export default function OnboardingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, isLoading } = useTwitterAuth();
  const { user, isLoading: userLoading } = useUser();
  const [authCheckTimedOut, setAuthCheckTimedOut] = useState(false);
  const isEditing = searchParams.get("edit") === "1";
  const editStep = searchParams.get("step") ?? undefined;
  const origin = searchParams.get("origin") ?? undefined;

  const onboardingCompleted = (() => {
    const value = user?.onboarding_completed;
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return value === 1;
    if (typeof value === "string") {
      const normalized = value.trim().toLowerCase();
      return normalized === "true" || normalized === "1";
    }
    return false;
  })();

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/");
    }
  }, [isAuthenticated, isLoading, router]);

  // Redirect completed users directly to Agents before mounting onboarding flow
  useEffect(() => {
    if (
      !isLoading &&
      !userLoading &&
      isAuthenticated &&
      onboardingCompleted &&
      !isEditing
    ) {
      router.replace("/agents");
    }
  }, [isAuthenticated, isEditing, isLoading, onboardingCompleted, router, userLoading]);

  useEffect(() => {
    if (!isLoading) {
      setAuthCheckTimedOut(false);
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setAuthCheckTimedOut(true);
      console.warn("Onboarding auth check timed out; bypassing loader.");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [isLoading]);

  const bypassAuthLoader = isLoading && authCheckTimedOut;

  // Show loading state while checking auth/user data
  if ((isLoading && !bypassAuthLoader) || (isAuthenticated && userLoading)) {
    return <OnboardingStepLoader message="Signing you in..." />;
  }

  // Never mount onboarding flow before auth is confirmed.
  if (!isAuthenticated) {
    return <OnboardingStepLoader message="Signing you in..." />;
  }

  // Avoid mounting onboarding flow while redirecting a completed user.
  if (onboardingCompleted && !isEditing) {
    return <OnboardingStepLoader message="Redirecting..." />;
  }

  return (
    <OnboardingFlow
      editMode={isEditing}
      forcedStepId={editStep}
      origin={origin}
    />
  );
}
