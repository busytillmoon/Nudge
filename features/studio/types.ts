/** Studio discovery: brands (task-account handles) and creators. */

export interface TwitterProfileMinimal {
  handle?: string | null;
  name?: string | null;
  bio?: string | null;
  profile_image_url?: string | null;
  profile_banner_url?: string | null;
  followers_count?: number | null;
  followings_count?: number | null;
  is_verified?: boolean | null;
  is_active?: boolean | null;
}

export interface ProjectWithStats {
  project_handle: string;
  total_campaigns: number;
  total_participants: number;
  total_rewards_distributed_usd: number;
  profile?: TwitterProfileMinimal | null;
}

export interface CreatorWithStats {
  creator_x_handle: string;
  total_campaigns_participated: number;
  total_tasks_finished: number;
  total_rewards_won: number;
  total_participants?: number; // kept for backward compat; not in view
  profile?: TwitterProfileMinimal | null;
}

/** Response from GET /api/brands/list (backend /studio/brands). */
export interface BrandListResponse {
  brands: ProjectWithStats[];
  total_count: number;
  page: number;
  per_page: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface CreatorListResponse {
  creators: CreatorWithStats[];
  total_count: number;
  page: number;
  per_page: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}
