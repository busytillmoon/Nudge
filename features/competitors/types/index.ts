export interface Competitor {
  id: string;
  handle: string;
  name: string;
  followers: number;
  mindshare: number;
  followerGrowth: number;
  narratives: string[];
  trackedSince: string;
  profileImage?: string;
  profileBannerUrl?: string;
  accountAge?: string;
  quality?: "Good" | "Normal" | "Poor";
  smartFollowers?: number;
  smartFollowersPercent?: number;
  // Views
  avgViews7d?: number;
  avgViews30d?: number;
  totalViews7d?: number;
  totalViews30d?: number;
  // Tweets
  totalTweets7d?: number;
  totalTweets30d?: number;
  tweets7d?: number;
  tweets30d?: number;
  tweets30dPercent?: number;
  // Symbols
  symbolsAllTime?: number;
  symbols24hr?: number;
  newSymbols24hr?: number;
  // Engagement & mentions
  mentioned?: number;
  mentions24hr?: number;
  engagementScore?: number;
  followersImpact?: number;
  // Crypto activity
  cryptoTweetsAll?: number;
  cryptoTweetsViewsAll?: number;
  // Following
  followingCount?: number;
  uniqueAuthorHandleCount?: number;
  // Bio info
  bio?: string;
  urlInBio?: string;
  // Followers distribution
  influencersCount?: number;
  projectsCount?: number;
  ventureCapitalsCount?: number;
  // UI state
  isCurrentUser?: boolean;
}

export interface StreamItem {
  id: string;
  account: {
    handle: string;
    name: string;
    profileImage?: string;
    accountAge?: string;
    influencer?: boolean;
  };
  type: "Mentioned" | "Following";
  tokenSymbol?: {
    name: string;
    logo?: string;
    tags: string[];
    chain?: string;
    age?: string;
  };
  count?: number;
  latestTweetTime?: string;
}

export interface CommonFollower {
  id: string;
  authorId?: number;
  author: {
    handle: string;
    name: string;
    profileImage?: string;
    accountAge?: string;
    influencer?: boolean;
    isVerified?: boolean;
  };
  followers: number;
  smartFollowers: number;
  smartFollowersPercent: number;
  avgViews7d?: number;
  avgViews30d?: number;
  totalTweets30d: number;
  tweets30d: number;
  tweets30dPercent: number;
  symbolsAllTime: number;
  symbols24hr?: number;
  mentioned: number;
  followingCompetitors: string[];
  followingCompetitorsWithImage: Array<{
    handle: string;
    profile_image_url: string;
  }>;
  tags?: string[];
  profession?: string[];
  location?: string;
}

export interface PreTGEAccount {
  id: string;
  author: {
    handle: string;
    name: string;
    profileImage?: string;
    accountAge?: string;
    influencer?: boolean;
  };
  followers: number;
  smartFollowers: number;
  smartFollowersPercent: number;
  avgViews7d?: number;
  avgViews30d?: number;
  totalTweets30d: number;
  tweets30d: number;
  tweets30dPercent: number;
  symbolsAllTime: number;
  symbols24hr?: number;
  mentioned: number;
  followedBeforeTGE: string[];
  followedBeforeTGEWithImage: Array<{
    handle: string;
    profile_image_url: string;
  }>;
}

export interface Fan {
  id: string;
  author: {
    handle: string;
    name: string;
    profileImage?: string;
    accountAge?: string;
    influencer?: boolean;
  };
  followers: number;
  smartFollowers: number;
  smartFollowersPercent: number;
  avgViews30d?: number;
  totalMentionTweets: number;
  watchlistAuthorsMentionedCount: number;
  watchlistAuthorsMentioned: string[];
}
