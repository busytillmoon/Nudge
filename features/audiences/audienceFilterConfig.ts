import { convertToNumber } from "@/lib/helper";
import type { AudienceFilterConfig } from "./types";
import type { FilterRule, FilterTypeDef } from "@/features/filter-builder";
import type { EventsFilterOptionsResponse, MegaEventOption } from "@/features/directory/types";

/** Word-level capitalization overrides for known event brands */
const MEGA_EVENT_WORD_OVERRIDES: Record<string, string> = {
  ethcc: "EthCC",
  hkweb3: "HKWeb3",
};

/** Format mega event slug for display, applying brand-specific capitalization */
export function formatMegaEventName(key: string): string {
  return key
    .split("_")
    .map((word) => {
      const lower = word.toLowerCase();
      return MEGA_EVENT_WORD_OVERRIDES[lower] ?? (word.charAt(0).toUpperCase() + word.slice(1));
    })
    .join(" ");
}

/** Static location overrides by slug substring */
const MEGA_EVENT_LOCATION_OVERRIDES: Array<[string, string]> = [
  // Specific multi-word overrides must come before their component words
  ["independent_events_dubai", "Events Dubai"],
  ["independent_events", "Events Dubai"],
  ["digital_assets", "2026 London"],
  ["dubai_breakpoint", "Community"],
  ["berlin_blockchain", ""],        // "Berlin" is already in the name — let title wrap
  ["superteam", "Canada"],
  ["ethcc", "Cannes"],
  ["hkweb3", "Hong Kong"],
  ["hong_kong", "Hong Kong"],
  ["hongkong", "Hong Kong"],
  ["token2049", "Singapore"],
  ["singapore", "Singapore"],
  ["ethdenver", "Denver"],
  ["eth_denver", "Denver"],
  ["denver", "Denver"],
  ["dubai", "Dubai"],
  ["london", "London"],
  ["berlin", "Berlin"],
  ["lisbon", "Lisbon"],
  ["paris", "Paris"],
  ["breakpoint", ""],
];

/** Derive display location for a mega event from its slug + events city data.
 *  Returns null to suppress the location line, or "" for an explicit blank. */
export function getMegaEventLocation(
  slug: string,
  cityMap: Map<string, number>
): string | null {
  const lower = slug.toLowerCase();
  for (const [key, loc] of MEGA_EVENT_LOCATION_OVERRIDES) {
    if (lower.includes(key)) return loc || null; // "" → null (suppress)
  }
  if (cityMap.size === 0) return null;
  return [...cityMap.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

/** Slug-prefix → direct image URL (local asset or unavatar.io Twitter proxy) */
const MEGA_EVENT_LOGO_OVERRIDES: Array<[string, string]> = [
  ["superteam", "/superteam-logo.png"],
  ["ethcc", "/ethcc-logo.png"],
  ["hkweb3", "/hkweb3-logo.png"],
  ["breakpoint", "/breakpoint-logo.png"],
];

/** Slug-prefix → Twitter handle map for event logo avatars via unavatar.io */
export const MEGA_EVENT_TWITTER_HANDLES: Array<[string, string]> = [
  ["token2049", "TOKEN2049"],
  ["ethdenver", "EthereumDenver"],
  ["eth_denver", "EthereumDenver"],
  ["ethcc", "EthCC_"],
  ["hkweb3", "hkweb3org"],
  ["breakpoint", "SolanaConf"],
  ["devcon", "EFDevcon"],
  ["consensus", "CoinDesk"],
  ["permissionless", "blockworks_"],
  ["buidlweek", "EthereumDenver"],
  ["dcentral", "dcentralcon"],
  ["devconnect", "EFDevconnect"],
  ["solana", "solana"],
  ["coinfest", "CoinFestAsia"],
  ["near", "NEARProtocol"],
  ["polkadot", "Polkadot"],
  ["avalanche", "avalancheavax"],
];

/** Get logo URL for a mega event slug — checks overrides first, then Twitter avatars */
export function getMegaEventLogoUrl(slug: string): string | null {
  const lower = slug.toLowerCase();
  for (const [key, url] of MEGA_EVENT_LOGO_OVERRIDES) {
    if (lower.includes(key)) return url;
  }
  for (const [key, handle] of MEGA_EVENT_TWITTER_HANDLES) {
    if (lower.includes(key)) {
      return `https://unavatar.io/twitter/${handle}?fallback=false`;
    }
  }
  return null;
}

/** Get display name for mega event by calendar API id. Falls back to formatMegaEventName(id) if not found. */
export function getMegaEventDisplayName(
  calendarApiId: string,
  megaEvents?: MegaEventOption[] | null
): string {
  const found = megaEvents?.find((me) => me.mega_event_calender_api_id === calendarApiId);
  return found ? formatMegaEventName(found.mega_event) : formatMegaEventName(calendarApiId);
}

/** Base filter types (static options). Mega Event is added by useAudienceFilterTypes when events are loaded.
 *  Sequence matches DIRECTORY_FILTER_PICKER_SECTIONS: Overview → Market → Audience → Performance → Network → Text.
 */
export const AUDIENCE_FILTER_TYPES_BASE: FilterTypeDef[] = [
  // ===== OVERVIEW =====
  {
    id: "entity_type",
    label: "Entity Type",
    valueType: "categorical",
    operatorKey: "entityType",
    categoricalOptions: [
      { value: "person", label: "Person" },
      { value: "organization", label: "Organization" },
    ],
  },
  {
    id: "tags",
    label: "Tags",
    valueType: "categorical",
    operatorKey: "tags",
    excludeKey: "tags_none",
    hasMatchMode: true,
    managedKeys: ["tags_none"],
    categoricalOptions: [
      { value: "vc", label: "VC" },
      { value: "kol", label: "KOL" },
      { value: "traders", label: "Traders" },
      { value: "project", label: "Project" },
      { value: "project_member", label: "Project Member" },
      { value: "educators/researcher", label: "Educators/Researcher" },
      { value: "alpha_hunter", label: "Alpha Hunter" },
      { value: "news_outlet", label: "News Outlet" },
      { value: "cex", label: "CEX" },
      { value: "celebrity", label: "Celebrity" },
    ],
  },
  {
    id: "profession",
    label: "Profession",
    valueType: "categorical",
    operatorKey: "profession",
    excludeKey: "profession_none",
    managedKeys: ["profession_none"],
    categoricalOptions: [
      { value: "bizdev/partnerships", label: "BizDev/Partnerships" },
      { value: "community/devrel", label: "Community/DevRel" },
      { value: "content/communications", label: "Content/Communications" },
      { value: "cto", label: "CTO" },
      { value: "design/creative", label: "Design/Creative" },
      { value: "engineering/builder", label: "Engineering/Builder" },
      { value: "events", label: "Events" },
      { value: "founder/ceo", label: "Founder/CEO" },
      { value: "investor/vc", label: "Investor/VC" },
      { value: "marketing/cmo", label: "Marketing/CMO" },
      { value: "operations/finance", label: "Operations/Finance" },
      { value: "other", label: "Other" },
      { value: "product", label: "Product" },
      { value: "research/analyst", label: "Research/Analyst" },
      { value: "security/auditor", label: "Security/Auditor" },
      { value: "support/customer", label: "Support/Customer" },
    ],
  },
  {
    id: "role",
    label: "Role",
    valueType: "categorical",
    operatorKey: "current_role_title",
    excludeKey: "current_role_title_none",
    managedKeys: ["current_role_title_none"],
  },
  {
    id: "company",
    label: "Company",
    valueType: "categorical",
    operatorKey: "current_company",
    excludeKey: "current_company_none",
    managedKeys: ["current_company_none"],
  },
  {
    id: "location",
    label: "Location",
    valueType: "categorical",
    operatorKey: "location",
    excludeKey: "location_none",
    managedKeys: ["location_none"],
  },
  // ===== MARKET =====
  {
    id: "asset_class",
    label: "Asset Class",
    valueType: "categorical",
    operatorKey: "asset_class",
    excludeKey: "asset_class_none",
    managedKeys: ["asset_class_none"],
    categoricalOptions: [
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
  },
  {
    id: "narrative",
    label: "Narrative",
    valueType: "categorical",
    operatorKey: "narrative",
    excludeKey: "narrative_none",
    hasMatchMode: true,
    managedKeys: ["narrative_all", "narrative_none"],
  },
  {
    id: "department",
    label: "Department",
    valueType: "categorical",
    operatorKey: "department",
    excludeKey: "department_none",
    managedKeys: ["department_none"],
  },
  {
    id: "project",
    label: "Project",
    valueType: "categorical",
    operatorKey: "project",
    excludeKey: "project_none",
    hasMatchMode: true,
    managedKeys: ["project_all", "project_none"],
  },
  {
    id: "tge_status",
    label: "TGE Status",
    valueType: "categorical",
    operatorKey: "tge_status",
    categoricalOptions: [
      { value: "launched", label: "Launched" },
      { value: "not_launched", label: "Not Launched" },
    ],
  },
  {
    id: "mega_event",
    label: "Mega Event",
    valueType: "categorical",
    operatorKey: "megaEventId",
    categoricalOptions: [], // Populated by useAudienceFilterTypes from API
  },
  // ===== AUDIENCE =====
  {
    id: "followers",
    label: "Followers",
    valueType: "numeric",
    operatorKey: "followers_count",
    valuePlaceholder: "e.g. 10K, 1M",
  },
  {
    id: "smart_followers",
    label: "Smart Followers",
    valueType: "numeric",
    operatorKey: "smart_followers_count",
    valuePlaceholder: "e.g. 100",
  },
  // ===== PERFORMANCE =====
  {
    id: "average_views_7day",
    label: "Avg. Views (7d)",
    valueType: "numeric",
    operatorKey: "average_views_7day",
    valuePlaceholder: "e.g. 100",
  },
  {
    id: "average_views_30day",
    label: "Avg. Views (30d)",
    valueType: "numeric",
    operatorKey: "average_views_30day",
    valuePlaceholder: "e.g. 100",
  },
  {
    id: "total_engagements_30day",
    label: "Engagements (30d)",
    valueType: "numeric",
    operatorKey: "total_engagements_30day",
    valuePlaceholder: "e.g. 100",
  },
  {
    id: "total_tweets_30day",
    label: "Posts (30d)",
    valueType: "numeric",
    operatorKey: "total_tweets_30day",
    valuePlaceholder: "e.g. 5, 50",
  },
  {
    id: "quality_score",
    label: "Quality Score",
    valueType: "numeric",
    operatorKey: "quality_score",
  },
  {
    id: "score",
    label: "Dope Score",
    valueType: "numeric",
    operatorKey: "score",
    valuePlaceholder: "e.g. 50",
  },
  // ===== NETWORK =====
  {
    id: "followings",
    label: "Following",
    valueType: "numeric",
    operatorKey: "followings_count",
    valuePlaceholder: "e.g. 100",
  },
  {
    id: "influencers",
    label: "Influencers Count",
    valueType: "numeric",
    operatorKey: "influencers_count",
    valuePlaceholder: "e.g. 1, 50",
  },
  {
    id: "venture_capitals",
    label: "VC Count",
    valueType: "numeric",
    operatorKey: "venture_capitals_count",
    valuePlaceholder: "e.g. 0, 10",
  },
  {
    id: "projects_count",
    label: "Projects Count",
    valueType: "numeric",
    operatorKey: "projects_count",
    valuePlaceholder: "e.g. 0, 20",
  },
  // ===== TEXT =====
  {
    id: "handle",
    label: "Handle",
    valueType: "text",
    operatorKey: "handleSearchKey",
  },
  {
    id: "name",
    label: "Name",
    valueType: "text",
    operatorKey: "nameSearchKey",
  },
];

/** Filter types with mega event (event filter removed from popover). Use when events are not loaded. */
export const AUDIENCE_FILTER_TYPES: FilterTypeDef[] = [
  ...AUDIENCE_FILTER_TYPES_BASE.filter((f) => f.id !== "mega_event"),
  {
    id: "mega_event",
    label: "Mega Event",
    valueType: "categorical",
    operatorKey: "megaEventId",
    categoricalOptions: [],
  },
];

/** Build full filter types with mega event options from x-alpha filter-options API. */
export function buildAudienceFilterTypes(
  filterOptions?: EventsFilterOptionsResponse | null
): FilterTypeDef[] {
  const baseWithoutMegaEvent = AUDIENCE_FILTER_TYPES_BASE.filter(
    (f) => f.id !== "mega_event"
  );

  const megaEventOptions =
    filterOptions?.mega_events && filterOptions.mega_events.length > 0
      ? filterOptions.mega_events.map((me) => ({
          value: me.mega_event_calender_api_id,
          label: formatMegaEventName(me.mega_event),
        }))
      : [];

  return [
    ...baseWithoutMegaEvent,
    {
      id: "mega_event",
      label: "Mega Event",
      valueType: "categorical",
      operatorKey: "megaEventId",
      categoricalOptions: megaEventOptions,
    },
  ];
}

export function rulesToAudienceFilterConfig(
  rules: FilterRule[],
  filterTypes: FilterTypeDef[] = AUDIENCE_FILTER_TYPES
): AudienceFilterConfig {
  const config: Record<string, string | undefined> = {};

  for (const rule of rules) {
    const def = filterTypes.find((f) => f.id === rule.filterTypeId);
    if (!def || (!rule.value && rule.operator !== "between")) continue;

    if (def.valueType === "numeric") {
      const numVal = rule.value ? convertToNumber(rule.value) : undefined;
      const numMax = rule.valueMax ? convertToNumber(rule.valueMax) : undefined;
      const base = def.operatorKey as string;
      const gteKey = `${base}_gte`;
      const lteKey = `${base}_lte`;

      if (rule.operator === "greater_than" && numVal !== undefined) {
        config[gteKey] = String(numVal);
      } else if (rule.operator === "less_than" && numVal !== undefined) {
        config[lteKey] = String(numVal);
      } else if (rule.operator === "between" && numVal !== undefined && numMax !== undefined) {
        config[gteKey] = String(numVal);
        config[lteKey] = String(numMax);
      }
    } else if (def.valueType === "categorical" && (rule.operator === "is" || rule.operator === "is_not" || rule.operator === "includes_all") && rule.value) {
      config[def.operatorKey as keyof AudienceFilterConfig] = rule.value;
      if (def.excludeKey && rule.valueMax) {
        config[def.excludeKey] = rule.valueMax;
      }
    } else if (
      def.valueType === "text" &&
      rule.value &&
      (rule.operator === "contains" || rule.operator === "not_contains" || rule.operator === "is" || rule.operator === "is_not")
    ) {
      config[def.operatorKey as keyof AudienceFilterConfig] = rule.value;
    }
  }

  return config as AudienceFilterConfig;
}

/** Convert AudienceFilterConfig back to FilterRule[] for the FilterBuilder */
export function audienceFilterConfigToRules(
  config: AudienceFilterConfig | null | undefined,
  filterTypes: FilterTypeDef[]
): FilterRule[] {
  if (!config) return [];

  const rules: FilterRule[] = [];

  for (const def of filterTypes) {
    const base = def.operatorKey;
    if (def.valueType === "numeric") {
      const gteKey = `${base}_gte`;
      const lteKey = `${base}_lte`;
      const gteVal = (config as Record<string, string | undefined>)[gteKey];
      const lteVal = (config as Record<string, string | undefined>)[lteKey];
      if (gteVal && lteVal) {
        rules.push({
          id: crypto.randomUUID(),
          filterTypeId: def.id,
          operator: "between",
          value: gteVal,
          valueMax: lteVal,
        });
      } else if (gteVal) {
        rules.push({
          id: crypto.randomUUID(),
          filterTypeId: def.id,
          operator: "greater_than",
          value: gteVal,
        });
      } else if (lteVal) {
        rules.push({
          id: crypto.randomUUID(),
          filterTypeId: def.id,
          operator: "less_than",
          value: lteVal,
        });
      }
    } else if (def.valueType === "categorical" || def.valueType === "text") {
      const val = (config as Record<string, string | undefined>)[base];
      if (val) {
        const excludeVal = def.excludeKey
          ? (config as Record<string, string | undefined>)[def.excludeKey]
          : undefined;
        rules.push({
          id: crypto.randomUUID(),
          filterTypeId: def.id,
          operator: def.valueType === "text" ? "contains" : "is",
          value: val,
          ...(excludeVal ? { valueMax: excludeVal } : {}),
        });
      }
    }
  }

  return rules;
}
