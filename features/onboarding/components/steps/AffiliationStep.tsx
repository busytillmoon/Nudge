"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { OnboardingHeader } from "../OnboardingHeader";
import { OnboardingStep, StepOption, AffiliationType } from "../../types";
import { SelectablePill } from "@/components/ui/selectable-pill";

export interface AffiliationData {
  affiliation?: AffiliationType;
  projectName?: string;
}

interface AffiliationStepProps {
  title: string;
  subtitle?: string;
  description?: string;
  microcopy?: string;
  options: StepOption[];
  value?: AffiliationData;
  onChange: (value: AffiliationData) => void;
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

export function AffiliationStep({
  title,
  subtitle,
  description,
  microcopy,
  options,
  value = {},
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
}: AffiliationStepProps) {
  const handleSelect = (optionId: string) => {
    if (disabled) return;
    // If clicking the already-selected option, deselect (clear)
    if (optionId === value.affiliation) {
      onChange({ affiliation: undefined, projectName: undefined });
      return;
    }
    // If selecting "no-affiliation", clear project name
    if (optionId === "no-affiliation") {
      onChange({ affiliation: optionId as AffiliationType, projectName: undefined });
    } else {
      onChange({ ...value, affiliation: optionId as AffiliationType });
    }
  };

  const showProjectField =
    value.affiliation && value.affiliation !== "no-affiliation";
  const hasProjectName = (value.projectName || "").trim().length > 0;
  const isValid = !showProjectField || hasProjectName;

  return (
    <div className="w-full">
      <OnboardingHeader
        steps={steps}
        currentStepId={currentStepId}
        completedSteps={completedSteps}
        onStepClick={onStepClick}
      />

      <div
        className={cn(
          "mx-auto w-full max-w-[760px] px-2 pb-4 transition-all duration-500 ease-out md:px-4",
          animateIn ? "translate-y-0 opacity-100" : "translate-y-full opacity-0"
        )}
      >
        {/* Title */}
        <div className="mb-6 text-center">
          <h1 className="onboarding-question mb-2">
            {title}
          </h1>
          {subtitle && (
            <p className="onboarding-subtitle">{subtitle}</p>
          )}
          {description && (
            <p className="onboarding-thinking-text mx-auto mt-3 max-w-[620px]">
              {description}
            </p>
          )}
        </div>

        <div className="flex flex-col">
          <div className="mb-4">
            <div className="flex flex-wrap justify-center gap-2">
              {options.map((option) => (
                <SelectablePill
                  key={option.id}
                  label={option.label}
                  selected={option.id === value.affiliation}
                  onClick={() => handleSelect(option.id)}
                  disabled={disabled}
                  showCross={false}
                  className="onboarding-pill"
                />
              ))}
            </div>
          </div>

          {showProjectField && (
            <div className="mb-4">
              <Input
                type="text"
                placeholder="Project name (e.g. Uniswap, Lens Protocol)"
                value={value.projectName || ""}
                onChange={(e) =>
                  onChange({ ...value, projectName: e.target.value })
                }
                className="h-10 text-sm"
                disabled={disabled}
              />
            </div>
          )}

          {/* Microcopy */}
          {microcopy && (
            <p className="mb-6 text-center text-xs text-tertiary-text">
              {microcopy}
            </p>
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
              disabled={disabled || !isValid}
              variant="primary"
              className="onboarding-btn onboarding-btn-primary"
            >
              Continue
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
