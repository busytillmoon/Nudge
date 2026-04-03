"use client";

import { useState, useRef, useMemo, useEffect, useCallback, type SVGProps, ComponentType } from "react";
import { useObserver } from "@/hooks/use-observer";
import { useDirectoryProfiles, useDirectoryProfilesByHandles } from "../api";
import { transformDirectoryProfile, transformDirectoryProfiles } from "../dto";
import type { DirectoryProfile, DirectorySortKey, DirectoryProfilesResponse, DirectoryFilterParams } from "../types";
import { createColumnHelper } from "@/features/table/utils";
import { useReactTable } from "@/features/table/hook";
import * as Table from "@/features/table/table";
import { PopupContent } from "@/features/table/cell";
import type * as Ttable from "@tanstack/react-table";
import {
  UserRoundIcon,
  StarIcon,
  BrainIcon,
  ChartNoAxesColumnIncreasingIcon,
  BriefcaseIcon,
  TrendingUpIcon,
  MessageSquareIcon,
  LinkIcon,
  InstagramIcon,
  HashIcon,
  UsersIcon,
  GlobeIcon,
  CalendarIcon,
  Youtube,
  Music2,
  X,
  Landmark,
  Paintbrush,
  MoreHorizontal,
} from "@/components/icons";
import { XIcon } from "@/public/icons/XIcon";
import { ArrowLabelIcon } from "@/components/icons/arrow-label";
import { formatCompactNumber } from "@/features/competitors/utils";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import { SaveToAudienceModal } from "@/features/audiences/components";
import { NumberFilter } from "@/features/table/filter/number-filter";
import { IncludesFilter } from "@/features/table/filter/includes-filter";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FILTER_SYNC_MAPPINGS } from "../config/filterSyncConfig";
import { useDirectoryTableFilterSync } from "../hooks/useDirectoryTableFilterSync";
import { truncateText } from "@/lib/helper";
import { normalizeXHandle } from "@/lib/x-handle";
import {
  ENTITY_COLUMN_LABELS,
  DIRECTORY_COLUMN_WIDTHS,
} from "../config/directoryColumnVisibility";
import type { DirectoryTabId } from "../config/directoryTabs";
import { TargetIcon } from "@/components/icons";
import { EntityTagIcons } from "@/components/account-table/columns/shared-columns";
import { useTableSelection } from "../hooks/useTableSelection";
import type { ContextMenuState } from "@/components/account-table/AccountTableSelection";
import {
  SelectionBar,
  RowContextMenuPortal,
  DragGhost,
  useSelectionDragDrop,
  useAddSelectedToAudience,
  SaveToAudienceModalBatch,
} from "@/components/account-table/AccountTableSelection";
import type { AccountSelectionAccessors } from "@/components/account-table/types";
import { useRouter } from "next/navigation";
import { RewardMedalIcon } from "@/components/icons/reward-broch-icon";
import { VcBankIcon } from "@/components/icons/vc-bank-icon";
import { WhaleIcon } from "@/components/icons/whale-icon";
import { getDirectoryTableLayout } from "./directory-table-layout";

const ALL_CONTACTS_FILTER_COLUMN_IDS = new Set(
  FILTER_SYNC_MAPPINGS.map((m) => m.columnId)
);

const COMPACT_VISIBLE_COLUMN_IDS = [
  "entity",
  "about",
  "followers",
  "smartFollowers",
  "avgViews30d",
  "totalEngagements30d",
  // "totalTweets30d",
  "saveAction",
] as const;

const COMPACT_COLUMN_WIDTHS: Record<string, string> = {
  ...DIRECTORY_COLUMN_WIDTHS,
  entity: "minmax(220px, 1.65fr)",
  about: "minmax(244px, 1.52fr)",
  followers: "minmax(82px, 0.72fr)",
  smartFollowers: "minmax(128px, 0.92fr)",
  avgViews30d: "minmax(108px, 0.95fr)",
  totalEngagements30d: "minmax(148px, 0.98fr)",
  saveAction: "minmax(108px, 0.78fr)",
};

const SORT_KEY_OVERRIDES: Partial<Record<string, { asc: DirectorySortKey; desc: DirectorySortKey }>> = {
  score: { asc: "quality_score_asc", desc: "quality_score_desc" },
};

// Column builder
const columnBuilder = createColumnHelper<DirectoryProfile>();

// Asset class display labels
const ASSET_CLASS_LABELS: Record<string, string> = {
  defi: "DeFi",
  rwa: "RWA",
  nft: "NFT",
  perps: "Perps",
  prediction_market: "Prediction Market",
  degen_utility: "Degen Utility",
  institutional: "Institutional",
  degen_meme: "Degen Meme",
  other: "Other",
  unclassified: "Unclassified",
};

// 16 = 14 content chars + "..." (helper uses maxLength-2 for content)
const TRUNCATE_LENGTH = 16;

type BadgeVariant = "subtle" | "blue" | "green";
type TagGlyph = {
  id: string;
  label: string;
  icon: ComponentType<any>;
  hoverClass: string;
};

const TAG_GLYPHS: TagGlyph[] = [
  {
    id: "project",
    label: "Project",
    icon: Landmark,
    hoverClass: "group-hover/row:text-[#0b65c2]",
  },
  {
    id: "service",
    label: "Service Provider",
    icon: BriefcaseIcon,
    hoverClass: "group-hover/row:text-[#17803d]",
  },
  {
    id: "creative",
    label: "Creative",
    icon: Paintbrush,
    hoverClass: "group-hover/row:text-[#2f9ed5]",
  },
  {
    id: "expert",
    label: "Expert",
    icon: RewardMedalIcon,
    hoverClass: "group-hover/row:text-[#4f59d9]",
  },
  {
    id: "whale",
    label: "Whale",
    icon: WhaleIcon,
    hoverClass: "group-hover/row:text-[#9b4bd6]",
  },
  {
    id: "investor",
    label: "Investor",
    icon: VcBankIcon,
    hoverClass: "group-hover/row:text-[#0b65c2]",
  },
];

function mapTagToGlyph(tag: string): TagGlyph {
  const normalized = tag.toLowerCase();

  if (
    normalized.includes("vc") ||
    normalized.includes("invest") ||
    normalized.includes("venture") ||
    normalized.includes("capital") ||
    normalized.includes("angel")
  ) {
    return TAG_GLYPHS.find((g) => g.id === "investor")!;
  }

  if (
    normalized.includes("service") ||
    normalized.includes("agency") ||
    normalized.includes("provider") ||
    normalized.includes("operations") ||
    normalized.includes("bizdev")
  ) {
    return TAG_GLYPHS.find((g) => g.id === "service")!;
  }

  if (
    normalized.includes("artist") ||
    normalized.includes("design") ||
    normalized.includes("creative") ||
    normalized.includes("content")
  ) {
    return TAG_GLYPHS.find((g) => g.id === "creative")!;
  }

  if (
    normalized.includes("kol") ||
    normalized.includes("influencer") ||
    normalized.includes("ambassador") ||
    normalized.includes("educator") ||
    normalized.includes("researcher")
  ) {
    return TAG_GLYPHS.find((g) => g.id === "expert")!;
  }

  if (normalized.includes("whale") || normalized.includes("trader") || normalized.includes("degen")) {
    return TAG_GLYPHS.find((g) => g.id === "whale")!;
  }

  return TAG_GLYPHS.find((g) => g.id === "project")!;
}

function getDirectoryDisplayName(name: string) {
  return name.length > 20 ? `${name.slice(0, 20)}...` : name;
}

function getDirectoryAboutText(
  profile: Pick<DirectoryProfile, "currentCompany" | "currentRoleTitle" | "pastCompanies" | "bio">
) {
  const company = profile.currentCompany?.trim() || "";
  const roleTitle = profile.currentRoleTitle?.trim() || "";
  const pastCompany = profile.pastCompanies?.find((item) => item?.trim())?.trim() || "";

  if (!roleTitle && !company && !pastCompany) {
    return profile.bio?.trim() || null;
  }

  if (roleTitle && company) {
    return `${roleTitle} at ${company}${pastCompany ? `, Ex-${pastCompany}` : ""}`;
  }

  if (company) {
    return `${company}${pastCompany ? `, Ex-${pastCompany}` : ""}`;
  }

  if (roleTitle) {
    return `${roleTitle}${pastCompany ? `, Ex-${pastCompany}` : ""}`;
  }

  return pastCompany ? `Ex-${pastCompany}` : null;
}

function formatOptionalDirectoryMetric(value: number | null | undefined) {
  if (!value || value === 0) {
    return "-";
  }

  return formatCompactNumber(value);
}

function getDirectoryProfileUrl(handle?: string) {
  const normalizedHandle = normalizeXHandle(handle);
  return normalizedHandle
    ? `https://x.com/${encodeURIComponent(normalizedHandle)}`
    : null;
}

type EngagementSegment = {
  id: "likes" | "retweets" | "replies";
  label: string;
  value: number;
  color: string;
};

function EngagementBreakdownBar({
  likes,
  retweets,
  replies,
}: {
  likes: number;
  retweets: number;
  replies: number;
}) {
  const segments: EngagementSegment[] = [
    { id: "likes", label: "Likes", value: likes, color: "#198C37" },
    { id: "retweets", label: "Reposts", value: retweets, color: "#35A2D8" },
    { id: "replies", label: "Replies", value: replies, color: "#F0A61F" },
  ];

  const visibleSegments = segments.filter((segment) => segment.value > 0);
  if (visibleSegments.length === 0) {
    return <span className="h-2 w-14 rounded-full bg-subtle-border" aria-hidden="true" />;
  }

  const total = visibleSegments.reduce((sum, segment) => sum + segment.value, 0);

  return (
    <TooltipProvider delayDuration={120}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            className="inline-flex h-2 w-14 overflow-hidden rounded-full bg-subtle-border"
            role="img"
            aria-label="30d engagement breakdown"
          >
            {visibleSegments.map((segment, index) => {
              const width = Math.max((segment.value / total) * 100, 4);

              return (
                <span
                  key={segment.id}
                  className={cn(
                    "h-full transition-opacity hover:opacity-85",
                    index === 0 && "rounded-l-full",
                    index === visibleSegments.length - 1 && "rounded-r-full"
                  )}
                  style={{ width: `${width}%`, backgroundColor: segment.color }}
                />
              );
            })}
          </div>
        </TooltipTrigger>
        <TooltipContent side="top">
          <div className="flex flex-col gap-1 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 text-[#198C37]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#198C37]" aria-hidden="true" />
              Likes: {formatCompactNumber(likes)}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#35A2D8]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#35A2D8]" aria-hidden="true" />
              Reposts: {formatCompactNumber(retweets)}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#F0A61F]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F0A61F]" aria-hidden="true" />
              Replies: {formatCompactNumber(replies)}
            </span>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function ProjectAvatar({
  project,
  index,
}: {
  project: string;
  index: number;
}) {
  const [imageError, setImageError] = useState(false);
  const cleaned = project.replace(/^@/, "").trim();
  const iconSrc = cleaned
    ? `https://unavatar.io/x/${encodeURIComponent(cleaned)}?fallback=false`
    : "";
  const fallback = cleaned.charAt(0).toUpperCase() || "?";

  return (
    <span
      className="relative inline-flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full border border-subtle-border bg-secondary-bg ring-2 ring-primary-bg"
      style={{ zIndex: 40 - index }}
    >
      {!imageError && iconSrc ? (
        <img
          src={iconSrc}
          alt={project}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setImageError(true)}
        />
      ) : (
        <span className="text-2xs font-semibold text-secondary-text">
          {fallback}
        </span>
      )}
    </span>
  );
}

function StackedProjectIcons({ projects }: { projects?: string[] }) {
  const normalizedProjects = (projects || [])
    .map((p) => p?.trim())
    .filter((p): p is string => Boolean(p));

  if (normalizedProjects.length === 0) {
    return <span className="text-tertiary-text text-sm">&minus;</span>;
  }

  return (
    <TooltipProvider delayDuration={120}>
      <div className="inline-flex items-center">
        <div className="inline-flex -space-x-2">
          {normalizedProjects.map((project, idx) => (
            <Tooltip key={`${project}-${idx}`}>
              <TooltipTrigger asChild>
                <span>
                  <ProjectAvatar project={project} index={idx} />
                </span>
              </TooltipTrigger>
              <TooltipContent side="top">
                <span className="text-xs">{project}</span>
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
      </div>
    </TooltipProvider>
  );
}

function TruncatedPillsCell({
  items,
  variant = "subtle",
  className = "",
  capitalize = true,
}: {
  items: string[];
  variant?: BadgeVariant;
  className?: string;
  capitalize?: boolean;
}) {
  if (items.length === 0) return <span className="text-tertiary-text text-sm">&minus;</span>;
  const first = items[0];
  const firstDisplay = truncateText(first, TRUNCATE_LENGTH);
  const isTruncated = first.length > TRUNCATE_LENGTH;
  const remaining = items.slice(1);
  const remainingCount = remaining.length;

  const firstBadge = (
    <Badge variant={variant} className={cn("text-xs shrink-0", capitalize && "capitalize", className)}>
      {firstDisplay}
    </Badge>
  );

  return (
    <TooltipProvider>
      <div className="flex items-center gap-1 min-w-0">
        {isTruncated ? (
          <Tooltip>
            <TooltipTrigger asChild>{firstBadge}</TooltipTrigger>
            <TooltipContent>{first}</TooltipContent>
          </Tooltip>
        ) : (
          firstBadge
        )}
        {remainingCount > 0 && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge variant={variant} className={cn("text-tertiary-text shrink-0", className)}>
                +{remainingCount}
              </Badge>
            </TooltipTrigger>
            <TooltipContent>
              <div className="flex flex-col gap-1">
                {remaining.map((item, idx) => (
                  <span key={idx} className={capitalize ? "capitalize" : ""}>
                    {item}
                  </span>
                ))}
              </div>
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </TooltipProvider>
  );
}

function CompanyAvatar({
  company,
}: {
  company: string;
}) {
  const [imageError, setImageError] = useState(false);
  const handle = company.replace(/^@/, "").replace(/\s+/g, "");
  const iconSrc = handle
    ? `https://unavatar.io/x/${encodeURIComponent(handle)}?fallback=false`
    : "";

  return (
    <span className="h-5 w-5 shrink-0 overflow-hidden rounded-md bg-subtle-bg border border-subtle-border">
      {!imageError && iconSrc ? (
        <img
          src={iconSrc}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setImageError(true)}
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-2xs font-semibold text-secondary-text">
          {company.charAt(0).toUpperCase()}
        </span>
      )}
    </span>
  );
}

function CompanyIdentity({
  company,
  className,
}: {
  company: string;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5 align-middle leading-5", className)}>
      <CompanyAvatar company={company} />
      <span className="truncate transition-colors">{company}</span>
    </span>
  );
}

function ExCompanyIcon({
  company,
  withComma = false,
  className,
}: {
  company: string;
  withComma?: boolean;
  className?: string;
}) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className={cn(
            "inline-flex shrink-0 items-center gap-1.5 align-middle text-sm leading-5 text-secondary-text transition-colors",
            className
          )}>
            <span className="font-medium transition-colors">
              {withComma ? ", Ex-" : "Ex-"}
            </span>
            <CompanyAvatar company={company} />
          </span>
        </TooltipTrigger>
        <TooltipContent>{company}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/** Build trader total columns (total_tweet_count, total_symbol_count) - show when tags=traders */
function getTraderTotalColumnDefs() {
  return [
    columnBuilder.accessorFn(
      (row) => row.traderAssetSummary?.total_tweet_count ?? 0,
      {
        id: "total_tweet_count",
        label: "Total Posts",
        meta: { visibilityCategory: "Trader Metrics" },
        sortKey: { asc: "total_tweet_count_asc", desc: "total_tweet_count_desc" },
        header: () => (
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <TrendingUpIcon className="size-[12px]" />
            Total Posts
          </span>
        ),
        cell: (props) => {
          const count = props.getValue();
          if (count === 0) return <span className="text-tertiary-text text-sm">&minus;</span>;
          return <span>{formatCompactNumber(count)}</span>;
        },
      }
    ),
    columnBuilder.accessorFn(
      (row) => row.traderAssetSummary?.total_symbol_count ?? 0,
      {
        id: "total_symbol_count",
        label: "Total Symbols",
        meta: { visibilityCategory: "Trader Metrics" },
        sortKey: { asc: "total_symbol_count_asc", desc: "total_symbol_count_desc" },
        header: () => (
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <HashIcon className="size-[12px]" />
            Total Symbols
          </span>
        ),
        cell: (props) => {
          const count = props.getValue();
          if (count === 0) return <span className="text-tertiary-text text-sm">&minus;</span>;
          return <span>{formatCompactNumber(count)}</span>;
        },
      }
    ),
  ];
}

/** Build asset class column defs (tweet count + symbol count) for the given asset class */
function getAssetClassColumnDefs(assetClass: string) {
  const label = ASSET_CLASS_LABELS[assetClass] ?? assetClass;
  return [
    columnBuilder.accessorFn(
      (row) => row.traderAssetSummary?.asset_class_tweet_counts?.[assetClass] ?? 0,
      {
        id: `${assetClass}_tweet_count`,
        label: `${label} Posts`,
        meta: { visibilityCategory: "Trader Metrics" },
        sortKey: { asc: `${assetClass}_tweet_count_asc`, desc: `${assetClass}_tweet_count_desc` },
        header: () => (
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <TrendingUpIcon className="size-[12px]" />
            {label} Posts
          </span>
        ),
        cell: (props) => {
          const count = props.getValue();
          if (count === 0) return <span className="text-tertiary-text text-sm">&minus;</span>;
          return <span>{formatCompactNumber(count)}</span>;
        },
      }
    ),
    columnBuilder.accessorFn(
      (row) => row.traderAssetSummary?.asset_class_symbol_counts?.[assetClass] ?? 0,
      {
        id: `${assetClass}_symbol_count`,
        label: `${label} Symbols`,
        meta: { visibilityCategory: "Trader Metrics" },
        sortKey: { asc: `${assetClass}_symbol_count_asc`, desc: `${assetClass}_symbol_count_desc` },
        header: () => (
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <HashIcon className="size-[12px]" />
            {label} Symbols
          </span>
        ),
        cell: (props) => {
          const count = props.getValue();
          if (count === 0) return <span className="text-tertiary-text text-sm">&minus;</span>;
          return <span>{formatCompactNumber(count)}</span>;
        },
      }
    ),
  ];
}

function getBaseColumnDefs(entityLabel: string) {
  return [
    columnBuilder.accessorFn((row) => row.handle?.replace("@", "") || row.name, {
      id: "entity",
      label: entityLabel,
      meta: { visibilityCategory: "Overview" },
      sortKey: { asc: "author_asc", desc: "author_desc" },
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <UserRoundIcon className="size-[12px]" />
          {entityLabel}
        </span>
      ),
      cell: (props) => {
        const item = props.row.original;
        const displayName = getDirectoryDisplayName(item.name);

        return (
          <div className="flex items-center gap-2 relative min-w-0 flex-1">
            {/* Avatar and name in middle */}
            {item.profileImage ? (
              <img
                src={item.profileImage}
                alt=""
                width={24}
                height={24}
                className="rounded-full object-cover shrink-0"
              />
            ) : (
              <UserRoundIcon className="text-tertiary-text size-[24px] bg-subtle-bg rounded-full p-1 shrink-0" />
            )}

            <span className="inline-flex min-w-0 items-center gap-1.5">
              <span className="truncate font-medium text-primary-text" title={item.name}>{displayName}</span>
              <EntityTagIcons tags={item.tags} />
            </span>
          </div>
        );
      },
    }),
    columnBuilder.accessorFn((row) => getDirectoryAboutText(row) ?? "-", {
      id: "about",
      label: "About",
      meta: { visibilityCategory: "Company & Role" },
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <BriefcaseIcon className="size-[12px]" />
          About
        </span>
      ),
      cell: (props) => {
        const roleTitle = props.row.original.currentRoleTitle?.trim() || "";
        const company = props.row.original.currentCompany?.trim() || "";
        const pastCompany = props.row.original.pastCompanies?.find((item) => item?.trim())?.trim() || "";

        if (!roleTitle && !company && !pastCompany) {
          const bio = props.row.original.bio?.trim();
          if (bio) {
            return (
              <span className="truncate text-sm text-secondary-text transition-colors group-hover/row:text-primary-text" title={bio}>
                {bio}
              </span>
            );
          }
          return <span className="text-tertiary-text text-sm">&minus;</span>;
        }

        if (roleTitle && company) {
          return (
            <div className="inline-flex min-w-0 items-center gap-2 text-sm leading-5 text-secondary-text transition-colors group-hover/row:text-primary-text">
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <span className="truncate transition-colors">
                  {roleTitle}
                  <span className="text-secondary-text transition-colors group-hover/row:text-primary-text"> at</span>
                </span>
                <CompanyIdentity
                  company={company}
                  className="text-secondary-text transition-colors group-hover/row:text-primary-text"
                />
              </span>
              {pastCompany ? (
                <ExCompanyIcon
                  company={pastCompany}
                  withComma
                  className="group-hover/row:text-primary-text"
                />
              ) : null}
            </div>
          );
        }

        if (company) {
          return (
            <div className="inline-flex min-w-0 items-center gap-2 text-sm leading-5 text-secondary-text transition-colors group-hover/row:text-primary-text">
              <CompanyIdentity
                company={company}
                className="text-secondary-text transition-colors group-hover/row:text-primary-text"
              />
              {pastCompany ? (
                <ExCompanyIcon
                  company={pastCompany}
                  withComma
                  className="group-hover/row:text-primary-text"
                />
              ) : null}
            </div>
          );
        }

        if (roleTitle) {
          return (
            <div className="inline-flex min-w-0 items-center gap-2 text-sm leading-5 text-secondary-text transition-colors group-hover/row:text-primary-text">
              <span className="truncate transition-colors">{roleTitle}</span>
              {pastCompany ? (
                <ExCompanyIcon
                  company={pastCompany}
                  withComma
                  className="group-hover/row:text-primary-text"
                />
              ) : null}
            </div>
          );
        }

        return (
          <ExCompanyIcon
            company={pastCompany}
            className="group-hover/row:text-primary-text"
          />
        );
      },
    }),
    columnBuilder.accessorFn((row) => {
      const handle = row.handle?.replace("@", "") || "";
      return { handle, item: row };
    }, {
      id: "social",
      label: "Socials",
      meta: { visibilityCategory: "Overview" },
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <LinkIcon className="size-[12px]" />
          Socials
        </span>
      ),
      cell: (props) => {
        const { handle, item } = props.getValue();

        // Helper function to build URL - handles both full URLs and handles
        const buildSocialUrl = (handle: string | undefined, baseUrl: string, prefix: string = "") => {
          if (!handle || handle === "-") return null;

          // If handle already starts with http/https, use it directly
          if (handle.startsWith("http://") || handle.startsWith("https://")) {
            return handle;
          }

          // Remove @ if already present and add prefix if needed
          const cleanHandle = handle.replace(/^@+/, "");
          const finalPrefix = prefix && !cleanHandle.startsWith(prefix) ? prefix : "";

          // Otherwise, construct the URL
          return `${baseUrl}${finalPrefix}${cleanHandle}`;
        };

        // Helper function to build website URL
        const buildWebsiteUrl = (website: string | undefined) => {
          if (!website || website === "-") return null;

          // If website already starts with http/https, use it directly
          if (website.startsWith("http://") || website.startsWith("https://")) {
            return website;
          }

          // Otherwise, add https:// prefix
          return `https://${website}`;
        };

        // Define all social media platforms and website - filter to only show those with links
        const socialPlatforms = [
          {
            platform: "Twitter",
            handle: handle,
            url: handle ? `https://x.com/${handle}` : null,
            icon: XIcon,
          },
          {
            platform: "Instagram",
            handle: item.instagramHandle,
            url: buildSocialUrl(item.instagramHandle, "https://instagram.com/"),
            icon: InstagramIcon,
          },
          {
            platform: "YouTube",
            handle: item.youtubeHandle,
            url: buildSocialUrl(item.youtubeHandle, "https://youtube.com/"),
            icon: Youtube,
          },
          {
            platform: "TikTok",
            handle: item.tiktokHandle,
            url: buildSocialUrl(item.tiktokHandle, "https://tiktok.com/@"),
            icon: Music2,
          },
          // {
          //   platform: "LinkedIn",
          //   handle: item.linkedinHandle,
          //   url: item.linkedinHandle ? `https://linkedin.com${item.linkedinHandle}` : null,
          //   icon: LinkedinIcon,
          // },
          {
            platform: "Website",
            handle: item.websites,
            url: buildWebsiteUrl(item.websites),
            icon: LinkIcon,
          },
          {
            platform: "Twitter URL",
            handle: item.urlInTwitterBio,
            url: buildWebsiteUrl(item.urlInTwitterBio),
            icon: GlobeIcon,
          },
        ].filter((social) => social.url !== null); // Only show icons with available links

        if (socialPlatforms.length === 0) {
          return <span className="text-tertiary-text text-sm">&minus;</span>;
        }

        return (
          <TooltipProvider delayDuration={120}>
            <div className="flex gap-0">
              {socialPlatforms.map((social, idx) => {
                const Icon = social.icon;
                const cta =
                  social.platform === "Website" || social.platform === "Twitter URL"
                    ? "Visit site"
                    : `Open on ${social.platform === "Twitter" ? "𝕏" : social.platform}`;

                return (
                  <Tooltip key={idx}>
                    <TooltipTrigger asChild>
                      <a
                        href={social.url!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-md text-secondary-text transition-colors hover:bg-subtle-bg hover:text-primary-text"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Icon className="size-3.5" />
                      </a>
                    </TooltipTrigger>
                    <TooltipContent side="top">
                      <span className="text-xs">{cta}</span>
                    </TooltipContent>
                  </Tooltip>
                );
              })}
            </div>
          </TooltipProvider>
        );
      },
    }),
    // Projects: ecosystems
    columnBuilder.accessorFn((row) => row.ecosystems?.join(", ") ?? "", {
      id: "ecosystems",
      label: "Ecosystems",
      meta: { visibilityCategory: "Overview" },
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <GlobeIcon className="size-[12px]" />
          Ecosystems
        </span>
      ),
      cell: (props) => {
        const item = props.row.original;
        const ecosystems = item.ecosystems || [];
        return <TruncatedPillsCell items={ecosystems} />;
      },
    }),
    // VCs: sector focus
    columnBuilder.accessorFn((row) => row.sectorFocus?.join(", ") ?? "", {
      id: "sectorFocus",
      label: "Sector Focus",
      meta: { visibilityCategory: "Overview" },
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <TargetIcon className="size-[12px]" />
          Sector
        </span>
      ),
      cell: (props) => {
        const item = props.row.original;
        const sectors = item.sectorFocus || [];
        return <TruncatedPillsCell items={sectors} />;
      },
    }),
    // Outreach: events (Luma)
    columnBuilder.accessorFn((row) => row.lumaEventsCount ?? 0, {
      id: "events",
      label: "Events",
      meta: { visibilityCategory: "Luma" },
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <CalendarIcon className="size-[12px]" />
          Events
        </span>
      ),
      cell: (props) => {
        const events = props.getValue();
        return (
          <span className={cn("font-medium", events > 0 ? "text-primary-text" : "text-tertiary-text")}>
            {events || 0}
          </span>
        );
      },
    }),
    columnBuilder.accessorFn((row) => row.qualityScore, {
      id: "score",
      label: "Score",
      meta: { visibilityCategory: "Overview" },
      sortKey: { asc: "quality_score_asc", desc: "quality_score_desc" },
      filterNode: (props) => <NumberFilter {...props} />,
      filterMapper: ({ filterValue }) => {
        if (filterValue.type === "number-range") {
          const [min, max] = filterValue.value;
          return [
            ["quality_score_gte", min],
            ["quality_score_lte", max],
          ];
        }
        return ["quality_score_gte", filterValue.value[0]];
      },
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <StarIcon className="size-[12px]" />
          Score
        </span>
      ),
      cell: (props) => {
        const score = props.getValue();
        return (
          <div className="flex items-center gap-1">
            <span
              className={cn(
                "font-medium",
                score >= 8 ? "text-green" : score >= 5 ? "text-yellow" : "text-red"
              )}
            >
              {score?.toFixed(1) || "0"}
            </span>
            <span className="text-secondary-text text-xs">/10</span>
          </div>
        );
      },
    }),
    columnBuilder.accessorFn((row) => row.followers, {
      id: "followers",
      label: "Followers",
      meta: { visibilityCategory: "𝕏 (Twitter) KPIs" },
      sortKey: { asc: "followers_count_asc", desc: "followers_count_desc" },
      filterNode: (props) => <NumberFilter {...props} />,
      filterMapper: ({ filterValue }) => {
        if (filterValue.type === "number-range") {
          const [min, max] = filterValue.value;
          return [
            ["followers_count_gte", min],
            ["followers_count_lte", max],
          ];
        }
        return ["followers_count_gte", filterValue.value[0]];
      },
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <ArrowLabelIcon className="size-[12px]" />
          Followers
        </span>
      ),
      cell: (props) => {
        const followers = props.getValue();
        const formatted = String(new Intl.NumberFormat("en").format(followers));
        return (
          <PopupContent popup={formatted}>
            {formatCompactNumber(followers)}
          </PopupContent>
        );
      },
    }),
    columnBuilder.accessorFn((row) => row.smartFollowers, {
      id: "smartFollowers",
      label: "Smarts",
      meta: { visibilityCategory: "𝕏 (Twitter) KPIs" },
      sortKey: { asc: "smart_followers_count_asc", desc: "smart_followers_count_desc" },
      filterNode: (props) => <NumberFilter {...props} />,
      filterMapper: ({ filterValue }) => {
        if (filterValue.type === "number-range") {
          const [min, max] = filterValue.value;
          return [
            ["smart_followers_count_gte", min],
            ["smart_followers_count_lte", max],
          ];
        }
        return ["smart_followers_count_gte", filterValue.value[0]];
      },
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <BrainIcon className="size-[12px]" />
          Smarts
        </span>
      ),
      cell: (props) => {
        const smartFollowers = props.getValue();
        const formatted = String(new Intl.NumberFormat("en").format(smartFollowers));
        const smartFollowersPercent = props.row.original.smartFollowersPercent ?? 0;
        const smartFollowersTooltip = (
          <div className="flex flex-col gap-0.5">
            <span>{formatted}</span>
            <span className="text-xs text-secondary-text">
              {smartFollowersPercent.toFixed(1)}% of followers
            </span>
          </div>
        );

        return (
          <div className="flex items-center justify-start gap-1.5">
            <PopupContent popup={smartFollowersTooltip}>
              {formatCompactNumber(smartFollowers)}
            </PopupContent>
          </div>
        );
      },
    }),
    columnBuilder.accessorFn((row) => row.avgViews7d, {
      id: "avgViews7d",
      label: "Avg. Views (7d)",
      meta: { visibilityCategory: "𝕏 (Twitter) KPIs" },
      sortKey: { asc: "average_views_7day_asc", desc: "average_views_7day_desc" },
      filterNode: (props) => <NumberFilter {...props} />,
      filterMapper: ({ filterValue }) => {
        if (filterValue.type === "number-range") {
          const [min, max] = filterValue.value;
          return [
            ["average_views_7day_gte", min],
            ["average_views_7day_lte", max],
          ];
        }
        return ["average_views_7day_gte", filterValue.value[0]];
      },
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <ChartNoAxesColumnIncreasingIcon className="size-[12px]" />
          Avg. Views (7d)
        </span>
      ),
      cell: (props) => {
        const views = props.getValue();
        if (!views || views === 0) {
          return <span className="text-tertiary-text">&minus;</span>;
        }
        const formatted = String(new Intl.NumberFormat("en").format(views));
        return (
          <PopupContent popup={formatted}>
            {formatCompactNumber(views)}
          </PopupContent>
        );
      },
    }),
    columnBuilder.accessorFn((row) => row.avgViews30d, {
      id: "avgViews30d",
      label: "Avg. Views (30d)",
      meta: { visibilityCategory: "𝕏 (Twitter) KPIs" },
      sortKey: { asc: "average_views_30day_asc", desc: "average_views_30day_desc" },
      filterNode: (props) => <NumberFilter {...props} />,
      filterMapper: ({ filterValue }) => {
        if (filterValue.type === "number-range") {
          const [min, max] = filterValue.value;
          return [
            ["average_views_30day_gte", min],
            ["average_views_30day_lte", max],
          ];
        }
        return ["average_views_30day_gte", filterValue.value[0]];
      },
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <ChartNoAxesColumnIncreasingIcon className="size-[12px]" />
          Avg. Views (30d)
        </span>
      ),
      cell: (props) => {
        const views = props.getValue();
        if (!views || views === 0) {
          return <span className="text-tertiary-text">&minus;</span>;
        }
        const formatted = String(new Intl.NumberFormat("en").format(views));
        return (
          <PopupContent popup={formatted}>
            {formatCompactNumber(views)}
          </PopupContent>
        );
      },
    }),
    columnBuilder.accessorFn((row) => row.totalTweets30d, {
      id: "totalTweets30d",
      label: "Activity",
      meta: { visibilityCategory: "𝕏 (Twitter) KPIs" },
      filterNode: (props) => <NumberFilter {...props} />,
      filterMapper: ({ filterValue }) => {
        if (filterValue.type === "number-range") {
          const [min, max] = filterValue.value;
          return [
            ["total_tweets_30day_gte", min],
            ["total_tweets_30day_lte", max],
          ];
        }
        return ["total_tweets_30day_gte", filterValue.value[0]];
      },
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <TrendingUpIcon className="size-[12px]" />
          Activity
        </span>
      ),
      cell: (props) => {
        const tweets = props.getValue();
        const formatted = String(new Intl.NumberFormat("en").format(tweets));
        return (
          <PopupContent popup={formatted}>
            {formatCompactNumber(tweets)}
          </PopupContent>
        );
      },
    }),
    columnBuilder.accessorFn((row) => row.totalEngagements30d, {
      id: "totalEngagements30d",
      label: "30d Engagement",
      meta: { visibilityCategory: "𝕏 (Twitter) KPIs" },
      sortKey: { asc: "total_engagements_30day_asc", desc: "total_engagements_30day_desc" },
      filterNode: (props) => <NumberFilter {...props} />,
      filterMapper: ({ filterValue }) => {
        if (filterValue.type === "number-range") {
          const [min, max] = filterValue.value;
          return [
            ["total_engagements_30day_gte", min],
            ["total_engagements_30day_lte", max],
          ];
        }
        return ["total_engagements_30day_gte", filterValue.value[0]];
      },
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <MessageSquareIcon className="size-[12px]" />
          30d Engagement
        </span>
      ),
      cell: (props) => {
        const engagements = props.getValue();
        const formatted = String(new Intl.NumberFormat("en").format(engagements));
        const likes = props.row.original.tweetsDistribution?.total_likes_30day ?? 0;
        const retweets = props.row.original.tweetsDistribution?.total_retweets_30day ?? 0;
        const replies = props.row.original.tweetsDistribution?.total_replies_30day ?? 0;
        return (
          <div className="inline-flex items-center gap-2">
            <PopupContent popup={formatted}>
              {formatCompactNumber(engagements)}
            </PopupContent>
            <EngagementBreakdownBar likes={likes} retweets={retweets} replies={replies} />
          </div>
        );
      },
    }),
    columnBuilder.accessorFn((row) => {
      const count = row.followingsCount;
      if (!count || count === "-") return 0;
      return parseInt(count, 10) || 0;
    }, {
      id: "followingsCount",
      label: "Following",
      meta: { visibilityCategory: "𝕏 (Twitter) KPIs" },
      filterNode: (props) => <NumberFilter {...props} />,
      filterMapper: ({ filterValue }) => {
        if (filterValue.type === "number-range") {
          const [min, max] = filterValue.value;
          return [
            ["followings_count_gte", min],
            ["followings_count_lte", max],
          ];
        }
        return ["followings_count_gte", filterValue.value[0]];
      },
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <UsersIcon className="size-[12px]" />
          Following
        </span>
      ),
      cell: (props) => {
        const count = props.row.original.followingsCount;
        if (!count || count === "-") return <span className="text-tertiary-text text-sm">&minus;</span>;
        return <span className="">{count}</span>;
      },
    }),
    columnBuilder.accessorFn((row) => row.associatedProjects.join(", ") || "-", {
      id: "associatedProjects",
      label: "Associated Projects",
      meta: { visibilityCategory: "Projects & Networks" },
      filterNode: ({ table, columnId }) => (
        <IncludesFilter table={table} columnId={columnId} />
      ),
      filterMapper: ({ filterValue }) => {
        if (filterValue.type === "includes") {
          return ["project", filterValue.value[0]];
        }
        return [];
      },
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <GlobeIcon className="size-[12px]" />
          Assoc. Projects
        </span>
      ),
      cell: (props) => {
        const item = props.row.original;
        const projects = item.associatedProjects || [];
        return <StackedProjectIcons projects={projects} />;
      },
    }),
    columnBuilder.accessorFn((row) => {
      const likes = row.tweetsDistribution?.total_likes_30day || 0;
      const retweets = row.tweetsDistribution?.total_retweets_30day || 0;
      const replies = row.tweetsDistribution?.total_replies_30day || 0;
      return { likes, retweets, replies };
    }, {
      id: "engagement30d",
      label: "Engagement (30d)",
      meta: { visibilityCategory: "𝕏 (Twitter) KPIs" },
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <MessageSquareIcon className="size-[12px]" />
          Likes / Reposts / Replies (30d)
        </span>
      ),
      cell: (props) => {
        const { likes, retweets, replies } = props.getValue();
        return (
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="text-green">{formatCompactNumber(likes)}</span>
            <span className="text-tertiary-text">/</span>
            <span className="text-blue">{formatCompactNumber(retweets)}</span>
            <span className="text-tertiary-text">/</span>
            <span className="text-yellow">{formatCompactNumber(replies)}</span>
          </div>
        );
      },
    }),
    columnBuilder.accessorFn((row) => row.tweetsDistribution?.total_likes_30day || 0, {
      id: "totalLikes30d",
      label: "Likes (30d)",
      meta: { visibilityCategory: "𝕏 (Twitter) KPIs" },
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <MessageSquareIcon className="size-[12px]" />
          Likes (30d)
        </span>
      ),
      cell: (props) => {
        const likes = props.getValue();
        return <span>{formatCompactNumber(likes)}</span>;
      },
    }),
    columnBuilder.accessorFn((row) => row.tweetsDistribution?.total_retweets_30day || 0, {
      id: "totalRetweets30d",
      label: "Reposts (30d)",
      meta: { visibilityCategory: "𝕏 (Twitter) KPIs" },
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <TrendingUpIcon className="size-[12px]" />
          RTs (30d)
        </span>
      ),
      cell: (props) => {
        const rts = props.getValue();
        return <span>{formatCompactNumber(rts)}</span>;
      },
    }),
    columnBuilder.accessorFn((row) => row.tweetsDistribution?.total_replies_30day || 0, {
      id: "totalReplies30d",
      label: "Replies (30d)",
      meta: { visibilityCategory: "𝕏 (Twitter) KPIs" },
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <MessageSquareIcon className="size-[12px]" />
          Replies (30d)
        </span>
      ),
      cell: (props) => {
        const replies = props.getValue();
        return <span>{formatCompactNumber(replies)}</span>;
      },
    }),
  ];
}

function getActionColumnDef(onExpandProfile: (profile: DirectoryProfile) => void) {
  return columnBuilder.display({
    id: "saveAction",
    enableHiding: false,
    enableResizing: false,
    label: "",
    header: () => <span className="sr-only">Actions</span>,
    cell: (props) => {
      const item = props.row.original;
      const fallbackHandle = item.handle?.replace("@", "") || item.name;
      const normalizedHandle = normalizeXHandle(item.handle);
      const profileUrl = getDirectoryProfileUrl(item.handle);

      if (!fallbackHandle) {
        return null;
      }

      return (
        <div className="flex w-full items-center justify-end gap-2.5 pr-1">
          {profileUrl ? (
            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(event) => event.stopPropagation()}
              className="pointer-events-none inline-flex h-5 w-5 shrink-0 items-center justify-center text-tertiary-text opacity-0 transition-[opacity,color] duration-150 group-hover/row:pointer-events-auto group-hover/row:opacity-100 group-focus-within/row:pointer-events-auto group-focus-within/row:opacity-100 hover:text-secondary-text focus-visible:pointer-events-auto focus-visible:opacity-100"
              aria-label={`Open @${normalizedHandle} on X`}
              title={`Open @${normalizedHandle} on X`}
            >
              <XIcon className="h-3.5 w-3.5" />
            </a>
          ) : (
            <span aria-hidden="true" className="h-5 w-5 shrink-0 opacity-0" />
          )}
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onExpandProfile(item);
            }}
            className="group/expand inline-flex h-5 w-5 items-center justify-center text-tertiary-text transition-colors hover:text-secondary-text"
            aria-label={`Expand ${item.name}`}
          >
            <span
              aria-hidden="true"
              className="h-4 w-4 shrink-0 bg-current opacity-70 transition-opacity group-hover/expand:opacity-100"
              style={{
                maskImage: "url(/icons/arrow-up-right-circle-dotted.svg)",
                WebkitMaskImage: "url(/icons/arrow-up-right-circle-dotted.svg)",
                maskRepeat: "no-repeat",
                WebkitMaskRepeat: "no-repeat",
                maskPosition: "center",
                WebkitMaskPosition: "center",
                maskSize: "16px 16px",
                WebkitMaskSize: "16px 16px",
              }}
            />
          </button>
          <SaveToAudienceModal
            profile={{
              author_handle: fallbackHandle,
              author_id: item.authorId,
            }}
            triggerVariant="icon"
            className="h-5 w-5"
          />
        </div>
      );
    },
  });
}

function MobileDirectoryMetricCard({
  label,
  value,
  boxed = true,
  align = "center",
  valueClassName,
  valueStyle,
  labelClassName,
}: {
  label: string;
  value: string;
  boxed?: boolean;
  align?: "left" | "center";
  valueClassName?: string;
  valueStyle?: React.CSSProperties;
  labelClassName?: string;
}) {
  return (
    <div
      className={cn(
        "w-full",
        boxed && "rounded-xl border border-subtle-border bg-secondary-bg px-2.5 py-2",
        align === "left" ? "text-left" : "text-center"
      )}
    >
      <p className={cn("text-2xs font-normal uppercase tracking-wide text-tertiary-text", labelClassName)}>
        {label}
      </p>
      <p
        className={cn("mt-0.5 truncate text-sm font-medium text-primary-text", valueClassName)}
        style={valueStyle}
      >
        {value}
      </p>
    </div>
  );
}

function MobileDirectoryActionMenu({
  profile,
  onExpandProfile,
}: {
  profile: DirectoryProfile;
  onExpandProfile: (profile: DirectoryProfile) => void;
}) {
  const profileUrl = getDirectoryProfileUrl(profile.handle);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          onClick={(event) => event.stopPropagation()}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-subtle-border bg-secondary-bg text-secondary-text transition-colors hover:bg-tertiary-bg hover:text-primary-text"
          aria-label={`More actions for ${profile.name}`}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 rounded-2xl p-2" sideOffset={8}>
        <div className="grid grid-cols-2 gap-2 px-1 py-1">
          <MobileDirectoryMetricCard
            label="Avg Views"
            value={formatOptionalDirectoryMetric(profile.avgViews30d)}
          />
          <MobileDirectoryMetricCard
            label="Engagement"
            value={formatOptionalDirectoryMetric(profile.totalEngagements30d)}
          />
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => onExpandProfile(profile)}>
          <ChartNoAxesColumnIncreasingIcon className="h-4 w-4 text-secondary-text" />
          View details
        </DropdownMenuItem>
        {profileUrl ? (
          <DropdownMenuItem asChild>
            <a href={profileUrl} target="_blank" rel="noopener noreferrer">
              <XIcon className="h-4 w-4 text-secondary-text" />
              Open on X
            </a>
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileDirectoryRow({
  row,
  rowClassName,
  onRowMouseClick,
  onRowContextMenu,
  onExpandProfile,
}: {
  row: Ttable.Row<DirectoryProfile>;
  rowClassName?: string | ((data: DirectoryProfile, row: Ttable.Row<DirectoryProfile>) => string);
  onRowMouseClick?: (data: DirectoryProfile, row: Ttable.Row<DirectoryProfile>, event: React.MouseEvent) => void;
  onRowContextMenu?: (data: DirectoryProfile, row: Ttable.Row<DirectoryProfile>, event: React.MouseEvent) => void;
  onExpandProfile: (profile: DirectoryProfile) => void;
}) {
  const item = row.original;
  const displayName = getDirectoryDisplayName(item.name);
  const aboutText = getDirectoryAboutText(item) ?? "-";
  const computedRowClassName =
    typeof rowClassName === "function" ? rowClassName(item, row) : rowClassName;

  return (
    <li
      data-testid={`directory-mobile-row-${row.index}`}
      className={cn(
        "group/row mx-3 my-2 overflow-hidden rounded-2xl border border-[var(--table-chip-border)] bg-[color-mix(in_srgb,var(--table-chip-bg)_84%,white_16%)] px-0 py-0 shadow-[var(--table-chip-shadow)] transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_78%,white_22%)] dark:bg-[color-mix(in_srgb,var(--table-chip-bg)_96%,var(--primary-bg)_4%)] dark:hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_92%,var(--primary-bg)_8%)]",
        "cursor-pointer select-none",
        computedRowClassName
      )}
      onClick={(event) => onRowMouseClick?.(item, row, event)}
      onContextMenu={onRowContextMenu ? (event) => onRowContextMenu(item, row, event) : undefined}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-3 px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-3.5">
          {item.profileImage ? (
            <img
              src={item.profileImage}
              alt=""
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-subtle-bg text-tertiary-text">
              <UserRoundIcon className="h-4.5 w-4.5" />
            </span>
          )}
          <div className="min-w-0 space-y-1">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <span className="truncate text-base font-medium text-primary-text" title={item.name}>
                {displayName}
              </span>
              <EntityTagIcons tags={item.tags} />
            </span>
          </div>
        </div>

        <div className="flex items-start justify-self-end gap-2">
          <SaveToAudienceModal
            profile={{
              author_handle: item.handle?.replace("@", "") || item.name,
              author_id: item.authorId,
            }}
            className="h-9 w-9 rounded-full border border-subtle-border bg-secondary-bg"
          />
          <MobileDirectoryActionMenu profile={item} onExpandProfile={onExpandProfile} />
        </div>

        <p
          className="col-span-2 min-w-0 truncate whitespace-nowrap text-[13px] leading-[18px] text-[color:color-mix(in_srgb,var(--secondary-text)_54%,var(--tertiary-text)_46%)] transition-colors group-hover/row:text-[color:color-mix(in_srgb,var(--secondary-text)_54%,var(--tertiary-text)_46%)]"
          title={aboutText}
        >
          {aboutText}
        </p>

        <div className="col-span-2 grid grid-cols-4 gap-2.5 pt-0.5">
          <MobileDirectoryMetricCard
            label="Followers"
            value={formatCompactNumber(item.followers)}
            boxed={false}
            align="left"
            valueClassName="text-[15px]"
            valueStyle={{ fontSize: "15px" }}
            labelClassName="text-[12px] normal-case tracking-normal"
          />
          <MobileDirectoryMetricCard
            label="Smarts"
            value={formatCompactNumber(item.smartFollowers)}
            boxed={false}
            align="left"
            valueClassName="text-[15px]"
            valueStyle={{ fontSize: "15px" }}
            labelClassName="text-[12px] normal-case tracking-normal"
          />
          <MobileDirectoryMetricCard
            label="Avg Views"
            value={formatOptionalDirectoryMetric(item.avgViews30d)}
            boxed={false}
            align="left"
            valueClassName="text-[15px]"
            valueStyle={{ fontSize: "15px" }}
            labelClassName="text-[12px] normal-case tracking-normal"
          />
          <MobileDirectoryMetricCard
            label="Engagement"
            value={formatOptionalDirectoryMetric(item.totalEngagements30d)}
            boxed={false}
            align="left"
            valueClassName="text-[15px]"
            valueStyle={{ fontSize: "15px" }}
            labelClassName="text-[12px] normal-case tracking-normal"
          />
        </div>
      </div>
    </li>
  );
}

function DetailKpi({
  label,
  value,
  accentClassName = "text-primary-text",
}: {
  label: string;
  value: string;
  accentClassName?: string;
}) {
  return (
    <div className="rounded-xl border border-subtle-border bg-primary-bg/65 px-3 py-2.5">
      <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-tertiary-text">
        {label}
      </p>
      <p className={cn("mt-1 text-sm font-semibold", accentClassName)}>{value}</p>
    </div>
  );
}

type ProfileOverlayTab = "breakdown" | "headlines" | "insights";

const PROFILE_OVERLAY_TABS: Array<{ id: ProfileOverlayTab; label: string }> = [
  { id: "breakdown", label: "Breakdown" },
  { id: "headlines", label: "Headlines" },
  { id: "insights", label: "Insights" },
];

function DirectoryProfileOverlay({
  profile,
  open,
  onOpenChange,
}: {
  profile: DirectoryProfile | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [activeTab, setActiveTab] = useState<ProfileOverlayTab>("breakdown");
  const [generatedAt, setGeneratedAt] = useState("--:--");

  useEffect(() => {
    if (!open) return;
    setActiveTab("breakdown");
    setGeneratedAt(
      new Date().toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })
    );
  }, [open, profile?.id]);

  if (!profile) return null;

  const likes = profile.tweetsDistribution?.total_likes_30day ?? 0;
  const retweets = profile.tweetsDistribution?.total_retweets_30day ?? 0;
  const replies = profile.tweetsDistribution?.total_replies_30day ?? 0;
  const handle = profile.handle?.replace(/^@/, "") ?? "";
  const profileUrl = handle ? `https://x.com/${handle}` : null;
  const roleCompany = [profile.currentRoleTitle, profile.currentCompany].filter(Boolean).join(" at ");
  const engagementRatio = profile.followers > 0
    ? (profile.totalEngagements30d / profile.followers) * 100
    : 0;

  const chips = [
    ...(profile.tags ?? []).map((item) => ({
      key: `tag-${item}`,
      label: item.replace(/[_-]/g, " "),
    })),
    ...(profile.ecosystems ?? []).map((item) => ({ key: `eco-${item}`, label: item })),
    ...(profile.narrative ?? []).map((item) => ({ key: `nar-${item}`, label: item })),
  ];
  const focusChips = chips.slice(0, 5);

  const engagementBars = [
    { label: "Likes", value: likes, colorClass: "bg-emerald-400/80" },
    { label: "Reposts", value: retweets, colorClass: "bg-sky-400/80" },
    { label: "Replies", value: replies, colorClass: "bg-violet-400/80" },
    { label: "Posts", value: profile.totalTweets30d, colorClass: "bg-zinc-300/80" },
  ];
  const maxBarValue = Math.max(...engagementBars.map((item) => item.value), 1);

  const headlineItems = [
    {
      title: "Audience Quality Signal.",
      text: `${formatCompactNumber(profile.smartFollowers)} smart followers (${profile.smartFollowersPercent.toFixed(
        1
      )}%) out of ${formatCompactNumber(profile.followers)} total indicates strong signal density.`,
    },
    {
      title: "30D Demand Footprint.",
      text: `${formatCompactNumber(profile.totalEngagements30d)} engagements across ${formatCompactNumber(
        profile.totalTweets30d
      )} posts keeps this profile consistently in active conversation loops.`,
    },
    {
      title: "Reach Context.",
      text: `${formatCompactNumber(profile.avgViews7d || 0)} avg views (7d) vs ${formatCompactNumber(
        profile.avgViews30d || 0
      )} avg views (30d) helps frame short-term momentum against baseline.`,
    },
    {
      title: "Positioning.",
      text: roleCompany
        ? `${roleCompany}.`
        : "Role and company data is limited, so rely more on KPI and tag context.",
    },
  ];

  const insightParagraphs = [
    `This account sits in a high-utility segment where audience quality matters more than raw reach. With ${profile.smartFollowersPercent.toFixed(
      1
    )}% smart followers and a ${engagementRatio.toFixed(
      2
    )}% engagement-to-follower ratio (30d), the profile is useful for targeted list building and precise outreach.`,
    `Best next step is to use this panel to decide quickly: if your goal is relationship quality, prioritize smart follower density and narrative/tag overlap; if your goal is broadcast scale, compare 7d vs 30d view levels before saving to a list.`,
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[94vw] max-w-[1280px] gap-0 overflow-hidden rounded-[24px] border border-subtle-border bg-primary-card p-0 text-primary-text shadow-[var(--shadow-xl)] dark:shadow-[0_30px_120px_rgba(0,0,0,0.6)] [&>button]:hidden">
        <div className="flex h-14 items-center border-b border-subtle-border px-4 md:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-secondary-text transition-colors hover:bg-subtle-bg hover:text-primary-text"
              aria-label="Close overlay"
            >
              <X className="h-5 w-5" />
            </button>
            <span className="text-sm font-medium text-secondary-text">Generated at {generatedAt}</span>
          </div>
          <div className="ml-auto flex h-full items-end gap-4">
            {PROFILE_OVERLAY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative px-1 pb-3 text-sm font-semibold transition-colors",
                  activeTab === tab.id
                    ? "text-primary-text"
                    : "text-tertiary-text hover:text-secondary-text"
                )}
                aria-pressed={activeTab === tab.id}
              >
                {tab.label}
                <span
                  className={cn(
                    "absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary-text transition-opacity",
                    activeTab === tab.id ? "opacity-100" : "opacity-0"
                  )}
                />
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[78vh] overflow-y-auto px-4 py-5 md:px-10 md:py-8">
          {activeTab === "breakdown" && (
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-subtle-border bg-secondary-bg px-3 py-1.5 text-sm font-medium text-secondary-text">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/70 text-[10px] font-bold text-black">
                  @
                </span>
                {handle || profile.name}
              </div>

              <div className="space-y-3">
                <h2 className="text-4xl font-semibold tracking-tight text-primary-text">Profile breakdown</h2>
                <p className="max-w-5xl text-[28px] leading-relaxed text-secondary-text">
                  {profile.name} has {formatCompactNumber(profile.followers)} followers with{" "}
                  {profile.smartFollowersPercent.toFixed(1)}% smart audience
                  {roleCompany ? ` and is currently ${roleCompany}` : ""}.
                </p>
                {profile.bio ? (
                  <p className="max-w-5xl text-base leading-relaxed text-tertiary-text">{profile.bio}</p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {focusChips.map((chip) => (
                  <span
                    key={chip.key}
                    className="inline-flex items-center rounded-full border border-subtle-border bg-secondary-bg px-3 py-1.5 text-sm capitalize text-secondary-text"
                  >
                    {chip.label}
                  </span>
                ))}
                <div className="ml-auto flex items-center gap-2">
                  <SaveToAudienceModal
                    profile={{
                      author_handle: handle || profile.name,
                      author_id: profile.authorId,
                    }}
                    className="h-8 w-8 rounded-lg border border-subtle-border bg-secondary-bg text-secondary-text hover:bg-tertiary-bg"
                  />
                  {profileUrl ? (
                    <a
                      href={profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-subtle-border bg-secondary-bg px-3 text-xs font-medium text-primary-text transition-colors hover:bg-tertiary-bg"
                    >
                      Open 𝕏
                    </a>
                  ) : null}
                </div>
              </div>

              <div className="rounded-2xl border border-subtle-border bg-secondary-bg p-5 md:p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-2xl font-semibold text-primary-text">30-day performance</h3>
                  <span className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                    Cross-checked directory signals
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  <DetailKpi label="Followers" value={formatCompactNumber(profile.followers)} />
                  <DetailKpi label="Smarts" value={`${profile.smartFollowersPercent.toFixed(1)}%`} accentClassName="text-green" />
                  <DetailKpi label="30D Engagement" value={formatCompactNumber(profile.totalEngagements30d)} />
                  <DetailKpi label="30D Activity" value={formatCompactNumber(profile.totalTweets30d)} />
                  <DetailKpi label="Quality" value={`${profile.qualityScore.toFixed(1)} / 10`} />
                  <DetailKpi label="Avg Views 7D" value={formatCompactNumber(profile.avgViews7d || 0)} />
                  <DetailKpi label="Avg Views 30D" value={formatCompactNumber(profile.avgViews30d || 0)} />
                  <DetailKpi label="Eng/Follower" value={`${engagementRatio.toFixed(2)}%`} />
                </div>

                <div className="mt-5 grid gap-4 lg:grid-cols-[1.35fr_1fr]">
                  <div className="rounded-xl border border-subtle-border bg-primary-bg/65 p-4">
                    <p className="text-sm font-semibold text-primary-text">Engagement mix</p>
                    <div className="mt-4 flex h-36 items-end gap-3 rounded-lg border border-dashed border-subtle-border bg-primary-bg/45 px-3 pb-3 pt-6">
                      {engagementBars.map((bar) => (
                        <div key={bar.label} className="flex flex-1 flex-col items-center gap-2">
                          <div className="relative flex h-24 w-full items-end overflow-hidden rounded-md bg-subtle-bg">
                            <span
                              className={cn("block w-full rounded-md", bar.colorClass)}
                              style={{
                                height: `${Math.max((bar.value / maxBarValue) * 100, 8)}%`,
                              }}
                            />
                          </div>
                          <span className="text-[11px] font-medium text-tertiary-text">{bar.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-subtle-border bg-primary-bg/65 p-4">
                    <div className="flex items-center gap-3">
                      {profile.profileImage ? (
                        <img
                          src={profile.profileImage}
                          alt={profile.name}
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-subtle-bg text-secondary-text">
                          <UserRoundIcon className="h-5 w-5" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-primary-text">{profile.name}</p>
                        <p className="truncate text-xs text-tertiary-text">{profile.handle}</p>
                      </div>
                    </div>
                    <div className="mt-5">
                      <p className="text-4xl font-semibold tracking-tight text-primary-text">
                        {formatCompactNumber(profile.followers)}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-green">
                        {profile.smartFollowersPercent.toFixed(1)}% smart audience
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "headlines" && (
            <div className="space-y-8">
              <ul className="space-y-5 text-[44px] leading-relaxed text-secondary-text">
                {headlineItems.map((item, index) => (
                  <li key={`${item.title}-${index}`} className="list-disc ml-8">
                    <span className="font-semibold text-primary-text">{item.title}</span>{" "}
                    <span>{item.text}</span>
                  </li>
                ))}
              </ul>

              <div className="rounded-2xl border border-subtle-border bg-secondary-bg p-5">
                <p className="text-sm leading-relaxed text-secondary-text">
                  Watch this profile&apos;s 7d/30d view spread and engagement-to-follower ratio when you
                  decide whether to prioritize it for list saves or keep it in a lower-touch watch
                  segment.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Badge variant="subtle" className="border-subtle-border bg-primary-bg/65 text-primary-text">
                    Followers: {formatCompactNumber(profile.followers)}
                  </Badge>
                  <Badge variant="subtle" className="border-subtle-border bg-primary-bg/65 text-primary-text">
                    Engagements 30d: {formatCompactNumber(profile.totalEngagements30d)}
                  </Badge>
                  <Badge variant="subtle" className="border-subtle-border bg-primary-bg/65 text-primary-text">
                    Smarts: {profile.smartFollowersPercent.toFixed(1)}%
                  </Badge>
                </div>
              </div>
            </div>
          )}

          {activeTab === "insights" && (
            <div className="space-y-6">
              {insightParagraphs.map((paragraph, index) => (
                <p key={`insight-${index}`} className="text-[34px] leading-relaxed text-secondary-text">
                  {paragraph}
                </p>
              ))}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-subtle-border bg-secondary-bg p-5">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                    Positioning summary
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-secondary-text">
                    {roleCompany || "Role/company not clearly mapped"}
                    {chips.length > 0
                      ? `, with strongest context in ${chips
                        .slice(0, 3)
                        .map((item) => item.label)
                        .join(", ")}.`
                      : "."}
                  </p>
                </div>

                <div className="rounded-2xl border border-subtle-border bg-secondary-bg p-5">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                    KPI stack
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <DetailKpi label="Quality" value={`${profile.qualityScore.toFixed(1)} / 10`} />
                    <DetailKpi label="Influencers" value={formatCompactNumber(profile.influencersCount)} />
                    <DetailKpi label="Likes 30D" value={formatCompactNumber(likes)} />
                    <DetailKpi label="RT / Replies" value={`${formatCompactNumber(retweets)} / ${formatCompactNumber(replies)}`} />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface DirectoryTableProps {
  /** Active tab - determines data source, entity column label, and default column visibility */
  activeTab: DirectoryTabId;
  filters?: DirectoryFilterParams;
  /** When provided, fetches profiles by handle list (directory API handle filter). Takes precedence over filters. */
  handles?: string[];
  /**
   * When provided, this external infinite query is used as the data source instead of the internal
   * useDirectoryProfiles / useDirectoryProfilesByHandles queries. The query must return pages with
   * the same { profiles: DirectoryProfileAPI[] } shape (e.g. from useAudienceMembersInfinite).
   */
  sourceQuery?: {
    data?: { pages: { profiles?: unknown[] }[] };
    isLoading: boolean;
    error: Error | null;
    hasNextPage?: boolean;
    fetchNextPage?: () => void;
  };
  onTableInstance?: (table: Ttable.Table<DirectoryProfile>) => void;
  /** Called with total_count from API (first page) when available */
  onTotalCountChange?: (count: number | undefined) => void;
  /** Called when the current table selection count changes */
  onSelectionCountChange?: (count: number) => void;
  /** Filter config from modal - synced to column filters when changed */
  filterConfig?: Record<string, string | undefined> | null;
  /** Called when column filters change - params merged into filterConfig */
  onColumnFilterParamsChange?: (params: Record<string, string>) => void;
}

export default function DirectoryTable({
  activeTab,
  filters = {},
  handles,
  sourceQuery,
  onTableInstance,
  onTotalCountChange,
  onSelectionCountChange,
  filterConfig,
  onColumnFilterParamsChange,
}: DirectoryTableProps) {
  const [sort, setSort] = useState<Ttable.SortingState>([
    { id: "score", desc: true },
  ]);
  const [expandedProfile, setExpandedProfile] = useState<DirectoryProfile | null>(null);
  const [expandedProfileOpen, setExpandedProfileOpen] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const router = useRouter();
  const selectionAreaRef = useRef<HTMLDivElement | null>(null);
  const isMobile = useIsMobile();
  const tableLayout = getDirectoryTableLayout(isMobile);
  const handleExpandProfile = useCallback((profile: DirectoryProfile) => {
    setExpandedProfile(profile);
    setExpandedProfileOpen(true);
  }, []);

  const selectedAssetClass = filters?.asset_class;
  const isTradersSelected = filters?.tags === "traders";
  const entityLabel = ENTITY_COLUMN_LABELS[activeTab];

  // Build columns dynamically (all columns - visibility controlled by tab preset)
  const { columns, mappedSortingState, mappedFilterState } = useMemo(() => {
    const baseDefs = getBaseColumnDefs(entityLabel);
    const traderTotalDefs = isTradersSelected ? getTraderTotalColumnDefs() : [];
    const assetClassDefs =
      isTradersSelected && selectedAssetClass ? getAssetClassColumnDefs(selectedAssetClass) : [];
    const result = columnBuilder.build([
      ...[...baseDefs, ...traderTotalDefs, ...assetClassDefs].filter((columnDef) =>
        COMPACT_VISIBLE_COLUMN_IDS.includes(columnDef.id as (typeof COMPACT_VISIBLE_COLUMN_IDS)[number])
      ),
      getActionColumnDef(handleExpandProfile),
    ]);
    return result;
  }, [entityLabel, handleExpandProfile, isTradersSelected, selectedAssetClass]);

  const { filter, handleColumnFiltersChange } = useDirectoryTableFilterSync({
    filterConfig,
    onColumnFilterParamsChange,
    validColumnIds: ALL_CONTACTS_FILTER_COLUMN_IDS,
    mappedFilterState,
  });

  // Fixed compact column visibility
  const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>(
    () => ({})
  );
  useEffect(() => {
    setColumnVisibility(
      {
        ...Object.fromEntries(columns.map((column) => [column.id, true])),
        saveAction: true,
      }
    );
  }, [columns]);

  // Get mapped sort state for API
  const sortState = sort.at(0);
  const overriddenSortBy = sortState
    ? SORT_KEY_OVERRIDES[sortState.id]?.[sortState.desc ? "desc" : "asc"]
    : undefined;
  const sortBy = (overriddenSortBy || mappedSortingState(sort) || "quality_score_desc") as DirectorySortKey;

  // Merge column filters with existing filters
  const columnFilters = mappedFilterState(filter);
  const mergedFilters = {
    ...filters,
    ...columnFilters,
  } as DirectoryFilterParams;

  // Determine data source priority: sourceQuery > handles > filters
  const useSourceQuery = sourceQuery !== undefined;
  const useHandles = !useSourceQuery && handles !== undefined && handles.length > 0;
  const handlesQuery = useDirectoryProfilesByHandles(useHandles ? (handles ?? []) : []);
  const profilesQuery = useDirectoryProfiles(sortBy, mergedFilters, !useHandles && !useSourceQuery);

  const loadMoreRef = useRef<HTMLLIElement>(null);

  // Refs for incremental profile transforms — reuse existing profile objects so
  // React.memo in VirtualTableRow can skip re-renders for unchanged rows.
  const prevPageCountRef = useRef(0);
  const cachedProfilesRef = useRef<DirectoryProfile[]>([]);

  // Transform API data to UI format (incremental for infinite-query sources)
  const profiles = useMemo(() => {
    let result: DirectoryProfile[];

    if (useSourceQuery && sourceQuery?.data) {
      const pages = sourceQuery.data.pages;
      const prevCount = prevPageCountRef.current;
      if (prevCount > 0 && pages.length > prevCount) {
        // Incremental: only transform new pages
        const newPages = pages.slice(prevCount);
        const newProfiles = newPages.flatMap((page) => page.profiles ?? []);
        const startIndex = cachedProfilesRef.current.length;
        const transformed = newProfiles.map((p, i) => transformDirectoryProfile(p as any, startIndex + i));
        result = [...cachedProfilesRef.current, ...transformed];
      } else {
        const allProfiles = pages.flatMap((page) => page.profiles ?? []);
        result = transformDirectoryProfiles(allProfiles as Parameters<typeof transformDirectoryProfiles>[0]);
      }
      prevPageCountRef.current = pages.length;
    } else if (useHandles) {
      const data = handlesQuery.data;
      if (data?.profiles?.length) {
        result = transformDirectoryProfiles(data.profiles);
      } else {
        prevPageCountRef.current = 0;
        cachedProfilesRef.current = [];
        return [];
      }
      prevPageCountRef.current = 0;
    } else if (profilesQuery.data && "pages" in profilesQuery.data) {
      const infiniteData = profilesQuery.data as { pages: DirectoryProfilesResponse[] };
      const pages = infiniteData.pages;
      const prevCount = prevPageCountRef.current;
      if (prevCount > 0 && pages.length > prevCount) {
        // Incremental: only transform new pages
        const newPages = pages.slice(prevCount);
        const newProfiles = newPages.flatMap(
          (page: DirectoryProfilesResponse) => page.profiles || []
        );
        const startIndex = cachedProfilesRef.current.length;
        const transformed = newProfiles.map((p, i) => transformDirectoryProfile(p, startIndex + i));
        result = [...cachedProfilesRef.current, ...transformed];
      } else {
        const allProfiles = pages.flatMap(
          (page: DirectoryProfilesResponse) => page.profiles || []
        );
        result = transformDirectoryProfiles(allProfiles);
      }
      prevPageCountRef.current = pages.length;
    } else {
      prevPageCountRef.current = 0;
      cachedProfilesRef.current = [];
      return [];
    }

    cachedProfilesRef.current = result;
    return result;
  }, [useSourceQuery, useHandles, sourceQuery?.data, handlesQuery.data, profilesQuery.data]);

  const isAtLimit = useMemo(() => {
    if (useHandles || useSourceQuery) return false;
    if (!profilesQuery.data || !("pages" in profilesQuery.data)) return false;
    const pages = (profilesQuery.data as { pages: DirectoryProfilesResponse[] }).pages;
    const lastPage = pages[pages.length - 1];
    return profiles.length >= 150 && lastPage?.is_more_data === true;
  }, [useHandles, useSourceQuery, profilesQuery.data, profiles.length]);

  const isFetchingNextPage = useSourceQuery
    ? false
    : !useHandles && "isFetchingNextPage" in profilesQuery
      ? Boolean(profilesQuery.isFetchingNextPage)
      : false;

  useObserver(
    loadMoreRef,
    () => {
      if (isFetchingNextPage) return;
      if (useSourceQuery && sourceQuery?.fetchNextPage) {
        sourceQuery.fetchNextPage();
      } else if (!useHandles && "fetchNextPage" in profilesQuery && typeof profilesQuery.fetchNextPage === "function") {
        (profilesQuery.fetchNextPage as () => void)();
      }
    },
    [
      useSourceQuery ? sourceQuery?.hasNextPage : undefined,
      useHandles ? undefined : ("hasNextPage" in profilesQuery ? profilesQuery.hasNextPage : undefined),
      useSourceQuery ? sourceQuery?.isLoading : profilesQuery.isLoading,
      isFetchingNextPage,
    ]
  );

  const isLoading = useSourceQuery ? (sourceQuery?.isLoading ?? false) : useHandles ? handlesQuery.isLoading : profilesQuery.isLoading;
  const error = useSourceQuery ? (sourceQuery?.error ?? null) : useHandles ? handlesQuery.error : profilesQuery.error;
  const hasNextPage = useSourceQuery
    ? Boolean(sourceQuery?.hasNextPage)
    : Boolean(!useHandles && "hasNextPage" in profilesQuery && profilesQuery.hasNextPage);

  const table = useReactTable({
    columns,
    data: profiles,
    manualSorting: true,
    manualFiltering: true,
    state: {
      sorting: sort,
      columnFilters: filter,
      columnVisibility,
    },
    onSortingChange: setSort,
    onColumnFiltersChange: handleColumnFiltersChange,
    onColumnVisibilityChange: (updater) => {
      setColumnVisibility((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        if (!next) return prev;
        return {
          ...next,
          saveAction: true,
        };
      });
    },
  });
  const rows = table.getRowModel().rows;

  // Expose table instance to parent
  useEffect(() => {
    if (onTableInstance) {
      onTableInstance(table);
    }
  }, [table, onTableInstance]);

  // Report total_count from API (first page) when available
  useEffect(() => {
    if (!onTotalCountChange || useHandles || useSourceQuery) return;
    const infiniteData = profilesQuery.data as { pages: DirectoryProfilesResponse[] } | undefined;
    const firstPage = infiniteData?.pages?.[0];
    onTotalCountChange(firstPage?.total_count);
  }, [onTotalCountChange, useHandles, useSourceQuery, profilesQuery.data]);

  const isEmpty = profiles.length === 0;
  const isInitialLoading = isLoading && !profiles.length;

  useEffect(() => {
    const start = performance.now();
    // requestAnimationFrame fires after paint — measures actual render + paint cost
    const raf = requestAnimationFrame(() => {
      const elapsed = performance.now() - start;
      console.log(`[Directory] Table render + paint: ${elapsed.toFixed(1)}ms (${profiles.length} rows, virtualized)`);
    });
    return () => cancelAnimationFrame(raf);
  });

  // ── Multi-select ────────────────────────────────────────────────────────────
  const allIds = useMemo(() => profiles.map((p) => p.handle), [profiles]);
  const getId = useCallback((p: DirectoryProfile) => p.handle, []);
  const selection = useTableSelection<DirectoryProfile>(getId, allIds);

  const selectedProfiles = useMemo(
    () => selection.getSelectedItems(profiles),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selection.selectedIds, profiles]
  );
  const selectionAccessors = useMemo<AccountSelectionAccessors<DirectoryProfile>>(
    () => ({
      getAuthorId: (profile) => profile.authorId,
      getHandle: (profile) => profile.handle,
      getName: (profile) => profile.name,
    }),
    []
  );

  useEffect(() => {
    onSelectionCountChange?.(selection.selectionCount);
  }, [onSelectionCountChange, selection.selectionCount]);

  useEffect(() => {
    return () => {
      onSelectionCountChange?.(0);
    };
  }, [onSelectionCountChange]);

  // ── Context menu ────────────────────────────────────────────────────────────
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ open: false, x: 0, y: 0 });

  useEffect(() => {
    if (!selection.hasSelection || saveModalOpen) return;

    const handlePointerDownOutside = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (selectionAreaRef.current?.contains(target)) return;
      if (target.closest("[data-directory-selection-context-menu]")) return;
      selection.clearSelection();
      setContextMenu((state) => (state.open ? { ...state, open: false } : state));
    };

    document.addEventListener("pointerdown", handlePointerDownOutside, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDownOutside, true);
    };
  }, [contextMenu.open, saveModalOpen, selection.clearSelection, selection.hasSelection]);

  const { addToAudience } = useAddSelectedToAudience();

  const handleMoveToList = useCallback(
    (listShortId: string, listName: string) => {
      addToAudience(selectedProfiles, listShortId, listName, selectionAccessors);
    },
    [selectedProfiles, addToAudience, selectionAccessors]
  );

  const handleTargetInCampaign = useCallback(() => {
    const handles = selectedProfiles.map((p) => p.handle).join(",");
    router.push(`/studio/campaigns/create/new?handles=${encodeURIComponent(handles)}`);
  }, [selectedProfiles, router]);

  // ── Drag-and-drop ───────────────────────────────────────────────────────────
  const { isDragging, ghostPos, ghostCount, startDrag } = useSelectionDragDrop(
    selectedProfiles,
    handleMoveToList
  );

  // ── Row event handlers ──────────────────────────────────────────────────────
  const handleRowMouseClick = useCallback(
    (data: DirectoryProfile, row: Ttable.Row<DirectoryProfile>, event: React.MouseEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("a, button, [role=button]")) return;
      selection.handleRowClick(data.handle, row.index, event);
    },
    [selection]
  );

  const handleRowContextMenu = useCallback(
    (data: DirectoryProfile, row: Ttable.Row<DirectoryProfile>, event: React.MouseEvent) => {
      event.preventDefault();
      // Auto-select the right-clicked row if it isn't already selected
      if (!selection.isSelected(data.handle)) {
        selection.clearSelection();
        selection.handleRowClick(data.handle, row.index, {
          ...event,
          shiftKey: false,
          metaKey: false,
          ctrlKey: false,
          preventDefault: () => { },
        } as React.MouseEvent);
      }
      // Show context menu at cursor
      const vw = window.innerWidth;
      const x = event.clientX + 200 > vw ? event.clientX - 200 : event.clientX;
      const vh = window.innerHeight;
      const y = event.clientY + 200 > vh ? event.clientY - 180 : event.clientY;
      setContextMenu({ open: true, x, y });
    },
    [selection]
  );

  // Row class name: selection borders via group-aware CSS classes
  const rowClassName = useCallback(
    (data: DirectoryProfile, row: Ttable.Row<DirectoryProfile>) => {
      if (!selection.isSelected(data.handle)) return "";
      const idx = row.index;
      const ids = allIds;
      const prevSel = idx > 0 && ids[idx - 1] != null && selection.isSelected(ids[idx - 1]);
      const nextSel = idx < ids.length - 1 && ids[idx + 1] != null && selection.isSelected(ids[idx + 1]);
      return cn(
        "table-row-selected",
        !prevSel && "table-row-selected-first",
        !nextSel && "table-row-selected-last",
        nextSel && "table-row-selected-adjacent-below"
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selection.selectedIds, allIds]
  );

  // Drag initiates from selected rows via onMouseDown on the table container
  const handleTableMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (!selection.hasSelection) return;
      const target = e.target as HTMLElement;
      if (target.closest("a, button, [role=button], input")) return;
      startDrag(e);
    },
    [selection.hasSelection, startDrag]
  );

  return (
    <>
      <div ref={selectionAreaRef} className={tableLayout.selectionAreaClassName}>
        {/* Selection count bar */}
        <SelectionBar
          count={selection.selectionCount}
          onClear={selection.clearSelection}
          onSaveToList={() => setSaveModalOpen(true)}
        />

        {/* Table — no extra wrappers */}
        {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
        <div onMouseDown={handleTableMouseDown} className={tableLayout.tableShellClassName}>
          {isMobile ? (
            <div
              className={cn(
                tableLayout.containerClassName,
                "!overflow-x-hidden !overflow-y-visible"
              )}
              data-testid="directory-table-mobile-list"
            >
              <ul className="list-none p-0">
                {isInitialLoading ? (
                  <li className="border-b border-table-row-border px-4 py-12 text-center text-sm text-tertiary-text">
                    Loading profiles...
                  </li>
                ) : null}

                {!isInitialLoading && error ? (
                  <li className="border-b border-table-row-border px-4 py-12 text-center text-sm text-tertiary-text">
                    Error loading directory profiles.
                  </li>
                ) : null}

                {!isInitialLoading && !error
                  ? rows.map((row) => (
                    <MobileDirectoryRow
                      key={row.id}
                      row={row}
                      rowClassName={rowClassName}
                      onRowMouseClick={handleRowMouseClick}
                      onRowContextMenu={handleRowContextMenu}
                      onExpandProfile={handleExpandProfile}
                    />
                  ))
                  : null}

                {!isInitialLoading && isEmpty ? (
                  <li className="border-b border-table-row-border px-4 py-12 text-center text-sm text-tertiary-text">
                    No profiles found
                  </li>
                ) : null}

                {!isInitialLoading && hasNextPage ? (
                  <li ref={loadMoreRef} className="h-1 w-full" aria-hidden="true" />
                ) : null}

                {isAtLimit && !isEmpty && !isInitialLoading ? (
                  <li className="border-t border-table-row-border px-4 py-4 text-center text-xs text-tertiary-text">
                    We limit the data to 150 to stop missuse of platform
                  </li>
                ) : null}
              </ul>
            </div>
          ) : (
            <Table.Container
              isLoading={isInitialLoading}
              error={error ? "Error loading directory profiles." : undefined}
              className={tableLayout.containerClassName}
              headerBackgroundClassName={tableLayout.headerBackgroundClassName}
              defaultColumnWidths={COMPACT_COLUMN_WIDTHS}
              table={table}
              spacer={false}
              hasMore={!isInitialLoading && hasNextPage}
              loadMoreRef={loadMoreRef}
              onRowMouseClick={handleRowMouseClick}
              onRowContextMenu={handleRowContextMenu}
              rowClassName={rowClassName}
              virtualize={tableLayout.virtualize}
              virtualRowHeight={44}
              virtualOverscan={25}
            >
              {!isInitialLoading && isEmpty ? (
                <li className="col-span-full pt-24 flex flex-col items-center justify-center gap-2 text-xs text-tertiary-text">
                  No profiles found
                </li>
              ) : null}
              {isAtLimit && !isEmpty && !isInitialLoading ? (
                <li className="col-span-full py-4 flex items-center justify-center text-xs text-tertiary-text border-t border-[var(--table-row-border)]">
                  We limit the data to 150 to stop missuse of platform
                </li>
              ) : null}
            </Table.Container>
          )}
        </div>
      </div>

      {/* Right-click context menu (portal, no wrapper around table) */}
      <RowContextMenuPortal
        state={contextMenu}
        onClose={() => setContextMenu((s) => ({ ...s, open: false }))}
        selectedProfiles={selectedProfiles}
        accessors={selectionAccessors}
        onMoveToList={handleMoveToList}
        onTargetInCampaign={handleTargetInCampaign}
      />

      {/* Drag ghost */}
      <DragGhost count={ghostCount} position={ghostPos} visible={isDragging} />

      {/* Save to list modal */}
      <SaveToAudienceModalBatch
        profiles={selectedProfiles}
        accessors={selectionAccessors}
        open={saveModalOpen}
        onOpenChange={(open) => {
          setSaveModalOpen(open);
          if (!open) selection.clearSelection();
        }}
      />

      <DirectoryProfileOverlay
        profile={expandedProfile}
        open={expandedProfileOpen}
        onOpenChange={(open) => {
          setExpandedProfileOpen(open);
          if (!open) setExpandedProfile(null);
        }}
      />
    </>
  );
}
