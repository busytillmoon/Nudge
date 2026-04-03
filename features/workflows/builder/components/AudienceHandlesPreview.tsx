"use client";

import { useMemo } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAudienceItems, useAudienceMembers } from "@/features/audiences/api";
import { useDirectoryProfilesByHandles } from "@/features/directory/api";
import { transformDirectoryProfiles } from "@/features/directory/dto";
import type { BuilderAudienceOption } from "../core/types";

const PREVIEW_LIMIT = 24;

type ProfileItem = {
  handle: string;
  name?: string;
  profileImage?: string;
};

export function AudienceHandlesPreview({
  audienceId,
  audiences,
}: {
  audienceId: string;
  audiences: BuilderAudienceOption[];
}) {
  const selectedAudience = useMemo(
    () => audiences.find((a) => a.short_id === audienceId),
    [audiences, audienceId],
  );

  const isStatic = selectedAudience?.type === "static";

  const itemsQuery = useAudienceItems({
    shortId: audienceId,
    page: 1,
    limit: PREVIEW_LIMIT,
  });

  const membersQuery = useAudienceMembers({
    shortId: audienceId,
    start: 0,
    limit: PREVIEW_LIMIT,
  });

  const handlesFromItems = useMemo(() => {
    if (!isStatic || !itemsQuery.data?.items) return [];
    return itemsQuery.data.items
      .slice(0, PREVIEW_LIMIT)
      .map((item) => (item.author_handle || "").replace(/^@+/, "").trim())
      .filter(Boolean);
  }, [isStatic, itemsQuery.data?.items]);

  const profilesFromMembers = useMemo(() => {
    if (isStatic) return [];
    const data = membersQuery.data as { profiles?: Array<{ author_handle?: string; profile_image_url?: string; twitter_name?: string }> } | undefined;
    const profiles = data?.profiles ?? [];
    return profiles.slice(0, PREVIEW_LIMIT).map((p) => ({
      handle: (p.author_handle || "").replace(/^@+/, "").trim(),
      name: p.twitter_name,
      profileImage: p.profile_image_url ?? undefined,
    })).filter((p) => p.handle) as ProfileItem[];
  }, [isStatic, membersQuery.data]);

  const profilesQuery = useDirectoryProfilesByHandles(handlesFromItems);

  const enrichedFromDirectory = useMemo(() => {
    if (!profilesQuery.data?.profiles?.length) return [];
    const transformed = transformDirectoryProfiles(profilesQuery.data.profiles);
    return transformed.map((p) => ({
      handle: p.handle.replace(/^@+/, ""),
      name: p.name,
      profileImage: p.profileImage,
    })) as ProfileItem[];
  }, [profilesQuery.data?.profiles]);

  const displayProfiles = useMemo(() => {
    if (isStatic) {
      if (enrichedFromDirectory.length > 0) return enrichedFromDirectory;
      return handlesFromItems.map((h) => ({ handle: h })) as ProfileItem[];
    }
    return profilesFromMembers;
  }, [isStatic, enrichedFromDirectory, handlesFromItems, profilesFromMembers]);

  const isLoading = isStatic
    ? itemsQuery.isLoading || (handlesFromItems.length > 0 && profilesQuery.isLoading)
    : membersQuery.isLoading;

  if (!selectedAudience || !audienceId) return null;

  if (isLoading && displayProfiles.length === 0) {
    return (
      <div className="rounded-lg border border-subtle-border bg-primary-bg p-3">
        <p className="text-xs text-secondary-text">Loading handles...</p>
      </div>
    );
  }

  if (displayProfiles.length === 0) {
    return (
      <div className="rounded-lg border border-subtle-border bg-primary-bg p-3">
        <p className="text-xs text-secondary-text">
          {selectedAudience.items_count === 0
            ? "This list is empty."
            : "No handles to display."}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-subtle-border bg-primary-bg overflow-hidden">
      <div className="px-3 py-2 border-b border-subtle-border">
        <p className="text-xs font-medium text-primary-text">
          List preview ({displayProfiles.length}
          {selectedAudience.items_count > displayProfiles.length && (
            <span className="text-secondary-text font-normal">
              {" "}
              of {selectedAudience.items_count}
            </span>
          )}
          )
        </p>
      </div>
      <div className="p-2 max-h-[200px] overflow-y-auto">
        <div className="flex flex-wrap gap-2">
          {displayProfiles.map((profile) => (
            <div
              key={profile.handle}
              className="flex items-center gap-2 rounded-md bg-secondary-bg px-2 py-1.5 min-w-0"
            >
              <Avatar className="h-6 w-6 shrink-0">
                <AvatarImage
                  src={profile.profileImage}
                  alt=""
                  className="object-cover"
                />
                <AvatarFallback className="text-2xs bg-muted">
                  {profile.handle.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="text-xs text-primary-text truncate max-w-[120px]">
                @{profile.handle}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
