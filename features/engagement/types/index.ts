export interface EngagementMetrics {
  handle: string;
  account_metrics: AccountMetric[];
  quest_dates: QuestDateInfo[];
}

export interface AccountMetric {
  collection_timestamp: string;
  followers_count: number | null;
  followings_count: number | null;
  smart_followers_count: number | null;
  engagement_score: number | null;
  collected_via: string;
}

export interface QuestDateInfo {
  quest_id: string;
  quest_title: string | null;
  start_date: string | null;
  end_date: string | null;
  created_at: string | null;
  status: string | null;
}

export interface TweetCampaign {
  quest_id: string;
  quest_title: string | null;
  status: string | null;
  campaign_cost?: number | null;
}

export interface UserTweet {
  tweet_id: string;
  body: string;
  tweet_create_time: string;
  view_count: number;
  like_count: number;
  retweet_count: number;
  reply_count: number;
  quote_count: number;
  bookmark_count: number;
  is_boosted: boolean;
  campaigns: TweetCampaign[];
  boost_cost?: number | null;
}

export interface MyPostsResponse {
  tweets: UserTweet[];
}

export type EngagementRelationshipDirection =
  | "inbound"
  | "outbound"
  | "mutual";

export type EngagementPriority = "high" | "medium" | "low";
export type EngagementInsightConfidence = "high" | "medium" | "low";

export interface EngagementKpiCard {
  id: string;
  label: string;
  value: number;
  deltaPct: number;
  helperText: string;
  unit?: "count" | "percent" | "score";
}

export interface RelationshipAccount {
  handle: string;
  displayName: string;
  segment: "Whale" | "VC" | "Builder" | "Creator" | "Community";
  followers: number;
  inboundActions: number;
  outboundActions: number;
  mutualActions: number;
  lastInteractionAt: string;
  avg_views: number;
}

export interface RelationshipTabData {
  direction: EngagementRelationshipDirection;
  title: string;
  summary: string;
  actionBreakdown: Record<string, number>;
  accounts: RelationshipAccount[];
}

export interface EngagementInsightItem {
  id: string;
  title: string;
  description: string;
  action: string;
  priority: EngagementPriority;
  expectedImpact?: string;
  confidence?: EngagementInsightConfidence;
  whyItMatters?: string;
}

export interface EngagementOpportunityPost {
  id: string;
  bodyPreview: string;
  publishedAt: string;
  views: number;
  totalEngagements: number;
  engagedAccounts: number;
  standoutWhy: string;
}

export interface EngagementDashboardResponse {
  timeframeLabel: string;
  lastUpdatedAt: string;
  kpis: EngagementKpiCard[];
  tabs: RelationshipTabData[];
  insights: EngagementInsightItem[];
  topPosts: EngagementOpportunityPost[];
}

export interface DashboardKpiCard {
  id: string;
  label: string;
  value: number;
  deltaPct: number;
  helperText: string;
  unit?: "count" | "percent" | "score";
}

export interface CommunityRegionInsight {
  region: string;
  followers: number;
  sharePct: number;
  growthPct: number;
}

export interface CommunityFollowerSegmentBreakdown {
  segment: string;
  count: number;
  sharePct: number;
}

export interface CommunityAudienceDashboardResponse {
  timeframeLabel: string;
  lastUpdatedAt: string;
  kpis: DashboardKpiCard[];
  topCountryDistribution: Record<string, number>;
  regions: CommunityRegionInsight[];
  segments: CommunityFollowerSegmentBreakdown[];
  keyInsights: string[];
}

export interface ContentTypeBreakdownItem {
  type: string;
  posts: number;
  avgEngagementRate: number;
  withWebsitePct: number;
}

export interface ContentWebsiteMetrics {
  postsWithWebsite: number;
  postsWithoutWebsite: number;
  avgLinkCtr: number;
  avgDwellSeconds: number;
}

export interface ContentImprovementTip {
  id: string;
  title: string;
  impact: string;
  action: string;
}

export interface ContentDashboardResponse {
  timeframeLabel: string;
  lastUpdatedAt: string;
  kpis: DashboardKpiCard[];
  contentMix: Record<string, number>;
  contentTypes: ContentTypeBreakdownItem[];
  website: ContentWebsiteMetrics;
  tips: ContentImprovementTip[];
}


