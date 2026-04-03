"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { OnboardingHeader } from "../OnboardingHeader";
import { OnboardingStep, StepOption } from "../../types";
import { SelectablePill } from "@/components/ui/selectable-pill";
import { Wallet } from "@/components/icons";

export interface TradingData {
  tradingStatus?: "yes" | "no";
  walletAddress?: string;
}

interface TradingStepProps {
  title: string;
  subtitle?: string;
  description?: string;
  microcopy?: string;
  options: StepOption[];
  value?: TradingData;
  onChange: (value: TradingData) => void;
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

export function TradingStep({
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
}: TradingStepProps) {
  const handleSelect = (optionId: string) => {
    if (disabled) return;
    // If clicking the already-selected option, deselect (clear)
    if (optionId === value.tradingStatus) {
      onChange({ tradingStatus: undefined, walletAddress: undefined });
      return;
    }
    if (optionId === "no") {
      onChange({ tradingStatus: "no", walletAddress: undefined });
    } else {
      onChange({ ...value, tradingStatus: "yes" });
    }
  };

  const showWalletField = value.tradingStatus === "yes";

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

        {/* Both options always at top */}
        <div className="mb-4 flex flex-wrap justify-center gap-2">
          {options.map((option) => (
            <SelectablePill
              key={option.id}
              label={option.label}
              selected={option.id === value.tradingStatus}
              onClick={() => handleSelect(option.id)}
              disabled={disabled}
              showCross={false}
              className="onboarding-pill"
            />
          ))}
        </div>

        {/* Wallet input - below options when Yes is selected */}
        {showWalletField && (
          <div className="mb-4">
            <div className="flex items-center gap-2 mb-2">
              <Wallet className="w-4 h-4 text-secondary-text" />
              <label className="text-sm font-medium text-secondary-text">
                Add wallet address
              </label>
            </div>
            <Input
              type="text"
              placeholder="0x... or sol..."
              value={value.walletAddress || ""}
              onChange={(e) =>
                onChange({ ...value, walletAddress: e.target.value })
              }
              className="h-10 text-sm font-mono"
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

        {/* Continue button - pinned to bottom right */}
        <div className="mt-2 flex justify-center gap-3">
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
              disabled={disabled}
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
