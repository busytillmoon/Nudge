import { tool } from "ai";
import { z } from "zod";
import type { DirectoryAssistantCatalog } from "@/features/agent/shared";
import {
  buildFilterLabels,
  buildQueryPayload,
  normalizeGeneratedRules,
  recoverRuleFromMalformedOutput,
  resolveCategoricalValue,
  type AssistantFilterRule,
  type DirectorySearchObject,
} from "@/features/agent/directory-pipeline";
import { buildDirectoryApiSearchParams } from "@/features/directory/assistant/shared";
import {
  FIELD_BY_ID,
  queryPayloadToLegacyFilters,
  validateQueryPayload,
} from "@/features/directory/query-engine";
import type {
  DirectoryFilterParams,
  DirectoryProfileAPI,
  DirectoryProfilesResponse,
} from "@/features/directory/types";
import type { AudienceSummary } from "@/features/audiences/types";
import { isValidXHandle, normalizeXHandle } from "@/lib/x-handle";
import {
  deriveRecipientFirstName,
  type AgentDmDraftBatch,
  type AgentDmRecipient,
} from "../dm-drafts";
import { BACKEND_URL, fetchBackend } from "./_utils";
import {
  buildConversationSummaries,
  buildRecentRecipientExclusionSet,
  loadXdmIntelligenceSnapshot,
} from "./xdm-intelligence";

const MAX_RECIPIENT_LIMIT = 500;
const HIGH_VOLUME_WARNING_THRESHOLD = 100;
const HIGH_VOLUME_WARNING =
  "Sending more than 100 DMs at once isn't recommended.";
const DEFAULT_TONE = "warm, concise, credible";
const DEFAULT_OBJECTIVE =
  "start a warm conversation with my top followers and see if they want to hear more";

type RecipientSource =
  | "auto"
  | "followers"
  | "smart_followers"
  | "directory"
  | "audience";

type UserInfoPayload = {
  handle?: string | null;
  x_handle?: string | null;
  username?: string | null;
  twitter_handle?: string | null;
};

type FollowerRow = {
  username?: string | null;
  handle?: string | null;
  author_handle?: string | null;
  profile_image_url?: string | null;
  company?: string | null;
  region?: string | null;
  is_verified?: boolean | null;
  tag?: string | null;
  tags?: string[] | null;
  followers?: number | null;
  smarts?: number | null;
  average_views?: number | null;
};

type FollowersResponse = {
  result?: {
    followers?: FollowerRow[];
  };
  followers?: FollowerRow[];
};

type GenerateResponsePayload = {
  result?: {
    text?: string;
  };
  text?: string;
};

type AudiencesListPayload = {
  audiences?: AudienceSummary[];
};

type AudienceMembersPayload = {
  profiles?: DirectoryProfileAPI[];
  members?: unknown[];
  items?: unknown[];
  total_count?: number;
  total?: number;
};

const looseFilterSchema = z.object({
  kind: z.enum(["categorical", "numeric", "text"]).optional(),
  fieldId: z.string().optional(),
  field: z.string().optional(),
  operator: z.string().optional(),
  values: z.array(z.string()).optional(),
  value: z.union([z.string(), z.number()]).optional(),
  valueMax: z.number().optional(),
});

type AnyFilterRule = DirectorySearchObject["filters"][number];
type UnsupportedCategoricalValue = {
  fieldId: string;
  value: string;
};

const DM_DISALLOWED_FILTER_FIELD_IDS = new Set(["quality_score", "score"]);
const DM_DIRECTORY_SORT_BY = "followers_count_desc";
const MAX_EXCLUSION_LOOKBACK_DAYS = 90;

function normalizeHandle(value: string | null | undefined): string | null {
  const trimmed = value?.trim().replace(/^@+/, "") ?? "";
  return trimmed ? trimmed : null;
}

function normalizeRecipientLimit(limit: number | undefined):
  | { ok: true; requestedLimit: number; warning?: string }
  | { ok: false; error: string } {
  if (!Number.isFinite(limit)) {
    return {
      ok: false,
      error:
        "Ask the user how many DMs to prepare. There is no default DM count, and the maximum is 500.",
    };
  }

  const normalized = Math.floor(limit ?? 0);
  if (normalized <= 0) {
    return {
      ok: false,
      error:
        "Ask the user for a positive number of DMs to prepare. The maximum is 500.",
    };
  }

  const requestedLimit = Math.min(normalized, MAX_RECIPIENT_LIMIT);
  return {
    ok: true,
    requestedLimit,
    warning:
      requestedLimit > HIGH_VOLUME_WARNING_THRESHOLD
        ? HIGH_VOLUME_WARNING
        : undefined,
  };
}

function mentionsSmartFollowers(value: string | undefined): boolean {
  const normalized = value?.trim().toLowerCase() ?? "";
  if (!normalized) return false;
  return (
    normalized.includes("smart follower") ||
    normalized.includes("smart followers") ||
    normalized.includes("smart audience")
  );
}

function normalizeLookupText(value: string | null | undefined): string {
  return (value ?? "")
    .trim()
    .replace(/^["']+|["']+$/g, "")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function toRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

function toNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function buildExplicitRecipients(
  handles: string[] | undefined,
  requestedLimit: number
):
  | { ok: true; recipients: AgentDmRecipient[]; recipientSummary: string }
  | { ok: false; error: string } {
  const normalizedHandles = (handles ?? [])
    .map((handle) => normalizeXHandle(handle))
    .filter(Boolean);

  if (normalizedHandles.length === 0) {
    return {
      ok: false,
      error: "No valid recipient handles were provided.",
    };
  }

  const invalidHandles = normalizedHandles.filter(
    (handle) => !isValidXHandle(handle)
  );
  if (invalidHandles.length > 0) {
    return {
      ok: false,
      error: `These X handles are invalid: ${invalidHandles.slice(0, 5).join(", ")}.`,
    };
  }

  const uniqueHandles = [...new Set(normalizedHandles)].slice(0, requestedLimit);
  return {
    ok: true,
    recipients: uniqueHandles.map((handle) => ({
      handle,
      displayName: null,
      firstName: null,
      profileImageUrl: null,
      company: null,
      region: null,
      isVerified: false,
      primaryTag: null,
      tags: [],
      followers: null,
      smartFollowers: null,
      averageViews: null,
    })),
    recipientSummary: uniqueHandles.map((handle) => `@${handle}`).join(", "),
  };
}

function extractFollowers(payload: FollowersResponse): FollowerRow[] {
  if (Array.isArray(payload?.result?.followers)) {
    return payload.result.followers;
  }
  if (Array.isArray(payload?.followers)) {
    return payload.followers;
  }
  return [];
}

function toRecipient(row: FollowerRow): AgentDmRecipient | null {
  const handle = normalizeHandle(
    row.username ?? row.handle ?? row.author_handle
  );
  if (!handle) return null;

  return {
    handle,
    displayName: row.username ?? row.author_handle ?? null,
    firstName: deriveRecipientFirstName(
      row.username ?? row.author_handle ?? null,
      handle
    ),
    profileImageUrl: row.profile_image_url ?? null,
    company: row.company ?? null,
    region: row.region ?? null,
    isVerified: row.is_verified ?? false,
    primaryTag: row.tag ?? null,
    tags: Array.isArray(row.tags) ? row.tags.filter(Boolean) : [],
    followers: row.followers ?? null,
    smartFollowers: row.smarts ?? null,
    averageViews: row.average_views ?? null,
  };
}

function toAudienceRecipient(value: unknown): AgentDmRecipient | null {
  const candidate = toRecord(value);
  if (!candidate) return null;

  const handle = normalizeHandle(
    typeof candidate.author_handle === "string"
      ? candidate.author_handle
      : typeof candidate.handle === "string"
        ? candidate.handle
        : typeof candidate.x_handle === "string"
          ? candidate.x_handle
          : typeof candidate.twitter_handle === "string"
            ? candidate.twitter_handle
            : typeof candidate.username === "string"
              ? candidate.username
              : null
  );

  if (!handle) return null;

  const tags = Array.isArray(candidate.tags)
    ? candidate.tags.filter(
      (tag): tag is string => typeof tag === "string" && Boolean(tag)
    )
    : [];

  const displayName =
    (typeof candidate.twitter_name === "string" && candidate.twitter_name) ||
    (typeof candidate.name === "string" && candidate.name) ||
    (typeof candidate.username === "string" && candidate.username) ||
    handle;

  return {
    handle,
    displayName,
    firstName: deriveRecipientFirstName(displayName, handle),
    profileImageUrl:
      (typeof candidate.profile_image_url === "string" &&
        candidate.profile_image_url) ||
      null,
    company:
      (typeof candidate.current_company === "string" &&
        candidate.current_company) ||
      (typeof candidate.company === "string" && candidate.company) ||
      null,
    region:
      (typeof candidate.region === "string" && candidate.region) || null,
    isVerified:
      candidate.signal_strength === "verified" || candidate.is_verified === true,
    primaryTag:
      (typeof candidate.tag === "string" && candidate.tag) || tags[0] || null,
    tags,
    followers:
      toNumber(candidate.followers_count) ?? toNumber(candidate.followers),
    smartFollowers:
      toNumber(candidate.smart_followers_count) ?? toNumber(candidate.smarts),
    averageViews:
      toNumber(candidate.average_views_30day) ?? toNumber(candidate.average_views),
  };
}

function toDirectoryRecipient(profile: DirectoryProfileAPI): AgentDmRecipient | null {
  const handle = normalizeHandle(profile.author_handle);
  if (!handle) return null;

  return {
    handle,
    displayName: profile.twitter_name ?? profile.author_handle ?? null,
    firstName: deriveRecipientFirstName(
      profile.twitter_name ?? profile.author_handle ?? null,
      handle
    ),
    profileImageUrl: profile.profile_image_url ?? null,
    company: profile.current_company ?? null,
    region: null,
    isVerified: profile.signal_strength === "verified",
    primaryTag: profile.tags?.[0] ?? null,
    tags: Array.isArray(profile.tags) ? profile.tags.filter(Boolean) : [],
    followers: profile.followers_count ?? null,
    smartFollowers: profile.smart_followers_count ?? null,
    averageViews:
      profile.average_views_30day != null
        ? Number(profile.average_views_30day) || null
        : null,
  };
}

function crossFieldCorrect(
  rules: AnyFilterRule[],
  catalog: DirectoryAssistantCatalog
): AnyFilterRule[] {
  const output: AnyFilterRule[] = [];
  const movedValues = new Map<string, string[]>();
  const categoricalFieldIds = Object.entries(catalog)
    .filter(([, options]) => (options?.length ?? 0) > 0)
    .map(([fieldId]) => fieldId);

  for (const rule of rules) {
    if (rule.kind !== "categorical") {
      output.push(rule);
      continue;
    }

    const correctValues: string[] = [];
    for (const value of rule.values) {
      const currentFieldValue = resolveCategoricalValue(
        rule.fieldId,
        value,
        catalog,
        false
      );
      if (currentFieldValue) {
        correctValues.push(currentFieldValue);
        continue;
      }

      const relocationTarget = categoricalFieldIds.find((fieldId) => {
        if (fieldId === rule.fieldId) return false;
        return Boolean(resolveCategoricalValue(fieldId, value, catalog, false));
      });

      if (relocationTarget) {
        const relocatedValue = resolveCategoricalValue(
          relocationTarget,
          value,
          catalog,
          false
        );
        if (!relocatedValue) continue;
        if (!movedValues.has(relocationTarget)) {
          movedValues.set(relocationTarget, []);
        }
        movedValues.get(relocationTarget)!.push(relocatedValue);
        continue;
      }

      correctValues.push(value);
    }

    if (correctValues.length > 0) {
      output.push({ ...rule, values: [...new Set(correctValues)] });
    }
  }

  for (const [fieldId, values] of movedValues) {
    const existing = output.find(
      (rule) => rule.kind === "categorical" && rule.fieldId === fieldId
    );
    if (existing && existing.kind === "categorical") {
      existing.values = [...new Set([...existing.values, ...values])];
    } else {
      output.push({
        kind: "categorical",
        fieldId: fieldId as AnyFilterRule["fieldId"],
        operator: "includes_any",
        values,
      });
    }
  }

  return output;
}

function collectUnsupportedCategoricalValues(
  rules: AnyFilterRule[],
  catalog: DirectoryAssistantCatalog
): UnsupportedCategoricalValue[] {
  const unsupported: UnsupportedCategoricalValue[] = [];

  for (const rule of rules) {
    if (rule.kind !== "categorical") continue;
    const fieldOptions = catalog[rule.fieldId] ?? [];
    if (fieldOptions.length === 0) continue;

    for (const value of rule.values) {
      const resolved = resolveCategoricalValue(
        rule.fieldId,
        value,
        catalog,
        false
      );
      if (resolved) continue;
      unsupported.push({ fieldId: rule.fieldId, value });
    }
  }

  return unsupported.filter(
    (candidate, index, values) =>
      values.findIndex(
        (value) =>
          value.fieldId === candidate.fieldId && value.value === candidate.value
      ) === index
  );
}

function describeUnsupportedCategoricalValues(
  values: UnsupportedCategoricalValue[]
): string {
  return values
    .slice(0, 3)
    .map(({ fieldId, value }) => {
      const fieldLabel = FIELD_BY_ID[fieldId]?.label ?? fieldId;
      return `${fieldLabel} (${value})`;
    })
    .join(", ");
}

function removeDisallowedDmFilters(rules: AnyFilterRule[]): AnyFilterRule[] {
  return rules.filter((rule) => !DM_DISALLOWED_FILTER_FIELD_IDS.has(rule.fieldId));
}

function buildDraftPrompt({
  sourceHandle,
  recipientSummary,
  objective,
  tone,
  messageHints,
}: {
  sourceHandle: string;
  recipientSummary: string;
  objective: string;
  tone: string;
  messageHints?: string | null;
}): string {
  return [
    "You are writing one shared X DM for a recipient batch selected by the user.",
    `User handle: @${sourceHandle}`,
    `Recipient audience: ${recipientSummary}`,
    `Objective: ${objective}`,
    `Tone: ${tone}`,
    ...(messageHints?.trim()
      ? [`User guidance: ${messageHints.trim()}`]
      : []),
    "Constraints:",
    "- This is one shared template for multiple recipients.",
    "- Keep it human, concise, and non-spammy.",
    "- Keep it to 2-4 sentences.",
    "- No subject line.",
    "- No bullet points.",
    "- Personalization is optional. Use it only when it makes the message feel more human.",
    "- If you personalize, prefer {{first_name}} over mentioning the recipient's X handle.",
    "- Use {{twitter_name}} only when a full display name reads more naturally than a first name.",
    "- Use {{author_handle}} only when the user explicitly wants to mention handles.",
    "- End with a soft CTA.",
    "- If the user guidance includes rough notes, turn them into polished DM copy.",
    "Return only the message text.",
  ].join("\n");
}

function cleanProvidedTemplate(text: string | undefined): string | null {
  const trimmed = text?.trim().replace(/^["']|["']$/g, "") ?? "";
  return trimmed || null;
}

function resolveLookupLimit(
  requestedLimit: number,
  needsHistoryAwareSelection: boolean
) {
  if (!needsHistoryAwareSelection) return requestedLimit;
  return Math.min(MAX_RECIPIENT_LIMIT, Math.max(requestedLimit * 4, requestedLimit + 50));
}

function mergeWarnings(...values: Array<string | null | undefined>) {
  const unique = [...new Set(values.filter(Boolean).map((value) => value!.trim()))];
  return unique.length > 0 ? unique.join(" ") : undefined;
}

function applyRecipientExclusions({
  recipients,
  requestedLimit,
  exclusionHandles,
}: {
  recipients: AgentDmRecipient[];
  requestedLimit: number;
  exclusionHandles: Set<string>;
}) {
  const filteredRecipients = recipients.filter(
    (recipient) => !exclusionHandles.has(recipient.handle)
  );
  const excludedCount = recipients.length - filteredRecipients.length;

  return {
    recipients: filteredRecipients.slice(0, requestedLimit),
    excludedCount,
    remainingPoolCount: filteredRecipients.length,
  };
}

async function loadRecipientExclusionSet({
  authHeader,
  excludeRecentlyMessagedWithinDays,
  excludeRecipientsWithExistingConversations,
  excludeHandles,
}: {
  authHeader: string;
  excludeRecentlyMessagedWithinDays?: number | null;
  excludeRecipientsWithExistingConversations?: boolean;
  excludeHandles?: string[];
}) {
  const requestedLookbackDays = Math.max(
    0,
    Math.min(
      MAX_EXCLUSION_LOOKBACK_DAYS,
      Math.floor(excludeRecentlyMessagedWithinDays ?? 0)
    )
  );
  const shouldLoadSnapshot =
    requestedLookbackDays > 0 || Boolean(excludeRecipientsWithExistingConversations);

  const handles = new Set(
    (excludeHandles ?? [])
      .map((handle) => normalizeXHandle(handle))
      .filter((handle): handle is string => Boolean(handle))
  );

  if (!shouldLoadSnapshot) {
    return {
      ok: true as const,
      handles,
      appliedLookbackDays: requestedLookbackDays,
      activeConversationExclusionsApplied: false,
    };
  }

  const snapshotRes = await loadXdmIntelligenceSnapshot({ authHeader });
  if (!snapshotRes.ok) {
    return {
      ok: false as const,
      error: `Couldn't load synced DM history to apply recipient exclusions: ${snapshotRes.error}`,
    };
  }

  const conversations = buildConversationSummaries(snapshotRes.snapshot);
  const exclusionSet = buildRecentRecipientExclusionSet({
    history: snapshotRes.snapshot.history,
    conversations,
    lookbackDays: requestedLookbackDays,
    excludeConversationRecipients: Boolean(
      excludeRecipientsWithExistingConversations
    ),
  });

  for (const handle of exclusionSet) {
    handles.add(handle);
  }

  return {
    ok: true as const,
    handles,
    appliedLookbackDays: requestedLookbackDays,
    activeConversationExclusionsApplied: Boolean(
      excludeRecipientsWithExistingConversations
    ),
  };
}

async function fetchFollowerRecipients({
  authHeader,
  sourceHandle,
  requestedLimit,
  segment,
  sortBy,
}: {
  authHeader: string;
  sourceHandle: string;
  requestedLimit: number;
  segment: "all" | "smart";
  sortBy: "followers_desc" | "smart_desc";
}) {
  const followersRes = await fetchBackend<FollowersResponse>({
    path: `/user/analytics/followers/${encodeURIComponent(sourceHandle)}/list`,
    authHeader,
    params: {
      page: 1,
      limit: requestedLimit,
      segment,
      sort_by: sortBy,
    },
  });

  if (!followersRes.ok) {
    return {
      ok: false as const,
      error: `Couldn't load ${segment === "smart" ? "smart followers" : "followers"} for @${sourceHandle}: ${followersRes.error}`,
    };
  }

  const recipients = extractFollowers(followersRes.data)
    .map(toRecipient)
    .filter((recipient): recipient is AgentDmRecipient => recipient !== null)
    .slice(0, requestedLimit);

  if (recipients.length === 0) {
    return {
      ok: false as const,
      error:
        segment === "smart"
          ? `No smart followers were available for @${sourceHandle}.`
          : `No followers were available for @${sourceHandle}.`,
    };
  }

  return {
    ok: true as const,
    recipients,
  };
}

async function resolveAudienceByNameOrShortId({
  authHeader,
  audienceShortId,
  audienceName,
}: {
  authHeader: string;
  audienceShortId?: string;
  audienceName?: string;
}) {
  const normalizedShortId = audienceShortId?.trim();
  if (normalizedShortId) {
    return {
      ok: true as const,
      audience: {
        id: 0,
        short_id: normalizedShortId,
        audience_name: audienceName?.trim() || normalizedShortId,
        type: "static" as const,
        items_count: 0,
        created_at: "",
        updated_at: "",
      },
    };
  }

  const normalizedAudienceName = normalizeLookupText(audienceName);
  if (!normalizedAudienceName) {
    return {
      ok: false as const,
      error:
        "Provide a saved list name or short_id when asking to DM a saved list.",
    };
  }

  const audiencesRes = await fetchBackend<AudiencesListPayload>({
    path: "/audiences/list",
    authHeader,
  });

  if (!audiencesRes.ok) {
    return {
      ok: false as const,
      error: `Couldn't load your saved lists: ${audiencesRes.error}`,
    };
  }

  const audiences = (audiencesRes.data.audiences ?? []).filter(
    (audience): audience is AudienceSummary =>
      typeof audience.short_id === "string" &&
      typeof audience.audience_name === "string"
  );

  const exactMatch = audiences.find(
    (audience) =>
      normalizeLookupText(audience.audience_name) === normalizedAudienceName
  );

  if (exactMatch) {
    return { ok: true as const, audience: exactMatch };
  }

  const fuzzyMatches = audiences.filter((audience) => {
    const normalizedName = normalizeLookupText(audience.audience_name);
    return (
      normalizedName.includes(normalizedAudienceName) ||
      normalizedAudienceName.includes(normalizedName)
    );
  });

  if (fuzzyMatches.length === 1) {
    return { ok: true as const, audience: fuzzyMatches[0] };
  }

  if (fuzzyMatches.length > 1) {
    return {
      ok: false as const,
      error: `More than one saved list matched "${audienceName}". Try the exact saved list name or short_id: ${fuzzyMatches
        .slice(0, 5)
        .map((audience) => audience.audience_name)
        .join(", ")}.`,
    };
  }

  return {
    ok: false as const,
    error: `Couldn't find a saved list named "${audienceName}".`,
  };
}

async function fetchAudienceRecipients({
  authHeader,
  audienceShortId,
  requestedLimit,
}: {
  authHeader: string;
  audienceShortId: string;
  requestedLimit: number;
}) {
  const audienceMembersRes = await fetchBackend<AudienceMembersPayload>({
    path: `/audiences/${encodeURIComponent(audienceShortId)}/members`,
    authHeader,
    params: {
      start: 0,
      limit: requestedLimit,
      sort_by: DM_DIRECTORY_SORT_BY,
    },
  });

  if (!audienceMembersRes.ok) {
    return {
      ok: false as const,
      error: `Couldn't load the members of saved list ${audienceShortId}: ${audienceMembersRes.error}`,
    };
  }

  const payload = audienceMembersRes.data;
  const recipients = [
    ...(payload.profiles ?? []).map(toDirectoryRecipient),
    ...((payload.members ?? payload.items ?? []).map(toAudienceRecipient)),
  ]
    .filter((recipient): recipient is AgentDmRecipient => recipient !== null)
    .filter(
      (recipient, index, values) =>
        values.findIndex((value) => value.handle === recipient.handle) === index
    )
    .slice(0, requestedLimit);

  if (recipients.length === 0) {
    return {
      ok: false as const,
      error: `Saved list ${audienceShortId} has no DM recipients available.`,
    };
  }

  return {
    ok: true as const,
    recipients,
  };
}

async function fetchDirectoryRecipients({
  authHeader,
  availableOptions,
  rawFilters,
  requestedLimit,
}: {
  authHeader: string;
  availableOptions: DirectoryAssistantCatalog;
  rawFilters: Array<z.infer<typeof looseFilterSchema>>;
  requestedLimit: number;
}) {
  const recoveredRules = rawFilters
    .map((filter) => recoverRuleFromMalformedOutput(filter))
    .filter((rule): rule is AnyFilterRule => Boolean(rule));

  const correctedRules = removeDisallowedDmFilters(
    crossFieldCorrect(recoveredRules, availableOptions)
  );
  const unsupportedCategoricalValues = collectUnsupportedCategoricalValues(
    correctedRules,
    availableOptions
  );

  if (unsupportedCategoricalValues.length > 0) {
    return {
      ok: false as const,
      error: `Couldn't use unsupported filter values from the current catalog: ${describeUnsupportedCategoricalValues(
        unsupportedCategoricalValues
      )}.`,
    };
  }

  const normalizedRules = normalizeGeneratedRules(
    correctedRules,
    availableOptions
  );

  if (normalizedRules.length === 0) {
    return {
      ok: false as const,
      error:
        "Couldn't map the DM audience request to supported directory filters.",
    };
  }

  const queryPayload = buildQueryPayload(normalizedRules);
  const validation = validateQueryPayload(queryPayload);

  if (!validation.valid) {
    return {
      ok: false as const,
      error:
        "The requested DM audience filters were invalid after normalization.",
    };
  }

  const legacyFilters = queryPayloadToLegacyFilters(
    queryPayload
  ) as DirectoryFilterParams;
  const params = buildDirectoryApiSearchParams(legacyFilters, {
    limit: requestedLimit,
    start: 0,
    sortBy: DM_DIRECTORY_SORT_BY,
  });
  const response = await fetch(`${BACKEND_URL}/directory/profiles?${params.toString()}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: authHeader,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    return {
      ok: false as const,
      error:
        errorText ||
        `Directory recipient lookup failed with HTTP ${response.status}.`,
    };
  }

  const data = (await response.json()) as DirectoryProfilesResponse;
  const recipients = (data.profiles ?? [])
    .map(toDirectoryRecipient)
    .filter((recipient): recipient is AgentDmRecipient => recipient !== null)
    .slice(0, requestedLimit);

  if (recipients.length === 0) {
    return {
      ok: false as const,
      error: "No directory accounts matched the requested DM audience.",
    };
  }

  const filterLabels = buildFilterLabels(
    queryPayload.filters.filters as AssistantFilterRule[],
    availableOptions
  );

  return {
    ok: true as const,
    recipients,
    recipientSummary:
      filterLabels.join(", ") || "accounts matching the selected filters",
  };
}

export function createPrepareSmartFollowerDmDraftsTool(
  authHeader: string | null,
  availableOptions: DirectoryAssistantCatalog = {}
) {
  return tool({
    description:
      "Prepare a reviewable DM draft batch for up to 500 recipients that match the user's targeting request. " +
      "Use this when the user wants to DM followers, smart followers, people in a saved list, KOLs, VCs, traders, exact @handles, or accounts filtered by tags, profession, or follower thresholds. " +
      "Always require an explicit DM count from the user. There is no default recipient count. Clamp any request above 500 to 500. " +
      "If the requested DM count is more than 100, warn the user that sending that many DMs at once is not recommended. " +
      "If the user provides the exact DM copy, pass it as messageTemplate. If they provide rough notes or points to cover, pass them as messageHints so the tool can generate the shared template from those hints. " +
      "Use the exclusion fields when the user wants new recipients instead of people they already messaged, already have active conversations with, or explicitly wants to skip. " +
      "Pass directory-style filters when the audience is broader than the user's own followers. " +
      "This tool only drafts messages and recipients. It does not send anything.",
    inputSchema: z.object({
      recipientSource: z
        .enum(["auto", "followers", "smart_followers", "directory", "audience"])
        .default("auto")
        .describe(
          "Use 'followers' for the user's own followers, 'smart_followers' for the user's smart followers, 'audience' for a saved list, and 'directory' for broader account targeting. Default to auto."
        ),
      summary: z
        .string()
        .nullish()
        .describe(
          "Short description of the target audience, e.g. 'VCs with more than 500 followers' or 'top followers'."
        ),
      handles: z
        .array(z.string())
        .default([])
        .describe(
          "Exact X handles to DM. Use this when the user names one or more specific accounts directly."
        ),
      audienceName: z
        .string()
        .nullish()
        .describe(
          "Name of the saved list to DM, for example 'new3 list'. The tool resolves the saved list by name."
        ),
      audienceShortId: z
        .string()
        .nullish()
        .describe(
          "short_id of the saved list to DM. Use this when the saved list short_id is already known."
        ),
      filters: z
        .array(looseFilterSchema)
        .default([])
        .describe(
          "Directory-style filters for targeting KOLs, VCs, traders, tags, profession, follower thresholds, and similar recipient sets."
        ),
      recipientLimit: z
        .number()
        .int()
        .positive()
        .optional()
        .describe(
          "How many recipients to include in the draft batch. Required. There is no default. Cap any value above 500 at 500."
        ),
      objective: z
        .string()
        .min(3)
        .nullish()
        .describe("The goal of the outreach, e.g. invite followers to a beta"),
      tone: z
        .string()
        .nullish()
        .describe("Desired writing style, e.g. warm and direct"),
      messageTemplate: z
        .string()
        .nullish()
        .describe(
          "Exact DM copy provided by the user. When present, use it as the shared template instead of generating one."
        ),
      messageHints: z
        .string()
        .nullish()
        .describe(
          "Optional user guidance for the DM copy, such as points to mention, offer details, CTA preferences, or constraints."
        ),
      excludeHandles: z
        .array(z.string())
        .default([])
        .describe(
          "Specific X handles to exclude from the batch. Use this when the user names people who should be skipped."
        ),
      excludeRecentlyMessagedWithinDays: z
        .number()
        .int()
        .positive()
        .max(MAX_EXCLUSION_LOOKBACK_DAYS)
        .nullish()
        .describe(
          "Exclude accounts that already received a synced DM within this many days. Use this when the user wants fresh recipients instead of people they already messaged recently."
        ),
      excludeRecipientsWithExistingConversations: z
        .boolean()
        .default(false)
        .describe(
          "Exclude accounts that already have any synced DM conversation history. Use this when the user wants only brand-new outreach targets."
        ),
    }),
    execute: async ({
      recipientSource,
      summary,
      handles,
      audienceName,
      audienceShortId,
      filters,
      recipientLimit,
      objective,
      tone,
      messageTemplate,
      messageHints,
      excludeHandles,
      excludeRecentlyMessagedWithinDays,
      excludeRecipientsWithExistingConversations,
    }) => {
      if (!authHeader) {
        return {
          success: false,
          error: "Not authenticated.",
        };
      }

      const limitResolution = normalizeRecipientLimit(recipientLimit);
      if (!limitResolution.ok) {
        return {
          success: false,
          error: limitResolution.error,
        };
      }
      const { requestedLimit, warning } = limitResolution;
      const exclusionRes = await loadRecipientExclusionSet({
        authHeader,
        excludeRecentlyMessagedWithinDays,
        excludeRecipientsWithExistingConversations,
        excludeHandles,
      });

      if (!exclusionRes.ok) {
        return {
          success: false,
          error: exclusionRes.error,
        };
      }

      const needsHistoryAwareSelection = exclusionRes.handles.size > 0;
      const lookupLimit = resolveLookupLimit(
        requestedLimit,
        needsHistoryAwareSelection
      );

      const userInfoRes = await fetchBackend<UserInfoPayload>({
        path: "/user-info",
        authHeader,
      });

      if (!userInfoRes.ok) {
        return {
          success: false,
          error: `Couldn't load your account context: ${userInfoRes.error}`,
        };
      }

      const sourceHandle =
        normalizeHandle(userInfoRes.data.handle) ??
        normalizeHandle(userInfoRes.data.x_handle) ??
        normalizeHandle(userInfoRes.data.username) ??
        normalizeHandle(userInfoRes.data.twitter_handle);

      if (!sourceHandle) {
        return {
          success: false,
          error:
            "Couldn't determine your X handle from your account. Connect or refresh your account first.",
        };
      }

      const normalizedObjective = objective?.trim() || DEFAULT_OBJECTIVE;
      const normalizedTone = tone?.trim() || DEFAULT_TONE;
      const normalizedMessageTemplate = cleanProvidedTemplate(messageTemplate);
      const normalizedMessageHints = messageHints?.trim() || null;
      const hasExplicitHandles = (handles?.length ?? 0) > 0;
      const shouldUseAudience =
        !hasExplicitHandles &&
        (recipientSource === "audience" ||
          Boolean(audienceShortId?.trim()) ||
          Boolean(audienceName?.trim()));
      const inferredSmartFollowerAudience =
        !hasExplicitHandles &&
        !shouldUseAudience &&
        recipientSource === "auto" &&
        mentionsSmartFollowers(summary);
      const shouldUseSmartFollowers =
        !hasExplicitHandles &&
        !shouldUseAudience &&
        (recipientSource === "smart_followers" || inferredSmartFollowerAudience);
      const shouldUseDirectory =
        (!hasExplicitHandles &&
          !shouldUseAudience &&
          !shouldUseSmartFollowers &&
          recipientSource === "directory") ||
        (recipientSource === "auto" &&
          !shouldUseAudience &&
          !shouldUseSmartFollowers &&
          (filters?.length ?? 0) > 0);

      let recipients: AgentDmRecipient[] = [];
      let recipientSummary =
        summary?.trim() ||
        (shouldUseAudience
          ? `people in saved list ${audienceName?.trim() || audienceShortId?.trim() || ""}`.trim()
          : shouldUseSmartFollowers
            ? `smart followers of @${sourceHandle}`
            : `followers of @${sourceHandle}`);
      let sourceType: AgentDmDraftBatch["sourceType"] = "followers";

      if (hasExplicitHandles) {
        const explicitRecipients = buildExplicitRecipients(
          handles,
          lookupLimit
        );

        if (!explicitRecipients.ok) {
          return {
            success: false,
            error: explicitRecipients.error,
          };
        }

        recipients = explicitRecipients.recipients;
        recipientSummary =
          summary?.trim() || explicitRecipients.recipientSummary;
        sourceType = "directory";
      } else if (shouldUseAudience) {
        const resolvedAudience = await resolveAudienceByNameOrShortId({
          authHeader,
          audienceShortId,
          audienceName,
        });

        if (!resolvedAudience.ok) {
          return {
            success: false,
            error: resolvedAudience.error,
          };
        }

        const audienceRecipients = await fetchAudienceRecipients({
          authHeader,
          audienceShortId: resolvedAudience.audience.short_id,
          requestedLimit: lookupLimit,
        });

        if (!audienceRecipients.ok) {
          return {
            success: false,
            error: audienceRecipients.error,
          };
        }

        recipients = audienceRecipients.recipients;
        recipientSummary =
          summary?.trim() ||
          `people in saved list ${resolvedAudience.audience.audience_name}`;
        sourceType = "directory";
      } else if (shouldUseSmartFollowers) {
        const smartFollowersRecipients = await fetchFollowerRecipients({
          authHeader,
          sourceHandle,
          requestedLimit: lookupLimit,
          segment: "smart",
          sortBy: "smart_desc",
        });

        if (!smartFollowersRecipients.ok) {
          return {
            success: false,
            error: smartFollowersRecipients.error,
          };
        }

        recipients = smartFollowersRecipients.recipients;
      } else if (shouldUseDirectory) {
        const directoryRecipients = await fetchDirectoryRecipients({
          authHeader,
          availableOptions,
          rawFilters: filters ?? [],
          requestedLimit: lookupLimit,
        });

        if (!directoryRecipients.ok) {
          return {
            success: false,
            error: directoryRecipients.error,
          };
        }

        recipients = directoryRecipients.recipients;
        recipientSummary =
          summary?.trim() || directoryRecipients.recipientSummary;
        sourceType = "directory";
      } else {
        const followersRecipients = await fetchFollowerRecipients({
          authHeader,
          sourceHandle,
          requestedLimit: lookupLimit,
          segment: "all",
          sortBy: "followers_desc",
        });

        if (!followersRecipients.ok) {
          return {
            success: false,
            error: followersRecipients.error,
          };
        }

        recipients = followersRecipients.recipients;
      }

      const exclusionOutcome = applyRecipientExclusions({
        recipients,
        requestedLimit,
        exclusionHandles: exclusionRes.handles,
      });
      recipients = exclusionOutcome.recipients;

      if (recipients.length === 0) {
        return {
          success: false,
          error:
            "After applying the requested recipient exclusions, there were no eligible accounts left to draft for. Try a broader audience, a smaller exclusion window, or fewer exclusion rules.",
        };
      }

      const selfRecipient = recipients.find(
        (recipient) => recipient.handle === sourceHandle
      );
      if (selfRecipient) {
        return {
          success: false,
          error:
            "Cannot prepare a DM draft to the same X handle as the sending account. Choose the other party in the conversation or a different recipient.",
        };
      }

      const exclusionWarning =
        exclusionOutcome.excludedCount > 0
          ? `Excluded ${exclusionOutcome.excludedCount} previously contacted or explicitly skipped accounts before building this draft batch.`
          : exclusionRes.handles.size > 0 && exclusionOutcome.remainingPoolCount < requestedLimit
            ? `Only ${recipients.length} eligible recipients were available after applying the requested exclusions.`
            : undefined;

      let resolvedMessageTemplate = normalizedMessageTemplate;

      if (!resolvedMessageTemplate) {
        const contentRes = await fetchBackend<GenerateResponsePayload>({
          path: "/ai/generate-response",
          authHeader,
          method: "POST",
          params: {
            stream: false,
          },
          body: {
            contents: [
              {
                parts: [
                  {
                    text: buildDraftPrompt({
                      sourceHandle,
                      recipientSummary,
                      objective: normalizedObjective,
                      tone: normalizedTone,
                      messageHints: normalizedMessageHints,
                    }),
                  },
                ],
              },
            ],
          },
        });

        if (!contentRes.ok) {
          return {
            success: false,
            error: `Couldn't generate the DM template: ${contentRes.error}`,
          };
        }

        resolvedMessageTemplate = cleanProvidedTemplate(
          contentRes.data?.result?.text ?? contentRes.data?.text
        );

        if (!resolvedMessageTemplate) {
          return {
            success: false,
            error:
              "Couldn't generate the DM template. Ask the model to try again or provide the exact DM copy.",
          };
        }
      }

      const draftBatch: AgentDmDraftBatch = {
        batchId: `dm-draft-${sourceHandle}-${Date.now()}`,
        sourceType,
        sourceHandle,
        objective: normalizedObjective,
        tone: normalizedTone,
        warning: mergeWarnings(warning, exclusionWarning) ?? null,
        messageTemplate: resolvedMessageTemplate,
        recipients,
        createdAt: new Date().toISOString(),
      };

      const finalWarning = mergeWarnings(warning, exclusionWarning);
      return {
        success: true,
        draftBatch,
        warning: finalWarning,
        hint:
          finalWarning
            ? `${finalWarning} A DM draft batch is ready. Ask the user to review the recipients and click Send or Reject in the draft card.`
            : "A DM draft batch is ready. Ask the user to review the recipients and click Send or Reject in the draft card.",
      };
    },
  });
}
