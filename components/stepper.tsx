"use client"

import { Check } from "@/components/icons";
import { cn } from "@/lib/utils";

type Step = {
  title: string;
  shortTitle: string;
};

type Props = {
  currentStep: number;
  setCurrentStep: (step: number) => void;
  steps: Step[];
  variant?: "ordered" | "unordered";
};

function Stepper({
  variant = "ordered",
  steps,
  currentStep,
  setCurrentStep,
}: Props) {
  return (
    <nav aria-label="Progress" className="w-full max-w-3xl mx-auto">
      <ol className="flex items-start justify-between">
        {steps.map((step, index) => {
          const stepNumber = index + 1;
          const isCompleted =
            variant === "ordered" ? currentStep > stepNumber : false;
          const isCurrent = currentStep === stepNumber;
          const canSelectStep =
            variant === "ordered" ? stepNumber <= currentStep : true;

          return (
            <li key={step.title} className="flex flex-1 items-start last:flex-none">
              <div className="flex min-w-20 flex-col items-center gap-2">
                <button
                  onClick={() => setCurrentStep(stepNumber)}
                  disabled={!canSelectStep}
                  aria-current={isCurrent ? "step" : undefined}
                  aria-label={`Step ${stepNumber}: ${step.title}`}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-full border text-sm font-semibold transition-all duration-300",
                    "border-subtle-border bg-secondary-bg text-tertiary-text",
                    "enabled:hover:border-red enabled:hover:text-white",
                    "disabled:cursor-not-allowed disabled:opacity-80",
                    isCurrent && "border-red bg-red text-white shadow-sm",
                    isCompleted && "border-red bg-red text-white shadow-sm "
                  )}
                >
                  {variant === "unordered" ? (
                    <span className="h-2.5 w-2.5 rounded-full bg-current" />
                  ) : isCompleted ? (
                    <Check className="h-4 w-4" />
                  ) : null}
                  {variant === "ordered" && !isCompleted ? stepNumber : null}
                </button>

                <span
                  className={cn(
                    "w-full text-center text-xs font-medium transition-colors duration-300",
                    isCurrent ? "text-primary-text" : "text-tertiary-text",
                    isCompleted && "text-primary-text"
                  )}
                >
                  <span className="md:hidden">{step.shortTitle}</span>
                  <span className="hidden md:inline">{step.title}</span>
                </span>
              </div>

              {/* Connector Line */}
              {index < steps.length - 1 && (
                <div className="relative mx-1 mt-[18px] h-[2px] flex-1 overflow-hidden rounded-full bg-subtle-border">
                  <div
                    className={cn(
                      "h-full bg-red transition-all duration-500 ease-out",
                      currentStep > stepNumber && variant === "ordered"
                        ? "w-full"
                        : "w-0"
                    )}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export { Stepper }
