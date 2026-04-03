"use client";

import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import { cn } from "@/lib/utils";
import { OnboardingStep } from "../types";

interface OnboardingHeaderProps {
  steps?: OnboardingStep[];
  currentStepId?: string;
  completedSteps?: string[];
  className?: string;
  onStepClick?: (stepId: string) => void;
  showStepIndicator?: boolean;
}

export function OnboardingHeader(props: OnboardingHeaderProps) {
  void props;
  return null;
}

export function OnboardingGreeting({ className }: { className?: string }) {
  const { getDisplayName } = useTwitterDatabaseSync();

  return (<>
    <h1 className={cn("onboarding-question px-4 md:px-6", className)}>
      Welcome, {getDisplayName()}
    </h1>
    <p className="onboarding-subtitle mt-1 px-4 md:px-6">Let&apos;s set up your Dopamyn profile. Takes less than 2 minutes.</p>
  </>
  );
}
