"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { OnboardingHeader } from "../OnboardingHeader";
import { OnboardingStep } from "../../types";
import { ExternalLink, Pencil, Plus, Check, X } from "@/components/icons";
import { useState } from "react";
import { Input } from "@/components/ui/input";

interface SocialLink {
  id: string;
  label: string;
  icon: React.ReactNode;
  value?: string;
}

interface SocialLinksStepProps {
  title: string;
  subtitle?: string;
  description?: string;
  links: SocialLink[];
  value?: Record<string, string>;
  onChange: (value: Record<string, string>) => void;
  onContinue: () => void;
  onBack?: () => void;
  canGoBack?: boolean;
  disabled?: boolean;
  showGreeting?: boolean;
  animateIn?: boolean;
  steps?: OnboardingStep[];
  currentStepId?: string;
  completedSteps?: string[];
  onStepClick?: (stepId: string) => void;
}

export function SocialLinksStep({
  title,
  subtitle,
  description,
  links,
  value = {},
  onChange,
  onContinue,
  onBack,
  canGoBack = false,
  disabled,
  showGreeting = true,
  animateIn = true,
  steps,
  currentStepId,
  completedSteps,
  onStepClick,
}: SocialLinksStepProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  const handleEdit = (linkId: string, currentValue?: string) => {
    setEditingId(linkId);
    // Show the display version (without https://) when editing
    setEditValue(currentValue ? getDisplayUrl(currentValue) : "");
  };

  const normalizeUrl = (url: string): string => {
    const trimmed = url.trim();
    if (!trimmed) return trimmed;

    // If it already has a protocol, return as is
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      return trimmed;
    }

    // Otherwise, add https://
    return `https://${trimmed}`;
  };

  const getDisplayUrl = (url: string): string => {
    // Remove https:// or http:// for display
    return url.replace(/^https?:\/\//, "");
  };

  const handleSave = (linkId: string) => {
    const newValue = { ...value };
    if (editValue.trim()) {
      newValue[linkId] = normalizeUrl(editValue);
    } else {
      delete newValue[linkId];
    }
    onChange(newValue);
    setEditingId(null);
    setEditValue("");
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditValue("");
  };

  const handleAdd = (linkId: string) => {
    setEditingId(linkId);
    setEditValue("");
  };

  const handleExternalLink = (url: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="w-full flex-1 flex flex-col">
      {/* Header - shown on all steps */}
      {showGreeting && (
        <>
          <OnboardingHeader
            steps={steps}
            currentStepId={currentStepId}
            completedSteps={completedSteps}
            onStepClick={onStepClick}
          />
          {/* <OnboardingGreeting /> */}
        </>
      )}

      <div
        className={cn(
          "flex-1 p-4 md:p-6 pt-0 md:pt-0 flex flex-col transition-all duration-500 ease-out",
          animateIn
            ? "translate-y-0 opacity-100"
            : "translate-y-full opacity-0"
        )}
      >
        {/* Title */}
        <div className="mb-4">
          <h1 className="onboarding-question mb-0">
            {title}
          </h1>
          {subtitle && (
            <p className="onboarding-subtitle mt-1 mb-2">
              {subtitle}
            </p>
          )}
          {description && (
            <p className="onboarding-thinking-text mb-2">{description}</p>
          )}
        </div>

        {/* Social Links List */}
        <div className="flex-1 flex flex-col justify-between">
          <div className="mb-0">
            {links.map((link) => {
              const linkValue = value[link.id];
              const isEditing = editingId === link.id;
              const hasValue = !!linkValue;

              return (
                <div
                  key={link.id}
                  className="flex items-center gap-3 p-3 border-b border-subtle-border hover:border-primary-border transition-colors"
                >
                  {/* Icon */}
                  <div className="flex-shrink-0 text-secondary-text">
                    {link.icon}
                  </div>

                  {/* Label */}
                  <div className="w-24 flex-shrink-0">
                    <div className="text-sm font-medium text-secondary-text">
                      {link.label}
                    </div>
                  </div>

                  {/* Value or Edit Input */}
                  <div className="flex-1 min-w-0 flex items-center gap-2">
                    {isEditing ? (
                      <>
                        <Input
                          type="text"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          placeholder={`Enter ${link.label.toLowerCase()} link`}
                          className="h-8 text-sm flex-1"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              handleSave(link.id);
                            } else if (e.key === "Escape") {
                              handleCancel();
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => handleSave(link.id)}
                          className="flex-shrink-0 text-green-500 hover:text-green-600 transition-colors p-1"
                          disabled={disabled}
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={handleCancel}
                          className="flex-shrink-0 text-red hover:text-red/80 transition-colors p-1"
                          disabled={disabled}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        {hasValue ? (
                          <>
                            <a
                              href={linkValue}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-blue underline truncate flex-1 min-w-0 text-right"
                              onClick={(e) => {
                                e.preventDefault();
                                handleExternalLink(linkValue);
                              }}
                            >
                              {(() => {
                                const displayUrl = getDisplayUrl(linkValue);
                                return displayUrl.length > 20
                                  ? `${displayUrl.substring(0, 20)}...`
                                  : displayUrl;
                              })()}
                            </a>
                            <button
                              type="button"
                              onClick={() => handleExternalLink(linkValue)}
                              className="flex-shrink-0 text-blue hover:text-primary-text transition-colors"
                              disabled={disabled}
                            >
                              <ExternalLink className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEdit(link.id, linkValue)}
                              className="flex-shrink-0 text-secondary-text hover:text-primary-text transition-colors"
                              disabled={disabled}
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          </>
                        ) : (
                          <>
                            <div className="flex-1"></div>
                            <button
                              type="button"
                              onClick={() => handleAdd(link.id)}
                              className="flex-shrink-0 text-red hover:text-red/80 transition-colors"
                              disabled={disabled}
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Continue button */}
          <div className="flex justify-end pt-4">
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
    </div>
  );
}
