"use client";

import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useUser } from "@/lib/auth/context/user-context";
import { useTwitterAuth } from "@/lib/auth/context/auth-context";
import { Loader2 } from "@/components/icons";
import { useEffect, useState } from "react";
import { getUserInfo } from "@/features/onboarding/api";
import type { OnboardingState } from "@/features/onboarding/types";
import { syncSidebarCollapsed } from "@/lib/sidebar-state";

const STAGE_LABELS: Record<string, string> = {
  "pre-launch": "Pre-launch",
  "recently-launched": "Recently Launched",
  growing: "Growing",
  established: "Established",
};

const BRAND_TYPE_LABELS: Record<string, string> = {
  "brand-project": "Brand / Project",
  community: "Community",
  dao: "DAO",
  asset: "Asset",
  "marketing-agency": "Marketing Agency",
};

export default function HomePage() {
  const router = useRouter();
  const { user, isLoading: userLoading } = useUser();
  const { isAuthenticated, isLoading: authLoading } = useTwitterAuth();
  const [onboardingData, setOnboardingData] = useState<Partial<OnboardingState> | null>(null);
  const [dataLoading, setDataLoading] = useState(true);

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

  useEffect(() => {
    if (!isAuthenticated || !onboardingCompleted) {
      setDataLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const result = await getUserInfo();
        if (!cancelled && result.success && result.data) {
          setOnboardingData(result.data);
        }
      } catch {
        // ignore - just show basic info
      } finally {
        if (!cancelled) setDataLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [isAuthenticated, onboardingCompleted]);

  if (authLoading || userLoading || dataLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Not onboarded yet - show CTA
  if (!onboardingCompleted) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-8 px-4">
        <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          Your Web3 Growth Engine
        </h1>
        <Button
          size="lg"
          onClick={() => router.push("/onboarding")}
          className="text-lg px-8 py-6"
        >
          Onboard your project
        </Button>
      </div>
    );
  }

  // Onboarded - show project details
  const brandType = onboardingData?.brandType;
  const brandStage = onboardingData?.brandStage;
  const flowType = onboardingData?.flowType;
  const goals = onboardingData?.goals ?? [];
  const token = onboardingData?.token;
  const individualRole = onboardingData?.individualRole;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-10 px-4 py-12">
      <div className="flex flex-col items-center gap-3">
        {user?.profile_image_url && (
          <img
            src={user.profile_image_url}
            alt={user.name ?? "Profile"}
            className="h-20 w-20 rounded-full border-2 border-border object-cover"
          />
        )}
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Welcome back{user?.name ? `, ${user.name}` : ""}
        </h1>
        <p className="text-muted-foreground text-base">
          Your Web3 Growth Engine
        </p>
      </div>

      {/* Project Details Card */}
      <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-foreground">
          Project Overview
        </h2>

        <div className="space-y-3 text-sm">
          {flowType && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Type</span>
              <span className="font-medium text-foreground capitalize">
                {flowType === "brand"
                  ? (brandType ? BRAND_TYPE_LABELS[brandType] ?? brandType : "Brand / Project")
                  : (individualRole ?? "Individual")}
              </span>
            </div>
          )}

          {brandStage && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Stage</span>
              <span className="font-medium text-foreground">
                {STAGE_LABELS[brandStage] ?? brandStage}
              </span>
            </div>
          )}

          {token?.ticker && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Token</span>
              <span className="font-medium text-foreground">
                ${token.ticker}
                {token.blockchain ? ` (${token.blockchain})` : ""}
              </span>
            </div>
          )}

          {user?.followers != null && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Followers</span>
              <span className="font-medium text-foreground">
                {user.followers.toLocaleString()}
              </span>
            </div>
          )}

          {user?.smart_followers != null && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Smart Followers</span>
              <span className="font-medium text-foreground">
                {user.smart_followers.toLocaleString()}
              </span>
            </div>
          )}

          {goals.length > 0 && (
            <div className="flex flex-col gap-1.5 pt-1">
              <span className="text-muted-foreground">Goals</span>
              <div className="flex flex-wrap gap-1.5">
                {goals.map((goal) => (
                  <span
                    key={goal}
                    className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground"
                  >
                    {goal}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-4">
        <Button
          size="lg"
          onClick={() => router.push("/data-room/target-users")}
        >
          View ICP Coverage
        </Button>
        <Button
          size="lg"
          variant="outline"
          onClick={() => {
            syncSidebarCollapsed(true);
            router.push("/settings?tab=general");
          }}
        >
          Edit project details
        </Button>
      </div>
    </div>
  );
}
