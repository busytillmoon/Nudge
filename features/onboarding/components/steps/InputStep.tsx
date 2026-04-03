"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OnboardingHeader } from "../OnboardingHeader";
import { OnboardingStep } from "../../types";

interface InputStepProps {
  title: string;
  subtitle?: string;
  description?: string;
  placeholder?: string;
  value?: string;
  onChange: (value: string) => void;
  onContinue: () => void;
  disabled?: boolean;
  required?: boolean;
  showGreeting?: boolean;
  steps?: OnboardingStep[];
  currentStepId?: string;
  completedSteps?: string[];
  onStepClick?: (stepId: string) => void;
}

export function InputStep({
  title,
  subtitle,
  description,
  placeholder,
  value = "",
  onChange,
  onContinue,
  disabled,
  required = false,
  showGreeting = true,
  steps,
  currentStepId,
  completedSteps,
  onStepClick,
}: InputStepProps) {
  const isValid = !required || value.trim().length > 0;

  return (
    <div className="w-full flex-1 p-4 md:p-6 flex flex-col">
      {/* Header - shown on all steps */}
      {showGreeting && (
        <OnboardingHeader
          steps={steps}
          currentStepId={currentStepId}
          completedSteps={completedSteps}
          onStepClick={onStepClick}
        />
      )}

      <div className="space-y-6 flex-1">
        {/* Title and Description */}
        <div>
          <h1 className="onboarding-question mb-2">
            {title}
          </h1>
          {subtitle && (
            <p className="onboarding-subtitle mt-1 mb-2">
              {subtitle}
            </p>
          )}
          {description && (
            <p className="onboarding-thinking-text mb-6">{description}</p>
          )}
        </div>

        {/* Input */}
        <div className="space-y-2">
          <Label htmlFor="onboarding-input" className="text-primary-text">
            {title}
          </Label>
          <Input
            id="onboarding-input"
            type="text"
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            className="w-full bg-secondary-bg border-subtle-border text-sm"
            onKeyDown={(e) => {
              if (e.key === "Enter" && isValid && !disabled) {
                onContinue();
              }
            }}
          />
        </div>

        {/* Continue button */}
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
