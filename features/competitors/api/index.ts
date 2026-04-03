import {
  queryOptions,
  useQuery,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type UseInfiniteQueryResult,
} from '@tanstack/react-query';
import { createQS } from '@/lib/utils';
import { getClerkToken } from '@/lib/auth/clerk-token';

// Watchlist item from get API
type WatchlistItem = {
  author_handle: string;
  id: number;
};

// Watchlist response from get API
type WatchlistGetResponse = {
  created_at: string;
  items: WatchlistItem[];
  items_count: number;
  ownership: 'owned' | 'saved' | 'public';
  save_count: number;
  short_id: string;
  type: string;
  updated_at: string;
  watchlist_id: number;
  watchlist_name: string;
};

type QueryToggleOptions = {
  enabled?: boolean;
};

// Author details from author-handle-details API
type AuthorDetails = {
  author_handle: string;
  name: string;
  bio: string | null;
  url_in_bio: string | null;
  profile_image_url: string;
  profile_banner_url: string | null;
  followers_count: number;
  followings_count: string;
  account_created_at: string;
  crypto_tweets_all: number;
  crypto_tweets_views_all: number;
  engagement_score: number | null;
  followers_impact: number | null;
  total_symbols_mentioned: number | null;
  symbols_mentioned_in_last_24hr: number | null;
  new_symbols_mentioned_in_last_24hr: number | null;
  unique_author_handle_count: number | null;
  total_mention_count: number | null;
  tags: string[];
  mentions_24hr: number | null;
  mindshare: string | null;
  smart_followers_count: number;
  engagement_update_info: {
    needs_update: boolean;
    last_update: string;
    update_requested: boolean;
    reason: string | null;
    fetch_status: string;
    error: string | null;
  };
  tweets_distribution: {
    total_views_7day: number;
    total_views_30day: number;
    total_tweets_7day: number;
    total_tweets_30day: number;
    average_views_7day: string | null;
    average_views_30day: string | null;
    actual_total_tweets_7day: number;
    actual_total_tweets_30day: number;
    [key: string]: unknown;
  };
  followers_distribution: {
    influencers_count: number;
    projects_count: number;
    venture_capitals_count: number;
    user_protected: number;
  };
};

type AuthorDetailsResponse = {
  result: AuthorDetails[];
  is_more_data: boolean;
};

// Following/mentions leaderboard response
type LeaderboardItem = {
  following: {
    handle: string;
    profile_name: string;
    profile_image_url: string;
    followers_count: number;
    smart_followers: number;
    account_followed_at: string;
    tags: string[];
    narrative: string[];
    chain: string[];
    launch_status: string | null;
    account_first_seen_at: string;
    following_account_created_at: string;
  };
  relationship: {
    identified_by: string;
    influencer_follow_count: number;
    [key: string]: unknown;
  };
  token_data: {
    token_id: string | null;
    pair_id: string | null;
    token_symbol: string | null;
    chain: string | null;
    [key: string]: unknown;
  };
};

type LeaderboardResponse = {
  result: LeaderboardItem[];
  is_more_data: boolean;
  total_results: number;
};

type StreamMentionItem = {
  account_created_at: string;
  author_handle_details: AuthorDetails;
  bio: string | null;
  crypto_tweets_all: number | null;
  crypto_tweets_views_all: number | null;
  engagement_score: number | null;
  first_tweet_id: string;
  first_tweet_time: string;
  followers_count: number;
  followers_distribution: {
    influencers_count: number;
    projects_count: number;
    user_protected: number;
    venture_capitals_count: number;
  } | null;
  followers_impact: number | null;
  followings_count: string;
  last_tweet_id: string;
  last_tweet_time: string;
  latest_mention: string;
  mentioned_author_handle: string;
  mentioned_author_mention_count: number;
  mentions_24hr: number;
  mindshare: string | null;
  name: string;
  new_symbols_mentioned_in_last_24hr: number;
  profile_banner_url: string | null;
  profile_image_url: string;
  smart_followers_count: number;
  symbols_mentioned_in_last_24hr: number;
  tags: string[];
  total_mention_count: number;
  total_symbols_mentioned: number;
  tweets_distribution: Record<string, unknown>;
  unique_author_handle_count: number;
  url_in_bio: string | null;
};

type StreamMentionsResponse = {
  author_handles: string[];
  is_more_data: boolean;
  result: StreamMentionItem[];
};

type StreamFollowingItem = {
  account_created_at: string;
  author_handle_details: AuthorDetails;
  bio: string | null;
  crypto_tweets_all: number | null;
  crypto_tweets_views_all: number | null;
  engagement_score: number | null;
  followers_count: number;
  followers_distribution: Record<string, unknown>;
  followers_impact: number | null;
  following_handle: string;
  following_time: string;
  followings_count: string;
  job_last_refreshed: string;
  mentions_24hr: number;
  mindshare: string | null;
  name: string;
  new_symbols_mentioned_in_last_24hr: number;
  profile_banner_url: string | null;
  profile_image_url: string;
  smart_followers_count: number;
  symbols_mentioned_in_last_24hr: number;
  tags: string[];
  total_mention_count: number;
  total_symbols_mentioned: number;
  tweets_distribution: Record<string, unknown>;
  unique_author_handle_count: number;
  url_in_bio: string | null;
};

type StreamFollowingsResponse = {
  author_handles: string[];
  is_more_data: boolean;
  result: StreamFollowingItem[];
};

// Pre TGE / Common Followers KOL Account type
type KOLAccount = {
  account_created_at: string;
  author_handle: string;
  average_views_30day: number;
  followers_count: number;
  mentioned_projects: string[];
  mentioned_projects_with_image: Array<{
    handle: string;
    profile_image_url: string;
  }>;
  periods_active: string[];
  profile_image_url: string;
  projects_mentioned_count: number;
  smart_followers_count: number;
  tags: string[];
  total_tweet_count: string;
  url_in_bio: string;
};

type KOLAccountsResponse = {
  is_more_data: boolean;
  result: KOLAccount[];
  watchlist_info: {
    short_id: string;
    total_kols: number;
  };
};

// Common Followers Account type (from get-watchlist-followers-summary)
type CommonFollowerAccount = {
  account_created_at: string;
  author_handle: string;
  follower_author_id?: number | string | null;
  author_id?: number | string | null;
  follower_handle?: string; // Deprecated: backend now returns author_handle
  average_views_30day: number | string | null;
  followers_count: number;
  profile_image_url: string;
  smart_followers_count: number;
  tags: string[];
  is_verified?: boolean | number;
  account_based_in?: string | null;
  profession?: string[] | string | null;
  professions?: string[] | string | null;
  url_in_bio: string | null;
  followed_watchlist_authors: string[];
  watchlist_authors_followed_count: number;
};

type CommonFollowersResponse = {
  is_more_data: boolean;
  result: CommonFollowerAccount[];
  watchlist_info: {
    short_id: string;
    total_followers: number;
  };
};

type CommonFollowersFilters = {
  tags?: string;
  tags_all?: string;
  tags_none?: string;
  followed_watchlist_authors?: string;
  followed_watchlist_authors_all?: string;
  followed_watchlist_authors_none?: string;
  profession?: string;
  profession_none?: string;
  current_role_title?: string;
  current_role_title_none?: string;
  current_company?: string;
  current_company_none?: string;
  entityType?: string;
  asset_class?: string;
  asset_class_none?: string;
  department?: string;
  department_none?: string;
  project?: string;
  project_all?: string;
  project_none?: string;
  narrative?: string;
  narrative_all?: string;
  narrative_none?: string;
  tge_status?: string;
  megaEventId?: string;
  eventId?: string;
  handleSearchKey?: string;
  nameSearchKey?: string;
  location?: string;
  location_none?: string;
  follows_handles?: string;
  not_follows_handles?: string;
  follows_author_ids?: string;
  not_follows_author_ids?: string;
  is_verified?: string;
  is_smart_follower?: string;
  watchlist_authors_followed_count_gte?: string;
  watchlist_authors_followed_count_lte?: string;
  quality_score_gte?: string;
  quality_score_lte?: string;
  score_gte?: string;
  score_lte?: string;
  followers_count_gte?: string;
  followers_count_lte?: string;
  smart_followers_count_gte?: string;
  smart_followers_count_lte?: string;
  average_views_7day_gte?: string;
  average_views_7day_lte?: string;
  average_views_30day_gte?: string;
  average_views_30day_lte?: string;
  total_tweets_30day_gte?: string;
  total_tweets_30day_lte?: string;
  total_engagements_30day_gte?: string;
  total_engagements_30day_lte?: string;
  followings_count_gte?: string;
  followings_count_lte?: string;
  influencers_count_gte?: string;
  influencers_count_lte?: string;
  venture_capitals_count_gte?: string;
  venture_capitals_count_lte?: string;
  projects_count_gte?: string;
  projects_count_lte?: string;
  total_likes_30day_gte?: string;
  total_likes_30day_lte?: string;
  total_retweets_30day_gte?: string;
  total_retweets_30day_lte?: string;
  total_replies_30day_gte?: string;
  total_replies_30day_lte?: string;
};

// Fans Account type
type FanAccount = {
  account_created_at: string;
  author_handle: string;
  average_views_30day: number | string;
  followers_count: number;
  profile_image_url: string;
  smart_followers_count: number;
  tags: string[];
  total_mention_tweets: number | string;
  url_in_bio: string | null;
  mentioned_watchlist_authors: string[];
  watchlist_authors_mentioned_count: number;
};

type FansResponse = {
  is_more_data: boolean;
  result: FanAccount[];
  time_range: string;
  watchlist_info: {
    short_id: string;
    total_fans: number;
  };
};

// Legacy types for backward compatibility
type WatchlistAccount = KOLAccount;

type WatchlistResponse = {
  is_more_data: boolean;
  result: WatchlistAccount[];
  watchlist_info: {
    short_id: string;
    total_kols: number;
  };
};

type TWatchlistListArg = {
  filter?: string;
  type?: string;
};

// Get watchlist by short_id
async function getWatchlist(shortId: string): Promise<WatchlistGetResponse> {
  const token = await getClerkToken();
  const res = await fetch(`/api/watchlists/get?short_id=${shortId}`, {
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const json = await res.json();
  return json as WatchlistGetResponse;
}

// Get author details
async function getAuthorDetails(
  authorHandles: string[],
  sortBy: string = 'followers_count_desc',
  page: number = 0,
): Promise<AuthorDetailsResponse> {
  const limit = 10;
  const start = page * limit;

  const token = await getClerkToken();
  if (!token) throw new Error('No authentication token found');

  const res = await fetch('/api/user/author-handle-details', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      author_handle: authorHandles,
      sort_by: sortBy,
      start,
      limit,
    }),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const json = await res.json();
  return json as AuthorDetailsResponse;
}

// Get leaderboard data
async function getLeaderboard(
  followingHandles: string[],
  sortBy: string = 'followers_count_desc',
): Promise<LeaderboardResponse> {
  const res = await fetch('/api/competitors/leaderboard', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      following_handle: followingHandles,
      sort_by: sortBy,
    }),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const json = await res.json();
  return json as LeaderboardResponse;
}

// Get author stream mentions
async function getAuthorStreamMentions(
  shortId: string,
  timeRange: string = '1d',
  sortBy: string = 'latest_mention_desc',
  page: number = 0,
): Promise<StreamMentionsResponse> {
  const limit = 10;
  const start = page * limit;

  const qs = createQS({
    short_id: shortId,
    time_range: timeRange,
    sort_by: sortBy,
    start,
    limit,
  });

  const res = await fetch(
    `/api/accounts/get-author-stream-mentions-data?${qs}`,
    {
      headers: {
        Accept: 'application/json',
      },
    },
  );

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const json = await res.json();
  return json as StreamMentionsResponse;
}

// Get author stream followings
async function getAuthorStreamFollowings(
  shortId: string,
  timeRange: string = '7d',
  sortBy: string = 'following_time_desc',
  page: number = 0,
): Promise<StreamFollowingsResponse> {
  const limit = 10;
  const start = page * limit;

  // Note: The curl provided used POST-like body but GET endpoint usually takes query params.
  // Since the URL is /get-author-stream-followings-data, assuming it might accept body or query params.
  // The original instruction showed curl with --data-raw, implying POST/body for followings,
  // but GET structure for mentions. I'll implement as POST if body is needed, or just follow the pattern.
  // Actually the curl for followings didn't have ?query_params but had --data-raw.
  // Let's assume we need to proxy this via our backend API route which handles the upstream method.

  const res = await fetch('/api/accounts/get-author-stream-followings-data', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      short_id: shortId,
      time_range: timeRange,
      sort_by: sortBy,
      start,
      limit,
    }),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const json = await res.json();
  return json as StreamFollowingsResponse;
}

// Get Pre TGE KOLs
async function getPreTGEKOLs(
  shortId: string,
  sortBy: string = 'projects_mentioned_count_desc',
  page: number = 0,
): Promise<KOLAccountsResponse> {
  const limit = 20;
  const start = page * limit;

  const qs = createQS({
    sort_by: sortBy,
    short_id: shortId,
    period: 'pre_tge',
    start,
    limit,
  });

  const res = await fetch(`/api/competitors/kol-accounts?${qs}`, {
    headers: {
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const json = await res.json();
  return json as KOLAccountsResponse;
}

// Get Common Followers (accounts that follow watchlist authors)
async function getCommonFollowers(
  shortId: string,
  sortBy: string = 'watchlist_authors_followed_count_desc',
  page: number = 0,
  filters?: CommonFollowersFilters,
): Promise<CommonFollowersResponse> {
  const token = await getClerkToken();
  if (!token) throw new Error('No authentication token found');

  const limit = 20;
  const start = page * limit;

  const filterParams = Object.fromEntries(
    Object.entries(filters ?? {}).filter(
      ([, value]) => value !== undefined && value !== '',
    ),
  );

  const qs = createQS({
    sort_by: sortBy,
    short_id: shortId,
    start,
    limit,
    ...filterParams,
  });

  const res = await fetch(`/api/competitors/common-followers?${qs}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(20000),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const json = await res.json();
  return json as CommonFollowersResponse;
}

// Get Common Followers v2 (Tinybird-backed — full filter support)
async function getCommonFollowersV2(
  shortId: string,
  sortBy: string = 'watchlist_authors_followed_count_desc',
  page: number = 0,
  filters?: CommonFollowersFilters,
): Promise<CommonFollowersResponse> {
  const token = await getClerkToken();
  if (!token) throw new Error('No authentication token found');

  const limit = 20;
  const start = page * limit;

  const filterParams = Object.fromEntries(
    Object.entries(filters ?? {}).filter(
      ([, value]) => value !== undefined && value !== '',
    ),
  );

  const qs = createQS({
    sort_by: sortBy,
    short_id: shortId,
    start,
    limit,
    ...filterParams,
  });

  const res = await fetch(`/api/competitors/common-followers-v2?${qs}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(30000),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const json = await res.json();
  return json as CommonFollowersResponse;
}

type CommonFollowersFilterOptionsResponse = {
  tags?: string[];
  watchlist_authors?: string[];
  professions?: string[];
  profession?: string[];
  roles?: string[];
  role?: string[];
  companies?: string[];
  company?: string[];
  current_role_titles?: string[];
  current_companies?: string[];
  locations?: string[];
  [key: string]: string[] | undefined;
};

async function getCommonFollowersFilterOptions(
  shortId?: string,
): Promise<CommonFollowersFilterOptionsResponse> {
  const token = await getClerkToken();
  if (!token) throw new Error('No authentication token found');

  const qs = createQS(shortId ? { short_id: shortId } : {});
  const res = await fetch(
    `/api/common-followers/filter-options${qs ? `?${qs}` : ''}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    },
  );

  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<CommonFollowersFilterOptionsResponse>;
}

function useCommonFollowersFilterOptions(shortId?: string) {
  return useQuery({
    queryKey: ['common-followers', 'filter-options', 'v2', shortId ?? null],
    queryFn: () => getCommonFollowersFilterOptions(shortId),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}

// Get Fans
async function getFans(
  shortId: string,
  timeRange: string = '7d',
  sortBy: string = 'watchlist_authors_mentioned_count_desc',
  page: number = 0,
): Promise<FansResponse> {
  const limit = 20;
  const start = page * limit;

  const qs = createQS({
    short_id: shortId,
    time_range: timeRange,
    sort_by: sortBy,
    start,
    limit,
  });

  const res = await fetch(`/api/competitors/fans?${qs}`, {
    headers: {
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const json = await res.json();
  return json as FansResponse;
}

// Watchlist list response (from /watchlists/list - generic)
type WatchlistListResponse = {
  watchlists: Array<{
    watchlist_id: number;
    watchlist_name: string;
    short_id: string;
    type: string;
    items_count: number;
    save_count: number;
    created_at: string | null;
    updated_at: string | null;
    ownership: string;
  }>;
};

// User watchlists (from /user/watchlists - user_watchlists table only)
type UserWatchlistListResponse = {
  watchlists: Array<{
    watchlist_id: number;
    short_id: string;
    watchlist_name: string;
    items_count: number;
    created_at: string | null;
    updated_at: string | null;
  }>;
};

async function getUserWatchlists(): Promise<UserWatchlistListResponse> {
  const token = await getClerkToken();
  if (!token) throw new Error('No authentication token found');
  const res = await fetch('/api/user/watchlists', {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || err.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

// Create user watchlist (Common Followers - registers in user_watchlists)
async function createUserWatchlist(params: {
  watchlist_name: string;
  items?: Array<{ author_handle: string }>;
}): Promise<{
  watchlist_id: number;
  short_id: string;
  watchlist_name: string;
  type: string;
  items_count: number;
}> {
  const token = await getClerkToken();
  if (!token) throw new Error('No authentication token found');
  const res = await fetch('/api/user/watchlists', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || err.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

// Delete user watchlist (Common Followers list)
async function deleteUserWatchlist(params: {
  short_id: string;
}): Promise<{ message?: string; watchlist_id?: number; short_id?: string }> {
  const token = await getClerkToken();
  if (!token) throw new Error('No authentication token found');

  const res = await fetch(
    `/api/user/watchlists?short_id=${encodeURIComponent(params.short_id)}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    },
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || err.detail || `HTTP ${res.status}`);
  }

  return res.json();
}

// Watchlist aggregation status (for Common Followers processing indicator)
type WatchlistAggregationStatus = {
  status:
    | 'pending'
    | 'processing'
    | 'waiting_for_dependencies'
    | 'completed'
    | 'failed'
    | 'unknown';
  completion_percentage: number | null;
  error_message: string | null;
};

function isNotFoundError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return error.message.toLowerCase().includes('404');
}

async function getWatchlistAggregationStatus(
  shortId: string,
): Promise<WatchlistAggregationStatus> {
  const token = await getClerkToken();
  if (!token) throw new Error('No authentication token found');
  const res = await fetch(
    `/api/user/watchlists/aggregation-status?short_id=${encodeURIComponent(shortId)}`,
    {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || err.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

// Update user watchlist items (add to Common Followers list)
async function updateUserWatchlistItems(params: {
  short_id: string;
  items: Array<{ author_handle: string }>;
}): Promise<{ message: string; items_modified?: number }> {
  const token = await getClerkToken();
  if (!token) throw new Error('No authentication token found');
  const res = await fetch('/api/user/watchlists/update-items', {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || err.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

// Create watchlist (generic - use createUserWatchlist for Common Followers)
async function createWatchlist(params: {
  watchlist_name: string;
  type: 'account' | 'token';
  items?: Array<{ author_handle: string }>;
}): Promise<{
  watchlist_id: number;
  short_id: string;
  watchlist_name: string;
  type: string;
  items_count: number;
}> {
  const token = await getClerkToken();
  if (!token) throw new Error('No authentication token found');
  const res = await fetch('/api/watchlists/create', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      err.error ||
        err.detail ||
        `Failed to create watchlist: HTTP ${res.status}`,
    );
  }
  return res.json();
}

// Edit watchlist name
async function editWatchlist(params: {
  short_id: string;
  watchlist_name: string;
}): Promise<{
  message: string;
  watchlist_id: number;
  short_id: string;
  watchlist_name: string;
}> {
  const token = await getClerkToken();
  if (!token) throw new Error('No authentication token found');
  const res = await fetch('/api/watchlists/edit', {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      err.error || err.detail || `Failed to edit watchlist: HTTP ${res.status}`,
    );
  }
  return res.json();
}

// Update watchlist items
async function updateWatchlistItems(params: {
  short_id: string;
  update_type: 'add' | 'delete';
  type: 'account' | 'token';
  items?: Array<{ author_handle: string }>;
  item_ids?: number[];
}): Promise<{ message: string; update_type: string; items_modified?: number }> {
  const token = await getClerkToken();
  if (!token) throw new Error('No authentication token found');
  const res = await fetch('/api/watchlists/update-items', {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      err.error ||
        err.detail ||
        `Failed to update watchlist: HTTP ${res.status}`,
    );
  }
  return res.json();
}

// Legacy function for backward compatibility
async function getWatchlistList({
  filter = 'owned',
  type = 'account',
}: TWatchlistListArg): Promise<WatchlistListResponse> {
  const token = await getClerkToken();
  const qs = createQS({
    filter,
    type,
  });

  const res = await fetch(`/api/watchlists/list?${qs}`, {
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const json = await res.json();
  return json as WatchlistListResponse;
}

// Query options
const watchlistOpts = (shortId?: string) =>
  queryOptions({
    queryKey: ['watchlists', 'get', shortId],
    queryFn: () => getWatchlist(shortId!),
    enabled: !!shortId,
    retry: (failureCount, error) => {
      if (error instanceof Error && error.message.includes('404')) return false;
      return failureCount < 3;
    },
  });

const authorDetailsOpts = (authorHandles: string[], sortBy?: string) =>
  queryOptions({
    queryKey: ['competitors', 'author-details', authorHandles, sortBy],
    queryFn: () => getAuthorDetails(authorHandles, sortBy),
    enabled: authorHandles.length > 0,
  });

const leaderboardOpts = (followingHandles: string[], sortBy?: string) =>
  queryOptions({
    queryKey: ['competitors', 'leaderboard', followingHandles, sortBy],
    queryFn: () => getLeaderboard(followingHandles, sortBy),
    enabled: followingHandles.length > 0,
  });

const watchlistListOpts = (args: TWatchlistListArg) =>
  queryOptions({
    queryKey: ['watchlists', 'list', args],
    queryFn: () => getWatchlistList(args),
  });

// Hooks
function useWatchlist(shortId?: string) {
  return useQuery(watchlistOpts(shortId));
}

function useAuthorDetails(
  authorHandles: string[],
  sortBy?: string,
): UseInfiniteQueryResult<AuthorDetailsResponse, Error> {
  return useInfiniteQuery({
    queryKey: ['competitors', 'author-details', authorHandles, sortBy],
    queryFn: ({ pageParam }) =>
      getAuthorDetails(
        authorHandles,
        sortBy || 'followers_count_desc',
        pageParam as number,
      ),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages, lastPageParam) => {
      if (!lastPage || !lastPage.is_more_data) return undefined;
      // Return next page number
      return (lastPageParam as number) + 1;
    },
    enabled: authorHandles.length > 0,
  });
}

function useAuthorStreamMentions(
  shortId?: string,
  timeRange: string = '1d',
  sortBy: string = 'latest_mention_desc',
): UseInfiniteQueryResult<StreamMentionsResponse, Error> {
  return useInfiniteQuery({
    queryKey: ['competitors', 'stream-mentions', shortId, timeRange, sortBy],
    queryFn: ({ pageParam }) =>
      getAuthorStreamMentions(shortId!, timeRange, sortBy, pageParam as number),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages, lastPageParam) => {
      if (!lastPage || !lastPage.is_more_data) return undefined;
      return (lastPageParam as number) + 1;
    },
    enabled: !!shortId,
  });
}

function useAuthorStreamFollowings(
  shortId?: string,
  timeRange: string = '7d',
  sortBy: string = 'following_time_desc',
): UseInfiniteQueryResult<StreamFollowingsResponse, Error> {
  return useInfiniteQuery({
    queryKey: ['competitors', 'stream-followings', shortId, timeRange, sortBy],
    queryFn: ({ pageParam }) =>
      getAuthorStreamFollowings(
        shortId!,
        timeRange,
        sortBy,
        pageParam as number,
      ),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages, lastPageParam) => {
      if (!lastPage || !lastPage.is_more_data) return undefined;
      return (lastPageParam as number) + 1;
    },
    enabled: !!shortId,
  });
}

function usePreTGEKOLs(
  shortId?: string,
  sortBy: string = 'projects_mentioned_count_desc',
): UseInfiniteQueryResult<KOLAccountsResponse, Error> {
  return useInfiniteQuery({
    queryKey: ['competitors', 'pre-tge-kols', shortId, sortBy],
    queryFn: ({ pageParam }) =>
      getPreTGEKOLs(shortId!, sortBy, pageParam as number),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages, lastPageParam) => {
      if (!lastPage || !lastPage.is_more_data) return undefined;
      const totalLoaded = allPages.reduce((sum, p) => sum + (p.result?.length ?? 0), 0);
      if (totalLoaded >= 150) return undefined;
      return (lastPageParam as number) + 1;
    },
    enabled: !!shortId,
    retry: (failureCount, error) => {
      if (error instanceof Error) {
        const msg = error.message.toLowerCase();
        if (msg.includes('404')) return false;
        if (
          msg.includes('500') ||
          msg.includes('502') ||
          msg.includes('503') ||
          msg.includes('504')
        )
          return false;
        if (
          msg.includes('timeout') ||
          msg.includes('abort') ||
          msg.includes('failed to fetch')
        )
          return false;
      }
      // Max 2 total attempts: initial + 1 retry.
      return failureCount < 1;
    },
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    staleTime: 60 * 1000,
  });
}

function useCommonFollowers(
  shortId?: string,
  sortBy: string = 'watchlist_authors_followed_count_desc',
  filters?: CommonFollowersFilters,
): UseInfiniteQueryResult<CommonFollowersResponse, Error> {
  const aggregationStatusQuery = useWatchlistAggregationStatus(shortId);
  const aggregationStatus = aggregationStatusQuery.data?.status;
  const isAggregationCompleted = aggregationStatus === 'completed';
  const isAggregationUnknown = aggregationStatus === 'unknown';
  const isAggregationJobMissing = isNotFoundError(aggregationStatusQuery.error);
  // Fallback path: if aggregation-status is unknown/missing, still try common-followers fetch.
  const isEnabled =
    !!shortId &&
    (isAggregationCompleted || isAggregationUnknown || isAggregationJobMissing);

  return useInfiniteQuery({
    queryKey: [
      'competitors',
      'common-followers',
      shortId,
      sortBy,
      JSON.stringify(filters ?? {}),
    ],
    queryFn: ({ pageParam }) =>
      getCommonFollowers(shortId!, sortBy, pageParam as number, filters),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages, lastPageParam) => {
      if (!lastPage || !lastPage.is_more_data) return undefined;
      return (lastPageParam as number) + 1;
    },
    enabled: isEnabled,
    retry: (failureCount, error) => {
      if (error instanceof Error) {
        const msg = error.message.toLowerCase();
        if (msg.includes('404')) return false;
        if (
          msg.includes('500') ||
          msg.includes('502') ||
          msg.includes('503') ||
          msg.includes('504')
        )
          return false;
        if (
          msg.includes('timeout') ||
          msg.includes('abort') ||
          msg.includes('failed to fetch')
        )
          return false;
      }
      return failureCount < 2;
    },
    refetchOnWindowFocus: false,
  });
}

function useCommonFollowersV2(
  shortId?: string,
  sortBy: string = 'watchlist_authors_followed_count_desc',
  filters?: CommonFollowersFilters,
): UseInfiniteQueryResult<CommonFollowersResponse, Error> {
  return useInfiniteQuery({
    queryKey: [
      'competitors',
      'common-followers-v2',
      shortId,
      sortBy,
      JSON.stringify(filters ?? {}),
    ],
    queryFn: ({ pageParam }) =>
      getCommonFollowersV2(shortId!, sortBy, pageParam as number, filters),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages, lastPageParam) => {
      if (!lastPage || !lastPage.is_more_data) return undefined;
      const totalLoaded = allPages.reduce((sum, p) => sum + (p.result?.length ?? 0), 0);
      if (totalLoaded >= 150) return undefined;
      return (lastPageParam as number) + 1;
    },
    enabled: !!shortId,
    retry: (failureCount, error) => {
      if (error instanceof Error) {
        const msg = error.message.toLowerCase();
        if (msg.includes('404')) return false;
        if (
          msg.includes('500') ||
          msg.includes('502') ||
          msg.includes('503') ||
          msg.includes('504')
        )
          return false;
        if (
          msg.includes('timeout') ||
          msg.includes('abort') ||
          msg.includes('failed to fetch')
        )
          return false;
      }
      return failureCount < 2;
    },
    refetchOnWindowFocus: false,
  });
}

function useFans(
  shortId?: string,
  timeRange: string = '7d',
  sortBy: string = 'watchlist_authors_mentioned_count_desc',
): UseInfiniteQueryResult<FansResponse, Error> {
  return useInfiniteQuery({
    queryKey: ['competitors', 'fans', shortId, timeRange, sortBy],
    queryFn: ({ pageParam }) =>
      getFans(shortId!, timeRange, sortBy, pageParam as number),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages, lastPageParam) => {
      if (!lastPage || !lastPage.is_more_data) return undefined;
      const totalLoaded = allPages.reduce((sum, p) => sum + (p.result?.length ?? 0), 0);
      if (totalLoaded >= 150) return undefined;
      return (lastPageParam as number) + 1;
    },
    enabled: !!shortId,
    retry: (failureCount, error) => {
      if (error instanceof Error) {
        const msg = error.message.toLowerCase();
        if (msg.includes('404')) return false;
        if (
          msg.includes('500') ||
          msg.includes('502') ||
          msg.includes('503') ||
          msg.includes('504')
        )
          return false;
        if (
          msg.includes('timeout') ||
          msg.includes('abort') ||
          msg.includes('failed to fetch')
        )
          return false;
      }
      // Max 2 total attempts: initial + 1 retry.
      return failureCount < 1;
    },
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    staleTime: 60 * 1000,
  });
}

function useLeaderboard(followingHandles: string[], sortBy?: string) {
  return useQuery(leaderboardOpts(followingHandles, sortBy));
}

function useWatchlistList(args: TWatchlistListArg) {
  return useQuery(watchlistListOpts(args));
}

function useWatchlistAggregationStatus(shortId?: string) {
  return useQuery({
    queryKey: ['user', 'watchlists', 'aggregation-status', shortId],
    queryFn: () => getWatchlistAggregationStatus(shortId!),
    enabled: !!shortId,
    retry: (failureCount, error) => {
      if (error instanceof Error) {
        const msg = error.message.toLowerCase();
        if (
          msg.includes('404') ||
          msg.includes('500') ||
          msg.includes('502') ||
          msg.includes('503') ||
          msg.includes('504')
        )
          return false;
        if (
          msg.includes('timeout') ||
          msg.includes('abort') ||
          msg.includes('failed to fetch')
        )
          return false;
      }
      return failureCount < 2;
    },
    refetchInterval: (query) => {
      const data = query.state.data as WatchlistAggregationStatus | undefined;
      const error = query.state.error;
      if (isNotFoundError(error)) return false;
      // Stop polling on any error (404, 500, timeout, etc.) to avoid infinite requests
      if (error) return false;
      if (!data) return 6000;
      const status = data.status;
      if (status === 'completed' || status === 'failed' || status === 'unknown')
        return false;
      return 6000;
    },
    refetchOnWindowFocus: false,
  });
}

// Competitor management types
type CompetitorsResponse = {
  success: boolean;
  message: string;
  competitors: string[];
};

type GetCompetitorsResponse = {
  competitors: Array<{ handle: string; profile_image_url?: string }>;
  watchlist_id: number | null;
  short_id: string | null;
  watchlist_name: string | null;
};

async function getRequestErrorMessage(
  res: Response,
  fallback: string,
): Promise<string> {
  const error = await res
    .json()
    .catch(() => ({}) as { error?: string; detail?: string });
  if (res.status === 401 || res.status === 403) {
    return 'Account connection required';
  }
  return error.error || error.detail || `${fallback}: HTTP ${res.status}`;
}

// Competitor management functions
type AddCompetitorsParams = {
  competitors: string[];
  short_id?: string;
};

async function addCompetitors(
  params: AddCompetitorsParams,
): Promise<CompetitorsResponse> {
  const { competitors, short_id } = params;
  const token = await getClerkToken();

  if (!token) {
    throw new Error('No authentication token found');
  }

  const res = await fetch('/api/user/competitors/add', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ competitors, short_id }),
  });

  if (!res.ok) {
    throw new Error(
      await getRequestErrorMessage(res, 'Failed to add competitors'),
    );
  }

  return res.json();
}

async function deleteCompetitors(
  competitors: string[],
): Promise<CompetitorsResponse> {
  const token = await getClerkToken();

  if (!token) {
    throw new Error('No authentication token found');
  }

  const res = await fetch('/api/user/competitors/delete', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ competitors }),
  });

  if (!res.ok) {
    throw new Error(
      await getRequestErrorMessage(res, 'Failed to delete competitors'),
    );
  }

  return res.json();
}

async function getCompetitors(): Promise<GetCompetitorsResponse> {
  const token = await getClerkToken();

  if (!token) {
    return {
      competitors: [],
      watchlist_id: null,
      short_id: null,
      watchlist_name: null,
    };
  }

  const res = await fetch('/api/user/competitors', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      return {
        competitors: [],
        watchlist_id: null,
        short_id: null,
        watchlist_name: null,
      };
    }
    throw new Error(
      await getRequestErrorMessage(res, 'Failed to get competitors'),
    );
  }

  return res.json();
}

// Competitor management hooks
function useAddCompetitors() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: addCompetitors,
    onSuccess: () => {
      // Invalidate relevant queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['watchlists'] });
      queryClient.invalidateQueries({ queryKey: ['competitors'] });
      queryClient.invalidateQueries({ queryKey: ['user', 'competitors'] });
    },
  });
}

function useDeleteCompetitors() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteCompetitors,
    onSuccess: () => {
      // Invalidate relevant queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['watchlists'] });
      queryClient.invalidateQueries({ queryKey: ['competitors'] });
      queryClient.invalidateQueries({ queryKey: ['user', 'competitors'] });
    },
  });
}

function useCompetitors() {
  return useQuery({
    queryKey: ['user', 'competitors'],
    queryFn: getCompetitors,
  });
}

function useCreateWatchlist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createWatchlist,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watchlists'] });
    },
  });
}

function useUpdateWatchlistItems() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateWatchlistItems,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watchlists'] });
    },
  });
}

function useEditWatchlist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: editWatchlist,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'watchlists'] });
      queryClient.invalidateQueries({ queryKey: ['watchlists'] });
    },
  });
}

function useUserWatchlists(options: QueryToggleOptions = {}) {
  return useQuery({
    queryKey: ['user', 'watchlists'],
    queryFn: getUserWatchlists,
    enabled: options.enabled ?? true,
  });
}

function useCreateUserWatchlist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createUserWatchlist,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'watchlists'] });
      queryClient.invalidateQueries({ queryKey: ['watchlists'] });
    },
  });
}

function useDeleteUserWatchlist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteUserWatchlist,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'watchlists'] });
      queryClient.invalidateQueries({ queryKey: ['watchlists'] });
    },
  });
}

function useUpdateUserWatchlistItems() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateUserWatchlistItems,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'watchlists'] });
      queryClient.invalidateQueries({ queryKey: ['watchlists'] });
    },
  });
}

export {
  getWatchlist,
  getAuthorDetails,
  getAuthorStreamMentions,
  getAuthorStreamFollowings,
  getPreTGEKOLs,
  getCommonFollowers,
  getCommonFollowersV2,
  getFans,
  getLeaderboard,
  getWatchlistList,
  watchlistOpts,
  authorDetailsOpts,
  leaderboardOpts,
  watchlistListOpts,
  useWatchlist,
  useAuthorDetails,
  useAuthorStreamMentions,
  useAuthorStreamFollowings,
  usePreTGEKOLs,
  useCommonFollowers,
  useCommonFollowersV2,
  useCommonFollowersFilterOptions,
  getCommonFollowersFilterOptions,
  useFans,
  useLeaderboard,
  useWatchlistList,
  useWatchlistAggregationStatus,
  getWatchlistAggregationStatus,
  addCompetitors,
  deleteCompetitors,
  getCompetitors,
  useAddCompetitors,
  useDeleteCompetitors,
  useCompetitors,
  createWatchlist,
  editWatchlist,
  updateWatchlistItems,
  useCreateWatchlist,
  useEditWatchlist,
  useUpdateWatchlistItems,
  getUserWatchlists,
  createUserWatchlist,
  deleteUserWatchlist,
  updateUserWatchlistItems,
  useUserWatchlists,
  useCreateUserWatchlist,
  useDeleteUserWatchlist,
  useUpdateUserWatchlistItems,
};
export type {
  WatchlistItem,
  WatchlistGetResponse,
  AuthorDetails,
  AuthorDetailsResponse,
  StreamMentionItem,
  StreamMentionsResponse,
  StreamFollowingItem,
  StreamFollowingsResponse,
  KOLAccount,
  KOLAccountsResponse,
  CommonFollowerAccount,
  CommonFollowersResponse,
  CommonFollowersFilters,
  FanAccount,
  FansResponse,
  LeaderboardItem,
  LeaderboardResponse,
  WatchlistAccount,
  WatchlistResponse,
  TWatchlistListArg,
  CompetitorsResponse,
  GetCompetitorsResponse,
  WatchlistListResponse,
  UserWatchlistListResponse,
  WatchlistAggregationStatus,
};
