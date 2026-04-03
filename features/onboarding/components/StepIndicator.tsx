"use client";

import { OnboardingStep } from "../types";
import { cn } from "@/lib/utils";
import {
  Users,
  Link2,
  DollarSign,
  MessagesSquare,
  Building2,
  Wifi,
  Coins,
  FileText,
  Landmark,
  Target,
  Zap,
  TrendingUp,
  Check,
} from "@/components/icons";

interface StepIndicatorProps {
  steps: OnboardingStep[];
  currentStepId?: string;
  completedSteps?: string[];
  className?: string;
  onStepClick?: (stepId: string) => void;
}

function getStepIcon(stepId: string) {
  const iconClass = "w-4 h-4";
  switch (stepId) {
    case "role-selection":
      return <Landmark className={iconClass} />;
    case "social-links":
      return <Wifi className={iconClass} />;
    case "token":
      return <DollarSign className={iconClass} />;
    case "narrative-selection":
      return <MessagesSquare className={iconClass} />;
    case "founder-details":
    case "creator-details":
      return <Building2 className={iconClass} />;
    case "individual-role":
      return <Users className={iconClass} />;
    case "individual-affiliation":
      return <Link2 className={iconClass} />;
    case "individual-trading":
      return <Coins className={iconClass} />;
    case "individual-goals":
      return <Target className={iconClass} />;
    case "individual-landing":
      return <Zap className={iconClass} />;
    case "brand-type":
      return <Building2 className={iconClass} />;
    case "brand-stage":
      return <TrendingUp className={iconClass} />;
    case "brand-token":
      return <DollarSign className={iconClass} />;
    case "brand-goals":
      return <Target className={iconClass} />;
    case "brand-landing":
      return <Zap className={iconClass} />;
    default:
      return <FileText className={iconClass} />;
  }
}

export function StepIndicator({
  steps,
  currentStepId,
  completedSteps = [],
  className,
  onStepClick,
}: StepIndicatorProps) {
  const visibleSteps = steps.filter(
    (step) => step.type !== "analyzing" && step.type !== "score-generated"
  );

  if (!visibleSteps.length) return null;

  return (
    <div className={cn("flex items-center justify-center", className)}>
      {visibleSteps.map((step, index) => {
        const isCompleted = completedSteps.includes(step.id);
        const isCurrent = step.id === currentStepId;
        const isClickable = isCompleted || isCurrent;
        const isActive = isCompleted || isCurrent;

        return (
          <div key={step.id} className="flex items-center">
            {index > 0 && (
              <div
                className={cn(
                  "mx-1 h-px w-4 rounded-full",
                  isCompleted || visibleSteps[index - 1]?.id === currentStepId
                    ? "bg-red/50"
                    : "bg-subtle-border"
                )}
              />
            )}
            <button
              type="button"
              onClick={() => {
                if (isClickable && onStepClick) onStepClick(step.id);
              }}
              disabled={!isClickable}
              className={cn(
                "relative rounded-full p-1.5 transition-colors focus:outline-none focus:ring-2 focus:ring-red focus:ring-offset-2",
                isCurrent ? "bg-red/10 text-red" : isActive ? "text-red" : "text-tertiary-text",
                !isClickable && "cursor-not-allowed opacity-70"
              )}
              aria-label={`Step ${index + 1}: ${step.title}`}
              title={step.title}
            >
              {isCompleted ? <Check className="w-4 h-4" /> : getStepIcon(step.id)}
            </button>
          </div>
        );
      })}
    </div>
  );
}

