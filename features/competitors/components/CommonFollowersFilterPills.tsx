"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import {
  AtSign,
  BarChart,
  Brain,
  Briefcase,
  Building2,
  Calendar,
  Check,
  Coins,
  Globe,
  HashIcon,
  Heart,
  Landmark,
  MapPin,
  Megaphone,
  MessageSquareIcon,
  Repeat2,
  Shield,
  Target,
  UserRoundPlusIcon,
  Users,
  UsersRound,
  X,
} from "@/components/icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Select,
  SelectChevronDown,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FilterSuggestionInput } from "@/components/ui/filter-suggestion-input";
import { useEventsFilterOptions } from "@/features/directory/api";
import {
  useCommonFollowersFilterOptions,
  type CommonFollowersFilters,
} from "@/features/competitors/api";
import {
  COMMON_FOLLOWERS_CATEGORICAL_FIELDS,
  COMMON_FOLLOWERS_NUMERIC_FIELDS,
  getFieldExcludeValues,
  getFieldIncludeMode,
  getFieldIncludeValues,
  sanitizeCommonFollowersFilters,
  withFieldFilters,
  withNumericRange,
  type CommonFollowersCategoricalFieldId,
  type CommonFollowersQueryFieldId,
  type CommonFollowersRuleOperator,
} from "@/features/competitors/common-followers-filters";
import { formatCommonFollowersFacetValue } from "@/features/competitors/common-followers-value-labels";
import { formatMegaEventName } from "@/features/audiences/audienceFilterConfig";
import { getNumericInputSuggestions } from "@/lib/filter-suggestions";
import { cn } from "@/lib/utils";
import { type FollowsAccount } from "./CommonFollowersTagFilter";
import { TabbedIncludeExcludeFilter } from "./TabbedIncludeExcludeFilter";

type FilterOption = {
  value: string;
  label: string;
  selectedLabel?: string;
};

export type CommonFollowersFilterPillsVariant = "common_followers" | "directory";

type ManagedFieldKind = "categorical" | "numeric";

type ManagedFilterPill = {
  fieldId: CommonFollowersQueryFieldId;
  label: string;
  icon: FilterIcon;
  kind: ManagedFieldKind;
  summary: string | null;
  active: boolean;
  isDefault: boolean;
};

type EditingFieldDraft = {
  fieldId: CommonFollowersQueryFieldId | null;
  operator: CommonFollowersRuleOperator | null;
  values: string[];
  includeValues: string[];
  excludeValues: string[];
  includeMode: "any" | "all";
  value: string;
  valueMax: string;
  /** Follows-field specific: carries handle + authorId for direct ID forwarding */
  followsIncludeAccounts: FollowsAccount[];
  followsExcludeAccounts: FollowsAccount[];
};

export type FilterPickerSection = {
  id: string;
  label: string;
  fieldIds: CommonFollowersQueryFieldId[];
};

type FilterIcon = ComponentType<{ className?: string }>;

function BinocularsIcon({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block bg-current", className)}
      style={{
        maskImage: "url(/icons/binoculars-fill.svg)",
        WebkitMaskImage: "url(/icons/binoculars-fill.svg)",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskPosition: "center",
        WebkitMaskPosition: "center",
        maskSize: "contain",
        WebkitMaskSize: "contain",
      }}
    />
  );
}

interface CommonFollowersFilterPillsProps {
  filters: CommonFollowersFilters;
  onFiltersChange: (filters: CommonFollowersFilters) => void;
  watchlistShortId?: string;
  editRequest?: { id: number; chipId?: string };
  followedAuthorOptions?: FilterOption[];
  tagOptions?: FilterOption[];
  addFilterLabel?: string;
  variant?: CommonFollowersFilterPillsVariant;
  defaultVisibleFieldIds?: CommonFollowersQueryFieldId[];
  filterPickerSections?: FilterPickerSection[];
  showVerifiedToggle?: boolean;
  showSmartToggle?: boolean;
  className?: string;
}

const QUICK_FILTER_TRIGGER_CLASS =
  "table-chip inline-flex h-8 max-w-full items-center rounded-full border bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)] transition-colors";

const ADD_FILTER_TRIGGER_CLASS =
  "table-chip inline-flex h-8 items-center gap-2 rounded-full border border-dashed border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-3 text-[13px] font-body font-medium text-red shadow-[var(--table-chip-shadow)] transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)] hover:text-red";

const INLINE_FILTER_EDITOR_POPOVER_CLASS =
  "dropdown-surface w-[560px] max-w-[calc(100vw-2rem)] rounded-[22px] border border-[var(--table-chip-border)] bg-[var(--primary-card)] p-4 text-primary-text shadow-[var(--shadow-md)]";
const INLINE_FILTER_EDITOR_CATEGORICAL_POPOVER_CLASS =
  "dropdown-surface w-[240px] max-w-[calc(100vw-2rem)] rounded-[22px] border border-[var(--table-chip-border)] bg-[var(--primary-card)] p-1.5 text-primary-text shadow-[var(--shadow-md)]";
const INLINE_FILTER_EDITOR_RULE_ROW_CLASS = "space-y-3";
const INLINE_FILTER_EDITOR_CONTROLS_ROW_CLASS =
  "flex min-w-0 flex-wrap items-start gap-2.5";
const INLINE_FILTER_EDITOR_FIELD_CLASS =
  "px-1 text-[13px] font-body font-medium leading-4 text-secondary-text";
const INLINE_FILTER_EDITOR_OPERATOR_PANEL_CLASS = "min-w-0 shrink-0";
const INLINE_FILTER_EDITOR_VALUE_PANEL_CLASS =
  "flex min-w-0 flex-1 flex-col items-stretch gap-2.5";
const INLINE_FILTER_EDITOR_TRIGGER_CLASS =
  "h-9 rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-3.5 text-[13px] font-body font-medium leading-4 text-primary-text shadow-[var(--table-chip-shadow)] hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]";
const INLINE_FILTER_EDITOR_OPERATOR_MENU_CLASS =
  "dropdown-surface w-[220px] max-w-[calc(100vw-4rem)] rounded-[18px] border border-[var(--table-chip-border)] p-1.5 text-primary-text shadow-[var(--shadow-md)]";
const INLINE_FILTER_EDITOR_MENU_ITEM_CLASS =
  "cursor-pointer rounded-[12px] px-3 py-2 text-[13px] font-body font-medium leading-4 text-primary-text focus:bg-[color-mix(in_srgb,var(--table-chip-bg)_80%,white_20%)]";
const INLINE_FILTER_EDITOR_INPUT_CLASS =
  "h-9 rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-3.5 text-[13px] font-body font-medium leading-4 text-primary-text shadow-[var(--table-chip-shadow)] placeholder:text-tertiary-text";
const INLINE_FILTER_EDITOR_ACTIONS_CLASS =
  "flex w-full items-center justify-end gap-2";
const INLINE_FILTER_EDITOR_SECONDARY_BUTTON_CLASS =
  "inline-flex h-9 items-center rounded-full border border-neutral-border px-4 text-[13px] font-body font-semibold leading-4 text-secondary-text transition-colors hover:bg-primary-bg hover:text-primary-text";
const INLINE_FILTER_EDITOR_PRIMARY_BUTTON_CLASS =
  "inline-flex h-9 items-center rounded-full bg-primary-text px-4 text-[13px] font-body font-semibold leading-4 text-primary-bg transition-opacity hover:opacity-90";
const INLINE_FILTER_EDITOR_OPERATOR_WIDTH_CLASS =
  "w-full min-w-[208px] sm:w-[220px]";
const INLINE_FILTER_EDITOR_VALUE_WIDTH_CLASS = "w-full sm:w-[188px]";
const INLINE_FILTER_EDITOR_RANGE_WIDTH_CLASS = "w-full sm:w-[264px]";

const SIMPLE_ENTITY_TYPE_OPTIONS = [
  { value: "all", label: "All accounts" },
  { value: "person", label: "Individuals only" },
  { value: "organization", label: "Organizations only" },
] as const;

const STATIC_OPTIONS_BY_FIELD_ID: Record<string, FilterOption[]> = {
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

const FILTER_ICON_BY_FIELD_ID: Partial<Record<CommonFollowersQueryFieldId, FilterIcon>> = {
  followed_author: BinocularsIcon,
  follows: AtSign,
  entity_type: Globe,
  tags: HashIcon,
  profession: UsersRound,
  role: Shield,
  company: Building2,
  location: MapPin,
  asset_class: Coins,
  department: Briefcase,
  project: Building2,
  narrative: MessageSquareIcon,
  tge_status: Coins,
  mega_event: Calendar,
  event: Calendar,
  authors_followed: Users,
  quality_score: Shield,
  score: Target,
  followers: UserRoundPlusIcon,
  smart_followers: Brain,
  average_views_7day: BarChart,
  average_views_30day: BarChart,
  total_tweets_30day: Megaphone,
  total_engagements_30day: BarChart,
  followings_count: UsersRound,
  influencers_count: Users,
  venture_capitals_count: Landmark,
  projects_count: Building2,
  total_likes_30day: Heart,
  total_retweets_30day: Repeat2,
  total_replies_30day: MessageSquareIcon,
};

const DEFAULT_VISIBLE_FIELD_IDS: Record<
  CommonFollowersFilterPillsVariant,
  CommonFollowersQueryFieldId[]
> = {
  common_followers: ["followed_author", "tags"],
  directory: ["entity_type", "followers", "narrative", "tags"],
};

const DEFAULT_VISIBLE_SUMMARIES: Partial<
  Record<CommonFollowersQueryFieldId, string>
> = {
  followed_author: "Any competitor",
  company: "All companies",
  entity_type: "All accounts",
  followers: "Any audience size",
  narrative: "All narratives",
  project: "All ecosystems",
  role: "Any role",
  tags: "All tags",
  tge_status: "Any TGE status",
};

const FILTER_PICKER_LABEL_OVERRIDES: Partial<Record<CommonFollowersQueryFieldId, string>> = {
  followed_author: "Competitor",
  entity_type: "Account Type",
  authors_followed: "Competitors Followed",
  average_views_30day: "Avg Views",
  total_engagements_30day: "Engagements",
  total_likes_30day: "Likes",
  total_replies_30day: "Replies",
  total_retweets_30day: "Reposts",
  total_tweets_30day: "Posts",
};

const DIRECTORY_FILTER_PICKER_SECTIONS: FilterPickerSection[] = [
  {
    id: "overview",
    label: "Overview",
    fieldIds: ["entity_type", "tags", "follows", "profession", "role", "company", "location"],
  },
  {
    id: "market",
    label: "Market",
    fieldIds: ["asset_class", "narrative", "department", "project", "tge_status", "mega_event"],
  },
  {
    id: "audience",
    label: "Audience",
    fieldIds: ["followers", "smart_followers", "authors_followed"],
  },
  {
    id: "performance",
    label: "Performance",
    fieldIds: [
      "average_views_30day",
      "total_engagements_30day",
      "total_tweets_30day",
      "quality_score",
      "score",
    ],
  },
  {
    id: "network",
    label: "Network",
    fieldIds: ["followings_count", "influencers_count", "venture_capitals_count", "projects_count"],
  },
];

const COMMON_FOLLOWERS_FILTER_PICKER_SECTIONS: FilterPickerSection[] = [
  {
    id: "overview",
    label: "Overview",
    fieldIds: ["followed_author", "tags", "follows", "profession", "role", "company", "location"],
  },
  {
    id: "market",
    label: "Market",
    fieldIds: ["asset_class", "narrative", "department", "project", "tge_status", "mega_event"],
  },
  {
    id: "audience",
    label: "Audience",
    fieldIds: ["followers", "smart_followers", "authors_followed"],
  },
  {
    id: "performance",
    label: "Performance",
    fieldIds: [
      "average_views_30day",
      "total_engagements_30day",
      "total_tweets_30day",
      "quality_score",
      "score",
    ],
  },
  {
    id: "network",
    label: "Network",
    fieldIds: [
      "followings_count",
      "influencers_count",
      "venture_capitals_count",
      "projects_count",
      "total_likes_30day",
      "total_retweets_30day",
      "total_replies_30day",
    ],
  },
];

const NUMERIC_PILL_OPERATORS: { value: CommonFollowersRuleOperator; label: string }[] = [
  { value: "gte", label: "Is more than" },
  { value: "lte", label: "Is less than" },
  { value: "between", label: "Is between" },
];

const EMPTY_EDITING_DRAFT: EditingFieldDraft = {
  fieldId: null,
  operator: null,
  values: [],
  includeValues: [],
  excludeValues: [],
  includeMode: "any",
  value: "",
  valueMax: "",
  followsIncludeAccounts: [],
  followsExcludeAccounts: [],
};

const CATEGORICAL_FIELD_BY_ID = new Map(
  COMMON_FOLLOWERS_CATEGORICAL_FIELDS.map((field) => [field.id, field] as const)
);
const NUMERIC_FIELD_BY_ID = new Map(
  COMMON_FOLLOWERS_NUMERIC_FIELDS.map((field) => [field.id, field] as const)
);
const NUMERIC_FIELD_IDS = new Set(COMMON_FOLLOWERS_NUMERIC_FIELDS.map((field) => field.id));

/**
 * Fields that are coming soon in CF/Competitors context only.
 * These work fine in Directory mode but are not yet supported in the CF pipe.
 */
const CF_ONLY_COMING_SOON_FIELD_IDS = new Set<string>(["mega_event", "event", "asset_class"]);

function toArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b)
  );
}

function parseCsv(value?: string): string[] {
  return (value ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

function getFieldIcon(fieldId: CommonFollowersQueryFieldId): FilterIcon {
  return FILTER_ICON_BY_FIELD_ID[fieldId] ?? Globe;
}

function getFieldKind(fieldId: CommonFollowersQueryFieldId): ManagedFieldKind | null {
  if (CATEGORICAL_FIELD_BY_ID.has(fieldId as CommonFollowersCategoricalFieldId)) {
    return "categorical";
  }
  if (NUMERIC_FIELD_IDS.has(fieldId)) {
    return "numeric";
  }
  return null;
}

function formatFilterOptionLabel(value: string, options: FilterOption[]): string {
  return (
    options.find((option) => option.value.toLowerCase() === value.toLowerCase())?.label ??
    (value.startsWith("@") ? value : formatCommonFollowersFacetValue(value))
  );
}

function summarizeFilterValues(values: string[], options: FilterOption[]): string {
  if (values.length === 0) return "";
  return values.map((value) => formatFilterOptionLabel(value, options)).join(", ");
}

function formatCategoricalSummary(
  fieldId: CommonFollowersCategoricalFieldId,
  filters: CommonFollowersFilters,
  optionsByFieldId: Record<string, FilterOption[]>
): string | null {
  const includeValues = getFieldIncludeValues(filters, fieldId);
  const excludeValues = getFieldExcludeValues(filters, fieldId);
  if (includeValues.length === 0 && excludeValues.length === 0) return null;

  const fieldOptions = optionsByFieldId[fieldId] ?? [];
  const field = COMMON_FOLLOWERS_CATEGORICAL_FIELDS.find((f) => f.id === fieldId);
  const hasExcludeSupport = Boolean(field?.excludeKey);
  const parts: string[] = [];

  if (includeValues.length > 0) {
    const valueStr = summarizeFilterValues(includeValues, fieldOptions);
    if (fieldId === "entity_type") {
      if (includeValues.length === 1 && includeValues[0] === "person") {
        return "Individuals only";
      }
      if (includeValues.length === 1 && includeValues[0] === "organization") {
        return "Organizations only";
      }
    }
    if (includeValues.length === 1 && !hasExcludeSupport && !field?.hasMatchMode) {
      parts.push(`is ${valueStr}`);
    } else if (field?.hasMatchMode && getFieldIncludeMode(filters, fieldId) === "all") {
      parts.push(`include all ${valueStr}`);
    } else {
      parts.push(`include ${valueStr}`);
    }
  }

  if (excludeValues.length > 0) {
    const valueStr = summarizeFilterValues(excludeValues, fieldOptions);
    parts.push(`exclude ${valueStr}`);
  }

  return parts.join(" • ");
}

function formatNumericValue(value: string): string {
  const numericValue = Number(value.replace(/,/g, ""));
  if (Number.isNaN(numericValue)) return value;
  return new Intl.NumberFormat("en-US").format(numericValue);
}

function formatNumericSummary(
  fieldId: string,
  filters: CommonFollowersFilters
): string | null {
  const descriptor = NUMERIC_FIELD_BY_ID.get(fieldId);
  if (!descriptor) return null;

  const min = (filters[descriptor.minKey] ?? "").trim();
  const max = (filters[descriptor.maxKey] ?? "").trim();
  if (!min && !max) return null;

  if (fieldId === "followers") {
    if (min && max) return `${formatNumericValue(min)} - ${formatNumericValue(max)} followers`;
    if (min) return `More than ${formatNumericValue(min)} followers`;
    return `Less than ${formatNumericValue(max)} followers`;
  }

  if (min && max) return `${formatNumericValue(min)} - ${formatNumericValue(max)}`;
  if (min) return `>= ${formatNumericValue(min)}`;
  return `<= ${formatNumericValue(max)}`;
}

function getDefaultSummary(fieldId: CommonFollowersQueryFieldId): string | null {
  return DEFAULT_VISIBLE_SUMMARIES[fieldId] ?? null;
}

function getFieldLabel(fieldId: CommonFollowersQueryFieldId): string {
  return FILTER_PICKER_LABEL_OVERRIDES[fieldId] ?? CATEGORICAL_FIELD_BY_ID.get(fieldId as CommonFollowersCategoricalFieldId)?.label ?? NUMERIC_FIELD_BY_ID.get(fieldId)?.label ?? formatCommonFollowersFacetValue(fieldId);
}

function getChipFieldId(chipId?: string): CommonFollowersQueryFieldId | null {
  if (!chipId) return null;

  if (chipId.startsWith("value|")) {
    const [, , fieldId] = chipId.split("|");
    return (fieldId as CommonFollowersQueryFieldId) || null;
  }

  if (chipId.startsWith("numeric|")) {
    const [, , fieldId] = chipId.split("|");
    return (fieldId as CommonFollowersQueryFieldId) || null;
  }

  return null;
}

function buildNextCategoricalFilters(
  prev: CommonFollowersFilters,
  fieldId: CommonFollowersCategoricalFieldId,
  operator: CommonFollowersRuleOperator,
  values: string[]
): CommonFollowersFilters {
  if (operator === "excludes_any") {
    return withFieldFilters(prev, fieldId, [], values, { includeMode: "any" });
  }

  if (operator === "includes_all") {
    return withFieldFilters(prev, fieldId, values, [], { includeMode: "all" });
  }

  return withFieldFilters(prev, fieldId, values, [], { includeMode: "any" });
}

export default function CommonFollowersFilterPills({
  filters,
  onFiltersChange,
  watchlistShortId,
  editRequest,
  followedAuthorOptions,
  tagOptions,
  addFilterLabel = "Add Filter",
  variant = "common_followers",
  defaultVisibleFieldIds,
  filterPickerSections,
  showVerifiedToggle = true,
  showSmartToggle = true,
  className,
}: CommonFollowersFilterPillsProps) {
  const filterOptionsQuery = useCommonFollowersFilterOptions(watchlistShortId ?? undefined);
  const eventsFilterOptionsQuery = useEventsFilterOptions();
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [editingFieldId, setEditingFieldId] = useState<CommonFollowersQueryFieldId | null>(null);
  const [editingFieldDraft, setEditingFieldDraft] = useState<EditingFieldDraft>(EMPTY_EDITING_DRAFT);
  const [extraVisibleFieldIds, setExtraVisibleFieldIds] = useState<CommonFollowersQueryFieldId[]>([]);
  const lastEditRequestId = useRef<number | null>(null);

  const optionsByFieldId = useMemo(() => {
    const filterOptionsData = filterOptionsQuery.data as Record<string, unknown> | undefined;

    const resolvedTagOptions =
      tagOptions ??
      uniqueSorted([
        ...toArray(filterOptionsData?.tags),
        ...toArray(eventsFilterOptionsQuery.data?.tags),
      ]).map((value) => ({
        value,
        label: formatCommonFollowersFacetValue(value),
      }));

    const resolvedFollowedAuthorOptions =
      followedAuthorOptions ??
      uniqueSorted(toArray(filterOptionsData?.watchlist_authors)).map((value) => {
        const normalized = value.replace(/^@/, "");
        return {
          value: normalized,
          label: `@${normalized}`,
        };
      });

    const professionOptions = uniqueSorted([
      ...toArray(filterOptionsData?.professions),
      ...toArray(filterOptionsData?.profession),
      ...toArray(eventsFilterOptionsQuery.data?.professions),
    ]).map((value) => ({ value, label: formatCommonFollowersFacetValue(value) }));

    const roleOptions = uniqueSorted([
      ...toArray(filterOptionsData?.roles),
      ...toArray(filterOptionsData?.role),
      ...toArray(filterOptionsData?.current_role_titles),
    ]).map((value) => ({ value, label: formatCommonFollowersFacetValue(value) }));

    const companyOptions = uniqueSorted([
      ...toArray(filterOptionsData?.companies),
      ...toArray(filterOptionsData?.company),
      ...toArray(filterOptionsData?.current_companies),
    ]).map((value) => ({ value, label: formatCommonFollowersFacetValue(value) }));

    const locationOptions = uniqueSorted(toArray(filterOptionsData?.locations)).map((value) => ({
      value,
      label: value,
    }));

    const departmentOptions = uniqueSorted([
      ...toArray(eventsFilterOptionsQuery.data?.departments),
      ...toArray(filterOptionsData?.departments),
      ...toArray(filterOptionsData?.department),
    ]).map((value) => ({ value, label: formatCommonFollowersFacetValue(value) }));

    const projectOptions = uniqueSorted([
      ...toArray(filterOptionsData?.projects),
      ...toArray(filterOptionsData?.project),
    ]).map((value) => ({ value, label: formatCommonFollowersFacetValue(value) }));

    const narrativeOptions = uniqueSorted([
      ...toArray(filterOptionsData?.narratives),
      ...toArray(filterOptionsData?.narrative),
    ]).map((value) => ({ value, label: formatCommonFollowersFacetValue(value) }));

    const megaEventOptions = (eventsFilterOptionsQuery.data?.mega_events ?? []).map((item) => ({
      value: item.mega_event_calender_api_id,
      label: formatMegaEventName(item.mega_event),
    }));

    return {
      ...STATIC_OPTIONS_BY_FIELD_ID,
      tags: resolvedTagOptions,
      followed_author: resolvedFollowedAuthorOptions,
      profession: professionOptions,
      role: roleOptions,
      company: companyOptions,
      location: locationOptions,
      department: departmentOptions,
      project: projectOptions,
      narrative: narrativeOptions,
      mega_event: megaEventOptions,
    } as Record<string, FilterOption[]>;
  }, [
    eventsFilterOptionsQuery.data?.departments,
    eventsFilterOptionsQuery.data?.mega_events,
    eventsFilterOptionsQuery.data?.professions,
    eventsFilterOptionsQuery.data?.tags,
    filterOptionsQuery.data,
    followedAuthorOptions,
    tagOptions,
  ]);

  const resolvedDefaultVisibleFieldIds =
    defaultVisibleFieldIds ?? DEFAULT_VISIBLE_FIELD_IDS[variant];
  const defaultVisibleFieldIdSet = useMemo(
    () => new Set(resolvedDefaultVisibleFieldIds),
    [resolvedDefaultVisibleFieldIds]
  );
  const pickerSections = useMemo(
    () =>
      (filterPickerSections ??
        (variant === "directory"
          ? DIRECTORY_FILTER_PICKER_SECTIONS
          : COMMON_FOLLOWERS_FILTER_PICKER_SECTIONS)
      ).map((section) => ({
        ...section,
        fields: section.fieldIds
          .map((fieldId) => {
            const kind = getFieldKind(fieldId);
            if (!kind) return null;
            const catField = CATEGORICAL_FIELD_BY_ID.get(fieldId as CommonFollowersCategoricalFieldId);
            const comingSoon =
              catField?.comingSoon === true ||
              (variant !== "directory" && CF_ONLY_COMING_SOON_FIELD_IDS.has(fieldId));
            return {
              fieldId,
              label: getFieldLabel(fieldId),
              kind,
              icon: getFieldIcon(fieldId),
              menuLabel: FILTER_PICKER_LABEL_OVERRIDES[fieldId] ?? getFieldLabel(fieldId),
              comingSoon,
            };
          })
          .filter(
            (
              field
            ): field is {
              fieldId: CommonFollowersQueryFieldId;
              label: string;
              kind: ManagedFieldKind;
              icon: FilterIcon;
              menuLabel: string;
              comingSoon: boolean;
            } => field !== null
          ),
      })),
    [filterPickerSections, variant]
  );

  const filterSummaryByFieldId = useMemo(() => {
    const summaryMap = new Map<CommonFollowersQueryFieldId, string>();

    for (const field of COMMON_FOLLOWERS_CATEGORICAL_FIELDS) {
      const summary = formatCategoricalSummary(field.id, filters, optionsByFieldId);
      if (summary) summaryMap.set(field.id, summary);
    }

    for (const field of COMMON_FOLLOWERS_NUMERIC_FIELDS) {
      const summary = formatNumericSummary(field.id, filters);
      if (summary) summaryMap.set(field.id as CommonFollowersQueryFieldId, summary);
    }

    return summaryMap;
  }, [filters, optionsByFieldId]);

  const activeExtraFieldIds = useMemo(
    () =>
      Array.from(filterSummaryByFieldId.keys()).filter(
        (fieldId) => !defaultVisibleFieldIdSet.has(fieldId)
      ),
    [defaultVisibleFieldIdSet, filterSummaryByFieldId]
  );

  const renderedPills = useMemo(() => {
    const visibleFieldIds = [
      ...resolvedDefaultVisibleFieldIds,
      ...extraVisibleFieldIds.filter((fieldId) => !defaultVisibleFieldIdSet.has(fieldId)),
      ...activeExtraFieldIds.filter(
        (fieldId) =>
          !defaultVisibleFieldIdSet.has(fieldId) && !extraVisibleFieldIds.includes(fieldId)
      ),
    ];

    return visibleFieldIds
      .map((fieldId) => {
        const kind = getFieldKind(fieldId);
        if (!kind) return null;

        return {
          fieldId,
          label: getFieldLabel(fieldId),
          icon: getFieldIcon(fieldId),
          kind,
          summary: filterSummaryByFieldId.get(fieldId) ?? null,
          active: filterSummaryByFieldId.has(fieldId),
          isDefault: defaultVisibleFieldIdSet.has(fieldId),
        } satisfies ManagedFilterPill;
      })
      .filter((pill): pill is ManagedFilterPill => pill !== null);
  }, [
    activeExtraFieldIds,
    defaultVisibleFieldIdSet,
    resolvedDefaultVisibleFieldIds,
    extraVisibleFieldIds,
    filterSummaryByFieldId,
  ]);

  const getCurrentFieldDraft = useCallback(
    (fieldId: CommonFollowersQueryFieldId): EditingFieldDraft => {
      if (CATEGORICAL_FIELD_BY_ID.has(fieldId as CommonFollowersCategoricalFieldId)) {
        const includeValues = getFieldIncludeValues(
          filters,
          fieldId as CommonFollowersCategoricalFieldId
        );
        const excludeValues = getFieldExcludeValues(
          filters,
          fieldId as CommonFollowersCategoricalFieldId
        );
        const includeMode = getFieldIncludeMode(filters, fieldId as CommonFollowersCategoricalFieldId);

        // For the follows field, also populate followsIncludeAccounts/followsExcludeAccounts
        // from existing filter state (handles only — authorIds aren't stored in URL)
        const followsIncludeAccounts =
          fieldId === "follows" ? includeValues.map((h) => ({ handle: h })) : [];
        const followsExcludeAccounts =
          fieldId === "follows" ? excludeValues.map((h) => ({ handle: h })) : [];

        return {
          fieldId,
          operator: includeValues.length > 0 ? "includes_any" : "excludes_any",
          values: [],
          includeValues,
          excludeValues,
          includeMode,
          value: "",
          valueMax: "",
          followsIncludeAccounts,
          followsExcludeAccounts,
        };
      }

      const numericField = NUMERIC_FIELD_BY_ID.get(fieldId);
      if (numericField) {
        const minVal = filters[numericField.minKey] ?? "";
        const maxVal = filters[numericField.maxKey] ?? "";
        const numericOperator: CommonFollowersRuleOperator =
          minVal && !maxVal ? "gte" : !minVal && maxVal ? "lte" : "between";
        return {
          fieldId,
          operator: numericOperator,
          values: [],
          includeValues: [],
          excludeValues: [],
          includeMode: "any",
          value: minVal,
          valueMax: maxVal,
          followsIncludeAccounts: [],
          followsExcludeAccounts: [],
        };
      }

      return EMPTY_EDITING_DRAFT;
    },
    [filters]
  );

  const openFieldEditor = useCallback(
    (fieldId: CommonFollowersQueryFieldId) => {
      if (!defaultVisibleFieldIdSet.has(fieldId)) {
        setExtraVisibleFieldIds((prev) => (prev.includes(fieldId) ? prev : [...prev, fieldId]));
      }
      setEditingFieldId(fieldId);
      setEditingFieldDraft(getCurrentFieldDraft(fieldId));
    },
    [defaultVisibleFieldIdSet, getCurrentFieldDraft]
  );

  const closeFieldEditor = useCallback(() => {
    setEditingFieldId(null);
    setEditingFieldDraft(EMPTY_EDITING_DRAFT);
  }, []);

  const clearFilterField = useCallback(
    (fieldId: CommonFollowersQueryFieldId) => {
      let next =
        CATEGORICAL_FIELD_BY_ID.has(fieldId as CommonFollowersCategoricalFieldId)
          ? buildNextCategoricalFilters(
              filters,
              fieldId as CommonFollowersCategoricalFieldId,
              "includes_any",
              []
            )
          : (() => {
              const descriptor = NUMERIC_FIELD_BY_ID.get(fieldId);
              if (!descriptor) return filters;
              return withNumericRange(filters, descriptor.minKey, descriptor.maxKey, "", "");
            })();

      // Also clear cached author IDs for the follows field
      if (fieldId === "follows") {
        next = { ...next, follows_author_ids: undefined, not_follows_author_ids: undefined };
      }

      onFiltersChange(sanitizeCommonFollowersFilters(next));

      if (!defaultVisibleFieldIdSet.has(fieldId)) {
        setExtraVisibleFieldIds((prev) => prev.filter((id) => id !== fieldId));
      }
      if (editingFieldId === fieldId) {
        closeFieldEditor();
      }
    },
    [closeFieldEditor, defaultVisibleFieldIdSet, editingFieldId, filters, onFiltersChange]
  );

  const handleSimpleEntityTypeSelect = useCallback(
    (value: (typeof SIMPLE_ENTITY_TYPE_OPTIONS)[number]["value"]) => {
      if (value === "all") {
        clearFilterField("entity_type");
        return;
      }

      onFiltersChange(
        sanitizeCommonFollowersFilters(
          buildNextCategoricalFilters(filters, "entity_type", "includes_any", [value])
        )
      );
      closeFieldEditor();
    },
    [clearFilterField, closeFieldEditor, filters, onFiltersChange]
  );

  const commitEditingField = useCallback(() => {
    if (!editingFieldId) return;

    if (CATEGORICAL_FIELD_BY_ID.has(editingFieldId as CommonFollowersCategoricalFieldId)) {
      // Follows field: write both handles (for display/URL) and author IDs (for fast querying)
      if (editingFieldId === "follows") {
        const includeAccounts = editingFieldDraft.followsIncludeAccounts;
        const excludeAccounts = editingFieldDraft.followsExcludeAccounts;
        const includeHandles = includeAccounts.map((a) => a.handle);
        const excludeHandles = excludeAccounts.map((a) => a.handle);
        const includeIds = includeAccounts.flatMap((a) => (a.authorId ? [a.authorId] : []));
        const excludeIds = excludeAccounts.flatMap((a) => (a.authorId ? [a.authorId] : []));
        onFiltersChange(
          sanitizeCommonFollowersFilters({
            ...filters,
            follows_handles: includeHandles.length > 0 ? includeHandles.join(",") : undefined,
            not_follows_handles: excludeHandles.length > 0 ? excludeHandles.join(",") : undefined,
            follows_author_ids: includeIds.length > 0 ? includeIds.join(",") : undefined,
            not_follows_author_ids: excludeIds.length > 0 ? excludeIds.join(",") : undefined,
          })
        );
        closeFieldEditor();
        return;
      }

      onFiltersChange(
        sanitizeCommonFollowersFilters(
          withFieldFilters(
            filters,
            editingFieldId as CommonFollowersCategoricalFieldId,
            editingFieldDraft.includeValues,
            editingFieldDraft.excludeValues,
            { includeMode: editingFieldDraft.includeMode }
          )
        )
      );
      closeFieldEditor();
      return;
    }

    const descriptor = NUMERIC_FIELD_BY_ID.get(editingFieldId);
    if (!descriptor) return;

    onFiltersChange(
      sanitizeCommonFollowersFilters(
        withNumericRange(
          filters,
          descriptor.minKey,
          descriptor.maxKey,
          editingFieldDraft.value,
          editingFieldDraft.valueMax
        )
      )
    );
    closeFieldEditor();
  }, [closeFieldEditor, editingFieldDraft, editingFieldId, filters, onFiltersChange]);

  const toggleBooleanFilter = useCallback(
    (key: "is_verified" | "is_smart_follower") => {
      const next = { ...filters };
      if (next[key]) {
        delete next[key];
      } else {
        next[key] = "1";
      }
      onFiltersChange(next);
    },
    [filters, onFiltersChange]
  );

  useEffect(() => {
    if (!editRequest || editRequest.id === lastEditRequestId.current) return;
    lastEditRequestId.current = editRequest.id;

    const fieldId = getChipFieldId(editRequest.chipId);
    if (!fieldId || !getFieldKind(fieldId)) return;
    openFieldEditor(fieldId);
  }, [editRequest, openFieldEditor]);

  const renderInlineFilterPopoverContent = (pill: ManagedFilterPill) => {
    const editorOpen = editingFieldId === pill.fieldId;
    const isSimpleEntityTypePill = pill.fieldId === "entity_type";
    const fieldOptions =
      pill.kind === "categorical" ? optionsByFieldId[pill.fieldId] ?? [] : [];
    const selectedEntityTypeValue = (() => {
      if (!isSimpleEntityTypePill) return "all";
      const values = parseCsv(filters.entityType);
      if (values.length === 1 && values[0] === "person") return "person";
      if (values.length === 1 && values[0] === "organization") return "organization";
      return "all";
    })();

    return (
      <PopoverContent
        align="start"
        sideOffset={8}
        className={
          isSimpleEntityTypePill
            ? "dropdown-surface w-[220px] rounded-[22px] border border-[var(--table-chip-border)] bg-[var(--primary-card)] p-1.5 text-primary-text shadow-[var(--shadow-md)]"
            : pill.kind === "categorical"
              ? INLINE_FILTER_EDITOR_CATEGORICAL_POPOVER_CLASS
              : INLINE_FILTER_EDITOR_POPOVER_CLASS
        }
      >
        {isSimpleEntityTypePill ? (
          <div className="space-y-1">
            {SIMPLE_ENTITY_TYPE_OPTIONS.map((option) => {
              const selected = selectedEntityTypeValue === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleSimpleEntityTypeSelect(option.value)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-[16px] px-3 py-2 text-left text-[13px] font-body font-medium leading-4 transition-colors",
                    selected
                      ? "bg-[color-mix(in_srgb,var(--table-chip-bg)_78%,white_22%)] text-primary-text"
                      : "text-secondary-text hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_80%,white_20%)] hover:text-primary-text"
                  )}
                >
                  <span>{option.label}</span>
                  {selected ? <Check className="h-3.5 w-3.5 text-primary-text" /> : null}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3">
            {pill.kind === "categorical" ? (
              (() => {
                const catField = COMMON_FOLLOWERS_CATEGORICAL_FIELDS.find(
                  (f) => f.id === pill.fieldId
                );
                const hasMatchMode = Boolean(catField?.hasMatchMode);
                const hasExclude = Boolean(catField?.excludeKey);
                return (
              <div className={INLINE_FILTER_EDITOR_RULE_ROW_CLASS}>
                <TabbedIncludeExcludeFilter
                  includeValues={editorOpen ? editingFieldDraft.includeValues : []}
                  excludeValues={editorOpen ? editingFieldDraft.excludeValues : []}
                  options={fieldOptions}
                  includeMode={editingFieldDraft.includeMode}
                  hasMatchMode={hasMatchMode}
                  hasExclude={hasExclude}
                  onIncludeChange={(values) =>
                    setEditingFieldDraft((prev) => ({ ...prev, includeValues: values }))
                  }
                  onExcludeChange={(values) =>
                    setEditingFieldDraft((prev) => ({ ...prev, excludeValues: values }))
                  }
                  onIncludeModeChange={(mode) =>
                    setEditingFieldDraft((prev) => ({ ...prev, includeMode: mode }))
                  }
                  onClear={() => clearFilterField(pill.fieldId)}
                  onApply={commitEditingField}
                  secondaryButtonClass={INLINE_FILTER_EDITOR_SECONDARY_BUTTON_CLASS}
                  primaryButtonClass={INLINE_FILTER_EDITOR_PRIMARY_BUTTON_CLASS}
                  actionsClass={INLINE_FILTER_EDITOR_ACTIONS_CLASS}
                  isFollowsField={pill.fieldId === "follows"}
                  followsIncludeAccounts={editorOpen ? editingFieldDraft.followsIncludeAccounts : []}
                  followsExcludeAccounts={editorOpen ? editingFieldDraft.followsExcludeAccounts : []}
                  onFollowsIncludeChange={(accounts) =>
                    setEditingFieldDraft((prev) => ({ ...prev, followsIncludeAccounts: accounts }))
                  }
                  onFollowsExcludeChange={(accounts) =>
                    setEditingFieldDraft((prev) => ({ ...prev, followsExcludeAccounts: accounts }))
                  }
                />
              </div>
                );
              })()
            ) : (
              <div className={INLINE_FILTER_EDITOR_RULE_ROW_CLASS}>
                <div className={INLINE_FILTER_EDITOR_FIELD_CLASS}>{pill.label}</div>
                <div className={INLINE_FILTER_EDITOR_CONTROLS_ROW_CLASS}>
                  <div className={INLINE_FILTER_EDITOR_OPERATOR_PANEL_CLASS}>
                    <Select
                      value={editingFieldDraft.operator ?? "between"}
                      onValueChange={(nextOp) =>
                        setEditingFieldDraft((prev) => ({
                          ...prev,
                          operator: nextOp as CommonFollowersRuleOperator,
                          value: nextOp === "lte" ? "" : prev.value || prev.valueMax,
                          valueMax: nextOp === "gte" ? "" : prev.valueMax || prev.value,
                        }))
                      }
                    >
                      <SelectTrigger
                        className={cn(
                          INLINE_FILTER_EDITOR_TRIGGER_CLASS,
                          INLINE_FILTER_EDITOR_OPERATOR_WIDTH_CLASS
                        )}
                      >
                        <SelectValue />
                        <SelectChevronDown />
                      </SelectTrigger>
                      <SelectContent className={INLINE_FILTER_EDITOR_OPERATOR_MENU_CLASS}>
                        {NUMERIC_PILL_OPERATORS.map((op) => (
                          <SelectItem
                            key={op.value}
                            value={op.value}
                            showCheckIcon={false}
                            className={INLINE_FILTER_EDITOR_MENU_ITEM_CLASS}
                          >
                            {op.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className={INLINE_FILTER_EDITOR_VALUE_PANEL_CLASS}>
                    {(editingFieldDraft.operator ?? "between") === "between" ? (
                      <div
                        className={cn(
                          "grid min-w-0 grid-cols-2 gap-3",
                          INLINE_FILTER_EDITOR_RANGE_WIDTH_CLASS
                        )}
                      >
                        <FilterSuggestionInput
                          value={editingFieldDraft.value}
                          onValueChange={(nextValue) =>
                            setEditingFieldDraft((prev) => ({ ...prev, value: nextValue }))
                          }
                          suggestions={getNumericInputSuggestions({
                            fieldId: pill.fieldId,
                            label: pill.label,
                          })}
                          placeholder="Min"
                          className={INLINE_FILTER_EDITOR_INPUT_CLASS}
                        />
                        <FilterSuggestionInput
                          value={editingFieldDraft.valueMax}
                          onValueChange={(nextValue) =>
                            setEditingFieldDraft((prev) => ({ ...prev, valueMax: nextValue }))
                          }
                          suggestions={getNumericInputSuggestions({
                            fieldId: pill.fieldId,
                            label: pill.label,
                          })}
                          placeholder="Max"
                          className={INLINE_FILTER_EDITOR_INPUT_CLASS}
                        />
                      </div>
                    ) : (
                      <FilterSuggestionInput
                        value={
                          (editingFieldDraft.operator ?? "between") === "lte"
                            ? editingFieldDraft.valueMax
                            : editingFieldDraft.value
                        }
                        onValueChange={(nextValue) =>
                          setEditingFieldDraft((prev) => ({
                            ...prev,
                            value: (prev.operator ?? "between") === "lte" ? prev.value : nextValue,
                            valueMax: (prev.operator ?? "between") === "lte" ? nextValue : prev.valueMax,
                          }))
                        }
                        suggestions={getNumericInputSuggestions({
                          fieldId: pill.fieldId,
                          label: pill.label,
                        })}
                        placeholder="Value"
                        className={cn(
                          INLINE_FILTER_EDITOR_INPUT_CLASS,
                          INLINE_FILTER_EDITOR_VALUE_WIDTH_CLASS
                        )}
                      />
                    )}
                    <div className={INLINE_FILTER_EDITOR_ACTIONS_CLASS}>
                      <button
                        type="button"
                        onClick={() => clearFilterField(pill.fieldId)}
                        className={INLINE_FILTER_EDITOR_SECONDARY_BUTTON_CLASS}
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={commitEditingField}
                        className={INLINE_FILTER_EDITOR_PRIMARY_BUTTON_CLASS}
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </PopoverContent>
    );
  };

  return (
    <div className={cn("flex flex-wrap items-center gap-2.5", className)}>
      {renderedPills.map((pill) => {
        const displaySummary = pill.summary ?? getDefaultSummary(pill.fieldId);
        const hideLabel = pill.isDefault;

        return (
          <div key={pill.fieldId} className="sm:flex-none">
            <div
              title={pill.label}
              className={cn(
                QUICK_FILTER_TRIGGER_CLASS,
                pill.active
                  ? "border-[var(--table-chip-border)] text-primary-text hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]"
                  : pill.isDefault
                    ? "border-[var(--table-chip-border)] text-secondary-text hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]"
                    : "border-dashed border-[var(--table-chip-border)] text-secondary-text hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_90%,var(--tertiary-bg)_10%)]"
              )}
            >
              <Popover
                open={editingFieldId === pill.fieldId}
                onOpenChange={(open) => {
                  if (open) {
                    openFieldEditor(pill.fieldId);
                  } else if (editingFieldId === pill.fieldId) {
                    closeFieldEditor();
                  }
                }}
              >
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-full min-w-0 items-center gap-2 px-3 text-left"
                    aria-label={`${pill.active ? "Edit" : "Add"} ${pill.label} filter`}
                  >
                    <pill.icon
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        pill.active ? "text-primary-text" : "text-tertiary-text"
                      )}
                    />
                    {!hideLabel ? (
                      <span
                        className={cn(
                          "shrink-0 text-[13px] font-body font-medium leading-4",
                          pill.active ? "text-primary-text" : "text-secondary-text"
                        )}
                      >
                        {pill.label}
                      </span>
                    ) : null}
                    {displaySummary ? (
                      <>
                        {!hideLabel ? (
                          <span className="h-4 w-px shrink-0 bg-[var(--table-chip-border)]" />
                        ) : null}
                        <span
                          className={cn(
                            "truncate text-[13px] font-body font-medium leading-4",
                            pill.active ? "text-primary-text" : "text-secondary-text"
                          )}
                        >
                          {displaySummary}
                        </span>
                      </>
                    ) : null}
                  </button>
                </PopoverTrigger>
                {renderInlineFilterPopoverContent(pill)}
              </Popover>

              {(pill.active || !pill.isDefault) && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    if (pill.active) {
                      clearFilterField(pill.fieldId);
                      return;
                    }
                    setExtraVisibleFieldIds((prev) =>
                      prev.filter((fieldId) => fieldId !== pill.fieldId)
                    );
                    if (editingFieldId === pill.fieldId) {
                      closeFieldEditor();
                    }
                  }}
                  className="mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-tertiary-text transition-colors hover:bg-tertiary-bg hover:text-primary-text"
                  aria-label={`${pill.active ? "Clear" : "Remove"} ${pill.label} filter`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        );
      })}

      {showVerifiedToggle && filters.is_verified ? (
        <div className="sm:flex-none">
          <div
            className={cn(
              QUICK_FILTER_TRIGGER_CLASS,
              "border-[var(--table-chip-border)] text-primary-text hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]"
            )}
          >
            <button
              type="button"
              className="inline-flex h-full min-w-0 items-center gap-2 px-3 text-left"
              onClick={() => toggleBooleanFilter("is_verified")}
            >
              <Check className="h-3.5 w-3.5 shrink-0 text-primary-text" />
              <span className="shrink-0 text-[13px] font-body font-medium leading-4 text-primary-text">
                Verified only
              </span>
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                toggleBooleanFilter("is_verified");
              }}
              className="mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-tertiary-text transition-colors hover:bg-tertiary-bg hover:text-primary-text"
              aria-label="Clear Verified filter"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : null}

      {showSmartToggle && filters.is_smart_follower ? (
        <div className="sm:flex-none">
          <div
            className={cn(
              QUICK_FILTER_TRIGGER_CLASS,
              "border-[var(--table-chip-border)] text-primary-text hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]"
            )}
          >
            <button
              type="button"
              className="inline-flex h-full min-w-0 items-center gap-2 px-3 text-left"
              onClick={() => toggleBooleanFilter("is_smart_follower")}
            >
              <Brain className="h-3.5 w-3.5 shrink-0 text-primary-text" />
              <span className="shrink-0 text-[13px] font-body font-medium leading-4 text-primary-text">
                Smart only
              </span>
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                toggleBooleanFilter("is_smart_follower");
              }}
              className="mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-tertiary-text transition-colors hover:bg-tertiary-bg hover:text-primary-text"
              aria-label="Clear Smart Follower filter"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : null}

      <div className="sm:flex-none">
        <Popover open={filterMenuOpen} onOpenChange={setFilterMenuOpen}>
          <PopoverTrigger asChild>
            <button type="button" className={ADD_FILTER_TRIGGER_CLASS}>
              <span className="text-base leading-none">+</span>
              <span>{addFilterLabel}</span>
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            sideOffset={8}
            className="dropdown-surface w-[380px] rounded-[24px] border border-[var(--table-chip-border)] p-0 text-primary-text shadow-[var(--shadow-md)]"
          >
            <Command className="rounded-[24px] bg-[var(--primary-card)] text-primary-text">
              <CommandInput
                placeholder="Filter by ..."
                className="h-10 text-sm placeholder:text-tertiary-text"
              />
              <CommandList className="max-h-[360px] py-1">
                <CommandEmpty>No filters found.</CommandEmpty>
                {showVerifiedToggle || showSmartToggle ? (
                  <div className="px-4 pb-2 pt-3">
                    <div className="flex items-center gap-2">
                      {showVerifiedToggle ? (
                        <button
                          type="button"
                          onClick={() => toggleBooleanFilter("is_verified")}
                          aria-pressed={Boolean(filters.is_verified)}
                          className={cn(
                            "inline-flex h-9 items-center justify-center rounded-full border px-4 text-[13px] font-body font-medium leading-4 transition-colors",
                            filters.is_verified
                              ? "border-primary-text bg-primary-text text-primary-bg"
                              : "border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] text-secondary-text hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,white_14%)]"
                          )}
                        >
                          Verified only
                        </button>
                      ) : null}
                      {showSmartToggle ? (
                        <button
                          type="button"
                          onClick={() => toggleBooleanFilter("is_smart_follower")}
                          aria-pressed={Boolean(filters.is_smart_follower)}
                          className={cn(
                            "inline-flex h-9 items-center justify-center rounded-full border px-4 text-[13px] font-body font-medium leading-4 transition-colors",
                            filters.is_smart_follower
                              ? "border-primary-text bg-primary-text text-primary-bg"
                              : "border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] text-secondary-text hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,white_14%)]"
                          )}
                        >
                          Smart only
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {pickerSections.map((section, index) => (
                  <div key={section.id}>
                    {index > 0 ? (
                      <div className="mx-4 my-1.5 h-px bg-neutral-border/70" />
                    ) : null}
                    <CommandGroup className="px-2 py-1">
                      {section.fields.map((field) => (
                        <CommandItem
                          key={field.fieldId}
                          onSelect={() => {
                            if (field.comingSoon) return;
                            setFilterMenuOpen(false);
                            openFieldEditor(field.fieldId);
                          }}
                          className={cn(
                            "rounded-[16px] px-3 py-2 text-sm font-medium",
                            field.comingSoon
                              ? "cursor-default opacity-50"
                              : "cursor-pointer text-primary-text hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_80%,white_20%)] focus:bg-[color-mix(in_srgb,var(--table-chip-bg)_80%,white_20%)]"
                          )}
                        >
                          <span className="flex items-center gap-2.5">
                            <field.icon className="h-4 w-4 shrink-0 text-tertiary-text" />
                            <span className={field.comingSoon ? "text-tertiary-text" : ""}>{field.menuLabel}</span>
                            {field.comingSoon ? (
                              <span className="ml-auto rounded px-1 py-px text-[10px] font-medium bg-subtle-bg text-tertiary-text">
                                Soon
                              </span>
                            ) : null}
                          </span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </div>
                ))}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
