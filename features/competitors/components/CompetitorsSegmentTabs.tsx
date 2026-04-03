"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

interface CompetitorsSegmentTabsProps {
  active: "competitors" | "mutual_followers" | "common_followers";
  competitorsCount: number;
  mutualFollowersCount: number | null;
  mutualFollowersLoading?: boolean;
  commonFollowersCount?: number | null;
  commonFollowersLoading?: boolean;
}

export default function CompetitorsSegmentTabs({
  active,
  competitorsCount,
  mutualFollowersCount,
  mutualFollowersLoading = false,
  commonFollowersCount = null,
  commonFollowersLoading = false,
}: CompetitorsSegmentTabsProps) {
  const mutualCountLabel = mutualFollowersLoading
    ? "..."
    : (mutualFollowersCount ?? 0).toLocaleString();
  const commonFollowersCountLabel = commonFollowersLoading
    ? "..."
    : (commonFollowersCount ?? 0).toLocaleString();

  const tabBaseClass =
    "group inline-flex h-7 items-center gap-2 rounded-full border border-transparent px-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red/25";

  return (
    <div className="inline-flex h-8 items-center gap-0 overflow-visible rounded-full bg-secondary-bg p-0.5 text-sm shadow-[var(--table-chip-shadow)]">
      <Link
        href="/competitors/performance"
        className={cn(
          tabBaseClass,
          active === "competitors"
            ? "bg-primary-card text-red border-subtle-border shadow-[0_1px_6px_rgba(15,23,42,0.10)]"
            : "text-secondary-text hover:bg-tertiary-bg hover:text-primary-text"
        )}
        aria-current={active === "competitors" ? "page" : undefined}
      >
        <span>Competitors</span>
        <span
          className={cn(
            "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-medium transition-colors",
            active === "competitors"
              ? "bg-red text-white"
              : "bg-secondary-bg text-secondary-text group-hover:bg-primary-card group-hover:text-primary-text"
          )}
        >
          {competitorsCount.toLocaleString()}
        </span>
      </Link>

      {/* <Link
        href="/competitors/audience"
        className={cn(
          tabBaseClass,
          active === "mutual_followers"
            ? "bg-primary-card text-red border-subtle-border shadow-[0_1px_6px_rgba(15,23,42,0.10)]"
            : "text-secondary-text hover:bg-tertiary-bg hover:text-primary-text"
        )}
        aria-current={active === "mutual_followers" ? "page" : undefined}
      >
        <span>Mutual followers</span>
        <span
          className={cn(
            "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-medium transition-colors",
            active === "mutual_followers"
              ? "bg-red text-white"
              : "bg-secondary-bg text-secondary-text group-hover:bg-primary-card group-hover:text-primary-text"
          )}
        >
          {mutualCountLabel}
        </span>
      </Link> */}

      <Link
        href="/competitors/common-followers"
        className={cn(
          tabBaseClass,
          active === "common_followers"
            ? "bg-primary-card text-red border-subtle-border shadow-[0_1px_6px_rgba(15,23,42,0.10)]"
            : "text-secondary-text hover:bg-tertiary-bg hover:text-primary-text"
        )}
        aria-current={active === "common_followers" ? "page" : undefined}
      >
        <span>Common followers</span>
        <span
          className={cn(
            "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-medium transition-colors",
            active === "common_followers"
              ? "bg-red text-white"
              : "bg-secondary-bg text-secondary-text group-hover:bg-primary-card group-hover:text-primary-text"
          )}
        >
          {commonFollowersCountLabel}
        </span>
      </Link>
    </div>
  );
}
