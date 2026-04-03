import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
  type UseInfiniteQueryResult,
  type UseQueryResult,
} from "@tanstack/react-query";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { createQS } from "@/lib/utils";
import type {
  EventListItem,
  EventPerson,
  EventSortKey,
  EventsCountSummary,
  EventsFilters,
  EventsListPage,
} from "./types";

const EVENTS_PAGE_SIZE = 50;

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toRecordArray(value: unknown): JsonRecord[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord);
}

function getCandidateRoots(value: unknown): JsonRecord[] {
  if (!isRecord(value)) return [];
  const roots: JsonRecord[] = [value];

  const data = value.data;
  if (isRecord(data)) roots.push(data);

  const result = value.result;
  if (isRecord(result)) roots.push(result);

  return roots;
}

function pickValue(record: JsonRecord, keys: string[]): unknown {
  for (const key of keys) {
    const value = record[key];
    if (value != null) return value;
  }
  return undefined;
}

function pickString(record: JsonRecord, keys: string[]): string | undefined {
  const value = pickValue(record, keys);
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return undefined;
}

function pickNumber(record: JsonRecord, keys: string[]): number | undefined {
  const value = pickValue(record, keys);
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const normalized = value.replace(/,/g, "").trim();
    if (!normalized) return undefined;
    const parsed = Number(normalized);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function pickBoolean(record: JsonRecord, keys: string[]): boolean | undefined {
  const value = pickValue(record, keys);
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    if (value === "true" || value === "1") return true;
    if (value === "false" || value === "0") return false;
  }
  return undefined;
}

function findNumber(roots: JsonRecord[], keys: string[]): number | undefined {
  for (const root of roots) {
    const value = pickNumber(root, keys);
    if (value != null) return value;
  }
  return undefined;
}

function findBoolean(roots: JsonRecord[], keys: string[]): boolean | undefined {
  for (const root of roots) {
    const value = pickBoolean(root, keys);
    if (value != null) return value;
  }
  return undefined;
}

function clampPercentage(value?: number): number | undefined {
  if (value == null || !Number.isFinite(value)) return undefined;
  return Math.max(0, Math.min(100, value));
}

function normalizeIdentityPart(value?: string): string {
  const normalized = value?.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") ?? "";
  return normalized.replace(/^-+|-+$/g, "") || "unknown";
}

function buildSyntheticEventId(parts: Array<string | undefined>): string {
  return `event:${parts.map((part) => normalizeIdentityPart(part)).join(":")}`;
}

function pickEventApiId(
  raw: JsonRecord,
  megaEventId: string | undefined,
  fallbackId: string,
): string {
  const directEventId = pickString(raw, ["event_api_id", "event_id"]);
  if (directEventId) return directEventId;

  const legacyId = pickString(raw, ["id"]);
  if (legacyId && legacyId !== megaEventId) {
    return legacyId;
  }

  return fallbackId;
}

function dedupeEvents(events: EventListItem[]): EventListItem[] {
  const seen = new Set<string>();
  return events.filter((event) => {
    if (seen.has(event.id)) return false;
    seen.add(event.id);
    return true;
  });
}

function extractGroupRecords(payload: unknown): JsonRecord[] {
  const roots = getCandidateRoots(payload);

  for (const root of roots) {
    const groups = toRecordArray(root.events_by_mega_event);
    if (groups.length > 0) return groups;
  }

  for (const root of roots) {
    const groupedResults = toRecordArray(root.results);
    if (groupedResults.some((group) => toRecordArray(group.events).length > 0)) {
      return groupedResults;
    }
  }

  for (const root of roots) {
    const directEvents = toRecordArray(root.events);
    if (directEvents.length > 0) {
      return [{ events: directEvents }];
    }
  }

  return toRecordArray(payload);
}

function normalizePersonArray(value: unknown): EventPerson[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isRecord)
    .map((p) => ({
      name: pickString(p, ["name"]) ?? "",
      apiId: pickString(p, ["api_id"]),
      avatarUrl: pickString(p, ["avatar_url"]),
      twitterHandle: pickString(p, ["twitter_handle"]),
      website: pickString(p, ["website"]),
      bioShort: pickString(p, ["bio_short"]),
    }))
    .filter((p) => p.name.length > 0);
}

function normalizeEventRecord(raw: JsonRecord, group: JsonRecord, index: number): EventListItem {
  const megaEventId = pickString(group, [
    "mega_event_calendar_api_id",
    "mega_event_api_id",
    "mega_event_id",
    "calendar_api_id",
    "id",
  ]);

  const megaEventName =
    pickString(group, ["mega_event", "mega_event_name", "name", "title"]) ??
    megaEventId;

  const startDateTime = pickString(raw, [
    "start_at",
    "start_datetime",
    "start_date_time",
    "event_start_datetime",
  ]);

  const endDateTime = pickString(raw, [
    "end_at",
    "end_datetime",
    "end_date_time",
    "event_end_datetime",
  ]);

  const eventName =
    pickString(raw, ["event_name", "name", "title"]) ??
    `Event ${index + 1}`;
  const eventDate = pickString(raw, ["event_date", "date", "start_date", "event_day"]);
  const city = pickString(raw, ["city", "event_city", "venue_city", "location_city"]);
  const country = pickString(raw, [
    "country",
    "event_country",
    "venue_country",
    "location_country",
    "location",
  ]);

  const syntheticEventId = buildSyntheticEventId([
    megaEventId,
    eventName,
    startDateTime ?? eventDate,
    endDateTime,
    city,
    country,
  ]);
  const eventApiId = pickEventApiId(raw, megaEventId, syntheticEventId);

  return {
    id: eventApiId,
    eventApiId,
    eventName,
    megaEventId,
    megaEventName,
    eventDate,
    startDateTime,
    endDateTime,
    city,
    country,
    timezone: pickString(raw, ["timezone", "event_timezone"]),
    guestsCount: pickNumber(raw, ["guests_count", "guest_count", "total_guests"]),
    vcPercentage: clampPercentage(pickNumber(raw, ["vc_percentage"])),
    vcCount: pickNumber(raw, ["vc_count"]),
    projectPercentage: clampPercentage(
      pickNumber(raw, ["project_percentage"])
    ),
    projectCount: pickNumber(raw, ["project_count"]),
    kolPercentage: clampPercentage(pickNumber(raw, ["kol_percentage"])),
    kolCount: pickNumber(raw, ["kol_count"]),
    eventScore: pickNumber(raw, ["event_score", "score"]),
    eventUrl: pickString(raw, [
      "event_url",
      "url",
      "luma_event_url",
      "registration_url",
    ]),
    eventCategory: pickString(raw, ["event_category", "category"]),
    hosts: normalizePersonArray(raw.hosts),
    featuredGuests: normalizePersonArray(raw.featured_guests),
  };
}

function normalizeEventsListResponse(payload: unknown): EventsListPage {
  const roots = getCandidateRoots(payload);
  const groupRecords = extractGroupRecords(payload);

  const events = dedupeEvents(
    groupRecords.flatMap((group, groupIndex) => {
      const nestedEvents = toRecordArray(group.events);
      const records =
        nestedEvents.length > 0
          ? nestedEvents
          : pickString(group, ["event_name", "name", "title"])
            ? [group]
            : [];

      return records.map((record, eventIndex) =>
        normalizeEventRecord(record, group, groupIndex * 1000 + eventIndex)
      );
    }),
  );

  const start = findNumber(roots, ["start", "offset"]) ?? 0;
  const limit = findNumber(roots, ["limit", "page_size"]) ?? EVENTS_PAGE_SIZE;
  const totalCount = findNumber(roots, [
    "total_count",
    "events_count",
    "event_count",
    "count",
  ]);
  const isMoreData =
    findBoolean(roots, ["is_more_data", "has_more"]) ??
    (typeof totalCount === "number" ? start + events.length < totalCount : false);

  const megaEventCount = new Set(
    events
      .map((event) => event.megaEventId ?? event.megaEventName)
      .filter(Boolean)
  ).size;

  return {
    events,
    start,
    limit,
    totalCount,
    isMoreData,
    megaEventCount,
  };
}

function normalizeEventsCountResponse(payload: unknown): EventsCountSummary {
  const roots = getCandidateRoots(payload);

  let categoryCounts: Record<string, number> | undefined;
  for (const root of roots) {
    const cc = root.category_counts;
    if (isRecord(cc)) {
      categoryCounts = {};
      for (const [key, val] of Object.entries(cc)) {
        if (typeof val === "number") categoryCounts[key] = val;
      }
      break;
    }
  }

  let cityCounts: Array<{ city: string; eventCount: number }> | undefined;
  for (const root of roots) {
    const rawCityCounts = root.city_counts;
    if (!Array.isArray(rawCityCounts)) continue;

    cityCounts = rawCityCounts
      .filter(isRecord)
      .map((entry) => {
        const city = pickString(entry, ["city"]);
        const eventCount = pickNumber(entry, ["event_count", "count"]);
        if (!city || eventCount == null) return null;
        return { city, eventCount };
      })
      .filter((entry): entry is { city: string; eventCount: number } => entry !== null);
    break;
  }

  let dateKeys: string[] | undefined;
  for (const root of roots) {
    const rawDates = root.dates;
    if (!Array.isArray(rawDates)) continue;
    dateKeys = rawDates.filter((value): value is string => typeof value === "string");
    break;
  }

  return {
    totalEvents: findNumber(roots, [
      "total_count",
      "events_count",
      "event_count",
      "count",
      "total_events",
    ]),
    totalMegaEvents: findNumber(roots, [
      "mega_events_count",
      "mega_event_count",
      "total_mega_events",
    ]),
    totalGuests: findNumber(roots, [
      "guests_count",
      "guest_count",
      "total_guests",
      "total_guests_count",
    ]),
    categoryCounts,
    cityCounts,
    dateKeys,
  };
}

async function getAuthHeaders(): Promise<HeadersInit> {
  const token = await getClerkToken();
  if (!token) {
    throw new Error("Authentication required to load events.");
  }

  return {
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  };
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const payload = await response.json();
    if (isRecord(payload) && typeof payload.error === "string") return payload.error;
  } catch {
    // fall through to text parsing
  }

  try {
    const text = await response.text();
    if (text.trim()) return text.trim();
  } catch {
    // ignore
  }

  return `HTTP ${response.status}`;
}

async function getEventsListPage(
  sortBy: EventSortKey,
  filters: EventsFilters,
  start: number,
  options?: { limit?: number; signal?: AbortSignal }
): Promise<EventsListPage> {
  const params: Record<string, string> = {
    start: String(start),
    limit: String(options?.limit ?? EVENTS_PAGE_SIZE),
    sort_by: sortBy,
  };

  if (filters.searchTerm) params.search_term = filters.searchTerm;
  if (filters.megaEventCalendarApiIds) {
    params.mega_event_calendar_api_ids = filters.megaEventCalendarApiIds;
  }
  if (filters.startDateGte) params.start_date_gte = filters.startDateGte;
  if (filters.startDateLte) params.start_date_lte = filters.startDateLte;
  if (filters.timezone) params.timezone = filters.timezone;
  if (filters.guestsCountGte) params.guests_count_gte = filters.guestsCountGte;
  if (filters.eventScoreGte) params.event_score_gte = filters.eventScoreGte;
  if (filters.eventCategory) params.event_category = filters.eventCategory;
  if (filters.city) params.city = filters.city;
  if (filters.hostName) params.host_name = filters.hostName;

  const headers = await getAuthHeaders();
  const response = await fetch(`/api/events/list?${createQS(params)}`, {
    headers,
    signal: options?.signal,
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const json = await response.json();
  return normalizeEventsListResponse(json);
}

async function getEventsCount(filters: EventsFilters): Promise<EventsCountSummary> {
  const params: Record<string, string> = {};

  if (filters.searchTerm) params.search_term = filters.searchTerm;
  if (filters.megaEventCalendarApiIds) {
    params.mega_event_calendar_api_ids = filters.megaEventCalendarApiIds;
  }
  if (filters.startDateGte) params.start_date_gte = filters.startDateGte;
  if (filters.startDateLte) params.start_date_lte = filters.startDateLte;
  if (filters.timezone) params.timezone = filters.timezone;
  if (filters.guestsCountGte) params.guests_count_gte = filters.guestsCountGte;
  if (filters.eventScoreGte) params.event_score_gte = filters.eventScoreGte;
  if (filters.eventCategory) params.event_category = filters.eventCategory;
  if (filters.city) params.city = filters.city;
  if (filters.hostName) params.host_name = filters.hostName;

  const headers = await getAuthHeaders();
  const response = await fetch(`/api/events/count?${createQS(params)}`, {
    headers,
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const json = await response.json();
  return normalizeEventsCountResponse(json);
}

export function useEventsList(
  sortBy: EventSortKey = "event_date_desc",
  filters: EventsFilters = {},
  enabled: boolean = true
): UseInfiniteQueryResult<EventsListPage, Error> {
  return useInfiniteQuery({
    queryKey: ["events", "list", sortBy, filters],
    queryFn: ({ pageParam, signal }) =>
      getEventsListPage(sortBy, filters, pageParam as number, { signal }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      if (!lastPage.isMoreData || lastPage.events.length === 0) return undefined;
      return lastPage.start + lastPage.limit;
    },
    staleTime: 1000 * 60 * 5,
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useEventsCount(
  filters: EventsFilters,
  enabled: boolean = true
): UseQueryResult<EventsCountSummary, Error> {
  return useQuery({
    queryKey: ["events", "count", filters],
    queryFn: () => getEventsCount(filters),
    staleTime: 1000 * 60 * 5,
    enabled,
  });
}

export type { EventListItem, EventPerson, EventSortKey, EventsCountSummary, EventsFilters };
