/**
 * Tool: analyzeTweets
 *
 * Pulls an account's tweets and converts them into actionable context for:
 * - reply drafting
 * - DM personalization
 * - style mimicry / content ideation
 * - lightweight account research
 *
 * Backend endpoints:
 *   GET /user/get-top-tweets?author_handle=...
 *   GET /user-info (optional, only to resolve the authenticated user's handle)
 */

import { tool } from "ai";
import { z } from "zod";
import { fetchBackend, fmt, round } from "./_utils";

type SortBy =
  | "view_count_desc"
  | "like_count_desc"
  | "retweet_count_desc"
  | "reply_count_desc"
  | "tweet_create_time_desc"
  | "tweet_create_time_asc";

interface Tweet {
  tweet_id: string;
  author_handle: string;
  body: string;
  tweet_create_time: string;
  view_count: number | null;
  like_count: number | null;
  quote_count: number | null;
  reply_count: number | null;
  retweet_count: number | null;
  profile_image_url?: string | null;
  sentiment?: number | null;
  tweet_category?: string | null;
}

interface TweetsPayload {
  result?: Tweet[];
  message?: string;
}

interface UserInfoPayload {
  handle?: string | null;
  x_handle?: string | null;
  username?: string | null;
  twitter_handle?: string | null;
}

const STOP_WORDS = new Set([
  "about",
  "after",
  "again",
  "also",
  "because",
  "before",
  "being",
  "below",
  "between",
  "could",
  "every",
  "from",
  "have",
  "into",
  "just",
  "more",
  "most",
  "only",
  "other",
  "over",
  "same",
  "some",
  "such",
  "than",
  "that",
  "their",
  "there",
  "these",
  "they",
  "this",
  "those",
  "through",
  "under",
  "very",
  "what",
  "when",
  "where",
  "which",
  "while",
  "with",
  "would",
  "your",
  "youre",
  "https",
  "http",
  "twitter",
  "tweet",
  "tweets",
  "reply",
  "thread",
  "threads",
  "today",
  "yesterday",
  "tomorrow",
  "still",
  "into",
  "than",
  "them",
  "then",
  "been",
  "were",
  "will",
  "dont",
  "doesnt",
  "cant",
  "im",
  "ive",
  "theyre",
  "thats",
  "heres",
  "lets",
  "much",
  "many",
  "make",
  "made",
  "want",
  "wants",
  "need",
  "needs",
  "using",
  "used",
  "take",
  "takes",
  "look",
  "looks",
  "really",
  "actually",
  "maybe",
  "likely",
  "across",
  "around",
  "wouldnt",
  "shouldnt",
]);

function normalizeHandle(value: string | null | undefined): string | null {
  const normalized = value?.trim().replace(/^@+/, "").toLowerCase() ?? "";
  return normalized || null;
}

function truncate(text: string, max = 180): string {
  const trimmed = text.trim().replace(/\s+/g, " ");
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 3)}...`;
}

function extractMatches(text: string, pattern: RegExp): string[] {
  return Array.from(text.matchAll(pattern))
    .map((match) => match[1]?.toLowerCase())
    .filter((value): value is string => Boolean(value));
}

function countOccurrences(values: string[]): Array<{ value: string; count: number }> {
  const counts = new Map<string, number>();

  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((left, right) => {
      if (right.count !== left.count) return right.count - left.count;
      return left.value.localeCompare(right.value);
    });
}

function toKeywordCounts(tweets: Tweet[]) {
  const keywords: string[] = [];

  for (const tweet of tweets) {
    const cleaned = tweet.body
      .toLowerCase()
      .replace(/https?:\/\/\S+/g, " ")
      .replace(/[@#$][a-z0-9_]+/gi, " ")
      .replace(/[^a-z0-9\s]/g, " ");

    const words = cleaned
      .split(/\s+/)
      .map((word) => word.trim())
      .filter(
        (word) =>
          word.length >= 4 &&
          !STOP_WORDS.has(word) &&
          !/^\d+$/.test(word)
      );

    keywords.push(...words);
  }

  return countOccurrences(keywords);
}

function describeVoiceProfile(tweets: Tweet[]) {
  if (tweets.length === 0) return [] as string[];

  const tweetCount = tweets.length;
  const withQuestions = tweets.filter((tweet) => tweet.body.includes("?")).length;
  const withLinks = tweets.filter((tweet) => /https?:\/\/\S+/i.test(tweet.body)).length;
  const withHashtags = tweets.filter((tweet) => /#[a-z0-9_]+/i.test(tweet.body)).length;
  const withCashtags = tweets.filter((tweet) => /\$([a-z][a-z0-9_]*)/i.test(tweet.body)).length;
  const withMentions = tweets.filter((tweet) => /@([a-z0-9_]{1,15})/i.test(tweet.body)).length;
  const numberedOrThreadLike = tweets.filter((tweet) =>
    /(^|\s)\d+\/|\bthread\b/i.test(tweet.body)
  ).length;
  const withExclamation = tweets.filter((tweet) => tweet.body.includes("!")).length;
  const avgLength =
    tweets.reduce((sum, tweet) => sum + tweet.body.trim().length, 0) / tweetCount;

  const notes: string[] = [];

  if (avgLength < 110) notes.push("Leans concise and punchy.");
  else if (avgLength > 220) notes.push("Often writes longer-form posts with more context.");
  else notes.push("Mixes concise posts with medium-length explanations.");

  if (withQuestions / tweetCount >= 0.25) {
    notes.push("Frequently invites discussion with questions or open loops.");
  }
  if (withLinks / tweetCount >= 0.2) {
    notes.push("Often shares links, receipts, or external references.");
  }
  if (withCashtags / tweetCount >= 0.2) {
    notes.push("Regularly talks in token, ticker, or market framing.");
  }
  if (withMentions / tweetCount >= 0.25) {
    notes.push("Frequently references other accounts or ongoing conversations.");
  }
  if (numberedOrThreadLike / tweetCount >= 0.15) {
    notes.push("Uses thread-style or structured sequencing in some posts.");
  }
  if (withExclamation / tweetCount >= 0.2) {
    notes.push("Uses emphatic phrasing rather than neutral narration.");
  }
  if (withHashtags / tweetCount >= 0.2) {
    notes.push("Occasionally leans on hashtags to anchor topics.");
  }

  return notes.slice(0, 5);
}

function formatTopicList(
  values: Array<{ value: string; count: number }>,
  prefix = ""
): string[] {
  return values.slice(0, 5).map(({ value, count }) => `${prefix}${value} (${count})`);
}

function buildReplyAngles(
  handle: string,
  topTopics: Array<{ value: string; count: number }>,
  hashtags: Array<{ value: string; count: number }>,
  cashtags: Array<{ value: string; count: number }>,
  tweets: Tweet[]
) {
  const angles: string[] = [];
  const topTopic = topTopics[0]?.value;
  const secondTopic = topTopics[1]?.value;
  const topHashtag = hashtags[0]?.value;
  const topCashtag = cashtags[0]?.value;
  const asksQuestions = tweets.some((tweet) => tweet.body.includes("?"));
  const highlyDiscussed = [...tweets].sort(
    (left, right) => (right.reply_count ?? 0) - (left.reply_count ?? 0)
  )[0];

  if (topTopic) {
    angles.push(
      `Lead with a specific point on ${topTopic} instead of generic praise when replying to @${handle}.`
    );
  }
  if (secondTopic) {
    angles.push(
      `Bring one concrete example, stat, or operator take that extends their ${secondTopic} discussion.`
    );
  }
  if (asksQuestions) {
    angles.push(
      "When they pose a question, answer it directly first, then add one useful nuance or example."
    );
  }
  if (topCashtag) {
    angles.push(
      `Tie replies back to ${topCashtag.toUpperCase()} or a related market implication when relevant.`
    );
  }
  if (topHashtag) {
    angles.push(
      `Use ${topHashtag} only when it genuinely sharpens the point; do not force hashtag-heavy replies.`
    );
  }
  if (highlyDiscussed?.body) {
    angles.push(
      `Their most discussion-driving post was "${truncate(highlyDiscussed.body, 100)}" - thoughtful counterpoints or examples are likely to land better than hype.`
    );
  }

  return [...new Set(angles)].slice(0, 5);
}

function buildDmAngles(
  handle: string,
  topTopics: Array<{ value: string; count: number }>,
  hashtags: Array<{ value: string; count: number }>,
  cashtags: Array<{ value: string; count: number }>,
  tweets: Tweet[]
) {
  const angles: string[] = [];
  const topTopic = topTopics[0]?.value;
  const secondTopic = topTopics[1]?.value;
  const topHashtag = hashtags[0]?.value;
  const topCashtag = cashtags[0]?.value;
  const sharesLinksOften =
    tweets.filter((tweet) => /https?:\/\/\S+/i.test(tweet.body)).length / Math.max(tweets.length, 1) >=
    0.2;
  const avgReplies =
    tweets.reduce((sum, tweet) => sum + (tweet.reply_count ?? 0), 0) /
    Math.max(tweets.length, 1);

  if (topTopic) {
    angles.push(
      `Open the DM with a real observation about their ${topTopic} posts so it feels researched, not templated.`
    );
  }
  if (secondTopic) {
    angles.push(
      `A good follow-up angle is how your idea, product, or intro connects to ${secondTopic}.`
    );
  }
  if (topCashtag) {
    angles.push(
      `If you mention markets or tokens, anchor it to ${topCashtag.toUpperCase()} or the adjacent narrative they already care about.`
    );
  }
  if (topHashtag) {
    angles.push(
      `Reference ${topHashtag} only as context; the DM should still read like a human note, not a public tweet.`
    );
  }
  if (sharesLinksOften) {
    angles.push(
      "They often share links and receipts, so a DM with one concrete asset, proof point, or resource should outperform vague networking copy."
    );
  }
  if (avgReplies >= 5) {
    angles.push(
      `Their posts already attract discussion, so keep the DM collaborative and insight-led instead of overly salesy.`
    );
  }
  angles.push(
    `Avoid opening with 'love your content' or generic compliments for @${handle}; lead with a sharp reason for reaching out.`
  );

  return [...new Set(angles)].slice(0, 5);
}

function buildContentOpportunities(
  topTopics: Array<{ value: string; count: number }>,
  cashtags: Array<{ value: string; count: number }>,
  tweets: Tweet[]
) {
  const ideas: string[] = [];
  const topTopic = topTopics[0]?.value;
  const secondTopic = topTopics[1]?.value;
  const topCashtag = cashtags[0]?.value;
  const mostViewed = [...tweets].sort(
    (left, right) => (right.view_count ?? 0) - (left.view_count ?? 0)
  )[0];

  if (topTopic) {
    ideas.push(`Write a post or reply that enters the ${topTopic} conversation with a stronger point of view.`);
  }
  if (secondTopic) {
    ideas.push(`Use ${secondTopic} as a secondary angle for a follow-up tweet, DM, or comment thread.`);
  }
  if (topCashtag) {
    ideas.push(`If you want to match their lane, build one angle around ${topCashtag.toUpperCase()} without copying their phrasing.`);
  }
  if (mostViewed?.body) {
    ideas.push(
      `Their highest-view post used this angle: "${truncate(mostViewed.body, 110)}" - borrow the structure, not the wording.`
    );
  }

  return [...new Set(ideas)].slice(0, 5);
}

async function resolveRequestedHandle(
  authHeader: string | null,
  explicitHandle?: string | undefined
) {
  const normalizedExplicit = normalizeHandle(explicitHandle);
  if (normalizedExplicit) {
    return { ok: true as const, handle: normalizedExplicit };
  }

  if (!authHeader) {
    return {
      ok: false as const,
      error:
        "Provide a handle to analyze, or authenticate first so I can infer your own X account.",
    };
  }

  const userInfoRes = await fetchBackend<UserInfoPayload>({
    path: "/user-info",
    authHeader,
  });

  if (!userInfoRes.ok) {
    return {
      ok: false as const,
      error: `Couldn't resolve the account handle: ${userInfoRes.error}`,
    };
  }

  const resolvedHandle =
    normalizeHandle(userInfoRes.data.handle) ??
    normalizeHandle(userInfoRes.data.x_handle) ??
    normalizeHandle(userInfoRes.data.username) ??
    normalizeHandle(userInfoRes.data.twitter_handle);

  if (!resolvedHandle) {
    return {
      ok: false as const,
      error:
        "Couldn't determine the X handle for this request. Pass the handle explicitly.",
    };
  }

  return { ok: true as const, handle: resolvedHandle };
}

export function createAnalyzeTweetsTool(authHeader: string | null) {
  return tool({
    description:
      "Analyze an account's tweets and convert them into usable context for reply drafting, DM personalization, style mimicry, and account research. " +
      "By default this inspects the latest tweets, but it can also sort by views, likes, reposts, or replies when the user wants higher-engagement samples. " +
      "Use this when the user asks what someone talks about, what angle to reply with, how to DM them more intelligently, how to write in a similar lane, or wants insight from an account's tweets rather than just raw metrics.",
    inputSchema: z.object({
      handle: z
        .string()
        .optional()
        .describe(
          "X/Twitter handle to analyze (without @). Omit to use the authenticated user's own account."
        ),
      interval: z
        .enum(["1day", "7day", "30day"])
        .default("30day")
        .describe("Time window to inspect for tweets."),
      sortBy: z
        .enum([
          "view_count_desc",
          "like_count_desc",
          "retweet_count_desc",
          "reply_count_desc",
          "tweet_create_time_desc",
          "tweet_create_time_asc",
        ] satisfies SortBy[])
        .default("tweet_create_time_desc")
        .describe("How to rank the tweets before analysis. Defaults to latest-first."),
      limit: z
        .number()
        .int()
        .min(1)
        .max(30)
        .default(10)
        .describe("Number of tweets to analyze (1-30)."),
      goal: z
        .enum(["general", "reply", "dm", "style", "research"])
        .default("general")
        .describe("Primary lens for the analysis."),
      reason: z
        .string()
        .optional()
        .describe("Optional note about why this analysis was requested."),
    }),
    execute: async ({ handle, interval, sortBy, limit, goal, reason }) => {
      const resolvedInterval = interval ?? "30day";
      const resolvedSortBy = sortBy ?? "tweet_create_time_desc";
      const resolvedLimit = Math.min(Math.max(limit ?? 10, 1), 30);
      const resolvedGoal = goal ?? "general";

      const resolvedHandle = await resolveRequestedHandle(authHeader, handle);
      if (!resolvedHandle.ok) {
        return {
          success: false,
          error: resolvedHandle.error,
        };
      }

      const res = await fetchBackend<TweetsPayload>({
        path: "/user/get-top-tweets",
        authHeader,
        params: {
          author_handle: resolvedHandle.handle,
          interval: resolvedInterval,
          sort_by: resolvedSortBy,
          limit: resolvedLimit,
        },
      });

      if (!res.ok) {
        return {
          success: false,
          error: `Failed to fetch tweets: ${res.error}`,
        };
      }

      const tweets = Array.isArray(res.data?.result) ? res.data.result : [];

      if (tweets.length === 0) {
        return {
          success: true,
          handle: resolvedHandle.handle,
          interval: resolvedInterval,
          sortBy: resolvedSortBy,
          goal: resolvedGoal,
          summary: `No tweets were returned for @${resolvedHandle.handle} in the selected ${resolvedInterval} window.`,
          tweets: [],
        };
      }

      const avgViews = round(
        tweets.reduce((sum, tweet) => sum + (tweet.view_count ?? 0), 0) / tweets.length
      );
      const avgLikes = round(
        tweets.reduce((sum, tweet) => sum + (tweet.like_count ?? 0), 0) / tweets.length
      );
      const avgReplies = round(
        tweets.reduce((sum, tweet) => sum + (tweet.reply_count ?? 0), 0) / tweets.length
      );
      const avgRetweets = round(
        tweets.reduce((sum, tweet) => sum + (tweet.retweet_count ?? 0), 0) / tweets.length
      );

      const hashtags = countOccurrences(
        tweets.flatMap((tweet) => extractMatches(tweet.body, /#([a-z0-9_]+)/gi))
      );
      const cashtags = countOccurrences(
        tweets.flatMap((tweet) => extractMatches(tweet.body, /\$([a-z][a-z0-9_]*)/gi))
      );
      const topics = toKeywordCounts(tweets);

      const questionTweets = tweets.filter((tweet) => tweet.body.includes("?")).length;
      const linkTweets = tweets.filter((tweet) => /https?:\/\/\S+/i.test(tweet.body)).length;
      const mentionTweets = tweets.filter((tweet) => /@([a-z0-9_]{1,15})/i.test(tweet.body)).length;
      const avgLength = round(
        tweets.reduce((sum, tweet) => sum + tweet.body.trim().length, 0) / tweets.length
      );

      const goalSummaryMap: Record<typeof resolvedGoal, string> = {
        general: "useful for understanding the account's public themes and voice",
        reply: "useful for writing smarter replies to this account",
        dm: "useful for personalizing DMs to this account",
        style: "useful for matching the account's lane without copying phrasing",
        research: "useful for lightweight account research before outreach or collaboration",
      };

      return {
        success: true,
        handle: resolvedHandle.handle,
        interval: resolvedInterval,
        sortBy: resolvedSortBy,
        goal: resolvedGoal,
        ...(reason ? { reason } : {}),
        summary:
          `Analyzed ${tweets.length} tweets for @${resolvedHandle.handle} from the last ${resolvedInterval}. ` +
          `Average engagement across the sample was ${fmt(avgViews)} views, ${fmt(avgLikes)} likes, ${fmt(avgReplies)} replies, and ${fmt(avgRetweets)} reposts. ` +
          `This snapshot is ${goalSummaryMap[resolvedGoal]}.`,
        analysis:
          `Across the selected tweets, @${resolvedHandle.handle} is currently centered around ${formatTopicList(topics).slice(0, 3).join(", ") || "a mixed set of topics"}. ` +
          `The tweet sample suggests a voice that is ${describeVoiceProfile(tweets).join(" ") || "not yet distinctive from this sample alone."}`,
        metrics: {
          tweetsAnalyzed: tweets.length,
          avgViews,
          avgLikes,
          avgReplies,
          avgRetweets,
        },
        contentProfile: {
          avgLength,
          questionTweetPct: round((questionTweets / tweets.length) * 100),
          linkTweetPct: round((linkTweets / tweets.length) * 100),
          mentionTweetPct: round((mentionTweets / tweets.length) * 100),
        },
        voiceProfile: describeVoiceProfile(tweets),
        dominantTopics: formatTopicList(topics),
        dominantCashtags: formatTopicList(cashtags, "$"),
        dominantHashtags: formatTopicList(hashtags, "#"),
        replyAngles: buildReplyAngles(
          resolvedHandle.handle,
          topics,
          hashtags,
          cashtags,
          tweets
        ),
        dmAngles: buildDmAngles(
          resolvedHandle.handle,
          topics,
          hashtags,
          cashtags,
          tweets
        ),
        contentOpportunities: buildContentOpportunities(topics, cashtags, tweets),
        tweets: tweets.slice(0, 5).map((tweet) => ({
          tweetId: tweet.tweet_id,
          postedAt: tweet.tweet_create_time,
          text: truncate(tweet.body),
          views: tweet.view_count ?? 0,
          likes: tweet.like_count ?? 0,
          replies: tweet.reply_count ?? 0,
          retweets: tweet.retweet_count ?? 0,
        })),
        hint:
          "Use this analysis as context for generateContent, reply drafting, or DM strategy. " +
          "Reference a specific topic or angle from the account's tweets instead of writing generic outreach.",
      };
    },
  });
}

export const createAnalyzeTopTweetsTool = createAnalyzeTweetsTool;
