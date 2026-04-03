"use client";

import { getClerkToken } from "@/lib/auth/clerk-token";
import { ScoreRing } from "./score-ring";
import { PillarCard } from "./pillar-card";
import { motion } from "framer-motion";
import {
  Eye,
  Heart,
  Loader2,
  MessageCircle,
  Repeat2,
  Sparkles,
  Shield,
  TrendingUp,
  Users,
  UserPlus,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
} from "@/components/icons";
import { useCallback, useEffect, useState } from "react";

interface ProfileAnalyticsData {
  total_score: number;
  tier: string;
  pillars: {
    content_impact: PillarData;
    community_strength: PillarData;
    momentum: PillarData;
    credibility: PillarData;
  };
  raw_metrics: {
    followers: number;
    smart_followers: number;
    verified_followers: number;
    kol_followers: number;
    trader_followers: number;
    posts_30d: number;
    total_likes_30d: number;
    total_replies_30d: number;
    total_retweets_30d: number;
    total_views_30d: number;
    engagement_rate_30d: number;
    follower_growth_pct: number;
    influencers_count: number;
    vcs_count: number;
  };
}

interface PillarData {
  score: number;
  max: number;
  sub_metrics: Record<
    string,
    { score: number; max: number; detail: string }
  >;
}

interface ProfileAnalyticsTabProps {
  activeHandle?: string;
}

function getTierColor(tier: string): string {
  switch (tier) {
    case "Elite":
      return "var(--green)";
    case "Authority":
      return "var(--green)";
    case "Rising":
      return "var(--yellow)";
    case "Growing":
      return "var(--yellow)";
    default:
      return "var(--red)";
  }
}

function getTierBgClass(tier: string): string {
  switch (tier) {
    case "Elite":
    case "Authority":
      return "bg-green-bg text-green";
    case "Rising":
    case "Growing":
      return "bg-yellow-bg text-yellow";
    default:
      return "bg-red-bg text-red";
  }
}

function getTierDescription(tier: string): string {
  switch (tier) {
    case "Elite":
      return "You're at the top. Keep compounding your advantage.";
    case "Authority":
      return "Strong profile with real influence. A few more moves and you'll be elite.";
    case "Rising":
      return "Gaining traction. Double down on what's working.";
    case "Growing":
      return "Building momentum. Focus on consistency and community engagement.";
    default:
      return "Early stage — fixing the basics unlocks faster, compounding growth.";
  }
}

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export function ProfileAnalyticsTab({ activeHandle }: ProfileAnalyticsTabProps) {
  const [data, setData] = useState<ProfileAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfileAnalytics = useCallback(async () => {
    if (!activeHandle) return;

    setLoading(true);
    setError(null);

    try {
      const token = await getClerkToken();
      if (!token) {
        setError("Authentication required");
        return;
      }

      const response = await fetch(
        `/api/user/analytics/${encodeURIComponent(activeHandle)}/dope-score`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const json = await response.json();
      if (json?.result) {
        setData(json.result);
      } else {
        setError("No score data available");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load score";
      setError(msg);
      console.error("Error fetching dope score:", err);
    } finally {
      setLoading(false);
    }
  }, [activeHandle]);

  useEffect(() => {
    fetchProfileAnalytics();
  }, [fetchProfileAnalytics]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-red" />
        <p className="text-sm text-secondary-text">Analyzing your Profile...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <p className="text-sm text-secondary-text">{error || "No data available"}</p>
        <button
          onClick={fetchProfileAnalytics}
          className="px-4 py-2 bg-red text-inverse-text rounded-lg text-sm hover:bg-[#C13838] transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  const { total_score, tier, pillars, raw_metrics } = data;
  const tierColor = getTierColor(tier);
  const tierBgClass = getTierBgClass(tier);
  const tierDesc = getTierDescription(tier);
  const growthPositive = raw_metrics.follower_growth_pct >= 0;

  const rawMetricItems = [
    {
      label: "Followers",
      value: formatCompact(raw_metrics.followers),
      icon: Users,
    },
    {
      label: "Posts (30d)",
      value: raw_metrics.posts_30d.toString(),
      icon: BarChart3,
    },
    {
      label: "Likes (30d)",
      value: formatCompact(raw_metrics.total_likes_30d),
      icon: Heart,
    },
    {
      label: "Replies (30d)",
      value: formatCompact(raw_metrics.total_replies_30d),
      icon: MessageCircle,
    },
    {
      label: "Reposts (30d)",
      value: formatCompact(raw_metrics.total_retweets_30d),
      icon: Repeat2,
    },
    {
      label: "Views (30d)",
      value: formatCompact(raw_metrics.total_views_30d),
      icon: Eye,
    },
    {
      label: "Growth",
      value: `${raw_metrics.follower_growth_pct >= 0 ? "+" : ""}${raw_metrics.follower_growth_pct}%`,
      icon: growthPositive ? ArrowUpRight : ArrowDownRight,
      color: growthPositive ? "text-green" : "text-red",
    },
  ];

  return (
    <div className="p-4 sm:p-0 space-y-4">
      {/* ── Hero Section: Community Score ── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="bg-secondary-bg rounded-2xl border border-subtle-border p-4 md:p-5 shadow-sm"
      >
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-8">
          {/* Score Ring — label above ring, no overlap */}
          <div className="flex-shrink-0 flex flex-col items-center">
            <ScoreRing score={total_score} />
          </div>

          {/* Divider on desktop for clear separation */}
          <div className="hidden md:block w-px self-stretch bg-subtle-border flex-shrink-0" aria-hidden />

          {/* Score Info */}
          <div className="flex-1 min-w-0 text-center md:text-left space-y-2.5">
            {/* Tier + growth */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span
                className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${tierBgClass}`}
              >
                {tier}
              </span>
              {raw_metrics.follower_growth_pct !== 0 && (
                <span
                  className={`inline-flex items-center gap-1 text-sm font-semibold ${
                    growthPositive ? "text-green" : "text-red"
                  }`}
                >
                  {growthPositive ? (
                    <ArrowUpRight className="w-4 h-4 flex-shrink-0" />
                  ) : (
                    <ArrowDownRight className="w-4 h-4 flex-shrink-0" />
                  )}
                  {Math.abs(raw_metrics.follower_growth_pct)}% in 30d
                </span>
              )}
            </div>

            {/* Description */}
            <p className="text-primary-text text-sm font-medium leading-snug max-w-md mx-auto md:mx-0">
              {tierDesc}
            </p>

            {/* Quick stats */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-0.5 text-sm text-secondary-text">
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-tertiary-text flex-shrink-0" />
                {formatCompact(raw_metrics.followers)} followers
              </span>
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-tertiary-text flex-shrink-0" />
                {formatCompact(raw_metrics.smart_followers)} smart
              </span>
              <span className="flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5 text-tertiary-text flex-shrink-0" />
                {formatCompact(raw_metrics.kol_followers)} KOLs
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ── Pillar Cards Grid ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <PillarCard
          title="Content Impact"
          icon={Sparkles}
          score={pillars.content_impact.score}
          max={pillars.content_impact.max}
          subMetrics={pillars.content_impact.sub_metrics}
          index={0}
        />
        <PillarCard
          title="Community"
          icon={Users}
          score={pillars.community_strength.score}
          max={pillars.community_strength.max}
          subMetrics={pillars.community_strength.sub_metrics}
          index={1}
        />
        <PillarCard
          title="Momentum"
          icon={TrendingUp}
          score={pillars.momentum.score}
          max={pillars.momentum.max}
          subMetrics={pillars.momentum.sub_metrics}
          index={2}
        />
        <PillarCard
          title="Credibility"
          icon={Shield}
          score={pillars.credibility.score}
          max={pillars.credibility.max}
          subMetrics={pillars.credibility.sub_metrics}
          index={3}
        />
      </div>

      {/* ── Raw Metrics Strip ── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8, duration: 0.4 }}
        className="bg-secondary-bg rounded-xl border border-subtle-border p-3 md:p-4"
      >
        <h3 className="text-xs font-semibold text-tertiary-text uppercase tracking-wider mb-2">
          30-Day Activity
        </h3>
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-2 sm:gap-3">
          {rawMetricItems.map((item) => {
            const MetricIcon = item.icon;
            return (
              <div key={item.label} className="text-center space-y-0.5">
                <MetricIcon className="w-4 h-4 mx-auto text-tertiary-text" />
                <p
                  className={`text-sm font-bold ${
                    item.color || "text-primary-text"
                  }`}
                >
                  {item.value}
                </p>
                <p className="text-2xs text-tertiary-text">{item.label}</p>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
