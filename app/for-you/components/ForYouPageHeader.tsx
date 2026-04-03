"use client";

import Image from "next/image";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import { formatCompactNumber } from "@/lib/utils";
import { getBestProfileImageUrl } from "@/lib/profile-image";

export type ForYouPageHeaderProps = {
  individualRole?: string;
  tokenStatus?: string;
  tokenSymbol?: string;
  followersCount?: number;
  smartFollowersCount?: number;
  countryCode?: string;
  onEditProfile?: () => void;
};

export function ForYouPageHeader({
  followersCount,
  smartFollowersCount,
  onEditProfile,
}: ForYouPageHeaderProps) {
  const { getProfileImage, getDisplayName, getTwitterHandle } =
    useTwitterDatabaseSync();

  const profileImage = getProfileImage();
  const displayProfileImage = getBestProfileImageUrl(profileImage) ?? profileImage;
  const displayName = getDisplayName() || "User";
  const handle = getTwitterHandle();

  const actionButtonClassName =
    "inline-flex h-9 items-center justify-center rounded-full border border-subtle-border bg-secondary-bg/70 px-4 text-sm font-semibold text-primary-text transition-colors hover:bg-tertiary-bg";
  const kpiValueClassName =
    "text-xl font-heading font-medium tracking-[-0.01em] text-primary-text";

  return (
    <div className="w-full">
      <div className="pt-0 pb-0">
        <div className="px-1 py-1 sm:px-1">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
            {/* Left: Avatar + Name, Handle, Action links */}
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="relative h-[72px] w-[72px] rounded-2xl overflow-hidden flex-shrink-0 border border-primary-border bg-secondary-bg shadow-[var(--surface-shadow-sm)] sm:h-[90px] sm:w-[90px]">
                <Image
                  src={displayProfileImage}
                  alt={displayName}
                  width={256}
                  height={256}
                  quality={100}
                  priority
                  sizes="(max-width: 640px) 72px, 90px"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                    const next = e.currentTarget.nextElementSibling;
                    if (next) (next as HTMLElement).style.display = "flex";
                  }}
                />
                {/* <div
                className="absolute inset-0 hidden items-center justify-center bg-secondary-bg text-lg font-bold text-primary-text"
                aria-hidden
              >
                {displayName.charAt(0).toUpperCase()}
              </div> */}
              </div>
              <div className="min-w-0 flex flex-col justify-center">
                <h1 className="truncate text-xl font-heading font-medium text-primary-text tracking-[-0.01em]">
                  {displayName}
                </h1>
                {handle && (
                  <p className="mt-1 truncate text-base text-secondary-text">
                    @{handle.replace(/^@/, "")}
                  </p>
                )}
              </div>
            </div>

            {/* Right: Metrics */}
            <div className="flex items-stretch divide-x divide-subtle-border overflow-x-auto">
              {/* {tokenStatus && (
                <div className="flex min-w-[96px] flex-col items-center justify-center px-4 py-2.5 text-center sm:min-w-[112px] sm:px-7">
                  <p className="mb-1 text-sm uppercase tracking-[0.04em] text-tertiary-text text-center">
                    Token Status
                  </p>
                  <div className="flex flex-col items-center gap-1">
                    <Sprout className="w-5 h-5 text-primary-text" />
                    <span className="text-sm font-medium text-primary-text">
                      {getTokenStatusLabel(tokenStatus)}
                    </span>
                  </div>
                </div>
              )}
              {tokenSymbol && (
                <div className="flex min-w-[96px] flex-col items-center justify-center px-4 py-2.5 sm:min-w-[112px] sm:px-7">
                  <p className="mb-1 text-sm uppercase tracking-[0.04em] text-tertiary-text">
                    Cashtag
                  </p>
                  <span className="text-base font-bold text-primary-text">
                    ${tokenSymbol}
                  </span>
                  <span className="mt-0.5 text-xs text-secondary-text">
                    {getCashtagSubtitle(tokenStatus)}
                  </span>
                </div>
              )} */}
              {smartFollowersCount !== undefined && (
                <div className="flex min-w-[96px] flex-col items-center justify-center px-4 py-2.5 sm:min-w-[112px] sm:px-6">
                  <p className="mb-1 text-sm text-tertiary-text">
                    Smart followers
                  </p>
                  <span className={kpiValueClassName}>
                    {formatCompactNumber(smartFollowersCount)}
                  </span>
                </div>
              )}
              {followersCount !== undefined && (
                <div className="flex min-w-[96px] flex-col items-center justify-center px-4 py-2.5 sm:min-w-[112px] sm:px-6">
                  <p className="mb-1 text-sm text-tertiary-text">
                    Followers
                  </p>
                  <span className={kpiValueClassName}>
                    {formatCompactNumber(followersCount)}
                  </span>
                  {smartFollowersCount !== undefined &&
                    smartFollowersCount > 0 && (
                      <span className="mt-0.5 text-xs text-secondary-text">
                        {formatCompactNumber(smartFollowersCount)} smarts
                      </span>
                    )}
                </div>
              )}
            </div>
          </div>

          {(onEditProfile || handle) && (
            <div className="mt-4 flex flex-wrap items-center gap-2.5 justify-start">
              {onEditProfile && (
                <button
                  type="button"
                  onClick={onEditProfile}
                  className={actionButtonClassName}
                >
                  Edit profile
                </button>
              )}
              {handle && (
                <a
                  href={`https://x.com/${handle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={actionButtonClassName}
                >
                  View public profile
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
