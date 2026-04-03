"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { OnboardingHeader } from "../OnboardingHeader";
import { OnboardingStep, StepOption, BrandStage } from "../../types";
import { SelectablePill } from "@/components/ui/selectable-pill";
import { ChevronDown, Globe, Banknote } from "@/components/icons";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface BrandStageData {
  stage?: BrandStage;
  fundingStage?: string;
  websiteOrAppLink?: string;
}

interface BrandStageStepProps {
  title: string;
  subtitle?: string;
  description?: string;
  microcopy?: string;
  options: StepOption[];
  value?: BrandStageData;
  onChange: (value: BrandStageData) => void;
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

const FUNDING_STAGE_OPTIONS = [
  { value: "pre-seed", label: "Pre-seed" },
  { value: "seed", label: "Seed" },
  { value: "series-a", label: "Series A" },
  { value: "series-b-plus", label: "Series B+" },
  { value: "bootstrapped", label: "Bootstrapped" },
  { value: "dao-treasury", label: "DAO Treasury" },
];

export function BrandStageStep({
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
}: BrandStageStepProps) {
  const handleStageSelect = (stageId: string) => {
    if (disabled) return;
    // If clicking the already-selected option, deselect (clear)
    if (stageId === value.stage) {
      onChange({
        stage: undefined,
        fundingStage: undefined,
        websiteOrAppLink: undefined,
      });
      return;
    }
    onChange({ ...value, stage: stageId as BrandStage });
  };

  const handleFieldChange = (field: keyof BrandStageData, newValue: string) => {
    onChange({ ...value, [field]: newValue });
  };

  const hasStage = !!value.stage;

  const showFundingStage = !!value.stage;
  const hasFundingStage = !showFundingStage || !!value.fundingStage;
  const isValid =
    hasStage &&
    hasFundingStage;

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

        {/* All pills at top */}
        <div className="mb-4 flex flex-wrap justify-center gap-2">
          {options.map((option) => (
            <SelectablePill
              key={option.id}
              label={option.label}
              icon={option.icon}
              selected={option.id === value.stage}
              onClick={() => handleStageSelect(option.id)}
              disabled={disabled}
              showCross={false}
              className="onboarding-pill"
            />
          ))}
        </div>

        <div className="flex-1 flex flex-col justify-between">
          <div>
            {/* Input fields below when a pill is selected */}
            {showFundingStage && (
              <div className="space-y-1.5 mb-4">
                {/* 1. Funding stage - ALWAYS when stage selected */}
                {showFundingStage && (
                  <div className="flex items-center justify-between gap-3 border-b border-subtle-border pb-1.5">
                    <div className="flex items-center gap-2">
                      <Banknote className="w-4 h-4 text-secondary-text flex-shrink-0" />
                      <label className="text-sm font-medium text-secondary-text whitespace-nowrap">
                        Funding stage
                      </label>
                    </div>
                    <Select
                      value={value.fundingStage || ""}
                      onValueChange={(val) => handleFieldChange("fundingStage", val)}
                      disabled={disabled}
                    >
                      <SelectTrigger className="h-8 rounded-full bg-subtle-border border-none hover:bg-primary-border px-4 w-auto min-w-[120px]">
                        <SelectValue placeholder="Select stage" />
                        <ChevronDown className="h-4 w-4 ml-2 opacity-50" />
                      </SelectTrigger>
                      <SelectContent>
                        {FUNDING_STAGE_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* 2. Website/App link - when stage selected */}
                {showFundingStage && (
                  <div className="flex items-center justify-between gap-3 border-b border-subtle-border pb-1.5">
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-secondary-text flex-shrink-0" />
                      <label className="text-sm font-medium text-secondary-text whitespace-nowrap">
                        Website/App link
                      </label>
                    </div>
                    <Input
                      type="url"
                      placeholder="https://yourproject.com"
                      value={value.websiteOrAppLink || ""}
                      onChange={(e) => handleFieldChange("websiteOrAppLink", e.target.value)}
                      className="h-8 text-base w-auto min-w-[220px]"
                      disabled={disabled}
                    />
                  </div>
                )}
              </div>
            )}

            {/* Microcopy */}
            {microcopy && (
              <p className="text-center text-xs text-tertiary-text">{microcopy}</p>
            )}
          </div>

          {/* Continue button */}
          <div className="flex justify-center gap-3 pt-4">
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
    </div>
  );
}
