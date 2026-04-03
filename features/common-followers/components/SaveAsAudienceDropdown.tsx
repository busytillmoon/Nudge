"use client";

import React from "react";
import { SaveAudienceAction } from "@/features/audiences/components/SaveAudienceAction";
import type { AudienceFilterConfig } from "@/features/audiences/types";
import type { CommonFollowersFilters } from "@/features/competitors/api";

interface SaveAsAudienceDropdownProps {
  watchlistName: string;
  activeFilters: CommonFollowersFilters;
  watchlistShortId: string;
  filteredCount?: number | null;
  trigger?: React.ReactNode;
  dropdownAlign?: "start" | "center" | "end";
}

function buildFilterConfig(
  activeFilters: CommonFollowersFilters,
  watchlistShortId: string
): AudienceFilterConfig {
  const config: AudienceFilterConfig = {
    source: "common_followers",
    watchlist_short_id: watchlistShortId,
  };

  Object.entries(activeFilters).forEach(([field, value]) => {
    if (typeof value !== "string") return;
    const normalized = value.trim();
    if (!normalized) return;
    (config as Record<string, string | undefined>)[field] = normalized;
  });

  return config;
}

export function SaveAsAudienceDropdown({
  watchlistName,
  activeFilters,
  watchlistShortId,
  filteredCount,
  trigger,
  dropdownAlign,
}: SaveAsAudienceDropdownProps) {
  return (
    <SaveAudienceAction
      defaultName={watchlistName}
      filterConfig={buildFilterConfig(activeFilters, watchlistShortId)}
      filteredCount={filteredCount}
      trigger={trigger}
      dropdownAlign={dropdownAlign}
    />
  );
}
