import { formatMegaEventName } from "@/features/audiences/audienceFilterConfig";
import { formatCommonFollowersFacetValue } from "@/features/competitors/common-followers-value-labels";
import type {
  DirectoryEventsResponse,
  EventsFilterOptionsResponse,
} from "@/features/directory/types";
import type {
  DirectoryAssistantCatalog,
  DirectoryAssistantFieldOption,
} from "./shared";

export type AssistantCommonFollowersFilterOptions = {
  tags?: string[];
  professions?: string[];
  profession?: string[];
  roles?: string[];
  role?: string[];
  companies?: string[];
  company?: string[];
  current_role_titles?: string[];
  current_companies?: string[];
  departments?: string[];
  department?: string[];
  projects?: string[];
  project?: string[];
  narratives?: string[];
  narrative?: string[];
  locations?: string[];
};

export const STATIC_ASSISTANT_CATALOG: DirectoryAssistantCatalog = {
  entity_type: [
    { value: "person", label: "Person" },
    { value: "organization", label: "Organization" },
  ],
  asset_class: [
    { value: "defi", label: "DeFi" },
    { value: "rwa", label: "RWA" },
    { value: "nft", label: "NFT" },
    { value: "perps", label: "Perps" },
    { value: "prediction_market", label: "Prediction Market" },
    { value: "degen_utility", label: "Degen Utility" },
    { value: "institutional", label: "Institutional" },
    { value: "degen_meme", label: "Degen Meme" },
    { value: "other", label: "Other" },
    { value: "unclassified", label: "Unclassified" },
  ],
  tge_status: [
    { value: "launched", label: "Launched" },
    { value: "not_launched", label: "Not Launched" },
  ],
};

const STATIC_ASSISTANT_FIELD_IDS = new Set(Object.keys(STATIC_ASSISTANT_CATALOG));

function toArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))].sort(
    (left, right) => left.localeCompare(right)
  );
}

function uniqueFieldOptions(
  options: DirectoryAssistantFieldOption[]
): DirectoryAssistantFieldOption[] {
  const deduped = new Map<string, DirectoryAssistantFieldOption>();

  for (const option of options) {
    const value = option.value.trim();
    if (!value) continue;

    const label = option.label.trim() || value;
    const key = value.toLowerCase();

    if (!deduped.has(key)) {
      deduped.set(key, { value, label });
    }
  }

  return [...deduped.values()].sort((left, right) =>
    left.label.localeCompare(right.label)
  );
}

export function withStaticAssistantCatalog(
  catalog: DirectoryAssistantCatalog | null | undefined
): DirectoryAssistantCatalog {
  const merged: DirectoryAssistantCatalog = {
    ...STATIC_ASSISTANT_CATALOG,
    ...(catalog ?? {}),
  };

  for (const [fieldId, options] of Object.entries(merged)) {
    merged[fieldId] = uniqueFieldOptions(options ?? []);
  }

  return merged;
}

function safeTrimmedString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function buildFacetOptions(values: string[]): DirectoryAssistantFieldOption[] {
  return uniqueFieldOptions(
    uniqueSorted(values).map((value) => ({
      value,
      label: formatCommonFollowersFacetValue(value),
    }))
  );
}

function buildLocationOptions(values: string[]): DirectoryAssistantFieldOption[] {
  return uniqueFieldOptions(
    uniqueSorted(values).map((value) => ({
      value,
      label: value,
    }))
  );
}

export function buildAssistantCatalog(
  commonFilters: AssistantCommonFollowersFilterOptions | null,
  eventFilters: EventsFilterOptionsResponse | null,
  allEvents: DirectoryEventsResponse | null
): DirectoryAssistantCatalog {
  const tags = buildFacetOptions([
    ...toArray(commonFilters?.tags),
    ...toArray(eventFilters?.tags),
  ]);
  const professions = buildFacetOptions([
    ...toArray(commonFilters?.professions),
    ...toArray(commonFilters?.profession),
    ...toArray(eventFilters?.professions),
  ]);
  const roles = buildFacetOptions([
    ...toArray(commonFilters?.roles),
    ...toArray(commonFilters?.role),
    ...toArray(commonFilters?.current_role_titles),
  ]);
  const companies = buildFacetOptions([
    ...toArray(commonFilters?.companies),
    ...toArray(commonFilters?.company),
    ...toArray(commonFilters?.current_companies),
  ]);
  const departments = buildFacetOptions([
    ...toArray(commonFilters?.departments),
    ...toArray(commonFilters?.department),
    ...toArray(eventFilters?.departments),
  ]);
  const projects = buildFacetOptions([
    ...toArray(commonFilters?.projects),
    ...toArray(commonFilters?.project),
  ]);
  const narratives = buildFacetOptions([
    ...toArray(commonFilters?.narratives),
    ...toArray(commonFilters?.narrative),
  ]);
  const locations = buildLocationOptions(toArray(commonFilters?.locations));
  const megaEvents = uniqueFieldOptions(
    (eventFilters?.mega_events ?? [])
      .map((item) => {
        const value = safeTrimmedString(item?.mega_event_calender_api_id);
        const megaEventName = safeTrimmedString(item?.mega_event);
        if (!value || !megaEventName) return null;
        return {
          value,
          label: formatMegaEventName(megaEventName),
        };
      })
      .filter((item): item is DirectoryAssistantFieldOption => Boolean(item))
  );
  const events = uniqueFieldOptions(
    Object.values(allEvents ?? {})
      .flatMap((eventGroup) => (Array.isArray(eventGroup) ? eventGroup : []))
      .map((item) => {
        const value = safeTrimmedString(item?.event_api_id);
        const label = safeTrimmedString(item?.event_name);
        if (!value || !label) return null;
        return { value, label };
      })
      .filter((item): item is DirectoryAssistantFieldOption => Boolean(item))
  );

  return withStaticAssistantCatalog({
    ...STATIC_ASSISTANT_CATALOG,
    tags,
    profession: professions,
    role: roles,
    company: companies,
    department: departments,
    project: projects,
    narrative: narratives,
    location: locations,
    mega_event: megaEvents,
    event: events,
  });
}

export function hasUsableAssistantCatalog(
  catalog: DirectoryAssistantCatalog | null | undefined
): boolean {
  if (!catalog) return false;

  return Object.entries(catalog).some(
    ([fieldId, options]) =>
      !STATIC_ASSISTANT_FIELD_IDS.has(fieldId) && (options?.length ?? 0) > 0
  );
}
