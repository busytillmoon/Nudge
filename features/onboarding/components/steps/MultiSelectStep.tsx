"use client";

import { StepOption, OnboardingStep } from "../../types";
import { Button } from "@/components/ui/button";
import { SelectablePill } from "@/components/ui/selectable-pill";
import { cn } from "@/lib/utils";
import { OnboardingHeader } from "../OnboardingHeader";

interface MultiSelectStepProps {
  title: string;
  subtitle?: string;
  description?: string;
  microcopy?: string;
  showCross?: boolean;
  options: StepOption[];
  value?: string[];
  onChange: (value: string[]) => void;
  onContinue: () => void;
  onBack?: () => void;
  canGoBack?: boolean;
  disabled?: boolean;
  animateIn?: boolean;
  steps?: OnboardingStep[];
  currentStepId?: string;
  completedSteps?: string[];
  onStepClick?: (stepId: string) => void;
}

export function MultiSelectStep({
  title,
  subtitle,
  description,
  microcopy,
  showCross = true,
  options,
  value = [],
  onChange,
  onContinue,
  onBack,
  canGoBack = false,
  disabled,
  animateIn = true,
  steps,
  currentStepId,
  completedSteps,
  onStepClick,
}: MultiSelectStepProps) {
  const toggleOption = (optionId: string) => {
    if (disabled) return;

    if (value.includes(optionId)) {
      onChange(value.filter((id) => id !== optionId));
    } else {
      onChange([...value, optionId]);
    }
  };

  const isValid = value.length > 0;

  return (
    <div className="w-full">
      {/* Header - shown on all steps */}
      <OnboardingHeader
        steps={steps}
        currentStepId={currentStepId}
        completedSteps={completedSteps}
        onStepClick={onStepClick}
      />

      <div
        className={cn(
          "mx-auto w-full max-w-[760px] px-2 pb-4 transition-all duration-500 ease-out md:px-4",
          animateIn
            ? "translate-y-0 opacity-100"
            : "translate-y-full opacity-0"
        )}
      >
        {/* Title */}
        <div className="mb-6 text-center">
          <h1 className="onboarding-question mb-2">
            {title}
          </h1>
          {subtitle && <p className="onboarding-subtitle">{subtitle}</p>}
          {description && (
            <p className="onboarding-thinking-text mx-auto mt-3 max-w-[620px]">
              {description}
            </p>
          )}
        </div>

        <div className="mb-5 flex flex-wrap justify-center gap-2">
          {options.map((option) => (
            <SelectablePill
              key={option.id}
              label={option.label}
              icon={option.icon}
              selected={value.includes(option.id)}
              onClick={() => toggleOption(option.id)}
              disabled={disabled}
              showCross={showCross}
              className="onboarding-pill"
            />
          ))}
        </div>

        {microcopy && (
          <p className="mb-6 text-center text-xs text-tertiary-text">{microcopy}</p>
        )}

        {/* Continue button */}
        <div className="flex justify-center gap-3 pt-2">
          <Button
            onClick={onBack}
            disabled={disabled || !canGoBack}
            variant="primary"
            className="onboarding-btn onboarding-btn-primary"
          >
            Back
          </Button>
          <Button
            onClick={onContinue}
            disabled={!isValid || disabled}
            variant="primary"
            className="onboarding-btn onboarding-btn-primary"
          >
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
}
