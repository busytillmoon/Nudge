import {
  InfiniteData,
  useInfiniteQuery,
  useQueries,
  useQuery,
  type UseInfiniteQueryResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { createQS } from '@/lib/utils';
import { getClerkToken } from '@/lib/auth/clerk-token';
import {
  createDirectoryAuthRequiredError,
  shouldRetryDirectoryRequest,
} from './auth';
import type {
  DirectoryProfilesResponse,
  DirectorySortKey,
  DirectoryEventsResponse,
  DirectoryFilterParams,
  DirectoryProfileAPI,
  EventsFilterOptionsResponse,
} from '../types';

// Fetch events filter options (mega_events, professions, etc.)
async function getEventsFilterOptions(): Promise<EventsFilterOptionsResponse> {
  const token = await getClerkToken();
  if (!token) throw createDirectoryAuthRequiredError();
  const headers: HeadersInit = { Accept: 'application/json' };
  headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch('/api/events/filter-options', { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  return json as EventsFilterOptionsResponse;
}

export function useEventsFilterOptions(): UseQueryResult<
  EventsFilterOptionsResponse,
  Error
> {
  return useQuery<EventsFilterOptionsResponse, Error>({
    queryKey: ['events', 'filter-options'],
    queryFn: getEventsFilterOptions,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
    retry: shouldRetryDirectoryRequest,
  });
}

// Fetch all events (mega-events and their events)
async function getDirectoryEvents(): Promise<DirectoryEventsResponse> {
  const token = await getClerkToken();
  if (!token) throw createDirectoryAuthRequiredError();
  const headers: HeadersInit = { Accept: 'application/json' };
  headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch('/api/directory/all-events', {
    headers,
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const json = await res.json();
  return json as DirectoryEventsResponse;
}

// Hook for fetching all events
export function useDirectoryEvents(): UseQueryResult<
  DirectoryEventsResponse,
  Error
> {
  return useQuery<DirectoryEventsResponse, Error>({
    queryKey: ['directory', 'all-events'],
    queryFn: getDirectoryEvents,
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
    refetchOnWindowFocus: false,
    retry: shouldRetryDirectoryRequest,
  });
}

// Fetch directory profiles with all filter options
async function getDirectoryProfiles(
  sortBy: DirectorySortKey = 'quality_score_desc',
  page: number = 0,
  filters: DirectoryFilterParams = {},
  options?: { limit?: number; signal?: AbortSignal }
): Promise<DirectoryProfilesResponse> {
  const hasHandleFilter = (filters.handles?.length ?? 0) > 0;
  const limit = options?.limit ?? (hasHandleFilter ? 100 : 30);
  const start = page * limit;

  const params: Record<string, string> = {
    start: String(start),
    limit: String(limit),
  };
  // Omit sort_by when handle filter is used to preserve input order
  if (!hasHandleFilter) {
    params.sort_by = sortBy;
  }

  // Add filter params - comma-separated handle (commas not encoded)
  const handles = filters.handles ?? [];
  if (filters.profession) params.profession = filters.profession;
  if (filters.profession_none) params.profession_none = filters.profession_none;
  if (filters.entityType) params.entity_type = filters.entityType;
  if (filters.tags) params.tags = filters.tags;
  if (filters.tags_all) params.tags_all = filters.tags_all;
  if (filters.tags_none) params.tags_none = filters.tags_none;
  if (filters.asset_class) params.asset_class = filters.asset_class;
  if (filters.asset_class_none) params.asset_class_none = filters.asset_class_none;
  if (filters.current_role_title)
    params.current_role_title = filters.current_role_title;
  if (filters.current_role_title_none)
    params.current_role_title_none = filters.current_role_title_none;
  if (filters.current_company) params.current_company = filters.current_company;
  if (filters.current_company_none)
    params.current_company_none = filters.current_company_none;
  if (filters.followed_watchlist_authors)
    params.followed_watchlist_authors = filters.followed_watchlist_authors;
  if (filters.followed_watchlist_authors_all)
    params.followed_watchlist_authors_all =
      filters.followed_watchlist_authors_all;
  if (filters.followed_watchlist_authors_none)
    params.followed_watchlist_authors_none =
      filters.followed_watchlist_authors_none;
  if (filters.handleSearchKey)
    params.handle_search_key = filters.handleSearchKey;
  if (filters.bioSearchKey)
    params.bio_search_key = filters.bioSearchKey;
  if (filters.bioSearchKeyAny)
    params.bio_search_key_any = filters.bioSearchKeyAny;
  if (filters.searchKey)
    params.search_key = filters.searchKey;
  if (filters.megaEventId)
    params.mega_event_calendar_api_ids = filters.megaEventId;
  if (filters.eventId) params.event_api_ids = filters.eventId;
  if (filters.department) params.department = filters.department;
  if (filters.department_none) params.department_none = filters.department_none;
  if (filters.project) params.project = filters.project;
  if (filters.project_all) params.project_all = filters.project_all;
  if (filters.project_none) params.project_none = filters.project_none;
  if (filters.narrative) params.narrative = filters.narrative;
  if (filters.narrative_all) params.narrative_all = filters.narrative_all;
  if (filters.narrative_none) params.narrative_none = filters.narrative_none;
  if (filters.location) params.location = filters.location;
  if (filters.location_none) params.location_none = filters.location_none;
  if (filters.tge_status) params.tge_status = filters.tge_status;
  if (filters.is_verified) params.is_verified = filters.is_verified;
  if (filters.is_smart_follower) params.is_smart_follower = filters.is_smart_follower;
  // Prefer author IDs (resolved at selection time); fall back to handles if IDs unavailable
  if (filters.follows_author_ids) params.follows_author_ids = filters.follows_author_ids;
  else if (filters.follows_handles) params.follows_handles = filters.follows_handles;
  if (filters.not_follows_author_ids) params.not_follows_author_ids = filters.not_follows_author_ids;
  else if (filters.not_follows_handles) params.not_follows_handles = filters.not_follows_handles;

  // Range filters
  if (filters.watchlist_authors_followed_count_gte)
    params.watchlist_authors_followed_count_gte =
      filters.watchlist_authors_followed_count_gte;
  if (filters.watchlist_authors_followed_count_lte)
    params.watchlist_authors_followed_count_lte =
      filters.watchlist_authors_followed_count_lte;
  if (filters.quality_score_gte)
    params.quality_score_gte = filters.quality_score_gte;
  if (filters.quality_score_lte)
    params.quality_score_lte = filters.quality_score_lte;
  if (filters.score_gte) params.score_gte = filters.score_gte;
  if (filters.score_lte) params.score_lte = filters.score_lte;
  if (filters.followers_count_gte)
    params.followers_count_gte = filters.followers_count_gte;
  if (filters.followers_count_lte)
    params.followers_count_lte = filters.followers_count_lte;
  if (filters.smart_followers_count_gte)
    params.smart_followers_count_gte = filters.smart_followers_count_gte;
  if (filters.smart_followers_count_lte)
    params.smart_followers_count_lte = filters.smart_followers_count_lte;
  if (filters.average_views_7day_gte)
    params.average_views_7day_gte = filters.average_views_7day_gte;
  if (filters.average_views_7day_lte)
    params.average_views_7day_lte = filters.average_views_7day_lte;
  if (filters.average_views_30day_gte)
    params.average_views_30day_gte = filters.average_views_30day_gte;
  if (filters.average_views_30day_lte)
    params.average_views_30day_lte = filters.average_views_30day_lte;
  if (filters.total_tweets_30day_gte)
    params.total_tweets_30day_gte = filters.total_tweets_30day_gte;
  if (filters.total_tweets_30day_lte)
    params.total_tweets_30day_lte = filters.total_tweets_30day_lte;
  if (filters.total_engagements_30day_gte)
    params.total_engagements_30day_gte = filters.total_engagements_30day_gte;
  if (filters.total_engagements_30day_lte)
    params.total_engagements_30day_lte = filters.total_engagements_30day_lte;
  if (filters.followings_count_gte)
    params.followings_count_gte = filters.followings_count_gte;
  if (filters.followings_count_lte)
    params.followings_count_lte = filters.followings_count_lte;
  if (filters.influencers_count_gte)
    params.influencers_count_gte = filters.influencers_count_gte;
  if (filters.influencers_count_lte)
    params.influencers_count_lte = filters.influencers_count_lte;
  if (filters.venture_capitals_count_gte)
    params.venture_capitals_count_gte = filters.venture_capitals_count_gte;
  if (filters.venture_capitals_count_lte)
    params.venture_capitals_count_lte = filters.venture_capitals_count_lte;
  if (filters.projects_count_gte)
    params.projects_count_gte = filters.projects_count_gte;
  if (filters.projects_count_lte)
    params.projects_count_lte = filters.projects_count_lte;
  if (filters.total_likes_30day_gte)
    params.total_likes_30day_gte = filters.total_likes_30day_gte;
  if (filters.total_likes_30day_lte)
    params.total_likes_30day_lte = filters.total_likes_30day_lte;
  if (filters.total_retweets_30day_gte)
    params.total_retweets_30day_gte = filters.total_retweets_30day_gte;
  if (filters.total_retweets_30day_lte)
    params.total_retweets_30day_lte = filters.total_retweets_30day_lte;
  if (filters.total_replies_30day_gte)
    params.total_replies_30day_gte = filters.total_replies_30day_gte;
  if (filters.total_replies_30day_lte)
    params.total_replies_30day_lte = filters.total_replies_30day_lte;

  let qs: string;
  if (handles.length > 0) {
    const baseQs = createQS(params);
    const handleValue = handles.map((h) => encodeURIComponent(h)).join(',');
    qs = baseQs ? `${baseQs}&handle=${handleValue}` : `handle=${handleValue}`;
  } else {
    qs = createQS(params);
  }

  const token = await getClerkToken();
  if (!token) throw createDirectoryAuthRequiredError();
  const headers: HeadersInit = { Accept: 'application/json' };
  headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`/api/directory/profiles-v2?${qs}`, {
    headers,
    signal: options?.signal,
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const json = await res.json();
  return json as DirectoryProfilesResponse;
}

async function getDirectoryProfilesCount(
  filters: DirectoryFilterParams = {},
): Promise<number> {
  const response = await getDirectoryProfiles(
    'quality_score_desc',
    0,
    filters,
    {
      limit: 1,
    },
  );
  if (typeof response.total_count === 'number') return response.total_count;
  return Array.isArray(response.profiles) ? response.profiles.length : 0;
}

const HANDLE_FILTER_MAX = 100;

/** Fetch directory profiles by handle list (batches of 100, preserves order). */
async function getDirectoryProfilesByHandles(
  handles: string[],
  options?: { signal?: AbortSignal; concurrency?: number }
): Promise<DirectoryProfilesResponse> {
  const cleanHandles = handles
    .map((h) => (h || '').trim().replace(/^@+/, ''))
    .filter(Boolean);
  if (cleanHandles.length === 0) {
    return { profiles: [], is_more_data: false, start: 0, limit: 0 };
  }

  const batches: string[][] = [];
  for (let i = 0; i < cleanHandles.length; i += HANDLE_FILTER_MAX) {
    batches.push(cleanHandles.slice(i, i + HANDLE_FILTER_MAX));
  }

  const signal = options?.signal;
  const maxConcurrency = Math.max(1, options?.concurrency ?? 4);
  const workerCount = Math.min(maxConcurrency, batches.length);
  let nextBatchIndex = 0;
  const allProfiles: DirectoryProfileAPI[] = [];

  const workers = Array.from({ length: workerCount }, async () => {
    while (nextBatchIndex < batches.length) {
      if (signal?.aborted) {
        throw new DOMException("Aborted", "AbortError");
      }

      const currentIndex = nextBatchIndex;
      nextBatchIndex += 1;

      const res = await getDirectoryProfiles("quality_score_desc", 0, {
        handles: batches[currentIndex],
      }, { signal });

      if (res.profiles?.length) {
        allProfiles.push(...res.profiles);
      }
    }
  });

  await Promise.all(workers);

  return {
    profiles: allProfiles,
    is_more_data: false,
    start: 0,
    limit: allProfiles.length,
  };
}

/** Hook for fetching directory profiles by handle list (batched, preserves order). */
export function useDirectoryProfilesByHandles(handles: string[]) {
  const cleanHandles = handles
    .map((h) => (h || '').trim().replace(/^@+/, ''))
    .filter(Boolean);

  return useQuery({
    queryKey: ['directory', 'profiles', 'handles', cleanHandles],
    queryFn: () => getDirectoryProfilesByHandles(cleanHandles),
    enabled: cleanHandles.length > 0,
    refetchOnWindowFocus: false,
    retry: shouldRetryDirectoryRequest,
  });
}

// Hook for fetching all directory profiles with infinite scroll
export function useDirectoryProfiles(
  sortBy: DirectorySortKey = 'quality_score_desc',
  filters: DirectoryFilterParams = {},
  enabled: boolean = true,
  options?: { limit?: number },
): UseInfiniteQueryResult<InfiniteData<DirectoryProfilesResponse>, Error> {
  return useInfiniteQuery<DirectoryProfilesResponse, Error>({
    queryKey: ['directory', 'profiles', sortBy, filters, options?.limit ?? null],
    queryFn: ({ pageParam }) =>
      getDirectoryProfiles(sortBy, pageParam as number, filters, {
        limit: options?.limit,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages, lastPageParam) => {
      if (!lastPage || !lastPage.is_more_data) return undefined;
      const totalLoaded = allPages.reduce((sum, p) => sum + (p.profiles?.length ?? 0), 0);
      if (totalLoaded >= 150) return undefined;
      return (lastPageParam as number) + 1;
    },
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
    enabled,
    refetchOnWindowFocus: false,
    retry: shouldRetryDirectoryRequest,
  });
}

export function useDirectoryTabCounts(
  tabRequests: Array<{ id: string; filters: DirectoryFilterParams }>,
) {
  const queries = useQueries({
    queries: tabRequests.map((tab) => ({
      queryKey: ['directory', 'profiles', 'count', tab.id, tab.filters],
      queryFn: () => getDirectoryProfilesCount(tab.filters),
      staleTime: 1000 * 60 * 5,
      refetchOnWindowFocus: false,
      retry: shouldRetryDirectoryRequest,
    })),
  });

  const counts = tabRequests.reduce<Record<string, number>>(
    (acc, tab, index) => {
      const value = queries[index]?.data;
      acc[tab.id] = typeof value === 'number' ? value : 0;
      return acc;
    },
    {},
  );

  return {
    counts,
    isLoading: queries.some((query) => query.isLoading),
    isFetching: queries.some((query) => query.isFetching),
  };
}

// Hook for fetching VCs (tag=vc)
export function useVCProfiles(
  sortBy: DirectorySortKey = 'quality_score_desc',
  filters: DirectoryFilterParams = {},
): UseInfiniteQueryResult<InfiniteData<DirectoryProfilesResponse>, Error> {
  return useDirectoryProfiles(sortBy, { ...filters, tags: 'vc' });
}

// Hook for fetching Projects (organization entity type with project tags)
export function useProjectProfiles(
  sortBy: DirectorySortKey = 'quality_score_desc',
  filters: DirectoryFilterParams = {},
): UseInfiniteQueryResult<InfiniteData<DirectoryProfilesResponse>, Error> {
  return useDirectoryProfiles(sortBy, {
    ...filters,
    entityType: 'organization',
    tags: 'project',
  });
}

// Hook for fetching Service Providers
export function useServiceProviderProfiles(
  sortBy: DirectorySortKey = 'quality_score_desc',
  filters: DirectoryFilterParams = {},
): UseInfiniteQueryResult<InfiniteData<DirectoryProfilesResponse>, Error> {
  // Service providers typically have project_member tag
  return useDirectoryProfiles(sortBy, { ...filters, tags: 'project_member' });
}

export {
  getDirectoryProfiles,
  getDirectoryProfilesCount,
  getDirectoryEvents,
  getDirectoryProfilesByHandles,
};

export type {
  DirectoryProfilesResponse,
  DirectorySortKey,
  DirectoryEventsResponse,
  DirectoryFilterParams,
};
