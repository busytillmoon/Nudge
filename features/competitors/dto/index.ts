import type {
  WatchlistAccount,
  AuthorDetails,
  StreamMentionItem,
  StreamFollowingItem,
  KOLAccount,
  CommonFollowerAccount,
  FanAccount
} from "../api";
import type { Competitor, StreamItem, PreTGEAccount, CommonFollower, Fan } from "@/features/competitors/types";

/**
 * Calculate account age from date string
 */
function calculateAccountAge(accountCreatedAt: string): string {
  try {
    const accountDate = new Date(accountCreatedAt);
    const now = new Date();
    const yearsDiff = now.getFullYear() - accountDate.getFullYear();
    const monthsDiff = now.getMonth() - accountDate.getMonth();

    if (yearsDiff > 0) {
      return `${yearsDiff}y`;
    } else if (monthsDiff > 0) {
      return `${monthsDiff}m`;
    } else {
      return "<1m";
    }
  } catch {
    return "Unknown";
  }
}

/**
 * Transform AuthorDetails API response to Competitor type
 */
export function transformAuthorDetailsToCompetitor(
  author: AuthorDetails,
  index: number
): Competitor {
  void index;
  // Calculate account age
  const accountAge = calculateAccountAge(author.account_created_at);

  // Calculate smart followers percentage
  const smartFollowersPercent =
    author.followers_count > 0
      ? (author.smart_followers_count / author.followers_count) * 100
      : 0;

  // Determine quality based on smart followers percentage
  let quality: "Good" | "Normal" | "Poor" = "Normal";
  if (smartFollowersPercent >= 10) {
    quality = "Good";
  } else if (smartFollowersPercent < 3) {
    quality = "Poor";
  }

  // Parse mindshare
  const mindshare = author.mindshare ? parseFloat(author.mindshare) : 0;

  // Get average views
  const avgViews7d = author.tweets_distribution.average_views_7day
    ? parseFloat(author.tweets_distribution.average_views_7day)
    : 0;
  const avgViews30d = author.tweets_distribution.average_views_30day
    ? parseFloat(author.tweets_distribution.average_views_30day)
    : 0;

  return {
    id: author.author_handle,
    handle: `@${author.author_handle}`,
    name: author.name || author.author_handle,
    followers: author.followers_count,
    mindshare,
    followerGrowth: 0, // Not available in API response
    narratives: author.tags || [],
    trackedSince: author.account_created_at,
    profileImage: author.profile_image_url,
    profileBannerUrl: author.profile_banner_url || undefined,
    accountAge,
    quality,
    smartFollowers: author.smart_followers_count,
    smartFollowersPercent,
    // Views
    avgViews7d,
    avgViews30d,
    totalViews7d: author.tweets_distribution.total_views_7day || 0,
    totalViews30d: author.tweets_distribution.total_views_30day || 0,
    // Tweets
    totalTweets7d: author.tweets_distribution.actual_total_tweets_7day || 0,
    totalTweets30d: author.tweets_distribution.total_tweets_30day || 0,
    tweets7d: author.tweets_distribution.actual_total_tweets_7day || 0,
    tweets30d: author.tweets_distribution.actual_total_tweets_30day || 0,
    tweets30dPercent: 0, // Not available in API response
    // Symbols
    symbolsAllTime: author.total_symbols_mentioned || 0,
    symbols24hr: author.symbols_mentioned_in_last_24hr || 0,
    newSymbols24hr: author.new_symbols_mentioned_in_last_24hr || 0,
    // Engagement & mentions
    mentioned: author.total_mention_count || 0,
    mentions24hr: author.mentions_24hr || 0,
    engagementScore: author.engagement_score || 0,
    followersImpact: author.followers_impact || 0,
    // Crypto activity
    cryptoTweetsAll: author.crypto_tweets_all || 0,
    cryptoTweetsViewsAll: author.crypto_tweets_views_all || 0,
    // Following
    followingCount: author.followings_count ? parseInt(author.followings_count) : 0,
    uniqueAuthorHandleCount: author.unique_author_handle_count || 0,
    // Bio info
    bio: author.bio || undefined,
    urlInBio: author.url_in_bio || undefined,
    // Followers distribution
    influencersCount: author.followers_distribution?.influencers_count || 0,
    projectsCount: author.followers_distribution?.projects_count || 0,
    ventureCapitalsCount: author.followers_distribution?.venture_capitals_count || 0,
  };
}

/**
 * Transform legacy WatchlistAccount API response to Competitor type
 * @deprecated Use transformAuthorDetailsToCompetitor instead
 */
export function transformWatchlistAccountToCompetitor(
  account: WatchlistAccount,
  index: number
): Competitor {
  void index;
  // Calculate account age from account_created_at
  const accountAge = calculateAccountAge(account.account_created_at);

  // Calculate smart followers percentage
  const smartFollowersPercent =
    account.followers_count > 0
      ? (account.smart_followers_count / account.followers_count) * 100
      : 0;

  // Determine quality based on smart followers percentage
  let quality: "Good" | "Normal" | "Poor" = "Normal";
  if (smartFollowersPercent >= 10) {
    quality = "Good";
  } else if (smartFollowersPercent < 3) {
    quality = "Poor";
  }

  return {
    id: account.author_handle,
    handle: `@${account.author_handle}`,
    name: account.author_handle,
    followers: account.followers_count,
    mindshare: 0, // Not available in API response
    followerGrowth: 0, // Not available in API response
    narratives: account.tags || [],
    trackedSince: account.account_created_at,
    profileImage: account.profile_image_url,
    accountAge,
    quality,
    smartFollowers: account.smart_followers_count,
    smartFollowersPercent,
    avgViews7d: 0, // Not available in API response
    avgViews30d: account.average_views_30day || 0,
    totalTweets30d: parseInt(account.total_tweet_count) || 0,
    tweets30d: parseInt(account.total_tweet_count) || 0,
    tweets30dPercent: 0, // Not available in API response
    symbolsAllTime: 0, // Not available in API response
    symbols24hr: 0, // Not available in API response
    mentioned: account.projects_mentioned_count || 0,
  };
}

/**
 * Transform StreamMentionItem API response to StreamItem type
 */
export function transformStreamMentionsToStreamItem(
  item: StreamMentionItem,
  index: number
): StreamItem {
  // Determine if influencer based on tags or follower count
  const influencer = (item.tags && item.tags.includes("influencer")) || (item.followers_count && item.followers_count > 10000) || false;

  // Calculate relative time for latest tweet
  let latestTweetTime = "-";
  try {
    if (item.last_tweet_time) {
      const latestTweetDate = new Date(item.last_tweet_time);
      const now = new Date();
      const diffMs = now.getTime() - latestTweetDate.getTime();
      const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
      const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

      if (diffHrs > 24) {
        const days = Math.floor(diffHrs / 24);
        latestTweetTime = `${days}d`;
      } else if (diffHrs > 0) {
        latestTweetTime = `${diffHrs}h ${diffMins}m`;
      } else {
        latestTweetTime = `${diffMins}m`;
      }
    }
  } catch (e) {
    console.warn("Error calculating mention time:", e);
  }

  // Generate a handle from name if needed
  const handleFallback = item.name ? `@${item.name.replace(/\s+/g, '')}` : "Unknown";

  return {
    id: `mention-${index}-${item.first_tweet_id || index}`,
    account: {
      handle: handleFallback,
      name: item.name || "Unknown",
      profileImage: item.profile_image_url,
      accountAge: item.account_created_at ? calculateAccountAge(item.account_created_at) : "Unknown",
      influencer,
    },
    type: "Mentioned",
    tokenSymbol: item.mentioned_author_handle ? {
      name: item.mentioned_author_handle,
      tags: item.tags || [],
    } : undefined,
    count: item.mentioned_author_mention_count || 1,
    latestTweetTime,
  };
}

export function transformStreamFollowingsToStreamItem(
  item: StreamFollowingItem,
  index: number
): StreamItem {
  const influencer = (item.tags && item.tags.includes("influencer")) || (item.followers_count && item.followers_count > 10000) || false;

  // Calculate time since following
  let latestTweetTime = "-";
  try {
    if (item.following_time) {
      const followingDate = new Date(item.following_time);
      const now = new Date();
      const diffMs = now.getTime() - followingDate.getTime();
      const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
      const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

      if (diffHrs > 24) {
        const days = Math.floor(diffHrs / 24);
        latestTweetTime = `${days}d`;
      } else if (diffHrs > 0) {
        latestTweetTime = `${diffHrs}h ${diffMins}m`;
      } else {
        latestTweetTime = `${diffMins}m`;
      }
    }
  } catch (e) {
    console.warn("Error calculating following time:", e);
  }

  return {
    id: `following-${index}-${item.following_handle || index}`,
    account: {
      handle: item.following_handle ? `@${item.following_handle}` : item.name || "Unknown",
      name: item.name || item.following_handle || "Unknown",
      profileImage: item.profile_image_url,
      accountAge: item.account_created_at ? calculateAccountAge(item.account_created_at) : "Unknown",
      influencer,
    },
    type: "Following",
    count: 1,
    latestTweetTime,
  };
}

/**
 * Transform KOLAccount API response to PreTGEAccount type
 */
export function transformKOLAccountToPreTGEAccount(
  account: KOLAccount,
  index: number
): PreTGEAccount {
  // Calculate account age
  const accountAge = calculateAccountAge(account.account_created_at);

  // Calculate smart followers percentage
  const smartFollowersPercent =
    account.followers_count > 0
      ? (account.smart_followers_count / account.followers_count) * 100
      : 0;

  // Determine if influencer based on smart followers percentage or tags
  const influencer = 
    smartFollowersPercent >= 10 || 
    (account.tags && (account.tags.includes("influencer") || account.tags.includes("venture_capital")));

  // Parse total tweet count
  const totalTweetCount = parseInt(account.total_tweet_count) || 0;

  return {
    id: `${account.author_handle}-${index}`,
    author: {
      handle: `@${account.author_handle}`,
      name: account.author_handle,
      profileImage: account.profile_image_url,
      accountAge,
      influencer,
    },
    followers: account.followers_count,
    smartFollowers: account.smart_followers_count,
    smartFollowersPercent,
    avgViews30d: account.average_views_30day || 0,
    totalTweets30d: totalTweetCount,
    tweets30d: totalTweetCount,
    tweets30dPercent: 0, // Not available in API response
    symbolsAllTime: 0, // Not available in API response
    mentioned: account.projects_mentioned_count || 0,
    followedBeforeTGE: account.mentioned_projects || [],
    followedBeforeTGEWithImage: account.mentioned_projects_with_image || [],
  };
}

/**
 * Transform CommonFollowerAccount API response to CommonFollower type
 */
export function transformCommonFollowerAccountToCommonFollower(
  account: CommonFollowerAccount,
  index: number
): CommonFollower {
  // Calculate account age
  const accountAge = calculateAccountAge(account.account_created_at);

  // Calculate smart followers percentage
  const smartFollowersPercent =
    account.followers_count > 0
      ? (account.smart_followers_count / account.followers_count) * 100
      : 0;

  // Determine if influencer based on smart followers percentage or tags
  const influencer = 
    smartFollowersPercent >= 10 || 
    (account.tags && (account.tags.includes("influencer") || account.tags.includes("venture_capital")));

  // Parse average views if it's a string or null
  const avgViews30d = account.average_views_30day 
    ? (typeof account.average_views_30day === 'string' 
        ? parseFloat(account.average_views_30day) 
        : account.average_views_30day)
    : 0;
  const normalizeMultiValueField = (value?: string[] | string | null): string[] => {
    if (!value) return [];
    if (Array.isArray(value)) {
      return value.map((entry) => entry?.trim()).filter(Boolean) as string[];
    }
    return value
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);
  };
  const profession = Array.from(
    new Set([
      ...normalizeMultiValueField(account.profession),
      ...normalizeMultiValueField(account.professions),
    ])
  );

  const handle = (account.author_handle || account.follower_handle || "").trim();
  const parsedAuthorId = Number(account.follower_author_id ?? account.author_id);
  const authorId =
    Number.isFinite(parsedAuthorId) && parsedAuthorId > 0 ? parsedAuthorId : undefined;
  return {
    id: `${handle || "unknown"}-${index}`,
    authorId,
    author: {
      handle: handle ? `@${handle}` : "",
      name: handle || "Unknown",
      profileImage: account.profile_image_url,
      accountAge,
      influencer,
      isVerified: Boolean(account.is_verified),
    },
    followers: account.followers_count,
    smartFollowers: account.smart_followers_count,
    smartFollowersPercent,
    avgViews30d: avgViews30d || 0,
    totalTweets30d: 0, // Not available in this API
    tweets30d: 0, // Not available in this API
    tweets30dPercent: 0, // Not available in this API
    symbolsAllTime: 0, // Not available in this API
    mentioned: account.watchlist_authors_followed_count || 0,
    followingCompetitors: account.followed_watchlist_authors || [],
    followingCompetitorsWithImage: [], // Not provided by API, will use competitorImageMap in UI
    tags: account.tags || [],
    profession,
    location: account.account_based_in?.trim() || undefined,
  };
}

/**
 * Transform FanAccount API response to Fan type
 */
export function transformFanAccountToFan(
  account: FanAccount,
  index: number
): Fan {
  // Calculate account age
  const accountAge = calculateAccountAge(account.account_created_at);

  // Calculate smart followers percentage
  const smartFollowersPercent =
    account.followers_count > 0
      ? (account.smart_followers_count / account.followers_count) * 100
      : 0;

  // Determine if influencer based on smart followers percentage or tags
  const influencer = 
    smartFollowersPercent >= 10 || 
    (account.tags && (account.tags.includes("influencer") || account.tags.includes("venture_capital")));

  return {
    id: `${account.author_handle}-${index}`,
    author: {
      handle: `@${account.author_handle}`,
      name: account.author_handle,
      profileImage: account.profile_image_url,
      accountAge,
      influencer,
    },
    followers: account.followers_count,
    smartFollowers: account.smart_followers_count,
    smartFollowersPercent,
    avgViews30d: typeof account.average_views_30day === 'string' 
      ? parseFloat(account.average_views_30day) 
      : (account.average_views_30day || 0),
    totalMentionTweets: typeof account.total_mention_tweets === 'string'
      ? parseInt(account.total_mention_tweets)
      : (account.total_mention_tweets || 0),
    watchlistAuthorsMentionedCount: account.watchlist_authors_mentioned_count || 0,
    watchlistAuthorsMentioned: account.mentioned_watchlist_authors || [],
  };
}
