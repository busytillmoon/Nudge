"use client";

import { useState, useEffect, useCallback } from "react";
import type * as Ttable from "@tanstack/react-table";
import {
  filterConfigToColumnFilters,
  FILTER_SYNC_MAPPINGS,
  type FilterSyncMapping,
} from "../config/filterSyncConfig";

/** Hook to sync table column filters with filter modal (config-driven). */
export function useDirectoryTableFilterSync<TData>({
  filterConfig,
  onColumnFilterParamsChange,
  validColumnIds,
  mappedFilterState,
}: {
  filterConfig: Record<string, string | undefined> | null | undefined;
  onColumnFilterParamsChange?: (params: Record<string, string>) => void;
  validColumnIds: Set<string>;
  mappedFilterState: (filters: Ttable.ColumnFiltersState) => Record<string, string> | undefined;
}) {
  const [filter, setFilter] = useState<Ttable.ColumnFiltersState>([]);

  const filterConfigSig = filterConfig
    ? JSON.stringify(
        Object.fromEntries(
          Object.entries(filterConfig).filter(([k]) =>
            FILTER_SYNC_MAPPINGS.some(
              (m: FilterSyncMapping) => m.gteKey === k || m.lteKey === k || m.key === k
            )
          )
        )
      )
    : "";

  useEffect(() => {
    const fromConfig = filterConfig
      ? filterConfigToColumnFilters(filterConfig, validColumnIds)
      : [];
    setFilter((prev) => {
      const kept = prev.filter((f) => !validColumnIds.has(f.id));
      return [...kept, ...fromConfig];
    });
  }, [filterConfigSig, validColumnIds]);

  const handleColumnFiltersChange = useCallback(
    (updater: Ttable.Updater<Ttable.ColumnFiltersState>) => {
      setFilter((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        const params = mappedFilterState(next) ?? {};
        if (onColumnFilterParamsChange) {
          onColumnFilterParamsChange(params);
        }
        return next;
      });
    },
    [mappedFilterState, onColumnFilterParamsChange]
  );

  return { filter, setFilter, handleColumnFiltersChange };
}
