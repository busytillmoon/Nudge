"use client";

import { useMemo } from "react";
import { useEngagementMetrics } from "../api/index";
import type { AccountMetric, QuestDateInfo } from "../types";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import { useDominantColor } from "@/hooks/useDominantColor";
import { HeaderBackground } from "@/components/HeaderBackground";
import { formatCompactNumber } from "@/lib/utils";
import {
  Loader2,
  Users,
  UserPlus,
  TrendingUp,
  FileText,
  ArrowLeft,
  Building2,
  DollarSign,
  Pencil,
  Globe,
} from "@/components/icons";
import Image from "next/image";
import Link from "next/link";

export type EngagementHeaderBrandProfile = {
  name?: string;
  profile_image_url?: string;
};

export type EngagementHeaderBackLink = {
  href: string;
  label: string;
};

export type EngagementHeaderCuratedData = {
  persona?: string;
  tokenStatus?: string;
  tokenSymbol?: string;
  followersCount?: number;
  smartFollowersCount?: number;
};

type EngagementHeaderProps = {
  /** When provided (e.g. studio/brands/[handle]), show engagement for this handle */
  handle?: string;
  /** When viewing a brand, pass profile for display name and image */
  brandProfile?: EngagementHeaderBrandProfile;
  /** Optional back link rendered inside the header card (e.g. "Back to brands") */
  backLink?: EngagementHeaderBackLink;
  /** When provided (e.g. for-you page), use curated data instead of engagement metrics */
  curatedData?: EngagementHeaderCuratedData;
  /** When provided (e.g. for-you), show Edit profile / View public profile links */
  onEditProfile?: () => void;
};

function getPersonaIcon(persona?: string) {
  switch (persona) {
    case "project":
      return <Building2 className="w-4 h-4" />;
    case "founder":
      return <Building2 className="w-4 h-4" />;
    case "creator":
      return <Users className="w-4 h-4" />;
    default:
      return <Building2 className="w-4 h-4" />;
  }
}

function getPersonaLabel(persona?: string) {
  switch (persona) {
    case "project":
      return "Project";
    case "founder":
      return "Founder";
    case "creator":
      return "Creator";
    case "agency":
      return "Agency";
    case "marketeer":
      return "Marketeer";
    case "kol":
      return "KOL";
    default:
      return persona || "—";
  }
}

function getTokenStatusLabel(status?: string) {
  switch (status) {
    case "pre-TGE":
    case "pre-tge":
      return "Pre-TGE";
    case "post-TGE":
    case "post-tge":
      return "Post-TGE";
    default:
      return status || "—";
  }
}

export function EngagementHeader({
  handle: handleProp,
  brandProfile,
  backLink,
  curatedData,
  onEditProfile,
}: EngagementHeaderProps = {}) {
  const useCuratedMode = !!curatedData;
  const { data: metrics, isLoading, error } = useEngagementMetrics(
    handleProp,
    { enabled: !useCuratedMode }
  );
  const { getProfileImage, getDisplayName, getTwitterHandle } = useTwitterDatabaseSync();
  const profileImage = brandProfile?.profile_image_url ?? getProfileImage();
  const { dominantColor } = useDominantColor(profileImage || "");

  // Cursor trail color from dominant color (same as project-header-card)
  const cursorColor = useMemo(() => {
    if (!dominantColor || dominantColor === "#000000") {
      return "hsla(0, 50%, 50%, 0.28)";
    }
    const hex = dominantColor.replace("#", "");
    const r = parseInt(hex.slice(0, 2), 16) / 255;
    const g = parseInt(hex.slice(2, 4), 16) / 255;
    const b = parseInt(hex.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    if (max !== min) {
      const d = max - min;
      switch (max) {
        case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
        case g: h = ((b - r) / d + 2) / 6; break;
        case b: h = ((r - g) / d + 4) / 6; break;
      }
    }
    return `hsla(${Math.round(h * 360)}, 50%, 50%, 0.28)`;
  }, [dominantColor]);

  // Same gradient as project-header-card: radial from dominant color, red fallback
  const getGradientBackground = () => {
    if (!dominantColor || dominantColor === "#000000") {
      return "radial-gradient(ellipse at center top, rgba(219, 68, 70, 0.3) 0%, rgba(219, 68, 70, 0.2) 25%, rgba(219, 68, 70, 0.15) 40%, rgba(219, 68, 70, 0.1) 70%, transparent 85%)";
    }
    const hex = dominantColor;
    const rgb = parseInt(hex.slice(1), 16);
    const r = (rgb >> 16) & 255;
    const g = (rgb >> 8) & 255;
    const b = rgb & 255;
    const brightness = (r + g + b) / 3;
    const isDarkColor = brightness < 100;
    if (isDarkColor) {
      const lightenFactor = 1.8;
      const lightR = Math.min(255, Math.round(r * lightenFactor));
      const lightG = Math.min(255, Math.round(g * lightenFactor));
      const lightB = Math.min(255, Math.round(b * lightenFactor));
      const lightHex = `#${lightR.toString(16).padStart(2, "0")}${lightG.toString(16).padStart(2, "0")}${lightB.toString(16).padStart(2, "0")}`;
      return `radial-gradient(ellipse at center top, ${lightHex}70 0%, ${lightHex}50 25%, ${lightHex}30 40%, ${hex}20 70%, transparent 85%)`;
    }
    return `radial-gradient(ellipse at center top, ${hex}30 0%, ${hex}20 25%, ${hex}15 50%, transparent 80%)`;
  };

  const gradientBg = getGradientBackground();
  const particleColor = dominantColor && dominantColor !== "#000000" ? dominantColor : "#DB4446";

  if (!useCuratedMode && isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-secondary-text" />
      </div>
    );
  }

  if (!useCuratedMode && (error || !metrics)) {
    return null;
  }

  // Safely access account_metrics - handle empty array or undefined
  const latestMetrics: Partial<AccountMetric> =
    metrics?.account_metrics && metrics.account_metrics.length > 0
      ? metrics.account_metrics[0]
      : {};
  const displayName = brandProfile?.name ?? getDisplayName();
  const handle =
    handleProp ?? (useCuratedMode ? getTwitterHandle() : metrics?.handle ?? getTwitterHandle());

  return (
    <HeaderBackground
      gradientBg={gradientBg}
      particleColor={particleColor}
      cursorColor={cursorColor}
      className="min-h-[180px]"
    >
      {/* Main Content Area - centered, same max-width as rest of page */}
      <div className="relative pb-4 z-10">
        <div className="w-full">
          <div className="p-3 sm:p-4 md:p-5">
            {backLink && (
              <Link
                href={backLink.href}
                className="inline-flex items-center gap-2 text-secondary-text hover:text-primary-text text-sm mb-3"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" /> {backLink.label}
              </Link>
            )}
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
              {/* Left Section - Profile Image */}
              <div className="flex-shrink-0 lg:w-48 flex items-center justify-center">
                <div className="relative w-full max-w-[120px]">
                  <div className="relative flex flex-col items-center">
                    <div className="relative w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 flex items-center justify-center mb-2">
                      {profileImage ? (
                        <div className="w-full h-full rounded-lg border-2 border-primary-border bg-secondary-bg flex items-center justify-center overflow-hidden">
                          <Image
                            src={profileImage}
                            alt={displayName || "Profile"}
                            width={96}
                            height={96}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        </div>
                      ) : (
                        <div className="w-full h-full rounded-full border-2 border-primary-border bg-secondary-bg flex items-center justify-center">
                          <span className="text-xl sm:text-2xl md:text-3xl font-bold text-primary-text">
                            {displayName?.charAt(0).toUpperCase() || "U"}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Section - Content */}
              <div className="flex-1 space-y-2 min-w-0">
                {/* Handle / X link */}
                

                {/* Title with Sparkles */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-6 flex-wrap">
                    <h1 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold text-primary-text break-words">
                      {displayName || "User"}
                    </h1>
                    {handle && (
                      <a
                        href={`https://x.com/${handle}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-secondary-text hover:text-primary-text text-xs transition-colors"
                      >
                        <span>@{handle}</span>
                        <span className="text-tertiary-text">→</span>
                      </a>
                    )}
                  </div>
                  {/* Edit profile / View public profile - when onEditProfile provided (e.g. for-you) */}
                  {onEditProfile && (
                    <div className="flex items-center gap-3 mt-1">
                      <button
                        onClick={onEditProfile}
                        className="text-xs text-red hover:underline flex items-center gap-1"
                      >
                        <Pencil className="w-3 h-3" />
                        Edit profile
                      </button>
                      {handle && (
                        <a
                          href={`https://x.com/${handle}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-red hover:underline flex items-center gap-1"
                        >
                          <Globe className="w-3 h-3" />
                          View public profile
                        </a>
                      )}
                    </div>
                  )}
                </div>

                {/* Statistics - Curated mode (Type, Token Status, Cashtag, Followers) or Engagement mode */}
                {useCuratedMode ? (
                  <div className="flex items-center divide-x divide-primary-border/50 flex-wrap gap-x-0">
                    {curatedData?.persona && (
                      <div className="text-center px-4 py-1 pr-5">
                        <p className="text-2xs uppercase tracking-wider text-tertiary-text mb-0.5">
                          Type
                        </p>
                        <div className="flex items-center gap-1.5 text-primary-text justify-center">
                          {getPersonaIcon(curatedData.persona)}
                          <span className="text-sm font-medium">
                            {getPersonaLabel(curatedData.persona)}
                          </span>
                        </div>
                      </div>
                    )}
                    {curatedData?.tokenStatus && (
                      <div className="text-center px-5 py-1">
                        <p className="text-2xs uppercase tracking-wider text-tertiary-text mb-0.5">
                          Token Status
                        </p>
                        <div className="flex items-center gap-1.5 text-primary-text justify-center">
                          <TrendingUp className="w-4 h-4" />
                          <span className="text-sm font-medium">
                            {getTokenStatusLabel(curatedData.tokenStatus)}
                          </span>
                        </div>
                      </div>
                    )}
                    {curatedData?.tokenSymbol && (
                      <div className="text-center px-5 py-1">
                        <p className="text-2xs uppercase tracking-wider text-tertiary-text mb-0.5">
                          Cashtag
                        </p>
                        <div className="flex items-center gap-1.5 text-primary-text justify-center">
                          <DollarSign className="w-4 h-4" />
                          <span className="text-sm font-medium">
                            ${curatedData.tokenSymbol}
                          </span>
                        </div>
                      </div>
                    )}
                    {curatedData?.followersCount !== undefined && (
                      <div className="text-center px-5 py-1">
                        <p className="text-2xs uppercase tracking-wider text-tertiary-text mb-0.5">
                          Followers
                        </p>
                        <div className="text-primary-text">
                          <span className="text-sm font-bold">
                            {formatCompactNumber(curatedData.followersCount)}
                          </span>
                          {curatedData.smartFollowersCount !== undefined &&
                            curatedData.smartFollowersCount > 0 && (
                              <p className="text-2xs text-secondary-text">
                                {formatCompactNumber(curatedData.smartFollowersCount)} smarts
                              </p>
                            )}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 sm:gap-3 md:gap-4 flex-wrap">
                    {latestMetrics.followers_count != null && (
                      <div className="flex items-center gap-1 sm:gap-1.5 text-secondary-text shrink-0">
                        <Users className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" />
                        <span className="text-2xs sm:text-xs font-medium whitespace-nowrap">
                          {latestMetrics.followers_count.toLocaleString()} Followers
                        </span>
                      </div>
                    )}
                    {latestMetrics.followings_count != null && (
                      <div className="flex items-center gap-1 sm:gap-1.5 text-secondary-text shrink-0">
                        <UserPlus className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" />
                        <span className="text-2xs sm:text-xs font-medium whitespace-nowrap">
                          {latestMetrics.followings_count.toLocaleString()} Following
                        </span>
                      </div>
                    )}
                    {latestMetrics.smart_followers_count != null && (
                      <div className="flex items-center gap-1 sm:gap-1.5 text-secondary-text shrink-0">
                        <TrendingUp className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" />
                        <span className="text-2xs sm:text-xs font-medium whitespace-nowrap">
                          {latestMetrics.smart_followers_count.toLocaleString()} Smart Followers
                        </span>
                      </div>
                    )}
                    {latestMetrics.engagement_score != null && (
                      <div className="flex items-center gap-1 sm:gap-1.5 text-secondary-text shrink-0">
                        <TrendingUp className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" />
                        <span className="text-2xs sm:text-xs font-medium whitespace-nowrap">
                          {latestMetrics.engagement_score.toFixed(2)} Engagement Score
                        </span>
                      </div>
                    )}
                    {metrics && metrics.quest_dates.length > 0 && (
                      <div className="flex items-center gap-1 sm:gap-1.5 text-secondary-text shrink-0">
                        <FileText className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" />
                        <span className="text-2xs sm:text-xs font-medium whitespace-nowrap">
                          {metrics.quest_dates.filter((q: QuestDateInfo) => q.status === "active").length} Active Quests
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </HeaderBackground>
  );
}
