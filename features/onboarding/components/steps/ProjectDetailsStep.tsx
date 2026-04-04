"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { OnboardingHeader } from "../OnboardingHeader";

interface ProjectDetailsValue {
  twitter: string;
  website: string;
}

interface ProjectDetailsStepProps {
  title: string;
  subtitle?: string;
  description?: string;
  value: ProjectDetailsValue;
  onChange: (value: ProjectDetailsValue) => void;
  onContinue: () => void;
  disabled?: boolean;
  animateIn?: boolean;
}

export function ProjectDetailsStep({
  title,
  subtitle,
  description,
  value,
  onChange,
  onContinue,
  disabled = false,
  animateIn = true,
}: ProjectDetailsStepProps) {
  const isValid =
    value.twitter.trim().length > 0 && value.website.trim().length > 0;

  const handleEnter = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && isValid && !disabled) {
      event.preventDefault();
      onContinue();
    }
  };

  return (
    <div className="w-full">
      <OnboardingHeader />

      <div
        className={cn(
          "mx-auto w-full max-w-[760px] px-2 pb-4 transition-all duration-500 ease-out md:px-4",
          animateIn ? "translate-y-0 opacity-100" : "translate-y-full opacity-0"
        )}
      >
        <div className="mb-8 text-center">
          <h1 className="onboarding-question mb-2">{title}</h1>
          {subtitle ? <p className="onboarding-subtitle">{subtitle}</p> : null}
          {description ? (
            <p className="onboarding-thinking-text mx-auto mt-3 max-w-[620px]">
              {description}
            </p>
          ) : null}
        </div>

        <div className="mx-auto max-w-[560px] rounded-[28px] border border-subtle-border bg-secondary-bg/70 p-5 shadow-[0_18px_44px_rgba(15,23,42,0.08)] md:p-6">
          <div className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="project-twitter-handle" className="text-sm font-medium text-primary-text">
                Twitter handle
              </Label>
              <Input
                id="project-twitter-handle"
                type="text"
                placeholder="@yourproject"
                value={value.twitter}
                onChange={(event) =>
                  onChange({
                    ...value,
                    twitter: event.target.value,
                  })
                }
                onKeyDown={handleEnter}
                disabled={disabled}
                className="h-12 rounded-2xl border-subtle-border bg-primary-card px-4 text-sm"
                autoComplete="off"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="project-website" className="text-sm font-medium text-primary-text">
                Website
              </Label>
              <Input
                id="project-website"
                type="text"
                placeholder="https://yourproject.com"
                value={value.website}
                onChange={(event) =>
                  onChange({
                    ...value,
                    website: event.target.value,
                  })
                }
                onKeyDown={handleEnter}
                disabled={disabled}
                className="h-12 rounded-2xl border-subtle-border bg-primary-card px-4 text-sm"
                autoComplete="url"
              />
            </div>
          </div>

          <div className="mt-6 flex justify-center">
            <Button
              onClick={onContinue}
              disabled={!isValid || disabled}
              variant="primary"
              className="onboarding-btn onboarding-btn-primary min-w-[220px]"
            >
              Continue
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
