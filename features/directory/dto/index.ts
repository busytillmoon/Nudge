import type { DirectoryProfileAPI, DirectoryProfile, TweetsDistribution, FollowersDistribution } from "../types";

/**
 * Transform API DirectoryProfile to UI DirectoryProfile
 */
export function transformDirectoryProfile(
  profile: DirectoryProfileAPI,
  index: number
): DirectoryProfile {
  // Calculate smart followers percentage
  const smartFollowersPercent =
    profile.followers_count > 0
      ? (profile.smart_followers_count / profile.followers_count) * 100
      : 0;

  // Parse average views
  const avgViews7d = profile.tweets_distribution?.average_views_7day
    ? parseFloat(profile.tweets_distribution.average_views_7day)
    : 0;
  const avgViews30d = profile.tweets_distribution?.average_views_30day
    ? parseFloat(profile.tweets_distribution.average_views_30day)
    : 0;

  return {
    id: `${profile.author_handle}-${index}`,
    handle: `@${profile.author_handle}`,
    name: profile.twitter_name || profile.author_handle,
    authorId: profile.author_id,
    profileImage: profile.profile_image_url || undefined,
    bio: profile.bio || profile.twitter_bio || undefined,
    profession: profile.primary_profession || profile.profession || "Unknown",
    entityType: profile.entity_type,
    qualityScore: profile.quality_score || 0,
    followers: profile.followers_count || 0,
    smartFollowers: profile.smart_followers_count || 0,
    smartFollowersPercent,
    avgViews7d,
    avgViews30d,
    totalTweets30d: profile.tweets_distribution?.total_tweets_30day || 0,
    totalEngagements30d: profile.total_engagements_30day || 0,
    tags: profile.tags || [],
    sectorFocus: profile.sector_focus || [],
    ecosystems: profile.ecosystems || [],
    project: profile.project || [],
    signalStrength: profile.signal_strength || undefined,
    // twitterBio: profile.twitter_bio || undefined,
    linkedinHandle: profile.linkedin_handle || undefined,
    telegramHandle: profile.telegram_handle || undefined,
    lumaEventsCount: profile.luma_events_count || 0,
    // Additional fields
    associatedProjects: profile.associated_projects || [],
    contributorTo: profile.contributor_to || [],
    currentCompany: profile.current_company || undefined,
    currentRoleTitle: profile.current_role_title || undefined,
    department: profile.department || undefined,
    followingsCount: profile.followings_count || undefined,
    influencersCount: profile.influencers_count || 0,
    instagramHandle: profile.instagram_handle || undefined,
    lumaBioShort: profile.luma_bio_short || undefined,
    lumaGuestId: profile.luma_guest_id || undefined,
    lumaNumTicketsRegistered: profile.luma_num_tickets_registered || 0,
    lumaUsername: profile.luma_username || undefined,
    narrative: profile.narrative || [],
    pastCompanies: profile.past_companies || [],
    primaryProfession: profile.primary_profession || undefined,
    secondaryProfessions: profile.secondary_professions || [],
    technicalSkills: profile.technical_skills || [],
    tiktokHandle: profile.tiktok_handle || undefined,
    urlInTwitterBio: profile.url_in_twitter_bio || undefined,
    websites: profile.websites || undefined,
    youtubeHandle: profile.youtube_handle || undefined,
    tweetsDistribution: profile.tweets_distribution || {} as TweetsDistribution,
    followersDistribution: profile.followers_distribution || {} as FollowersDistribution,
    traderAssetSummary: profile.trader_asset_summary ?? undefined,
  };
}

/**
 * Transform array of API profiles to UI profiles
 */
export function transformDirectoryProfiles(
  profiles: DirectoryProfileAPI[]
): DirectoryProfile[] {
  return profiles.map((profile, index) => transformDirectoryProfile(profile, index));
}

/**
 * Filter profiles by profession
 */
export function filterByProfession(
  profiles: DirectoryProfile[],
  profession: string
): DirectoryProfile[] {
  return profiles.filter(
    (p) => p.profession.toLowerCase().includes(profession.toLowerCase())
  );
}

/**
 * Filter profiles by entity type
 */
export function filterByEntityType(
  profiles: DirectoryProfile[],
  entityType: "person" | "organization"
): DirectoryProfile[] {
  return profiles.filter((p) => p.entityType === entityType);
}

/**
 * Filter profiles by tags
 */
export function filterByTags(
  profiles: DirectoryProfile[],
  tags: string[]
): DirectoryProfile[] {
  if (tags.length === 0) return profiles;
  return profiles.filter((p) =>
    tags.some((tag) => p.tags.includes(tag.toLowerCase()))
  );
}

/**
 * Search profiles by name or handle
 */
export function searchProfiles(
  profiles: DirectoryProfile[],
  searchTerm: string
): DirectoryProfile[] {
  if (!searchTerm) return profiles;
  const term = searchTerm.toLowerCase();
  return profiles.filter(
    (p) =>
      p.name.toLowerCase().includes(term) ||
      p.handle.toLowerCase().includes(term) ||
      p.profession.toLowerCase().includes(term)
  );
}
