// Audience types matching backend Pydantic schemas

export interface AudienceItemInput {
  author_id: bigint | string;
  author_handle: string;
}

export interface AudienceFilterConfig {
  /** Origin of this filter config for competitors-backed dynamic lists */
  source?: "common_followers" | "common_fans" | "directory";
  /** Watchlist short_id — present when source is "common_followers" */
  watchlist_short_id?: string;
  profession?: string;
  profession_none?: string;
  tags?: string;
  tags_none?: string;
  handleSearchKey?: string;
  nameSearchKey?: string;
  megaEventId?: string;
  eventId?: string;
  entityType?: string;
  asset_class?: string;
  asset_class_none?: string;
  narrative?: string;
  narrative_all?: string;
  narrative_none?: string;
  project?: string;
  project_all?: string;
  project_none?: string;
  department?: string;
  department_none?: string;
  location?: string;
  location_none?: string;
  current_role_title?: string;
  current_role_title_none?: string;
  current_company?: string;
  current_company_none?: string;
  watchlist_authors_followed_count_gte?: string;
  watchlist_authors_followed_count_lte?: string;
  // Numeric range filters (for directory API)
  followers_count_gte?: string;
  followers_count_lte?: string;
  smart_followers_count_gte?: string;
  smart_followers_count_lte?: string;
  quality_score_gte?: string;
  quality_score_lte?: string;
  score_gte?: string;
  score_lte?: string;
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
  tge_status?: string;
}

export interface AudienceItem {
  id: number;
  audience_id: number;
  author_id: bigint | string;
  author_handle: string;
  created_at: string;
}

export interface AudienceMemberLite {
  handle: string;
  profile_image_url?: string | null;
}

export interface AudienceSummary {
  id: number;
  short_id: string;
  audience_name: string;
  description?: string | null;
  type: "static" | "dynamic";
  items_count: number;
  folder_id?: number | null;
  folder_name?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AudienceDetail {
  id: number;
  short_id: string;
  audience_name: string;
  description?: string | null;
  type: "static" | "dynamic";
  filter_config?: AudienceFilterConfig | null;
  items_count: number;
  folder_id?: number | null;
  folder_name?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AudienceItemsResponse {
  items: AudienceItem[];
  total: number;
  page: number;
  limit: number;
  has_more: boolean;
}

export interface AudienceListResponse {
  audiences: AudienceSummary[];
}

export interface AudienceResponse {
  success: boolean;
  message: string;
  audience?: AudienceDetail;
}

// Request types
export interface CreateAudienceRequest {
  audience_name: string;
  description?: string | null;
  type: "static" | "dynamic";
  items?: AudienceItemInput[];
  filter_config?: AudienceFilterConfig;
  folder_id?: number | null;
}

export interface UpdateAudienceNameRequest {
  short_id: string;
  audience_name?: string;
  description?: string | null;
  folder_id?: number | null;
  filter_config?: AudienceFilterConfig | null;
}

export interface UpdateAudienceItemsRequest {
  short_id: string;
  update_type: "add" | "delete";
  items: AudienceItemInput[];
}

export interface DeleteAudienceRequest {
  short_id: string;
}

export interface RestoreAudienceRequest {
  short_id: string;
}

// Folder types
export interface AudienceFolder {
  id: number;
  short_id: string;
  folder_name: string;
  parent_folder_id: number | null;
  is_predefined: boolean;
  created_at: string;
  updated_at: string;
}

export interface FolderSummary {
  id: number;
  short_id: string;
  folder_name: string;
  parent_folder_id: number | null;
  is_predefined: boolean;
  created_at: string;
  updated_at: string;
  children?: FolderSummary[];
}

export interface FolderDetail {
  id: number;
  short_id: string;
  folder_name: string;
  parent_folder_id: number | null;
  is_predefined: boolean;
  created_at: string;
  updated_at: string;
  children?: FolderSummary[];
}

export interface CreateFolderRequest {
  folder_name: string;
  parent_folder_id?: number | null;
}

export interface UpdateFolderRequest {
  short_id: string;
  folder_name?: string;
  parent_folder_id?: number | null;
}

export interface DeleteFolderRequest {
  short_id: string;
}

export interface FolderListResponse {
  folders: FolderSummary[];
}

export interface FolderResponse {
  success: boolean;
  message: string;
  folder?: FolderDetail;
}
