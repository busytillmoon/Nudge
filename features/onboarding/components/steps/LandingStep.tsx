"use client";

import { Button } from "@/components/ui/button";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import Image from "next/image";
import { getScore } from "../../api";
import { useEffect, useState, useCallback } from "react";
import { Zap, ArrowRight, Plus, Target, Users, BarChart3 } from "@/components/icons";
import { OnboardingHeader } from "../OnboardingHeader";
import { useUser } from "@/lib/auth/context/user-context";
import { APP_URL } from "@/lib/constants";
import { FlowType, OnboardingStep } from "../../types";

interface LandingStepProps {
  title?: string;
  subtitle?: string;
  description?: string;
  flowType?: FlowType;
  onContinue?: () => void;
  disabled?: boolean;
  steps?: OnboardingStep[];
  currentStepId?: string;
  completedSteps?: string[];
  onStepClick?: (stepId: string) => void;
}

interface RecommendedAction {
  label: string;
  points: string;
  icon: React.ReactNode;
}

const brandActions: RecommendedAction[] = [
  { label: "Connect channels", points: "+0.5", icon: <Plus className="w-4 h-4" /> },
  { label: "Add competitors", points: "+1", icon: <Target className="w-4 h-4" /> },
  { label: "Analyze overlap", points: "+1", icon: <BarChart3 className="w-4 h-4" /> },
  { label: "Launch first Dopamyn campaign", points: "+2", icon: <Zap className="w-4 h-4" /> },
];

const individualActions: RecommendedAction[] = [
  { label: "Connect platforms", points: "+0.5", icon: <Plus className="w-4 h-4" /> },
  { label: "Add similar accounts", points: "+0.5", icon: <Users className="w-4 h-4" /> },
  { label: "Analyze your audience", points: "+1", icon: <BarChart3 className="w-4 h-4" /> },
  { label: "Launch first campaign", points: "+1.5", icon: <Zap className="w-4 h-4" /> },
];

function getStatusLabel(score: number, flowType?: FlowType): string {
  const scoreOut5 = score / 20;
  const prefix = flowType === "brand" ? "brand" : "operator";
  if (scoreOut5 >= 4) return `Elite ${prefix}`;
  if (scoreOut5 >= 3) return `Growing ${prefix}`;
  if (scoreOut5 >= 2) return `Rising ${prefix}`;
  return `Early-stage ${prefix}`;
}

function ProfileImage() {
  const { getProfileImage, getDisplayName } = useTwitterDatabaseSync();

  return (
    <div className="relative w-20 h-20 rounded-full overflow-hidden mx-auto">
      <Image
        src={getProfileImage()}
        alt={getDisplayName()}
        width={80}
        height={80}
        className="w-full h-full object-cover"
        onError={(e) => {
          e.currentTarget.src = "/placeholder.svg?height=80&width=80";
        }}
      />
    </div>
  );
}

export function LandingStep({
  title,
  subtitle,
  description,
  flowType,
  onContinue,
  disabled,
  steps,
  currentStepId,
  completedSteps,
  onStepClick,
}: LandingStepProps) {
  const [apiScore, setApiScore] = useState<number | undefined>(undefined);
  const { user } = useUser();

  useEffect(() => {
    const currentScore = getScore();
    setApiScore(currentScore);
  }, []);

  // Backend score is X/100, display as X/5
  const rawScore = apiScore ?? 64;
  const scoreOut5 = (rawScore / 20).toFixed(1);
  const actions = flowType === "brand" ? brandActions : individualActions;
  const statusLabel = getStatusLabel(rawScore, flowType);

  const handleShareOnX = useCallback(async () => {
    const referralCode: string | undefined = user?.referral_code || undefined;
    const referralUrl = referralCode
      ? `${APP_URL}?referral_code=${encodeURIComponent(referralCode)}`
      : undefined;

    const tweetText = referralUrl
      ? `I just got a Dope Score of ${scoreOut5}/5! \n\nJoin me on @dopamyn_fun and turn your Web3 influence into rewards: ${referralUrl}`
      : `I just got a Dope Score of ${scoreOut5}/5! \n\nJoin me on @dopamyn_fun and turn your Web3 influence into rewards!`;

    const url = `https://x.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
    if (typeof window !== "undefined") {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  }, [scoreOut5, user?.referral_code]);

  return (
    <div className="w-full flex-1 flex flex-col">
      <OnboardingHeader
        steps={steps}
        currentStepId={currentStepId}
        completedSteps={completedSteps}
        onStepClick={onStepClick}
      />

      <div className="flex-1 flex flex-col p-4 pt-0">
        {/* Avatar */}
        <div className="mb-4">
          <ProfileImage />
        </div>

        {/* Score */}
        <div className="text-center mb-4">
          <h1 className="onboarding-question mb-1">
            {title}
          </h1>
          {subtitle && <p className="onboarding-subtitle mb-1">{subtitle}</p>}
          <div className="flex items-center justify-center gap-2 mb-1">
            <span className="text-[48px] leading-none font-heading font-semibold tabular-nums text-red">{scoreOut5}</span>
            <span className="text-2xl leading-none font-heading text-secondary-text">/5</span>
          </div>
          <p className="text-xs text-secondary-text font-medium uppercase tracking-wide">
            {statusLabel}
          </p>
          {description && (
            <p className="onboarding-thinking-text mt-2">{description}</p>
          )}
        </div>

        {/* Recommended actions */}
        <div className="mb-4">
          <p className="text-xs text-tertiary-text font-medium uppercase tracking-wide mb-2">
            Recommended
          </p>
          <div className="space-y-2">
            {actions.map((action) => (
              <div
                key={action.label}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-tertiary-bg border border-card-border"
              >
                <div className="flex-shrink-0 text-secondary-text">
                  {action.icon}
                </div>
                <span className="flex-1 text-sm text-primary-text">
                  {action.label}
                </span>
                <span className="text-xs font-semibold text-red">
                  {action.points}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* CTAs */}
        <div className="flex flex-col items-center gap-3 mt-auto">
          <Button
            onClick={onContinue}
            disabled={disabled}
            variant="primary"
            className="onboarding-btn onboarding-btn-primary"
            
          >
            See how to improve my score
            <ArrowRight className="w-4 h-4 ml-1" />
          </Button>
          <Button
            onClick={handleShareOnX}
            disabled={disabled}
            variant="secondary"
            className="onboarding-btn onboarding-btn-secondary"
            
          >
            Share on 𝕏 for <Zap className="w-4 h-4" /> 100
          </Button>
        </div>
      </div>
    </div>
  );
}
