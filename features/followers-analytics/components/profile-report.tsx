"use client";

import { cn } from "@/lib/utils";
import {
  ChevronDown,
  ChevronRight,
  FileText,
  Users,
  CheckCircle2,
  MapPin,
  Zap,
  Brain,
  TrendingUp,
  Bot,
  Crown,
  Briefcase,
  Bookmark,
  BarChart3,
  Globe,
  Plus,
} from "@/components/icons";
import React, { useState, useMemo } from "react";

// ============================================================
// Types
// ============================================================

interface ReportItem {
  id: string;
  label: string;
  value?: number | string | null;
  percentage?: number | null;
  icon?: React.ReactNode;
  children?: ReportItem[];
  status?: "healthy" | "warning" | "critical" | "neutral";
  description?: string;
  isActionable?: boolean;
}

interface ProfileReportProps {
  data: any; // The transformed API data
  className?: string;
}

// ============================================================
// Helper Functions
// ============================================================

const formatNumber = (num: number | string | null | undefined): string => {
  if (num === null || num === undefined) return "-";
  if (typeof num === "string") return num;
  return num.toLocaleString();
};

const calculatePercentage = (part: number, total: number): number | null => {
  if (!total || total === 0) return null;
  return Math.round((part / total) * 100 * 10) / 10;
};

const getStatusColor = (status?: string): string => {
  switch (status) {
    case "healthy":
      return "text-green-500";
    case "warning":
      return "text-yellow-500";
    case "critical":
      return "text-red-500";
    default:
      return "text-secondary-text";
  }
};

const getStatusBadge = (status?: string): React.ReactNode => {
  if (!status || status === "neutral") return null;
  
  const colors = {
    healthy: "bg-green-500/10 text-green-500 border-green-500/20",
    warning: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
    critical: "bg-red-500/10 text-red-500 border-red-500/20",
  };
  
  const labels = {
    healthy: "Good",
    warning: "Needs Attention",
    critical: "Critical",
  };
  
  return (
    <span className={cn(
      "text-2xs px-1.5 py-0.5 rounded border ml-2",
      colors[status as keyof typeof colors]
    )}>
      {labels[status as keyof typeof labels]}
    </span>
  );
};

// ============================================================
// ReportRow Component - Recursive tree row (Notion-style)
// ============================================================

interface ReportRowProps {
  item: ReportItem;
  depth: number;
  defaultExpanded?: boolean;
}

const ReportRow: React.FC<ReportRowProps> = ({ item, depth, defaultExpanded = false }) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded || depth === 0);
  const hasChildren = item.children && item.children.length > 0;
  
  const paddingLeft = depth * 20;
  
  return (
    <>
      <div
        className={cn(
          "group grid grid-cols-[1fr_200px_100px] items-center py-2.5 px-3 hover:bg-tertiary-bg/50 transition-colors border-b border-subtle-border/50",
          depth === 0 && "bg-tertiary-bg/30"
        )}
      >
        {/* Task Column */}
        <div 
          className="flex items-center gap-1.5 min-w-0"
          style={{ paddingLeft: `${paddingLeft}px` }}
        >
          {/* Expand/Collapse Toggle */}
          <button
            onClick={() => hasChildren && setIsExpanded(!isExpanded)}
            className={cn(
              "w-5 h-5 flex items-center justify-center rounded hover:bg-tertiary-bg transition-colors flex-shrink-0",
              !hasChildren && "opacity-0 pointer-events-none"
            )}
          >
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5 text-tertiary-text" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-tertiary-text" />
            )}
          </button>
          
          {/* Icon */}
          <div className="w-5 h-5 flex items-center justify-center flex-shrink-0 text-tertiary-text">
            {item.icon || <FileText className="w-4 h-4" />}
          </div>
          
          {/* Label */}
          <span className={cn(
            "text-sm truncate",
            depth === 0 ? "font-medium text-primary-text" : "text-secondary-text"
          )}>
            {item.label}
          </span>
          
          {/* Value Badge (inline for parent items) */}
          {item.value !== null && item.value !== undefined && (
            <span className="text-sm font-semibold text-primary-text ml-1 tabular-nums">
              {formatNumber(item.value)}
            </span>
          )}
          {item.percentage !== null && item.percentage !== undefined && (
            <span className="text-xs text-tertiary-text ml-1 tabular-nums">
              ({item.percentage}%)
            </span>
          )}
        </div>
        
        {/* Why Column */}
        <div className="text-xs text-secondary-text truncate px-2">
          {item.description || (depth === 0 ? "Account-level growth outcome" : "")}
        </div>
        
        {/* Actionable Column */}
        <div className="flex items-center justify-center">
          {item.isActionable ? (
            <span className="text-xs font-medium text-green-500">Yes</span>
          ) : (
            <span className="text-xs text-tertiary-text">-</span>
          )}
        </div>
      </div>
      
      {/* Children */}
      {hasChildren && isExpanded && (
        <div className="animate-in slide-in-from-top-1 duration-150">
          {item.children!.map((child) => (
            <ReportRow
              key={child.id}
              item={child}
              depth={depth + 1}
              defaultExpanded={depth < 1}
            />
          ))}
        </div>
      )}
    </>
  );
};

// ============================================================
// Main ProfileReport Component
// ============================================================

export const ProfileReport: React.FC<ProfileReportProps> = ({ data, className }) => {
  // Transform the API data into hierarchical report structure
  const reportData = useMemo((): ReportItem[] => {
    if (!data) return [];
    
    const totalFollowers = data.followers?.total || 0;
    const verifiedTotal = data.verified?.total || 0;
    const kolsTotal = data.kols?.total || 0;
    const smartsTotal = data.smarts?.total || 0;
    const tradersTotal = data.traders?.total || 0;
    
    // Build location breakdown from geographical_breakdown
    const buildLocationChildren = (breakdown: Record<string, number> | null): ReportItem[] => {
      if (!breakdown) return [];
      
      return Object.entries(breakdown)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10) // Top 10 countries
        .map(([country, count]) => ({
          id: `location-${country}`,
          label: country,
          value: count,
          percentage: calculatePercentage(count, totalFollowers),
          icon: <Globe className="w-4 h-4" />,
          description: "Regional presence",
        }));
    };
    
    // Build the hierarchical structure
    const items: ReportItem[] = [
      {
        id: "followers",
        label: "Followers",
        value: totalFollowers,
        icon: <Users className="w-4 h-4" />,
        description: "Account-level growth outcome",
        isActionable: true,
        children: [
          {
            id: "verified-followers",
            label: "Verified Followers",
            value: verifiedTotal,
            percentage: calculatePercentage(verifiedTotal, totalFollowers),
            icon: <CheckCircle2 className="w-4 h-4" />,
            description: "Trust & credibility signal",
            isActionable: true,
          },
          {
            id: "location",
            label: "Location (Regional Followers)",
            value: null,
            icon: <MapPin className="w-4 h-4" />,
            description: "Geographic distribution",
            children: buildLocationChildren(data.followers?.geographical_breakdown),
          },
          {
            id: "actively-engaging",
            label: "Actively Engaging Followers",
            value: smartsTotal, // Using smart followers as proxy
            percentage: calculatePercentage(smartsTotal, totalFollowers),
            icon: <Zap className="w-4 h-4" />,
            description: "Active community members",
          },
          {
            id: "smart-accounts",
            label: "% Smart Accounts",
            value: smartsTotal,
            percentage: calculatePercentage(smartsTotal, totalFollowers),
            icon: <Brain className="w-4 h-4" />,
            description: "Quality audience indicator",
          },
          {
            id: "traders",
            label: "% Traders",
            value: tradersTotal,
            percentage: calculatePercentage(tradersTotal, totalFollowers),
            icon: <TrendingUp className="w-4 h-4" />,
            description: "Active market participants",
          },
          {
            id: "bots",
            label: "% Bots",
            value: null, // Not available in current API
            percentage: null,
            icon: <Bot className="w-4 h-4" />,
            description: "Coming soon",
          },
          {
            id: "value-accounts",
            label: "Low/Mid/High Value Accounts",
            value: null,
            icon: <BarChart3 className="w-4 h-4" />,
            description: "Audience quality tiers",
            children: [
              {
                id: "high-value",
                label: "High Value (KOLs + Verified)",
                value: kolsTotal + verifiedTotal,
                percentage: calculatePercentage(kolsTotal + verifiedTotal, totalFollowers),
                icon: <Crown className="w-4 h-4" />,
                description: "Premium audience segment",
              },
              {
                id: "mid-value",
                label: "Mid Value (Smart + Traders)",
                value: smartsTotal + tradersTotal,
                percentage: calculatePercentage(smartsTotal + tradersTotal, totalFollowers),
                icon: <TrendingUp className="w-4 h-4" />,
                description: "Engaged audience segment",
              },
              {
                id: "low-value",
                label: "Low Value (Others)",
                value: Math.max(0, totalFollowers - kolsTotal - verifiedTotal - smartsTotal - tradersTotal),
                percentage: calculatePercentage(
                  Math.max(0, totalFollowers - kolsTotal - verifiedTotal - smartsTotal - tradersTotal),
                  totalFollowers
                ),
                icon: <Users className="w-4 h-4" />,
                description: "General audience",
              },
            ],
          },
          {
            id: "micro-kols",
            label: "Micro KOLs",
            value: kolsTotal,
            percentage: calculatePercentage(kolsTotal, totalFollowers),
            icon: <Crown className="w-4 h-4" />,
            description: "Influencer reach potential",
          },
          {
            id: "cxos",
            label: "CXOs / Number of CEOs",
            value: null, // Not available in current API
            percentage: null,
            icon: <Briefcase className="w-4 h-4" />,
            description: "Coming soon",
          },
          {
            id: "saved-posts",
            label: "Saved Posts",
            value: null, // Not available in current API
            percentage: null,
            icon: <Bookmark className="w-4 h-4" />,
            description: "Coming soon",
          },
        ],
      },
    ];
    
    return items;
  }, [data]);

  if (!data) {
    return (
      <div className={cn("bg-secondary-bg rounded-lg border border-subtle-border p-8 text-center", className)}>
        <p className="text-secondary-text">No data available for report</p>
      </div>
    );
  }

  return (
    <div className={cn("bg-secondary-bg rounded-lg border border-subtle-border overflow-hidden", className)}>
      {/* Table Header - Notion Style */}
      <div className="grid grid-cols-[1fr_200px_100px] items-center px-3 py-2 border-b border-subtle-border bg-tertiary-bg/50">
        <div className="flex items-center gap-2 text-xs font-medium text-tertiary-text uppercase tracking-wide">
          <span className="text-xs">Aa</span>
          <span>Task</span>
        </div>
        <div className="flex items-center gap-1 text-xs font-medium text-tertiary-text px-2">
          <span>=</span>
          <span>Why?</span>
        </div>
        <div className="flex items-center justify-center gap-1 text-xs font-medium text-tertiary-text">
          <span>=</span>
          <span>Actionable</span>
        </div>
      </div>
      
      {/* Report Rows */}
      <div>
        {reportData.map((item) => (
          <ReportRow key={item.id} item={item} depth={0} defaultExpanded />
        ))}
      </div>
      
      {/* Add New Sub-item Row */}
      <div className="flex items-center gap-2 px-3 py-2.5 text-tertiary-text hover:bg-tertiary-bg/30 transition-colors cursor-pointer border-t border-subtle-border/50">
        <Plus className="w-4 h-4" />
        <span className="text-sm">New sub-item</span>
      </div>
      
      {/* Footer - API Suggestions */}
      <div className="px-4 py-3 bg-tertiary-bg/20 border-t border-subtle-border">
        <p className="text-xs text-tertiary-text">
          <span className="font-medium text-secondary-text">💡 Suggested API additions:</span>{" "}
          Bot detection %, CXO/CEO count, Saved posts count, Account value scoring, Engagement rate by segment
        </p>
      </div>
    </div>
  );
};

// ============================================================
// API Suggestions for Backend Team
// ============================================================

/**
 * SUGGESTED API ENHANCEMENTS:
 * 
 * The current API provides good foundational data. Here are suggestions for additional fields:
 * 
 * 1. BOT DETECTION:
 *    - bot_count: number
 *    - bot_percentage: number
 *    - bot_confidence_score: number (0-100)
 * 
 * 2. ACCOUNT VALUE SCORING:
 *    - high_value_accounts: { count: number, criteria: string[] }
 *    - mid_value_accounts: { count: number, criteria: string[] }
 *    - low_value_accounts: { count: number, criteria: string[] }
 *    - value_score_breakdown: { score: number, factors: string[] }[]
 * 
 * 3. EXECUTIVE/INFLUENCER DATA:
 *    - cxo_count: number (C-level executives)
 *    - founder_count: number
 *    - investor_count: number
 *    - influencer_tiers: { micro: number, macro: number, mega: number }
 * 
 * 4. ENGAGEMENT METRICS:
 *    - actively_engaging_30d: number (engaged in last 30 days)
 *    - dormant_followers: number (no activity in 90+ days)
 *    - engagement_rate_by_segment: { kol: number, verified: number, smart: number, trader: number }
 * 
 * 5. CONTENT INTERACTION:
 *    - saved_posts_count: number
 *    - bookmarked_by_count: number
 *    - shared_content_count: number
 * 
 * 6. GROWTH METRICS:
 *    - follower_growth_7d: number
 *    - follower_growth_30d: number
 *    - churn_rate_30d: number
 *    - quality_score_trend: number[] (last 7 days)
 * 
 * Example enhanced API response structure:
 * {
 *   followers: {
 *     total: 3340,
 *     category_ranking: "Top 32%",
 *     growth: { "7d": 45, "30d": 180, "90d": 520 },
 *     quality_score: 72,
 *     segments: {
 *       verified: { count: 1050, percentage: 31.4 },
 *       kols: { count: 269, percentage: 8.1 },
 *       smart: { count: 106, percentage: 3.2 },
 *       traders: { count: 300, percentage: 9.0 },
 *       bots: { count: 45, percentage: 1.3 },
 *       dormant: { count: 890, percentage: 26.6 },
 *     },
 *     value_distribution: {
 *       high: { count: 450, percentage: 13.5 },
 *       mid: { count: 1200, percentage: 35.9 },
 *       low: { count: 1690, percentage: 50.6 },
 *     },
 *     executives: {
 *       cxo: 12,
 *       founders: 34,
 *       investors: 28,
 *     },
 *     engagement: {
 *       active_30d: 1250,
 *       dormant_90d: 890,
 *       avg_engagement_rate: 4.2,
 *     },
 *   }
 * }
 */

export default ProfileReport;

