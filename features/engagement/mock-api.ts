/**
 * Mock API data for Engagement experiences.
 *
 * The synchronous functions are kept for legacy table components.
 * The async functions below emulate real API calls and can be replaced later.
 */

import type {
  CommunityAudienceDashboardResponse,
  ContentDashboardResponse,
  EngagementDashboardResponse,
  RelationshipAccount,
  RelationshipTabData,
} from "./types";

export type TEngagerProfile = {
  username: string;
  profile_image_url?: string;
  company: string;
  tag: "whale" | "vc" | "shrimp" | "kol";
  totalEngagements: number;
  followers: number;
  smarts: number;
  average_views: number;
};

/** Accounts that engage with your content (legacy mock). */
export function getMockEngagers(): TEngagerProfile[] {
  return [
    {
      username: "crypto_degen",
      company: "DeFi Protocol",
      tag: "whale",
      totalEngagements: 124,
      followers: 45200,
      smarts: 3200,
      average_views: 18500,
    },
    {
      username: "web3_vc",
      company: "Ventures LLC",
      tag: "vc",
      totalEngagements: 89,
      followers: 12800,
      smarts: 2100,
      average_views: 9200,
    },
    {
      username: "alpha_seeker",
      company: "Research",
      tag: "shrimp",
      totalEngagements: 67,
      followers: 3400,
      smarts: 480,
      average_views: 2100,
    },
    {
      username: "defi_influencer",
      company: "Creator",
      tag: "kol",
      totalEngagements: 156,
      followers: 89200,
      smarts: 12400,
      average_views: 42000,
    },
    {
      username: "chain_builder",
      company: "Layer2 Labs",
      tag: "whale",
      totalEngagements: 52,
      followers: 25600,
      smarts: 3800,
      average_views: 15800,
    },
  ];
}

export type TTopPost = {
  id: string;
  bodyPreview: string;
  date: string;
  views: number;
  likes: number;
  replies: number;
  reposts: number;
  saves: number;
  engagementRate: number;
};

/** Top performing posts (legacy mock). */
export function getMockTopPosts(): TTopPost[] {
  return [
    {
      id: "1",
      bodyPreview: "Thread on why I am bullish on modular L2s in 2025...",
      date: "2025-02-18",
      views: 12400,
      likes: 342,
      replies: 89,
      reposts: 156,
      saves: 78,
      engagementRate: 5.3,
    },
    {
      id: "2",
      bodyPreview: "$ETH breaking out. Here is my take on the macro setup...",
      date: "2025-02-17",
      views: 8920,
      likes: 256,
      replies: 42,
      reposts: 98,
      saves: 56,
      engagementRate: 5.1,
    },
    {
      id: "3",
      bodyPreview: "The most underrated alpha in crypto right now:",
      date: "2025-02-16",
      views: 15600,
      likes: 421,
      replies: 112,
      reposts: 203,
      saves: 89,
      engagementRate: 5.3,
    },
    {
      id: "4",
      bodyPreview: "Five projects I am watching this week",
      date: "2025-02-15",
      views: 6800,
      likes: 198,
      replies: 34,
      reposts: 67,
      saves: 45,
      engagementRate: 5.0,
    },
    {
      id: "5",
      bodyPreview: "Hot take: Restaking is just getting started...",
      date: "2025-02-14",
      views: 10200,
      likes: 289,
      replies: 78,
      reposts: 134,
      saves: 62,
      engagementRate: 5.5,
    },
  ];
}

export type TMentionedAccount = {
  account: string;
  totalMentions: number;
  totalSymbolMention: number;
};

/** Accounts you mention in your posts (legacy mock). */
export function getMockMentionedAccounts(): TMentionedAccount[] {
  return [
    { account: "bitcoin", totalMentions: 48, totalSymbolMention: 32 },
    { account: "vitalikbuterin", totalMentions: 28, totalSymbolMention: 15 },
    { account: "dopamyn", totalMentions: 22, totalSymbolMention: 28 },
    { account: "ethereum", totalMentions: 19, totalSymbolMention: 22 },
    { account: "cz_binance", totalMentions: 15, totalSymbolMention: 18 },
  ];
}

const MOCK_DELAY_MS = 260;

const INBOUND_ACCOUNTS: RelationshipAccount[] = [
  {
    handle: "defi_influencer",
    displayName: "DeFi Influencer",
    segment: "Creator",
    followers: 89200,
    inboundActions: 41,
    outboundActions: 9,
    mutualActions: 14,
    lastInteractionAt: "2026-02-18T10:42:00.000Z",
    avg_views: 42000,
  },
  {
    handle: "alpha_fund",
    displayName: "Alpha Fund",
    segment: "VC",
    followers: 62300,
    inboundActions: 33,
    outboundActions: 6,
    mutualActions: 10,
    lastInteractionAt: "2026-02-17T08:10:00.000Z",
    avg_views: 27500,
  },
  {
    handle: "chain_builder",
    displayName: "Chain Builder",
    segment: "Builder",
    followers: 25600,
    inboundActions: 27,
    outboundActions: 12,
    mutualActions: 15,
    lastInteractionAt: "2026-02-16T16:20:00.000Z",
    avg_views: 15800,
  },
  {
    handle: "whale_watcher",
    displayName: "Whale Watcher",
    segment: "Whale",
    followers: 118000,
    inboundActions: 22,
    outboundActions: 4,
    mutualActions: 6,
    lastInteractionAt: "2026-02-15T21:05:00.000Z",
    avg_views: 33600,
  },
  {
    handle: "token_analyst",
    displayName: "Token Analyst",
    segment: "Community",
    followers: 9700,
    inboundActions: 18,
    outboundActions: 8,
    mutualActions: 9,
    lastInteractionAt: "2026-02-14T11:30:00.000Z",
    avg_views: 7400,
  },
];

const OUTBOUND_ACCOUNTS: RelationshipAccount[] = [
  {
    handle: "vitalikbuterin",
    displayName: "Vitalik Buterin",
    segment: "Builder",
    followers: 5300000,
    inboundActions: 2,
    outboundActions: 19,
    mutualActions: 3,
    lastInteractionAt: "2026-02-18T07:40:00.000Z",
    avg_views: 1850000,
  },
  {
    handle: "l2_research",
    displayName: "L2 Research",
    segment: "Community",
    followers: 24100,
    inboundActions: 7,
    outboundActions: 17,
    mutualActions: 8,
    lastInteractionAt: "2026-02-17T18:12:00.000Z",
    avg_views: 12800,
  },
  {
    handle: "solana_devs",
    displayName: "Solana Devs",
    segment: "Builder",
    followers: 116000,
    inboundActions: 5,
    outboundActions: 14,
    mutualActions: 6,
    lastInteractionAt: "2026-02-16T09:55:00.000Z",
    avg_views: 46200,
  },
  {
    handle: "macro_narrative",
    displayName: "Macro Narrative",
    segment: "Creator",
    followers: 55600,
    inboundActions: 3,
    outboundActions: 12,
    mutualActions: 4,
    lastInteractionAt: "2026-02-15T14:07:00.000Z",
    avg_views: 22100,
  },
  {
    handle: "onchain_nerd",
    displayName: "Onchain Nerd",
    segment: "Community",
    followers: 18400,
    inboundActions: 6,
    outboundActions: 11,
    mutualActions: 7,
    lastInteractionAt: "2026-02-14T20:18:00.000Z",
    avg_views: 9800,
  },
];

const MUTUAL_ACCOUNTS: RelationshipAccount[] = [
  {
    handle: "chain_builder",
    displayName: "Chain Builder",
    segment: "Builder",
    followers: 25600,
    inboundActions: 27,
    outboundActions: 12,
    mutualActions: 15,
    lastInteractionAt: "2026-02-16T16:20:00.000Z",
    avg_views: 15800,
  },
  {
    handle: "l2_research",
    displayName: "L2 Research",
    segment: "Community",
    followers: 24100,
    inboundActions: 7,
    outboundActions: 17,
    mutualActions: 8,
    lastInteractionAt: "2026-02-17T18:12:00.000Z",
    avg_views: 12800,
  },
  {
    handle: "token_analyst",
    displayName: "Token Analyst",
    segment: "Community",
    followers: 9700,
    inboundActions: 18,
    outboundActions: 8,
    mutualActions: 9,
    lastInteractionAt: "2026-02-14T11:30:00.000Z",
    avg_views: 7400,
  },
  {
    handle: "onchain_nerd",
    displayName: "Onchain Nerd",
    segment: "Community",
    followers: 18400,
    inboundActions: 6,
    outboundActions: 11,
    mutualActions: 7,
    lastInteractionAt: "2026-02-14T20:18:00.000Z",
    avg_views: 9800,
  },
  {
    handle: "defi_influencer",
    displayName: "DeFi Influencer",
    segment: "Creator",
    followers: 89200,
    inboundActions: 41,
    outboundActions: 9,
    mutualActions: 14,
    lastInteractionAt: "2026-02-18T10:42:00.000Z",
    avg_views: 42000,
  },
];

const DASHBOARD_TABS: RelationshipTabData[] = [
  {
    direction: "inbound",
    title: "Who engaged with me",
    summary:
      "These accounts are actively liking, replying, and reposting your content. Prioritize those with high relative reach and recent activity.",
    actionBreakdown: {
      Likes: 412,
      Replies: 96,
      Reposts: 71,
      Quotes: 24,
    },
    accounts: INBOUND_ACCOUNTS,
  },
  {
    direction: "outbound",
    title: "Who I engaged",
    summary:
      "These are accounts you are engaging through replies, mentions, and repost interactions. Watch for low reciprocity opportunities.",
    actionBreakdown: {
      Replies: 148,
      Mentions: 117,
      Reposts: 54,
      Quotes: 19,
    },
    accounts: OUTBOUND_ACCOUNTS,
  },
  {
    direction: "mutual",
    title: "Mutual engagement",
    summary:
      "Mutual relationships create compounding reach. Focus on accounts with strong two-way actions and high audience quality.",
    actionBreakdown: {
      "Mutual replies": 83,
      "Mutual reposts": 44,
      "Co-mentions": 37,
      "Thread continuations": 22,
    },
    accounts: MUTUAL_ACCOUNTS,
  },
];

const DASHBOARD_MOCK_DATA: EngagementDashboardResponse = {
  timeframeLabel: "Last 30 days",
  lastUpdatedAt: "2026-02-20T07:30:00.000Z",
  kpis: [
    {
      id: "mentions_received",
      label: "Mentions received",
      value: 428,
      deltaPct: 19,
      helperText: "total mentions where your handle was tagged",
      unit: "count",
    },
    {
      id: "unique_mentioners",
      label: "Unique mentioners",
      value: 163,
      deltaPct: 12,
      helperText: "number of distinct accounts mentioning you",
      unit: "count",
    },
    {
      id: "estimated_mention_reach",
      label: "Mention reach",
      value: 274000,
      deltaPct: 16,
      helperText: "estimated audience reached by mention threads",
      unit: "count",
    },
    {
      id: "engagement_top_percentile",
      label: "Top percentile",
      value: 20,
      deltaPct: 6,
      helperText: "Your engagement score is in the top 20% of similar accounts.",
      unit: "percent",
    },
  ],
  tabs: DASHBOARD_TABS,
  insights: [
    {
      id: "insight_1",
      title: "High-intent Builder + VC cluster is warm for pipeline",
      description:
        "Builder and VC accounts generated 52% of meaningful inbound actions and 1.8x higher reciprocity than other segments.",
      action:
        "Reply to the top 10 accounts in this segment today and move the top 3 into DM with a tailored value proposition.",
      priority: "high",
      expectedImpact: "+18% reply-back likelihood and faster warm-intro conversion",
      confidence: "high",
      whyItMatters:
        "This segment is showing active intent now, so fast follow-up captures short-lived demand windows.",
    },
    {
      id: "insight_2",
      title: "Large-account outbound is underperforming on quality",
      description:
        "Top-follower outbound targets drove visibility but only 6% mutual conversion, compared with 21% for mid-tier accounts.",
      action:
        "Reallocate 30% of outbound effort to mid-tier accounts with stronger smart-follower ratios and recent reply-back behavior.",
      priority: "medium",
      expectedImpact: "+14% improvement in qualified conversation rate",
      confidence: "high",
      whyItMatters:
        "Shifting away from vanity reach improves sales efficiency and produces higher-quality pipeline.",
    },
    {
      id: "insight_3",
      title: "Three post themes are driving qualified relationship growth",
      description:
        "A small topic cluster generated 58% of new inbound relationships and a higher share of Builder/VC engagement.",
      action:
        "Publish 2 follow-up posts in the same theme this week and re-engage prior responders within 48 hours.",
      priority: "high",
      expectedImpact: "+22% qualified inbound share from proven topic clusters",
      confidence: "medium",
      whyItMatters:
        "Repeating proven themes compounds audience quality, not just surface-level engagement volume.",
    },
    {
      id: "insight_4",
      title: "Dormant high-value relationships are ready for reactivation",
      description:
        "Several previously mutual accounts have gone quiet for 7+ days despite historically strong two-way interactions.",
      action:
        "Run a reactivation sequence for the top 5 dormant mutual accounts using contextual follow-up replies this week.",
      priority: "medium",
      expectedImpact: "+10% lift in mutual actions from existing high-value relationships",
      confidence: "medium",
      whyItMatters:
        "Reactivating warm relationships is cheaper and faster than acquiring entirely new engagement sources.",
    },
    {
      id: "insight_5",
      title: "Quality reach is outperforming vanity reach",
      description:
        "Accounts with stronger audience quality signals are generating deeper replies and repeat interactions than larger but low-quality audiences.",
      action:
        "Prioritize outreach to high-quality mid-sized accounts first, then use top-tier accounts mainly for awareness amplification.",
      priority: "high",
      expectedImpact: "+16% improvement in downstream conversion efficiency",
      confidence: "medium",
      whyItMatters:
        "Quality-weighted reach typically converts better for sales and partnership outcomes than follower count alone.",
    },
  ],
  topPosts: [
    {
      id: "post_1",
      bodyPreview:
        "Why modular L2 narratives are still underpriced relative to user growth...",
      publishedAt: "2026-02-18T09:20:00.000Z",
      views: 18240,
      totalEngagements: 1264,
      engagedAccounts: 67,
      standoutWhy: "high Builder and Creator reply depth",
    },
    {
      id: "post_2",
      bodyPreview:
        "Three mistakes teams make when measuring community quality...",
      publishedAt: "2026-02-15T13:05:00.000Z",
      views: 14720,
      totalEngagements: 932,
      engagedAccounts: 52,
      standoutWhy: "strong VC saves and quote engagement",
    },
    {
      id: "post_3",
      bodyPreview:
        "New framework: market narrative fit vs product narrative fit.",
      publishedAt: "2026-02-13T19:10:00.000Z",
      views: 11380,
      totalEngagements: 701,
      engagedAccounts: 39,
      standoutWhy: "high mutual interactions from existing relationships",
    },
  ],
};

function cloneDashboardData(
  data: EngagementDashboardResponse
): EngagementDashboardResponse {
  return {
    ...data,
    kpis: data.kpis.map((card) => ({ ...card })),
    tabs: data.tabs.map((tab) => ({
      ...tab,
      actionBreakdown: { ...tab.actionBreakdown },
      accounts: tab.accounts.map((account) => ({ ...account })),
    })),
    insights: data.insights.map((insight) => ({ ...insight })),
    topPosts: data.topPosts.map((post) => ({ ...post })),
  };
}

function withDelay<T>(data: T, ms = MOCK_DELAY_MS): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(data), ms);
  });
}

export async function fetchMockEngagementDashboard(
  handle?: string
): Promise<EngagementDashboardResponse> {
  const normalizedHandle = handle?.trim().toLowerCase();
  const base = cloneDashboardData(DASHBOARD_MOCK_DATA);

  if (normalizedHandle) {
    const accountBonus = normalizedHandle.length % 6;
    base.kpis = base.kpis.map((kpi, index) => ({
      ...kpi,
      value: kpi.value + accountBonus * (index + 1),
    }));
  }

  return withDelay(base);
}




const COMMUNITY_AUDIENCE_MOCK_DATA: CommunityAudienceDashboardResponse = {
  timeframeLabel: "Last 30 days",
  lastUpdatedAt: "2026-02-20T08:10:00.000Z",
  kpis: [
    {
      id: "total_followers",
      label: "Total followers",
      value: 148200,
      deltaPct: 8,
      helperText: "followers currently in your audience graph",
      unit: "count",
    },
    {
      id: "smart_followers",
      label: "Smart followers",
      value: 18540,
      deltaPct: 14,
      helperText: "high-signal followers with consistent engagement behavior",
      unit: "count",
    },
    {
      id: "countries_reached",
      label: "Countries reached",
      value: 42,
      deltaPct: 5,
      helperText: "countries with at least 1% audience representation",
      unit: "count",
    },
    {
      id: "top_country_share",
      label: "Top country share",
      value: 31,
      deltaPct: -2,
      helperText: "share of followers from your largest country cluster",
      unit: "percent",
    },
  ],
  topCountryDistribution: {
    "United States": 46200,
    "United Kingdom": 17600,
    India: 13200,
    Nigeria: 9100,
    Others: 62100,
  },
  regions: [
    { region: "North America", followers: 51900, sharePct: 35, growthPct: 6 },
    { region: "Europe", followers: 34800, sharePct: 23, growthPct: 9 },
    { region: "Asia", followers: 29600, sharePct: 20, growthPct: 13 },
    { region: "Africa", followers: 20700, sharePct: 14, growthPct: 11 },
    { region: "LATAM", followers: 11200, sharePct: 8, growthPct: 4 },
  ],
  segments: [
    { segment: "Builders", count: 23600, sharePct: 16 },
    { segment: "Creators", count: 39900, sharePct: 27 },
    { segment: "Traders", count: 28100, sharePct: 19 },
    { segment: "KOLs", count: 15400, sharePct: 10 },
    { segment: "Community", count: 41200, sharePct: 28 },
  ],
  keyInsights: [
    "Europe and Asia are your fastest-growing follower regions this month.",
    "Top-country concentration reduced, which improves audience resilience.",
    "Builder and Creator segments now account for 43% of follower quality.",
  ],
};

const CONTENT_DASHBOARD_MOCK_DATA: ContentDashboardResponse = {
  timeframeLabel: "Last 30 posts",
  lastUpdatedAt: "2026-02-20T08:15:00.000Z",
  kpis: [
    {
      id: "posts_analyzed",
      label: "Posts analyzed",
      value: 30,
      deltaPct: 0,
      helperText: "recent posts included in this content analysis",
      unit: "count",
    },
    {
      id: "avg_engagement_rate",
      label: "Average engagement rate",
      value: 4.8,
      deltaPct: 9,
      helperText: "average interactions per impression across the sample",
      unit: "percent",
    },
    {
      id: "posts_with_website",
      label: "Posts with website link",
      value: 37,
      deltaPct: 6,
      helperText: "percent of posts linking to website or landing pages",
      unit: "percent",
    },
    {
      id: "avg_link_ctr",
      label: "Average link CTR",
      value: 2.9,
      deltaPct: 12,
      helperText: "click-through rate on posts that include website links",
      unit: "percent",
    },
  ],
  contentMix: {
    "Educational threads": 11,
    "Narrative reactions": 8,
    "Opinion posts": 6,
    "Promo and product": 5,
  },
  contentTypes: [
    {
      type: "Educational threads",
      posts: 11,
      avgEngagementRate: 6.3,
      withWebsitePct: 45,
    },
    {
      type: "Narrative reactions",
      posts: 8,
      avgEngagementRate: 5.1,
      withWebsitePct: 22,
    },
    {
      type: "Opinion posts",
      posts: 6,
      avgEngagementRate: 4.0,
      withWebsitePct: 18,
    },
    {
      type: "Promo and product",
      posts: 5,
      avgEngagementRate: 2.6,
      withWebsitePct: 72,
    },
  ],
  website: {
    postsWithWebsite: 11,
    postsWithoutWebsite: 19,
    avgLinkCtr: 2.9,
    avgDwellSeconds: 34,
  },
  tips: [
    {
      id: "tip_1",
      title: "Increase educational thread cadence",
      impact: "+1.4% expected engagement lift",
      action:
        "Publish 2 additional educational threads per week and place the link in the second post, not the opener.",
    },
    {
      id: "tip_2",
      title: "Improve website conversion structure",
      impact: "+0.8% CTR expected",
      action:
        "Use one clear website CTA with a benefit statement and UTM-tagged URL in high-performing thread formats.",
    },
    {
      id: "tip_3",
      title: "Reduce low-response promo density",
      impact: "higher reply depth and save rate",
      action:
        "Keep promo posts below 20% of output and pair each promo with an educational context post.",
    },
  ],
};

function cloneCommunityAudienceDashboardData(
  data: CommunityAudienceDashboardResponse
): CommunityAudienceDashboardResponse {
  return {
    ...data,
    kpis: data.kpis.map((kpi) => ({ ...kpi })),
    topCountryDistribution: { ...data.topCountryDistribution },
    regions: data.regions.map((region) => ({ ...region })),
    segments: data.segments.map((segment) => ({ ...segment })),
    keyInsights: [...data.keyInsights],
  };
}

function cloneContentDashboardData(
  data: ContentDashboardResponse
): ContentDashboardResponse {
  return {
    ...data,
    kpis: data.kpis.map((kpi) => ({ ...kpi })),
    contentMix: { ...data.contentMix },
    contentTypes: data.contentTypes.map((item) => ({ ...item })),
    website: { ...data.website },
    tips: data.tips.map((tip) => ({ ...tip })),
  };
}

export async function fetchMockCommunityAudienceDashboard(
  handle?: string
): Promise<CommunityAudienceDashboardResponse> {
  const normalizedHandle = handle?.trim().toLowerCase();
  const base = cloneCommunityAudienceDashboardData(COMMUNITY_AUDIENCE_MOCK_DATA);

  if (normalizedHandle) {
    const bump = Math.max(1, normalizedHandle.length % 5);
    base.kpis = base.kpis.map((kpi, index) => ({
      ...kpi,
      value: kpi.value + bump * (index + 1),
    }));
  }

  return withDelay(base);
}

export async function fetchMockContentDashboard(
  handle?: string
): Promise<ContentDashboardResponse> {
  const normalizedHandle = handle?.trim().toLowerCase();
  const base = cloneContentDashboardData(CONTENT_DASHBOARD_MOCK_DATA);

  if (normalizedHandle) {
    const bump = normalizedHandle.length % 3;
    base.kpis = base.kpis.map((kpi, index) => ({
      ...kpi,
      value: Number((kpi.value + bump * (index === 0 ? 1 : 0.2)).toFixed(1)),
    }));
  }

  return withDelay(base);
}








