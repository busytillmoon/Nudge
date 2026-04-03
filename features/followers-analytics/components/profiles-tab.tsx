import { ArrowLabelIcon } from "@/components/icons/arrow-label";
import { BrainIcon } from "@/components/icons/brain-icon";
import { useReactTable } from "@/features/table/hook";
import * as Table from "@/features/table/table";
import { PopupCell } from "@/features/table/table";
import { createColumnHelper } from "@/features/table/utils";
import { useUser } from "@/lib/auth/context/user-context";
import { cn, formatCompactNumber as util_formatCompactNumber } from "@/lib/utils";
import type * as Ttable from "@tanstack/react-table";
import {
  CheckIcon,
  Building2Icon,
  BriefcaseIcon,
  ChartNoAxesColumnIncreasingIcon,
  GlobeIcon,
  PlusIcon,
  UserRoundIcon,
} from "@/components/icons";
import { XIcon } from "@/public/icons/XIcon";
import { SFSymbol } from "@/components/icons/sf-symbol";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ReferralCard } from "@/components/ReferralCard";
import { useToast } from "@/hooks/use-toast";
import { APP_URL } from "@/lib/constants";
import { normalizeXHandle } from "@/lib/x-handle";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFollowerTagSegmentsQuery, useFollowersQuery } from "../api";

const FOLLOWER_SEGMENT_TABS = [
  { id: "all", label: "All" },
  { id: "kol", label: "KOLs" },
  { id: "project", label: "Projects" },
  { id: "traders", label: "Traders" },
  { id: "vc", label: "VCs" },
  { id: "smart", label: "Smart" },
] as const;

const STAGING_APP_URL = "https://staging.dopamyn.fun";
const REFERRAL_PREVIEW_VERSION = "2";
const REDIRECT_COUNTDOWN_SECONDS = 3;

const COUNTRY_NAME_TO_ISO2: Record<string, string> = {
  "united states": "US",
  "united states of america": "US",
  usa: "US",
  us: "US",
  canada: "CA",
  mexico: "MX",
  "united kingdom": "GB",
  uk: "GB",
  "great britain": "GB",
  england: "GB",
  germany: "DE",
  france: "FR",
  spain: "ES",
  italy: "IT",
  netherlands: "NL",
  portugal: "PT",
  switzerland: "CH",
  sweden: "SE",
  norway: "NO",
  denmark: "DK",
  poland: "PL",
  ireland: "IE",
  austria: "AT",
  belgium: "BE",
  finland: "FI",
  czechia: "CZ",
  "czech republic": "CZ",
  romania: "RO",
  greece: "GR",
  turkey: "TR",
  russia: "RU",
  ukraine: "UA",
  india: "IN",
  china: "CN",
  japan: "JP",
  "south korea": "KR",
  korea: "KR",
  singapore: "SG",
  thailand: "TH",
  indonesia: "ID",
  vietnam: "VN",
  malaysia: "MY",
  philippines: "PH",
  pakistan: "PK",
  bangladesh: "BD",
  "sri lanka": "LK",
  "united arab emirates": "AE",
  uae: "AE",
  "saudi arabia": "SA",
  qatar: "QA",
  kuwait: "KW",
  bahrain: "BH",
  oman: "OM",
  israel: "IL",
  egypt: "EG",
  nigeria: "NG",
  "south africa": "ZA",
  kenya: "KE",
  morocco: "MA",
  ethiopia: "ET",
  ghana: "GH",
  australia: "AU",
  "new zealand": "NZ",
  brazil: "BR",
  argentina: "AR",
  chile: "CL",
  colombia: "CO",
  peru: "PE",
  venezuela: "VE",
};

function formatCompactNumber(num: number) {
  if (num < 999) return String(num);

  return util_formatCompactNumber(num, 1);
}

function toFlagEmoji(iso2: string): string {
  if (!/^[A-Z]{2}$/.test(iso2)) return "🌍";
  return String.fromCodePoint(
    iso2.charCodeAt(0) + 127397,
    iso2.charCodeAt(1) + 127397
  );
}

function normalizeRegionKey(region: string): string {
  return region
    .trim()
    .toLowerCase()
    .replace(/[.,()]/g, "")
    .replace(/\s+/g, " ");
}

function getRegionFlagEmoji(region: string): string {
  const trimmed = region.trim();
  if (!trimmed) return "";

  if (/^[A-Za-z]{2}$/.test(trimmed)) {
    return toFlagEmoji(trimmed.toUpperCase());
  }

  const normalized = normalizeRegionKey(trimmed);
  const iso2 = COUNTRY_NAME_TO_ISO2[normalized];
  if (iso2) return toFlagEmoji(iso2);

  if (normalized.includes("north america") || normalized.includes("south america")) {
    return "🌎";
  }
  if (normalized.includes("asia") || normalized.includes("oceania")) {
    return "🌏";
  }
  return "🌍";
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export type TFollowerProfile = {
  username: string;
  profile_image_url?: string;
  company: string;
  region: string;
  is_verified: boolean;
  tag: string | null;
  tags: string[];
  followers: number;
  smarts: number;
  average_views: number;
  follower_x_id?: string | null;
  is_dopamyn_user?: boolean;
  show_invite_cta?: boolean;
};

type TagGlyph = {
  id: string;
  sfSymbol: string;
  hoverClass: string;
};

const TAG_GLYPHS: Record<string, TagGlyph> = {
  all:                  { id: "all",                  sfSymbol: "globe",                     hoverClass: "group-hover/row:text-[#0b65c2]" },
  ai_agent:             { id: "ai_agent",             sfSymbol: "desktopcomputer",           hoverClass: "group-hover/row:text-[#4f59d9]" },
  alpha_hunter:         { id: "alpha_hunter",         sfSymbol: "scope",                     hoverClass: "group-hover/row:text-[#17803d]" },
  celebrity:            { id: "celebrity",             sfSymbol: "eyeglasses",                hoverClass: "group-hover/row:text-[#9b4bd6]" },
  cex:                  { id: "cex",                  sfSymbol: "chart.bar.fill",            hoverClass: "group-hover/row:text-[#0b65c2]" },
  crypto_retail:        { id: "crypto_retail",        sfSymbol: "creditcard",                hoverClass: "group-hover/row:text-[#2f9ed5]" },
  educators_researcher: { id: "educators_researcher", sfSymbol: "book.fill",                 hoverClass: "group-hover/row:text-[#4f59d9]" },
  farmers:              { id: "farmers",              sfSymbol: "leaf.arrow.circlepath",     hoverClass: "group-hover/row:text-[#17803d]" },
  kol:                  { id: "kol",                  sfSymbol: "mic.fill",                  hoverClass: "group-hover/row:text-[#9b4bd6]" },
  news_outlet:          { id: "news_outlet",          sfSymbol: "doc.text.fill",             hoverClass: "group-hover/row:text-[#2f9ed5]" },
  non_crypto:           { id: "non_crypto",           sfSymbol: "sparkles",                  hoverClass: "group-hover/row:text-[#9b4bd6]" },
  others:               { id: "others",               sfSymbol: "questionmark.circle",       hoverClass: "group-hover/row:text-[#6b7280]" },
  project:              { id: "project",              sfSymbol: "house.fill",                hoverClass: "group-hover/row:text-[#0b65c2]" },
  project_member:       { id: "project_member",       sfSymbol: "person.2.fill",             hoverClass: "group-hover/row:text-[#4f59d9]" },
  project_nft:          { id: "project_nft",          sfSymbol: "photo.fill",                hoverClass: "group-hover/row:text-[#2f9ed5]" },
  spam_bot:             { id: "spam_bot",             sfSymbol: "xmark.square.fill",         hoverClass: "group-hover/row:text-[#dc2626]" },
  token_listing:        { id: "token_listing",        sfSymbol: "slider.horizontal.3",       hoverClass: "group-hover/row:text-[#17803d]" },
  traders:              { id: "traders",              sfSymbol: "bitcoinsign.circle.fill",   hoverClass: "group-hover/row:text-[#0b65c2]" },
  vc:                   { id: "vc",                   sfSymbol: "briefcase.fill",            hoverClass: "group-hover/row:text-[#0b65c2]" },
};

function mapTagToGlyph(tag: string): TagGlyph {
  const n = tag.toLowerCase().replace(/[\s/-]/g, "_");
  if (TAG_GLYPHS[n]) return TAG_GLYPHS[n];

  if (n.includes("vc") || n.includes("invest") || n.includes("venture") || n.includes("capital") || n.includes("angel"))
    return TAG_GLYPHS.vc;
  if (n.includes("ai") || n.includes("agent") || n.includes("bot"))
    return TAG_GLYPHS.ai_agent;
  if (n.includes("alpha") || n.includes("hunter"))
    return TAG_GLYPHS.alpha_hunter;
  if (n.includes("celebrity") || n.includes("celeb"))
    return TAG_GLYPHS.celebrity;
  if (n.includes("cex") || n.includes("exchange"))
    return TAG_GLYPHS.cex;
  if (n.includes("retail"))
    return TAG_GLYPHS.crypto_retail;
  if (n.includes("educator") || n.includes("researcher") || n.includes("research"))
    return TAG_GLYPHS.educators_researcher;
  if (n.includes("farm"))
    return TAG_GLYPHS.farmers;
  if (n.includes("kol") || n.includes("influencer") || n.includes("ambassador"))
    return TAG_GLYPHS.kol;
  if (n.includes("news") || n.includes("media") || n.includes("outlet"))
    return TAG_GLYPHS.news_outlet;
  if (n.includes("non_crypto"))
    return TAG_GLYPHS.non_crypto;
  if (n.includes("nft"))
    return TAG_GLYPHS.project_nft;
  if (n.includes("member"))
    return TAG_GLYPHS.project_member;
  if (n.includes("project"))
    return TAG_GLYPHS.project;
  if (n.includes("spam"))
    return TAG_GLYPHS.spam_bot;
  if (n.includes("token") || n.includes("listing"))
    return TAG_GLYPHS.token_listing;
  if (n.includes("trader") || n.includes("trading") || n.includes("degen") || n.includes("whale"))
    return TAG_GLYPHS.traders;

  return TAG_GLYPHS.others;
}

function EntityTagIcons({ tags }: { tags?: string[] }) {
  const tagList = tags?.filter(Boolean) ?? [];
  if (tagList.length === 0) return <span className="text-tertiary-text text-sm">&minus;</span>;

  const uniqueByGlyph = new Map<string, { glyph: TagGlyph; sourceTag: string }>();
  tagList.forEach((tag) => {
    const glyph = mapTagToGlyph(tag);
    if (!uniqueByGlyph.has(glyph.id)) {
      uniqueByGlyph.set(glyph.id, { glyph, sourceTag: tag });
    }
  });

  const iconItems = Array.from(uniqueByGlyph.values());
  const primary = iconItems[0];
  const remainingCount = Math.max(tagList.length - 1, 0);
  const remainingTags = tagList.slice(1).map((tag) => tag.replace(/[_-]/g, " "));

  return (
    <TooltipProvider delayDuration={120}>
      <span className="inline-flex items-center gap-1">
        {primary ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex h-4 w-4 items-center justify-center">
                <SFSymbol
                  name={primary.glyph.sfSymbol}
                  className={cn(
                    "h-3.5 w-3.5 text-tertiary-text transition-colors",
                    primary.glyph.hoverClass
                  )}
                />
              </span>
            </TooltipTrigger>
            <TooltipContent side="top">
              <span className="text-xs capitalize">
                {primary.sourceTag.replace(/[_-]/g, " ")}
              </span>
            </TooltipContent>
          </Tooltip>
        ) : null}

        {remainingCount > 0 ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex h-5 min-w-8 items-center justify-center rounded-full border border-neutral-border bg-secondary-bg px-2 text-xs font-semibold text-tertiary-text">
                +{remainingCount}
              </span>
            </TooltipTrigger>
            <TooltipContent side="top">
              <div className="flex max-w-[220px] flex-col gap-1">
                {remainingTags.map((tag, idx) => (
                  <span key={`${tag}-${idx}`} className="text-xs capitalize">
                    {tag}
                  </span>
                ))}
              </div>
            </TooltipContent>
          </Tooltip>
        ) : null}
      </span>
    </TooltipProvider>
  );
}

const columnBuilder = createColumnHelper<TFollowerProfile>();

const { columns: followerProfileColumns } = columnBuilder.build([
    columnBuilder.accessorFn((row) => row.username, {
      id: "username",
      label: "Username",
      sortKey: {
        asc: "username_asc",
        desc: "username_desc",
      },
      enableHiding: false,
      header: () => {
        return (
          <span className="flex items-center gap-1.5">
            <UserRoundIcon className="size-[12px]" />
            Username
          </span>
        );
      },
      cell: (props) => {
        const username = props.getValue();
        const item = props.row.original;

        return (
          <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--table-body-text)] min-w-0">
            {"profile_image_url" in item && item.profile_image_url ? (
              <img
                src={item.profile_image_url}
                alt=""
                width={24}
                height={24}
                className="rounded-full object-cover shrink-0"
              />
            ) : (
              <UserRoundIcon className="text-tertiary-text size-[24px] bg-subtle-bg rounded-full p-1 shrink-0" />
            )}

            <span className="truncate">{username}</span>

            {item.is_verified ? (
              <span
                className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#1d9bf0] shrink-0"
                title="Verified account"
              >
                <CheckIcon className="h-2.5 w-2.5 text-white stroke-[3]" />
              </span>
            ) : null}

            <a
              href={`https://x.com/${username}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-secondary-text transition-colors hover:bg-subtle-bg hover:text-primary-text ml-auto shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <XIcon className="size-3.5" />
            </a>
          </div>
        );
      },
    }),

    columnBuilder.accessorFn((row) => row.company, {
      id: "company",
      label: "Company",
      header: () => {
        return (
          <span className="flex items-center gap-1.5">
            <Building2Icon className="size-[12px]" />
            Company
          </span>
        );
      },
      cell: (props) => {
        const company = (props.getValue() || "").trim();
        if (!company) return <span className="text-tertiary-text text-sm">&minus;</span>;

        return (
          <TooltipProvider delayDuration={120}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Badge variant="subtle" className="max-w-[180px] truncate text-xs">
                  {company}
                </Badge>
              </TooltipTrigger>
              <TooltipContent side="top">{company}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        );
      },
    }),

    columnBuilder.accessorFn((row) => row.tags, {
      id: "tag",
      label: "Tag",
      header: () => {
        return (
          <span className="flex items-center gap-1.5">
            <ArrowLabelIcon className="size-[12px]" />
            Tag
          </span>
        );
      },
      cell: (props) => <EntityTagIcons tags={props.getValue() || []} />,
    }),

    columnBuilder.accessorFn((row) => row.region, {
      label: "Region",
      id: "region",
      header: () => {
        return (
          <span className="flex items-center gap-1.5">
            <GlobeIcon className="size-[12px]" />
            Region
          </span>
        );
      },
      cell: (props) => {
        const region = (props.getValue() || "").trim();
        if (!region) return <span className="text-tertiary-text">&minus;</span>;

        return (
          <span className="inline-flex items-center gap-1.5 text-sm text-primary-text">
            <span aria-hidden>{getRegionFlagEmoji(region)}</span>
            <span>{region}</span>
          </span>
        );
      },
    }),

    columnBuilder.accessorFn((row) => row.followers, {
      id: "followers",
      label: "Followers",
      sortKey: {
        asc: "followers_asc",
        desc: "followers_desc",
      },
      header: () => {
        return (
          <span className="flex items-center gap-1.5">
            <ArrowLabelIcon className="size-[12px]" />
            Followers
          </span>
        );
      },
      cell: (props) => {
        const followers = props.getValue();

        return (
          <PopupCell popup={new Intl.NumberFormat("en").format(followers)}>
            {formatCompactNumber(followers)}
          </PopupCell>
        );
      },
    }),

    columnBuilder.accessorFn((row) => row.smarts, {
      id: "smarts",
      label: "Smarts",
      sortKey: {
        asc: "smart_asc",
        desc: "smart_desc",
      },
      header: () => {
        return (
          <span className="flex items-center gap-1.5">
            <BrainIcon className="size-[12px]" />
            Smarts
          </span>
        );
      },
      cell: (props) => {
        const smarts = props.getValue();

        return (
          <PopupCell popup={new Intl.NumberFormat("en").format(smarts)}>
            {formatCompactNumber(smarts)}
          </PopupCell>
        );
      },
    }),

    columnBuilder.accessorFn((row) => row.average_views, {
      id: "average_views",
      label: "Avg Views",
      sortKey: {
        asc: "average_views_asc",
        desc: "average_views_desc",
      },
      header: () => {
        return (
          <span className="flex items-center gap-1.5">
            <ChartNoAxesColumnIncreasingIcon className="size-[12px]" />
            Avg Views
          </span>
        );
      },
      cell: (props) => {
        const averageViews = props.getValue();

        return (
          <PopupCell popup={new Intl.NumberFormat("en").format(averageViews)}>
            {formatCompactNumber(averageViews)}
          </PopupCell>
        );
      },
    }),

    columnBuilder.accessorFn((row) => row, {
      id: "actions",
      label: "Action",
      header: () => <span className="text-xs font-medium text-secondary-text">Action</span>,
      cell: (props) => {
        const item = props.getValue();
        if (!item.show_invite_cta || item.is_dopamyn_user) {
          return null;
        }

        return (
          <Button
            type="button"
            size="sm"
            variant="primary"
            className="h-6 rounded-md px-2.5 text-xs font-semibold"
            onClick={(e) => {
              e.stopPropagation();
              if (typeof window !== "undefined") {
                window.dispatchEvent(
                  new CustomEvent("followers-analytics:open-invite", {
                    detail: item,
                  })
                );
              }
            }}
          >
            <PlusIcon className="h-3 w-3" />
            Invite
          </Button>
        );
      },
    }),
  ]);

function FollowersList({
  variant = "default",
  activeHandleOverride,
}: {
  variant?: "default" | "community";
  activeHandleOverride?: string;
}) {
  const { user } = useUser();
  const { toast } = useToast();
  const [selectedSegment, setSelectedSegment] = useState<string>(FOLLOWER_SEGMENT_TABS[0].id);
  const [inviteTarget, setInviteTarget] = useState<TFollowerProfile | null>(null);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [columnVisibility, setColumnVisibility] = useState<Ttable.VisibilityState>(
    variant === "community" ? { tag: false } : {}
  );
  const handle = useSearchParams().get("handle") ?? "";
  const activeHandle =
    normalizeXHandle(activeHandleOverride) ||
    normalizeXHandle(handle) ||
    normalizeXHandle(user?.x_handle);

  const tagSegmentsQuery = useFollowerTagSegmentsQuery(activeHandle);

  useEffect(() => {
    const segments = tagSegmentsQuery.data ?? [];
    if (!segments.length) return;
    const hasSelectedSegment = segments.some((segment) => segment.key === selectedSegment) &&
      FOLLOWER_SEGMENT_TABS.some((tab) => tab.id === selectedSegment);
    if (!hasSelectedSegment) {
      setSelectedSegment(FOLLOWER_SEGMENT_TABS[0].id);
    }
  }, [tagSegmentsQuery.data, selectedSegment]);

  useEffect(() => {
    if (variant !== "community") return;
    setColumnVisibility((prev) => ({ ...prev, tag: false }));
  }, [variant]);

  const followersQuery = useFollowersQuery({
    handle: activeHandle,
    sortBy: "smart_desc",
    segment: selectedSegment,
    limit: 10,
  });

  const loadMoreRef = useRef<HTMLLIElement>(null);

  const followersQueryData: TFollowerProfile[] = useMemo(() => {
    const data = followersQuery.data;
    if (!data) return [];
    const allFollowers = data.pages.flatMap((page) => page.followers);
    return allFollowers.map((follower) => ({
      ...follower,
      show_invite_cta: true,
    }));
  }, [followersQuery.data]);

  useEffect(() => {
    const onOpenInvite = (event: Event) => {
      const customEvent = event as CustomEvent<TFollowerProfile>;
      if (!customEvent.detail) return;
      setInviteTarget(customEvent.detail);
      setInviteModalOpen(true);
    };

    window.addEventListener("followers-analytics:open-invite", onOpenInvite);
    return () => {
      window.removeEventListener("followers-analytics:open-invite", onOpenInvite);
    };
  }, []);

  const table = useReactTable({
    columns: followerProfileColumns,
    data: followersQueryData,
    state: {
      columnVisibility,
    },
    onColumnVisibilityChange: setColumnVisibility,
  });

  const tagSegments = tagSegmentsQuery.data ?? [];
  const tagSegmentsByKey = useMemo(() => {
    return tagSegments.reduce<Record<string, { count: number }>>((acc, segment) => {
      acc[segment.key] = { count: segment.count ?? 0 };
      return acc;
    }, {});
  }, [tagSegments]);
  const isTagSegmentsLoading = tagSegmentsQuery.isLoading && !tagSegmentsQuery.data;
  const tabBaseClass =
    "group inline-flex h-7 items-center gap-2 rounded-full border border-transparent px-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red/25";
  const columnTemplate =
    variant === "community"
      ? "200px 140px 180px 1fr 1fr 1fr 120px"
      : "200px 140px 170px 180px 1fr 1fr 1fr 120px";

  const isEmpty = followersQueryData.length === 0;
  const isInitialLoading = followersQuery.isLoading && !followersQuery.data;

  const shareBaseUrl = (() => {
    if (typeof window === "undefined") return APP_URL;
    const host = window.location.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1") {
      const env = (process.env.NEXT_PUBLIC_ENVIRONMENT || "").toLowerCase();
      if (env === "staging" || env === "development") {
        return STAGING_APP_URL;
      }
      return APP_URL;
    }
    return window.location.origin;
  })();

  const campaignUrlPath = "/campaigns?sort_by=recently_launched&sort_order=desc";
  const referralUrl = user?.referral_code
    ? `${shareBaseUrl}${campaignUrlPath}&referral_code=${encodeURIComponent(
        user.referral_code
      )}&ogv=${REFERRAL_PREVIEW_VERSION}`
    : "";
  const inviteRecipientId = String(inviteTarget?.follower_x_id ?? "");
  const canOpenDm = /^\d+$/.test(inviteRecipientId);

  const buildShareText = () => {
    if (!referralUrl) {
      return "";
    }

    return (
      `Dopamyn is doing great by helping you turn your Web3 Influence into $$$$.\n\n` +
      `Join me on @dopamyn_fun and earn 10 DOPE upon joining with my referral URL:\n` +
      `${referralUrl}`
    );
  };

  const copyReferralInvite = async () => {
    const shareText = buildShareText();
    if (!shareText) {
      toast({
        title: "Referral link unavailable",
        description: "Please refresh and try again.",
        variant: "destructive",
      });
      return false;
    }

    try {
      // Keep copy text-only so X creates a clickable link preview card
      // instead of uploading media as an image attachment.
      await navigator.clipboard.writeText(shareText);
      return true;
    } catch {
      toast({
        title: "Copy failed",
        description: "Please copy manually from the popup.",
        variant: "destructive",
      });
      return false;
    }
  };

  const showRedirectCountdown = async (destination: "DM" | "reply") => {
    const label = destination === "DM" ? "X DM" : "X reply";
    const getRedirectDescription = (seconds: number) => (
      <span className="inline-flex flex-col leading-5">
        <span>Paste in X DM/reply.</span>
        <span>{`Redirecting to ${label} in ${seconds}...`}</span>
      </span>
    );

    const countdownToast = toast({
      title: "Copied",
      description: getRedirectDescription(REDIRECT_COUNTDOWN_SECONDS),
      className: "w-auto min-w-0 max-w-[360px] p-3 pr-6 sm:max-w-[380px]",
    });

    for (let seconds = REDIRECT_COUNTDOWN_SECONDS - 1; seconds >= 1; seconds -= 1) {
      await sleep(1000);
      countdownToast.update({
        id: countdownToast.id,
        title: "Copied",
        description: getRedirectDescription(seconds),
      });
    }

    await sleep(1000);
    countdownToast.dismiss();
  };

  const handleInviteViaDm = async () => {
    if (!inviteTarget) return;
    if (!canOpenDm) {
      toast({
        title: "DM unavailable",
        description: "Unable to resolve recipient X ID for DM chat.",
        variant: "destructive",
      });
      return;
    }
    const shareText = buildShareText();
    const copied = await copyReferralInvite();
    if (!copied) return;
    await showRedirectCountdown("DM");
    const dmUrl = new URL("https://x.com/messages/compose");
    dmUrl.searchParams.set("recipient_id", inviteRecipientId);
    if (shareText) {
      dmUrl.searchParams.set("text", shareText);
    }
    window.open(
      dmUrl.toString(),
      "_blank",
      "noopener,noreferrer"
    );
    setInviteModalOpen(false);
  };

  const handleInviteViaReply = async () => {
    if (!inviteTarget) return;
    const copied = await copyReferralInvite();
    if (!copied) return;
    await showRedirectCountdown("reply");
    window.open(`https://x.com/${inviteTarget.username}`, "_blank", "noopener,noreferrer");
    setInviteModalOpen(false);
  };

  const controls = (
    <div className="flex items-center gap-x-2">
      <Table.ViewButton table={table as unknown as Ttable.Table<unknown>} />
    </div>
  );

  return (
    <>
      {variant === "community" ? (
        <div className="section-heading mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="section-title">Community profiles</h2>
          </div>
          {controls}
        </div>
      ) : (
        <div className="mb-2 flex items-center justify-between gap-x-2 px-2">
          {controls}
        </div>
      )}

      {isTagSegmentsLoading ? (
        <div className="mb-3 flex flex-wrap gap-2 px-2">
          <div className="h-8 w-24 animate-pulse rounded-full bg-subtle-bg" />
          <div className="h-8 w-24 animate-pulse rounded-full bg-subtle-bg" />
          <div className="h-8 w-24 animate-pulse rounded-full bg-subtle-bg" />
        </div>
      ) : null}

      {FOLLOWER_SEGMENT_TABS.length > 0 ? (
        <div className="mb-3 flex flex-col gap-2 px-2 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-full overflow-x-auto py-1 -my-1">
            <div className="inline-flex h-8 items-center gap-0 overflow-visible rounded-full bg-secondary-bg p-0.5 text-sm shadow-[var(--table-chip-shadow)]">
              {FOLLOWER_SEGMENT_TABS.map((tab) => {
                const isActive = tab.id === selectedSegment;
                const tabCount = tagSegmentsByKey[tab.id]?.count ?? 0;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedSegment(tab.id)}
                    className={cn(
                      tabBaseClass,
                      isActive
                        ? "bg-primary-card text-red border-subtle-border shadow-[0_2px_10px_rgba(15,23,42,0.16)]"
                        : "text-secondary-text hover:bg-tertiary-bg hover:text-primary-text"
                    )}
                    aria-pressed={isActive}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-medium transition-colors tabular-nums",
                        isActive
                          ? "bg-red text-white"
                          : "bg-secondary-bg text-secondary-text group-hover:bg-primary-card group-hover:text-primary-text"
                      )}
                    >
                      {tabCount.toLocaleString()}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

        </div>
      ) : null}

      <Table.Container
        isLoading={isInitialLoading}
        error={
          followersQuery.error || tagSegmentsQuery.error
            ? "Error loading followers."
            : undefined
        }
        className="max-h-[470px]"
        headerCellClassName="pointer-events-none"
        defaultColumnTemplate={columnTemplate}
        table={table}
        hasMore={false}
        loadMoreRef={loadMoreRef}
      >
        {!isInitialLoading && isEmpty ? (
          <li className="col-span-full pt-24 flex items-center justify-center text-xs text-tertiary-text">
            Nothing here yet
          </li>
        ) : null}
      </Table.Container>

      <Dialog open={inviteModalOpen} onOpenChange={setInviteModalOpen}>
        <DialogContent className="max-w-[560px] p-4">
          <DialogHeader>
            <DialogTitle>Invite @{inviteTarget?.username}</DialogTitle>
            <DialogDescription>
              Choose how you want to invite this account to Dopamyn.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="rounded-md border border-subtle-border bg-secondary-bg px-3 py-2 text-sm text-primary-text break-all">
              {referralUrl || "Referral link unavailable"}
            </div>

            <div className="rounded-lg overflow-hidden border border-subtle-border">
              <ReferralCard referralCode={user?.referral_code || ""} />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button
                type="button"
                onClick={handleInviteViaDm}
                disabled={!canOpenDm}
              >
                DM on X
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={handleInviteViaReply}
              >
                Reply on Profile
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function FollowerProfiles({
  searchText,
  variant = "default",
  activeHandle,
}: {
  searchText?: string;
  variant?: "default" | "community";
  activeHandle?: string;
}) {
  void searchText;
  return <FollowersList variant={variant} activeHandleOverride={activeHandle} />;
}

export { FollowerProfiles };
