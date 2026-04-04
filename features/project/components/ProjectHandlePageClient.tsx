"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  Clock,
  Loader2,
  MessageSquare,
  RadioTower,
  Send,
  Trophy,
  Users,
} from "@/components/icons";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  useActionCampaignFeed,
  type ActionCampaignFeedItem,
} from "@/features/action-campaigns/api";
import { getBrandByHandle, useBrandsInfiniteQuery } from "@/features/studio/api";
import { getBestProfileImageUrl } from "@/lib/profile-image";

/* ------------------------------------------------------------------ */
/*  Helpers                                                             */
/* ------------------------------------------------------------------ */

function normalizeHandle(handle: string) {
  return handle.trim().replace(/^@/, "");
}

function buildUnavatarXImage(handle: string): string {
  const normalized = normalizeHandle(handle);
  return `https://unavatar.io/x/${encodeURIComponent(normalized)}?fallback=false`;
}

async function resolveProjectHeaderProfile(handle: string): Promise<{
  displayName: string;
  imageUrl: string;
  bio?: string;
  followers?: number;
  totalCampaigns?: number;
  totalParticipants?: number;
  totalRewards?: number;
}> {
  const normalized = normalizeHandle(handle);
  const handleFallback = `@${normalized}`;

  const brand = await getBrandByHandle(normalized).catch(() => null);
  if (brand) {
    const name = brand.profile?.name?.trim() || brand.project_handle || normalized;
    const fromApi = getBestProfileImageUrl(brand.profile?.profile_image_url ?? null);
    return {
      displayName: name,
      imageUrl: fromApi ?? buildUnavatarXImage(normalized),
      bio: brand.profile?.bio ?? undefined,
      followers: brand.profile?.followers_count ?? undefined,
      totalCampaigns: brand.total_campaigns,
      totalParticipants: brand.total_participants,
      totalRewards: brand.total_rewards_distributed_usd,
    };
  }

  try {
    const res = await fetch(
      `/api/user/get-user-profile?handle=${encodeURIComponent(normalized)}`,
      { signal: AbortSignal.timeout(20000) },
    );
    if (res.ok) {
      const data = (await res.json()) as {
        result?: { activity_data?: { profile_image?: string } };
      };
      const raw = data?.result?.activity_data?.profile_image;
      const fromActivity = getBestProfileImageUrl(raw ?? null);
      return {
        displayName: handleFallback,
        imageUrl: fromActivity ?? buildUnavatarXImage(normalized),
      };
    }
  } catch {
    /* best-effort */
  }

  return {
    displayName: handleFallback,
    imageUrl: buildUnavatarXImage(normalized),
  };
}

function formatTimeRemaining(endDate: string | null | undefined): string {
  if (!endDate) return "No expiry";
  const end = new Date(endDate);
  const diff = end.getTime() - Date.now();
  if (diff <= 0) return "Ended";
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  if (days > 0) return `${days}d ${hours}h remaining`;
  const mins = Math.floor((diff % 3_600_000) / 60_000);
  return `${hours}h ${mins}m remaining`;
}

type StatusInfo = {
  label: string;
  variant: "green" | "yellow" | "subtle" | "red";
  dot?: boolean;
};

function getStatus(item: ActionCampaignFeedItem): StatusInfo {
  if (item.quest_completion.all_targets_completed)
    return { label: "Completed", variant: "subtle" };
  if (item.quest_completion.end_date_reached) return { label: "Ended", variant: "subtle" };
  if (item.status === "active" && item.can_participate)
    return { label: "Live now", variant: "green", dot: true };
  if (item.status === "active") return { label: "Active", variant: "green" };
  if (item.status === "pending") return { label: "Pending", variant: "yellow" };
  return { label: item.status ?? "—", variant: "subtle" };
}

function formatReward(item: ActionCampaignFeedItem): string | null {
  if (item.reward_per_action != null)
    return `${item.reward_per_action.toFixed(2)} USDC`;
  if (item.eligibility?.user_reward != null)
    return `${item.eligibility.user_reward.toFixed(2)} USDC`;
  return null;
}

/* ------------------------------------------------------------------ */
/*  DM Action Row                                                       */
/* ------------------------------------------------------------------ */

function DmActionRow({ item, index }: { item: ActionCampaignFeedItem; index: number }) {
  const status = getStatus(item);
  const reward = formatReward(item);
  const preview = item.preview_targets?.[0];
  const completed = item.progress.completed_actions;
  const total = item.progress.total_targets;
  const avatarUrl = preview?.profile_image_url ?? null;
  const avatarFallback = (preview?.display_name ?? item.creator_x_handle)
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="relative flex items-center gap-4 rounded-2xl border border-[var(--card-border)] bg-[var(--primary-card)] px-4 py-3.5 shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--secondary-bg)]">
      {/* Live bar */}
      {status.variant === "green" && (
        <span
          aria-hidden="true"
          className="absolute inset-y-3 left-0 w-[3px] rounded-full bg-[var(--red)]"
        />
      )}

      {/* Row index */}
      <span className="hidden w-4 shrink-0 text-center text-sm text-[var(--tertiary-text)] sm:block">
        {index + 1}
      </span>

      {/* Avatar */}
      <Avatar className="h-10 w-10 shrink-0 rounded-xl">
        {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
        <AvatarFallback className="rounded-xl bg-[var(--secondary-bg)] text-xs font-semibold text-[var(--secondary-text)]">
          {avatarFallback}
        </AvatarFallback>
      </Avatar>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[var(--primary-text)]">
          {item.title}
        </p>
        {item.default_message ? (
          <p className="mt-0.5 truncate text-sm text-[var(--secondary-text)]">
            {item.default_message}
          </p>
        ) : (
          <p className="mt-0.5 text-xs text-[var(--tertiary-text)]">
            {completed} of {total} sent
          </p>
        )}
      </div>

      {/* Reward */}
      {reward && (
        <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--blue-bg)]">
            <span className="text-[9px] font-bold leading-none text-[var(--blue)]">$</span>
          </span>
          <span className="text-sm font-medium text-[var(--primary-text)]">{reward}</span>
        </div>
      )}

      {/* Time remaining */}
      <div className="hidden shrink-0 items-center gap-1 text-sm text-[var(--secondary-text)] lg:flex">
        <Clock className="h-3.5 w-3.5 text-[var(--tertiary-text)]" />
        <span>{formatTimeRemaining(item.end_date)}</span>
      </div>

      {/* Status badge */}
      <Badge
        variant={status.variant}
        className="shrink-0 gap-1.5 px-3 py-1 text-xs font-medium"
      >
        {status.dot && (
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-current" />
        )}
        {status.label}
      </Badge>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Stat cell                                                           */
/* ------------------------------------------------------------------ */

function StatCell({
  label,
  value,
  noBorder,
}: {
  label: string;
  value: string;
  noBorder?: boolean;
}) {
  return (
    <div
      className={`flex flex-1 flex-col items-center justify-center px-3 py-4 text-center ${
        noBorder ? "" : "border-r border-[var(--subtle-border)]"
      }`}
    >
      <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--tertiary-text)]">
        {label}
      </p>
      <p className="mt-1 text-sm font-bold text-[var(--primary-text)]">{value}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Similar account row                                                 */
/* ------------------------------------------------------------------ */

function SimilarAccountRow({
  handle,
  name,
  imageUrl,
  campaigns,
  participants,
}: {
  handle: string;
  name: string;
  imageUrl?: string | null;
  campaigns: number;
  participants: number;
}) {
  return (
    <Link
      href={`/project/${encodeURIComponent(handle)}`}
      className="flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-[var(--secondary-bg)]"
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={name}
          className="h-12 w-12 shrink-0 rounded-xl object-cover"
        />
      ) : (
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--secondary-bg)] text-sm font-semibold text-[var(--secondary-text)]">
          {handle.slice(0, 2).toUpperCase()}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-[var(--primary-text)]">{name}</p>
        <p className="mt-0.5 text-xs text-[var(--secondary-text)]">
          {campaigns.toLocaleString()} campaigns &middot;{" "}
          {participants.toLocaleString()} participants
        </p>
      </div>

      <span className="shrink-0 rounded-full border border-[var(--subtle-border)] bg-[var(--secondary-bg)] px-4 py-1.5 text-xs font-semibold text-[var(--primary-text)]">
        View
      </span>
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/*  Main component                                                      */
/* ------------------------------------------------------------------ */

interface ProfileState {
  displayName: string;
  imageUrl: string;
  bio?: string;
  followers?: number;
  totalCampaigns?: number;
  totalParticipants?: number;
  totalRewards?: number;
}

export function ProjectHandlePageClient({ handle }: { handle: string }) {
  const normalizedHandle = normalizeHandle(handle);

  const [profile, setProfile] = useState<ProfileState>({
    displayName: `@${normalizedHandle}`,
    imageUrl: buildUnavatarXImage(normalizedHandle),
  });
  const [profileLoading, setProfileLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setProfile({
      displayName: `@${normalizedHandle}`,
      imageUrl: buildUnavatarXImage(normalizedHandle),
    });
    setProfileLoading(true);
    void resolveProjectHeaderProfile(normalizedHandle).then((data) => {
      if (cancelled) return;
      setProfile(data);
      setProfileLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [normalizedHandle]);

  /* DM actions feed — filter by this project handle */
  const { data: feedData, isLoading: feedLoading } = useActionCampaignFeed(
    { actionKind: "x_dm", limit: 100, includeClosed: true },
    { refetchInterval: false },
  );

  const dmActions = useMemo<ActionCampaignFeedItem[]>(() => {
    return (feedData?.items ?? []).filter(
      (item) => item.creator_x_handle.toLowerCase() === normalizedHandle.toLowerCase(),
    );
  }, [feedData?.items, normalizedHandle]);

  /* Similar projects */
  const { data: brandsData } = useBrandsInfiniteQuery({ limit: 10 });
  const similarProjects = useMemo(() => {
    return (brandsData?.pages.flatMap((p) => p.projects) ?? [])
      .filter((b) => b.project_handle.toLowerCase() !== normalizedHandle.toLowerCase())
      .slice(0, 6);
  }, [brandsData, normalizedHandle]);

  const xProfileUrl = `https://x.com/${normalizedHandle}`;

  return (
    <div className="min-h-screen pb-16">

      {/* ════════════════════════════════════════════════════════
          HEADER  —  App Store style
          ════════════════════════════════════════════════════════ */}
      <section className="px-4 pb-6 pt-6">
        <div className="flex items-start gap-5">
          {/* App icon */}
          <div className="shrink-0">
            {profile.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.imageUrl}
                alt={profile.displayName}
                className="h-28 w-28 rounded-[22px] object-cover shadow-[var(--shadow-md)]"
              />
            ) : (
              <div className="flex h-28 w-28 items-center justify-center rounded-[22px] bg-gradient-to-br from-[var(--green)] to-[var(--blue)] shadow-[var(--shadow-md)]">
                <span className="text-3xl font-bold text-white">
                  {normalizedHandle.slice(0, 2).toUpperCase()}
                </span>
              </div>
            )}
          </div>

          {/* Title block */}
          <div className="min-w-0 flex-1 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold leading-tight text-[var(--primary-text)]">
                {profileLoading ? `@${normalizedHandle}` : profile.displayName}
              </h1>
              <Badge variant="red" className="gap-1 px-2.5 py-1 text-xs">
                <Building2 className="h-3 w-3" />
                Project
              </Badge>
            </div>

            <p className="mt-0.5 text-base text-[var(--secondary-text)]">
              @{normalizedHandle}
            </p>

            {profile.bio && (
              <p className="mt-2 line-clamp-2 text-sm leading-6 text-[var(--secondary-text)]">
                {profile.bio}
              </p>
            )}

            {/* Action buttons */}
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Button
                asChild
                size="sm"
                className="rounded-full px-6 text-sm font-semibold"
              >
                <a href={xProfileUrl} target="_blank" rel="noopener noreferrer">
                  Follow on X
                </a>
              </Button>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-full border-[var(--subtle-border)] px-5 text-sm"
              >
                <Link
                  href={`/studio/campaigns?project_handle=${encodeURIComponent(normalizedHandle)}`}
                >
                  All Campaigns
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════
          STATS BAR  —  App Store info row
          ════════════════════════════════════════════════════════ */}
      <section className="px-4 pb-6">
        <div className="flex overflow-hidden rounded-2xl border border-[var(--subtle-border)] bg-[var(--primary-card)] shadow-[var(--shadow-xs)]">
          <StatCell
            label="Campaigns"
            value={
              profile.totalCampaigns != null
                ? profile.totalCampaigns.toLocaleString()
                : "—"
            }
          />
          <StatCell
            label="Participants"
            value={
              profile.totalParticipants != null
                ? profile.totalParticipants.toLocaleString()
                : "—"
            }
          />
          {profile.followers != null && (
            <StatCell
              label="Followers"
              value={
                profile.followers >= 1_000_000
                  ? `${(profile.followers / 1_000_000).toFixed(1)}M`
                  : profile.followers >= 1_000
                  ? `${(profile.followers / 1_000).toFixed(1)}K`
                  : profile.followers.toString()
              }
            />
          )}
          <StatCell
            label="DM Actions"
            value={feedLoading ? "…" : dmActions.length.toString()}
            noBorder
          />
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════
          DM ACTIONS LIST
          ════════════════════════════════════════════════════════ */}
      <div className="h-px bg-[var(--subtle-border)]" />

      <section className="px-4 py-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <RadioTower className="h-5 w-5 text-[var(--red)]" />
            <h2 className="text-xl font-bold text-[var(--primary-text)]">DM Actions</h2>
          </div>
          {!feedLoading && dmActions.length > 0 && (
            <span className="text-sm text-[var(--secondary-text)]">
              {dmActions.length} available
            </span>
          )}
        </div>

        {feedLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-[var(--secondary-text)]" />
          </div>
        ) : dmActions.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--subtle-border)] bg-[var(--secondary-bg)]/40 px-8 py-12 text-center">
            <Send className="mb-3 h-8 w-8 text-[var(--tertiary-text)]" />
            <p className="font-medium text-[var(--primary-text)]">No DM actions available</p>
            <p className="mt-1 max-w-xs text-sm text-[var(--secondary-text)]">
              This project hasn&apos;t set up any DM action campaigns yet.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {dmActions.map((item, i) => (
              <DmActionRow key={item.quest_id} item={item} index={i} />
            ))}
          </div>
        )}
      </section>

      {/* ════════════════════════════════════════════════════════
          ABOUT
          ════════════════════════════════════════════════════════ */}
      {profile.bio && (
        <>
          <div className="h-px bg-[var(--subtle-border)]" />
          <section className="px-4 py-6">
            <h2 className="mb-3 text-xl font-bold text-[var(--primary-text)]">About</h2>
            <p className="text-sm leading-7 text-[var(--secondary-text)]">{profile.bio}</p>
            <div className="mt-4 flex flex-wrap gap-6 text-sm text-[var(--secondary-text)]">
              {profile.followers != null && (
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4" />
                  <span className="font-semibold text-[var(--primary-text)]">
                    {profile.followers.toLocaleString()}
                  </span>{" "}
                  followers
                </span>
              )}
              {profile.totalCampaigns != null && (
                <span className="flex items-center gap-1.5">
                  <Trophy className="h-4 w-4" />
                  <span className="font-semibold text-[var(--primary-text)]">
                    {profile.totalCampaigns.toLocaleString()}
                  </span>{" "}
                  campaigns
                </span>
              )}
              {profile.totalRewards != null && (
                <span className="flex items-center gap-1.5">
                  <MessageSquare className="h-4 w-4" />
                  <span className="font-semibold text-[var(--primary-text)]">
                    $
                    {profile.totalRewards.toLocaleString("en-US", {
                      maximumFractionDigits: 0,
                    })}
                  </span>{" "}
                  distributed
                </span>
              )}
            </div>
          </section>
        </>
      )}

      {/* ════════════════════════════════════════════════════════
          SIMILAR ACCOUNTS
          ════════════════════════════════════════════════════════ */}
      {similarProjects.length > 0 && (
        <>
          <div className="h-px bg-[var(--subtle-border)]" />
          <section className="px-4 py-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-[var(--primary-text)]">
                Similar Accounts
              </h2>
              <Link
                href="/studio/brands"
                className="flex items-center gap-0.5 text-sm font-medium text-[var(--blue)] hover:underline"
              >
                See All <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-[var(--subtle-border)] overflow-hidden rounded-2xl border border-[var(--card-border)] bg-[var(--primary-card)] shadow-[var(--shadow-xs)]">
              {similarProjects.map((b) => (
                <SimilarAccountRow
                  key={b.project_handle}
                  handle={b.project_handle}
                  name={b.profile?.name ?? b.project_handle}
                  imageUrl={b.profile?.profile_image_url}
                  campaigns={b.total_campaigns}
                  participants={b.total_participants}
                />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
