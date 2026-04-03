"use client";

import { Card } from "@/components/ui/card";
import { AnalyticsData } from "../../types";
import { formatNumber } from "@/lib/utils";
import { Eye, Heart, MessageSquare, UserCheck, Share2, Bookmark, Repeat2 } from "@/components/icons";
import { motion } from "framer-motion";

interface EngagementMetricsProps {
  analytics: AnalyticsData;
}

// Animated icon wrapper component
function AnimatedIcon({ 
  icon: Icon, 
  className,
  animationType = 'pulse'
}: { 
  icon: React.ComponentType<{ className?: string }>; 
  className?: string;
  animationType?: 'pulse' | 'rotate' | 'bounce' | 'scale';
}) {
  const animations = {
    pulse: {
      scale: [1, 1.1, 1],
      transition: {
        duration: 2,
        repeat: Infinity,
      },
    },
    rotate: {
      rotate: [0, 360],
      transition: {
        duration: 3,
        repeat: Infinity,
      },
    },
    bounce: {
      y: [0, -4, 0],
      transition: {
        duration: 1.5,
        repeat: Infinity,
      },
    },
    scale: {
      scale: [1, 1.15, 1],
      transition: {
        duration: 2.5,
        repeat: Infinity,
      },
    },
  };

  // @ts-ignore - framer-motion animation types are compatible at runtime
  const animationValue = animations[animationType];
  
  return (
    <motion.div animate={animationValue}>
      <Icon className={className} />
    </motion.div>
  );
}

export function EngagementMetrics({ analytics }: EngagementMetricsProps) {
  const metrics = [
    {
      label: "Impressions",
      value: formatNumber(analytics.impressions),
      icon: Eye,
      color: "text-blue",
      animationType: "pulse" as const,
    },
    {
      label: "Engagement Rate",
      value: `${analytics.engagement_rate}%`,
      icon: Heart,
      color: "text-green",
      animationType: "pulse" as const,
    },
    {
      label: "Engagements",
      value: formatNumber(analytics.engagements),
      icon: Heart,
      color: "text-red",
      animationType: "pulse" as const,
    },
    {
      label: "Profile Visits",
      value: formatNumber(analytics.profile_visits),
      icon: UserCheck,
      color: "text-purple-500",
      animationType: "scale" as const,
    },
    {
      label: "Verified Followers",
      value: analytics.verified_followers,
      icon: UserCheck,
      color: "text-blue",
      animationType: "scale" as const,
    },
    {
      label: "Replies",
      value: formatNumber(analytics.replies),
      icon: MessageSquare,
      color: "text-secondary-text",
      animationType: "bounce" as const,
    },
    {
      label: "Likes",
      value: formatNumber(analytics.likes),
      icon: Heart,
      color: "text-red",
      animationType: "pulse" as const,
    },
    {
      label: "Reposts",
      value: formatNumber(analytics.reposts),
      icon: Repeat2,
      color: "text-green",
      animationType: "rotate" as const,
    },
    {
      label: "Bookmarks",
      value: formatNumber(analytics.bookmarks),
      icon: Bookmark,
      color: "text-yellow",
      animationType: "scale" as const,
    },
    {
      label: "Shares",
      value: formatNumber(analytics.shares),
      icon: Share2,
      color: "text-blue",
      animationType: "bounce" as const,
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
      {metrics.map((metric, index) => {
        const Icon = metric.icon;
        return (
          <Card
            key={metric.label}
            className="bg-secondary-bg border-neutral-border hover:scale-[1.02] transition-all duration-200 animate-scale-in"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <div className="p-4 space-y-2">
              <div className="flex items-center gap-2 text-secondary-text">
                <AnimatedIcon icon={Icon} className={`w-4 h-4 ${metric.color}`} animationType={metric.animationType} />
                <span className="text-xs font-medium">{metric.label}</span>
              </div>
              <div className="text-2xl font-bold text-primary-text">
                {metric.value}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

