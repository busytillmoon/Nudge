import { Quest } from "@/lib/types";
import { ChartDataPoint } from "@/app/types";

export interface ProjectData {
  name: string;
  handle: string;
  description: string;
  x_account: string;
  logo?: string; // Project logo/image URL
  token?: {
    symbol: string;
    name?: string;
    image?: string; // Token logo/image URL
  };
  reward_pool: string;
  reward_distribution: string;
  tags: string[];
  activity_period: {
    start: string;
    end: string | "TBD";
  };
  vesting_schedule: string;
  distribution_platform: string;
}

export interface MindshareData {
  period: "1d" | "7d" | "30d";
  data: Array<{
    author_handle: string;
    author_buzz: number;
    project_buzz: number;
    mindshare_percent: number;
    tweet_count: number;
    rank: number;
      user_info: {
        name: string;
        handle: string;
        profile_image_url: string;
        followers_count: number;
        followings_count?: number;
        smart_followers_count?: number;
        engagement_score: number;
      };
  }>;
}

export interface TopAccount {
  rank: number;
  handle: string;
  name: string;
  profile_image_url: string;
  posts_count: number;
  engagement_score: number;
  mindshare_percent: number;
}

export interface TopTweet {
  tweet_id: string;
  author_handle: string;
  author_name: string;
  author_image: string;
  content: string;
  created_at: string;
  like_count: number;
  retweet_count: number;
  view_count: number;
  engagement_rate: number;
}

export interface Ambassador {
  handle: string;
  name: string;
  profile_image_url: string;
  followers_count: number;
  engagement_score: number;
  status?: "active" | "inactive";
  reward_earned?: string;
  mindshare_percent?: number;
  match_score?: number;
}

export interface AmbassadorsData {
  current: Ambassador[];
  potential: Ambassador[];
}

export interface AILogEntry {
  timestamp: string;
  type: "user" | "agent" | "system";
  user_handle?: string;
  message: string;
  interaction_id?: number;
}

export interface ActivityFeedEntry {
  id: string;
  type: "post" | "reward" | "milestone" | "campaign";
  user_handle: string;
  user_name: string;
  user_image: string;
  description: string;
  timestamp: string;
  metadata?: {
    reward_amount?: string;
    engagement_count?: number;
  };
}

export interface GeographyData {
  country: string;
  engagement_count: number;
  percentage: number;
}

export interface SmartAccountsData {
  percentage: number;
  engagement_count: number;
  total_engagement: number;
}

export interface AnalyticsData {
  period: "7d" | "2w" | "4w" | "3m" | "1y";
  impressions: number;
  engagement_rate: number;
  engagements: number;
  profile_visits: number;
  verified_followers: string;
  replies: number;
  likes: number;
  reposts: number;
  bookmarks: number;
  shares: number;
  geography: GeographyData[];
  smart_accounts: SmartAccountsData;
  activity_data: {
    posts_over_time: ChartDataPoint[];
    replies_over_time: ChartDataPoint[];
  };
}

export interface ProjectDummyData {
  project: ProjectData;
  mindshare: MindshareData;
  top_accounts: TopAccount[];
  top_tweets: TopTweet[];
  ambassadors: AmbassadorsData;
  campaigns: Quest[];
  ai_logs: AILogEntry[];
  activity_feed: ActivityFeedEntry[];
  analytics: AnalyticsData;
}

export interface ProjectReference {
  posted?: string | null;
  tweetId?: string | null;
}

export interface ProjectNamedItem {
  name: string;
  description?: string | null;
  handle?: string | null;
  reference?: ProjectReference | null;
}

export interface ProjectFundingRound {
  date?: string | null;
  stage?: string | null;
  amount_raised?: string | number | null;
  lead_investors?: string[] | null;
  reference?: ProjectReference | null;
}

export interface ProjectFundingInfo {
  current_status?: string | null;
  previous_rounds?: ProjectFundingRound[] | null;
}

export interface ProjectSwotAnalysis {
  strengths?: string[] | null;
  weaknesses?: string[] | null;
  opportunities?: string[] | null;
  threats?: string[] | null;
}

export interface ProjectFutureOutlook {
  roadmap_highlights?: string[] | null;
  expansion_areas?: string[] | null;
}

export interface ProjectCoreTechnology {
  core_features?: ProjectNamedItem[] | null;
  product_ecosystem?: ProjectNamedItem[] | null;
  analytics_infrastructure?: string | null;
}

export interface ProjectMarketAnalysis {
  target_audience?: string | null;
  market_trends?: string | null;
}

export interface ProjectMarketStrength {
  industry_recognition?: string | null;
  user_growth_momentum?: string | null;
  market_resilience?: string | null;
  reference?: ProjectReference | null;
}

export interface ProjectTokenEconomics {
  functions?: string[] | null;
  distribution?: string | null;
  token_ticker?: string | null;
  revenue_generation?: ProjectNamedItem[] | null;
  token_buybacks_burns?: string | null;
}

export interface ProjectExecutiveSummaryBlock {
  summary?: string | null;
  key_points?: string[] | null;
}

export interface ProjectUserAdoption {
  downloads?: string | null;
  total_users?: string | null;
  active_users?: string | null;
  website_traffic?: string | null;
  other_adoption_metrics?: string | null;
  transaction_volume_platform?: string | null;
  reference?: ProjectReference | null;
}

export interface ProjectFinancialPerformance {
  revenue?: string | null;
  grants_funding_received?: string | null;
  token_buybacks_value?: string | null;
  reference?: ProjectReference | null;
}

export interface ProjectMarketPerformance {
  user_adoption?: ProjectUserAdoption | null;
  financial_performance?: ProjectFinancialPerformance | null;
}

export interface ProjectTeamMember {
  role?: string | null;
  name_or_handle?: string | null;
  profile_summary?: string | null;
  linkedin_or_profile_link?: string | null;
}

export interface ProjectTeamAndLeadership {
  core_team_members?: ProjectTeamMember[] | null;
  team_overview_and_culture?: string | null;
  technical_expertise_demonstrated?: string[] | null;
  business_development_and_strategy_execution?: string[] | null;
  product_development_and_innovation_approach?: string[] | null;
  execution_track_record_and_milestones_achieved?: string[] | null;
  community_engagement_and_marketing_effectiveness?: string[] | null;
}

export interface ProjectEventsParticipation {
  attended?: Array<{
    date?: string | null;
    name?: string | null;
    type?: string | null;
    reference?: ProjectReference | null;
  }> | null;
  upcoming?: Array<{
    date?: string | null;
    name?: string | null;
    type?: string | null;
    reference?: ProjectReference | null;
  }> | null;
}

export interface ProjectStrategicPartnerships {
  community_growth?: ProjectNamedItem[] | null;
  strategic_alliances?: ProjectNamedItem[] | null;
  technology_integrations?: ProjectNamedItem[] | null;
  advertisement_partnerships?: ProjectNamedItem[] | null;
  other_areas?: ProjectNamedItem[] | null;
}

export interface ProjectDnaSourceRow {
  id: string;
  sourceType?: string | null;
  sourceRef?: string | null;
  sourceUrl?: string | null;
  contentType?: string | null;
  httpStatus?: number | null;
  fetchedAt?: string | null;
  createdAt?: string | null;
  payload?: Record<string, unknown> | null;
}

export interface ProjectDnaSummaryMeta {
  sourceRows?: ProjectDnaSourceRow[] | null;
  sourceProvider?: string | null;
  modelUsed?: string | null;
  summaryShape?: string | null;
}

export interface ProjectProfileSummaryResponse {
  handle: string;
  TokenId?: string | null;
  listings?: string[] | null;
  investors?: Record<string, string[] | null> | null;
  narratives?: string[] | null;
  token_name?: string | null;
  token_type?: string | null;
  token_symbol?: string | null;
  token_utility?: string | null;
  funding_info?: ProjectFundingInfo | null;
  swot_analysis?: ProjectSwotAnalysis | null;
  future_outlook?: ProjectFutureOutlook | null;
  core_technology?: ProjectCoreTechnology | null;
  market_analysis?: ProjectMarketAnalysis | null;
  market_strength?: ProjectMarketStrength | null;
  token_economics?: ProjectTokenEconomics | null;
  executive_summary?: Record<string, ProjectExecutiveSummaryBlock> | null;
  market_performance?: ProjectMarketPerformance | null;
  recent_developments?: ProjectNamedItem[] | null;
  team_and_leadership?: ProjectTeamAndLeadership | null;
  events_participation?: ProjectEventsParticipation | null;
  one_line_description?: string | null;
  community_initiatives?: ProjectNamedItem[] | null;
  strategic_partnerships?: ProjectStrategicPartnerships | null;
  __projectDnaMeta?: ProjectDnaSummaryMeta | null;
  [key: string]: unknown;
}
