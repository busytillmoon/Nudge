import { useMemo } from "react";
import { useEventsFilterOptions } from "@/features/directory/api";
import type { FilterTypeDef } from "@/features/filter-builder";
import { buildAudienceFilterTypes } from "./audienceFilterConfig";

/** Returns audience filter types with Mega Event options from x-alpha filter-options API */
export function useAudienceFilterTypes(): FilterTypeDef[] {
  const { data: filterOptions } = useEventsFilterOptions();
  return useMemo(
    () => buildAudienceFilterTypes(filterOptions ?? null),
    [filterOptions]
  );
}
