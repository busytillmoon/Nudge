import {
  CheckCircle2Icon,
  MessageSquareIcon,
  UsersIcon,
} from "@/components/icons";
import { CAMPAIGN_ADDON_RULES, CampaignAddonKey } from "@/features/campaign/create/addons-rules";
import { getServiceFeeLabel } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { ReactNode } from "react";

type CampaignAddonCardProps = {
  addonKey: CampaignAddonKey;
  eligibleKolCount: number;
  reachCount?: number;
  totalPrice: number;
  isSelected: boolean;
  topContent?: ReactNode;
  detailsContent?: ReactNode;
  action?: ReactNode;
  statusBadge?: ReactNode;
  helperText?: string;
  disabled?: boolean;
  className?: string;
  dmUnitPrice: number;
};

function CampaignAddonCard({
  addonKey,
  eligibleKolCount,
  reachCount,
  totalPrice,
  isSelected,
  topContent,
  detailsContent,
  action,
  statusBadge,
  helperText,
  disabled = false,
  dmUnitPrice,
  className,
}: CampaignAddonCardProps) {
  const showReachCount = reachCount != null && reachCount !== eligibleKolCount;
  const addon = CAMPAIGN_ADDON_RULES[addonKey];

  return (
    <div
      className={cn(
        "rounded-xl border p-5 transition-all",
        isSelected
          ? "border-red bg-gradient-to-br from-secondary-bg via-secondary-bg to-primary-bg shadow-[0_0_24px_rgba(255,128,128,0.12)]"
          : "border-subtle-border bg-secondary-bg",
        disabled && "opacity-70",
        className
      )}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-1 rounded-md border border-subtle-border bg-primary-bg p-2.5">
            <MessageSquareIcon className="h-4 w-4 text-primary-text" />
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-base font-semibold text-primary-text">
                {addon.label} for Eligible KOLs
              </p>
              {statusBadge}
            </div>
            <p className="text-xs leading-relaxed text-tertiary-text">
              {addon.description}
            </p>
            <div className="space-y-1.5 text-xs text-secondary-text">
              {addon.highlights.map((highlight) => (
                <div key={highlight} className="flex items-center gap-2">
                  <CheckCircle2Icon className="h-3.5 w-3.5 text-red" />
                  <span>{highlight}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="min-w-[220px] rounded-lg border border-subtle-border bg-primary-bg p-3">
          <div className="mb-2 flex items-center justify-between text-xs text-tertiary-text">
            <span>Unit price</span>
            <span className="font-medium text-secondary-text">
              ${dmUnitPrice.toFixed(2)} / KOL
            </span>
          </div>
          <div className="mb-2 flex items-center justify-between text-xs text-tertiary-text">
            <span className="inline-flex items-center gap-1.5">
              <UsersIcon className="h-3.5 w-3.5" />
              Eligible KOLs
            </span>
            <span className="font-medium text-secondary-text">{eligibleKolCount}</span>
          </div>
          {showReachCount && (
            <div className="mb-2 flex items-center justify-between text-xs text-tertiary-text">
              <span className="inline-flex items-center gap-1.5">
                <UsersIcon className="h-3.5 w-3.5 text-red" />
                Reach target
              </span>
              <span className="font-medium text-secondary-text">{reachCount}</span>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-subtle-border pt-2">
            <span className="text-xs font-medium text-secondary-text">Total add-on price</span>
            <span className="text-lg font-semibold text-primary-text">
              ${totalPrice.toFixed(2)}
            </span>
          </div>
          <p className="mt-2 text-[11px] text-tertiary-text">
            {getServiceFeeLabel()} service fee is applied at checkout on reward + add-ons.
          </p>
        </div>
      </div>

      {topContent ? (
        <div className="mt-4 border-t border-subtle-border pt-4">
          {topContent}
        </div>
      ) : null}

      {(action || helperText) && (
        <div className="mt-4 flex flex-col gap-3 rounded-lg border border-subtle-border bg-primary-bg p-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-primary-text">
              {isSelected ? "Add-on active" : "Enable DM Service"}
            </p>
            {helperText ? (
              <p className="text-xs text-tertiary-text">{helperText}</p>
            ) : null}
          </div>
          {action}
        </div>
      )}

      {detailsContent ? (
        <div className="mt-4 border-t border-subtle-border pt-4">
          {detailsContent}
        </div>
      ) : null}
    </div>
  );
}

export { CampaignAddonCard };
