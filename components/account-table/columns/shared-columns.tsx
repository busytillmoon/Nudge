"use client";

/**
 * Shared cell renderers and column sub-components for the unified account table.
 *
 * These are presentational components extracted from DirectoryTable.tsx
 * so all account-list pages render cells identically.
 */

import { useState, type ComponentType } from "react";
import { cn } from "@/lib/utils";
import { formatCompactNumber } from "@/features/competitors/utils";
import { PopupContent } from "@/features/table/cell";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  UserRoundIcon,
  Landmark,
  BriefcaseIcon,
  Paintbrush,
} from "@/components/icons";
import { VcBankIcon } from "@/components/icons/vc-bank-icon";
import { RewardMedalIcon } from "@/components/icons/reward-broch-icon";
import { WhaleIcon } from "@/components/icons/whale-icon";
import { SaveToAudienceModal } from "@/features/audiences/components";

// ─── Tag → Glyph mapping ───────────────────────────────────────────────────────

type TagGlyph = {
  id: string;
  label: string;
  icon: ComponentType<any>;
  hoverClass: string;
};

const TAG_GLYPHS: TagGlyph[] = [
  { id: "project", label: "Project", icon: Landmark, hoverClass: "group-hover/row:text-[#0b65c2]" },
  { id: "service", label: "Service Provider", icon: BriefcaseIcon, hoverClass: "group-hover/row:text-[#17803d]" },
  { id: "creative", label: "Creative", icon: Paintbrush, hoverClass: "group-hover/row:text-[#2f9ed5]" },
  { id: "expert", label: "Expert", icon: RewardMedalIcon, hoverClass: "group-hover/row:text-[#4f59d9]" },
  { id: "whale", label: "Whale", icon: WhaleIcon, hoverClass: "group-hover/row:text-[#9b4bd6]" },
  { id: "investor", label: "Investor", icon: VcBankIcon, hoverClass: "group-hover/row:text-[#0b65c2]" },
];

function mapTagToGlyph(tag: string): TagGlyph {
  const n = tag.toLowerCase();
  if (n.includes("vc") || n.includes("invest") || n.includes("venture") || n.includes("capital") || n.includes("angel"))
    return TAG_GLYPHS.find((g) => g.id === "investor")!;
  if (n.includes("service") || n.includes("agency") || n.includes("provider") || n.includes("operations") || n.includes("bizdev"))
    return TAG_GLYPHS.find((g) => g.id === "service")!;
  if (n.includes("artist") || n.includes("design") || n.includes("creative") || n.includes("content"))
    return TAG_GLYPHS.find((g) => g.id === "creative")!;
  if (n.includes("kol") || n.includes("influencer") || n.includes("ambassador") || n.includes("educator") || n.includes("researcher"))
    return TAG_GLYPHS.find((g) => g.id === "expert")!;
  if (n.includes("whale") || n.includes("trader") || n.includes("degen"))
    return TAG_GLYPHS.find((g) => g.id === "whale")!;
  return TAG_GLYPHS.find((g) => g.id === "project")!;
}

// ─── Entity (Author) tag icons ─────────────────────────────────────────────────

export function EntityTagIcons({ tags }: { tags?: string[] }) {
  const tagList = tags?.filter(Boolean) ?? [];
  if (tagList.length === 0) return null;

  const uniqueByGlyph = new Map<string, { glyph: TagGlyph; sourceTag: string }>();
  tagList.forEach((tag) => {
    const glyph = mapTagToGlyph(tag);
    if (!uniqueByGlyph.has(glyph.id)) {
      uniqueByGlyph.set(glyph.id, { glyph, sourceTag: tag });
    }
  });

  const iconItems = Array.from(uniqueByGlyph.values());
  const primary = iconItems[0];

  return (
    <TooltipProvider delayDuration={120}>
      <span className="inline-flex items-center">
        {primary ? (
          <Tooltip key={`${primary.glyph.id}-${primary.sourceTag}`}>
            <TooltipTrigger asChild>
              <span className="inline-flex h-4 w-4 items-center justify-center">
                <primary.glyph.icon
                  className={cn("h-3.5 w-3.5 text-tertiary-text transition-colors", primary.glyph.hoverClass)}
                />
              </span>
            </TooltipTrigger>
            <TooltipContent side="top">
              <span className="text-xs capitalize">{primary.sourceTag.replace(/[_-]/g, " ")}</span>
            </TooltipContent>
          </Tooltip>
        ) : null}
      </span>
    </TooltipProvider>
  );
}

// ─── Author cell (avatar + name + tag glyphs) ──────────────────────────────────

export function AuthorCell({
  name,
  profileImage,
  tags,
}: {
  name: string;
  profileImage?: string;
  tags?: string[];
}) {
  const displayName = name.length > 20 ? name.slice(0, 20) + "..." : name;

  return (
    <div className="flex items-center gap-2 relative min-w-0 flex-1">
      {profileImage ? (
        <img src={profileImage} alt="" width={24} height={24} className="rounded-full object-cover shrink-0" />
      ) : (
        <UserRoundIcon className="text-tertiary-text size-[24px] bg-subtle-bg rounded-full p-1 shrink-0" />
      )}
      <span className="inline-flex min-w-0 items-center gap-1.5">
        <span className="truncate font-medium text-primary-text" title={name}>{displayName}</span>
        <EntityTagIcons tags={tags} />
      </span>
    </div>
  );
}

// ─── About cell (role + company) ────────────────────────────────────────────────

function CompanyAvatar({ company }: { company: string }) {
  const [imageError, setImageError] = useState(false);
  const handle = company.replace(/^@/, "").replace(/\s+/g, "");
  const iconSrc = handle ? `https://unavatar.io/x/${encodeURIComponent(handle)}?fallback=false` : "";

  return (
    <span className="h-5 w-5 shrink-0 overflow-hidden rounded-md bg-subtle-bg border border-subtle-border">
      {!imageError && iconSrc ? (
        <img src={iconSrc} alt="" aria-hidden="true" className="h-full w-full object-cover" loading="lazy" onError={() => setImageError(true)} />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-2xs font-semibold text-secondary-text">
          {company.charAt(0).toUpperCase()}
        </span>
      )}
    </span>
  );
}

function CompanyIdentity({ company, className }: { company: string; className?: string }) {
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5 align-middle leading-5", className)}>
      <CompanyAvatar company={company} />
      <span className="truncate transition-colors">{company}</span>
    </span>
  );
}

function ExCompanyIcon({ company, withComma = false, className }: { company: string; withComma?: boolean; className?: string }) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className={cn("inline-flex shrink-0 items-center gap-1.5 align-middle text-sm leading-5 text-secondary-text transition-colors", className)}>
            <span className="font-medium transition-colors">{withComma ? ", Ex-" : "Ex-"}</span>
            <CompanyAvatar company={company} />
          </span>
        </TooltipTrigger>
        <TooltipContent>{company}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export function AboutCell({
  roleTitle,
  company,
  pastCompany,
}: {
  roleTitle?: string;
  company?: string;
  pastCompany?: string;
}) {
  const role = roleTitle?.trim() || "";
  const comp = company?.trim() || "";
  const past = pastCompany?.trim() || "";

  if (!role && !comp && !past) {
    return <span className="text-tertiary-text text-sm">&minus;</span>;
  }

  const hoverCls = "text-secondary-text transition-colors group-hover/row:text-primary-text";

  if (role && comp) {
    return (
      <div className={cn("inline-flex min-w-0 items-center gap-2 text-sm leading-5", hoverCls)}>
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <span className="truncate transition-colors">
            {role}
            <span className={cn("transition-colors", hoverCls)}> at</span>
          </span>
          <CompanyIdentity company={comp} className={hoverCls} />
        </span>
        {past ? <ExCompanyIcon company={past} withComma className="group-hover/row:text-primary-text" /> : null}
      </div>
    );
  }

  if (comp) {
    return (
      <div className={cn("inline-flex min-w-0 items-center gap-2 text-sm leading-5", hoverCls)}>
        <CompanyIdentity company={comp} className={hoverCls} />
        {past ? <ExCompanyIcon company={past} withComma className="group-hover/row:text-primary-text" /> : null}
      </div>
    );
  }

  if (role) {
    return (
      <div className={cn("inline-flex min-w-0 items-center gap-2 text-sm leading-5", hoverCls)}>
        <span className="truncate transition-colors">{role}</span>
        {past ? <ExCompanyIcon company={past} withComma className="group-hover/row:text-primary-text" /> : null}
      </div>
    );
  }

  return <ExCompanyIcon company={past} className="group-hover/row:text-primary-text" />;
}

// ─── Followers cell ─────────────────────────────────────────────────────────────

export function FollowersCell({ count }: { count: number }) {
  const formatted = String(new Intl.NumberFormat("en").format(count));
  return (
    <PopupContent popup={formatted}>
      {formatCompactNumber(count)}
    </PopupContent>
  );
}

// ─── Smart Followers cell ───────────────────────────────────────────────────────

export function SmartFollowersCell({ count, percent }: { count: number; percent?: number }) {
  const formatted = String(new Intl.NumberFormat("en").format(count));
  const tooltip = (
    <div className="flex flex-col gap-0.5">
      <span>{formatted}</span>
      {percent != null && (
        <span className="text-xs text-secondary-text">{percent.toFixed(1)}% of followers</span>
      )}
    </div>
  );

  return (
    <div className="flex items-center justify-start gap-1.5">
      <PopupContent popup={tooltip}>
        {formatCompactNumber(count)}
      </PopupContent>
    </div>
  );
}

// ─── Avg Views cell ─────────────────────────────────────────────────────────────

export function AvgViewsCell({ count }: { count: number | undefined }) {
  if (!count || count === 0) {
    return <span className="text-tertiary-text">&minus;</span>;
  }
  const formatted = String(new Intl.NumberFormat("en").format(count));
  return (
    <PopupContent popup={formatted}>
      {formatCompactNumber(count)}
    </PopupContent>
  );
}

// ─── Engagement Breakdown Bar ───────────────────────────────────────────────────

type EngagementSegment = {
  id: "likes" | "retweets" | "replies";
  label: string;
  value: number;
  color: string;
};

export function EngagementBreakdownBar({ likes, retweets, replies }: { likes: number; retweets: number; replies: number }) {
  const segments: EngagementSegment[] = [
    { id: "likes", label: "Likes", value: likes, color: "#198C37" },
    { id: "retweets", label: "Retweets", value: retweets, color: "#35A2D8" },
    { id: "replies", label: "Replies", value: replies, color: "#F0A61F" },
  ];

  const visibleSegments = segments.filter((s) => s.value > 0);
  if (visibleSegments.length === 0) {
    return <span className="h-2 w-14 rounded-full bg-subtle-border" aria-hidden="true" />;
  }

  const total = visibleSegments.reduce((sum, s) => sum + s.value, 0);

  return (
    <TooltipProvider delayDuration={120}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="inline-flex h-2 w-14 overflow-hidden rounded-full bg-subtle-border" role="img" aria-label="30d engagement breakdown">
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
              Retweets: {formatCompactNumber(retweets)}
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

// ─── Engagement cell (count + breakdown bar) ────────────────────────────────────

export function EngagementCell({
  total,
  likes,
  retweets,
  replies,
}: {
  total: number;
  likes: number;
  retweets: number;
  replies: number;
}) {
  const formatted = String(new Intl.NumberFormat("en").format(total));
  return (
    <div className="inline-flex items-center gap-2">
      <PopupContent popup={formatted}>
        {formatCompactNumber(total)}
      </PopupContent>
      <EngagementBreakdownBar likes={likes} retweets={retweets} replies={replies} />
    </div>
  );
}

// ─── Save Action cell ───────────────────────────────────────────────────────────

export function SaveActionCell({
  authorId,
  handle,
  name,
  onExpand,
}: {
  authorId: number | string;
  handle: string;
  name?: string;
  onExpand?: () => void;
}) {
  const fallbackHandle = handle?.replace("@", "") || name || "";
  if (!fallbackHandle) return null;

  const numericId = typeof authorId === "number" ? authorId : Number(authorId);

  return (
    <div className="flex w-full items-center justify-end gap-2.5 pr-1">
      {onExpand && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onExpand();
          }}
          className="group/expand inline-flex h-5 w-5 items-center justify-center text-tertiary-text transition-colors hover:text-secondary-text"
          aria-label={`Expand ${name || handle}`}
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
      )}
      <SaveToAudienceModal
        profile={{ author_handle: fallbackHandle, author_id: numericId }}
        triggerVariant="icon"
        className="h-5 w-5"
      />
    </div>
  );
}

// ─── Stacked Project Avatars ────────────────────────────────────────────────────

function ProjectAvatar({ project, index }: { project: string; index: number }) {
  const [imageError, setImageError] = useState(false);
  const cleaned = project.replace(/^@/, "").trim();
  const iconSrc = cleaned ? `https://unavatar.io/x/${encodeURIComponent(cleaned)}?fallback=false` : "";
  const fallback = cleaned.charAt(0).toUpperCase() || "?";

  return (
    <span
      className="relative inline-flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full border border-subtle-border bg-secondary-bg ring-2 ring-primary-bg"
      style={{ zIndex: 40 - index }}
    >
      {!imageError && iconSrc ? (
        <img src={iconSrc} alt={project} className="h-full w-full object-cover" loading="lazy" onError={() => setImageError(true)} />
      ) : (
        <span className="text-2xs font-semibold text-secondary-text">{fallback}</span>
      )}
    </span>
  );
}

export function StackedProjectIcons({ projects }: { projects?: string[] }) {
  const normalizedProjects = (projects || []).map((p) => p?.trim()).filter((p): p is string => Boolean(p));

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
                <span><ProjectAvatar project={project} index={idx} /></span>
              </TooltipTrigger>
              <TooltipContent side="top"><span className="text-xs">{project}</span></TooltipContent>
            </Tooltip>
          ))}
        </div>
      </div>
    </TooltipProvider>
  );
}

// ─── Standard column widths (used by all account tables) ────────────────────────

export const STANDARD_COLUMN_WIDTHS: Record<string, string> = {
  entity: "minmax(220px, 1.65fr)",
  about: "minmax(244px, 1.52fr)",
  followers: "minmax(82px, 0.72fr)",
  smartFollowers: "minmax(128px, 0.92fr)",
  avgViews30d: "minmax(108px, 0.95fr)",
  totalEngagements30d: "minmax(148px, 0.98fr)",
  saveAction: "minmax(108px, 0.78fr)",
};

// ─── Standard visible columns ───────────────────────────────────────────────────

export const STANDARD_VISIBLE_COLUMN_IDS = [
  "entity",
  "about",
  "followers",
  "smartFollowers",
  "avgViews30d",
  "totalEngagements30d",
  "saveAction",
] as const;

// ─── Standard sort presets ──────────────────────────────────────────────────────

export { type SortOption } from "../types";

export const STANDARD_SORT_OPTIONS = [
  { value: "top_accounts", label: "Top accounts", selectedLabel: "Top accounts", columnId: "smartFollowers", desc: true },
  { value: "trending", label: "Trending", selectedLabel: "Trending", columnId: "avgViews7d", desc: true },
  { value: "rising", label: "Rising", selectedLabel: "Rising", columnId: "avgViews30d", desc: true },
  { value: "most_engaged", label: "Most engaged", selectedLabel: "Most engaged", columnId: "totalEngagements30d", desc: true },
  { value: "most_followed", label: "Most followed", selectedLabel: "Most followed", columnId: "followers", desc: true },
  { value: "recently_active", label: "Recently active", selectedLabel: "Recently active", columnId: "totalTweets30d", desc: true },
  { value: "top_scorers", label: "Top scorers", selectedLabel: "Top scorers", columnId: "score", desc: true },
];

/** Sort presets for Common Followers tables (matches the API sort keys) */
export const COMMON_FOLLOWERS_SORT_OPTIONS = [
  { value: "most_followed_competitors", label: "Most followed competitors", selectedLabel: "Most followed", columnId: "authorsFollowed", desc: true },
  { value: "most_followed", label: "Most followed", selectedLabel: "Most followers", columnId: "followers", desc: true },
  { value: "top_accounts", label: "Top accounts", selectedLabel: "Top accounts", columnId: "smartFollowers", desc: true },
  { value: "rising", label: "Rising", selectedLabel: "Rising", columnId: "avgViews30d", desc: true },
];

/** Sort presets for Fans / Top Mentions tables */
export const FANS_SORT_OPTIONS = [
  { value: "most_mentions", label: "Most mentions", selectedLabel: "Most mentions", columnId: "watchlistAuthorsMentioned", desc: true },
  { value: "most_followed", label: "Most followed", selectedLabel: "Most followers", columnId: "followers", desc: true },
  { value: "top_accounts", label: "Top accounts", selectedLabel: "Top accounts", columnId: "smartFollowers", desc: true },
  { value: "most_total_mentions", label: "Total mentions", selectedLabel: "Total mentions", columnId: "totalMentionTweets", desc: true },
];

/** Sort presets for Pre-TGE / KOL tables */
export const PRE_TGE_SORT_OPTIONS = [
  { value: "most_projects", label: "Most projects mentioned", selectedLabel: "Most projects", columnId: "projectsMentioned", desc: true },
  { value: "most_followed", label: "Most followed", selectedLabel: "Most followers", columnId: "followers", desc: true },
  { value: "top_accounts", label: "Top accounts", selectedLabel: "Top accounts", columnId: "smartFollowers", desc: true },
];
