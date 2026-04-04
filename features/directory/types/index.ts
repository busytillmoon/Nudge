// Tweets distribution from API
export interface TweetsDistribution {
  actual_total_tweets_30day: number;
  actual_total_tweets_7day: number;
  average_views_30day: string | null;
  average_views_7day: string | null;
  avg_likes_30day: string | null;
  avg_likes_7day: string | null;
  avg_replies_30day: string | null;
  avg_replies_7day: string | null;
  avg_retweets_30day: string | null;
  avg_retweets_7day: string | null;
  comments_authored_30day: number;
  comments_authored_7day: number;
  engagements_impressions_ratio_30day: string | null;
  engagements_impressions_ratio_7day: string | null;
  likes_to_rt_ratio_30day: string | null;
  likes_to_rt_ratio_7day: string | null;
  median_likes_30day: string | null;
  median_likes_7day: string | null;
  median_replies_30day: string | null;
  median_replies_7day: string | null;
  median_retweets_30day: string | null;
  median_retweets_7day: string | null;
  median_views_30day: string | null;
  median_views_7day: string | null;
  retweets_activity_30day: number;
  retweets_activity_7day: number;
  total_engagements_30day: number;
  total_engagements_7day: number;
  total_likes_30day: number;
  total_likes_7day: number;
  total_quotes_30day: number;
  total_quotes_7day: number;
  total_replies_30day: number;
  total_replies_7day: number;
  total_retweets_30day: number;
  total_retweets_7day: number;
  total_tweets_30day: number;
  total_tweets_7day: number;
  total_views_30day: number;
  total_views_7day: number;
  views_followers_ratio_30day: string | null;
  views_followers_ratio_7day: string | null;
}

// Trader asset class summary from API (when tags=traders)
export interface TraderAssetSummary {
  total_tweet_count: number;
  total_symbol_count: number;
  asset_class_tweet_counts: Record<string, number>;
  asset_class_symbol_counts: Record<string, number>;
}

// Followers distribution from API
export interface FollowersDistribution {
  followings_count: string | null;
  influencers_count: number;
  projects_count: number;
  smart_followers_count: number;
  user_protected: number;
  venture_capitals_count: number;
  [key: string]: unknown;
}

// Raw API profile response
export interface DirectoryProfileAPI {
  associated_projects: string[];
  author_handle: string;
  author_id: bigint | string ;
  average_views_30day: string | null;
  bio: string | null;
  contributor_to: string[];
  current_company: string | null;
  current_role_title: string | null;
  department: string | null;
  ecosystems: string[];
  entity_type: "person" | "organization";
  followers_count: number;
  followers_distribution: FollowersDistribution;
  followings_count: string | null;
  influencers_count: number;
  instagram_handle: string | null;
  linkedin_handle: string | null;
  luma_bio_short: string | null;
  luma_events_count: number;
  luma_guest_id: string | null;
  luma_num_tickets_registered: number;
  luma_username: string | null;
  narrative: string[];
  past_companies: string[];
  primary_profession: string | null;
  profession: string | null;
  profile_image_url: string | null;
  project: string[];
  quality_score: number;
  secondary_professions: string[];
  sector_focus: string[];
  signal_strength: string | null;
  smart_followers_count: number;
  tags: string[];
  technical_skills: string[];
  telegram_handle: string | null;
  tiktok_handle: string | null;
  total_engagements_30day: number;
  tweets_distribution: TweetsDistribution;
  twitter_bio: string | null;
  twitter_name: string | null;
  url_in_twitter_bio: string | null;
  websites: string | null;
  youtube_handle: string | null;
  trader_asset_summary?: TraderAssetSummary | null;
}

// API Response
export interface DirectoryProfilesResponse {
  is_more_data: boolean;
  limit: number;
  profiles: DirectoryProfileAPI[];
  start: number;
  /** Total matching accounts (returned in parallel with start/limit) */
  total_count?: number;
}

// Transformed profile for UI
export interface DirectoryProfile {
  id: string;
  handle: string;
  name: string;
  authorId: string | bigint ;
  profileImage?: string;
  bio?: string;
  profession: string;
  entityType: "person" | "organization";
  qualityScore: number;
  followers: number;
  smartFollowers: number;
  smartFollowersPercent: number;
  avgViews7d: number;
  avgViews30d: number;
  totalTweets30d: number;
  totalEngagements30d: number;
  tags: string[];
  sectorFocus: string[];
  ecosystems: string[];
  project: string[];
  signalStrength?: string;
  twitterBio?: string;
  linkedinHandle?: string;
  telegramHandle?: string;
  lumaEventsCount: number;
  // Additional fields from API
  associatedProjects: string[];
  contributorTo: string[];
  currentCompany?: string;
  currentRoleTitle?: string;
  department?: string;
  followingsCount?: string;
  influencersCount: number;
  instagramHandle?: string;
  lumaBioShort?: string;
  lumaGuestId?: string;
  lumaNumTicketsRegistered: number;
  lumaUsername?: string;
  narrative: string[];
  pastCompanies: string[];
  primaryProfession?: string;
  secondaryProfessions: string[];
  technicalSkills: string[];
  tiktokHandle?: string;
  urlInTwitterBio?: string;
  websites?: string;
  youtubeHandle?: string;
  tweetsDistribution: TweetsDistribution;
  followersDistribution: FollowersDistribution;
  traderAssetSummary?: TraderAssetSummary | null;
  rawProfile?: Record<string, unknown>;
}

// Filter options
export interface DirectoryFilters {
  megaEvent?: string;
  event?: string;
  tags?: string[];
  profession?: string;
  searchTerm?: string;
  entityType?: "person" | "organization";
}

// Sort options
export type DirectorySortKey =
  | "quality_score_desc"
  | "quality_score_asc"
  | "followers_count_desc"
  | "followers_count_asc"
  | "smart_followers_count_desc"
  | "smart_followers_count_asc"
  | "average_views_30day_desc"
  | "average_views_30day_asc"
  | "average_views_7day_desc"
  | "average_views_7day_asc"
  | "total_engagements_30day_desc"
  | "total_engagements_30day_asc"
  // Trader asset class sorts
  | "total_tweet_count_desc"
  | "total_tweet_count_asc"
  | "total_symbol_count_desc"
  | "total_symbol_count_asc"
  | "defi_tweet_count_desc"
  | "defi_tweet_count_asc"
  | "defi_symbol_count_desc"
  | "defi_symbol_count_asc"
  | "rwa_tweet_count_desc"
  | "rwa_tweet_count_asc"
  | "rwa_symbol_count_desc"
  | "rwa_symbol_count_asc"
  | "nft_tweet_count_desc"
  | "nft_tweet_count_asc"
  | "nft_symbol_count_desc"
  | "nft_symbol_count_asc"
  | "perps_tweet_count_desc"
  | "perps_tweet_count_asc"
  | "perps_symbol_count_desc"
  | "perps_symbol_count_asc"
  | "prediction_market_tweet_count_desc"
  | "prediction_market_tweet_count_asc"
  | "prediction_market_symbol_count_desc"
  | "prediction_market_symbol_count_asc"
  | "degen_utility_tweet_count_desc"
  | "degen_utility_tweet_count_asc"
  | "degen_utility_symbol_count_desc"
  | "degen_utility_symbol_count_asc"
  | "institutional_tweet_count_desc"
  | "institutional_tweet_count_asc"
  | "institutional_symbol_count_desc"
  | "institutional_symbol_count_asc"
  | "degen_meme_tweet_count_desc"
  | "degen_meme_tweet_count_asc"
  | "degen_meme_symbol_count_desc"
  | "degen_meme_symbol_count_asc"
  | "other_tweet_count_desc"
  | "other_tweet_count_asc"
  | "other_symbol_count_desc"
  | "other_symbol_count_asc"
  | "unclassified_tweet_count_desc"
  | "unclassified_tweet_count_asc"
  | "unclassified_symbol_count_desc"
  | "unclassified_symbol_count_asc";

// Event types for all-events API
export interface DirectoryEvent {
  event_api_id: string;
  event_name: string;
}

// Response from /directory/all-events - Record of mega_event_id to event array
export type DirectoryEventsResponse = Record<string, DirectoryEvent[]>;

// Response from /api/events/filter-options (x-alpha)
export interface MegaEventOption {
  mega_event: string;
  mega_event_calender_api_id: string;
  event_count?: number;
  guest_count?: number;
  start_date?: string | null;
  end_date?: string | null;
}

export interface CityOption {
  city: string;
  event_count: number;
}

export interface HostOption {
  host_name: string;
  avatar_url?: string | null;
  twitter_handle?: string | null;
  event_count: number;
}

export interface EventsFilterOptionsResponse {
  dates?: string[];
  departments?: string[];
  event_categories?: string[];
  cities?: CityOption[];
  hosts?: HostOption[];
  mega_events?: MegaEventOption[];
  professions?: string[];
  tags?: string[];
  timezones?: string[];
  years?: number[];
}

// Extended filter options with events and range filters
export interface DirectoryFilterParams {
  /** Handles for exact match (max 100). Comma-separated in single param, commas not encoded. */
  handles?: string[];
  profession?: string;
  profession_none?: string;
  tags?: string;
  tags_all?: string;
  tags_none?: string;
  followed_watchlist_authors?: string;
  followed_watchlist_authors_all?: string;
  followed_watchlist_authors_none?: string;
  current_role_title?: string;
  current_role_title_none?: string;
  current_company?: string;
  current_company_none?: string;
  handleSearchKey?: string;
  bioSearchKey?: string;
  bioSearchKeyAny?: string;
  searchKey?: string;
  megaEventId?: string;
  eventId?: string;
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
  location?: string;
  location_none?: string;
  // Range filters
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
  tge_status?: string;
  is_verified?: string;
  is_smart_follower?: string;
  follows_handles?: string;
  not_follows_handles?: string;
  follows_author_ids?: string;
  not_follows_author_ids?: string;
}
