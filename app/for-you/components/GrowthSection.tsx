"use client";

import { Button } from "@/components/ui/button";
import { SelectablePill } from "@/components/ui/selectable-pill";
import { Plus } from "@/components/icons";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { formatCompactNumber } from "@/lib/utils";
import { cn } from "@/lib/utils";

export interface SuggestedAccount {
  handle: string;
  profileImage?: string;
  score?: number;
  followers?: number;
}

interface GrowthSectionProps {
  title: string;
  emptyStateText: string;
  description: string;
  bullets: string[];
  suggestedAccounts?: SuggestedAccount[];
  ctaLabel: string;
  ctaHref: string;
  icon: React.ReactNode;
  ctaClassName?: string;
  /** When "inline", shows handles as @a @b @c + N more instead of list. Pass totalCount when using inline. */
  displayMode?: "list" | "inline";
  totalCount?: number;
  /** Optional: use custom click handler instead of navigation (e.g. open settings modal) */
  ctaOnClick?: () => void;
  /** Custom text for right panel when no suggestedAccounts (default: "No data yet") */
  emptyStateRightText?: string;
  /** Optional custom icon for CTA button (default: Plus) */
  ctaIcon?: React.ReactNode;
  /** Visual step state for progress flow */
  status?: "active" | "pending" | "done";
  /** Emphasize this card as the current primary action */
  featured?: boolean;
}

export function GrowthSection({
  title,
  emptyStateText,
  description,
  bullets,
  suggestedAccounts = [],
  ctaLabel,
  ctaHref,
  icon,
  ctaClassName,
  displayMode = "list",
  totalCount,
  ctaOnClick,
  emptyStateRightText = "No data yet",
  ctaIcon,
  status = "pending",
  featured = false,
}: GrowthSectionProps) {
  const CtaIcon = ctaIcon ?? <Plus className="w-3.5 h-3.5 mr-1" />;
  const router = useRouter();
  const isDone = status === "done";
  const isActive = status === "active";

  const handleCtaClick = () => {
    if (ctaOnClick) {
      ctaOnClick();
    } else {
      router.push(ctaHref);
    }
  };

  return (
    <article
      className={cn(
        "grid grid-cols-1 gap-4 rounded-2xl border p-5 transition-all duration-200 md:grid-cols-[minmax(0,1fr)_320px] md:items-start lg:grid-cols-[minmax(0,1fr)_340px]",
        isDone
          ? "border-green/15 bg-green/[0.03] dark:border-white/[0.08]"
          : isActive
            ? "border-red/20 bg-primary-card shadow-[0_10px_28px_rgba(15,23,42,0.08)] dark:border-white/[0.09]"
            : "border-subtle-border bg-secondary-bg/45 dark:border-white/[0.07]"
      )}
    >
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex items-center">
              <div
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-lg border",
                  isActive
                    ? "border-red/20 bg-red/[0.08] text-red dark:border-white/[0.09]"
                    : isDone
                      ? "border-green/20 bg-green/[0.08] text-green dark:border-white/[0.08]"
                      : "border-subtle-border bg-secondary-bg text-tertiary-text dark:border-white/[0.07]"
                )}
              >
                {icon}
              </div>
              <span className="sr-only">{title}</span>
            </div>
            <h3
              className={cn(
                "section-title leading-tight",
                isActive ? "text-primary-text" : "text-secondary-text"
              )}
            >
              {emptyStateText}
            </h3>
          </div>
          <span
            className={cn(
              "rounded-full border px-2.5 py-0.5 text-xs font-medium",
              isDone
                ? "border-green/20 bg-green/[0.08] text-green dark:border-white/[0.08]"
                : isActive
                  ? "border-red/20 bg-red/[0.08] text-red dark:border-white/[0.09]"
                  : "border-subtle-border bg-secondary-bg text-tertiary-text dark:border-white/[0.07]"
            )}
          >
            {isDone ? "Completed" : isActive ? "Current step" : "Upcoming"}
          </span>
        </div>

        <p
          className={cn(
            "body-readable max-w-3xl text-base leading-relaxed",
            isActive ? "text-secondary-text" : "text-tertiary-text"
          )}
        >
          {description}
        </p>

        {bullets.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {bullets.map((bullet) => (
              <span
                key={bullet}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs",
                  isActive
                    ? "border-card-border bg-tertiary-bg text-secondary-text dark:border-white/[0.08]"
                    : "border-subtle-border bg-secondary-bg text-tertiary-text dark:border-white/[0.07]"
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    isActive ? "bg-red/50" : "bg-tertiary-text/45"
                  )}
                />
                {bullet}
              </span>
            ))}
          </div>
        )}
      </div>

      <div
        className={cn(
          "w-full md:w-[320px] md:justify-self-end lg:w-[340px]",
          featured && "md:min-h-[150px]"
        )}
      >
        {suggestedAccounts.length > 0 ? (
          <div className="overflow-hidden rounded-xl border border-card-border bg-tertiary-bg backdrop-blur-sm dark:border-white/[0.07]">
            {displayMode === "inline" ? (
              <div className="flex flex-wrap items-center gap-2 px-4 py-3">
                {suggestedAccounts.slice(0, 3).map((account) => (
                  <SelectablePill
                    key={account.handle}
                    label={`@${account.handle}`}
                    selected={false}
                    showCross={false}
                    icon={
                      account.profileImage ? (
                        <Image
                          src={account.profileImage}
                          alt={account.handle}
                          width={15}
                          height={15}
                          className="h-5 w-5 flex-shrink-0 rounded-full object-cover"
                        />
                      ) : undefined
                    }
                    className="cursor-default px-2.5 py-1 text-xs"
                  />
                ))}
                {(totalCount ?? suggestedAccounts.length) > 3 && (
                  <span className="inline-flex items-center rounded-full border border-subtle-border bg-subtle-border px-2.5 py-1 text-xs font-medium text-secondary-text dark:border-white/[0.07]">
                    + {(totalCount ?? suggestedAccounts.length) - 3} more
                  </span>
                )}
              </div>
            ) : (
              suggestedAccounts.slice(0, 3).map((account) => (
                <div
                  key={account.handle}
                  className="flex items-center gap-2 border-b border-card-border px-3 py-2.5 last:border-b-0 dark:border-white/[0.05]"
                >
                  <div className="h-6 w-6 flex-shrink-0 overflow-hidden rounded-full bg-card-border">
                    {account.profileImage ? (
                      <Image
                        src={account.profileImage}
                        alt={account.handle}
                        width={24}
                        height={24}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full bg-card-border" />
                    )}
                  </div>
                  <span className="flex-1 truncate text-xs font-medium text-primary-text">
                    @{account.handle}
                  </span>
                  {account.score !== undefined && (
                    <span className="text-xs text-secondary-text">
                      {account.score.toFixed(1)}%
                    </span>
                  )}
                  {account.followers !== undefined && (
                    <span className="text-xs text-secondary-text">
                      {formatCompactNumber(account.followers)}
                    </span>
                  )}
                </div>
              ))
            )}

            <div className="p-2.5">
              <Button
                onClick={handleCtaClick}
                variant={isActive ? "default" : "secondary"}
                className={cn(
                  "h-10 w-full rounded-xl font-medium",
                  isActive &&
                    "bg-red text-inverse-text shadow-[var(--shadow-sm)] hover:bg-dark-red",
                  ctaClassName
                )}
              >
                {CtaIcon}
                {ctaLabel}
              </Button>
            </div>
          </div>
        ) : (
          <div
            className={cn(
              "flex min-h-[132px] flex-col items-stretch justify-center gap-3 rounded-xl border p-4",
              isActive
                ? "border-red/15 bg-red/[0.04] dark:border-white/[0.08]"
                : "border-subtle-border bg-secondary-bg/55 dark:border-white/[0.07]"
            )}
          >
            <p className="body-readable text-center text-xs text-secondary-text">
              {emptyStateRightText}
            </p>
            <Button
              onClick={handleCtaClick}
              variant={isActive ? "default" : "outline"}
              className={cn(
                "h-10 w-full rounded-xl font-medium",
                isActive
                  ? "bg-red text-inverse-text shadow-[var(--shadow-sm)] hover:bg-dark-red"
                  : "border-primary-border/70 text-primary-text hover:bg-secondary-bg dark:border-white/[0.09]",
                ctaClassName
              )}
            >
              {CtaIcon}
              {ctaLabel}
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}
