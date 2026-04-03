"use client";

import { QuestDetails } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceDot,
  Legend,
  Label,
} from "recharts";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { useEffect, useState, useMemo } from "react";
import {
  Loader2,
  TrendingUp,
  Users,
  UserCheck,
  MessageSquare,
  Info,
} from "@/components/icons";
import {
  Tooltip as UITooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip";
import {
  isRetweetReplyQuoteTask,
  isTweetTask,
  renderTaskType,
} from "@/features/task/helpers";
import { TTask } from "@/features/task/domain";
import {
  accountMetricQuery,
  topTweetsQuery,
  tweetMetricQuery,
} from "@/features/task/api";

interface CampaignPerformanceTabProps {
  quest: QuestDetails;
  questId: string;
}

interface TimelineDataPoint {
  collection_timestamp: string;
  followers_count: number;
  smart_followers_count: number;
  followings_count?: number;
  engagement_score?: number;
}

interface AccountMetrics {
  baseline?: {
    followers_count: number;
    smart_followers_count: number;
    collection_timestamp: string;
  };
  current?: {
    followers_count: number;
    smart_followers_count: number;
    collection_timestamp: string;
  };
  timeline: TimelineDataPoint[];
}

interface TweetTimelineDataPoint {
  collection_timestamp: string;
  view_count: number;
  like_count: number;
  retweet_count: number;
  reply_count: number;
  quote_count: number;
}

interface TweetMetrics {
  task_id: string;
  task_type: string;
  quest_id: string;
  tweet_id: string;
  baseline?: {
    view_count: number;
    like_count: number;
    retweet_count: number;
    reply_count: number;
    quote_count: number;
    collection_timestamp: string;
  };
  current?: {
    view_count: number;
    like_count: number;
    retweet_count: number;
    reply_count: number;
    quote_count: number;
    collection_timestamp: string;
  };
  timeline: TweetTimelineDataPoint[];
}

// REFACTOR: move to correct folder
export interface TaskMetrics {
  task_id: string;
  task_type: string;
  account_handle?: string;
  account_metrics?: AccountMetrics;
}

interface TweetTaskMetrics {
  task_id: string;
  task_type: string;
  tweet_id?: string;
  tweet_metrics?: TweetMetrics;
}

interface CreationAggregates {
  task_id: string;
  task_type: string;
  quest_id: string;
  total_tweets_created: number;
  total_views: number;
  total_likes: number;
  total_retweets: number;
  total_replies: number;
  total_quotes: number;
  total_engagements: number;
  avg_views_per_tweet: number;
  avg_likes_per_tweet: number;
  avg_retweets_per_tweet: number;
  avg_replies_per_tweet: number;
  avg_quotes_per_tweet: number;
  avg_engagements_per_tweet: number;
  engagement_rate: number;
  unique_engagement_users: number;
  smart_engagement_users: number;
  expected_avg_views: number;
  actual_avg_views: number;
}

interface TweetCreationMetrics {
  task_id: string;
  task_type: string;
  quest_id: string;
  is_creation_task: boolean;
  creation_aggregates?: CreationAggregates;
}

interface TopTweet {
  tweet_id: string;
  views: number;
  likes: number;
  retweets: number;
  replies: number;
  quotes: number;
  created_at: string;
  total_engagements: number;
  engagement_rate: number;
  body?: string;
  text?: string;
  tweet_text?: string;
}

// REFACTOR: move
export interface TopTweetsResponse {
  task_id: string;
  task_type: string;
  quest_id: string;
  total_tweets: number;
  returned: number;
  offset: number;
  limit: number;
  filters_applied: {
    sort?: string;
    views_gte?: number;
    views_lte?: number;
    likes_gte?: number;
    likes_lte?: number;
  };
  top_tweets: TopTweet[];
}

export default function CampaignPerformanceTab({
  quest,
  questId,
}: CampaignPerformanceTabProps) {
  const [loading, setLoading] = useState(true);
  const [loadingFollowersChart, setLoadingFollowersChart] = useState(false);
  const [loadingTweetChart, setLoadingTweetChart] = useState(false);
  const [loadingTweetDashboard, setLoadingTweetDashboard] = useState(false);
  const [taskMetrics, setTaskMetrics] = useState<TaskMetrics[]>([]);
  const [tweetTaskMetrics, setTweetTaskMetrics] = useState<TweetTaskMetrics[]>(
    [],
  );
  const [tweetCreationMetrics, setTweetCreationMetrics] = useState<
    TweetCreationMetrics[]
  >([]);
  const [error, setError] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [selectedTweetTaskId, setSelectedTweetTaskId] = useState<string | null>(
    null,
  );
  const [selectedTweetCreationTaskId, setSelectedTweetCreationTaskId] =
    useState<string | null>(null);
  const [visibleMetrics, setVisibleMetrics] = useState<string[]>(["views"]);
  const [showMetricsDropdown, setShowMetricsDropdown] = useState(false);
  const [topTweetsData, setTopTweetsData] = useState<TopTweetsResponse | null>(
    null,
  );
  const [loadingTopTweets, setLoadingTopTweets] = useState(false);
  const [selectedTopTweetsTaskId, setSelectedTopTweetsTaskId] = useState<
    string | null
  >(null);

  // Check if this is a followers-based campaign
  const isFollowersCampaign = useMemo(() => {
    return quest.tasks?.some(
      (task) => task.task_type === "follow" && task.task_follow_handle,
    );
  }, [quest.tasks]);

  // Get follow tasks
  const followTasks = useMemo(() => {
    return (
      quest.tasks?.filter(
        (task) => task.task_type === "follow" && task.task_follow_handle,
      ) || []
    );
  }, [quest.tasks]);

  // Get tweet tasks (retweet, reply, quote_tweet)
  const tweetTasks = useMemo(() => {
    return (
      quest.tasks?.filter((task) => isRetweetReplyQuoteTask(task as TTask)) ||
      []
    );
  }, [quest.tasks]);

  // Get tweet creation tasks (task_type === "tweet")
  const tweetCreationTasks = useMemo(() => {
    return quest.tasks?.filter((task) => isTweetTask(task as TTask)) || [];
  }, [quest.tasks]);

  // Get tasks that support top tweets (tweet and reply tasks)
  const topTweetsTasks = useMemo(() => {
    return (
      quest.tasks?.filter(
        (task) => task.task_type === "tweet" || task.task_type === "reply",
      ) || []
    );
  }, [quest.tasks]);

  // Check if this campaign has tasks that support top tweets
  const hasTopTweetsTasks = topTweetsTasks.length > 0;

  // Check if this is a tweet-based campaign
  const isTweetCampaign = tweetTasks.length > 0;

  // Check if this is a tweet creation campaign
  const isTweetCreationCampaign = tweetCreationTasks.length > 0;

  // Fetch follow task metrics
  useEffect(() => {
    if (!isFollowersCampaign || followTasks.length === 0) {
      return;
    }

    const fetchMetrics = async () => {
      try {
        setLoadingFollowersChart(true);
        const token = await getClerkToken();
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (token) headers["Authorization"] = `Bearer ${token}`;

        // Fetch account timeline for each follow task
        const metricsPromises = followTasks.map((task) =>
          accountMetricQuery(task as TTask),
        );

        const results = await Promise.all(metricsPromises);
        setTaskMetrics(results);
        const firstWithMetrics = results.find(
          (r) =>
            r.account_metrics?.timeline &&
            r.account_metrics.timeline.length > 0,
        );
        const fallback = results[0];
        const initialId =
          firstWithMetrics?.task_id ?? fallback?.task_id ?? null;
        setSelectedTaskId(initialId ? String(initialId) : null);
      } catch (err) {
        console.error("Error fetching follow task metrics:", err);
      } finally {
        setLoadingFollowersChart(false);
      }
    };

    fetchMetrics();
  }, [isFollowersCampaign, followTasks, questId]);

  // Fetch tweet task metrics
  useEffect(() => {
    if (!isTweetCampaign || tweetTasks.length === 0) {
      return;
    }

    const fetchTweetMetrics = async () => {
      try {
        setLoadingTweetChart(true);
        const token = await getClerkToken();
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (token) headers["Authorization"] = `Bearer ${token}`;

        // Fetch tweet timeline for each tweet task
        const metricsPromises = tweetTasks.map((task) =>
          tweetMetricQuery(task as TTask),
        );

        const results = await Promise.all(metricsPromises);
        setTweetTaskMetrics(results);
        const firstWithMetrics = results.find(
          (r) =>
            r.tweet_metrics?.timeline && r.tweet_metrics.timeline.length > 0,
        );
        const fallback = results[0];
        const initialId =
          firstWithMetrics?.task_id ?? fallback?.task_id ?? null;
        setSelectedTweetTaskId(initialId ? String(initialId) : null);
      } catch (err) {
        console.error("Error fetching tweet task metrics:", err);
      } finally {
        setLoadingTweetChart(false);
      }
    };

    fetchTweetMetrics();
  }, [isTweetCampaign, tweetTasks, questId]);

  // Fetch tweet creation task metrics
  useEffect(() => {
    if (!isTweetCreationCampaign || tweetCreationTasks.length === 0) {
      return;
    }

    const fetchTweetCreationMetrics = async () => {
      try {
        setLoadingTweetDashboard(true);
        const token = await getClerkToken();
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (token) headers["Authorization"] = `Bearer ${token}`;

        // Fetch metrics for each tweet creation task
        const metricsPromises = tweetCreationTasks.map(async (task) => {
          try {
            const response = await fetch(`/api/tasks/${task.task_id}/metrics`, {
              headers,
            });

            if (!response.ok) {
              // Handle 404 gracefully - metrics might not be available yet
              if (response.status === 404) {
                console.warn(
                  `Metrics not available for tweet creation task ${task.task_id} (404)`,
                );
                return {
                  task_id: task.task_id,
                  task_type: task.task_type,
                  quest_id: questId,
                  is_creation_task: true,
                  creation_aggregates: null,
                };
              }
              throw new Error(`HTTP ${response.status}`);
            }

            const data = await response.json();
            return {
              task_id: task.task_id,
              task_type: task.task_type,
              quest_id: questId,
              is_creation_task: data.data?.is_creation_task || true,
              creation_aggregates: data.data?.creation_aggregates || null,
            };
          } catch (err) {
            console.error(
              `Error fetching metrics for tweet creation task ${task.task_id}:`,
              err,
            );
            return {
              task_id: task.task_id,
              task_type: task.task_type,
              quest_id: questId,
              is_creation_task: true,
              creation_aggregates: null,
            };
          }
        });

        const results = await Promise.all(metricsPromises);
        setTweetCreationMetrics(results);
        const firstWithMetrics = results.find(
          (r) => r.creation_aggregates !== null,
        );
        const fallback = results[0];
        const initialId =
          firstWithMetrics?.task_id ?? fallback?.task_id ?? null;
        setSelectedTweetCreationTaskId(initialId ? String(initialId) : null);
      } catch (err) {
        console.error("Error fetching tweet creation task metrics:", err);
      } finally {
        setLoadingTweetDashboard(false);
      }
    };

    fetchTweetCreationMetrics();
  }, [isTweetCreationCampaign, tweetCreationTasks, questId]);

  // Fetch top tweets for tweet and reply tasks
  useEffect(() => {
    if (!hasTopTweetsTasks || topTweetsTasks.length === 0) {
      return;
    }

    // Set initial selected task if not set
    if (!selectedTopTweetsTaskId && topTweetsTasks.length > 0) {
      setSelectedTopTweetsTaskId(String(topTweetsTasks[0].task_id));
    }
  }, [hasTopTweetsTasks, topTweetsTasks, selectedTopTweetsTaskId]);

  // Fetch top tweets when task is selected
  useEffect(() => {
    if (!selectedTopTweetsTaskId) {
      return;
    }

    const fetchTopTweets = async () => {
      setLoadingTopTweets(true);
      const data = await topTweetsQuery(selectedTopTweetsTaskId);
      setTopTweetsData(data);
      setLoadingTopTweets(false);
    };

    fetchTopTweets();
  }, [selectedTopTweetsTaskId]);

  // Ensure selected tweet creation task id stays in sync with available metrics
  useEffect(() => {
    if (!selectedTweetCreationTaskId && tweetCreationMetrics.length > 0) {
      const firstWithMetrics = tweetCreationMetrics.find(
        (r) => r.creation_aggregates !== null,
      );
      const fallback = tweetCreationMetrics[0];
      const initialId = firstWithMetrics?.task_id ?? fallback?.task_id ?? null;
      setSelectedTweetCreationTaskId(initialId ? String(initialId) : null);
    } else if (
      selectedTweetCreationTaskId &&
      !tweetCreationMetrics.some(
        (t) => String(t.task_id) === selectedTweetCreationTaskId,
      )
    ) {
      const firstWithMetrics = tweetCreationMetrics.find(
        (r) => r.creation_aggregates !== null,
      );
      const fallback = tweetCreationMetrics[0];
      const initialId = firstWithMetrics?.task_id ?? fallback?.task_id ?? null;
      setSelectedTweetCreationTaskId(initialId ? String(initialId) : null);
    }
  }, [selectedTweetCreationTaskId, tweetCreationMetrics]);

  // Combined loading state
  useEffect(() => {
    if (
      !isFollowersCampaign &&
      !isTweetCampaign &&
      !isTweetCreationCampaign &&
      !hasTopTweetsTasks
    ) {
      setLoading(false);
      return;
    }

    // Set loading to false after a short delay to allow all effects to complete
    const timer = setTimeout(() => {
      setLoading(false);
    }, 100);

    return () => clearTimeout(timer);
  }, [
    isFollowersCampaign,
    isTweetCampaign,
    isTweetCreationCampaign,
    hasTopTweetsTasks,
    taskMetrics,
    tweetTaskMetrics,
    tweetCreationMetrics,
  ]);

  // Ensure selected task id stays in sync with available metrics
  useEffect(() => {
    if (!selectedTaskId && taskMetrics.length > 0) {
      const firstWithMetrics = taskMetrics.find(
        (r) =>
          r.account_metrics?.timeline && r.account_metrics.timeline.length > 0,
      );
      const fallback = taskMetrics[0];
      const initialId = firstWithMetrics?.task_id ?? fallback?.task_id ?? null;
      setSelectedTaskId(initialId ? String(initialId) : null);
    } else if (
      selectedTaskId &&
      !taskMetrics.some((t) => String(t.task_id) === selectedTaskId)
    ) {
      const firstWithMetrics = taskMetrics.find(
        (r) =>
          r.account_metrics?.timeline && r.account_metrics.timeline.length > 0,
      );
      const fallback = taskMetrics[0];
      const initialId = firstWithMetrics?.task_id ?? fallback?.task_id ?? null;
      setSelectedTaskId(initialId ? String(initialId) : null);
    }
  }, [selectedTaskId, taskMetrics]);

  // Ensure selected tweet task id stays in sync with available metrics
  useEffect(() => {
    if (!selectedTweetTaskId && tweetTaskMetrics.length > 0) {
      const firstWithMetrics = tweetTaskMetrics.find(
        (r) => r.tweet_metrics?.timeline && r.tweet_metrics.timeline.length > 0,
      );
      const fallback = tweetTaskMetrics[0];
      const initialId = firstWithMetrics?.task_id ?? fallback?.task_id ?? null;
      setSelectedTweetTaskId(initialId ? String(initialId) : null);
    } else if (
      selectedTweetTaskId &&
      !tweetTaskMetrics.some((t) => String(t.task_id) === selectedTweetTaskId)
    ) {
      const firstWithMetrics = tweetTaskMetrics.find(
        (r) => r.tweet_metrics?.timeline && r.tweet_metrics.timeline.length > 0,
      );
      const fallback = tweetTaskMetrics[0];
      const initialId = firstWithMetrics?.task_id ?? fallback?.task_id ?? null;
      setSelectedTweetTaskId(initialId ? String(initialId) : null);
    }
  }, [selectedTweetTaskId, tweetTaskMetrics]);

  const availableAccounts = useMemo(() => {
    return taskMetrics
      .filter(
        (t) =>
          t.account_metrics?.timeline && t.account_metrics.timeline.length > 0,
      )
      .map((t) => ({
        taskId: String(t.task_id),
        handle: t.account_handle,
      }));
  }, [taskMetrics]);

  const selectedAccountHandle = useMemo(() => {
    if (!selectedTaskId) return null;
    const match = availableAccounts.find((a) => a.taskId === selectedTaskId);
    if (match?.handle) return match.handle;
    if (availableAccounts[0]?.handle) return availableAccounts[0].handle;
    return null;
  }, [availableAccounts, selectedTaskId]);

  const selectedTaskMetrics = useMemo(() => {
    if (!selectedTaskId) return null;
    const match = taskMetrics.find((t) => String(t.task_id) === selectedTaskId);
    if (match?.account_metrics?.timeline?.length) {
      return match.account_metrics;
    }
    const firstWithMetrics = taskMetrics.find(
      (t) =>
        t.account_metrics?.timeline && t.account_metrics.timeline.length > 0,
    );
    return firstWithMetrics?.account_metrics || null;
  }, [selectedTaskId, taskMetrics]);

  // Tweet metrics logic
  const availableTweetTasks = useMemo(() => {
    return tweetTaskMetrics
      .filter(
        (t) => t.tweet_metrics?.timeline && t.tweet_metrics.timeline.length > 0,
      )
      .map((t) => ({
        taskId: String(t.task_id),
        tweetId: t.tweet_id,
        taskType: t.task_type,
      }));
  }, [tweetTaskMetrics]);

  const selectedTweetTaskMetrics = useMemo(() => {
    if (!selectedTweetTaskId) return null;
    const match = tweetTaskMetrics.find(
      (t) => String(t.task_id) === selectedTweetTaskId,
    );
    if (match?.tweet_metrics?.timeline?.length) {
      return match.tweet_metrics;
    }
    const firstWithMetrics = tweetTaskMetrics.find(
      (t) => t.tweet_metrics?.timeline && t.tweet_metrics.timeline.length > 0,
    );
    return firstWithMetrics?.tweet_metrics || null;
  }, [selectedTweetTaskId, tweetTaskMetrics]);

  // Tweet creation metrics logic
  const availableTweetCreationTasks = useMemo(() => {
    return tweetCreationMetrics
      .filter((t) => t.creation_aggregates !== null)
      .map((t) => {
        const task = tweetCreationTasks.find(
          (task) => String(task.task_id) === String(t.task_id),
        );
        return {
          taskId: String(t.task_id),
          taskDescription: task?.task_description,
          taskCount: task?.task_count,
          index: tweetCreationTasks.findIndex(
            (task) => String(task.task_id) === String(t.task_id),
          ),
        };
      });
  }, [tweetCreationMetrics, tweetCreationTasks]);

  const selectedTweetCreationMetrics = useMemo(() => {
    if (!selectedTweetCreationTaskId) return null;
    const match = tweetCreationMetrics.find(
      (t) => String(t.task_id) === selectedTweetCreationTaskId,
    );
    if (match?.creation_aggregates) {
      return match.creation_aggregates;
    }
    const firstWithMetrics = tweetCreationMetrics.find(
      (t) => t.creation_aggregates !== null,
    );
    return firstWithMetrics?.creation_aggregates || null;
  }, [selectedTweetCreationTaskId, tweetCreationMetrics]);

  // Prepare tweet chart data
  const tweetChartData = useMemo(() => {
    if (!selectedTweetTaskMetrics || !selectedTweetTaskMetrics.timeline)
      return [];

    const startDate = quest.start_date
      ? new Date(quest.start_date).getTime()
      : null;
    const endDate = quest.end_date ? new Date(quest.end_date).getTime() : null;

    return selectedTweetTaskMetrics.timeline.map((point) => {
      const timestamp = new Date(point.collection_timestamp).getTime();
      const dateObj = new Date(point.collection_timestamp);
      return {
        date: dateObj.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        dateObj,
        timestamp,
        views: point.view_count || 0,
        likes: point.like_count || 0,
        retweets: point.retweet_count || 0,
        replies: point.reply_count || 0,
        quotes: point.quote_count || 0,
        isCampaignStart:
          startDate && Math.abs(timestamp - startDate) < 24 * 60 * 60 * 1000,
        isCampaignEnd:
          endDate && Math.abs(timestamp - endDate) < 24 * 60 * 60 * 1000,
      };
    });
  }, [selectedTweetTaskMetrics, quest.start_date, quest.end_date]);

  // Calculate tweet campaign metrics
  const tweetCampaignMetrics = useMemo(() => {
    if (tweetChartData.length === 0 || !quest.start_date || !quest.end_date)
      return null;

    const startDate = new Date(quest.start_date).getTime();
    const endDate = new Date(quest.end_date).getTime();

    let startDataPoint: (typeof tweetChartData)[0] | null = null;
    let endDataPoint: (typeof tweetChartData)[0] | null = null;
    let minStartDiff = Infinity;
    let minEndDiff = Infinity;

    tweetChartData.forEach((point) => {
      const startDiff = Math.abs(point.timestamp - startDate);
      if (startDiff < minStartDiff) {
        minStartDiff = startDiff;
        startDataPoint = point;
      }
    });

    tweetChartData.forEach((point) => {
      const endDiff = Math.abs(point.timestamp - endDate);
      if (endDiff < minEndDiff) {
        minEndDiff = endDiff;
        endDataPoint = point;
      }
    });

    if (!startDataPoint) startDataPoint = tweetChartData[0];
    if (!endDataPoint) endDataPoint = tweetChartData[tweetChartData.length - 1];

    if (!startDataPoint || !endDataPoint) return null;

    const finalStartDataPoint = startDataPoint;
    const finalEndDataPoint = endDataPoint;

    // Find the indices in tweetChartData for reference lines
    const startIndex = tweetChartData.findIndex(
      (d) => d.timestamp === finalStartDataPoint.timestamp,
    );
    const endIndex = tweetChartData.findIndex(
      (d) => d.timestamp === finalEndDataPoint.timestamp,
    );

    // Calculate if dates are close together
    const timeDiff = Math.abs(
      finalEndDataPoint.timestamp - finalStartDataPoint.timestamp,
    );
    const totalTimeRange =
      tweetChartData[tweetChartData.length - 1].timestamp -
      tweetChartData[0].timestamp;
    const dateProximityRatio = timeDiff / totalTimeRange;
    const areDatesClose = dateProximityRatio < 0.15; // Less than 15% of chart width apart
    const areDatesVeryClose = dateProximityRatio < 0.05; // Less than 5% - stack vertically

    // Check if end date is near the end of the chart (within last 10% of data)
    const endDatePositionRatio =
      (finalEndDataPoint.timestamp - tweetChartData[0].timestamp) /
      totalTimeRange;
    const isEndDateNearEdge = endDatePositionRatio > 0.9; // Within last 10% of chart

    return {
      startDataPoint: finalStartDataPoint,
      endDataPoint: finalEndDataPoint,
      startIndex,
      endIndex,
      startViews: finalStartDataPoint.views,
      endViews: finalEndDataPoint.views,
      startLikes: finalStartDataPoint.likes,
      endLikes: finalEndDataPoint.likes,
      startRetweets: finalStartDataPoint.retweets,
      endRetweets: finalEndDataPoint.retweets,
      startReplies: finalStartDataPoint.replies,
      endReplies: finalEndDataPoint.replies,
      startQuotes: finalStartDataPoint.quotes,
      endQuotes: finalEndDataPoint.quotes,
      changeViews: finalEndDataPoint.views - finalStartDataPoint.views,
      changeLikes: finalEndDataPoint.likes - finalStartDataPoint.likes,
      changeRetweets: finalEndDataPoint.retweets - finalStartDataPoint.retweets,
      changeReplies: finalEndDataPoint.replies - finalStartDataPoint.replies,
      changeQuotes: finalEndDataPoint.quotes - finalStartDataPoint.quotes,
      areDatesClose,
      areDatesVeryClose,
      isEndDateNearEdge,
    };
  }, [tweetChartData, quest.start_date, quest.end_date]);

  // Prepare chart data with campaign start/end markers for selected account
  const chartData = useMemo(() => {
    if (!selectedTaskMetrics || !selectedTaskMetrics.timeline) return [];

    const startDate = quest.start_date
      ? new Date(quest.start_date).getTime()
      : null;
    const endDate = quest.end_date ? new Date(quest.end_date).getTime() : null;

    return selectedTaskMetrics.timeline.map((point) => {
      const timestamp = new Date(point.collection_timestamp).getTime();
      const dateObj = new Date(point.collection_timestamp);
      return {
        date: dateObj.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        dateObj,
        timestamp,
        followers: point.followers_count || 0,
        isCampaignStart:
          startDate && Math.abs(timestamp - startDate) < 24 * 60 * 60 * 1000,
        isCampaignEnd:
          endDate && Math.abs(timestamp - endDate) < 24 * 60 * 60 * 1000,
      };
    });
  }, [selectedTaskMetrics, quest.start_date, quest.end_date]);

  // Check if followers chart has multiple points on same date (to show time)
  const followersChartNeedsTime = useMemo(() => {
    if (chartData.length === 0) return false;

    // Always show time if we have more than one data point
    if (chartData.length > 1) return true;

    const dateCounts = new Map<string, number>();
    chartData.forEach((point) => {
      const dateKey = point.dateObj.toDateString();
      dateCounts.set(dateKey, (dateCounts.get(dateKey) || 0) + 1);
    });

    // Check if any date has more than 1 point
    return Array.from(dateCounts.values()).some((count) => count > 1);
  }, [chartData]);

  // Check if tweet chart has multiple points on same date (to show time)
  const tweetChartNeedsTime = useMemo(() => {
    if (tweetChartData.length === 0) return false;

    // Always show time if we have more than one data point
    if (tweetChartData.length > 1) return true;

    const dateCounts = new Map<string, number>();
    tweetChartData.forEach((point) => {
      const dateKey = point.dateObj.toDateString();
      dateCounts.set(dateKey, (dateCounts.get(dateKey) || 0) + 1);
    });

    // Check if any date has more than 1 point
    return Array.from(dateCounts.values()).some((count) => count > 1);
  }, [tweetChartData]);

  // Get X-axis ticks from actual data timestamps (for followers chart)
  const followersChartTicks = useMemo(() => {
    if (chartData.length === 0) return [];

    // If we have many data points, show a subset to avoid overcrowding
    if (chartData.length > 10) {
      // Show first, last, and evenly spaced points in between
      const step = Math.floor(chartData.length / 8);
      const ticks: number[] = [];
      for (let i = 0; i < chartData.length; i += step) {
        ticks.push(chartData[i].timestamp);
      }
      // Always include the last point
      if (
        ticks[ticks.length - 1] !== chartData[chartData.length - 1].timestamp
      ) {
        ticks.push(chartData[chartData.length - 1].timestamp);
      }
      return ticks;
    }

    // If we have few data points, show all of them
    return chartData.map((point) => point.timestamp);
  }, [chartData]);

  // Get X-axis ticks from actual data timestamps (for tweet chart)
  const tweetChartTicks = useMemo(() => {
    if (tweetChartData.length === 0) return [];

    // If we have many data points, show a subset to avoid overcrowding
    if (tweetChartData.length > 10) {
      // Show first, last, and evenly spaced points in between
      const step = Math.floor(tweetChartData.length / 8);
      const ticks: number[] = [];
      for (let i = 0; i < tweetChartData.length; i += step) {
        ticks.push(tweetChartData[i].timestamp);
      }
      // Always include the last point
      if (
        ticks[ticks.length - 1] !==
        tweetChartData[tweetChartData.length - 1].timestamp
      ) {
        ticks.push(tweetChartData[tweetChartData.length - 1].timestamp);
      }
      return ticks;
    }

    // If we have few data points, show all of them
    return tweetChartData.map((point) => point.timestamp);
  }, [tweetChartData]);

  // Get unique dates for smart X-axis labeling
  const uniqueDates = useMemo(() => {
    const dates = new Set<string>();
    chartData.forEach((d) => dates.add(d.date));
    return Array.from(dates);
  }, [chartData]);

  // Calculate smart X-axis interval to show ~6-8 unique dates
  const xAxisInterval = useMemo(() => {
    if (chartData.length === 0 || uniqueDates.length === 0) return 0;

    // We want to show approximately 6-8 date labels
    const targetLabels = Math.min(8, Math.max(6, uniqueDates.length));
    const pointsPerLabel = chartData.length / targetLabels;

    // Return interval that will show approximately targetLabels
    return Math.max(0, Math.floor(pointsPerLabel - 1));
  }, [chartData, uniqueDates]);

  // Calculate Y-axis domain to show growth better (don't start from 0)
  const yAxisDomain = useMemo(() => {
    if (chartData.length === 0) return [0, 100];

    const followers = chartData.map((d) => d.followers);
    const minFollowers = Math.min(...followers);
    const maxFollowers = Math.max(...followers);
    const range = maxFollowers - minFollowers;

    // Add 10% padding on top and bottom, but don't go below 0
    const padding = Math.max(range * 0.1, maxFollowers * 0.05);
    const min = Math.max(0, Math.floor(minFollowers - padding));
    const max = Math.ceil(maxFollowers + padding);

    return [min, max];
  }, [chartData]);

  // Find follower counts at campaign start and end dates
  const campaignMetrics = useMemo(() => {
    if (chartData.length === 0 || !quest.start_date || !quest.end_date)
      return null;

    const startDate = new Date(quest.start_date).getTime();
    const endDate = new Date(quest.end_date).getTime();

    // Find the closest data points to campaign start and end dates
    let startDataPoint: (typeof chartData)[0] | null = null;
    let endDataPoint: (typeof chartData)[0] | null = null;
    let minStartDiff = Infinity;
    let minEndDiff = Infinity;

    // Find start date followers (closest data point)
    chartData.forEach((point) => {
      const startDiff = Math.abs(point.timestamp - startDate);
      if (startDiff < minStartDiff) {
        minStartDiff = startDiff;
        startDataPoint = point;
      }
    });

    // Find end date followers (closest data point)
    chartData.forEach((point) => {
      const endDiff = Math.abs(point.timestamp - endDate);
      if (endDiff < minEndDiff) {
        minEndDiff = endDiff;
        endDataPoint = point;
      }
    });

    // If we couldn't find exact matches, use first and last data points
    if (!startDataPoint) {
      startDataPoint = chartData[0];
    }
    if (!endDataPoint) {
      endDataPoint = chartData[chartData.length - 1];
    }

    if (!startDataPoint || !endDataPoint) return null;

    // Assign to constants to help TypeScript understand they're not null
    const finalStartDataPoint = startDataPoint;
    const finalEndDataPoint = endDataPoint;

    // Find the indices in chartData for reference lines
    const startIndex = chartData.findIndex(
      (d) => d.timestamp === finalStartDataPoint.timestamp,
    );
    const endIndex = chartData.findIndex(
      (d) => d.timestamp === finalEndDataPoint.timestamp,
    );

    // Calculate if dates are close together
    const timeDiff = Math.abs(
      finalEndDataPoint.timestamp - finalStartDataPoint.timestamp,
    );
    const totalTimeRange =
      chartData[chartData.length - 1].timestamp - chartData[0].timestamp;
    const dateProximityRatio = timeDiff / totalTimeRange;
    const areDatesClose = dateProximityRatio < 0.15; // Less than 15% of chart width apart
    const areDatesVeryClose = dateProximityRatio < 0.05; // Less than 5% - stack vertically

    // Check if end date is near the end of the chart (within last 10% of data)
    const endDatePositionRatio =
      (finalEndDataPoint.timestamp - chartData[0].timestamp) / totalTimeRange;
    const isEndDateNearEdge = endDatePositionRatio > 0.9; // Within last 10% of chart

    // Debug: Log to verify data points are found and dates match
    console.log("Campaign Metrics:", {
      startDate: quest.start_date,
      endDate: quest.end_date,
      startDataPoint: finalStartDataPoint.date,
      endDataPoint: finalEndDataPoint.date,
      startIndex,
      endIndex,
      startFollowers: finalStartDataPoint.followers,
      endFollowers: finalEndDataPoint.followers,
      areDatesClose,
      dateProximityRatio,
      chartDataDates: chartData.map((d) => d.date).slice(0, 5), // First 5 dates for debugging
    });

    return {
      startDataPoint: finalStartDataPoint,
      endDataPoint: finalEndDataPoint,
      startIndex,
      endIndex,
      startFollowers: finalStartDataPoint.followers,
      endFollowers: finalEndDataPoint.followers,
      change: finalEndDataPoint.followers - finalStartDataPoint.followers,
      areDatesClose,
      areDatesVeryClose,
      isEndDateNearEdge,
    };
  }, [chartData, quest.start_date, quest.end_date]);

  // Calculate before/after metrics based on campaign start/end dates
  const beforeAfterMetrics = useMemo(() => {
    if (!campaignMetrics) return null;

    return {
      followers: {
        before: campaignMetrics.startFollowers,
        after: campaignMetrics.endFollowers,
        change: campaignMetrics.change,
      },
    };
  }, [campaignMetrics]);

  // Format number with commas (no abbreviations)
  const formatNumberWithCommas = (num: number): string => {
    return num.toLocaleString("en-US");
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length > 0) {
      const data = payload[0].payload;
      return (
        <div className="bg-primary-card border border-card-border rounded-lg shadow-lg p-3 z-50">
          <p className="text-sm font-medium text-primary-text mb-1">
            {data.date}
          </p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-xs" style={{ color: entry.color }}>
              {entry.name}: {formatNumberWithCommas(entry.value)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (
    !isFollowersCampaign &&
    !isTweetCampaign &&
    !isTweetCreationCampaign &&
    !hasTopTweetsTasks
  ) {
    return (
      <div className="flex items-center justify-center p-12 text-tertiary-text">
        <div className="text-center">
          <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>This campaign does not track performance metrics.</p>
          <p className="text-sm mt-2">
            Performance metrics are only available for followers-based or
            tweet-based campaigns.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="w-8 h-8 animate-spin text-secondary-text" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center p-12 text-red">
        <p>{error}</p>
      </div>
    );
  }

  const hasFollowData = chartData.length > 0;
  const hasTweetData = tweetChartData.length > 0;
  const hasTweetCreationData = selectedTweetCreationMetrics !== null;

  if (!hasFollowData && !hasTweetData && !hasTweetCreationData) {
    return (
      <div className="flex items-center justify-center p-12 text-tertiary-text">
        <div className="text-center">
          <TrendingUp className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No metrics data available yet.</p>
          <p className="text-sm mt-2">
            Metrics will appear here once the campaign starts collecting data.
          </p>
        </div>
      </div>
    );
  }

  const getTaskTypeLabel = (taskType: string) => {
    try {
      return renderTaskType(taskType as unknown as any);
    } catch (err) {
      console.error(err);
      return taskType;
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 p-0 sm:p-4 pb-16">
      {/* Followers Growth Chart */}
      {(loadingFollowersChart || hasFollowData) && (
        <div className="bg-primary-card rounded-lg p-3 sm:p-4 border border-card-border">
          {loadingFollowersChart ? (
            <div className="flex items-center justify-center h-80">
              <Loader2 className="w-8 h-8 animate-spin text-secondary-text" />
            </div>
          ) : hasFollowData ? (
            <>
              <div className="flex items-center justify-between mb-3 sm:mb-4 gap-2 sm:gap-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-primary-text" />
                  <h2 className="text-lg sm:text-xl font-bold">
                    Followers Growth Over Time
                  </h2>
                </div>
                <div className="flex items-center gap-2 sm:gap-4 text-sm">
                  {availableAccounts.length > 1 && (
                    <label className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-tertiary-text">
                      <span className="text-xs uppercase tracking-wide">
                        Account
                      </span>
                      <select
                        value={selectedTaskId || ""}
                        onChange={(e) => setSelectedTaskId(e.target.value)}
                        className="bg-secondary-card border border-subtle-border rounded px-2 py-1 text-primary-text text-sm min-w-0 flex-1 sm:flex-initial"
                      >
                        {availableAccounts.map((acct) => (
                          <option key={acct.taskId} value={acct.taskId}>
                            {acct.handle
                              ? `@${acct.handle}`
                              : `Task ${acct.taskId}`}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {campaignMetrics && (
                    <div className="flex items-center gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-[#FFA500]"></div>
                        <span className="text-tertiary-text">
                          Campaign Start
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-[#FF4444]"></div>
                        <span className="text-tertiary-text">Campaign End</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="h-64 sm:h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    margin={{
                      top: campaignMetrics?.areDatesVeryClose
                        ? 90
                        : campaignMetrics?.areDatesClose
                          ? 75
                          : 60,
                      right:
                        campaignMetrics?.isEndDateNearEdge ||
                          campaignMetrics?.areDatesClose
                          ? 60
                          : 20,
                      left: 15,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis
                      dataKey="timestamp"
                      type="number"
                      stroke="#9CA3AF"
                      style={{ fontSize: "10px" }}
                      domain={["dataMin", "dataMax"]}
                      ticks={followersChartTicks}
                      tickFormatter={(value: number) => {
                        const date = new Date(value);
                        if (followersChartNeedsTime) {
                          // Show date and time if multiple points exist
                          return date.toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                            hour12: true,
                          });
                        } else {
                          // Show only date if single point
                          return date.toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          });
                        }
                      }}
                    />
                    <YAxis
                      stroke="#9CA3AF"
                      style={{ fontSize: "10px" }}
                      tickFormatter={(value) => formatNumberWithCommas(value)}
                      domain={yAxisDomain}
                      allowDecimals={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="followers"
                      stroke="#00D992"
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 3 }}
                      name="Followers"
                    />
                    {campaignMetrics?.startDataPoint && (
                      <ReferenceDot
                        x={campaignMetrics.startDataPoint.timestamp}
                        y={campaignMetrics.startDataPoint.followers}
                        r={6}
                        fill="#FFA500"
                        stroke="#fff"
                        strokeWidth={2}
                      />
                    )}
                    {campaignMetrics?.endDataPoint && (
                      <ReferenceDot
                        x={campaignMetrics.endDataPoint.timestamp}
                        y={campaignMetrics.endDataPoint.followers}
                        r={6}
                        fill="#FF4444"
                        stroke="#fff"
                        strokeWidth={2}
                      />
                    )}
                    {campaignMetrics?.startDataPoint &&
                      campaignMetrics.startIndex >= 0 && (
                        <ReferenceLine
                          x={campaignMetrics.startDataPoint.timestamp}
                          stroke="#FFA500"
                          strokeDasharray="5 5"
                          strokeWidth={3}
                          strokeOpacity={1}
                          label={
                            <Label
                              value={`START: ${formatNumberWithCommas(
                                campaignMetrics.startFollowers,
                              )}${campaignMetrics.areDatesClose
                                  ? ""
                                  : " followers"
                                }`}
                              position="top"
                              offset={
                                campaignMetrics.areDatesVeryClose
                                  ? 10
                                  : campaignMetrics.areDatesClose
                                    ? -15
                                    : 10
                              }
                              fill="#FFA500"
                              fontSize={
                                campaignMetrics.areDatesVeryClose
                                  ? 10
                                  : campaignMetrics.areDatesClose
                                    ? 11
                                    : 12
                              }
                              fontWeight="bold"
                              style={{
                                // textShadow: "0 0 4px rgba(255,165,0,0.5)",
                                textAnchor: campaignMetrics.areDatesClose
                                  ? "end"
                                  : "middle",
                              }}
                            />
                          }
                        />
                      )}
                    {campaignMetrics?.endDataPoint &&
                      campaignMetrics.endIndex >= 0 && (
                        <ReferenceLine
                          x={campaignMetrics.endDataPoint.timestamp}
                          stroke="#FF4444"
                          strokeDasharray="5 5"
                          strokeWidth={3}
                          strokeOpacity={1}
                          label={
                            <Label
                              value={`END: ${formatNumberWithCommas(
                                campaignMetrics.endFollowers,
                              )}${campaignMetrics.areDatesClose
                                  ? ""
                                  : " followers"
                                }`}
                              position="top"
                              offset={
                                campaignMetrics.isEndDateNearEdge
                                  ? 10
                                  : campaignMetrics.areDatesVeryClose
                                    ? 15
                                    : campaignMetrics.areDatesClose
                                      ? 15
                                      : 0
                              }
                              fill="#FF4444"
                              fontSize={
                                campaignMetrics.areDatesVeryClose
                                  ? 10
                                  : campaignMetrics.areDatesClose
                                    ? 11
                                    : 12
                              }
                              fontWeight="bold"
                              style={{
                                // textShadow: "0 0 4px rgba(255,68,68,0.5)",
                                textAnchor: campaignMetrics.isEndDateNearEdge
                                  ? "end"
                                  : campaignMetrics.areDatesClose
                                    ? "start"
                                    : "middle",
                              }}
                            />
                          }
                        />
                      )}
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Before/After Metrics - Below Chart */}
              {beforeAfterMetrics && (
                <div className="mt-3 sm:mt-6 pt-3 sm:pt-6 border-t border-card-border">
                  <div className="flex items-center gap-2 mb-3 sm:mb-4 flex-wrap">
                    <Users className="w-4 h-4 text-primary-text" />
                    <h3 className="text-sm sm:text-base font-semibold text-primary-text">
                      Follower Growth Summary
                    </h3>
                    {selectedAccountHandle && (
                      <span className="text-xs text-tertiary-text bg-secondary-card border border-subtle-border rounded px-1.5 sm:px-2 py-0.5 sm:py-1">
                        @{selectedAccountHandle}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 sm:gap-4">
                    {/* Before and After in same row */}
                    <div className="flex items-center gap-3 sm:gap-4">
                      <div className="flex flex-col gap-1">
                        <div className="text-xs sm:text-sm text-tertiary-text">
                          Before:
                        </div>
                        <div className="text-base sm:text-lg font-semibold text-primary-text">
                          {formatNumberWithCommas(
                            beforeAfterMetrics.followers.before,
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-center">
                        <div className="text-tertiary-text text-sm sm:text-lg">
                          →
                        </div>
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="text-xs sm:text-sm text-tertiary-text">
                          After:
                        </div>
                        <div className="text-base sm:text-lg font-semibold text-primary-text">
                          {formatNumberWithCommas(
                            beforeAfterMetrics.followers.after,
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Growth in same row */}
                    <div className="flex flex-col gap-1">
                      <div className="text-xs sm:text-sm text-tertiary-text">
                        Growth:
                      </div>
                      <div
                        className={`text-base sm:text-lg font-semibold ${beforeAfterMetrics.followers.change >= 0
                            ? "text-green"
                            : "text-red"
                          }`}
                      >
                        {beforeAfterMetrics.followers.change >= 0 ? "+" : ""}
                        {formatNumberWithCommas(
                          beforeAfterMetrics.followers.change,
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Verified Followers - Coming Soon */}
                  <div className="mt-3 sm:mt-4 pt-3 sm:pt-4 border-t border-subtle-border">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <UserCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-tertiary-text opacity-50" />
                      <div className="text-xs sm:text-sm text-tertiary-text">
                        <span className="font-medium">Verified Followers:</span>{" "}
                        <span className="text-disabled-text">Coming Soon</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      )}

      {/* Tweet Engagement Chart */}
      {(loadingTweetChart || hasTweetData) && (
        <div className="bg-primary-card rounded-lg p-3 sm:p-4 border border-card-border">
          {loadingTweetChart ? (
            <div className="flex items-center justify-center h-80">
              <Loader2 className="w-8 h-8 animate-spin text-secondary-text" />
            </div>
          ) : hasTweetData ? (
            <>
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-4">
                  <MessageSquare className="w-5 h-5 text-primary-text" />
                  <h2 className="text-lg sm:text-xl font-bold">
                    Tweet Engagement Over Time
                  </h2>
                </div>
                <div className="flex items-center justify-between gap-2 sm:gap-4 text-sm flex-wrap">
                  <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
                    {availableTweetTasks.length > 1 && (
                      <label className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-tertiary-text">
                        <span className="text-xs uppercase tracking-wide">
                          Task
                        </span>
                        <select
                          value={selectedTweetTaskId || ""}
                          onChange={(e) =>
                            setSelectedTweetTaskId(e.target.value)
                          }
                          className="bg-secondary-card border border-subtle-border rounded px-2 py-1 text-primary-text text-sm min-w-0 flex-1 sm:flex-initial"
                        >
                          {availableTweetTasks.map((task) => (
                            <option key={task.taskId} value={task.taskId}>
                              {getTaskTypeLabel(task.taskType)} -{" "}
                              {task.tweetId?.slice(0, 8)}...
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    <div className="relative">
                      <label className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-tertiary-text">
                        <span className="text-xs uppercase tracking-wide">
                          Metrics
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setShowMetricsDropdown(!showMetricsDropdown)
                          }
                          className="bg-secondary-card border border-subtle-border rounded px-3 py-1.5 text-primary-text text-sm min-w-0 flex-1 sm:min-w-[140px] text-left flex items-center justify-between gap-2"
                        >
                          <span>
                            {visibleMetrics.length === 1
                              ? visibleMetrics[0].charAt(0).toUpperCase() +
                              visibleMetrics[0].slice(1)
                              : `${visibleMetrics.length} selected`}
                          </span>
                          <span className="text-tertiary-text">▼</span>
                        </button>
                      </label>
                      {showMetricsDropdown && (
                        <>
                          <div
                            className="fixed inset-0 z-10"
                            onClick={() => setShowMetricsDropdown(false)}
                          />
                          <div className="absolute top-full mt-1 right-0 bg-secondary-card border border-subtle-border rounded-lg shadow-lg z-20 min-w-[160px] p-2">
                            <button
                              type="button"
                              onClick={() => {
                                const allMetrics = [
                                  "views",
                                  "retweets",
                                  "replies",
                                  "quotes",
                                ];
                                const allSelected = allMetrics.every((m) =>
                                  visibleMetrics.includes(m),
                                );
                                setVisibleMetrics(
                                  allSelected ? ["views"] : allMetrics,
                                );
                              }}
                              className="w-full text-left px-2 py-1.5 text-sm text-primary-text hover:bg-primary-card rounded mb-1 border-b border-subtle-border"
                            >
                              {["views", "retweets", "replies", "quotes"].every(
                                (m) => visibleMetrics.includes(m),
                              )
                                ? "Deselect All"
                                : "Select All"}
                            </button>
                            {[
                              {
                                value: "views",
                                label: "Views",
                                color: "#3B82F6",
                              },
                              {
                                value: "retweets",
                                label: "Retweets",
                                color: "#8B5CF6",
                              },
                              {
                                value: "replies",
                                label: "Replies",
                                color: "#F59E0B",
                              },
                              {
                                value: "quotes",
                                label: "Quotes",
                                color: "#10B981",
                              },
                            ].map((metric) => (
                              <label
                                key={metric.value}
                                className="flex items-center gap-2 p-2 hover:bg-primary-card rounded cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={visibleMetrics.includes(
                                    metric.value,
                                  )}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setVisibleMetrics([
                                        ...visibleMetrics,
                                        metric.value,
                                      ]);
                                    } else {
                                      // Ensure at least one metric is selected
                                      if (visibleMetrics.length > 1) {
                                        setVisibleMetrics(
                                          visibleMetrics.filter(
                                            (m) => m !== metric.value,
                                          ),
                                        );
                                      }
                                    }
                                  }}
                                  className="rounded border-subtle-border"
                                />
                                <div
                                  className="w-3 h-3 rounded-full"
                                  style={{ backgroundColor: metric.color }}
                                />
                                <span className="text-sm text-primary-text">
                                  {metric.label}
                                </span>
                              </label>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                  {tweetCampaignMetrics && (
                    <div className="flex items-center gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-[#FFA500]"></div>
                        <span className="text-tertiary-text">
                          Campaign Start
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-[#FF4444]"></div>
                        <span className="text-tertiary-text">Campaign End</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="h-64 sm:h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={tweetChartData}
                    margin={{
                      top: tweetCampaignMetrics?.areDatesVeryClose
                        ? 90
                        : tweetCampaignMetrics?.areDatesClose
                          ? 75
                          : 60,
                      right:
                        tweetCampaignMetrics?.isEndDateNearEdge ||
                          tweetCampaignMetrics?.areDatesClose
                          ? 60
                          : 20,
                      left: 15,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis
                      dataKey="timestamp"
                      type="number"
                      stroke="#9CA3AF"
                      style={{ fontSize: "10px" }}
                      domain={["dataMin", "dataMax"]}
                      ticks={tweetChartTicks}
                      tickFormatter={(value: number) => {
                        const date = new Date(value);
                        if (tweetChartNeedsTime) {
                          // Show date and time if multiple points exist
                          return date.toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                            hour12: true,
                          });
                        } else {
                          // Show only date if single point
                          return date.toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          });
                        }
                      }}
                    />
                    <YAxis
                      stroke="#9CA3AF"
                      style={{ fontSize: "10px" }}
                      tickFormatter={(value) => formatNumberWithCommas(value)}
                      allowDecimals={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    {visibleMetrics.includes("views") && (
                      <Line
                        type="monotone"
                        dataKey="views"
                        stroke="#3B82F6"
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 3 }}
                        name="Views"
                      />
                    )}
                    {visibleMetrics.includes("retweets") && (
                      <Line
                        type="monotone"
                        dataKey="retweets"
                        stroke="#8B5CF6"
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 3 }}
                        name="Retweets"
                      />
                    )}
                    {visibleMetrics.includes("replies") && (
                      <Line
                        type="monotone"
                        dataKey="replies"
                        stroke="#F59E0B"
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 3 }}
                        name="Replies"
                      />
                    )}
                    {visibleMetrics.includes("quotes") && (
                      <Line
                        type="monotone"
                        dataKey="quotes"
                        stroke="#10B981"
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 3 }}
                        name="Quotes"
                      />
                    )}
                    {tweetCampaignMetrics?.startDataPoint && (
                      <ReferenceDot
                        x={tweetCampaignMetrics.startDataPoint.timestamp}
                        y={tweetCampaignMetrics.startDataPoint.views}
                        r={6}
                        fill="#FFA500"
                        stroke="#fff"
                        strokeWidth={2}
                      />
                    )}
                    {tweetCampaignMetrics?.endDataPoint && (
                      <ReferenceDot
                        x={tweetCampaignMetrics.endDataPoint.timestamp}
                        y={tweetCampaignMetrics.endDataPoint.views}
                        r={6}
                        fill="#FF4444"
                        stroke="#fff"
                        strokeWidth={2}
                      />
                    )}
                    {tweetCampaignMetrics?.startDataPoint &&
                      tweetCampaignMetrics.startIndex >= 0 && (
                        <ReferenceLine
                          x={tweetCampaignMetrics.startDataPoint.timestamp}
                          stroke="#FFA500"
                          strokeDasharray="5 5"
                          strokeWidth={3}
                          strokeOpacity={1}
                          label={
                            <Label
                              value={`START: ${formatNumberWithCommas(
                                tweetCampaignMetrics.startViews,
                              )} views${tweetCampaignMetrics.areDatesClose ? "" : ""
                                }`}
                              position="top"
                              offset={
                                tweetCampaignMetrics.areDatesVeryClose
                                  ? 10
                                  : tweetCampaignMetrics.areDatesClose
                                    ? -15
                                    : 10
                              }
                              fill="#FFA500"
                              fontSize={
                                tweetCampaignMetrics.areDatesVeryClose
                                  ? 10
                                  : tweetCampaignMetrics.areDatesClose
                                    ? 11
                                    : 12
                              }
                              fontWeight="bold"
                              style={{
                                // textShadow: "0 0 4px rgba(255,165,0,0.5)",
                                textAnchor: tweetCampaignMetrics.areDatesClose
                                  ? "end"
                                  : "middle",
                              }}
                            />
                          }
                        />
                      )}
                    {tweetCampaignMetrics?.endDataPoint &&
                      tweetCampaignMetrics.endIndex >= 0 && (
                        <ReferenceLine
                          x={tweetCampaignMetrics.endDataPoint.timestamp}
                          stroke="#FF4444"
                          strokeDasharray="5 5"
                          strokeWidth={3}
                          strokeOpacity={1}
                          label={
                            <Label
                              value={`END: ${formatNumberWithCommas(
                                tweetCampaignMetrics.endViews,
                              )} views${tweetCampaignMetrics.areDatesClose ? "" : ""
                                }`}
                              position="top"
                              offset={
                                tweetCampaignMetrics.isEndDateNearEdge
                                  ? 10
                                  : tweetCampaignMetrics.areDatesVeryClose
                                    ? 15
                                    : tweetCampaignMetrics.areDatesClose
                                      ? 15
                                      : 0
                              }
                              fill="#FF4444"
                              fontSize={
                                tweetCampaignMetrics.areDatesVeryClose
                                  ? 10
                                  : tweetCampaignMetrics.areDatesClose
                                    ? 11
                                    : 12
                              }
                              fontWeight="bold"
                              style={{
                                // textShadow: "0 0 4px rgba(255,68,68,0.5)",
                                textAnchor:
                                  tweetCampaignMetrics.isEndDateNearEdge
                                    ? "end"
                                    : tweetCampaignMetrics.areDatesClose
                                      ? "start"
                                      : "middle",
                              }}
                            />
                          }
                        />
                      )}
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Tweet Engagement Summary */}
              {tweetCampaignMetrics && (
                <div className="mt-3 sm:mt-6 pt-3 sm:pt-6 border-t border-card-border">
                  <div className="flex items-center gap-2 mb-3 sm:mb-4 flex-wrap">
                    <MessageSquare className="w-4 h-4 text-primary-text" />
                    <h3 className="text-sm sm:text-base font-semibold text-primary-text">
                      Engagement Growth Summary
                    </h3>
                    {selectedTweetTaskMetrics && (
                      <span className="text-xs text-tertiary-text bg-secondary-card border border-subtle-border rounded px-1.5 sm:px-2 py-0.5 sm:py-1">
                        {getTaskTypeLabel(selectedTweetTaskMetrics.task_type)}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    {/* Views */}
                    <div className="flex flex-col gap-2">
                      <div className="text-xs text-tertiary-text">Views</div>
                      <div className="flex items-center gap-2">
                        <div className="text-sm text-primary-text">
                          {formatNumberWithCommas(
                            tweetCampaignMetrics.startViews,
                          )}
                        </div>
                        <div className="text-tertiary-text">→</div>
                        <div className="text-sm font-semibold text-primary-text">
                          {formatNumberWithCommas(
                            tweetCampaignMetrics.endViews,
                          )}
                        </div>
                      </div>
                      <div
                        className={`text-xs font-medium ${tweetCampaignMetrics.changeViews >= 0
                            ? "text-green"
                            : "text-red"
                          }`}
                      >
                        {tweetCampaignMetrics.changeViews >= 0 ? "+" : ""}
                        {formatNumberWithCommas(
                          tweetCampaignMetrics.changeViews,
                        )}
                      </div>
                    </div>

                    {/* Retweets */}
                    <div className="flex flex-col gap-2">
                      <div className="text-xs text-tertiary-text">Retweets</div>
                      <div className="flex items-center gap-2">
                        <div className="text-sm text-primary-text">
                          {formatNumberWithCommas(
                            tweetCampaignMetrics.startRetweets,
                          )}
                        </div>
                        <div className="text-tertiary-text">→</div>
                        <div className="text-sm font-semibold text-primary-text">
                          {formatNumberWithCommas(
                            tweetCampaignMetrics.endRetweets,
                          )}
                        </div>
                      </div>
                      <div
                        className={`text-xs font-medium ${tweetCampaignMetrics.changeRetweets >= 0
                            ? "text-green"
                            : "text-red"
                          }`}
                      >
                        {tweetCampaignMetrics.changeRetweets >= 0 ? "+" : ""}
                        {formatNumberWithCommas(
                          tweetCampaignMetrics.changeRetweets,
                        )}
                      </div>
                    </div>

                    {/* Replies */}
                    <div className="flex flex-col gap-2">
                      <div className="text-xs text-tertiary-text">Replies</div>
                      <div className="flex items-center gap-2">
                        <div className="text-sm text-primary-text">
                          {formatNumberWithCommas(
                            tweetCampaignMetrics.startReplies,
                          )}
                        </div>
                        <div className="text-tertiary-text">→</div>
                        <div className="text-sm font-semibold text-primary-text">
                          {formatNumberWithCommas(
                            tweetCampaignMetrics.endReplies,
                          )}
                        </div>
                      </div>
                      <div
                        className={`text-xs font-medium ${tweetCampaignMetrics.changeReplies >= 0
                            ? "text-green"
                            : "text-red"
                          }`}
                      >
                        {tweetCampaignMetrics.changeReplies >= 0 ? "+" : ""}
                        {formatNumberWithCommas(
                          tweetCampaignMetrics.changeReplies,
                        )}
                      </div>
                    </div>

                    {/* Quotes */}
                    <div className="flex flex-col gap-2">
                      <div className="text-xs text-tertiary-text">Quotes</div>
                      <div className="flex items-center gap-2">
                        <div className="text-sm text-primary-text">
                          {formatNumberWithCommas(
                            tweetCampaignMetrics.startQuotes,
                          )}
                        </div>
                        <div className="text-tertiary-text">→</div>
                        <div className="text-sm font-semibold text-primary-text">
                          {formatNumberWithCommas(
                            tweetCampaignMetrics.endQuotes,
                          )}
                        </div>
                      </div>
                      <div
                        className={`text-xs font-medium ${tweetCampaignMetrics.changeQuotes >= 0
                            ? "text-green"
                            : "text-red"
                          }`}
                      >
                        {tweetCampaignMetrics.changeQuotes >= 0 ? "+" : ""}
                        {formatNumberWithCommas(
                          tweetCampaignMetrics.changeQuotes,
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      )}

      {/* Tweet Creation Metrics Dashboard */}
      {(loadingTweetDashboard ||
        (hasTweetCreationData && selectedTweetCreationMetrics)) && (
          <div className="bg-primary-card rounded-lg p-3 sm:p-4 border border-card-border">
            {loadingTweetDashboard ? (
              <div className="flex items-center justify-center h-80">
                <Loader2 className="w-8 h-8 animate-spin text-secondary-text" />
              </div>
            ) : hasTweetCreationData && selectedTweetCreationMetrics ? (
              <>
                <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-primary-text" />
                    <h2 className="text-lg sm:text-xl font-bold">
                      Tweets Performance Dashboard
                    </h2>
                  </div>
                  {availableTweetCreationTasks.length > 1 && (
                    <label className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-tertiary-text">
                      <span className="text-xs uppercase tracking-wide">
                        Task
                      </span>
                      <select
                        value={selectedTweetCreationTaskId || ""}
                        onChange={(e) =>
                          setSelectedTweetCreationTaskId(e.target.value)
                        }
                        className="bg-secondary-card border border-subtle-border rounded px-2 py-1 text-primary-text text-sm min-w-0 flex-1 sm:flex-initial"
                      >
                        {availableTweetCreationTasks.map((task) => {
                          const label =
                            task.taskDescription ||
                            (task.taskCount
                              ? `Tweet Task ${task.index + 1} (${task.taskCount
                              } tweets)`
                              : `Tweet Task ${task.index + 1}`);
                          return (
                            <option key={task.taskId} value={task.taskId}>
                              {label}
                            </option>
                          );
                        })}
                      </select>
                    </label>
                  )}
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                  {/* Profile Visits - Not available in API, showing total tweets instead */}
                  <div className="bg-secondary-card rounded-lg p-4 border border-subtle-border">
                    <div className="text-xs text-tertiary-text mb-2">
                      Total Tweets
                    </div>
                    <div className="text-2xl font-bold text-primary-text">
                      {formatNumber(
                        selectedTweetCreationMetrics.total_tweets_created,
                      )}
                    </div>
                  </div>

                  {/* Total views */}
                  <div className="bg-secondary-card rounded-lg p-4 border border-subtle-border">
                    <div className="text-xs text-tertiary-text mb-2">
                      Total Views
                    </div>
                    <div className="text-2xl font-bold text-primary-text">
                      {formatNumber(selectedTweetCreationMetrics.total_views)}
                    </div>
                  </div>

                  {/* Engagements */}
                  <div className="bg-secondary-card rounded-lg p-4 border border-subtle-border">
                    <div className="text-xs text-tertiary-text mb-2">
                      Total Engagements
                    </div>
                    <div className="text-2xl font-bold text-primary-text">
                      {formatNumber(
                        selectedTweetCreationMetrics.total_engagements,
                      )}
                    </div>
                  </div>
                  {/*  Smart Engagements */}
                  <div className="bg-secondary-card rounded-lg p-4 border border-subtle-border">
                    <div className="flex items-center gap-1 mb-2">
                      <span className="text-xs text-tertiary-text">
                        Smart Engagements
                      </span>
                      <TooltipProvider delayDuration={200}>
                        <UITooltip>
                          <TooltipTrigger asChild>
                            <Info className="w-3 h-3 text-primary-text cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent
                            side="top"
                            align="center"
                            className="max-w-xs"
                          >
                            <p className="text-xs text-primary-text">
                              Users who engaged with the tweet and have more than
                              5k followers
                            </p>
                          </TooltipContent>
                        </UITooltip>
                      </TooltipProvider>
                    </div>
                    <div className="text-2xl font-bold text-primary-text">
                      {selectedTweetCreationMetrics.smart_engagement_users !==
                        undefined
                        ? formatNumber(
                          selectedTweetCreationMetrics.smart_engagement_users,
                        )
                        : "0"}
                    </div>
                  </div>

                  {/* Engagement Rate */}
                  <div className="bg-secondary-card rounded-lg p-4 border border-subtle-border">
                    <div className="flex items-center gap-1 mb-2">
                      <span className="text-xs text-tertiary-text">
                        Engagement rate
                      </span>
                      <TooltipProvider delayDuration={200}>
                        <UITooltip>
                          <TooltipTrigger asChild>
                            <Info className="w-3 h-3 text-primary-text cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent
                            side="top"
                            align="center"
                            className="max-w-xs"
                          >
                            <p className="text-xs text-primary-text">
                              Engagement per View (%)
                            </p>
                          </TooltipContent>
                        </UITooltip>
                      </TooltipProvider>
                    </div>
                    <div className="text-2xl font-bold text-primary-text">
                      {selectedTweetCreationMetrics.engagement_rate?.toFixed(1) ||
                        "0.0"}
                      %
                    </div>
                  </div>

                  {/* Replies */}
                  <div className="bg-secondary-card rounded-lg p-4 border border-subtle-border">
                    <div className="text-xs text-tertiary-text mb-2">
                      Total Replies
                    </div>
                    <div className="text-2xl font-bold text-primary-text">
                      {formatNumber(selectedTweetCreationMetrics.total_replies)}
                    </div>
                  </div>

                  {/* Likes */}
                  <div className="bg-secondary-card rounded-lg p-4 border border-subtle-border">
                    <div className="text-xs text-tertiary-text mb-2">
                      Total Likes
                    </div>
                    <div className="text-2xl font-bold text-primary-text">
                      {formatNumber(selectedTweetCreationMetrics.total_likes)}
                    </div>
                  </div>

                  {/* Reposts (Retweets) */}
                  <div className="bg-secondary-card rounded-lg p-4 border border-subtle-border">
                    <div className="text-xs text-tertiary-text mb-2">
                      Total Retweets
                    </div>
                    <div className="text-2xl font-bold text-primary-text">
                      {formatNumber(selectedTweetCreationMetrics.total_retweets)}
                    </div>
                  </div>

                  {/* Bookmarks - Not available in API, showing quotes instead */}
                  <div className="bg-secondary-card rounded-lg p-4 border border-subtle-border">
                    <div className="text-xs text-tertiary-text mb-2">
                      Total Quotes
                    </div>
                    <div className="text-2xl font-bold text-primary-text">
                      {formatNumber(selectedTweetCreationMetrics.total_quotes)}
                    </div>
                  </div>

                  {/* Shares - Not available in API, showing avg engagements per tweet */}
                  <div className="bg-secondary-card rounded-lg p-4 border border-subtle-border">
                    <div className="flex items-center gap-1 mb-2">
                      <span className="text-xs text-tertiary-text">
                        Avg Engagements
                      </span>
                      <TooltipProvider delayDuration={200}>
                        <UITooltip>
                          <TooltipTrigger asChild>
                            <Info className="w-3 h-3 text-primary-text cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent
                            side="top"
                            align="center"
                            className="max-w-xs"
                          >
                            <p className="text-xs text-primary-text">
                              Average engagements per tweet
                            </p>
                          </TooltipContent>
                        </UITooltip>
                      </TooltipProvider>
                    </div>
                    <div className="text-2xl font-bold text-primary-text">
                      {formatNumber(
                        selectedTweetCreationMetrics.avg_engagements_per_tweet,
                      )}
                    </div>
                  </div>
                </div>

                {/* Additional Metrics Summary */}
                <div className="mt-4 sm:mt-6 pt-4 sm:pt-6 border-t border-card-border">
                  <h3 className="text-base font-semibold text-primary-text mb-3 sm:mb-4">
                    Performance Summary
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="flex flex-col gap-1">
                      <div className="text-xs text-tertiary-text">
                        Avg Views per Tweet
                      </div>
                      <div className="text-lg font-semibold text-primary-text">
                        {formatNumber(
                          selectedTweetCreationMetrics.avg_views_per_tweet,
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="text-xs text-tertiary-text">
                        Avg Likes per Tweet
                      </div>
                      <div className="text-lg font-semibold text-primary-text">
                        {formatNumber(
                          selectedTweetCreationMetrics.avg_likes_per_tweet,
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="text-xs text-tertiary-text">
                        Avg Retweets per Tweet
                      </div>
                      <div className="text-lg font-semibold text-primary-text">
                        {formatNumber(
                          selectedTweetCreationMetrics.avg_retweets_per_tweet,
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="text-xs text-tertiary-text">
                        Avg Replies per Tweet
                      </div>
                      <div className="text-lg font-semibold text-primary-text">
                        {formatNumber(
                          selectedTweetCreationMetrics.avg_replies_per_tweet,
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        )}

      {/* Top Tweets Section */}
      {hasTopTweetsTasks && (
        <div className="bg-primary-card rounded-lg p-3 sm:p-4 border border-card-border">
          {loadingTopTweets ? (
            <div className="flex items-center justify-center h-80">
              <Loader2 className="w-8 h-8 animate-spin text-secondary-text" />
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-4 gap-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-primary-text" />
                  <h2 className="text-lg sm:text-xl font-bold">Top Tweets</h2>
                </div>
                {topTweetsTasks.length > 1 && (
                  <label className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-tertiary-text">
                    <span className="text-xs uppercase tracking-wide">
                      Task
                    </span>
                    <select
                      value={selectedTopTweetsTaskId || ""}
                      onChange={(e) => {
                        setSelectedTopTweetsTaskId(e.target.value);
                      }}
                      className="bg-secondary-card border border-subtle-border rounded px-2 py-1 text-primary-text text-sm min-w-0 flex-1 sm:flex-initial"
                    >
                      {topTweetsTasks.map((task) => {
                        const taskLabel =
                          task.task_type === "tweet"
                            ? task.task_description ||
                            `Tweet Task ${task.task_id.slice(0, 8)}`
                            : `Reply Task ${task.task_id.slice(0, 8)}`;
                        return (
                          <option key={task.task_id} value={task.task_id}>
                            {taskLabel}
                          </option>
                        );
                      })}
                    </select>
                  </label>
                )}
              </div>

              {/* Top Tweets List */}
              {topTweetsData && topTweetsData.top_tweets.length > 0 ? (
                <>
                  <div className="space-y-4">
                    {topTweetsData.top_tweets.map((tweet, index) => {
                      const fullTweetBody =
                        tweet.body || tweet.text || tweet.tweet_text || "";
                      const tweetBody = fullTweetBody;
                      const tweetDate = new Date(tweet.created_at);
                      const formattedDate = tweetDate.toLocaleDateString(
                        "en-US",
                        {
                          month: "short",
                          day: "numeric",
                          year:
                            tweetDate.getFullYear() !== new Date().getFullYear()
                              ? "numeric"
                              : undefined,
                        },
                      );
                      const formattedTime = tweetDate.toLocaleTimeString(
                        "en-US",
                        {
                          hour: "numeric",
                          minute: "2-digit",
                        },
                      );

                      return (
                        <a
                          key={tweet.tweet_id}
                          href={`https://x.com/i/status/${tweet.tweet_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block bg-primary-card rounded-lg border border-card-border hover:border-subtle-border transition-colors overflow-hidden cursor-pointer"
                        >
                          {/* Twitter-like Tweet Card */}
                          <div className="p-4">
                            {/* Header with rank badge */}
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-full bg-red flex items-center justify-center text-xs font-bold text-white">
                                  #{index + 1}
                                </div>
                                <span className="text-xs text-tertiary-text font-medium">
                                  Top Performer
                                </span>
                              </div>
                              <div className="text-right">
                                <div className="text-xs text-tertiary-text mb-0.5">
                                  Engagement Rate
                                </div>
                                <div className="text-sm font-semibold text-green">
                                  {tweet.engagement_rate.toFixed(2)}%
                                </div>
                              </div>
                            </div>

                            {/* Tweet Content - Twitter-like layout */}
                            <div className="flex gap-3">
                              {/* Profile Picture Placeholder */}
                              {/* <div className="flex-shrink-0">
                                <div className="w-12 h-12 rounded-full bg-secondary-card border border-subtle-border flex items-center justify-center">
                                  <MessageSquare className="w-6 h-6 text-tertiary-text" />
                                </div>
                              </div> */}

                              {/* Tweet Content */}
                              <div className="flex-1 min-w-0">
                                {/* Author Info */}
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-semibold text-primary-text">
                                    Tweet #{index + 1}
                                  </span>
                                  <span className="text-sm text-tertiary-text">
                                    · {formattedDate} · {formattedTime}
                                  </span>
                                </div>

                                {/* Tweet Body */}
                                {tweetBody && (
                                  <div className="mb-3 text-base text-primary-text leading-relaxed break-words">
                                    <span className="hidden sm:inline whitespace-pre-wrap">
                                      {tweetBody}
                                    </span>
                                    <span className="sm:hidden">
                                      {tweetBody.length > 100
                                        ? `${tweetBody.substring(0, 100)}...`
                                        : tweetBody}
                                    </span>
                                  </div>
                                )}

                                {/* Engagement Metrics - Twitter Style */}
                                <div className="flex items-center gap-6 mt-3 pt-3 border-t border-subtle-border">
                                  {/* Replies */}
                                  <a
                                    href={`https://x.com/i/status/${tweet.tweet_id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-2 group hover:text-red transition-colors"
                                  >
                                    <div className="w-5 h-5 flex items-center justify-center group-hover:bg-red/10 rounded-full transition-colors">
                                      <MessageSquare className="w-4 h-4 text-tertiary-text group-hover:text-red" />
                                    </div>
                                    <span className="text-sm text-tertiary-text group-hover:text-red">
                                      {tweet.replies > 0
                                        ? formatNumber(tweet.replies)
                                        : ""}
                                    </span>
                                  </a>

                                  {/* Retweets */}
                                  <a
                                    href={`https://x.com/i/status/${tweet.tweet_id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-2 group hover:text-green transition-colors"
                                  >
                                    <div className="w-5 h-5 flex items-center justify-center group-hover:bg-green/10 rounded-full transition-colors">
                                      <svg
                                        viewBox="0 0 24 24"
                                        className="w-4 h-4 text-tertiary-text group-hover:text-green fill-current"
                                      >
                                        <path d="M4.75 3.79l4.603 4.3-1.706 1.82L6 8.38v8.37c0 .97.784 1.75 1.75 1.75H13V20H7.75c-2.347 0-4.25-1.9-4.25-4.25V8.38L1.853 9.91.147 8.09l4.603-4.3zm11.5 2.71H11V4h5.25c2.347 0 4.25 1.9 4.25 4.25v7.37l1.647-1.53 1.706 1.82-4.603 4.3-4.603-4.3 1.706-1.82L18 15.62V7.25c0-.97-.784-1.75-1.75-1.75z" />
                                      </svg>
                                    </div>
                                    <span className="text-sm text-tertiary-text group-hover:text-green">
                                      {tweet.retweets > 0
                                        ? formatNumber(tweet.retweets)
                                        : ""}
                                    </span>
                                  </a>

                                  {/* Likes */}
                                  <a
                                    href={`https://x.com/i/status/${tweet.tweet_id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-2 group hover:text-red transition-colors"
                                  >
                                    <div className="w-5 h-5 flex items-center justify-center group-hover:bg-red/10 rounded-full transition-colors">
                                      <svg
                                        viewBox="0 0 24 24"
                                        className="w-4 h-4 text-tertiary-text group-hover:text-red fill-current"
                                      >
                                        <path d="M20.884 13.19c-1.351 2.48-4.001 5.12-8.379 7.67l-.503.3-.504-.3c-4.379-2.55-7.029-5.19-8.382-7.67-1.36-2.5-1.41-4.86-.514-6.67.887-1.79 2.647-2.91 4.601-3.01 1.651-.09 3.368.56 4.798 2.01 1.429-1.45 3.146-2.1 4.796-2.01 1.954.1 3.714 1.22 4.601 3.01.896 1.81.846 4.17-.514 6.67z" />
                                      </svg>
                                    </div>
                                    <span className="text-sm text-tertiary-text group-hover:text-red">
                                      {tweet.likes > 0
                                        ? formatNumber(tweet.likes)
                                        : ""}
                                    </span>
                                  </a>

                                  {/* Views */}
                                  <a
                                    href={`https://x.com/i/status/${tweet.tweet_id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-2 group hover:text-primary-text transition-colors"
                                  >
                                    <div className="w-5 h-5 flex items-center justify-center group-hover:bg-primary-text/10 rounded-full transition-colors">
                                      <svg
                                        viewBox="0 0 24 24"
                                        className="w-4 h-4 text-tertiary-text group-hover:text-primary-text fill-current"
                                      >
                                        <path d="M8.75 21V3h2v18h-2zM18 21V8.5h2V21h-2zM4 21l.004-10h2L6 21H4zm9.248 0v-7h2v7h-2z" />
                                      </svg>
                                    </div>
                                    <span className="text-sm text-tertiary-text group-hover:text-primary-text">
                                      {tweet.views > 0
                                        ? formatNumber(tweet.views)
                                        : ""}
                                    </span>
                                  </a>

                                  {/* Quotes */}
                                  {tweet.quotes > 0 && (
                                    <a
                                      href={`https://x.com/i/status/${tweet.tweet_id}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center gap-2 group hover:text-green transition-colors"
                                    >
                                      <div className="w-5 h-5 flex items-center justify-center group-hover:bg-green/10 rounded-full transition-colors">
                                        <svg
                                          viewBox="0 0 24 24"
                                          className="w-4 h-4 text-tertiary-text group-hover:text-green fill-current"
                                        >
                                          <path d="M4.583 17.321C3.553 16.227 3 15 3 13.011c0-3.5 2.457-6.637 6.03-8.188l.893 1.378c-3.335 1.804-3.987 4.145-4.247 5.621.537-.278 1.24-.375 1.929-.311 1.804.167 3.226 1.648 3.226 3.489 0 1.960-1.483 3.549-3.529 3.549-1.483 0-2.827-.636-3.812-1.545zm10 0C13.553 16.227 13 15 13 13.011c0-3.5 2.457-6.637 6.03-8.188l.893 1.378c-3.335 1.804-3.987 4.145-4.247 5.621.537-.278 1.24-.375 1.929-.311 1.804.167 3.226 1.648 3.226 3.489 0 1.960-1.483 3.549-3.529 3.549-1.483 0-2.827-.636-3.812-1.545z" />
                                        </svg>
                                      </div>
                                      <span className="text-sm text-tertiary-text group-hover:text-green">
                                        {formatNumber(tweet.quotes)}
                                      </span>
                                    </a>
                                  )}

                                  {/* View on Twitter Link */}
                                  <a
                                    href={`https://x.com/i/status/${tweet.tweet_id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="ml-auto text-sm text-red hover:underline"
                                  >
                                    View on 𝕏
                                  </a>
                                </div>

                                {/* Additional Stats */}
                                <div className="mt-3 pt-3 border-t border-subtle-border">
                                  <div className="flex items-center justify-between text-xs text-tertiary-text">
                                    <span>Total Engagements</span>
                                    <span className="font-semibold text-primary-text">
                                      {formatNumberWithCommas(
                                        tweet.total_engagements,
                                      )}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </>
              ) : topTweetsData ? (
                <div className="flex items-center justify-center p-12 text-tertiary-text">
                  <div className="text-center">
                    <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No tweets found matching the current filters.</p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center p-12 text-tertiary-text">
                  <div className="text-center">
                    <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Top tweets data not available yet.</p>
                    <p className="text-sm mt-2">
                      Top tweets will appear here once tweets are created and
                      metrics are collected.
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
