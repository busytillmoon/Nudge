"use client";

import Link from "next/link";
import { Trophy, Users } from "@/components/icons";
import { useGradientFromImage } from "@/hooks/useDominantColor";
import { usdChainIcon } from "@/lib/helper";
import type { TwitterProfileMinimal } from "../types";

function Avatar({
  handle,
  profileImageUrl,
  size = 24,
}: {
  handle: string;
  profileImageUrl?: string | null;
  size?: number;
}) {
  const initials = handle.slice(0, 2).toUpperCase();
  const colors = [
    "bg-gradient-to-br from-green to-blue",
    "bg-gradient-to-br from-blue to-yellow",
    "bg-gradient-to-br from-yellow to-red",
    "bg-gradient-to-br from-red to-green",
    "bg-gradient-to-br from-green to-yellow",
    "bg-gradient-to-br from-blue to-red",
  ];
  const colorIndex = handle.length % colors.length;

  if (profileImageUrl) {
    return (
      <img
        src={profileImageUrl}
        alt={handle}
        className="rounded-full object-cover opacity-100 dark:opacity-50"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className={`rounded-full ${colors[colorIndex]} flex items-center justify-center shadow-lg`}
      style={{ width: size, height: size }}
    >
      <span className="text-inverse-text font-bold text-xs">{initials}</span>
    </div>
  );
}

export interface ProfileStatsCardProps {
  handle: string;
  title: string;
  profile?: TwitterProfileMinimal | null;
  totalCampaigns: number;
  totalParticipants: number;
  totalRewardsUsd: number;
  href: string;
  /** Optional label for second stat (default "Participants"). e.g. "Tasks finished" for creators. */
  participantsLabel?: string;
  /** If true, disables card clicks completely */
  disableClicks?: boolean;
}

export function ProfileStatsCard({
  handle,
  title,
  profile,
  totalCampaigns,
  totalParticipants,
  totalRewardsUsd,
  href,
  participantsLabel = "Participants",
  disableClicks = false,
}: ProfileStatsCardProps) {
  const profileImageUrl = profile?.profile_image_url;
  const gradientBg = useGradientFromImage(profileImageUrl ?? undefined);

  const rewardsLabel = totalRewardsUsd.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  // Format rewards similar to campaigns: show as "X USDC" instead of "$X rewards"
  const formattedRewards = totalRewardsUsd % 1 === 0
    ? totalRewardsUsd.toFixed(0)
    : totalRewardsUsd.toFixed(1);

  const cardContent = (
    <div
      className={`rounded-xl p-4 transition-all duration-200 relative overflow-hidden border border-card-border ${
        disableClicks
          ? "hover:scale-[1.02] hover:shadow-lg cursor-default bg-white dark:[background:var(--quest-gradient)]"
          : "hover:scale-[1.02] hover:shadow-lg cursor-pointer bg-white dark:[background:var(--quest-gradient)]"
      } h-full flex flex-col`}
      style={
        {
          "--quest-gradient": gradientBg,
        } as React.CSSProperties
      }
    >
        {/* Top Section - rewards pill (matches campaign card reward pill exactly) */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 flex-1">
            <div className="border border-neutral-border rounded-full px-1.5 py-0.5 flex items-center gap-2">
              <span className="text-primary-text text-sm font-bold flex items-center gap-1">
                <img
                  src={usdChainIcon("base")}
                  alt="USDC"
                  className="w-[18px] h-[18px] object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
                {formattedRewards} USDC
              </span>
            </div>
          </div>
        </div>

        {/* Title Section - improved typography hierarchy */}
        <div className="mb-3 flex items-start gap-3 flex-shrink-0">
          <div className="flex-1 min-w-0">
            <h3 className="text-primary-text text-xl sm:text-2xl font-semibold line-clamp-2 mb-1.5">
              {title || `@${handle}`}
            </h3>
            <span className="text-secondary-text text-sm truncate block">
              @{handle}
            </span>
          </div>
        </div>

        {/* Stats Section - improved layout and spacing */}
        <div className="space-y-2 relative mt-auto">
          <div className="flex items-start gap-4 flex-row justify-start">
            <div className="flex flex-row gap-4">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-secondary-text shrink-0" />
                <span className="text-secondary-text text-sm">
                  {totalCampaigns} Campaigns
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-secondary-text shrink-0" />
                <span className="text-secondary-text text-sm">
                  {totalParticipants} {participantsLabel}
                </span>
              </div>
            </div>
          </div>

          {/* Profile Image in Bottom Right - improved positioning and opacity */}
          <div className="absolute -bottom-6 -right-6">
            {profileImageUrl ? (
              <img
                src={profileImageUrl}
                alt={handle}
                className="w-20 h-20 rounded-full object-cover"
              />
            ) : (
              <Avatar handle={handle} profileImageUrl={null} size={80} />
            )}
          </div>
        </div>
      </div>
  );

  if (disableClicks) {
    return <div className="block h-full">{cardContent}</div>;
  }

  return (
    <Link href={href} className="block h-full">
      {cardContent}
    </Link>
  );
}
