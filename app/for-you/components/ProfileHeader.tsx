"use client";

import Image from "next/image";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import { formatCompactNumber } from "@/lib/utils";
import { Building2, TrendingUp, DollarSign, Users } from "@/components/icons";

interface ProfileHeaderProps {
  persona?: string;
  tokenStatus?: string;
  tokenSymbol?: string;
  followersCount?: number;
  smartFollowersCount?: number;
  onEditProfile?: () => void;
}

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

function getTokenStatusIcon(status?: string) {
  if (!status) return null;
  return <TrendingUp className="w-4 h-4" />;
}

function getTokenStatusLabel(status?: string) {
  switch (status) {
    case "pre-TGE":
      return "Pre-TGE";
    case "post-TGE":
      return "Post-TGE";
    default:
      return status || "—";
  }
}

export function ProfileHeader({
  persona,
  tokenStatus,
  tokenSymbol,
  followersCount,
  smartFollowersCount,
  onEditProfile,
}: ProfileHeaderProps) {
  const { getProfileImage, getDisplayName, getTwitterHandle } =
    useTwitterDatabaseSync();

  const handle = getTwitterHandle();

  return (
    <div className="surface-card flex flex-wrap items-center gap-6 rounded-2xl p-6">
      {/* Avatar + Name */}
      <div className="flex items-center gap-4">
        <div className="relative h-[72px] w-[72px] rounded-full overflow-hidden flex-shrink-0 border border-primary-border shadow-[var(--surface-shadow-sm)]">
          <Image
            src={getProfileImage()}
            alt={getDisplayName()}
            width={72}
            height={72}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.src = "/placeholder.svg?height=64&width=64";
            }}
          />
        </div>
        <div>
          <h2 className="text-lg font-bold text-primary-text">
            {getDisplayName()}
          </h2>
          {handle && (
            <p className="text-sm text-secondary-text">@{handle}</p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onEditProfile}
              className="table-chip inline-flex h-8 items-center justify-center rounded-full px-3 text-xs font-semibold text-primary-text"
            >
              Edit profile
            </button>
            {handle && (
              <a
                href={`https://x.com/${handle}`}
                target="_blank"
                rel="noopener noreferrer"
                className="table-chip inline-flex h-8 items-center justify-center rounded-full px-3 text-xs font-semibold text-primary-text"
              >
                View public profile
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="flex items-center divide-x divide-card-border ml-auto flex-wrap">
        {/* TYPE */}
        {persona && (
          <div className="text-center px-5">
            <p className="mb-1 text-sm uppercase tracking-[0.04em] text-tertiary-text">
              Type
            </p>
            <div className="flex items-center gap-1.5 text-primary-text justify-center">
              {getPersonaIcon(persona)}
              <span className="text-sm font-medium">
                {getPersonaLabel(persona)}
              </span>
            </div>
          </div>
        )}

        {/* TOKEN STATUS */}
        {tokenStatus && (
          <div className="text-center px-5">
            <p className="mb-1 text-sm uppercase tracking-[0.04em] text-tertiary-text">
              Token Status
            </p>
            <div className="flex items-center gap-1.5 text-primary-text justify-center">
              {getTokenStatusIcon(tokenStatus)}
              <span className="text-sm font-medium">
                {getTokenStatusLabel(tokenStatus)}
              </span>
            </div>
          </div>
        )}

        {/* CASHTAG */}
        {tokenSymbol && (
          <div className="text-center px-5">
            <p className="mb-1 text-sm uppercase tracking-[0.04em] text-tertiary-text">
              Cashtag
            </p>
            <div className="flex items-center gap-1.5 text-primary-text justify-center">
              <DollarSign className="w-4 h-4" />
              <span className="text-sm font-medium">${tokenSymbol}</span>
            </div>
          </div>
        )}

        {/* FOLLOWERS */}
        {followersCount !== undefined && (
          <div className="text-center px-5">
            <p className="mb-1 text-sm uppercase tracking-[0.04em] text-tertiary-text">
              Followers
            </p>
            <div className="text-primary-text">
              <span className="text-sm font-bold">
                {formatCompactNumber(followersCount)}
              </span>
              {smartFollowersCount !== undefined && smartFollowersCount > 0 && (
                <p className="text-xs text-secondary-text">
                  {formatCompactNumber(smartFollowersCount)} smarts
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
