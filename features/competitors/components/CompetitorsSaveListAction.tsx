"use client";

import { SaveAudienceAction } from "@/features/audiences/components/SaveAudienceAction";
import type { AudienceFilterConfig } from "@/features/audiences/types";
import { cn } from "@/lib/utils";

interface CompetitorsSaveListActionProps {
  watchlistShortId: string;
  source: "common_audience" | "common_fans";
}

function buildFilterConfig(
  watchlistShortId: string,
  source: "common_audience" | "common_fans"
): AudienceFilterConfig {
  return {
    source: source === "common_audience" ? "common_followers" : "common_fans",
    watchlist_short_id: watchlistShortId,
  };
}

function getDefaultName(source: "common_audience" | "common_fans") {
  return source === "common_audience"
    ? "Competitors Common Audience"
    : "Competitors Common Fans";
}

export default function CompetitorsSaveListAction({
  watchlistShortId,
  source,
}: CompetitorsSaveListActionProps) {
  return (
    <SaveAudienceAction
      defaultName={getDefaultName(source)}
      filterConfig={buildFilterConfig(watchlistShortId, source)}
      dropdownAlign="center"
      trigger={
        <button
          type="button"
          className={cn(
            "inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] text-secondary-text shadow-[var(--table-chip-shadow)] transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)] hover:text-primary-text"
          )}
          aria-label="Save list"
        >
          <span
            aria-hidden="true"
            className="h-4 w-4 bg-current"
            style={{
              maskImage: "url(/icons/square-and-arrow-down-fill.svg)",
              WebkitMaskImage: "url(/icons/square-and-arrow-down-fill.svg)",
              maskRepeat: "no-repeat",
              WebkitMaskRepeat: "no-repeat",
              maskPosition: "center",
              WebkitMaskPosition: "center",
              maskSize: "16px 16px",
              WebkitMaskSize: "16px 16px",
            }}
          />
        </button>
      }
    />
  );
}
