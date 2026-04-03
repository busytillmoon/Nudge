import type {
  ProjectDnaSourceRow,
  ProjectNamedItem,
  ProjectProfileSummaryResponse,
  ProjectReference,
  ProjectStrategicPartnerships,
} from "../types";

const DEFAULT_PROJECT_DNA_API_URL = "https://project-dna-api-production.up.railway.app";

type ProjectDnaServiceResponse = {
  project?: {
    handle?: string | null;
  } | null;
  summary?: {
    oneLineDescription?: string | null;
    summaryJson?: Record<string, unknown> | null;
    summaryShape?: string | null;
    modelUsed?: string | null;
    sourceProvider?: string | null;
  } | null;
  sources?: Array<Record<string, unknown>> | null;
};

type UnknownRecord = Record<string, unknown>;

function normalizeHandle(value: string): string {
  return value.trim().replace(/^@/, "").toLowerCase();
}

function hasText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function toRecord(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function toRecordArray(value: unknown): UnknownRecord[] {
  return Array.isArray(value) ? value.map(toRecord).filter((item): item is UnknownRecord => Boolean(item)) : [];
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter(hasText).map((item) => item.trim());
}

function toReference(value: unknown): ProjectReference | null {
  const record = toRecord(value);
  if (!record) {
    return null;
  }

  const tweetId = hasText(record.tweetId) ? record.tweetId.trim() : null;
  const posted = hasText(record.posted) ? record.posted.trim() : null;

  return tweetId || posted ? { tweetId, posted } : null;
}

function toNamedItem(value: unknown): ProjectNamedItem | null {
  if (hasText(value)) {
    return { name: value.trim() };
  }

  const record = toRecord(value);
  if (!record || !hasText(record.name)) {
    return null;
  }

  return {
    name: record.name.trim(),
    description: hasText(record.description) ? record.description.trim() : null,
    handle: hasText(record.handle) ? record.handle.trim() : null,
    reference: toReference(record.reference),
  };
}

function toNamedItems(value: unknown): ProjectNamedItem[] {
  if (!Array.isArray(value)) return [];
  return value.map(toNamedItem).filter((item): item is ProjectNamedItem => Boolean(item));
}

function toExecutiveSummary(value: unknown): Record<string, { summary?: string | null; key_points?: string[] | null }> | null {
  if (hasText(value)) {
    return {
      "Project Identity": {
        summary: value.trim(),
        key_points: [],
      },
    };
  }

  const record = toRecord(value);
  if (!record) {
    return null;
  }

  const normalized = Object.entries(record).reduce<
    Record<string, { summary?: string | null; key_points?: string[] | null }>
  >((accumulator, [key, block]) => {
    if (hasText(block)) {
      accumulator[key] = { summary: block.trim(), key_points: [] };
      return accumulator;
    }

    const blockRecord = toRecord(block);
    if (!blockRecord) {
      return accumulator;
    }

    accumulator[key] = {
      summary: hasText(blockRecord.summary) ? blockRecord.summary.trim() : null,
      key_points: toStringArray(blockRecord.key_points),
    };
    return accumulator;
  }, {});

  return Object.keys(normalized).length > 0 ? normalized : null;
}

function normalizeRecentDevelopments(summaryRecord: UnknownRecord): ProjectNamedItem[] | null {
  const recentDevelopments = toRecord(summaryRecord.recent_developments);
  if (!recentDevelopments) {
    const direct = toNamedItems(summaryRecord.recent_developments);
    return direct.length > 0 ? direct : null;
  }

  const combined = [
    ...toNamedItems(recentDevelopments.product_enhancements),
    ...toNamedItems(recentDevelopments.listings),
  ];

  return combined.length > 0 ? combined : null;
}

function normalizeCommunityInitiatives(summaryRecord: UnknownRecord): ProjectNamedItem[] | null {
  const direct = toNamedItems(summaryRecord.community_initiatives);
  if (direct.length > 0) {
    return direct;
  }

  const recentDevelopments = toRecord(summaryRecord.recent_developments);
  if (!recentDevelopments) {
    return null;
  }

  const nested = toNamedItems(recentDevelopments.community_initiatives);
  return nested.length > 0 ? nested : null;
}

function partitionPartnerships(items: ProjectNamedItem[]): ProjectStrategicPartnerships {
  const initial: Required<ProjectStrategicPartnerships> = {
    community_growth: [],
    strategic_alliances: [],
    technology_integrations: [],
    advertisement_partnerships: [],
    other_areas: [],
  };

  for (const item of items) {
    const combinedText = `${item.name} ${item.description ?? ""}`.toLowerCase();

    if (combinedText.includes("community") || combinedText.includes("growth")) {
      initial.community_growth.push(item);
      continue;
    }

    if (
      combinedText.includes("integrat") ||
      combinedText.includes("protocol") ||
      combinedText.includes("api") ||
      combinedText.includes("infrastructure")
    ) {
      initial.technology_integrations.push(item);
      continue;
    }

    if (
      combinedText.includes("advertis") ||
      combinedText.includes("media") ||
      combinedText.includes("promotion")
    ) {
      initial.advertisement_partnerships.push(item);
      continue;
    }

    if (
      combinedText.includes("alliance") ||
      combinedText.includes("partner") ||
      combinedText.includes("ecosystem") ||
      combinedText.includes("collaborat")
    ) {
      initial.strategic_alliances.push(item);
      continue;
    }

    initial.other_areas.push(item);
  }

  return {
    community_growth: initial.community_growth,
    strategic_alliances: initial.strategic_alliances,
    technology_integrations: initial.technology_integrations,
    advertisement_partnerships: initial.advertisement_partnerships,
    other_areas: initial.other_areas,
  };
}

function normalizeStrategicPartnerships(value: unknown): ProjectStrategicPartnerships | null {
  const record = toRecord(value);
  if (!record) {
    return null;
  }

  const normalized: ProjectStrategicPartnerships = {
    community_growth: toNamedItems(record.community_growth),
    strategic_alliances: toNamedItems(record.strategic_alliances),
    technology_integrations: toNamedItems(record.technology_integrations),
    advertisement_partnerships: toNamedItems(record.advertisement_partnerships),
    other_areas: toNamedItems(record.other_areas),
  };

  const alreadyGrouped = Object.values(normalized).some((items) => Array.isArray(items) && items.length > 0);
  if (alreadyGrouped) {
    return normalized;
  }

  const specificPartnerships = toNamedItems(record.specific_partnerships);
  if (specificPartnerships.length === 0) {
    return null;
  }

  return partitionPartnerships(specificPartnerships);
}

function normalizeTeamAndLeadership(value: unknown): UnknownRecord | null {
  const record = toRecord(value);
  if (!record) {
    return null;
  }

  const normalized: UnknownRecord = {
    core_team_members: Array.isArray(record.core_team_members) ? record.core_team_members : [],
    team_overview_and_culture: hasText(record.team_overview_and_culture)
      ? record.team_overview_and_culture.trim()
      : hasText(record.team_overview)
        ? record.team_overview.trim()
        : null,
    technical_expertise_demonstrated:
      toStringArray(record.technical_expertise_demonstrated).length > 0
        ? toStringArray(record.technical_expertise_demonstrated)
        : toStringArray(record.technical_expertise),
    business_development_and_strategy_execution:
      toStringArray(record.business_development_and_strategy_execution).length > 0
        ? toStringArray(record.business_development_and_strategy_execution)
        : toStringArray(record.business_development),
    product_development_and_innovation_approach:
      toStringArray(record.product_development_and_innovation_approach).length > 0
        ? toStringArray(record.product_development_and_innovation_approach)
        : toStringArray(record.product_development),
    execution_track_record_and_milestones_achieved:
      toStringArray(record.execution_track_record_and_milestones_achieved).length > 0
        ? toStringArray(record.execution_track_record_and_milestones_achieved)
        : toStringArray(record.execution_track_record),
    community_engagement_and_marketing_effectiveness:
      toStringArray(record.community_engagement_and_marketing_effectiveness).length > 0
        ? toStringArray(record.community_engagement_and_marketing_effectiveness)
        : toStringArray(record.community_engagement),
  };

  return normalized;
}

function normalizeCoreTechnology(value: unknown): UnknownRecord | null {
  const record = toRecord(value);
  if (!record) {
    return null;
  }

  return {
    ...record,
    core_features: toNamedItems(record.core_features),
    product_ecosystem: toNamedItems(record.product_ecosystem),
  };
}

function toSourceRows(value: unknown): ProjectDnaSourceRow[] {
  return toRecordArray(value).map((record) => ({
    id: hasText(record.id) ? record.id.trim() : `${record.sourceType ?? "source"}:${record.sourceRef ?? ""}`,
    sourceType: hasText(record.sourceType) ? record.sourceType.trim() : null,
    sourceRef: hasText(record.sourceRef) ? record.sourceRef.trim() : null,
    sourceUrl: hasText(record.sourceUrl) ? record.sourceUrl.trim() : null,
    contentType: hasText(record.contentType) ? record.contentType.trim() : null,
    httpStatus: typeof record.httpStatus === "number" ? record.httpStatus : null,
    fetchedAt: hasText(record.fetchedAt) ? record.fetchedAt.trim() : null,
    createdAt: hasText(record.createdAt) ? record.createdAt.trim() : null,
    payload: toRecord(record.payload),
  }));
}

function normalizeSummaryRecord(summaryRecord: UnknownRecord): ProjectProfileSummaryResponse {
  const normalized: ProjectProfileSummaryResponse = {
    ...(summaryRecord as ProjectProfileSummaryResponse),
    executive_summary: toExecutiveSummary(summaryRecord.executive_summary),
    core_technology: normalizeCoreTechnology(summaryRecord.core_technology),
    recent_developments: normalizeRecentDevelopments(summaryRecord),
    community_initiatives: normalizeCommunityInitiatives(summaryRecord),
    strategic_partnerships: normalizeStrategicPartnerships(summaryRecord.strategic_partnerships),
    team_and_leadership: normalizeTeamAndLeadership(summaryRecord.team_and_leadership),
  };

  return normalized;
}

export function getProjectDnaApiBaseUrl(): string {
  const configured = process.env.PROJECT_DNA_API_URL?.trim();
  return configured && configured.length > 0
    ? configured.replace(/\/+$/, "")
    : DEFAULT_PROJECT_DNA_API_URL;
}

export function normalizeProjectDnaServiceResponse(
  payload: ProjectDnaServiceResponse,
  requestedHandle: string
): ProjectProfileSummaryResponse | null {
  const summaryRecord = toRecord(payload.summary?.summaryJson);
  if (!summaryRecord) {
    return null;
  }

  const normalizedHandle =
    typeof payload.project?.handle === "string" && payload.project.handle.trim().length > 0
      ? normalizeHandle(payload.project.handle)
      : typeof summaryRecord.handle === "string" && summaryRecord.handle.trim().length > 0
        ? normalizeHandle(summaryRecord.handle)
        : normalizeHandle(requestedHandle);

  const normalizedSummary = normalizeSummaryRecord(summaryRecord);
  const sourceRows = toSourceRows(payload.sources);

  return {
    ...normalizedSummary,
    handle: normalizedHandle,
    one_line_description:
      typeof payload.summary?.oneLineDescription === "string"
        ? payload.summary.oneLineDescription
        : typeof normalizedSummary.one_line_description === "string"
          ? normalizedSummary.one_line_description
          : null,
    __projectDnaMeta: {
      sourceRows,
      sourceProvider: hasText(payload.summary?.sourceProvider) ? payload.summary?.sourceProvider : null,
      modelUsed: hasText(payload.summary?.modelUsed) ? payload.summary?.modelUsed : null,
      summaryShape: hasText(payload.summary?.summaryShape) ? payload.summary?.summaryShape : null,
    },
  };
}

export async function fetchProjectDnaSummaryFromService(
  handle: string,
  fetchImpl: typeof fetch = fetch
): Promise<ProjectProfileSummaryResponse | null> {
  const normalizedHandle = normalizeHandle(handle);
  const response = await fetchImpl(
    `${getProjectDnaApiBaseUrl()}/api/projects/${encodeURIComponent(normalizedHandle)}`,
    {
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    }
  );

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Project DNA upstream returned HTTP ${response.status}`);
  }

  const payload = (await response.json()) as ProjectDnaServiceResponse;
  return normalizeProjectDnaServiceResponse(payload, normalizedHandle);
}

export async function fetchProjectDnaSummaryViaRoute(
  handle: string,
  fetchImpl: typeof fetch = fetch
): Promise<ProjectProfileSummaryResponse | null> {
  const normalizedHandle = normalizeHandle(handle);
  const response = await fetchImpl(`/api/project-dna/${encodeURIComponent(normalizedHandle)}`, {
    headers: {
      Accept: "application/json",
    },
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Project DNA route returned HTTP ${response.status}`);
  }

  return (await response.json()) as ProjectProfileSummaryResponse;
}
