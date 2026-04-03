"use client";

import { StepOption, OnboardingStep } from "../../types";
import { Button } from "@/components/ui/button";
import { SelectablePill } from "@/components/ui/selectable-pill";
import { OnboardingHeader } from "../OnboardingHeader";

interface SingleSelectStepProps {
  title: string;
  subtitle?: string;
  description?: string;
  options: StepOption[];
  value?: string;
  onChange: (value: string) => void;
  onContinue: () => void;
  disabled?: boolean;
  showGreeting?: boolean;
  steps?: OnboardingStep[];
  currentStepId?: string;
  completedSteps?: string[];
  onStepClick?: (stepId: string) => void;
}

export function SingleSelectStep({
  title,
  subtitle,
  description,
  options,
  value,
  onChange,
  onContinue,
  disabled,
  showGreeting = true,
  steps,
  currentStepId,
  completedSteps,
  onStepClick,
}: SingleSelectStepProps) {
  const isValid = !!value;

  return (
    <div className="w-full flex-1 p-4 md:p-6 flex flex-col">
      {showGreeting && (
        <OnboardingHeader
          steps={steps}
          currentStepId={currentStepId}
          completedSteps={completedSteps}
          onStepClick={onStepClick}
        />
      )}

      <div className="space-y-6 flex-1">
        <div className="mb-4">
          <h1 className="onboarding-question mb-0">
            {title}
          </h1>
          {subtitle && <p className="onboarding-subtitle mt-1 mb-2">{subtitle}</p>}
          {description && <p className="onboarding-thinking-text mb-6">{description}</p>}
        </div>

        <div className="flex flex-wrap gap-2">
          {options.map((option) => {
            const isSelected = value === option.id;
            return (
              <SelectablePill
                key={option.id}
                label={option.label}
                icon={option.icon}
                selected={isSelected}
                onClick={() => onChange(option.id)}
                disabled={disabled}
                showCross={false}
                className="onboarding-pill"
              />
            );
          })}
        </div>

        <div className="flex justify-end pt-4 mt-auto">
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
