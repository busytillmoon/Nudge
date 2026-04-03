"use client";

import { Loader2, X } from "@/components/icons";

interface CampaignPreparingModalProps {
  open: boolean;
  isLongLoad: boolean;
  onCancel?: () => void;
}

export function CampaignPreparingModal({
  open,
  isLongLoad,
  onCancel,
}: CampaignPreparingModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/25 backdrop-blur-[1px]">
      <div className="relative w-[min(92vw,440px)] rounded-xl border border-subtle-border bg-primary-card p-4 shadow-xl">
        {onCancel ? (
          <button
            type="button"
            aria-label="Cancel campaign preparation"
            className="absolute right-3 top-3 rounded-md p-1 text-secondary-text transition-colors hover:text-primary-text"
            onClick={onCancel}
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
        <div className="flex items-center gap-3 pr-8">
          <Loader2 className="h-4 w-4 animate-spin text-secondary-text" />
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-primary-text">
              Preparing campaign audience
            </p>
            <p className="text-xs text-secondary-text">
              {isLongLoad
                ? "Large lists can take up to 1-2 minutes. Please keep this tab open."
                : "Please wait while we prepare your list."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
