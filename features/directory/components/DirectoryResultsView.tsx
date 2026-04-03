"use client";

import {
  Fragment,
  useState,
  useMemo,
  useCallback,
  useEffect,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { useSearchParams } from "next/navigation";
import DirectoryFilterBar from "./DirectoryFilterBar";
import DirectoryTable from "./DirectoryTable";
import { useEventsFilterOptions } from "../api";
import { getColumnFilterApiKeys } from "../config/filterSyncConfig";
import type { DirectoryFilterParams } from "../types";
import type { AudienceFilterConfig } from "@/features/audiences/types";
import type * as Ttable from "@tanstack/react-table";
import type { DirectoryProfile } from "../types";
import { PageHeader } from "@/components/ui/page-header";
import {
  PageBody,
  PageSection,
  PageTableArea,
  PageViewport,
} from "@/components/ui/page-shell";
import { TableSummaryMetric } from "@/components/ui/table-summary-metric";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
import {
  AtSign,
  BadgeCheckIcon,
  BarChart,
  Brain,
  Briefcase,
  Building2,
  Check,
  Coins,
  Calendar,
  X,
  Globe,
  Heart,
  Landmark,
  MapPin,
  Megaphone,
  UserRoundPlusIcon,
  MessageSquareIcon,
  HashIcon,
  Repeat2,
  Shield,
  Target,
  UserCheck,
  Users,
  UsersRound,
} from "@/components/icons";
import {
  MultiValueSelector,
  FollowsAccountSearch,
  type FollowsAccount,
} from "@/features/competitors/components/CommonFollowersTagFilter";
import { TabbedIncludeExcludeFilter } from "@/features/competitors/components/TabbedIncludeExcludeFilter";
import {
  rulesToQuery,
  type FilterConditionNode,
  type FilterQuery,
  type FilterQueryNode,
  type FilterRule,
  type FilterTypeDef,
  type LogicalJoin,
  type OperatorOption,
} from "@/features/filter-builder";
import {
  useCommonFollowersFilterOptions,
  type CommonFollowersFilters,
} from "@/features/competitors/api";
import {
  buildCommonFollowersFilterChips,
  commonFollowersRulesFromFilters,
  countActiveCommonFollowersFilters,
  getFieldExcludeValues,
  getFieldIncludeValues,
  getIncludeMode,
  removeCommonFollowersFilterChip,
  sanitizeCommonFollowersFilters,
  withNumericRange,
  withFieldFilters,
  type CommonFollowersCategoricalFieldId,
  type CommonFollowersNumericFilterKey,
  type CommonFollowersRuleOperator,
  type CommonFollowersQueryFieldId,
} from "@/features/competitors/common-followers-filters";
import { formatCommonFollowersFacetValue } from "@/features/competitors/common-followers-value-labels";
import { formatMegaEventName } from "@/features/audiences/audienceFilterConfig";
import { cn } from "@/lib/utils";
import {
  getNumericInputSuggestions,
  getTextInputSuggestions,
} from "@/lib/filter-suggestions";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { convertToNumber } from "@/lib/helper";
import {
  FIELD_REGISTRY,
  FIELD_BY_ID as QE_FIELD_BY_ID,
  getFieldsForAccountType,
  isFieldAvailable,
  type AccountType,
  type FilterOperator,
} from "../query-engine";
import { parseDirectoryFiltersFromSearchParams } from "../assistant/shared";

type FieldOption = {
  value: string;
  label: string;
};

type VisibleDirectoryFilterFieldId = "entity_type" | "followers" | "narrative" | "tags";

type DirectoryFilterFieldIcon = typeof Globe;

type VisibleDirectoryFilterField = {
  fieldId: VisibleDirectoryFilterFieldId;
  label: string;
  icon: DirectoryFilterFieldIcon;
};

type RenderedFilterPill = {
  fieldId: CommonFollowersQueryFieldId;
  label: string;
  icon: DirectoryFilterFieldIcon | null;
  summary: string | null;
  active: boolean;
  isDefault: boolean;
  kind: "categorical" | "numeric" | "text";
};

type NaturalLanguageParseResult = {
  filters: CommonFollowersFilters;
  matchedCount: number;
};

type AppliedLogicConditionDisplay = {
  id: string;
  type: "condition";
  joinWithPrev: LogicalJoin;
  fieldId: CommonFollowersQueryFieldId;
  label: string;
  summary: string;
};

type AppliedLogicGroupDisplay = {
  id: string;
  type: "group";
  joinWithPrev: LogicalJoin;
  children: AppliedLogicDisplayNode[];
};

type AppliedLogicDisplayNode =
  | AppliedLogicConditionDisplay
  | AppliedLogicGroupDisplay;

type NumericFieldAlias = {
  fieldId: string;
  aliases: string[];
};

const SEARCH_CATEGORIES = [
  { id: "all", label: "Name & Bio" },
  { id: "name", label: "Name" },
  { id: "bio", label: "Bio" },
] as const;

const APPLIED_LOGIC_JOIN_TONES: Record<LogicalJoin, string> = {
  and: "border-emerald-200 bg-emerald-50 text-emerald-700",
  or: "border-orange-200 bg-orange-50 text-orange-700",
};

const APPLIED_LOGIC_GROUP_SURFACES = [
  "border-subtle-border/75 bg-[color-mix(in_srgb,var(--table-chip-bg)_72%,white_28%)]",
  "border-subtle-border/80 bg-[color-mix(in_srgb,var(--table-chip-bg)_58%,white_42%)]",
  "border-subtle-border/85 bg-[color-mix(in_srgb,var(--table-chip-bg)_44%,white_56%)]",
] as const;

const APPLIED_LOGIC_NUMBER_FORMATTER = new Intl.NumberFormat("en-US");

const DIRECTORY_FILTER_FIELD_ICON_BY_ID: Partial<
  Record<CommonFollowersQueryFieldId, DirectoryFilterFieldIcon>
> = {
  entity_type: Globe,
  tags: HashIcon,
  followed_author: AtSign,
  follows: AtSign,
  profession: UsersRound,
  role: BadgeCheckIcon,
  company: Building2,
  location: MapPin,
  asset_class: Coins,
  department: Briefcase,
  project: Globe,
  narrative: MessageSquareIcon,
  tge_status: Target,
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
  handle: AtSign,
  name: UserCheck,
  is_verified: BadgeCheckIcon,
  is_smart_follower: Brain,
};

const NATURAL_NUMERIC_FIELD_ALIASES: NumericFieldAlias[] = [
  { fieldId: "quality_score", aliases: ["quality score", "quality"] },
  { fieldId: "smart_followers", aliases: ["smart followers", "smart follower"] },
  { fieldId: "followers", aliases: ["followers", "follower count"] },
  { fieldId: "score", aliases: ["dope score", "score"] },
  { fieldId: "average_views_7day", aliases: ["avg views 7d", "average views 7d", "views 7d"] },
  { fieldId: "average_views_30day", aliases: ["avg views 30d", "average views 30d", "views 30d"] },
  { fieldId: "total_tweets_30day", aliases: ["tweets 30d", "total tweets 30d", "tweets"] },
  { fieldId: "total_engagements_30day", aliases: ["engagements 30d", "total engagements 30d", "engagements"] },
  { fieldId: "followings_count", aliases: ["following", "followings"] },
  { fieldId: "influencers_count", aliases: ["influencers count", "influencers"] },
  { fieldId: "venture_capitals_count", aliases: ["vc count", "venture capitals", "venture capital count"] },
  { fieldId: "projects_count", aliases: ["projects count", "projects"] },
  { fieldId: "total_likes_30day", aliases: ["likes 30d", "likes"] },
  { fieldId: "total_retweets_30day", aliases: ["retweets 30d", "retweets"] },
  { fieldId: "total_replies_30day", aliases: ["replies 30d", "replies"] },
];

const TAG_SYNONYMS: Record<string, string> = {
  vc: "vc",
  vcs: "vc",
  investor: "vc",
  investors: "vc",
  trader: "traders",
  traders: "traders",
  kol: "kol",
  kols: "kol",
  "project member": "project_member",
  "project members": "project_member",
  "alpha hunter": "alpha_hunter",
  "alpha hunters": "alpha_hunter",
  "news outlet": "news_outlet",
};

const ENTITY_TYPE_SYNONYMS: Record<string, string> = {
  person: "person",
  people: "person",
  individual: "person",
  creator: "person",
  creators: "person",
  organization: "organization",
  organizations: "organization",
  org: "organization",
  orgs: "organization",
  company: "organization",
  companies: "organization",
  project: "organization",
  projects: "organization",
};

const TGE_STATUS_SYNONYMS: Record<string, string> = {
  launched: "launched",
  live: "launched",
  "token launched": "launched",
  "not launched": "not_launched",
  unlaunched: "not_launched",
  "pre tge": "not_launched",
  "pre-tge": "not_launched",
};

function normalizeNaturalText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[_/.-]+/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hasWholePhrase(queryNormalized: string, phrase: string): boolean {
  const needle = normalizeNaturalText(phrase);
  if (!needle) return false;
  return ` ${queryNormalized} `.includes(` ${needle} `);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseNaturalNumberToken(rawValue: string): string | undefined {
  const cleaned = rawValue.replace(/,/g, "").replace(/%/g, "").replace(/\s+/g, "").toUpperCase();
  if (!cleaned) return undefined;
  const parsed = convertToNumber(cleaned);
  if (!Number.isFinite(parsed)) return undefined;
  return String(parsed);
}

function matchOptionValuesByPhrase(queryNormalized: string, options: FieldOption[]): string[] {
  const matched = new Set<string>();
  for (const option of options) {
    const byValue = normalizeNaturalText(option.value);
    const byLabel = normalizeNaturalText(option.label);
    if (byValue && hasWholePhrase(queryNormalized, byValue)) matched.add(option.value);
    if (byLabel && hasWholePhrase(queryNormalized, byLabel)) matched.add(option.value);
  }
  return Array.from(matched);
}

function resolveOptionValue(options: FieldOption[], expectedValue: string): string | undefined {
  const directMatch = options.find(
    (option) => option.value.toLowerCase() === expectedValue.toLowerCase()
  );
  if (directMatch) return directMatch.value;
  const normalizedExpected = normalizeNaturalText(expectedValue);
  const fuzzyMatch = options.find(
    (option) =>
      normalizeNaturalText(option.value) === normalizedExpected ||
      normalizeNaturalText(option.label) === normalizedExpected
  );
  return fuzzyMatch?.value;
}

function extractNumericRangeForAliases(
  queryRaw: string,
  aliases: string[]
): { min?: string; max?: string } | null {
  const numberPattern = "([0-9][0-9,]*(?:\\.[0-9]+)?\\s*[kmbt]?%?)";
  const greaterTerms =
    "(?:>=|>|at\\s+least|minimum(?:\\s+of)?|min(?:imum)?|more\\s+than|over|above|greater\\s+than)";
  const lessTerms =
    "(?:<=|<|at\\s+most|maximum(?:\\s+of)?|max(?:imum)?|less\\s+than|under|below)";

  for (const alias of aliases) {
    const aliasPattern = escapeRegExp(alias).replace(/\s+/g, "\\s+");

    const betweenBefore = new RegExp(
      `${aliasPattern}[^\\d]{0,28}(?:between|from)\\s*${numberPattern}\\s*(?:and|to)\\s*${numberPattern}`,
      "i"
    );
    const betweenAfter = new RegExp(
      `(?:between|from)\\s*${numberPattern}\\s*(?:and|to)\\s*${numberPattern}[^a-z0-9]{0,16}${aliasPattern}`,
      "i"
    );
    const equalsBefore = new RegExp(
      `${aliasPattern}[^\\d]{0,20}(?:=|equals?|exactly)\\s*${numberPattern}`,
      "i"
    );
    const equalsAfter = new RegExp(
      `(?:=|equals?|exactly)\\s*${numberPattern}[^a-z0-9]{0,16}${aliasPattern}`,
      "i"
    );
    const gteBefore = new RegExp(`${aliasPattern}[^\\d]{0,20}${greaterTerms}\\s*${numberPattern}`, "i");
    const gteAfter = new RegExp(`${greaterTerms}\\s*${numberPattern}[^a-z0-9]{0,16}${aliasPattern}`, "i");
    const lteBefore = new RegExp(`${aliasPattern}[^\\d]{0,20}${lessTerms}\\s*${numberPattern}`, "i");
    const lteAfter = new RegExp(`${lessTerms}\\s*${numberPattern}[^a-z0-9]{0,16}${aliasPattern}`, "i");

    const betweenMatch = queryRaw.match(betweenBefore) ?? queryRaw.match(betweenAfter);
    if (betweenMatch) {
      const min = parseNaturalNumberToken(betweenMatch[1]);
      const max = parseNaturalNumberToken(betweenMatch[2]);
      if (min || max) return { min, max };
    }

    const equalsMatch = queryRaw.match(equalsBefore) ?? queryRaw.match(equalsAfter);
    if (equalsMatch) {
      const value = parseNaturalNumberToken(equalsMatch[1]);
      if (value) return { min: value, max: value };
    }

    const gteMatch = queryRaw.match(gteBefore) ?? queryRaw.match(gteAfter);
    const lteMatch = queryRaw.match(lteBefore) ?? queryRaw.match(lteAfter);
    const min = gteMatch ? parseNaturalNumberToken(gteMatch[1]) : undefined;
    const max = lteMatch ? parseNaturalNumberToken(lteMatch[1]) : undefined;
    if (min || max) return { min, max };
  }

  return null;
}

function parseNaturalLanguageFilters(
  rawInput: string,
  optionsByFieldId: Record<string, FieldOption[]>
): NaturalLanguageParseResult {
  const queryRaw = rawInput.trim().toLowerCase();
  const queryNormalized = normalizeNaturalText(rawInput);
  if (!queryNormalized) return { filters: {}, matchedCount: 0 };

  const parsed: CommonFollowersFilters = {};

  const mergeCsv = (existing: string | undefined, incoming: string[]): string | undefined => {
    const values = [...new Set([...(existing?.split(",").map((item) => item.trim()).filter(Boolean) ?? []), ...incoming])];
    return values.length ? values.join(",") : undefined;
  };

  const addCategoricalField = (fieldId: string, values: string[]) => {
    if (!values.length) return;
    const descriptor = QE_FIELD_BY_ID[fieldId];
    if (!descriptor?.apiIncludeKey) return;
    const key = descriptor.apiIncludeKey as keyof CommonFollowersFilters;
    parsed[key] = mergeCsv(parsed[key], values);
  };

  const handleMention = rawInput.match(/@([a-zA-Z0-9_]{2,})/);
  if (handleMention?.[1]) {
    parsed.handleSearchKey = handleMention[1];
  }

  const tagsOptions = optionsByFieldId.tags ?? [];
  const tagValues = new Set(matchOptionValuesByPhrase(queryNormalized, tagsOptions));
  for (const [phrase, canonical] of Object.entries(TAG_SYNONYMS)) {
    if (!hasWholePhrase(queryNormalized, phrase)) continue;
    const resolved = resolveOptionValue(tagsOptions, canonical) ?? canonical;
    tagValues.add(resolved);
  }
  addCategoricalField("tags", Array.from(tagValues));

  const entityTypeOptions = optionsByFieldId.entity_type ?? [];
  const entityTypeValues = new Set(matchOptionValuesByPhrase(queryNormalized, entityTypeOptions));
  for (const [phrase, canonical] of Object.entries(ENTITY_TYPE_SYNONYMS)) {
    if (!hasWholePhrase(queryNormalized, phrase)) continue;
    const resolved = resolveOptionValue(entityTypeOptions, canonical) ?? canonical;
    entityTypeValues.add(resolved);
  }
  addCategoricalField("entity_type", Array.from(entityTypeValues));

  const tgeStatusOptions = optionsByFieldId.tge_status ?? [];
  const tgeStatusValues = new Set(matchOptionValuesByPhrase(queryNormalized, tgeStatusOptions));
  for (const [phrase, canonical] of Object.entries(TGE_STATUS_SYNONYMS)) {
    if (!hasWholePhrase(queryNormalized, phrase)) continue;
    const resolved = resolveOptionValue(tgeStatusOptions, canonical) ?? canonical;
    tgeStatusValues.add(resolved);
  }
  addCategoricalField("tge_status", Array.from(tgeStatusValues));

  for (const fieldId of ["profession", "asset_class", "department", "project", "narrative", "mega_event", "event"]) {
    const values = matchOptionValuesByPhrase(queryNormalized, optionsByFieldId[fieldId] ?? []);
    addCategoricalField(fieldId, values);
  }

  for (const { fieldId, aliases } of NATURAL_NUMERIC_FIELD_ALIASES) {
    const descriptor = QE_FIELD_BY_ID[fieldId];
    if (!descriptor?.apiMinKey || !descriptor.apiMaxKey) continue;
    const extracted = extractNumericRangeForAliases(queryRaw, aliases);
    if (!extracted) continue;
    if (extracted.min) {
      parsed[descriptor.apiMinKey as keyof CommonFollowersFilters] = extracted.min;
    }
    if (extracted.max) {
      parsed[descriptor.apiMaxKey as keyof CommonFollowersFilters] = extracted.max;
    }
  }

  const sanitized = sanitizeCommonFollowersFilters(parsed);
  return {
    filters: sanitized,
    matchedCount: Object.keys(sanitized).length,
  };
}

const COMMON_ROLE_OPTIONS: FieldOption[] = [
  { value: "founder/ceo", label: "Founder/CEO" },
  { value: "co-founder", label: "Co-Founder" },
  { value: "cto", label: "CTO" },
  { value: "coo", label: "COO" },
  { value: "cmo", label: "CMO" },
  { value: "cfo", label: "CFO" },
  { value: "vp", label: "VP" },
  { value: "director", label: "Director" },
  { value: "head", label: "Head" },
  { value: "lead", label: "Lead" },
  { value: "manager", label: "Manager" },
  { value: "partner", label: "Partner" },
  { value: "analyst", label: "Analyst" },
  { value: "researcher", label: "Researcher" },
  { value: "engineer", label: "Engineer" },
  { value: "designer", label: "Designer" },
  { value: "advisor", label: "Advisor" },
  { value: "investor", label: "Investor" },
];

const STATIC_OPTIONS_BY_FIELD_ID: Record<string, FieldOption[]> = {
  entity_type: [
    { value: "person", label: "Individual" },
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

function toArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))].sort(
    (a, b) => a.localeCompare(b)
  );
}

function getDirectoryFilterFieldIcon(
  fieldId: CommonFollowersQueryFieldId
): DirectoryFilterFieldIcon {
  return DIRECTORY_FILTER_FIELD_ICON_BY_ID[fieldId] ?? Globe;
}

const VISIBLE_DIRECTORY_FILTER_FIELDS: VisibleDirectoryFilterField[] = [
  { fieldId: "entity_type", label: "Account Type", icon: getDirectoryFilterFieldIcon("entity_type") },
  { fieldId: "followers", label: "Followers", icon: getDirectoryFilterFieldIcon("followers") },
  { fieldId: "narrative", label: "Narrative", icon: getDirectoryFilterFieldIcon("narrative") },
  { fieldId: "tags", label: "Tags", icon: getDirectoryFilterFieldIcon("tags") },
];

const DEFAULT_VISIBLE_FILTER_FIELD_IDS = new Set<CommonFollowersQueryFieldId>(
  VISIBLE_DIRECTORY_FILTER_FIELDS.map((field) => field.fieldId)
);

type FilterPickerSectionConfig = {
  id: string;
  label: string;
  fieldIds: CommonFollowersQueryFieldId[];
};

const FILTER_PICKER_LABEL_OVERRIDES: Partial<Record<CommonFollowersQueryFieldId, string>> = {
  entity_type: "Account Type",
  authors_followed: "Authors Followed",
  average_views_30day: "Avg Views",
  total_engagements_30day: "Engagements",
  total_likes_30day: "Likes",
  total_replies_30day: "Replies",
  total_retweets_30day: "Reposts",
  total_tweets_30day: "Posts",
};

const FILTER_PICKER_SECTION_CONFIG: FilterPickerSectionConfig[] = [
  {
    id: "entity",
    label: "Overview",
    fieldIds: ["entity_type", "tags", "follows", "department", "profession", "role", "company", "location"],
  },
  {
    id: "market",
    label: "Market",
    fieldIds: ["asset_class", "narrative", "tge_status"],
  },
  {
    id: "audience",
    label: "Audience",
    fieldIds: ["followers", "smart_followers", "followings_count", "authors_followed"],
  },
  {
    id: "performance",
    label: "Performance",
    fieldIds: [
      "average_views_30day",
      "total_engagements_30day",
      "total_likes_30day",
      "total_replies_30day",
      "total_retweets_30day",
    ],
  },
  {
    id: "activity",
    label: "Activity",
    fieldIds: ["total_tweets_30day"],
  },
  {
    id: "network",
    label: "Network",
    fieldIds: ["projects_count", "venture_capitals_count", "influencers_count"],
  },
  {
    id: "scoring",
    label: "Scoring",
    fieldIds: ["quality_score", "score"],
  },
];

const INLINE_FILTER_EDITOR_POPOVER_CLASS =
  "dropdown-surface w-[560px] max-w-[calc(100vw-2rem)] rounded-[22px] border border-[var(--table-chip-border)] bg-[var(--primary-card)] p-4 text-primary-text shadow-[var(--shadow-md)]";
const INLINE_FILTER_EDITOR_CATEGORICAL_POPOVER_CLASS =
  "dropdown-surface w-[240px] max-w-[calc(100vw-2rem)] rounded-[22px] border border-[var(--table-chip-border)] bg-[var(--primary-card)] p-1.5 text-primary-text shadow-[var(--shadow-md)]";
const INLINE_FILTER_EDITOR_RULE_ROW_CLASS =
  "space-y-3";
const INLINE_FILTER_EDITOR_CONTROLS_ROW_CLASS =
  "flex min-w-0 flex-wrap items-start gap-2.5";
const INLINE_FILTER_EDITOR_FIELD_CLASS =
  "px-1 text-[13px] font-body font-medium leading-4 text-secondary-text";
const INLINE_FILTER_EDITOR_OPERATOR_PANEL_CLASS = "min-w-0 shrink-0";
const INLINE_FILTER_EDITOR_VALUE_PANEL_CLASS =
  "flex min-w-0 flex-1 flex-col items-stretch gap-2.5";
const INLINE_FILTER_EDITOR_TRIGGER_CLASS =
  "h-9 rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-3.5 text-[13px] font-body font-medium leading-4 text-primary-text shadow-[var(--table-chip-shadow)] hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]";
const INLINE_FILTER_EDITOR_MENU_CLASS =
  "dropdown-surface rounded-[18px] border border-[var(--table-chip-border)] p-1.5 text-primary-text shadow-[var(--shadow-md)]";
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
const DEFAULT_VISIBLE_FILTER_SUMMARIES: Record<VisibleDirectoryFilterFieldId, string> = {
  entity_type: "All accounts",
  followers: "Any audience size",
  narrative: "All narratives",
  tags: "All tags",
};

const SIMPLE_ENTITY_TYPE_OPTIONS = [
  { value: "all", label: "All accounts" },
  { value: "person", label: "Individuals only" },
  { value: "organization", label: "Organizations only" },
] as const;

const FILTER_PILL_OPERATOR_PREFIXES = [
  "does not contain",
  "include all",
  "includes all",
  "is more than",
  "is less than",
  "is between",
  "contains",
  "exclude",
  "excludes",
  "equals",
  "is not",
  "include",
  "includes",
  "is",
] as const;

function formatFilterOptionLabel(value: string, options: FieldOption[]): string {
  return (
    options.find((option) => option.value.toLowerCase() === value.toLowerCase())?.label ??
    formatCommonFollowersFacetValue(value)
  );
}

function summarizeFilterValues(values: string[], options: FieldOption[]): string {
  if (values.length === 0) return "";
  const labels = values.map((value) => formatFilterOptionLabel(value, options));
  return labels.join(", ");
}

function splitFilterSummarySegment(segment: string): {
  operator: string | null;
  value: string;
} {
  const normalizedSegment = segment.trim();
  const operator =
    FILTER_PILL_OPERATOR_PREFIXES.find((prefix) =>
      normalizedSegment.toLowerCase().startsWith(`${prefix} `)
    ) ?? null;

  if (!operator) {
    return { operator: null, value: normalizedSegment };
  }

  return {
    operator,
    value: normalizedSegment.slice(operator.length).trimStart(),
  };
}

function renderPillSummaryText(summary: string, valueClassName: string) {
  return summary.split(" • ").map((segment, index) => {
    const { operator, value } = splitFilterSummarySegment(segment);

    return (
      <Fragment key={`${segment}-${index}`}>
        {index > 0 ? <span className="text-tertiary-text"> • </span> : null}
        {operator ? (
          <span className="text-secondary-text italic">{operator}&nbsp;</span>
        ) : null}
        <span className={valueClassName}>{value}</span>
      </Fragment>
    );
  });
}

function formatFollowersSummary(filters: CommonFollowersFilters): string | null {
  const min = (filters.followers_count_gte ?? "").trim();
  const max = (filters.followers_count_lte ?? "").trim();
  if (!min && !max) return null;

  const formatValue = (value: string) => new Intl.NumberFormat("en").format(Number(value));

  if (min && max && min === max) return `${formatValue(min)} followers`;
  if (min && max) return `between ${formatValue(min)} and ${formatValue(max)} followers`;
  if (min) return `more than ${formatValue(min)} followers`;
  return `less than ${formatValue(max)} followers`;
}

function formatVisibleFilterSummary(
  fieldId: VisibleDirectoryFilterFieldId,
  filters: CommonFollowersFilters,
  optionsByFieldId: Record<string, FieldOption[]>
): string | null {
  if (fieldId === "followers") {
    return formatFollowersSummary(filters);
  }

  const includeValues = getFieldIncludeValues(filters, fieldId);
  const excludeValues = getFieldExcludeValues(filters, fieldId);
  if (includeValues.length === 0 && excludeValues.length === 0) return null;

  const fieldOptions = optionsByFieldId[fieldId] ?? [];
  const descriptor = QE_FIELD_BY_ID[fieldId];
  const hasExcludeSupport = Boolean(descriptor?.apiExcludeKey);
  const parts: string[] = [];

  if (includeValues.length > 0) {
    if (fieldId === "entity_type") {
      if (includeValues.length === 1 && includeValues[0] === "person") {
        return "Individuals only";
      }
      if (includeValues.length === 1 && includeValues[0] === "organization") {
        return "Organizations only";
      }
      return "All accounts";
    }

    const valueStr = summarizeFilterValues(includeValues, fieldOptions);
    if (includeValues.length === 1 && !hasExcludeSupport) {
      parts.push(`is ${valueStr}`);
    } else if (fieldId === "tags" && getIncludeMode(filters) === "all") {
      parts.push(`include all ${valueStr}`);
    } else {
      parts.push(`include ${valueStr}`);
    }
  }

  if (excludeValues.length > 0) {
    parts.push(`exclude ${summarizeFilterValues(excludeValues, fieldOptions)}`);
  }

  return parts.join(" • ");
}

function getDefaultVisibleFilterSummary(fieldId: VisibleDirectoryFilterFieldId): string {
  return DEFAULT_VISIBLE_FILTER_SUMMARIES[fieldId];
}

function formatAppliedLogicNumericValue(value: string): string {
  const normalized = value.trim();
  if (!normalized) return "?";
  const numericValue = Number(normalized);
  return Number.isFinite(numericValue)
    ? APPLIED_LOGIC_NUMBER_FORMATTER.format(numericValue)
    : normalized;
}

function buildAppliedLogicConditionDisplay(
  node: FilterConditionNode,
  filterTypeById: Map<string, FilterTypeDef>
): AppliedLogicConditionDisplay | null {
  const fieldId = node.filterTypeId as CommonFollowersQueryFieldId;
  const filterType = filterTypeById.get(fieldId);
  if (!fieldId || !filterType || !node.operator) return null;

  if (filterType.valueType === "categorical") {
    const values = parseCsv(node.value);
    if (values.length === 0) return null;
    const labelByValue = new Map(
      (filterType.categoricalOptions ?? []).map((option) => [option.value, option.label])
    );
    const firstValue =
      labelByValue.get(values[0]) ?? formatCommonFollowersFacetValue(values[0]);
    const suffix = values.length > 1 ? ` +${values.length - 1}` : "";
    const operatorLabel =
      node.operator === "is_not"
        ? "excludes"
        : node.operator === "includes_all"
          ? "includes all"
          : "includes";

    return {
      id: node.id,
      type: "condition",
      joinWithPrev: node.joinWithPrev || "and",
      fieldId,
      label: filterType.label,
      summary: `${operatorLabel} ${firstValue}${suffix}`,
    };
  }

  if (filterType.valueType === "numeric") {
    const value = node.value.trim();
    const valueMax = (node.valueMax ?? "").trim();
    if (!value && !valueMax) return null;

    let summary = "";
    if (node.operator === "between") {
      summary = `is between ${formatAppliedLogicNumericValue(value)} and ${formatAppliedLogicNumericValue(valueMax)}`;
    } else if (node.operator === "greater_than") {
      summary = `is more than ${formatAppliedLogicNumericValue(value)}`;
    } else if (node.operator === "less_than") {
      summary = `is less than ${formatAppliedLogicNumericValue(value)}`;
    } else {
      summary = `equals ${formatAppliedLogicNumericValue(value || valueMax)}`;
    }

    return {
      id: node.id,
      type: "condition",
      joinWithPrev: node.joinWithPrev || "and",
      fieldId,
      label: filterType.label,
      summary,
    };
  }

  const rawValue = node.value.trim();
  if (!rawValue) return null;

  const operatorLabel =
    node.operator === "not_contains"
      ? "does not contain"
      : node.operator === "is_not"
        ? "is not"
        : node.operator === "contains"
          ? "contains"
          : "is";

  return {
    id: node.id,
    type: "condition",
    joinWithPrev: node.joinWithPrev || "and",
    fieldId,
    label: filterType.label,
    summary: `${operatorLabel} ${rawValue}`,
  };
}

function buildAppliedLogicDisplayNodes(
  nodes: FilterQueryNode[],
  filterTypeById: Map<string, FilterTypeDef>
): AppliedLogicDisplayNode[] {
  return nodes.reduce<AppliedLogicDisplayNode[]>((result, node) => {
    if (node.type === "condition") {
      const conditionDisplay = buildAppliedLogicConditionDisplay(node, filterTypeById);
      if (conditionDisplay) {
        result.push(conditionDisplay);
      }
      return result;
    }

    const children = buildAppliedLogicDisplayNodes(node.children, filterTypeById);
    if (children.length === 0) return result;

    result.push({
        id: node.id,
        type: "group",
        joinWithPrev: node.joinWithPrev || "and",
        children,
      } satisfies AppliedLogicGroupDisplay);
    return result;
  }, []);
}

function collectAppliedLogicDisplayFieldIds(
  nodes: AppliedLogicDisplayNode[]
): Set<CommonFollowersQueryFieldId> {
  const fieldIds = new Set<CommonFollowersQueryFieldId>();

  const visit = (entries: AppliedLogicDisplayNode[]) => {
    for (const node of entries) {
      if (node.type === "condition") {
        fieldIds.add(node.fieldId);
        continue;
      }

      visit(node.children);
    }
  };

  visit(nodes);

  return fieldIds;
}

function splitAppliedLogicDisplayNodes(
  nodes: FilterQueryNode[],
  inlineManagedFieldIds: Set<CommonFollowersQueryFieldId>
): {
  remainingNodes: FilterQueryNode[];
  connectorJoin: LogicalJoin | null;
  promotedCount: number;
} {
  let promotedCount = 0;

  while (promotedCount < nodes.length) {
    const node = nodes[promotedCount];
    if (node.type !== "condition") break;
    const fieldId = node.filterTypeId as CommonFollowersQueryFieldId;
    if (!inlineManagedFieldIds.has(fieldId)) break;
    promotedCount += 1;
  }

  return {
    remainingNodes: nodes.slice(promotedCount),
    connectorJoin:
      promotedCount > 0 && promotedCount < nodes.length
        ? nodes[promotedCount]?.joinWithPrev ?? "and"
        : null,
    promotedCount,
  };
}

function parseCsv(value?: string): string[] {
  if (!value) return [];
  return [...new Set(value.split(",").map((item) => item.trim()).filter(Boolean))];
}

function upsertCommonFollowersFieldRule(
  filters: CommonFollowersFilters,
  fieldId: CommonFollowersQueryFieldId,
  operator: CommonFollowersRuleOperator,
  draft: { values: string[]; value: string; valueMax: string }
): CommonFollowersFilters {
  const descriptor = QE_FIELD_BY_ID[fieldId];
  if (!descriptor) return filters;

  if (descriptor.kind === "categorical") {
    const typedFieldId = fieldId as CommonFollowersCategoricalFieldId;
    const nextValues = draft.values.filter(Boolean);
    const includeValues = operator === "excludes_any" ? [] : nextValues;
    const excludeValues = operator === "excludes_any" ? nextValues : [];
    return withFieldFilters(filters, typedFieldId, includeValues, excludeValues, {
      includeMode: operator === "includes_all" ? "all" : getIncludeMode(filters),
    });
  }

  if (descriptor.kind === "numeric") {
    if (!descriptor.apiMinKey || !descriptor.apiMaxKey) return filters;
    const minKey = descriptor.apiMinKey as CommonFollowersNumericFilterKey;
    const maxKey = descriptor.apiMaxKey as CommonFollowersNumericFilterKey;
    const minValue = draft.value.trim();
    const maxValue = draft.valueMax.trim();
    if (operator === "equals") {
      return withNumericRange(filters, minKey, maxKey, minValue, minValue);
    }
    if (operator === "gte") {
      return withNumericRange(filters, minKey, maxKey, minValue, "");
    }
    if (operator === "lte") {
      return withNumericRange(filters, minKey, maxKey, "", maxValue || minValue);
    }
    return withNumericRange(filters, minKey, maxKey, minValue, maxValue);
  }

  if (!descriptor.apiTextKey) return filters;
  const next: CommonFollowersFilters = { ...filters };
  const value = draft.value.trim();
  if (value) next[descriptor.apiTextKey as keyof CommonFollowersFilters] = value;
  else delete next[descriptor.apiTextKey as keyof CommonFollowersFilters];
  return next;
}

function clearCommonFollowersFieldRule(
  filters: CommonFollowersFilters,
  fieldId: CommonFollowersQueryFieldId
): CommonFollowersFilters {
  const descriptor = QE_FIELD_BY_ID[fieldId];
  if (!descriptor) return filters;

  if (descriptor.kind === "categorical") {
    return withFieldFilters(filters, fieldId as CommonFollowersCategoricalFieldId, [], [], {
      includeMode: getIncludeMode(filters),
    });
  }

  if (descriptor.kind === "numeric") {
    if (!descriptor.apiMinKey || !descriptor.apiMaxKey) return filters;
    return withNumericRange(
      filters,
      descriptor.apiMinKey as CommonFollowersNumericFilterKey,
      descriptor.apiMaxKey as CommonFollowersNumericFilterKey,
      "",
      ""
    );
  }

  if (!descriptor.apiTextKey) return filters;
  const next: CommonFollowersFilters = { ...filters };
  delete next[descriptor.apiTextKey as keyof CommonFollowersFilters];
  return next;
}

function getChipFieldId(chipId: string): CommonFollowersQueryFieldId | null {
  if (chipId.startsWith("value|") || chipId.startsWith("numeric|")) {
    return (chipId.split("|")[2] as CommonFollowersQueryFieldId) ?? null;
  }
  if (chipId.startsWith("text|") || chipId.startsWith("boolean|")) {
    return (chipId.split("|")[1] as CommonFollowersQueryFieldId) ?? null;
  }
  return null;
}

function isBasicControlledChip(chipId: string): boolean {
  if (chipId.startsWith("value|")) {
    const [, , fieldId] = chipId.split("|");
    return fieldId === "entity_type" || fieldId === "tags" || fieldId === "narrative";
  }

  if (chipId.startsWith("numeric|")) {
    const [, , fieldId] = chipId.split("|");
    return fieldId === "followers";
  }

  return false;
}

const OPERATOR_LABELS: Record<CommonFollowersRuleOperator, string> = {
  includes_any: "includes",
  includes_all: "includes all",
  excludes_any: "does not include",
  gte: "is more than",
  lte: "is less than",
  between: "is between",
  contains: "contains",
  equals: "equals",
};

function toBuilderOperator(operator: FilterOperator): CommonFollowersRuleOperator | null {
  switch (operator) {
    case "includes_any":
    case "includes_all":
    case "excludes_any":
    case "gte":
    case "lte":
    case "between":
    case "contains":
      return operator;
    case "eq":
      return "equals";
    default:
      // Trend operators are handled in the upcoming trend/timeframe UI pass.
      return null;
  }
}

function getFieldKind(fieldId: CommonFollowersQueryFieldId): "categorical" | "numeric" | "text" {
  const descriptor = QE_FIELD_BY_ID[fieldId];
  if (!descriptor) return "text";
  return descriptor.kind;
}

function getAllowedOperatorsForField(
  fieldId: CommonFollowersQueryFieldId
): CommonFollowersRuleOperator[] {
  const descriptor = QE_FIELD_BY_ID[fieldId];
  if (!descriptor) return ["includes_any"];

  const operators = descriptor.operators
    .map((operator) => toBuilderOperator(operator))
    .filter((operator): operator is CommonFollowersRuleOperator => Boolean(operator));

  if (operators.length > 0) {
    return [...new Set(operators)];
  }

  if (descriptor.kind === "numeric") return ["equals", "gte", "lte", "between"];
  if (descriptor.kind === "text") return ["contains", "equals"];
  return ["includes_any"];
}

type QueryBuilderPill = {
  fieldId: CommonFollowersQueryFieldId;
  label: string;
  kind: "categorical" | "numeric" | "text";
  activeCount: number;
};

type CurrentFieldRule = {
  kind: "categorical" | "numeric" | "text";
  operator: CommonFollowersRuleOperator;
  values: string[];
  includeValues: string[];
  excludeValues: string[];
  value: string;
  valueMax: string;
};

type BuilderStep = "logic" | "field" | "operator" | "value";

type BuilderDraft = {
  fieldId: CommonFollowersQueryFieldId | null;
  operator: CommonFollowersRuleOperator | null;
  values: string[];
  includeValues: string[];
  excludeValues: string[];
  includeMode: "any" | "all";
  value: string;
  valueMax: string;
  followsIncludeAccounts: FollowsAccount[];
  followsExcludeAccounts: FollowsAccount[];
};

type BuilderListOption = {
  id: string;
  value: string;
  label: string;
  selected?: boolean;
  group?: string;
};

type SearchAuthorApiResult = {
  author_handle?: string;
  name?: string;
};

type FilterInputMode = "rows";

const ROW_BUILDER_EMPTY_RULE = (): FilterRule => ({
  id: crypto.randomUUID(),
  filterTypeId: "",
  operator: "",
  value: "",
});

const ROW_BUILDER_NUMERIC_OPERATORS: OperatorOption[] = [
  { value: "is", label: "Equals" },
  { value: "greater_than", label: "Is more than" },
  { value: "less_than", label: "Is less than" },
  { value: "between", label: "Is between" },
];

const ROW_BUILDER_TEXT_OPERATORS: OperatorOption[] = [
  { value: "contains", label: "Contains" },
  { value: "is", label: "Equals" },
];

function getRowBuilderManagedKeys(filterTypes: FilterTypeDef[]): Set<string> {
  const keys = new Set<string>();
  for (const type of filterTypes) {
    if (type.managedKeys?.length) {
      for (const key of type.managedKeys) {
        keys.add(key);
      }
      continue;
    }
    if (type.valueType === "numeric") {
      keys.add(`${type.operatorKey}_gte`);
      keys.add(`${type.operatorKey}_lte`);
      continue;
    }
    keys.add(type.operatorKey);
  }
  return keys;
}

function extractManagedRowBuilderFilters(
  filters: CommonFollowersFilters,
  managedKeys: Set<string>
): CommonFollowersFilters {
  const config: CommonFollowersFilters = {};
  for (const key of managedKeys) {
    const raw = filters[key as keyof CommonFollowersFilters];
    if (typeof raw !== "string") continue;
    const value = raw.trim();
    if (!value) continue;
    config[key as keyof CommonFollowersFilters] = value;
  }
  return sanitizeCommonFollowersFilters(config);
}

function getRowBuilderOperatorOptions(
  fieldId: CommonFollowersQueryFieldId
): OperatorOption[] {
  const descriptor = QE_FIELD_BY_ID[fieldId];
  if (!descriptor) return [];

  if (descriptor.kind === "numeric") {
    return ROW_BUILDER_NUMERIC_OPERATORS;
  }

  if (descriptor.kind === "text") {
    return ROW_BUILDER_TEXT_OPERATORS;
  }

  if (fieldId === "entity_type") {
    return [{ value: "is", label: "Is" }];
  }

  const operators: OperatorOption[] = [{ value: "is", label: "Includes" }];
  if (descriptor.hasMatchMode) {
    operators.push({ value: "includes_all", label: "Includes all" });
  }
  if (descriptor.apiExcludeKey) {
    operators.push({ value: "is_not", label: "Does not include" });
  }
  return operators;
}

function commonFollowersFiltersToRowBuilderRules(
  filters: CommonFollowersFilters
): FilterRule[] {
  const sourceRules = commonFollowersRulesFromFilters(filters);
  const nextRules: FilterRule[] = [];

  const pushRule = (rule: Omit<FilterRule, "id" | "joinWithPrev">, joinWithPrev: "and" | "or") => {
    nextRules.push({
      id: crypto.randomUUID(),
      joinWithPrev: nextRules.length === 0 ? "and" : joinWithPrev,
      ...rule,
    });
  };

  for (const rule of sourceRules) {
    const descriptor = QE_FIELD_BY_ID[rule.fieldId];
    if (!descriptor) continue;

    if (descriptor.kind === "categorical") {
      const values = parseCsv(rule.value);
      if (values.length === 0) continue;
      pushRule(
        {
          filterTypeId: rule.fieldId,
          operator:
            rule.operator === "excludes_any"
              ? "is_not"
              : rule.operator === "includes_all"
                ? "includes_all"
                : "is",
          value: values.join(","),
        },
        "and"
      );
      continue;
    }

    if (descriptor.kind === "numeric") {
      const min = rule.value.trim();
      const max = (rule.valueMax ?? "").trim();
      if (!min && !max) continue;

      if (min && max && min === max) {
        pushRule(
          { filterTypeId: rule.fieldId, operator: "is", value: min },
          "and"
        );
      } else if (min && !max) {
        pushRule(
          { filterTypeId: rule.fieldId, operator: "greater_than", value: min },
          "and"
        );
      } else if (!min && max) {
        pushRule(
          { filterTypeId: rule.fieldId, operator: "less_than", value: max },
          "and"
        );
      } else {
        pushRule(
          {
            filterTypeId: rule.fieldId,
            operator: "between",
            value: min,
            valueMax: max,
          },
          "and"
        );
      }
      continue;
    }

    if (descriptor.kind === "text") {
      const value = rule.value.trim();
      if (!value) continue;
      pushRule(
        {
          filterTypeId: rule.fieldId,
          operator: rule.operator === "equals" ? "is" : "contains",
          value,
        },
        "and"
      );
    }
  }

  return nextRules.length > 0 ? nextRules : [ROW_BUILDER_EMPTY_RULE()];
}

function rowBuilderRulesToCommonFollowersFilters(
  rules: FilterRule[]
): CommonFollowersFilters {
  const next: CommonFollowersFilters = {};
  const categoricalBuckets = new Map<
    CommonFollowersQueryFieldId,
    { include: Set<string>; exclude: Set<string>; mode: "any" | "all" }
  >();

  for (const rule of rules) {
    const fieldId = rule.filterTypeId as CommonFollowersQueryFieldId;
    if (!fieldId || !rule.operator) continue;
    const descriptor = QE_FIELD_BY_ID[fieldId];
    if (!descriptor) continue;

    if (descriptor.kind === "categorical") {
      const values = parseCsv(rule.value);
      if (values.length === 0) continue;
      const bucket = categoricalBuckets.get(fieldId) ?? {
        include: new Set<string>(),
        exclude: new Set<string>(),
        mode: "any" as const,
      };

      if (rule.operator === "is_not") {
        values.forEach((value) => bucket.exclude.add(value));
      } else {
        values.forEach((value) => bucket.include.add(value));
        if (rule.operator === "includes_all") {
          bucket.mode = "all";
        }
      }

      categoricalBuckets.set(fieldId, bucket);
      continue;
    }

    if (descriptor.kind === "numeric" && descriptor.apiMinKey && descriptor.apiMaxKey) {
      const value = rule.value.trim();
      const valueMax = (rule.valueMax ?? "").trim();

      if (rule.operator === "is") {
        if (value) {
          next[descriptor.apiMinKey as keyof CommonFollowersFilters] = value;
          next[descriptor.apiMaxKey as keyof CommonFollowersFilters] = value;
        }
        continue;
      }

      if (rule.operator === "greater_than") {
        if (value) {
          next[descriptor.apiMinKey as keyof CommonFollowersFilters] = value;
        }
        continue;
      }

      if (rule.operator === "less_than") {
        if (value) {
          next[descriptor.apiMaxKey as keyof CommonFollowersFilters] = value;
        }
        continue;
      }

      if (rule.operator === "between") {
        if (value) {
          next[descriptor.apiMinKey as keyof CommonFollowersFilters] = value;
        }
        if (valueMax) {
          next[descriptor.apiMaxKey as keyof CommonFollowersFilters] = valueMax;
        }
      }
      continue;
    }

    if (descriptor.kind === "text" && descriptor.apiTextKey) {
      const value = rule.value.trim();
      if (value) {
        next[descriptor.apiTextKey as keyof CommonFollowersFilters] = value;
      }
    }
  }

  for (const [fieldId, bucket] of categoricalBuckets) {
    const descriptor = QE_FIELD_BY_ID[fieldId];
    if (!descriptor?.apiIncludeKey) continue;

    const includeValues = Array.from(bucket.include);
    const excludeValues = Array.from(bucket.exclude);

    if (includeValues.length > 0) {
      if (fieldId === "tags" && bucket.mode === "all") {
        next.tags_all = includeValues.join(",");
      } else {
        next[descriptor.apiIncludeKey as keyof CommonFollowersFilters] = includeValues.join(",");
      }
    }

    if (excludeValues.length > 0 && descriptor.apiExcludeKey) {
      next[descriptor.apiExcludeKey as keyof CommonFollowersFilters] = excludeValues.join(",");
    }
  }

  return sanitizeCommonFollowersFilters(next);
}

export default function DirectoryResultsView() {
  const MOBILE_STICKY_SCROLL_BUFFER = 16;
  const searchParams = useSearchParams();
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const headerBlockRef = useRef<HTMLDivElement | null>(null);
  const tableAreaRef = useRef<HTMLDivElement | null>(null);
  const [selectedProfession, setSelectedProfession] = useState("");
  const [selectedTags, setSelectedTags] = useState("");
  const [selectedAssetClass, setSelectedAssetClass] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchCategory, setSearchCategory] = useState("");
  const [selectedMegaEvent, setSelectedMegaEvent] = useState("");
  const [selectedEvent, setSelectedEvent] = useState("");
  const [commonFollowerFilters, setCommonFollowerFilters] = useState<CommonFollowersFilters>({});
  const [builderFilters, setBuilderFilters] = useState<CommonFollowersFilters>({});
  const [builderJoiners, setBuilderJoiners] = useState<Record<string, "AND" | "OR">>({});
  const [builderStep, setBuilderStep] = useState<BuilderStep>("field");
  const [builderNextLogic, setBuilderNextLogic] = useState<"AND" | "OR">("AND");
  const [builderOpen, setBuilderOpen] = useState(false);
  const [builderQuery, setBuilderQuery] = useState("");
  const [builderCursor, setBuilderCursor] = useState(0);
  const [filterInputMode, setFilterInputMode] = useState<FilterInputMode>("rows");
  const [naturalLanguageInput, setNaturalLanguageInput] = useState("");
  const [naturalLanguageFeedback, setNaturalLanguageFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [rowBuilderRules, setRowBuilderRules] = useState<FilterRule[]>(() => [ROW_BUILDER_EMPTY_RULE()]);
  const [rowBuilderQuery, setRowBuilderQuery] = useState<FilterQuery>(() =>
    rulesToQuery([ROW_BUILDER_EMPTY_RULE()], [])
  );
  const [builderDraft, setBuilderDraft] = useState<BuilderDraft>({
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
  });
  const [isEditingBuilderClause, setIsEditingBuilderClause] = useState(false);
  const [builderAccountSuggestions, setBuilderAccountSuggestions] = useState<FieldOption[]>([]);
  const [builderSuggestionsLoading, setBuilderSuggestionsLoading] = useState(false);
  const builderInputRef = useRef<HTMLInputElement | null>(null);
  const builderRootRef = useRef<HTMLDivElement | null>(null);
  const [selectedAccountCount, setSelectedAccountCount] = useState(0);
  const [mobileStickyStartOffset, setMobileStickyStartOffset] = useState(0);
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const filterMenuVerifiedOnly = useMemo(
    () => Boolean(commonFollowerFilters.is_verified),
    [commonFollowerFilters.is_verified]
  );
  const filterMenuSmartOnly = useMemo(
    () => Boolean(commonFollowerFilters.is_smart_follower),
    [commonFollowerFilters.is_smart_follower]
  );

  const toggleBooleanFilter = useCallback(
    (key: "is_verified" | "is_smart_follower") => {
      const next = { ...commonFollowerFilters };
      if (next[key]) {
        delete next[key];
      } else {
        next[key] = "1";
      }
      setCommonFollowerFilters(next);
      setBuilderFilters(next);
    },
    [commonFollowerFilters]
  );
  const [extraVisibleFieldIds, setExtraVisibleFieldIds] = useState<CommonFollowersQueryFieldId[]>([]);
  const [editingFieldId, setEditingFieldId] = useState<CommonFollowersQueryFieldId | null>(null);
  const [editingFieldSource, setEditingFieldSource] = useState<"bar" | "expr" | null>(null);
  const [editingFieldDraft, setEditingFieldDraft] = useState<BuilderDraft>({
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
  });

  /** Filter config: modal + table column filters (synced bidirectionally) */
  const [filterConfig, setFilterConfig] = useState<AudienceFilterConfig | null>(null);
  const filterOptionsQuery = useCommonFollowersFilterOptions();
  const eventsFilterOptionsQuery = useEventsFilterOptions();

  const columnFilterApiKeys = useMemo(() => getColumnFilterApiKeys(), []);

  /** Merge table column filter params into filterConfig (table → modal sync) */
  const handleColumnFilterParamsChange = useCallback(
    (params: Record<string, string>) => {
      setFilterConfig((prev) => {
        const next = { ...prev } as Record<string, string | undefined>;
        for (const k of columnFilterApiKeys) delete next[k];
        for (const [k, v] of Object.entries(params)) if (v) next[k] = v;
        return next as AudienceFilterConfig;
      });
    },
    [columnFilterApiKeys]
  );

  const searchParamsKey = searchParams?.toString() ?? "";
  const urlFilterParams = useMemo(
    () => parseDirectoryFiltersFromSearchParams(searchParams),
    [searchParamsKey]
  );
  const urlFilterSignature = useMemo(
    () =>
      JSON.stringify(
        Object.entries(urlFilterParams).sort(([left], [right]) => left.localeCompare(right))
      ),
    [urlFilterParams]
  );

  useEffect(() => {
    setSelectedProfession("");
    setSelectedTags("");
    setSelectedAssetClass("");
    setSearchTerm("");
    setSearchCategory("");
    setSelectedMegaEvent("");
    setSelectedEvent("");
    setFilterConfig(null);
    setCommonFollowerFilters(urlFilterParams as CommonFollowersFilters);
    setBuilderFilters(urlFilterParams as CommonFollowersFilters);
    setBuilderJoiners({});
    setBuilderOpen(false);
    setFilterInputMode("rows");
    setNaturalLanguageInput("");
    setNaturalLanguageFeedback(null);
    setFilterMenuOpen(false);
    setExtraVisibleFieldIds([]);
    setEditingFieldId(null);
    setEditingFieldDraft({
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
    });
  }, [urlFilterParams, urlFilterSignature]);

  const [currentTable, setCurrentTable] = useState<Ttable.Table<DirectoryProfile> | null>(null);
  const [filteredAccountCount, setFilteredAccountCount] = useState(0);

  const filterConfigForTables = filterConfig as Record<string, string | undefined> | null;
  const commonFollowersFiltersForDirectory = useMemo(
    () => ({ ...commonFollowerFilters } as DirectoryFilterParams),
    [commonFollowerFilters]
  );

  useEffect(() => {
    setBuilderFilters(commonFollowerFilters);
  }, [commonFollowerFilters]);

  const advancedFilterChips = useMemo(
    () =>
      buildCommonFollowersFilterChips(commonFollowerFilters).filter(
        (chip) => !isBasicControlledChip(chip.id)
      ),
    [commonFollowerFilters]
  );

  const removeAdvancedFilterChip = useCallback((chipId: string) => {
    setCommonFollowerFilters((prev) =>
      sanitizeCommonFollowersFilters(removeCommonFollowersFilterChip(prev, chipId))
    );
  }, []);

  const filterParams: DirectoryFilterParams = useMemo(
    () => {
      const params: DirectoryFilterParams = {
        ...commonFollowersFiltersForDirectory,
        ...(filterConfig ?? {}),
      };

      if (selectedProfession) params.profession = selectedProfession;
      if (selectedAssetClass) params.asset_class = selectedAssetClass;
      if (searchTerm && searchCategory) {
        if (searchCategory === "all") {
          params.searchKey = searchTerm;
        } else if (searchCategory === "bio") {
          params.bioSearchKey = searchTerm;
        } else {
          params.handleSearchKey = searchTerm;
        }
      }
      if (selectedMegaEvent) params.megaEventId = selectedMegaEvent;
      if (selectedEvent) params.eventId = selectedEvent;

      return params;
    },
    [
      commonFollowersFiltersForDirectory,
      filterConfig,
      selectedProfession,
      selectedAssetClass,
      searchTerm,
      searchCategory,
      selectedMegaEvent,
      selectedEvent,
    ]
  );

  const activeFilterCount = useMemo(
    () => countActiveCommonFollowersFilters(commonFollowerFilters),
    [commonFollowerFilters]
  );

  const categoricalOptionsByFieldId = useMemo(() => {
    const filterOptionsData = filterOptionsQuery.data as Record<string, unknown> | undefined;
    const tagValues = uniqueSorted([
      ...toArray(filterOptionsData?.tags),
      ...toArray(eventsFilterOptionsQuery.data?.tags),
    ]);
    const tagOptions = tagValues.map((value) => ({
      value,
      label: formatCommonFollowersFacetValue(value),
    }));

    const professionOptions = uniqueSorted([
      ...toArray(filterOptionsData?.professions),
      ...toArray(filterOptionsData?.profession),
      ...toArray(eventsFilterOptionsQuery.data?.professions),
    ]).map((value) => ({ value, label: formatCommonFollowersFacetValue(value) }));

    const apiRoleOptions = uniqueSorted([
      ...toArray(filterOptionsData?.roles),
      ...toArray(filterOptionsData?.role),
      ...toArray(filterOptionsData?.current_role_titles),
    ]).map((value) => ({ value, label: formatCommonFollowersFacetValue(value) }));
    const apiRoleValues = new Set(apiRoleOptions.map((o) => o.value));
    const roleOptions = [
      ...apiRoleOptions,
      ...COMMON_ROLE_OPTIONS.filter((o) => !apiRoleValues.has(o.value)),
    ];

    const followedAuthorOptions = uniqueSorted(toArray(filterOptionsData?.watchlist_authors)).map(
      (value) => {
        const normalized = value.replace(/^@/, "");
        return {
          value: normalized,
          label: `@${normalized}`,
        };
      }
    );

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
      tags: tagOptions,
      followed_author: followedAuthorOptions,
      profession: professionOptions,
      role: roleOptions,
      company: companyOptions,
      location: locationOptions,
      department: departmentOptions,
      project: projectOptions,
      narrative: narrativeOptions,
      mega_event: megaEventOptions,
    } as Record<string, FieldOption[]>;
  }, [
    eventsFilterOptionsQuery.data?.departments,
    eventsFilterOptionsQuery.data?.mega_events,
    eventsFilterOptionsQuery.data?.professions,
    eventsFilterOptionsQuery.data?.tags,
    filterOptionsQuery.data,
  ]);

  const rowBuilderFilterTypes = useMemo<FilterTypeDef[]>(() => {
    return FIELD_REGISTRY.map((descriptor) => {
      const managedKeys: string[] = [];

      if (descriptor.kind === "categorical") {
        if (descriptor.apiIncludeKey) managedKeys.push(descriptor.apiIncludeKey);
        if (descriptor.id === "tags" && descriptor.hasMatchMode) managedKeys.push("tags_all");
        if (descriptor.apiExcludeKey) managedKeys.push(descriptor.apiExcludeKey);
      } else if (descriptor.kind === "numeric") {
        if (descriptor.apiMinKey) managedKeys.push(descriptor.apiMinKey);
        if (descriptor.apiMaxKey) managedKeys.push(descriptor.apiMaxKey);
      } else if (descriptor.kind === "text" && descriptor.apiTextKey) {
        managedKeys.push(descriptor.apiTextKey);
      }

      return {
        id: descriptor.id,
        label: descriptor.label,
        valueType:
          descriptor.kind === "numeric"
            ? "numeric"
            : descriptor.kind === "text"
              ? "text"
              : "categorical",
        operatorKey: managedKeys[0] ?? descriptor.id,
        categoricalOptions:
          descriptor.kind === "categorical"
            ? categoricalOptionsByFieldId[descriptor.id] ?? []
            : undefined,
        valuePlaceholder: descriptor.placeholder,
        operators: getRowBuilderOperatorOptions(descriptor.id as CommonFollowersQueryFieldId),
        managedKeys,
      } satisfies FilterTypeDef;
    });
  }, [categoricalOptionsByFieldId]);

  const visibleFilterPills = useMemo(
    () =>
      VISIBLE_DIRECTORY_FILTER_FIELDS.map((field) => {
        const activeSummary = formatVisibleFilterSummary(
          field.fieldId,
          commonFollowerFilters,
          categoricalOptionsByFieldId
        );
        return {
          ...field,
          summary: activeSummary ?? getDefaultVisibleFilterSummary(field.fieldId),
          active: Boolean(activeSummary),
        };
      }),
    [categoricalOptionsByFieldId, commonFollowerFilters]
  );

  const rowBuilderManagedKeys = useMemo(
    () => getRowBuilderManagedKeys(rowBuilderFilterTypes),
    [rowBuilderFilterTypes]
  );

  const buildNextRowBuilderFilters = useCallback(
    (
      rules: FilterRule[],
      sourceFilters: CommonFollowersFilters = commonFollowerFilters
    ): CommonFollowersFilters => {
      const converted = rowBuilderRulesToCommonFollowersFilters(rules);
      const preservedEntries = Object.entries(sourceFilters).filter(
        ([key]) => !rowBuilderManagedKeys.has(key)
      );
      const preserved = Object.fromEntries(preservedEntries) as CommonFollowersFilters;

      return sanitizeCommonFollowersFilters({
        ...preserved,
        ...converted,
      });
    },
    [commonFollowerFilters, rowBuilderManagedKeys]
  );

  const applyNaturalLanguageFilters = useCallback(() => {
    const trimmed = naturalLanguageInput.trim();
    if (!trimmed) {
      setNaturalLanguageFeedback({
        type: "error",
        message: "Type a prompt first, e.g. \"VCs with followers over 10k\".",
      });
      return;
    }

    const parsed = parseNaturalLanguageFilters(trimmed, categoricalOptionsByFieldId);
    if (parsed.matchedCount === 0) {
      setNaturalLanguageFeedback({
        type: "error",
        message: "Could not map that prompt to filters. Try specific fields like tags, followers, or quality score.",
      });
      return;
    }

    const nextFilters = sanitizeCommonFollowersFilters({
      ...builderFilters,
      ...parsed.filters,
    });

    setBuilderFilters(nextFilters);
    setCommonFollowerFilters(nextFilters);
    setNaturalLanguageInput("");
    setNaturalLanguageFeedback({
      type: "success",
      message: `Applied ${parsed.matchedCount} filter ${parsed.matchedCount === 1 ? "entry" : "entries"} from your prompt.`,
    });
  }, [builderFilters, categoricalOptionsByFieldId, naturalLanguageInput]);

  const getCurrentFieldRule = useCallback(
    (fieldId: CommonFollowersQueryFieldId): CurrentFieldRule => {
      const descriptor = QE_FIELD_BY_ID[fieldId];
      const kind = getFieldKind(fieldId);

      if (kind === "categorical") {
        const typedFieldId = fieldId as CommonFollowersCategoricalFieldId;
        const includeValues = getFieldIncludeValues(builderFilters, typedFieldId);
        const excludeValues = getFieldExcludeValues(builderFilters, typedFieldId);
        const includeMode = descriptor?.hasMatchMode ? getIncludeMode(builderFilters) : "any";
        const operator: CommonFollowersRuleOperator =
          descriptor?.apiExcludeKey && excludeValues.length > 0 && includeValues.length === 0
            ? "excludes_any"
            : includeMode === "all"
              ? "includes_all"
              : "includes_any";

        return {
          kind,
          operator,
          values: operator === "excludes_any" ? excludeValues : includeValues,
          includeValues,
          excludeValues,
          value: "",
          valueMax: "",
        };
      }

      if (kind === "numeric") {
        const min = descriptor?.apiMinKey
          ? builderFilters[descriptor.apiMinKey as keyof CommonFollowersFilters] ?? ""
          : "";
        const max = descriptor?.apiMaxKey
          ? builderFilters[descriptor.apiMaxKey as keyof CommonFollowersFilters] ?? ""
          : "";
        let operator: CommonFollowersRuleOperator = "between";
        if (min && max && min === max) operator = "equals";
        else if (min && !max) operator = "gte";
        else if (!min && max) operator = "lte";
        else if (min && max) operator = "between";
        return {
          kind,
          operator,
          values: [] as string[],
          includeValues: [] as string[],
          excludeValues: [] as string[],
          value: min,
          valueMax: max,
        };
      }

      const value = descriptor?.apiTextKey
        ? builderFilters[descriptor.apiTextKey as keyof CommonFollowersFilters] ?? ""
        : "";
      return {
        kind,
        operator: "contains" as CommonFollowersRuleOperator,
        values: [] as string[],
        includeValues: [] as string[],
        excludeValues: [] as string[],
        value,
        valueMax: "",
      };
    },
    [builderFilters]
  );

  const applyFieldRule = useCallback(
    (
      fieldId: CommonFollowersQueryFieldId,
      operator: CommonFollowersRuleOperator,
      draft: { values: string[]; value: string; valueMax: string }
    ) => {
      setBuilderFilters((prev) => upsertCommonFollowersFieldRule(prev, fieldId, operator, draft));
    },
    []
  );

  const clearFieldRule = useCallback((fieldId: CommonFollowersQueryFieldId) => {
    setBuilderFilters((prev) => clearCommonFollowersFieldRule(prev, fieldId));
  }, []);

  const inferredAccountType = useMemo<AccountType | undefined>(() => {
    const filterEntityTypes = parseCsv(builderFilters.entityType);
    if (filterEntityTypes.length !== 1) return undefined;
    const normalizedEntityType = filterEntityTypes[0].toLowerCase();
    if (normalizedEntityType === "person") return "individual";
    if (normalizedEntityType === "organization") return "organization";
    return undefined;
  }, [builderFilters.entityType]);

  const availableFieldIds = useMemo(
    () =>
      new Set(
        getFieldsForAccountType(inferredAccountType).map(
          (field) => field.id as CommonFollowersQueryFieldId
        )
      ),
    [inferredAccountType]
  );

  const queryBuilderPills = useMemo<QueryBuilderPill[]>(() => {
    return FIELD_REGISTRY.filter((descriptor) => !descriptor.comingSoon).map((descriptor) => {
      const fieldId = descriptor.id as CommonFollowersQueryFieldId;
      let activeCount = 0;

      if (descriptor.kind === "categorical") {
        const typedId = fieldId as CommonFollowersCategoricalFieldId;
        activeCount =
          getFieldIncludeValues(builderFilters, typedId).length +
          getFieldExcludeValues(builderFilters, typedId).length;
      } else if (descriptor.kind === "numeric" && descriptor.apiMinKey && descriptor.apiMaxKey) {
        const minKey = descriptor.apiMinKey as keyof CommonFollowersFilters;
        const maxKey = descriptor.apiMaxKey as keyof CommonFollowersFilters;
        activeCount = (builderFilters[minKey] ? 1 : 0) + (builderFilters[maxKey] ? 1 : 0);
      } else if (descriptor.kind === "text" && descriptor.apiTextKey) {
        const textKey = descriptor.apiTextKey as keyof CommonFollowersFilters;
        activeCount = builderFilters[textKey] ? 1 : 0;
      }

      return {
        fieldId,
        label: descriptor.label,
        kind: descriptor.kind as "categorical" | "numeric" | "text",
        activeCount,
      };
    });
  }, [builderFilters]);

  const serializedAppliedFilters = useMemo(
    () => JSON.stringify(Object.entries(commonFollowerFilters).sort(([a], [b]) => a.localeCompare(b))),
    [commonFollowerFilters]
  );
  const serializedBuilderFilters = useMemo(
    () => JSON.stringify(Object.entries(builderFilters).sort(([a], [b]) => a.localeCompare(b))),
    [builderFilters]
  );
  const hasUnappliedQueryChanges = serializedAppliedFilters !== serializedBuilderFilters;
  const rowBuilderDraftFilters = useMemo(
    () => rowBuilderRulesToCommonFollowersFilters(rowBuilderRules),
    [rowBuilderRules]
  );
  const rowBuilderDraftSerialized = useMemo(
    () =>
      JSON.stringify(Object.entries(rowBuilderDraftFilters).sort(([a], [b]) => a.localeCompare(b))),
    [rowBuilderDraftFilters]
  );
  useEffect(() => {
    if (filterInputMode !== "rows") return;
    const rowConfig = extractManagedRowBuilderFilters(commonFollowerFilters, rowBuilderManagedKeys);
    const nextSerialized = JSON.stringify(
      Object.entries(rowConfig).sort(([left], [right]) => left.localeCompare(right))
    );
    if (nextSerialized === rowBuilderDraftSerialized) return;
    const resolvedRules = commonFollowersFiltersToRowBuilderRules(rowConfig);
    setRowBuilderRules(resolvedRules);
    setRowBuilderQuery(rulesToQuery(resolvedRules, rowBuilderFilterTypes));
  }, [
    commonFollowerFilters,
    filterInputMode,
    rowBuilderDraftSerialized,
    rowBuilderFilterTypes,
    rowBuilderManagedKeys,
  ]);

  const activeFieldIds = useMemo(() => {
    const ids = new Set<string>();
    for (const descriptor of FIELD_REGISTRY) {
      const fieldId = descriptor.id as CommonFollowersQueryFieldId;
      const current = getCurrentFieldRule(fieldId);
      const isActive =
        current.kind === "categorical"
          ? current.values.length > 0
          : Boolean(current.value || current.valueMax);
      if (isActive) ids.add(fieldId);
    }
    if (builderDraft.fieldId) ids.add(builderDraft.fieldId);
    return ids;
  }, [builderDraft.fieldId, getCurrentFieldRule]);

  const selectableQueryBuilderPills = useMemo(
    () =>
      queryBuilderPills.filter(
        (pill) =>
          availableFieldIds.has(pill.fieldId) &&
          isFieldAvailable(pill.fieldId, inferredAccountType, activeFieldIds)
      ),
    [activeFieldIds, availableFieldIds, inferredAccountType, queryBuilderPills]
  );

  const activeQueryExpressions = useMemo(() => {
    return queryBuilderPills
      .map((pill) => {
        const current = getCurrentFieldRule(pill.fieldId);
        if (pill.kind === "categorical") {
          const { includeValues, excludeValues } = current;
          if (includeValues.length === 0 && excludeValues.length === 0) return null;
          const options = categoricalOptionsByFieldId[pill.fieldId] ?? [];
          const summarize = (vals: string[]) =>
            vals.map((v) => options.find((o) => o.value === v)?.label ?? formatCommonFollowersFacetValue(v)).join(", ");
          const parts: string[] = [];
          const descriptor = QE_FIELD_BY_ID[pill.fieldId];
          const hasExcludeSupport = Boolean(descriptor?.apiExcludeKey);
          if (includeValues.length > 0) {
            const valueStr = summarize(includeValues);
            if (includeValues.length === 1 && !hasExcludeSupport) {
              parts.push(`is ${valueStr}`);
            } else if (pill.fieldId === "tags" && getIncludeMode(builderFilters) === "all") {
              parts.push(`include all ${valueStr}`);
            } else {
              parts.push(`include ${valueStr}`);
            }
          }
          if (excludeValues.length > 0) {
            parts.push(`exclude ${summarize(excludeValues)}`);
          }
          return {
            fieldId: pill.fieldId,
            text: `${pill.label} ${parts.join(" • ")}`,
          };
        }

        if (pill.kind === "numeric") {
          if (!current.value && !current.valueMax) return null;
          if (current.operator === "equals") {
            return { fieldId: pill.fieldId, text: `${pill.label} equals ${current.value}` };
          }
          if (current.operator === "gte") {
            return { fieldId: pill.fieldId, text: `${pill.label} is more than ${current.value}` };
          }
          if (current.operator === "lte") {
            return { fieldId: pill.fieldId, text: `${pill.label} is less than ${current.valueMax || current.value}` };
          }
          return {
            fieldId: pill.fieldId,
            text: `${pill.label} is between ${current.value || "?"} and ${current.valueMax || "?"}`,
          };
        }

        if (!current.value) return null;
        return {
          fieldId: pill.fieldId,
          text: `${pill.label} ${OPERATOR_LABELS[current.operator]} ${current.value}`,
        };
      })
      .filter((item): item is { fieldId: CommonFollowersQueryFieldId; text: string } => Boolean(item));
  }, [builderFilters, categoricalOptionsByFieldId, getCurrentFieldRule, queryBuilderPills]);

  const queryBuilderPillByFieldId = useMemo(
    () => new Map(queryBuilderPills.map((pill) => [pill.fieldId, pill])),
    [queryBuilderPills]
  );
  const filterSummaryByFieldId = useMemo(() => {
    const entries: Array<[CommonFollowersQueryFieldId, string]> = [];

    for (const pill of queryBuilderPills) {
      const current = getCurrentFieldRule(pill.fieldId);

      if (pill.kind === "categorical") {
        const { includeValues, excludeValues } = current;
        if (includeValues.length === 0 && excludeValues.length === 0) continue;
        const options = categoricalOptionsByFieldId[pill.fieldId] ?? [];
        const summarize = (vals: string[]) =>
          vals.map((v) => options.find((o) => o.value === v)?.label ?? formatCommonFollowersFacetValue(v)).join(", ");
        const parts: string[] = [];
        if (includeValues.length > 0) {
          const descriptor = QE_FIELD_BY_ID[pill.fieldId];
          const hasExcludeSupport = Boolean(descriptor?.apiExcludeKey);
          const valueStr = summarize(includeValues);
          if (includeValues.length === 1 && !hasExcludeSupport) {
            parts.push(`is ${valueStr}`);
          } else if (pill.fieldId === "tags" && getIncludeMode(builderFilters) === "all") {
            parts.push(`include all ${valueStr}`);
          } else {
            parts.push(`include ${valueStr}`);
          }
        }
        if (excludeValues.length > 0) {
          parts.push(`exclude ${summarize(excludeValues)}`);
        }
        entries.push([pill.fieldId, parts.join(" • ")]);
        continue;
      }

      if (pill.kind === "numeric") {
        if (!current.value && !current.valueMax) continue;
        if (current.operator === "equals") {
          entries.push([pill.fieldId, `equals ${current.value}`]);
          continue;
        }
        if (current.operator === "gte") {
          entries.push([pill.fieldId, `is more than ${current.value}`]);
          continue;
        }
        if (current.operator === "lte") {
          entries.push([pill.fieldId, `is less than ${current.valueMax || current.value}`]);
          continue;
        }
        entries.push([
          pill.fieldId,
          `is between ${current.value || "?"} and ${current.valueMax || "?"}`,
        ]);
        continue;
      }

      if (!current.value) continue;
      entries.push([pill.fieldId, `${OPERATOR_LABELS[current.operator]} ${current.value}`]);
    }

    return new Map(entries);
  }, [builderFilters, categoricalOptionsByFieldId, getCurrentFieldRule, queryBuilderPills]);
  const activeExtraFieldIds = useMemo(
    () =>
      queryBuilderPills
        .filter(
          (pill) =>
            !DEFAULT_VISIBLE_FILTER_FIELD_IDS.has(pill.fieldId) &&
            Boolean(filterSummaryByFieldId.get(pill.fieldId))
        )
        .map((pill) => pill.fieldId),
    [filterSummaryByFieldId, queryBuilderPills]
  );
  const renderedFilterPills = useMemo<RenderedFilterPill[]>(() => {
    const visibleIds = [...new Set([...extraVisibleFieldIds, ...activeExtraFieldIds])];
    const basePills: RenderedFilterPill[] = visibleFilterPills.map((pill) => ({
      fieldId: pill.fieldId as CommonFollowersQueryFieldId,
      label: pill.label,
      icon: pill.icon,
      summary: pill.summary,
      active: pill.active,
      isDefault: true,
      kind: queryBuilderPillByFieldId.get(pill.fieldId)?.kind ?? "categorical",
    }));
    const extraPills: RenderedFilterPill[] = [];

    for (const fieldId of visibleIds) {
      const descriptor = queryBuilderPillByFieldId.get(fieldId);
      if (!descriptor) continue;
      extraPills.push({
        fieldId,
        label: descriptor.label,
        icon: getDirectoryFilterFieldIcon(fieldId),
        summary: filterSummaryByFieldId.get(fieldId) ?? null,
        active: Boolean(filterSummaryByFieldId.get(fieldId)),
        isDefault: false,
        kind: descriptor.kind,
      });
    }

    return [...basePills, ...extraPills];
  }, [activeExtraFieldIds, extraVisibleFieldIds, filterSummaryByFieldId, queryBuilderPillByFieldId, visibleFilterPills]);
  const quickAccessFilterPills = useMemo(
    () => renderedFilterPills,
    [renderedFilterPills]
  );
  const renderedFilterPillByFieldId = useMemo(
    () => new Map(renderedFilterPills.map((pill) => [pill.fieldId, pill] as const)),
    [renderedFilterPills]
  );
  const inlineManagedFieldIdSet = useMemo(
    () => new Set(renderedFilterPills.map((pill) => pill.fieldId)),
    [renderedFilterPills]
  );
  const rowBuilderFilterTypeById = useMemo(
    () => new Map(rowBuilderFilterTypes.map((filterType) => [filterType.id, filterType] as const)),
    [rowBuilderFilterTypes]
  );
  const appliedLogicDisplayState = useMemo(
    () => splitAppliedLogicDisplayNodes(rowBuilderQuery.children, DEFAULT_VISIBLE_FILTER_FIELD_IDS),
    [rowBuilderQuery]
  );
  const appliedLogicDisplayNodes = useMemo(
    () =>
      buildAppliedLogicDisplayNodes(
        appliedLogicDisplayState.remainingNodes,
        rowBuilderFilterTypeById
      ),
    [appliedLogicDisplayState.remainingNodes, rowBuilderFilterTypeById]
  );
  const showAppliedLogicRow = false;
  const hasAppliedLogicDisplay = showAppliedLogicRow && appliedLogicDisplayNodes.length > 0;
  const appliedLogicFieldIds = useMemo(
    () => collectAppliedLogicDisplayFieldIds(appliedLogicDisplayNodes),
    [appliedLogicDisplayNodes]
  );
  const unresolvedAdvancedFilterChips = useMemo(
    () =>
      advancedFilterChips.filter((chip) => {
        if (chip.id === "boolean|is_verified" || chip.id === "boolean|is_smart_follower") return false;
        const fieldId = getChipFieldId(chip.id);
        return !fieldId || !inlineManagedFieldIdSet.has(fieldId);
      }),
    [advancedFilterChips, inlineManagedFieldIdSet]
  );
  const topLaneFilterPills = useMemo(
    () =>
      hasAppliedLogicDisplay
        ? renderedFilterPills.filter(
            (pill) => pill.isDefault && !appliedLogicFieldIds.has(pill.fieldId)
          )
        : quickAccessFilterPills,
    [appliedLogicFieldIds, hasAppliedLogicDisplay, quickAccessFilterPills, renderedFilterPills]
  );
  const filterPickerSections = useMemo(() => {
    const availablePillsByFieldId = new Map(
      queryBuilderPills
        .filter((pill) => availableFieldIds.has(pill.fieldId))
        .map((pill) => [pill.fieldId, pill] as const)
    );

    const comingSoonFieldById = new Map(
      FIELD_REGISTRY.filter((d) => d.comingSoon).map((d) => [d.id, d])
    );

    return FILTER_PICKER_SECTION_CONFIG.map((section) => ({
      ...section,
      fields: section.fieldIds.flatMap((fieldId) => {
        const pill = availablePillsByFieldId.get(fieldId);
        if (pill) {
          return [
            {
              ...pill,
              icon: getDirectoryFilterFieldIcon(fieldId),
              menuLabel: FILTER_PICKER_LABEL_OVERRIDES[fieldId] ?? pill.label,
              comingSoon: false,
            },
          ];
        }
        // Show coming-soon fields in the picker as disabled
        const csDescriptor = comingSoonFieldById.get(fieldId as CommonFollowersQueryFieldId);
        if (csDescriptor && availableFieldIds.has(fieldId as CommonFollowersQueryFieldId)) {
          return [
            {
              fieldId: fieldId as CommonFollowersQueryFieldId,
              label: csDescriptor.label,
              icon: getDirectoryFilterFieldIcon(fieldId),
              menuLabel: FILTER_PICKER_LABEL_OVERRIDES[fieldId] ?? csDescriptor.label,
              kind: csDescriptor.kind,
              active: false,
              activeCount: 0,
              summary: null,
              comingSoon: true,
            },
          ];
        }
        return [];
      }),
    })).filter((section) => section.fields.length > 0);
  }, [availableFieldIds, queryBuilderPills]);
  const openFieldEditor = useCallback(
    (fieldId: CommonFollowersQueryFieldId, source: "bar" | "expr" = "bar") => {
      const current = getCurrentFieldRule(fieldId);
      const kind = getFieldKind(fieldId);
      const typedFieldId = fieldId as CommonFollowersCategoricalFieldId;
      const includeValues =
        kind === "categorical" ? getFieldIncludeValues(builderFilters, typedFieldId) : [];
      const excludeValues =
        kind === "categorical" ? getFieldExcludeValues(builderFilters, typedFieldId) : [];
      const includeMode =
        kind === "categorical" && fieldId === "tags" ? getIncludeMode(builderFilters) : "any";

      const followsIncludeAccounts =
        fieldId === "follows" ? includeValues.map((h) => ({ handle: h })) : [];
      const followsExcludeAccounts =
        fieldId === "follows" ? excludeValues.map((h) => ({ handle: h })) : [];

      setEditingFieldId(fieldId);
      setEditingFieldSource(source);
      setEditingFieldDraft({
        fieldId,
        operator: current.operator,
        values: [...current.values],
        includeValues: [...includeValues],
        excludeValues: [...excludeValues],
        includeMode,
        value: current.value,
        valueMax: current.valueMax,
        followsIncludeAccounts,
        followsExcludeAccounts,
      });
    },
    [builderFilters, getCurrentFieldRule]
  );
  const closeFieldEditor = useCallback(() => {
    setEditingFieldId(null);
    setEditingFieldSource(null);
    setEditingFieldDraft({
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
    });
  }, []);
  const commitEditingField = useCallback(() => {
    if (!editingFieldId) return;

    const kind = getFieldKind(editingFieldId);

    // Follows field: send author_ids directly (resolved at selection time)
    if (editingFieldId === "follows") {
      const includeAccounts = editingFieldDraft.followsIncludeAccounts;
      const excludeAccounts = editingFieldDraft.followsExcludeAccounts;
      const includeHandles = includeAccounts.map((a) => a.handle).filter(Boolean);
      const excludeHandles = excludeAccounts.map((a) => a.handle).filter(Boolean);
      const includeIds = includeAccounts.map((a) => a.authorId).filter(Boolean) as string[];
      const excludeIds = excludeAccounts.map((a) => a.authorId).filter(Boolean) as string[];
      const nextFilters = (prev: CommonFollowersFilters): CommonFollowersFilters =>
        sanitizeCommonFollowersFilters({
          ...prev,
          follows_handles: includeHandles.length > 0 ? includeHandles.join(",") : undefined,
          not_follows_handles: excludeHandles.length > 0 ? excludeHandles.join(",") : undefined,
          follows_author_ids: includeIds.length > 0 ? includeIds.join(",") : undefined,
          not_follows_author_ids: excludeIds.length > 0 ? excludeIds.join(",") : undefined,
        });
      setCommonFollowerFilters(nextFilters);
      setBuilderFilters(nextFilters);
      closeFieldEditor();
      return;
    }

    if (kind === "categorical") {
      const nextFilters = (prev: CommonFollowersFilters) =>
        sanitizeCommonFollowersFilters(
          withFieldFilters(
            prev,
            editingFieldId as CommonFollowersCategoricalFieldId,
            editingFieldDraft.includeValues,
            editingFieldDraft.excludeValues,
            { includeMode: editingFieldDraft.includeMode }
          )
        );
      setCommonFollowerFilters(nextFilters);
      setBuilderFilters(nextFilters);
      closeFieldEditor();
      return;
    }

    if (!editingFieldDraft.operator) return;
    const nextFilters = (prev: CommonFollowersFilters) =>
      sanitizeCommonFollowersFilters(
        upsertCommonFollowersFieldRule(prev, editingFieldId, editingFieldDraft.operator!, editingFieldDraft)
      );

    setCommonFollowerFilters(nextFilters);
    setBuilderFilters(nextFilters);
    closeFieldEditor();
  }, [closeFieldEditor, editingFieldDraft, editingFieldId]);
  const clearFilterField = useCallback(
    (fieldId: CommonFollowersQueryFieldId) => {
      const nextFilters = (prev: CommonFollowersFilters) => {
        const cleared = sanitizeCommonFollowersFilters(clearCommonFollowersFieldRule(prev, fieldId));
        if (fieldId === "follows") {
          delete (cleared as Record<string, unknown>).follows_author_ids;
          delete (cleared as Record<string, unknown>).not_follows_author_ids;
        }
        return cleared;
      };

      setCommonFollowerFilters(nextFilters);
      setBuilderFilters(nextFilters);
      if (!DEFAULT_VISIBLE_FILTER_FIELD_IDS.has(fieldId)) {
        setExtraVisibleFieldIds((prev) => prev.filter((id) => id !== fieldId));
      }
      if (editingFieldId === fieldId) closeFieldEditor();
    },
    [closeFieldEditor, editingFieldId]
  );
  const handleSimpleEntityTypeSelect = useCallback(
    (nextValue: (typeof SIMPLE_ENTITY_TYPE_OPTIONS)[number]["value"]) => {
      if (nextValue === "all") {
        clearFilterField("entity_type");
        closeFieldEditor();
        return;
      }

      const nextFilters = (prev: CommonFollowersFilters) =>
        sanitizeCommonFollowersFilters(
          upsertCommonFollowersFieldRule(prev, "entity_type", "includes_any", {
            values: [nextValue],
            value: "",
            valueMax: "",
          })
        );

      setCommonFollowerFilters(nextFilters);
      setBuilderFilters(nextFilters);
      closeFieldEditor();
    },
    [clearFilterField, closeFieldEditor]
  );
  const handleSelectFilterField = useCallback(
    (fieldId: CommonFollowersQueryFieldId) => {
      if (!DEFAULT_VISIBLE_FILTER_FIELD_IDS.has(fieldId)) {
        setExtraVisibleFieldIds((prev) => (prev.includes(fieldId) ? prev : [...prev, fieldId]));
      }
      setFilterMenuOpen(false);
      openFieldEditor(fieldId);
    },
    [openFieldEditor]
  );
  const suggestedFilterPills = useMemo(() => {
    return selectableQueryBuilderPills;
  }, [selectableQueryBuilderPills]);
  const isDraftEmpty = !builderDraft.fieldId &&
    !builderDraft.operator &&
    builderDraft.values.length === 0 &&
    !builderDraft.value &&
    !builderDraft.valueMax;
  const showPendingLogicPill = activeQueryExpressions.length > 0 && !isEditingBuilderClause;

  useEffect(() => {
    setBuilderJoiners((prev) => {
      if (activeQueryExpressions.length < 2) {
        return Object.keys(prev).length === 0 ? prev : {};
      }
      const validKeys = new Set(
        activeQueryExpressions.slice(0, -1).map((expression) => expression.fieldId)
      );
      const nextEntries = Object.entries(prev).filter(([key]) => validKeys.has(key));
      if (nextEntries.length === Object.keys(prev).length) return prev;
      return Object.fromEntries(nextEntries) as Record<string, "AND" | "OR">;
    });
  }, [activeQueryExpressions]);

  const builderFieldDescriptor = builderDraft.fieldId ? QE_FIELD_BY_ID[builderDraft.fieldId] : null;
  const builderFieldKind = builderDraft.fieldId ? getFieldKind(builderDraft.fieldId) : null;
  const isAccountSuggestionField = Boolean(builderFieldDescriptor?.supportsAccountSearch);
  const isHandleSuggestionField = builderDraft.fieldId === "handle";
  const isCategoricalAccountSuggestionField =
    builderFieldKind === "categorical" && isAccountSuggestionField;

  useEffect(() => {
    if (
      !builderOpen ||
      builderStep !== "value" ||
      !isAccountSuggestionField ||
      builderQuery.trim().length < 2
    ) {
      setBuilderSuggestionsLoading(false);
      setBuilderAccountSuggestions([]);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setBuilderSuggestionsLoading(true);
      try {
        const token = await getClerkToken();
        const headers: HeadersInit = { Accept: "application/json" };
        if (token) headers.Authorization = `Bearer ${token}`;

        const response = await fetch(
          `/api/user/search-authors?search_term=${encodeURIComponent(
            builderQuery.trim()
          )}&limit=12&start=0`,
          { signal: controller.signal, headers }
        );
        if (!response.ok) throw new Error(`Search failed: ${response.status}`);

        const data = await response.json();
        const seen = new Set<string>();
        const options: FieldOption[] = [];

        for (const item of (data?.result ?? []) as SearchAuthorApiResult[]) {
          const handle = (item.author_handle ?? "").replace(/^@/, "").trim();
          if (!handle) continue;
          const valueKey = handle.toLowerCase();
          if (seen.has(valueKey)) continue;
          seen.add(valueKey);
          const displayHandle = `@${handle}`;
          const name = (item.name ?? "").trim();
          options.push({
            value: handle,
            label:
              name && name.toLowerCase() !== handle.toLowerCase()
                ? `${name} (${displayHandle})`
                : displayHandle,
          });
        }

        setBuilderAccountSuggestions(options);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        setBuilderAccountSuggestions([]);
      } finally {
        if (!controller.signal.aborted) {
          setBuilderSuggestionsLoading(false);
        }
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [builderOpen, builderQuery, builderStep, isAccountSuggestionField]);

  const builderOperatorOptions = useMemo<CommonFollowersRuleOperator[]>(() => {
    if (!builderDraft.fieldId) return [];
    const options = getAllowedOperatorsForField(builderDraft.fieldId);
    return options.length ? options : ["includes_any"];
  }, [builderDraft.fieldId]);

  const builderValueOptions = useMemo<FieldOption[]>(() => {
    if (!builderDraft.fieldId || builderFieldKind !== "categorical") return [];
    const localOptions = categoricalOptionsByFieldId[builderDraft.fieldId] ?? [];
    if (!isCategoricalAccountSuggestionField) {
      return localOptions;
    }

    const merged = [...builderAccountSuggestions, ...localOptions];
    const seen = new Set<string>();
    return merged.filter((option) => {
      const key = option.value.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [
    builderAccountSuggestions,
    builderDraft.fieldId,
    builderFieldKind,
    categoricalOptionsByFieldId,
    isCategoricalAccountSuggestionField,
  ]);

  const builderListOptions = useMemo<BuilderListOption[]>(() => {
    const query = builderQuery.trim().toLowerCase();

    if (builderStep === "logic") {
      return (["AND", "OR"] as const)
        .filter((logic) => !query || logic.toLowerCase().includes(query))
        .map((logic) => ({
          id: `logic-${logic}`,
          value: logic,
          label: logic.toLowerCase(),
          selected: builderNextLogic === logic,
        }));
    }

    if (builderStep === "field") {
      return selectableQueryBuilderPills
        .filter((pill) => !query || pill.label.toLowerCase().includes(query))
        .map((pill) => ({
          id: `field-${pill.fieldId}`,
          value: pill.fieldId,
          label: pill.label,
          group: QE_FIELD_BY_ID[pill.fieldId]?.group ?? (pill.kind === "categorical" ? "Categories" : pill.kind === "numeric" ? "Metrics" : "Text"),
        }));
    }

    if (builderStep === "operator") {
      return builderOperatorOptions
        .filter((operator) => !query || OPERATOR_LABELS[operator].toLowerCase().includes(query))
        .map((operator) => ({
          id: `op-${operator}`,
          value: operator,
          label: OPERATOR_LABELS[operator],
          selected: builderDraft.operator === operator,
        }));
    }

    if (builderStep === "value" && builderFieldKind === "text" && isHandleSuggestionField) {
      const queryValue = builderQuery.trim().replace(/^@/, "");
      const mapped = builderAccountSuggestions
        .filter(
          (option) =>
            !query ||
            option.label.toLowerCase().includes(query) ||
            option.value.toLowerCase().includes(query)
        )
        .map((option) => ({
          id: `handle-${option.value}`,
          value: option.value,
          label: option.label,
          selected: builderDraft.value.toLowerCase() === option.value.toLowerCase(),
        }));

      if (
        queryValue &&
        !mapped.some((option) => option.value.toLowerCase() === queryValue.toLowerCase())
      ) {
        mapped.unshift({
          id: `handle-custom-${queryValue.toLowerCase()}`,
          value: `__custom__:${queryValue}`,
          label: `Use "@${queryValue}"`,
          selected: false,
        });
      }

      return mapped;
    }

    if (builderFieldKind !== "categorical") {
      return [];
    }

    const mapped = builderValueOptions
      .filter(
        (option) =>
          !query ||
          option.label.toLowerCase().includes(query) ||
          option.value.toLowerCase().includes(query)
      )
      .map((option) => ({
        id: `value-${option.value}`,
        value: option.value,
        label: option.label,
        selected: builderDraft.values.includes(option.value),
      }));

    if (
      query &&
      !builderValueOptions.some(
        (option) =>
          option.value.toLowerCase() === query || option.label.toLowerCase() === query
      )
    ) {
      const customInput = isCategoricalAccountSuggestionField
        ? builderQuery.trim().replace(/^@/, "")
        : builderQuery.trim();
      mapped.unshift({
        id: `value-custom-${query}`,
        value: `__custom__:${customInput}`,
        label: isCategoricalAccountSuggestionField
          ? `Use "@${customInput}"`
          : `Use "${builderQuery.trim()}"`,
        selected: false,
      });
    }

    return mapped;
  }, [
    builderDraft.operator,
    builderDraft.value,
    builderDraft.values,
    builderFieldKind,
    builderOperatorOptions,
    builderAccountSuggestions,
    builderQuery,
    builderStep,
    builderNextLogic,
    builderValueOptions,
    isCategoricalAccountSuggestionField,
    isHandleSuggestionField,
    selectableQueryBuilderPills,
  ]);

  const inlineOperatorHints = useMemo(() => {
    if (!builderDraft.fieldId || builderDraft.operator) return [];
    return builderOperatorOptions.slice(0, 3);
  }, [builderDraft.fieldId, builderDraft.operator, builderOperatorOptions]);

  const shouldShowSuggestedFieldPills = useMemo(() => {
    if (activeQueryExpressions.length > 0) return false;
    if (builderDraft.values.length > 0) return false;
    if (builderDraft.value.trim().length > 0) return false;
    if (builderDraft.valueMax.trim().length > 0) return false;
    return suggestedFilterPills.length > 0;
  }, [
    activeQueryExpressions.length,
    builderDraft.value,
    builderDraft.valueMax,
    builderDraft.values.length,
    suggestedFilterPills.length,
  ]);

  useEffect(() => {
    setBuilderCursor(0);
  }, [builderStep, builderQuery, builderDraft.fieldId, builderDraft.operator, builderListOptions.length]);

  const canApplyBuilderDraft = useMemo(() => {
    if (!builderDraft.fieldId || !builderDraft.operator) return false;
    if (builderFieldKind === "categorical") return builderDraft.values.length > 0;
    if (builderFieldKind === "text") return builderDraft.value.trim().length > 0;
    if (builderDraft.operator === "between") {
      return builderDraft.value.trim().length > 0 || builderDraft.valueMax.trim().length > 0;
    }
    if (builderDraft.operator === "lte") {
      return builderDraft.valueMax.trim().length > 0 || builderDraft.value.trim().length > 0;
    }
    return builderDraft.value.trim().length > 0;
  }, [builderDraft, builderFieldKind]);

  const resetBuilderDraft = useCallback(
    (nextOpen: boolean = true, nextStep?: BuilderStep) => {
      setIsEditingBuilderClause(false);
      setBuilderDraft({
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
      });
      setBuilderQuery("");
      setBuilderStep(nextStep ?? (activeQueryExpressions.length > 0 ? "logic" : "field"));
      setBuilderOpen(nextOpen);
      setTimeout(() => builderInputRef.current?.focus(), 0);
    },
    [activeQueryExpressions.length]
  );

  useEffect(() => {
    if (!builderDraft.fieldId) return;
    const fieldStillAvailable =
      availableFieldIds.has(builderDraft.fieldId) &&
      isFieldAvailable(builderDraft.fieldId, inferredAccountType, activeFieldIds);
    if (fieldStillAvailable) return;
    setBuilderDraft({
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
    });
    setIsEditingBuilderClause(false);
    setBuilderStep("field");
    setBuilderQuery("");
  }, [activeFieldIds, availableFieldIds, builderDraft.fieldId, inferredAccountType]);

  const applyBuilderDraft = useCallback(() => {
    if (!builderDraft.fieldId || !builderDraft.operator || !canApplyBuilderDraft) return;
    if (!isEditingBuilderClause && activeQueryExpressions.length > 0) {
      const previous = activeQueryExpressions[activeQueryExpressions.length - 1];
      if (previous) {
        setBuilderJoiners((prev) => ({ ...prev, [previous.fieldId]: builderNextLogic }));
      }
    }
    applyFieldRule(builderDraft.fieldId, builderDraft.operator, {
      values: builderDraft.values,
      value: builderDraft.value,
      valueMax: builderDraft.valueMax,
    });
    resetBuilderDraft(true, "logic");
  }, [
    activeQueryExpressions,
    applyFieldRule,
    builderDraft,
    builderNextLogic,
    canApplyBuilderDraft,
    isEditingBuilderClause,
    resetBuilderDraft,
  ]);

  const runQueryBuilder = useCallback(() => {
    setCommonFollowerFilters(builderFilters);
    setBuilderOpen(false);
  }, [builderFilters]);

  const clearQuickBuilder = useCallback(() => {
    setBuilderFilters({});
    setBuilderJoiners({});
    setBuilderDraft({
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
    });
    setIsEditingBuilderClause(false);
    setBuilderStep("field");
    setBuilderQuery("");
    setBuilderOpen(false);
  }, []);

  const clearNaturalBuilder = useCallback(() => {
    setNaturalLanguageInput("");
    setNaturalLanguageFeedback(null);
  }, []);

  const clearRowBuilder = useCallback(() => {
    const emptyRowRules = [ROW_BUILDER_EMPTY_RULE()];
    setRowBuilderRules(emptyRowRules);
    setRowBuilderQuery(rulesToQuery(emptyRowRules, rowBuilderFilterTypes));
    const nextFilters = buildNextRowBuilderFilters(emptyRowRules);
    setBuilderFilters(nextFilters);
    setCommonFollowerFilters(nextFilters);
  }, [buildNextRowBuilderFilters, rowBuilderFilterTypes]);

  const startDraftForField = useCallback((fieldId: CommonFollowersQueryFieldId) => {
    setIsEditingBuilderClause(false);
    setBuilderDraft({
      fieldId,
      operator: null,
      values: [],
      includeValues: [],
      excludeValues: [],
      includeMode: "any",
      value: "",
      valueMax: "",
      followsIncludeAccounts: [],
      followsExcludeAccounts: [],
    });
    setBuilderStep("operator");
    setBuilderQuery("");
    setBuilderOpen(true);
    setTimeout(() => builderInputRef.current?.focus(), 0);
  }, []);

  const selectBuilderListOption = useCallback(
    (option: BuilderListOption) => {
      if (builderStep === "logic") {
        const logic = option.value as "AND" | "OR";
        setIsEditingBuilderClause(false);
        setBuilderNextLogic(logic);
        setBuilderStep("field");
        setBuilderQuery("");
        return;
      }

      if (builderStep === "field") {
        const fieldId = option.value as CommonFollowersQueryFieldId;
        startDraftForField(fieldId);
        return;
      }

      if (builderStep === "operator") {
        const operator = option.value as CommonFollowersRuleOperator;
        const fieldId = builderDraft.fieldId;
        if (!fieldId) return;
        const current = getCurrentFieldRule(fieldId);
        setBuilderDraft((prev) => ({
          ...prev,
          operator,
          values:
            current.kind === "categorical" && current.operator === operator
              ? current.values
              : [],
          value:
            current.kind !== "categorical" &&
            (current.operator === operator ||
              (current.operator === "between" &&
                (operator === "gte" || operator === "lte" || operator === "equals")))
              ? current.value
              : "",
          valueMax:
            current.kind === "numeric" &&
            (current.operator === operator || operator === "between")
              ? current.valueMax
              : "",
        }));
        setBuilderStep("value");
        setBuilderQuery("");
        return;
      }

      if (builderFieldKind === "text") {
        const rawValue = option.value.startsWith("__custom__:")
          ? option.value.replace("__custom__:", "")
          : option.value;
        setBuilderDraft((prev) => ({
          ...prev,
          value: builderDraft.fieldId === "handle" ? rawValue.replace(/^@/, "") : rawValue,
        }));
        setBuilderQuery("");
        return;
      }

      if (builderFieldKind !== "categorical") return;
      const rawValue = option.value.startsWith("__custom__:")
        ? option.value.replace("__custom__:", "")
        : option.value;
      const normalizedValue =
        builderDraft.fieldId && QE_FIELD_BY_ID[builderDraft.fieldId]?.supportsAccountSearch
          ? rawValue.replace(/^@/, "")
          : rawValue;
      setBuilderDraft((prev) => {
        const exists = prev.values.includes(normalizedValue);
        return {
          ...prev,
          values: exists
            ? prev.values.filter((item) => item !== normalizedValue)
            : [...prev.values, normalizedValue],
        };
      });
      setBuilderQuery("");
    },
    [builderDraft.fieldId, builderFieldKind, builderStep, getCurrentFieldRule, startDraftForField]
  );

  const handleBuilderKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Escape") {
        setBuilderOpen(false);
        return;
      }

      if (!builderOpen && (event.key === "ArrowDown" || event.key === "Enter")) {
        setBuilderOpen(true);
        return;
      }

      if (event.key === "Backspace" && builderQuery.length === 0) {
        if (builderStep === "value") {
          if (builderFieldKind === "categorical" && builderDraft.values.length > 0) {
            event.preventDefault();
            setBuilderDraft((prev) => ({ ...prev, values: prev.values.slice(0, -1) }));
            return;
          }
          if (builderFieldKind !== "categorical" && (builderDraft.valueMax || builderDraft.value)) {
            event.preventDefault();
            setBuilderDraft((prev) => ({ ...prev, value: "", valueMax: "" }));
            return;
          }
          event.preventDefault();
          setBuilderStep("operator");
          setBuilderDraft((prev) => ({ ...prev, operator: null }));
          return;
        }

        if (builderStep === "operator" && builderDraft.fieldId) {
          event.preventDefault();
          setBuilderStep(activeQueryExpressions.length > 0 ? "logic" : "field");
          setBuilderDraft((prev) => ({
            ...prev,
            fieldId: null,
            operator: null,
            values: [],
            value: "",
            valueMax: "",
          }));
          return;
        }
      }

      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault();
        applyBuilderDraft();
        return;
      }

      if (builderListOptions.length === 0) {
        if (event.key === "Enter" && builderStep === "value" && builderFieldKind !== "categorical") {
          event.preventDefault();
          applyBuilderDraft();
        }
        return;
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        setBuilderCursor((prev) => (prev + 1) % builderListOptions.length);
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        setBuilderCursor((prev) => (prev - 1 + builderListOptions.length) % builderListOptions.length);
        return;
      }

      if (event.key === "Enter") {
        event.preventDefault();
        const target = builderListOptions[builderCursor];
        if (target) selectBuilderListOption(target);
      }
    },
    [
      applyBuilderDraft,
      builderCursor,
      builderDraft,
      builderFieldKind,
      builderListOptions,
      builderOpen,
      builderQuery.length,
      builderStep,
      activeQueryExpressions.length,
      selectBuilderListOption,
    ]
  );

  useEffect(() => {
    if (!builderOpen) return;

    const handlePointerDownOutside = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (builderRootRef.current?.contains(target)) return;
      setBuilderOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDownOutside, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDownOutside, true);
    };
  }, [builderOpen]);

  const tableSummaryNode = useMemo(
    () => (
      <div
        className="inline-flex items-center gap-3 !text-[13px] !font-normal"
        style={{ fontSize: 13, fontWeight: 400, lineHeight: "18px" }}
      >
        <TableSummaryMetric
          value={filteredAccountCount.toLocaleString()}
          label={filteredAccountCount === 1 ? "account" : "accounts"}
        />
        <span className="text-tertiary-text">•</span>
        <TableSummaryMetric
          value={activeFilterCount.toLocaleString()}
          label={activeFilterCount === 1 ? "filter applied" : "filters applied"}
        />
      </div>
    ),
    [filteredAccountCount, activeFilterCount]
  );

  const renderAppliedLogicNodes = (
    nodes: AppliedLogicDisplayNode[],
    depth = 0
  ): React.ReactNode => {
    if (nodes.length === 0) return null;

    return (
      <div
        className={cn(
          "flex flex-wrap items-center gap-2.5",
          depth > 0 &&
            "rounded-[24px] border px-3 py-2",
          depth > 0 &&
            APPLIED_LOGIC_GROUP_SURFACES[
              Math.min(depth - 1, APPLIED_LOGIC_GROUP_SURFACES.length - 1)
            ]
        )}
      >
        {nodes.map((node, index) => {
          const joinToneClass = APPLIED_LOGIC_JOIN_TONES[node.joinWithPrev];
          const pillMeta =
            node.type === "condition"
              ? renderedFilterPillByFieldId.get(node.fieldId)
              : null;
          const Icon =
            node.type === "condition"
              ? pillMeta?.icon ?? getDirectoryFilterFieldIcon(node.fieldId)
              : null;

          return (
            <div key={node.id} className="contents">
              {index > 0 ? (
                <span
                  className={cn(
                    "inline-flex h-7 items-center rounded-full border px-3 text-[11px] font-bold uppercase tracking-[0.18em]",
                    joinToneClass
                  )}
                >
                  {node.joinWithPrev.toUpperCase()}
                </span>
              ) : null}

              {node.type === "condition" ? (
                pillMeta ? (
                  <Popover
                    open={editingFieldId === node.fieldId && editingFieldSource === "expr"}
                    onOpenChange={(open) => {
                      if (open) openFieldEditor(node.fieldId, "expr");
                      else if (editingFieldId === node.fieldId) closeFieldEditor();
                    }}
                  >
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        className="table-chip inline-flex h-8 max-w-full items-center gap-2 rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-3 text-left shadow-[var(--table-chip-shadow)] transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]"
                        aria-label={`Edit ${node.label} filter`}
                      >
                        {Icon ? (
                          <Icon className="h-3.5 w-3.5 shrink-0 text-tertiary-text" />
                        ) : null}
                        <span className="shrink-0 text-[13px] font-body font-medium leading-4 text-primary-text">
                          {node.label}
                        </span>
                        <span className="h-4 w-px shrink-0 bg-[var(--table-chip-border)]" />
                        <span className="truncate text-[13px] font-body font-medium leading-4 text-secondary-text">
                          {node.summary}
                        </span>
                      </button>
                    </PopoverTrigger>
                    {renderInlineFilterPopoverContent(pillMeta)}
                  </Popover>
                ) : (
                  <button
                    type="button"
                    onClick={() => openFieldEditor(node.fieldId, "expr")}
                    className="table-chip inline-flex h-8 max-w-full items-center gap-2 rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-3 text-left shadow-[var(--table-chip-shadow)] transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]"
                  >
                    {Icon ? <Icon className="h-3.5 w-3.5 shrink-0 text-tertiary-text" /> : null}
                    <span className="shrink-0 text-[13px] font-body font-medium leading-4 text-primary-text">
                      {node.label}
                    </span>
                    <span className="h-4 w-px shrink-0 bg-[var(--table-chip-border)]" />
                    <span className="truncate text-[13px] font-body font-medium leading-4 text-secondary-text">
                      {node.summary}
                    </span>
                  </button>
                )
              ) : (
                renderAppliedLogicNodes(node.children, depth + 1)
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderInlineFilterPopoverContent = (pill: RenderedFilterPill) => {
    const editorOpen = editingFieldId === pill.fieldId;
    const isSimpleEntityTypePill = pill.fieldId === "entity_type";
    const fieldOptions =
      pill.kind === "categorical" ? categoricalOptionsByFieldId[pill.fieldId] ?? [] : [];
    const draftOperator = editingFieldDraft.operator ?? ("gte" as CommonFollowersRuleOperator);
    const operatorOptions = getAllowedOperatorsForField(pill.fieldId);
    const selectedEntityTypeValue = (() => {
      if (!isSimpleEntityTypePill) return "all";
      const values = parseCsv(commonFollowerFilters.entityType);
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
                const descriptor = QE_FIELD_BY_ID[pill.fieldId];
                const hasMatchMode = Boolean(descriptor?.hasMatchMode);
                const hasExclude = Boolean(descriptor?.apiExcludeKey);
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
            ) : pill.kind === "numeric" ? (
              <div className={INLINE_FILTER_EDITOR_RULE_ROW_CLASS}>
                <div className={INLINE_FILTER_EDITOR_FIELD_CLASS}>{pill.label}</div>
                <div className={INLINE_FILTER_EDITOR_CONTROLS_ROW_CLASS}>
                  <div className={INLINE_FILTER_EDITOR_OPERATOR_PANEL_CLASS}>
                    <Select
                      value={draftOperator}
                      onValueChange={(nextOperator) =>
                        setEditingFieldDraft((prev) => ({
                          ...prev,
                          operator: nextOperator as CommonFollowersRuleOperator,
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
                        {operatorOptions.map((option) => (
                          <SelectItem
                            key={option}
                            value={option}
                            showCheckIcon={false}
                            className={INLINE_FILTER_EDITOR_MENU_ITEM_CLASS}
                          >
                            {OPERATOR_LABELS[option]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className={INLINE_FILTER_EDITOR_VALUE_PANEL_CLASS}>
                    {draftOperator === "between" ? (
                      <div
                        className={cn(
                          "grid min-w-0 grid-cols-2 gap-3",
                          INLINE_FILTER_EDITOR_RANGE_WIDTH_CLASS
                        )}
                      >
                        <FilterSuggestionInput
                          value={editingFieldDraft.value}
                          onValueChange={(nextValue) =>
                            setEditingFieldDraft((prev) => ({
                              ...prev,
                              value: nextValue,
                            }))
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
                            setEditingFieldDraft((prev) => ({
                              ...prev,
                              valueMax: nextValue,
                            }))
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
                          draftOperator === "lte"
                            ? editingFieldDraft.valueMax
                            : editingFieldDraft.value
                        }
                        onValueChange={(nextValue) =>
                          setEditingFieldDraft((prev) => ({
                            ...prev,
                            value:
                              draftOperator === "lte" ? prev.value : nextValue,
                            valueMax:
                              draftOperator === "lte"
                                ? nextValue
                                : prev.valueMax,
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
            ) : (
              <div className={INLINE_FILTER_EDITOR_RULE_ROW_CLASS}>
                <div className={INLINE_FILTER_EDITOR_FIELD_CLASS}>{pill.label}</div>
                <div className={INLINE_FILTER_EDITOR_CONTROLS_ROW_CLASS}>
                  <div className={INLINE_FILTER_EDITOR_OPERATOR_PANEL_CLASS}>
                    <Select
                      value={draftOperator}
                      onValueChange={(nextOperator) =>
                        setEditingFieldDraft((prev) => ({
                          ...prev,
                          operator: nextOperator as CommonFollowersRuleOperator,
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
                        {operatorOptions.map((option) => (
                          <SelectItem
                            key={option}
                            value={option}
                            showCheckIcon={false}
                            className={INLINE_FILTER_EDITOR_MENU_ITEM_CLASS}
                          >
                            {OPERATOR_LABELS[option]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className={INLINE_FILTER_EDITOR_VALUE_PANEL_CLASS}>
                    <FilterSuggestionInput
                      value={editingFieldDraft.value}
                      onValueChange={(nextValue) =>
                        setEditingFieldDraft((prev) => ({
                          ...prev,
                          value: nextValue,
                        }))
                      }
                      suggestions={getTextInputSuggestions({
                        fieldId: pill.fieldId,
                        label: pill.label,
                      })}
                      placeholder="Value"
                      className={cn(
                        INLINE_FILTER_EDITOR_INPUT_CLASS,
                        INLINE_FILTER_EDITOR_VALUE_WIDTH_CLASS
                      )}
                    />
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

  const renderAddFilterButton = useCallback(() => (
    <div className="sm:flex-none">
      <Popover open={filterMenuOpen} onOpenChange={setFilterMenuOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="table-chip inline-flex h-8 items-center gap-2 rounded-full border border-dashed border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-3 text-[13px] font-body font-medium text-red shadow-[var(--table-chip-shadow)] transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)] hover:text-red"
          >
            <span className="text-base leading-none">+</span>
            <span>Add Filter</span>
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
              <div className="px-4 pb-2 pt-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleBooleanFilter("is_verified")}
                    aria-pressed={filterMenuVerifiedOnly}
                    className={cn(
                      "inline-flex h-9 items-center justify-center rounded-full border px-4 text-[13px] font-body font-medium leading-4 transition-colors",
                      filterMenuVerifiedOnly
                        ? "border-primary-text bg-primary-text text-primary-bg"
                        : "border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] text-secondary-text hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,white_14%)]"
                    )}
                  >
                    Verified only
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleBooleanFilter("is_smart_follower")}
                    aria-pressed={filterMenuSmartOnly}
                    className={cn(
                      "inline-flex h-9 items-center justify-center rounded-full border px-4 text-[13px] font-body font-medium leading-4 transition-colors",
                      filterMenuSmartOnly
                        ? "border-primary-text bg-primary-text text-primary-bg"
                        : "border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] text-secondary-text hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,white_14%)]"
                    )}
                  >
                    Smart only
                  </button>
                </div>
              </div>
              {filterPickerSections.map((section, index) => {
                return (
                  <div key={section.id}>
                    {index > 0 ? (
                      <div className="mx-4 my-1.5 h-px bg-neutral-border/70" />
                    ) : null}
                    <CommandGroup className="px-2 py-1">
                      {section.fields.map((field) => (
                        <CommandItem
                          key={field.fieldId}
                          onSelect={() => { if (field.comingSoon) return; handleSelectFilterField(field.fieldId); }}
                          className={field.comingSoon ? "cursor-default rounded-[16px] px-3 py-2 text-sm font-medium opacity-50" : "cursor-pointer rounded-[16px] px-3 py-2 text-sm font-medium text-primary-text hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_80%,white_20%)] focus:bg-[color-mix(in_srgb,var(--table-chip-bg)_80%,white_20%)]"}
                        >
                          <span className="flex items-center gap-2.5">
                            <field.icon className="h-4 w-4 shrink-0 text-tertiary-text" />
                            <span>{field.menuLabel}</span>
                          </span>
                          {field.comingSoon ? (
                            <span className="ml-auto rounded px-1 py-px text-[10px] font-medium bg-subtle-bg text-tertiary-text">Soon</span>
                          ) : null}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </div>
                );
              })}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  ), [filterMenuOpen, filterMenuVerifiedOnly, filterMenuSmartOnly, filterPickerSections, toggleBooleanFilter, handleSelectFilterField]);

  useEffect(() => {
    const viewportNode = viewportRef.current;
    const headerNode = headerBlockRef.current;
    const tableNode = tableAreaRef.current;
    if (!viewportNode || !headerNode || !tableNode) return;

    const updateOffset = () => {
      const viewportTop = viewportNode.getBoundingClientRect().top;
      const tableTop = tableNode.getBoundingClientRect().top;
      const nextOffset = Math.max(
        0,
        Math.ceil(tableTop - viewportTop) + MOBILE_STICKY_SCROLL_BUFFER
      );

      setMobileStickyStartOffset((previousHeight) =>
        previousHeight === nextOffset ? previousHeight : nextOffset
      );
    };

    updateOffset();

    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      updateOffset();
    });

    observer.observe(viewportNode);
    observer.observe(headerNode);
    observer.observe(tableNode);

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <PageViewport
      ref={viewportRef}
      data-testid="directory-results-viewport"
      className="table-region-fill directory-results-mobile-viewport"
      style={
        mobileStickyStartOffset > 0
          ? ({
              "--directory-mobile-scroll-offset": `${mobileStickyStartOffset}px`,
            } as CSSProperties)
          : undefined
      }
    >
      <PageSection className="section-heading px-4 pt-4 sm:px-0 sm:pt-0">
        <div ref={headerBlockRef} data-testid="directory-results-header-block">
          <PageHeader
            title={
              <span className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0b65c2]/10 text-[#0b65c2]">
                  <Globe className="size-5" />
                </span>
                Web3 Directory
              </span>
            }
            description="Discover and connect with key players in the Web3 ecosystem"
            className="mb-0"
          />
        </div>
      </PageSection>

      {/* Filter Bar + Table */}
      <PageBody className="gap-0 sm:gap-3">
        <PageSection
          data-testid="directory-results-toolbar-shell"
          className="border-b border-subtle-border px-4 pb-3 pt-0 sm:border-0 sm:px-0 sm:pb-0 sm:pt-0"
        >
          <DirectoryFilterBar
            className="gap-6"
            filterConfig={filterConfig}
            mergedFilters={filterParams}
            selectedProfession={selectedProfession}
            selectedTags={selectedTags}
            selectedAssetClass={selectedAssetClass}
            searchTerm={searchTerm}
            selectedMegaEvent={selectedMegaEvent}
            selectedEvent={selectedEvent}
            onProfessionChange={setSelectedProfession}
            onTagsChange={setSelectedTags}
            onAssetClassChange={setSelectedAssetClass}
            onSearchChange={(value) => {
              setSearchTerm(value);
              setSearchCategory("");
            }}
            searchCategories={SEARCH_CATEGORIES}
            activeSearchCategory={searchCategory}
            onSearchCategoryChange={setSearchCategory}
            onMegaEventChange={setSelectedMegaEvent}
            onEventChange={setSelectedEvent}
            table={currentTable as Ttable.Table<unknown> | null}
            hideToolbarRow={selectedAccountCount > 0}
            tableSummary={tableSummaryNode}
            filterPillsRow={
              <TooltipProvider delayDuration={150}>
                <div className="space-y-3 p-0">
                  <div className="flex flex-wrap items-center gap-2.5 text-[13px] font-body font-medium leading-4">
                    {topLaneFilterPills.map((pill) => {
                      const Icon = pill.icon;
                      const editorOpen = editingFieldId === pill.fieldId && editingFieldSource === "bar";
                      const shouldHideDefaultLabel = pill.isDefault && !pill.active;
                      const shouldHideAppliedLabel = pill.active && Boolean(pill.summary);
                      const shouldHideLabel = shouldHideDefaultLabel || shouldHideAppliedLabel;
                      const shouldShowTooltip = pill.active && shouldHideAppliedLabel;

                      return (
                        <div key={pill.fieldId} className="sm:flex-none">
                          <div
                            className={cn(
                              "table-chip inline-flex h-8 max-w-full items-center rounded-full border bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)] transition-colors",
                              pill.active
                                ? "border-[var(--table-chip-border)] text-primary-text hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]"
                                : "border-dashed border-[var(--table-chip-border)] text-secondary-text hover:border-[var(--table-chip-border)] hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_90%,var(--tertiary-bg)_10%)]"
                            )}
                          >
                            <Popover
                              open={editorOpen}
                              onOpenChange={(open) => {
                                if (open) openFieldEditor(pill.fieldId);
                                else if (editorOpen) closeFieldEditor();
                              }}
                            >
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <PopoverTrigger asChild>
                                    <button
                                      type="button"
                                      className="inline-flex h-full min-w-0 items-center gap-2 px-3 text-left"
                                      aria-label={`${pill.active ? "Edit" : "Add"} ${pill.label} filter`}
                                    >
                                      {Icon ? (
                                        <Icon
                                          className={cn(
                                            "h-3.5 w-3.5 shrink-0",
                                            pill.active ? "text-primary-text" : "text-tertiary-text"
                                          )}
                                        />
                                      ) : null}
                                      {!shouldHideLabel ? (
                                        <span
                                          className={cn(
                                            "shrink-0 text-[13px] font-body font-medium leading-4",
                                            pill.active ? "text-primary-text" : "text-secondary-text"
                                          )}
                                        >
                                          {pill.label}
                                        </span>
                                      ) : null}
                                      {pill.summary ? (
                                        <>
                                          {!shouldHideLabel ? (
                                            <span className="h-4 w-px shrink-0 bg-[var(--table-chip-border)]" />
                                          ) : null}
                                          <span
                                            className="truncate text-[13px] font-body font-medium leading-4"
                                          >
                                            {renderPillSummaryText(
                                              pill.summary,
                                              pill.active ? "text-primary-text" : "text-secondary-text"
                                            )}
                                          </span>
                                        </>
                                      ) : null}
                                    </button>
                                  </PopoverTrigger>
                                </TooltipTrigger>
                                {shouldShowTooltip ? (
                                  <TooltipContent side="top">
                                    <span>{pill.label}</span>
                                  </TooltipContent>
                                ) : null}
                              </Tooltip>
                              {renderInlineFilterPopoverContent(pill)}
                            </Popover>

                            {(pill.active || !pill.isDefault) ? (
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  if (pill.active) {
                                    clearFilterField(pill.fieldId);
                                    return;
                                  }
                                  setExtraVisibleFieldIds((prev) => prev.filter((id) => id !== pill.fieldId));
                                  if (editingFieldId === pill.fieldId) closeFieldEditor();
                                }}
                                className="mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-tertiary-text transition-colors hover:bg-tertiary-bg hover:text-primary-text"
                                aria-label={`${pill.active ? "Clear" : "Remove"} ${pill.label} filter`}
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}

                  {commonFollowerFilters.is_verified ? (
                    <div className="sm:flex-none">
                      <div
                        className={cn(
                          "table-chip inline-flex h-8 max-w-full items-center rounded-full border bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)] transition-colors",
                          "border-[var(--table-chip-border)] text-primary-text hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]"
                        )}
                      >
                        <button
                          type="button"
                          className="inline-flex h-full min-w-0 items-center gap-2 px-3 text-left"
                          onClick={() => toggleBooleanFilter("is_verified")}
                        >
                          <BadgeCheckIcon className="h-3.5 w-3.5 shrink-0 text-primary-text" />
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

                  {commonFollowerFilters.is_smart_follower ? (
                    <div className="sm:flex-none">
                      <div
                        className={cn(
                          "table-chip inline-flex h-8 max-w-full items-center rounded-full border bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)] transition-colors",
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

                  {!hasAppliedLogicDisplay
                    ? unresolvedAdvancedFilterChips.map((chip) => {
                        const chipFieldId = getChipFieldId(chip.id);
                        const ChipIcon = chipFieldId ? getDirectoryFilterFieldIcon(chipFieldId) : null;

                        return (
                          <div
                            key={chip.id}
                            className="table-chip inline-flex h-8 w-auto max-w-full items-center gap-2 rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] pl-2.5 pr-2 text-[13px] font-body font-medium text-secondary-text transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]"
                          >
                            {ChipIcon ? (
                              <ChipIcon className="h-3.5 w-3.5 shrink-0 text-tertiary-text" />
                            ) : null}
                            <span className="max-w-[260px] truncate">
                              {renderPillSummaryText(chip.label, "text-secondary-text")}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeAdvancedFilterChip(chip.id)}
                              className="inline-flex h-5 w-5 items-center justify-center rounded-full text-tertiary-text transition-colors hover:bg-tertiary-bg hover:text-primary-text"
                              aria-label={`Remove ${chip.label}`}
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })
                    : null}

                  {hasAppliedLogicDisplay && appliedLogicDisplayState.connectorJoin ? (
                    <span
                      className={cn(
                        "inline-flex h-7 items-center rounded-full border px-3 text-[11px] font-bold uppercase tracking-[0.18em]",
                        APPLIED_LOGIC_JOIN_TONES[appliedLogicDisplayState.connectorJoin]
                      )}
                    >
                      {appliedLogicDisplayState.connectorJoin.toUpperCase()}
                    </span>
                  ) : null}

                    {!hasAppliedLogicDisplay ? renderAddFilterButton() : null}
                  </div>
                  {hasAppliedLogicDisplay ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="min-w-0 flex-1 overflow-x-auto pb-1 scrollbar-none">
                        <div className="min-w-max">
                          {renderAppliedLogicNodes(appliedLogicDisplayNodes)}
                        </div>
                      </div>
                      <div className="shrink-0">
                        {renderAddFilterButton()}
                      </div>
                    </div>
                  ) : null}
                </div>
              </TooltipProvider>
            }
          />
        </PageSection>
        <PageTableArea
          ref={tableAreaRef}
          className="!flex-none !overflow-visible sm:!flex-1 sm:!overflow-hidden"
          data-testid="directory-results-table-area"
        >
          <DirectoryTable
            activeTab="all"
            filters={filterParams}
            onTotalCountChange={(count) =>
              setFilteredAccountCount(typeof count === "number" ? count : 0)
            }
            onSelectionCountChange={setSelectedAccountCount}
            onTableInstance={(table) => setCurrentTable(table)}
            filterConfig={filterConfigForTables}
            onColumnFilterParamsChange={handleColumnFilterParamsChange}
          />
        </PageTableArea>
      </PageBody>
    </PageViewport>
  );
}
