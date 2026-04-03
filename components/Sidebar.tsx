"use client";
/**
 * Sidebar note:
 * Pre-simplified sidebar version is preserved at
 * /Users/lakshyuhh/Desktop/dopamyn-web/components/Sidebar.legacy.pre-simplified.tsx
 * (snapshot from commit 51387c2) so we can revert quickly later if needed.
 */

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ChevronDown,
  Check,
  PushPin,
  PushPinSlash,
  X,
  Trash2,
} from "@/components/icons";
import { Loader2 } from "@/components/icons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  AnimatePresence,
  motion,
} from "framer-motion";
import {
  getElementRect,
  readSidebarCollapsed,
  SIDEBAR_COLLAPSE_CHANGE_EVENT,
  SIDEBAR_OPEN_FROM_TRIGGER_EVENT,
  SIDEBAR_PRODUCT_STORAGE_KEY,
  syncSidebarCollapsed,
  type SidebarOpenMode,
  type SidebarTriggerRect,
} from "@/lib/sidebar-state";
import { useMobileSidebar } from "@/contexts/MobileSidebarContext";
import {
  getAudience,
  getAudienceItems,
  useAudiencesList,
  useCreateAudience,
  useDeleteAudience,
  useUpdateAudienceName,
} from "@/features/audiences/api";
import type {
  AudienceFilterConfig,
  AudienceSummary,
} from "@/features/audiences/types";
import {
  useUserWatchlists,
  useDeleteUserWatchlist,
} from "@/features/competitors/api";
import { createDraft, getDraftsSortedByDate, deleteDraft } from "@/lib/draftManager";
import { getTemplateById, questTemplates } from "@/lib/questTemplates";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { ListContextMenu } from "@/components/ListContextMenu";
import { useToast } from "@/hooks/use-toast";
import { getDirectoryProfiles } from "@/features/directory/api";
import { useProfileReportAccessState } from "@/features/profile-reports/access";
import { DOPAMYN_DIRECT_LINKS } from "@/lib/sidebar-nav";
import type {
  DirectoryFilterParams,
  DirectoryProfileAPI,
} from "@/features/directory/types";
import {
  buildSidebarExpansionState,
  formatShowAllListsLabel,
  getPinnedSavedListChildren,
  shouldShowPinnedSavedListPreview,
} from "@/features/audiences/utils/sidebarSavedLists";
import {
  ACTIVE_AGENT_SESSION_EVENT,
  AGENT_SESSIONS_UPDATED_EVENT,
  emitStoredAgentSessionsUpdated,
  getActiveAgentSessionId,
  getStoredAgentSessions,
  saveStoredAgentSessions,
  setActiveAgentSessionId as persistActiveAgentSessionId,
  type StoredAgentSession,
} from "@/lib/agentSessionManager";
import { LocalAgentSessionStore } from "@/lib/agent/local-session-store";
import {
  NewDynamicListDialog,
  NewListTypeDialog,
  NewStaticListDialog,
} from "@/features/audiences/components";
import {
  getClosingAnimationRects,
  getExpandedSidebarRect,
  getOpeningAnimationRects,
} from "@/components/sidebar-animation";

type NavLeaf = {
  id: string;
  label: string;
  href: string;
  icon: string;
  children?: NavLeaf[];
  accountCount?: number;
  createdAt?: string;
  savedList?: AudienceSummary;
  disabled?: boolean;
  disabledReason?: string;
  defaultOpen?: boolean;
};

type NavSection = {
  id: string;
  label: string;
  href?: string;
  icon?: string;
  children: NavLeaf[];
  defaultOpen?: boolean;
  headingOnly?: boolean;
  hideHeading?: boolean;
};

type ProductKey = "dopamyn" | "dopestudio";

type SidebarRowState = {
  isActive?: boolean;
  isHovered?: boolean;
  hasActiveChild?: boolean;
  isExpanded?: boolean;
};

type SidebarOpeningAnimation = {
  mode: SidebarOpenMode;
  phase: "opening" | "closing";
  fromRect: SidebarTriggerRect;
  toRect: SidebarTriggerRect;
};

function getSidebarRowDataAttributes(state: SidebarRowState) {
  return {
    "data-active": state.isActive ? "true" : undefined,
    "data-hover": state.isHovered ? "true" : undefined,
    "data-expanded": state.isExpanded ? "true" : undefined,
    "data-active-child": state.hasActiveChild ? "true" : undefined,
  } as const;
}

function getSidebarRowToneClassName(
  state: SidebarRowState,
  options: { nested?: boolean } = {}
) {
  if (state.isActive) {
    return "bg-muted text-red";
  }

  if (state.hasActiveChild) {
    return "bg-transparent text-red";
  }

  if (state.isHovered) {
    return "bg-muted text-foreground";
  }

  if (options.nested) {
    return "bg-transparent text-foreground/80";
  }

  return "bg-transparent text-foreground";
}

function getSidebarDetailToneClassName(
  state: SidebarRowState,
  options: { disabled?: boolean } = {}
) {
  if (options.disabled) {
    return "text-muted-foreground/60";
  }

  if (state.isActive || state.hasActiveChild) {
    return "text-red";
  }

  if (state.isHovered) {
    return "text-foreground";
  }

  return "text-muted-foreground";
}

function getSidebarRowClassName({
  state,
  compact = false,
  nested = false,
  className,
}: {
  state: SidebarRowState;
  compact?: boolean;
  nested?: boolean;
  className?: string;
}) {
  return cn(
    "select-none flex items-center gap-2 font-medium transition-[background-color,color] [transition-duration:120ms] ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border md:gap-[6px]",
    compact
      ? "h-8 rounded-full pr-3 text-[13px] leading-4 md:h-7 md:pr-[10px] md:text-[12.25px] md:leading-[15px]"
      : nested
        ? "h-8 rounded-full pr-3 text-[13px] leading-4 md:h-7 md:pr-[10px] md:text-[12.5px] md:leading-[15px]"
        : "h-9 rounded-full pr-3 text-[13.5px] leading-[17px] md:h-8 md:pr-[10px] md:text-[13px] md:leading-4",
    nested ? "pl-9 md:pl-[34px]" : "pl-4 md:pl-[14px]",
    getSidebarRowToneClassName(state, { nested }),
    className
  );
}

const PINNED_SAVED_LISTS_STORAGE_KEY = "dopamyn.sidebar.saved-lists.pinned";

function filterConfigToDirectoryParams(
  filterConfig: AudienceFilterConfig | null | undefined
): DirectoryFilterParams {
  if (!filterConfig) return {};

  return {
    profession: filterConfig.profession,
    tags: filterConfig.tags,
    handleSearchKey: filterConfig.handleSearchKey,
    megaEventId: filterConfig.megaEventId,
    eventId: filterConfig.eventId,
    entityType: filterConfig.entityType,
    asset_class: filterConfig.asset_class,
    narrative: filterConfig.narrative,
    watchlist_authors_followed_count_gte:
      filterConfig.watchlist_authors_followed_count_gte,
    watchlist_authors_followed_count_lte:
      filterConfig.watchlist_authors_followed_count_lte,
    followers_count_gte: filterConfig.followers_count_gte,
    followers_count_lte: filterConfig.followers_count_lte,
    smart_followers_count_gte: filterConfig.smart_followers_count_gte,
    smart_followers_count_lte: filterConfig.smart_followers_count_lte,
    quality_score_gte: filterConfig.quality_score_gte,
    quality_score_lte: filterConfig.quality_score_lte,
    average_views_7day_gte: filterConfig.average_views_7day_gte,
    average_views_7day_lte: filterConfig.average_views_7day_lte,
    average_views_30day_gte: filterConfig.average_views_30day_gte,
    average_views_30day_lte: filterConfig.average_views_30day_lte,
    total_tweets_30day_gte: filterConfig.total_tweets_30day_gte,
    total_tweets_30day_lte: filterConfig.total_tweets_30day_lte,
    total_engagements_30day_gte: filterConfig.total_engagements_30day_gte,
    total_engagements_30day_lte: filterConfig.total_engagements_30day_lte,
    followings_count_gte: filterConfig.followings_count_gte,
    followings_count_lte: filterConfig.followings_count_lte,
    influencers_count_gte: filterConfig.influencers_count_gte,
    influencers_count_lte: filterConfig.influencers_count_lte,
    venture_capitals_count_gte: filterConfig.venture_capitals_count_gte,
    venture_capitals_count_lte: filterConfig.venture_capitals_count_lte,
    projects_count_gte: filterConfig.projects_count_gte,
    projects_count_lte: filterConfig.projects_count_lte,
    tge_status: filterConfig.tge_status,
  };
}

const DOPAMYN_SECTIONS: NavSection[] = [
  {
    id: "my-data",
    label: "My data",
    headingOnly: true,
    defaultOpen: true,
    children: [
      {
        id: "profile-dna",
        label: "Profile DNA",
        href: "/profile-dna",
        icon: "/icons/dopamyn-sidebar-01.svg",
      },
      {
        id: "profile-reports",
        label: "Reports",
        href: "/profile-reports",
        icon: "/icons/dopamyn-sidebar-12.svg",
        children: [
          {
            id: "profile-reports-community",
            label: "Community Quality",
            href: "/data-room/community",
            icon: "/icons/dopamyn-sidebar-02.svg",
          },
          {
            id: "profile-reports-target-users",
            label: "ICP Coverage",
            href: "/data-room/target-users",
            icon: "/icons/dopamyn-sidebar-10.svg",
          },
          {
            id: "profile-reports-target-token-buyers",
            label: "Target token buyers",
            href: "/data-room/target-token-buyers",
            icon: "/icons/tag-fill.svg",
          },
        ],
      },
    ],
  },
  {
    id: "research",
    label: "Research",
    headingOnly: true,
    defaultOpen: true,
    children: [
      {
        id: "web3-directory",
        label: "Web3 Directory",
        href: "/directory",
        icon: "/icons/dopamyn-sidebar-16.svg",
        defaultOpen: true,
        children: [
          {
            id: "web3-directory-all",
            label: "All people",
            href: "/directory/all",
            icon: "/icons/dopamyn-sidebar-16.svg",
          },
          {
            id: "web3-directory-companies",
            label: "Employees of Web3 companies",
            href: "/directory/companies",
            icon: "/icons/dopamyn-sidebar-10.svg",
          },
        ],
      },
      {
        id: "research-competitors",
        label: "Competitors",
        href: "/competitors/performance",
        icon: "/icons/binoculars-fill.svg",
      },
      {
        id: "research-events",
        label: "Events",
        href: "/events",
        icon: "/icons/calendar.svg",
      },
    ],
  },
  {
    id: "common-followers",
    label: "Common followers",
    href: "/common-followers",
    icon: "/icons/camera-filters.svg",
    defaultOpen: true,
    children: [
      {
        id: "cf-list-fallback",
        label: "No lists yet",
        href: "/common-followers",
        icon: "/icons/dopamyn-sidebar-15.svg",
        disabled: true,
        disabledReason: "No common followers lists yet",
      },
    ],
  },
  {
    id: "audience-list",
    label: "Audience list",
    headingOnly: true,
    defaultOpen: true,
    children: [
      {
        id: "audience-create-new",
        label: "Create new list",
        href: "/saved-by-you?create=1",
        icon: "/icons/dopamyn-sidebar-11.svg",
      },
    ],
  },
  {
    id: "saved-by-you",
    label: "Saved by you",
    href: "/saved-by-you",
    icon: "/icons/save.fill.svg",
    defaultOpen: true,
    children: [
      {
        id: "saved-list-fallback",
        label: "Saved by you",
        href: "/saved-by-you",
        icon: "/icons/save.fill.svg",
        disabled: true,
        disabledReason: "No saved lists yet",
      },
    ],
  },
];

export const STUDIO_DIRECT_LINKS: NavLeaf[] = [];

export const STUDIO_SECTIONS: NavSection[] = [
  {
    id: "studio-live-campaigns",
    label: "Live Campaigns",
    headingOnly: true,
    hideHeading: true,
    defaultOpen: true,
    children: [
      {
        id: "studio-campaigns",
        label: "Campaigns",
        href: "/studio/campaigns?status=active",
        icon: "/icons/campaigns-antenna.svg",
      },
      {
        id: "studio-dm-actions",
        label: "DM Actions",
        href: "/studio/dm-actions",
        icon: "/icons/dopamyn-sidebar-03.svg",
      },
      {
        id: "studio-reply-actions",
        label: "Reply Actions",
        href: "/studio/reply-actions",
        icon: "/icons/dopamyn-sidebar-04.svg",
      },
      {
        id: "studio-outreach",
        label: "Outreach",
        href: "/studio/outreach",
        icon: "/icons/arrow-up-right-circle-dotted.svg",
      },
      // {
      //   id: "studio-integrations",
      //   label: "X Integration",
      //   href: "/studio/integrations",
      //   icon: "/icons/dopamyn-sidebar-05.svg",
      // },
    ],
  },
  {
    id: "studio-community",
    label: "Leaderboard",
    headingOnly: true,
    defaultOpen: true,
    children: [
      {
        id: "studio-top-creators",
        label: "Participants",
        href: "/studio/creators",
        icon: "/icons/person.2.fill.svg",
      },
      {
        id: "studio-top-brands",
        label: "Campaign Hosts",
        href: "/studio/brands",
        icon: "/icons/building.2.fill.svg",
      },
    ],
  },
  {
    id: "studio-integrations",
    label: "Integrations",
    headingOnly: true,
    defaultOpen: true,
    children: [
      {
        id: "studio-xdm-service",
        label: "X DM Service",
        href: "/studio/integrations/xdm",
        icon: "/icons/dopamyn-sidebar-05.svg",
      },
    ],
  },
  {
    id: "studio-your-campaigns",
    label: "Your campaigns",
    headingOnly: true,
    defaultOpen: true,
    children: [
      {
        id: "studio-new-campaign",
        label: "Create new campaign",
        href: "/studio/campaigns/create/new",
        icon: "/icons/dopamyn-sidebar-11.svg",
      },
      {
        id: "studio-hosted-by-you",
        label: "Hosted by you",
        href: "/my-campaigns",
        icon: "/icons/dopamyn-sidebar-15.svg",
      },
      {
        id: "studio-strategies",
        label: "Strategies",
        href: "/studio/campaigns/strategies",
        icon: "/icons/dopamyn-sidebar-13.svg",
        defaultOpen: true,
        children: [
          {
            id: "studio-strategy-fallback",
            label: "View strategies",
            href: "/studio/campaigns/strategies",
            icon: "/icons/campaign.svg",
          },
        ],
      },
      {
        id: "studio-drafts",
        label: "Drafts",
        href: "/studio/campaigns/drafts",
        icon: "/icons/dopamyn-sidebar-02.svg",
        defaultOpen: true,
        children: [
          {
            id: "studio-draft-fallback",
            label: "draft campaign",
            href: "/studio/campaigns/create/new",
            icon: "/icons/campaign.svg",
          },
        ],
      },
    ],
  },
];

const PRODUCT_OPTIONS: Array<{ key: ProductKey; label: string }> = [
  { key: "dopamyn", label: "Dopamyn" },
  { key: "dopestudio", label: "Dopamyn Studio" },
];

const PRODUCT_LOGO_ASSETS: Record<
  ProductKey,
  { src: string; alt: string; width: number; height: number }
> = {
  dopamyn: {
    src: "/icons/logo-dopestudio.svg",
    alt: "Dopamyn Studio",
    width: 112,
    height: 18,
  },
  dopestudio: {
    src: "/icons/logo-dopamyn.svg",
    alt: "Dopamyn",
    width: 97,
    height: 18,
  },
};

const PRODUCT_NAV: Record<
  ProductKey,
  {
    switcherTitle: string;
    landingHref: string;
    directLinks: NavLeaf[];
    sections: NavSection[];
  }
> = {
  dopamyn: {
    switcherTitle: "Dopamyn",
    landingHref: "/agents",
    directLinks: DOPAMYN_DIRECT_LINKS,
    sections: DOPAMYN_SECTIONS,
  },
  dopestudio: {
    switcherTitle: "Dopamyn Studio",
    landingHref: "/studio/campaigns?status=active",
    directLinks: STUDIO_DIRECT_LINKS,
    sections: STUDIO_SECTIONS,
  },
};

function ProductLogo({
  product,
  className,
}: {
  product: ProductKey;
  className?: string;
}) {
  const asset = PRODUCT_LOGO_ASSETS[product];

  return (
    <img
      src={asset.src}
      alt={asset.alt}
      width={asset.width}
      height={asset.height}
      loading="eager"
      decoding="sync"
      className={cn("h-[18px] w-auto", className)}
    />
  );
}

function ProductLogoPreload() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0"
    >
      {PRODUCT_OPTIONS.map((option) => {
        const asset = PRODUCT_LOGO_ASSETS[option.key];
        return (
          <img
            key={option.key}
            src={asset.src}
            alt=""
            width={asset.width}
            height={asset.height}
            loading="eager"
            decoding="sync"
          />
        );
      })}
    </div>
  );
}

function SidebarIcon({
  src,
  disabled = false,
  className,
}: {
  src: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "h-4 w-4 shrink-0 bg-current transition-colors",
        disabled && "text-disabled-text",
        className
      )}
      style={{
        maskImage: `url(${src})`,
        WebkitMaskImage: `url(${src})`,
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskPosition: "center",
        WebkitMaskPosition: "center",
        maskSize: "16px 16px",
        WebkitMaskSize: "16px 16px",
      }}
    />
  );
}

function isActiveHref(
  href: string,
  pathname: string,
  searchParams: URLSearchParams | null
) {
  const [pathOnly, query] = href.split("?");
  if (pathname !== pathOnly) return false;
  if (!query) return true;

  const expected = new URLSearchParams(query);
  for (const [key, value] of expected.entries()) {
    if ((searchParams?.get(key) ?? "") !== value) return false;
  }
  return true;
}

function isDescendantHref(activeHref: string | undefined, pathname: string) {
  if (!activeHref) return false;
  return pathname.startsWith(`${activeHref}/`);
}

function isDirectLinkActive(
  item: NavLeaf,
  pathname: string,
  searchParams: URLSearchParams | null,
  activeAgentSession?: string | null
) {
  if (isActiveHref(item.href, pathname, searchParams)) {
    return true;
  }

  if (isDescendantHref(item.href, pathname)) {
    return true;
  }

  if (item.id === "new-agent") {
    return pathname === "/agents" && !activeAgentSession;
  }

  if (item.id === "profile-dna") {
    return (
      pathname === "/profile-dna" ||
      pathname.startsWith("/profile-dna/") ||
      pathname === "/profile-summary" ||
      pathname.startsWith("/profile-summary/") ||
      pathname === "/my-profile" ||
      pathname.startsWith("/my-profile/") ||
      pathname === "/projects" ||
      pathname.startsWith("/projects/")
    );
  }

  return false;
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const createAudience = useCreateAudience();
  const updateAudienceName = useUpdateAudienceName();
  const deleteAudience = useDeleteAudience();
  const { toast } = useToast();
  const deleteWatchlist = useDeleteUserWatchlist();
  const [pinnedSavedListIds, setPinnedSavedListIds] = useState<string[]>([]);
  const [editingSavedListId, setEditingSavedListId] = useState<string | null>(null);
  const [editingSavedListName, setEditingSavedListName] = useState("");
  const [pendingSavedListAction, setPendingSavedListAction] = useState<{
    shortId: string;
    action: "campaign" | "duplicate" | "rename";
  } | null>(null);
  const [savedListPendingDelete, setSavedListPendingDelete] =
    useState<AudienceSummary | null>(null);
  const [savedListContextMenu, setSavedListContextMenu] = useState<{
    audience: AudienceSummary;
    x: number;
    y: number;
  } | null>(null);
  const [deletingWatchlist, setDeletingWatchlist] = useState<{
    short_id: string;
    watchlist_name: string;
  } | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showNewListTypeDialog, setShowNewListTypeDialog] = useState(false);
  const [showNewStaticListDialog, setShowNewStaticListDialog] = useState(false);
  const [showNewDynamicListDialog, setShowNewDynamicListDialog] = useState(false);
  const [openingAnimation, setOpeningAnimation] = useState<SidebarOpeningAnimation | null>(null);
  const openingAnimationTimeoutRef = useRef<number | null>(null);
  const desktopSidebarPanelRef = useRef<HTMLDivElement | null>(null);
  const mobileSidebarPanelRef = useRef<HTMLElement | null>(null);
  const closeSavedListContextMenu = useCallback(() => {
    setSavedListContextMenu(null);
  }, []);
  const shouldDeferShellQueries = pathname === "/directory";
  const shouldLoadAudiences =
    !shouldDeferShellQueries ||
    expanded["saved-by-you"] ||
    showNewListTypeDialog ||
    showNewStaticListDialog ||
    showNewDynamicListDialog;
  const shouldLoadWatchlists =
    !shouldDeferShellQueries || expanded["common-followers"];
  const shouldLoadProfileAccess =
    !shouldDeferShellQueries || expanded["profile-reports"];
  const { data: audiencesData } = useAudiencesList({}, { enabled: shouldLoadAudiences });
  const { data: watchlistsData } = useUserWatchlists({
    enabled: shouldLoadWatchlists,
  });
  const { canAccessTargetTokenBuyers } = useProfileReportAccessState({
    enabled: shouldLoadProfileAccess,
  });
  const savedLists = useMemo(() => {
    const lists = [...(audiencesData?.audiences ?? [])];
    const toTime = (value?: string | null) => {
      if (!value) return 0;
      const parsed = new Date(value).getTime();
      return Number.isFinite(parsed) ? parsed : 0;
    };

    return lists.sort((a, b) => {
      const pinnedA = pinnedSavedListIds.indexOf(a.short_id);
      const pinnedB = pinnedSavedListIds.indexOf(b.short_id);

      if (pinnedA !== -1 || pinnedB !== -1) {
        if (pinnedA === -1) return 1;
        if (pinnedB === -1) return -1;
        if (pinnedA !== pinnedB) return pinnedA - pinnedB;
      }

      const aTime = Math.max(toTime(a.updated_at), toTime(a.created_at));
      const bTime = Math.max(toTime(b.updated_at), toTime(b.created_at));
      if (aTime !== bTime) return bTime - aTime;
      return b.id - a.id;
    });
  }, [audiencesData?.audiences, pinnedSavedListIds]);
  const pinnedSavedListIdSet = useMemo(
    () => new Set(pinnedSavedListIds),
    [pinnedSavedListIds]
  );
  const totalSavedListsCount = savedLists.length;
  const savedListOpenTimeoutRef = useRef<number | null>(null);
  const [studioDrafts, setStudioDrafts] = useState<
    Array<{ draftId: string; title: string; lastUpdated: string }>
  >([]);
  const [agentSessions, setAgentSessions] = useState<StoredAgentSession[]>([]);
  const [activeAgentSessionId, setActiveAgentSessionId] = useState<string | null>(null);
  const { isOpen: isMobileSidebarOpen, setIsOpen: setMobileSidebarOpen } = useMobileSidebar();

  const [selectedProduct, setSelectedProduct] = useState<ProductKey>(
    () => (pathname?.startsWith("/studio") ? "dopestudio" : "dopamyn")
  );
  const isDesktopAnimating = openingAnimation?.mode === "desktop";
  const isMobileAnimating = openingAnimation?.mode === "mobile";
  const isMobileAnimatingClose =
    openingAnimation?.mode === "mobile" && openingAnimation.phase === "closing";
  const activeProductNav = PRODUCT_NAV[selectedProduct];
  const activeDirectLinks = activeProductNav.directLinks;
  const activeSections = activeProductNav.sections;
  const resolvedSections = useMemo(() => {
    const baseSections = activeSections.map((section) => {
        if (section.id === "saved-by-you") {
          const dynamicSavedChildren: NavLeaf[] =
            savedLists.length > 0
              ? savedLists.map((audience) => ({
                id: `saved-list-${audience.short_id}`,
                label: audience.audience_name || "Saved list",
                href: `/saved-by-you/${audience.short_id}`,
                icon: "/icons/dopamyn-sidebar-15.svg",
                accountCount: audience.items_count,
                createdAt: audience.created_at,
                savedList: audience,
              }))
              : section.children;

          return {
            ...section,
            children: dynamicSavedChildren,
          };
        }

        if (section.id === "common-followers") {
          const watchlists = watchlistsData?.watchlists ?? [];
          const cfChildren: NavLeaf[] =
            watchlists.length > 0
              ? watchlists.map((wl) => ({
                id: `cf-list-${wl.short_id}`,
                label: wl.watchlist_name || "Untitled list",
                href: `/common-followers/${wl.short_id}`,
                icon: "/icons/dopamyn-sidebar-15.svg",
                accountCount: wl.items_count,
                createdAt: wl.created_at ?? undefined,
              }))
              : section.children;

          return {
            ...section,
            children: cfChildren,
          };
        }

        if (section.id === "my-data") {
          const mappedChildren = section.children.map((child) => {
            if (child.id !== "profile-reports") {
              return child;
            }

            const reportChildren = (child.children ?? []).filter(
              (reportChild) =>
                reportChild.id !== "profile-reports-target-token-buyers" ||
                canAccessTargetTokenBuyers
            );

            return {
              ...child,
              children: reportChildren,
            };
          });

          return {
            ...section,
            children: mappedChildren,
          };
        }

        if (section.id === "studio-your-campaigns") {
          const mappedChildren = section.children.map((child) => {
            if (child.id === "studio-strategies") {
              const strategyChildren: NavLeaf[] =
                questTemplates.length > 0
                  ? questTemplates.map((template) => ({
                    id: `studio-strategy-${template.id}`,
                    label: template.name || "Strategy",
                    href: `/studio/campaigns/create/new?templateId=${template.id}`,
                    icon: "/icons/campaign.svg",
                  }))
                  : child.children ?? [];

              return {
                ...child,
                children: strategyChildren,
              };
            }

            if (child.id === "studio-drafts") {
              const draftChildren: NavLeaf[] =
                studioDrafts.length > 0
                  ? studioDrafts.map((draft) => ({
                    id: `studio-draft-${draft.draftId}`,
                    label: draft.title?.trim() || "draft campaign",
                    href: `/studio/campaigns/create/new?draftId=${draft.draftId}`,
                    icon: "/icons/campaign.svg",
                    createdAt: draft.lastUpdated,
                  }))
                  : [];

              return {
                ...child,
                children: draftChildren,
              };
            }

            return child;
          });

          return {
            ...section,
            children: mappedChildren,
          };
        }

        return section;
      });

    if (selectedProduct !== "dopamyn") {
      return baseSections;
    }

    const activeAgentChildren: NavLeaf[] =
      agentSessions.length > 0
        ? agentSessions.slice(0, 8).map((session) => ({
          id: `agent-session-${session.id}`,
          label: session.title || "Agent session",
          href: `/agents?agentSession=${encodeURIComponent(session.id)}`,
          icon: "/icons/square-and-arrow-down-fill.svg",
          createdAt: session.createdAt,
        }))
        : [
          {
            id: "agent-session-empty",
            label: "No sessions yet",
            href: "/agents",
            icon: "/icons/square-and-arrow-down-fill.svg",
            disabled: true,
            disabledReason: "Send your first prompt to start a session",
          },
        ];

    return [
      {
        id: "agents-active-sessions",
        label: "Active Sessions",
        href: "/agents",
        icon: "/icons/save.fill.svg",
        defaultOpen: agentSessions.length > 0,
        children: activeAgentChildren,
      },
      ...baseSections,
    ];
  }, [
    activeSections,
    canAccessTargetTokenBuyers,
    savedLists,
    studioDrafts,
    watchlistsData?.watchlists,
    selectedProduct,
    agentSessions,
  ]);

  const closeMobile = useCallback(() => setMobileSidebarOpen(false), [setMobileSidebarOpen]);
  const getViewportRect = useCallback(
    () => ({
      width: window.innerWidth,
      height: window.innerHeight,
    }),
    []
  );
  const getOpeningTargetRect = useCallback(
    (mode: SidebarOpenMode): SidebarTriggerRect =>
      getExpandedSidebarRect(mode, getViewportRect()),
    [getViewportRect]
  );
  const getCurrentSidebarRect = useCallback(
    (mode: SidebarOpenMode): SidebarTriggerRect => {
      const element =
        mode === "desktop"
          ? desktopSidebarPanelRef.current
          : mobileSidebarPanelRef.current;

      return element ? getElementRect(element) : getOpeningTargetRect(mode);
    },
    [getOpeningTargetRect]
  );
  const runSidebarCollapseAnimation = useCallback(
    (mode: SidebarOpenMode, element: HTMLElement) => {
      const viewport = getViewportRect();
      const nextAnimation: SidebarOpeningAnimation = {
        mode,
        phase: "closing",
        ...getClosingAnimationRects(
          mode,
          getCurrentSidebarRect(mode),
          getElementRect(element),
          viewport
        ),
      };

      setOpeningAnimation(nextAnimation);

      if (openingAnimationTimeoutRef.current !== null) {
        window.clearTimeout(openingAnimationTimeoutRef.current);
      }

      openingAnimationTimeoutRef.current = window.setTimeout(() => {
        if (mode === "desktop") {
          setIsCollapsed(true);
        } else {
          setMobileSidebarOpen(false);
        }

        setOpeningAnimation((current) =>
          current?.mode === mode && current.phase === "closing" ? null : current
        );
        openingAnimationTimeoutRef.current = null;
      }, 320);
    },
    [getCurrentSidebarRect, getViewportRect, setMobileSidebarOpen]
  );
  const clearScheduledSavedListOpen = useCallback(() => {
    if (savedListOpenTimeoutRef.current === null) return;
    window.clearTimeout(savedListOpenTimeoutRef.current);
    savedListOpenTimeoutRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      if (openingAnimationTimeoutRef.current !== null) {
        window.clearTimeout(openingAnimationTimeoutRef.current);
      }
      if (savedListOpenTimeoutRef.current !== null) {
        window.clearTimeout(savedListOpenTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(PINNED_SAVED_LISTS_STORAGE_KEY);
      if (!stored) return;

      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        setPinnedSavedListIds(parsed.filter((value): value is string => typeof value === "string"));
      }
    } catch {
      // no-op
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        PINNED_SAVED_LISTS_STORAGE_KEY,
        JSON.stringify(pinnedSavedListIds)
      );
    } catch {
      // no-op
    }
  }, [pinnedSavedListIds]);

  useEffect(() => {
    const validIds = new Set((audiencesData?.audiences ?? []).map((audience) => audience.short_id));
    setPinnedSavedListIds((prev) => {
      const next = prev.filter((shortId) => validIds.has(shortId));
      return next.length === prev.length ? prev : next;
    });
  }, [audiencesData?.audiences]);

  useEffect(() => {
    setIsCollapsed(readSidebarCollapsed(false));
  }, []);

  useEffect(() => {
    syncSidebarCollapsed(isCollapsed);
  }, [isCollapsed]);

  useEffect(() => {
    const loadStudioDrafts = () => {
      const drafts = getDraftsSortedByDate().map((draft) => ({
        draftId: draft.draftId,
        title: draft.title,
        lastUpdated: draft.lastUpdated,
      }));
      setStudioDrafts(drafts);
    };

    loadStudioDrafts();
    window.addEventListener("focus", loadStudioDrafts);
    window.addEventListener("storage", loadStudioDrafts);
    window.addEventListener("questDraftsChanged", loadStudioDrafts);

    return () => {
      window.removeEventListener("focus", loadStudioDrafts);
      window.removeEventListener("storage", loadStudioDrafts);
      window.removeEventListener("questDraftsChanged", loadStudioDrafts);
    };
  }, []);

  useEffect(() => {
    const syncAgentSessions = () => {
      const next = getStoredAgentSessions();
      setAgentSessions((prev) => {
        // Avoid setting state (and re-rendering) when the data is the same.
        // getStoredAgentSessions() always returns a new array from JSON.parse,
        // so a reference check isn't enough — compare by serialized value.
        if (JSON.stringify(prev) === JSON.stringify(next)) return prev;
        return next;
      });
    };
    const syncActiveSession = (e: Event) => {
      const detail = (e as CustomEvent<string | null>).detail ?? getActiveAgentSessionId();
      setActiveAgentSessionId(detail);
    };

    syncAgentSessions();
    window.addEventListener("storage", syncAgentSessions);
    window.addEventListener(AGENT_SESSIONS_UPDATED_EVENT, syncAgentSessions as EventListener);
    window.addEventListener(ACTIVE_AGENT_SESSION_EVENT, syncActiveSession as EventListener);

    return () => {
      window.removeEventListener("storage", syncAgentSessions);
      window.removeEventListener(AGENT_SESSIONS_UPDATED_EVENT, syncAgentSessions as EventListener);
      window.removeEventListener(ACTIVE_AGENT_SESSION_EVENT, syncActiveSession as EventListener);
    };
  }, []);

  const prevAgentSessionCountRef = useRef(agentSessions.length);
  useEffect(() => {
    const prev = prevAgentSessionCountRef.current;
    prevAgentSessionCountRef.current = agentSessions.length;

    if (agentSessions.length > 0 && prev === 0) {
      setExpanded((s) => ({ ...s, "agents-active-sessions": true }));
    }
  }, [agentSessions.length]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_PRODUCT_STORAGE_KEY, selectedProduct);
    } catch {
      // no-op
    }
  }, [selectedProduct]);

  // Auto-switch product based on current route
  useEffect(() => {
    if (!pathname) return;
    const shouldBeStudio = pathname.startsWith("/studio") || pathname.startsWith("/my-campaigns");
    setSelectedProduct((prev) => {
      const next: ProductKey = shouldBeStudio ? "dopestudio" : "dopamyn";
      return prev !== next ? next : prev;
    });
  }, [pathname]);

  useEffect(() => {
    const onSidebarCollapseChange = (event: Event) => {
      const customEvent = event as CustomEvent<{ collapsed?: boolean }>;
      if (typeof customEvent.detail?.collapsed === "boolean") {
        setIsCollapsed(customEvent.detail.collapsed);
      }
    };

    window.addEventListener(
      SIDEBAR_COLLAPSE_CHANGE_EVENT,
      onSidebarCollapseChange as EventListener
    );

    return () => {
      window.removeEventListener(
        SIDEBAR_COLLAPSE_CHANGE_EVENT,
        onSidebarCollapseChange as EventListener
      );
    };
  }, []);

  useEffect(() => {
    const onSidebarOpenFromTrigger = (event: Event) => {
      const detail = (
        event as CustomEvent<{
          mode: SidebarOpenMode;
          rect: SidebarTriggerRect;
        }>
      ).detail;

      if (!detail) return;

      const viewport = getViewportRect();
      const nextAnimation: SidebarOpeningAnimation = {
        mode: detail.mode,
        phase: "opening",
        ...getOpeningAnimationRects(detail.mode, detail.rect, viewport),
      };

      setOpeningAnimation(nextAnimation);

      if (detail.mode === "desktop") {
        setIsCollapsed(false);
      } else {
        setMobileSidebarOpen(true);
      }

      if (openingAnimationTimeoutRef.current !== null) {
        window.clearTimeout(openingAnimationTimeoutRef.current);
      }

      openingAnimationTimeoutRef.current = window.setTimeout(() => {
        setOpeningAnimation((current) =>
          current?.mode === detail.mode ? null : current
        );
        openingAnimationTimeoutRef.current = null;
      }, 320);
    };

    window.addEventListener(
      SIDEBAR_OPEN_FROM_TRIGGER_EVENT,
      onSidebarOpenFromTrigger as EventListener
    );

    return () => {
      window.removeEventListener(
        SIDEBAR_OPEN_FROM_TRIGGER_EVENT,
        onSidebarOpenFromTrigger as EventListener
      );
    };
  }, [getOpeningTargetRect, getViewportRect, setMobileSidebarOpen]);

  useEffect(() => {
    setExpanded((prev) => buildSidebarExpansionState(resolvedSections, prev));
  }, [resolvedSections]);

  useEffect(() => {
    const onEscape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (savedListContextMenu) {
        closeSavedListContextMenu();
        return;
      }
      if (isMobileSidebarOpen) closeMobile();
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [closeMobile, closeSavedListContextMenu, isMobileSidebarOpen, savedListContextMenu]);

  const handleRowHoverStart = useCallback((rowId: string) => {
    setHoveredRowId(rowId);
  }, []);
  const handleRowHoverEnd = useCallback((rowId: string) => {
    setHoveredRowId((current) => (current === rowId ? null : current));
  }, []);

  const getRowInteractionProps = useCallback(
    (rowId: string) => ({
      onMouseDownCapture: (event: React.MouseEvent) => {
        if (event.button === 2) {
          event.preventDefault();
        }
      },
      onMouseEnter: () => handleRowHoverStart(rowId),
      onMouseLeave: () => handleRowHoverEnd(rowId),
    }),
    [handleRowHoverEnd, handleRowHoverStart]
  );

  const buildRowState = useCallback(
    (
      rowId: string,
      options: Pick<SidebarRowState, "isActive" | "hasActiveChild" | "isExpanded"> = {}
    ): SidebarRowState => ({
      isActive: options.isActive ?? false,
      hasActiveChild: options.hasActiveChild ?? false,
      isExpanded: options.isExpanded ?? false,
      isHovered: hoveredRowId === rowId,
    }),
    [hoveredRowId]
  );

  const handleDeleteDraft = useCallback(
    (itemId: string, e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const draftId = itemId.replace("studio-draft-", "");
      deleteDraft(draftId);
      setStudioDrafts(
        getDraftsSortedByDate().map((draft) => ({
          draftId: draft.draftId,
          title: draft.title,
          lastUpdated: draft.lastUpdated,
        }))
      );
    },
    []
  );

  const handleConfirmDeleteWatchlist = () => {
    if (!deletingWatchlist) return;
    deleteWatchlist.mutate({ short_id: deletingWatchlist.short_id }, {
      onSuccess: () => setDeletingWatchlist(null),
    });
  };

  const handleProductChange = (product: ProductKey) => {
    if (product === selectedProduct) return;
    setSelectedProduct(product);
    closeMobile();
    router.push(PRODUCT_NAV[product].landingHref);
  };

  const handleOpenSidebarNewListTypeDialog = useCallback(() => {
    setShowNewListTypeDialog(true);
    closeMobile();
  }, [closeMobile]);

  const handleSelectSidebarStaticList = useCallback(() => {
    setShowNewListTypeDialog(false);
    setShowNewStaticListDialog(true);
  }, []);

  const handleSelectSidebarDynamicList = useCallback(() => {
    setShowNewListTypeDialog(false);
    setShowNewDynamicListDialog(true);
  }, []);

  const clearSavedListRename = useCallback(() => {
    setEditingSavedListId(null);
    setEditingSavedListName("");
  }, []);

  const handleOpenSavedList = useCallback(
    (shortId: string) => {
      clearScheduledSavedListOpen();
      clearSavedListRename();
      closeSavedListContextMenu();
      closeMobile();
      router.push(`/saved-by-you/${shortId}`);
    },
    [clearSavedListRename, clearScheduledSavedListOpen, closeSavedListContextMenu, closeMobile, router]
  );

  const handleStartSavedListRename = useCallback((audience: AudienceSummary) => {
    clearScheduledSavedListOpen();
    setEditingSavedListId(audience.short_id);
    setEditingSavedListName(audience.audience_name);
  }, [clearScheduledSavedListOpen]);

  const scheduleOpenSavedList = useCallback(
    (shortId: string) => {
      clearScheduledSavedListOpen();
      savedListOpenTimeoutRef.current = window.setTimeout(() => {
        savedListOpenTimeoutRef.current = null;
        handleOpenSavedList(shortId);
      }, 180);
    },
    [clearScheduledSavedListOpen, handleOpenSavedList]
  );

  const handleSaveSavedListRename = useCallback(
    async (audience: AudienceSummary) => {
      const nextName = editingSavedListName.trim();
      if (!nextName) {
        clearSavedListRename();
        return;
      }

      if (nextName === audience.audience_name.trim()) {
        clearSavedListRename();
        return;
      }

      setPendingSavedListAction({ shortId: audience.short_id, action: "rename" });

      try {
        await updateAudienceName.mutateAsync({
          short_id: audience.short_id,
          audience_name: nextName,
        });
        toast({
          title: "List renamed",
          description: `"${nextName}" is now the updated list name.`,
        });
      } catch (error: unknown) {
        toast({
          title: "Rename failed",
          description:
            error instanceof Error
              ? error.message
              : "Unable to rename this list right now.",
          variant: "destructive",
        });
      } finally {
        setPendingSavedListAction((prev) =>
          prev?.shortId === audience.short_id && prev.action === "rename" ? null : prev
        );
        clearSavedListRename();
      }
    },
    [clearSavedListRename, editingSavedListName, toast, updateAudienceName]
  );

  const handlePinSavedList = useCallback(
    (audience: AudienceSummary) => {
      setPinnedSavedListIds((prev) => [
        audience.short_id,
        ...prev.filter((shortId) => shortId !== audience.short_id),
      ]);
      toast({
        title: "Pinned to top",
        description: `"${audience.audience_name}" now appears above other saved lists.`,
      });
    },
    [toast]
  );

  const handleUnpinSavedList = useCallback(
    (audience: AudienceSummary) => {
      setPinnedSavedListIds((prev) =>
        prev.filter((shortId) => shortId !== audience.short_id)
      );
      toast({
        title: "Unpinned",
        description: `"${audience.audience_name}" returned to its default position.`,
      });
    },
    [toast]
  );

  const handleCreateCampaignForSavedList = useCallback(
    async (audience: AudienceSummary) => {
      setPendingSavedListAction({ shortId: audience.short_id, action: "campaign" });

      try {
        const template = getTemplateById("grow-verified-followers");
        if (!template) throw new Error("Campaign template not found.");

        let kolList: Array<{
          handle: string;
          name?: string;
          profile_image_url?: string;
        }> = [];

        if (audience.type === "static") {
          let page = 1;
          let hasMore = true;

          while (hasMore) {
            const response = await getAudienceItems({
              shortId: audience.short_id,
              page,
              limit: 1000,
            });

            kolList.push(
              ...(response.items ?? []).map((item) => ({
                handle: item.author_handle.startsWith("@")
                  ? item.author_handle
                  : `@${item.author_handle}`,
              }))
            );

            hasMore = Boolean(response.has_more);
            page += 1;
            if (page > 100) break;
          }
        } else {
          const audienceResponse = await getAudience({ shortId: audience.short_id });
          const filters = filterConfigToDirectoryParams(
            audienceResponse.audience?.filter_config
          );
          const response = await getDirectoryProfiles("quality_score_desc", 0, filters);

          kolList = (response?.profiles ?? [])
            .map((profile: DirectoryProfileAPI) => {
              const handle = (profile.author_handle ?? "").trim();
              return {
                handle: handle.startsWith("@") ? handle : handle ? `@${handle}` : "",
                name: profile.twitter_name ?? undefined,
                profile_image_url: profile.profile_image_url ?? undefined,
              };
            })
            .filter((item) => item.handle);
        }

        const draftId = createDraft({
          ...template.data,
          eligibleKolListData: kolList,
          eligibility_type: "kol_list",
        });

        closeMobile();
        router.push(`/studio/campaigns/create/new?draftId=${draftId}`);
        toast({
          title: "Campaign draft created",
          description: `The audience "${audience.audience_name}" has been attached to a new draft.`,
        });
      } catch (error: unknown) {
        toast({
          title: "Campaign setup failed",
          description:
            error instanceof Error
              ? error.message
              : "Unable to create a campaign from this list right now.",
          variant: "destructive",
        });
      } finally {
        setPendingSavedListAction((prev) =>
          prev?.shortId === audience.short_id && prev.action === "campaign" ? null : prev
        );
      }
    },
    [closeMobile, router, toast]
  );

  const handleDuplicateSavedList = useCallback(
    async (audience: AudienceSummary) => {
      setPendingSavedListAction({ shortId: audience.short_id, action: "duplicate" });

      try {
        const audienceResponse = await getAudience({ shortId: audience.short_id });
        const audienceDetail = audienceResponse.audience;
        if (!audienceDetail) throw new Error("List details could not be loaded.");

        if (audienceDetail.type === "static") {
          const items: Array<{ author_id: bigint | string; author_handle: string }> = [];
          let page = 1;
          let hasMore = true;

          while (hasMore) {
            const response = await getAudienceItems({
              shortId: audience.short_id,
              page,
              limit: 1000,
            });

            items.push(
              ...(response.items ?? []).map((item) => ({
                author_id: item.author_id,
                author_handle: item.author_handle,
              }))
            );

            hasMore = Boolean(response.has_more);
            page += 1;
            if (page > 100) break;
          }

          await createAudience.mutateAsync({
            audience_name: `${audience.audience_name} Copy`,
            description: audienceDetail.description ?? null,
            type: "static",
            items,
            folder_id: audienceDetail.folder_id ?? null,
          });
        } else {
          await createAudience.mutateAsync({
            audience_name: `${audience.audience_name} Copy`,
            description: audienceDetail.description ?? null,
            type: "dynamic",
            filter_config: audienceDetail.filter_config ?? undefined,
            folder_id: audienceDetail.folder_id ?? null,
          });
        }

        toast({
          title: "List duplicated",
          description: `"${audience.audience_name} Copy" has been created.`,
        });
      } catch (error: unknown) {
        toast({
          title: "Duplicate failed",
          description:
            error instanceof Error
              ? error.message
              : "Unable to duplicate this list right now.",
          variant: "destructive",
        });
      } finally {
        setPendingSavedListAction((prev) =>
          prev?.shortId === audience.short_id && prev.action === "duplicate" ? null : prev
        );
      }
    },
    [createAudience, toast]
  );

  const handleConfirmSavedListDelete = useCallback(async () => {
    if (!savedListPendingDelete) return;

    try {
      await deleteAudience.mutateAsync({ short_id: savedListPendingDelete.short_id });
      setPinnedSavedListIds((prev) =>
        prev.filter((shortId) => shortId !== savedListPendingDelete.short_id)
      );
      toast({
        title: "List deleted",
        description: `"${savedListPendingDelete.audience_name}" has been deleted.`,
      });
      if (pathname === `/saved-by-you/${savedListPendingDelete.short_id}`) {
        router.push("/saved-by-you");
      }
      setSavedListPendingDelete(null);
    } catch (error: unknown) {
      toast({
        title: "Delete failed",
        description:
          error instanceof Error
            ? error.message
            : "Unable to delete this list right now.",
        variant: "destructive",
      });
    }
  }, [deleteAudience, pathname, router, savedListPendingDelete, toast]);

  const handleDeleteAgentSession = useCallback(
    (sessionId: string) => {
      const targetSession = agentSessions.find((session) => session.id === sessionId);
      if (!targetSession) return;

      const nextSessions = agentSessions.filter((session) => session.id !== sessionId);
      const localSessionStore = new LocalAgentSessionStore();
      localSessionStore.deleteSession(sessionId);
      saveStoredAgentSessions(nextSessions);
      emitStoredAgentSessionsUpdated();

      const nextActiveSessionId =
        activeAgentSessionId === sessionId ? (nextSessions[0]?.id ?? null) : activeAgentSessionId;
      persistActiveAgentSessionId(nextActiveSessionId);
      setAgentSessions(nextSessions);
      setActiveAgentSessionId(nextActiveSessionId);

      if (pathname === "/agents" && activeAgentSessionId === sessionId) {
        router.push(
          nextActiveSessionId
            ? `/agents?agentSession=${encodeURIComponent(nextActiveSessionId)}`
            : "/agents"
        );
      }

      toast({
        title: "Session deleted",
        description: `"${targetSession.title}" has been removed.`,
      });
    },
    [activeAgentSessionId, agentSessions, pathname, router, toast]
  );

  const renderLeaf = (
    item: NavLeaf,
    options: {
      nested?: boolean;
      nestedSavedListItem?: boolean;
      hideIcon?: boolean;
      showDetail?: boolean;
      detailLabel?: string | null;
      onDelete?: (id: string, e: React.MouseEvent) => void;
      deleteLabel?: string;
    } = {}
  ) => {
    const {
      nested = false,
      nestedSavedListItem = false,
      hideIcon = false,
      showDetail = false,
      detailLabel = null,
      onDelete,
      deleteLabel = "Delete item",
    } = options;
    const active = item.id.startsWith("agent-session-")
      ? item.id === `agent-session-${activeAgentSessionId}`
      : isActiveHref(item.href, pathname ?? "", searchParams);
    const rowState = buildRowState(item.id, { isActive: active });
    const accountCountLabel =
      typeof item.accountCount === "number"
        ? `${item.accountCount.toLocaleString()} ${item.accountCount === 1 ? "account" : "accounts"}`
        : null;
    const resolvedDetailLabel = detailLabel ?? accountCountLabel;
    const detailTextClasses = nestedSavedListItem ? "text-[12px]" : "text-[13px]";

    if (item.disabled) {
      return (
        <TooltipProvider key={item.id} delayDuration={150}>
          <Tooltip>
            <TooltipTrigger asChild>
              <div
                className={cn(
                  "flex items-center gap-2 font-medium text-muted-foreground/60 md:gap-[6px]",
                  nestedSavedListItem
                    ? "h-8 rounded-full pr-3 pl-9 text-[13px] leading-4 md:h-7 md:pr-[10px] md:pl-[34px] md:text-[12.5px] md:leading-[15px]"
                    : nested
                      ? "h-8 rounded-full pr-3 text-[13px] leading-4 md:h-7 md:pr-[10px] md:text-[12.5px] md:leading-[15px]"
                      : "h-9 rounded-full pr-3 text-[13.5px] leading-[17px] md:h-8 md:pr-[10px] md:text-[13px] md:leading-4",
                  nested && !nestedSavedListItem ? "pl-9 md:pl-[34px]" : !nestedSavedListItem && "pl-4 md:pl-[14px]"
                )}
                aria-disabled="true"
              >
                {!hideIcon && <SidebarIcon src={item.icon} disabled />}
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {showDetail && resolvedDetailLabel && (
                  <span
                    className={cn(
                      "ml-auto shrink-0 font-medium",
                      detailTextClasses,
                      getSidebarDetailToneClassName(rowState, { disabled: true })
                    )}
                  >
                    {resolvedDetailLabel}
                  </span>
                )}
              </div>
            </TooltipTrigger>
            <TooltipContent side="top">
              <p>{item.disabledReason ?? "Unavailable"}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }

    // Extract short_id from saved list items for drag-and-drop support
    const savedListShortId = item.id.startsWith("saved-list-")
      ? item.id.replace("saved-list-", "")
      : undefined;

    if (item.id === "audience-create-new") {
      return (
        <button
          key={item.id}
          type="button"
          onClick={handleOpenSidebarNewListTypeDialog}
          aria-current={active ? "page" : undefined}
          {...getSidebarRowDataAttributes(rowState)}
          {...getRowInteractionProps(item.id)}
          className={getSidebarRowClassName({ state: rowState })}
        >
          {!hideIcon && <SidebarIcon src={item.icon} />}
          <span className="min-w-0 flex-1 truncate">{item.label}</span>
        </button>
      );
    }

    if (nestedSavedListItem && item.savedList && savedListShortId) {
      const audience = item.savedList;
      const isEditing = editingSavedListId === audience.short_id;
      const isBusy = pendingSavedListAction?.shortId === audience.short_id;

      if (isEditing) {
        return (
          <div
            key={item.id}
            {...getSidebarRowDataAttributes(rowState)}
            {...getRowInteractionProps(item.id)}
            className={getSidebarRowClassName({
              state: rowState,
              compact: true,
              nested: true,
              className: cn("pr-2", hideIcon && "gap-0"),
            })}
          >
            {!hideIcon && <SidebarIcon src={item.icon} />}
            <Input
              value={editingSavedListName}
              onChange={(event) => setEditingSavedListName(event.target.value)}
              onClick={(event) => event.stopPropagation()}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void handleSaveSavedListRename(audience);
                }
                if (event.key === "Escape") {
                  event.preventDefault();
                  clearSavedListRename();
                }
              }}
              onBlur={() => {
                void handleSaveSavedListRename(audience);
              }}
              className="h-6 min-w-0 flex-1 rounded-md border border-border bg-background/90 px-2 text-[12.5px] font-medium text-foreground shadow-none ring-offset-0 placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-border"
              autoFocus
            />
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                event.stopPropagation();
                void handleSaveSavedListRename(audience);
              }}
              className="inline-flex h-5 w-5 items-center justify-center rounded-md text-muted-foreground transition-colors [transition-duration:120ms] hover:bg-muted hover:text-foreground"
              aria-label="Save list name"
            >
              {pendingSavedListAction?.shortId === audience.short_id &&
                pendingSavedListAction.action === "rename" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                event.stopPropagation();
                clearSavedListRename();
              }}
              className="inline-flex h-5 w-5 items-center justify-center rounded-md text-muted-foreground transition-colors [transition-duration:120ms] hover:bg-muted hover:text-foreground"
              aria-label="Cancel rename"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      }

      const isPinned = pinnedSavedListIdSet.has(audience.short_id);
      const pinButtonToneClassName = active
        ? "text-red"
        : "text-muted-foreground group-hover:text-foreground hover:text-foreground";

      return (
        <div
          key={item.id}
          className={cn(
            "group relative",
            savedListShortId && "directory-drop-target"
          )}
          data-droppable-list-id={savedListShortId}
          data-droppable-list-name={item.label}
          onContextMenu={(event) => {
            event.preventDefault();
            clearScheduledSavedListOpen();
            setSavedListContextMenu({
              audience,
              x: event.clientX,
              y: event.clientY,
            });
          }}
        >
          <div
            {...getSidebarRowDataAttributes(rowState)}
            {...getRowInteractionProps(item.id)}
            className={getSidebarRowClassName({
              state: rowState,
              compact: true,
              nested: true,
              className: cn("pr-9", hideIcon && "gap-0"),
            })}
            onClick={() => handleOpenSavedList(audience.short_id)}
          >
            {!hideIcon && <SidebarIcon src={item.icon} />}
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                scheduleOpenSavedList(audience.short_id);
              }}
              onDoubleClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                clearScheduledSavedListOpen();
                handleStartSavedListRename(audience);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === "F2") {
                  event.preventDefault();
                  event.stopPropagation();
                  clearScheduledSavedListOpen();
                  handleStartSavedListRename(audience);
                }
              }}
              {...getRowInteractionProps(item.id)}
              className="group/name -mx-1 min-w-0 flex-1 select-none rounded-[10px] px-1 py-0.5 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#2E8BFF]/25"
              aria-label={`${item.label}. Double-click to rename.`}
              title="Double-click to rename"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="min-w-0 flex-1 truncate decoration-dotted underline underline-offset-[0.2em] [text-decoration-color:transparent] [text-decoration-thickness:1px] transition-[text-decoration-color] duration-150 group-hover/name:[text-decoration-color:rgba(148,156,171,0.65)] group-focus-visible/name:[text-decoration-color:rgba(148,156,171,0.65)]">
                  {item.label}
                </span>
              </span>
            </button>
          </div>

          {!isBusy && (
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                clearScheduledSavedListOpen();
                if (isPinned) {
                  handleUnpinSavedList(audience);
                  return;
                }

                handlePinSavedList(audience);
              }}
              className={cn(
                "group/pin absolute right-2 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border",
                pinButtonToneClassName,
                isPinned
                  ? "opacity-100"
                  : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100"
              )}
              aria-label={isPinned ? `Unpin ${item.label}` : `Pin ${item.label}`}
              title={isPinned ? "Unpin" : "Pin to top"}
            >
              {isPinned ? (
                <>
                  <PushPin className="h-3.5 w-3.5 transition-opacity duration-150 group-hover:opacity-0 group-focus-within:opacity-0" />
                  <PushPinSlash className="absolute h-3.5 w-3.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100" />
                </>
              ) : (
                <PushPin className="h-3.5 w-3.5" />
              )}
            </button>
          )}

          {isBusy && (
            <span className="absolute right-2 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center text-secondary-text">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            </span>
          )}
        </div>
      );
    }

    return (
      <Link
        key={item.id}
        href={item.href}
        onClick={closeMobile}
        aria-current={active ? "page" : undefined}
        data-droppable-list-id={savedListShortId}
        data-droppable-list-name={savedListShortId ? item.label : undefined}
        {...getSidebarRowDataAttributes(rowState)}
        {...getRowInteractionProps(item.id)}
        className={getSidebarRowClassName({
          state: rowState,
          compact: nestedSavedListItem,
          nested,
          className: savedListShortId ? "directory-drop-target" : undefined,
        })}
      >
        {!hideIcon && <SidebarIcon src={item.icon} />}
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
        {showDetail && resolvedDetailLabel && (
          <span
            className={cn(
              "ml-auto shrink-0 font-medium transition-colors [transition-duration:120ms]",
              detailTextClasses,
              getSidebarDetailToneClassName(rowState)
            )}
          >
            {resolvedDetailLabel}
          </span>
        )}
        {onDelete && (
          <button
            type="button"
            aria-label={deleteLabel}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onDelete(item.id, e);
            }}
            className="ml-auto shrink-0 rounded-[4px] p-0.5 text-red/40 transition-all hover:text-red hover:bg-red/10 dark:text-red/50 dark:hover:text-red"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        )}
      </Link>
    );
  };

  const renderSavedListSection = (section: NavSection) => {
    return (
      <div className="space-y-1">
        {section.children.map((child) =>
          renderLeaf(child, {
            nested: true,
            nestedSavedListItem: true,
            hideIcon: true,
            showDetail: false,
          })
        )}
      </div>
    );
  };

  const renderExpandableLeafGroup = (item: NavLeaf) => {
    const children = item.children ?? [];
    const isItemActive = isActiveHref(item.href, pathname ?? "", searchParams);
    const hasActiveChild =
      children.some((child) => isActiveHref(child.href, pathname ?? "", searchParams)) ||
      isDescendantHref(item.href, pathname ?? "");
    const rowState = buildRowState(item.id, {
      isActive: isItemActive,
      hasActiveChild,
    });

    return (
      <div key={item.id} className="space-y-0.5 rounded-md">
        <div className="flex items-center gap-1">
          <button
            type="button"
            {...getSidebarRowDataAttributes(rowState)}
            {...getRowInteractionProps(item.id)}
            className={getSidebarRowClassName({
              state: rowState,
              className: "flex-1",
            })}
            onClick={() => {
              if (!expanded[item.id]) {
                setExpanded((prev) => ({ ...prev, [item.id]: true }));
                return;
              }
              router.push(item.href);
              closeMobile();
            }}
          >
            <SidebarIcon src={item.icon} />
            <span className="inline-flex min-w-0 flex-1 items-center gap-1.5">
              <span className="truncate">{item.label}</span>
            </span>
          </button>
          <button
            type="button"
            aria-label={expanded[item.id] ? "Collapse section" : "Expand section"}
            aria-expanded={expanded[item.id]}
            {...getSidebarRowDataAttributes(rowState)}
            {...getRowInteractionProps(item.id)}
            onClick={() =>
              setExpanded((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
            }
            className={cn(
              "rounded-[8px] p-1.5 transition-[background-color,color] [transition-duration:120ms] ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border",
              rowState.isActive || rowState.hasActiveChild
                ? "text-red"
                : rowState.isHovered
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground"
            )}
          >
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 transition-transform",
                expanded[item.id] ? "rotate-0" : "-rotate-90"
              )}
            />
          </button>
        </div>

        {expanded[item.id] ? (
          <div className="relative space-y-1 before:absolute before:bottom-1 before:left-[14px] before:top-1 before:w-px before:bg-border/70">
            {children.map((child) => renderLeaf(child, { nested: true }))}
          </div>
        ) : null}
      </div>
    );
  };

  const renderTopLevelLink = (item: NavLeaf) => {
    const active = isDirectLinkActive(item, pathname ?? "", searchParams, activeAgentSessionId);
    const rowState = buildRowState(item.id, { isActive: active });
    return (
      <Link
        key={item.id}
        href={item.href}
        onClick={closeMobile}
        aria-current={active ? "page" : undefined}
        {...getSidebarRowDataAttributes(rowState)}
        {...getRowInteractionProps(item.id)}
        className={getSidebarRowClassName({ state: rowState })}
      >
        <SidebarIcon src={item.icon} />
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
      </Link>
    );
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col font-sans">
      <ProductLogoPreload />
      <div className="flex h-[50px] items-center justify-between border-b border-black/[0.04] px-3 pb-2 pt-2.5 dark:border-white/[0.05] md:h-[42px] md:px-[10px] md:pb-[6px] md:pt-[8px]">
        <div className="flex min-w-0 items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex max-w-[208px] items-center gap-2 rounded-[10px] px-2.5 py-1.5 transition-colors hover:bg-black/[0.06] dark:hover:bg-white/[0.06] md:max-w-[200px] md:rounded-[8px] md:px-2 md:py-1"
                aria-label="Switch product"
              >
                <ProductLogo product={selectedProduct} className="max-w-[126px]" />
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-secondary-text" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              alignOffset={0}
              sideOffset={8}
              className="w-[206px] p-2"
            >
              {PRODUCT_OPTIONS.map((option) => (
                <DropdownMenuItem
                  key={option.key}
                  onClick={() => handleProductChange(option.key)}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-2 py-2 text-sm font-body",
                    selectedProduct === option.key ? "bg-secondary-bg" : "hover:bg-subtle-bg/70"
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <ProductLogo product={option.key} className="max-w-[124px]" />
                    <span className="sr-only">{option.label}</span>
                  </div>
                  {selectedProduct === option.key && (
                    <Check className="h-3.5 w-3.5 text-red" />
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <button
          type="button"
          onClick={(event) =>
            runSidebarCollapseAnimation("desktop", event.currentTarget)
          }
          className="hidden h-6 w-6 items-center justify-center rounded-full text-secondary-text transition-colors hover:bg-black/[0.06] dark:hover:bg-white/[0.06] md:inline-flex"
          aria-label="Collapse sidebar"
        >
          <Image
            src="/icons/dopamyn-sidebar-20.svg"
            alt=""
            aria-hidden="true"
            width={22}
            height={16}
            className="h-4 w-[22px] shrink-0 opacity-90"
          />
        </button>
        <button
          type="button"
          onClick={(event) =>
            runSidebarCollapseAnimation("mobile", event.currentTarget)
          }
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-black/8 bg-[var(--app-sidebar-surface-fill)] text-primary-text shadow-[0_10px_24px_rgba(15,23,42,0.08)] backdrop-blur-[16px] transition-colors dark:border-white/10 dark:shadow-[0_14px_28px_rgba(0,0,0,0.22)] md:hidden"
          aria-label="Close sidebar"
        >
          <Image
            src="/icons/dopamyn-sidebar-20.svg"
            alt=""
            aria-hidden="true"
            width={22}
            height={16}
            className="h-4 w-[22px] shrink-0 opacity-90"
          />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-2 md:px-[10px] md:py-[6px]">
        <div className="space-y-1.5 md:space-y-1">
          {activeDirectLinks.map((item) => renderTopLevelLink(item))}
          {resolvedSections.map((section) => {
            if (section.headingOnly) {
              return (
                <div
                  key={section.id}
                  className={cn(
                    "space-y-1.5 md:space-y-1",
                    !section.hideHeading && "pt-2 md:pt-1.5"
                  )}
                >
                  {!section.hideHeading && (
                    <div className="px-2 pb-2 pt-4 md:px-[8px] md:pb-[6px] md:pt-[14px]">
                      <p className="min-w-0 truncate text-[11.5px] font-medium leading-[14px] tracking-[0.01em] text-tertiary-text md:text-[11px]">
                        {section.label}
                      </p>
                    </div>
                  )}
                  <div className="space-y-1.5 md:space-y-1">
                    {section.children.map((child) =>
                      child.children?.length ? renderExpandableLeafGroup(child) : renderLeaf(child)
                    )}
                  </div>
                </div>
              );
            }

            const isAgentsActiveSessionsSection =
              section.id === "agents-active-sessions";
            const agentsSectionContextActive =
              isAgentsActiveSessionsSection &&
              Boolean(activeAgentSessionId);
            const isSectionActive = isAgentsActiveSessionsSection
              ? false
              : section.href
                ? isActiveHref(section.href, pathname ?? "", searchParams)
                : false;
            const hasActiveChild =
              section.children.some((child) => {
                if (child.id.startsWith("agent-session-")) {
                  return child.id === `agent-session-${activeAgentSessionId}`;
                }
                return child.href !== section.href &&
                  isActiveHref(child.href, pathname ?? "", searchParams);
              }) || isDescendantHref(section.href, pathname ?? "") || agentsSectionContextActive;
            const sectionRowState = buildRowState(section.id, {
              isActive: isSectionActive,
              hasActiveChild
            });

            return (
              <div key={section.id} className="space-y-1 md:space-y-0.5 rounded-md">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    {...getSidebarRowDataAttributes(sectionRowState)}
                    {...getRowInteractionProps(section.id)}
                    className={getSidebarRowClassName({
                      state: sectionRowState,
                      className: "flex-1",
                    })}
                    onClick={() => {
                      if (!expanded[section.id]) {
                        setExpanded((prev) => ({ ...prev, [section.id]: true }));
                        return;
                      }
                      if (section.href) {
                        router.push(section.href);
                      }
                      closeMobile();
                    }}
                  >
                    <SidebarIcon
                      src={section.icon ?? "/icons/dopamyn-sidebar-02.svg"}
                    />
                    <span className="inline-flex min-w-0 flex-1 items-center gap-1.5">
                      <span className="truncate">{section.label}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={expanded[section.id] ? "Collapse section" : "Expand section"}
                    aria-expanded={expanded[section.id]}
                    {...getSidebarRowDataAttributes(sectionRowState)}
                    {...getRowInteractionProps(section.id)}
                    onClick={() => setExpanded((prev) => ({ ...prev, [section.id]: !prev[section.id] }))}
                    className={cn(
                      "rounded-[10px] p-2 transition-[background-color,color] [transition-duration:120ms] ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border md:rounded-[8px] md:p-1.5",
                      sectionRowState.isActive || sectionRowState.hasActiveChild
                        ? "text-red"
                        : sectionRowState.isHovered
                          ? "bg-muted text-foreground"
                          : "text-muted-foreground"
                    )}
                  >
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 transition-transform md:h-3.5 md:w-3.5",
                        expanded[section.id] ? "rotate-0" : "-rotate-90"
                      )}
                    />
                  </button>
                </div>

                {expanded[section.id] && (
                  <div className="relative space-y-1.5 before:absolute before:bottom-1 before:left-4 before:top-1 before:w-px before:bg-border/70 md:space-y-1 md:before:left-[14px]">
                    {section.id === "saved-by-you"
                      ? renderSavedListSection(section)
                      : section.children.map((child) =>
                        renderLeaf(child, {
                          nested: true,
                          nestedSavedListItem:
                            section.id === "studio-drafts" ||
                            section.id === "studio-strategies" ||
                            section.id === "common-followers" ||
                            section.id === "profile-reports",
                          hideIcon:
                            section.id === "common-followers" ||
                            section.id === "agents-active-sessions",
                          onDelete:
                            section.id === "common-followers" && !child.disabled
                              ? (id, e) => {
                                e.stopPropagation();
                                const shortId = id.replace("cf-list-", "");
                                setDeletingWatchlist({
                                  short_id: shortId,
                                  watchlist_name: child.label,
                                });
                              }
                              : section.id === "agents-active-sessions" &&
                                  !child.disabled &&
                                  child.id !== "agent-session-empty"
                                ? (id) => {
                                  handleDeleteAgentSession(
                                    id.replace("agent-session-", "")
                                  );
                                }
                              : section.id === "studio-drafts" && !child.disabled && child.id !== "studio-draft-fallback"
                                ? handleDeleteDraft
                                : undefined,
                          deleteLabel:
                            section.id === "agents-active-sessions"
                              ? "Delete session"
                              : section.id === "studio-drafts"
                                ? "Delete draft"
                                : "Delete item",
                        })
                      )}
                  </div>
                )}

                {(() => {
                  const pinnedPreviewChildren = getPinnedSavedListChildren(
                    section.children,
                    pinnedSavedListIdSet
                  );
                  const shouldShowPreview = shouldShowPinnedSavedListPreview({
                    sectionId: section.id,
                    isExpanded: Boolean(expanded[section.id]),
                    pinnedCount: pinnedPreviewChildren.length,
                  });

                  if (!shouldShowPreview) return null;

                  const showAllRowId = `${section.id}-show-all-lists`;
                  const showAllRowState = buildRowState(showAllRowId);

                  return (
                    <div className="relative space-y-1 pt-0.5 before:absolute before:bottom-1 before:left-[14px] before:top-1 before:w-px before:bg-border/70">
                      {pinnedPreviewChildren.map((child) =>
                        renderLeaf(child, {
                          nested: true,
                          nestedSavedListItem: true,
                          hideIcon: true,
                          showDetail: false,
                        })
                      )}
                      <button
                        type="button"
                        aria-label="Show all saved lists"
                        {...getSidebarRowDataAttributes(showAllRowState)}
                        {...getRowInteractionProps(showAllRowId)}
                        onClick={() =>
                          setExpanded((prev) => ({ ...prev, [section.id]: true }))
                        }
                        className={getSidebarRowClassName({
                          state: showAllRowState,
                          nested: true,
                          compact: true,
                          className: "justify-start text-[12px] text-secondary-text",
                        })}
                      >
                        <span className="min-w-0 truncate">
                          {formatShowAllListsLabel(totalSavedListsCount)}
                        </span>
                      </button>
                    </div>
                  );
                })()}
              </div>
            );
          })}
        </div>
      </nav>
    </div>
  );

  return (
    <>
      <AnimatePresence>
        {openingAnimation ? (
          <motion.div
            key={`${openingAnimation.mode}-${openingAnimation.phase}-${openingAnimation.fromRect.left}-${openingAnimation.fromRect.top}`}
            className={cn(
              "pointer-events-none fixed z-[90] overflow-visible [box-shadow:var(--app-sidebar-desk-shadow)]",
              openingAnimation.mode === "mobile"
                ? ""
                : "rounded-[24px]"
            )}
            initial={{
              top: openingAnimation.fromRect.top,
              left: openingAnimation.fromRect.left,
              width: openingAnimation.fromRect.width,
              height: openingAnimation.fromRect.height,
              borderRadius:
                openingAnimation.mode === "mobile"
                  ? openingAnimation.phase === "opening"
                    ? Math.max(
                        Math.min(
                          openingAnimation.fromRect.width,
                          openingAnimation.fromRect.height
                        ) / 2,
                        20
                      )
                    : 0
                  : openingAnimation.phase === "opening"
                    ? Math.max(
                        Math.min(
                          openingAnimation.fromRect.width,
                          openingAnimation.fromRect.height
                        ) / 2,
                        20
                      )
                    : 24,
              opacity: 1,
            }}
            animate={{
              top: openingAnimation.toRect.top,
              left: openingAnimation.toRect.left,
              width: openingAnimation.toRect.width,
              height: openingAnimation.toRect.height,
              borderRadius:
                openingAnimation.mode === "mobile"
                  ? openingAnimation.phase === "opening"
                    ? 0
                    : Math.max(
                        Math.min(
                          openingAnimation.toRect.width,
                          openingAnimation.toRect.height
                        ) / 2,
                        20
                      )
                  : openingAnimation.phase === "opening"
                    ? 24
                    : Math.max(
                        Math.min(
                          openingAnimation.toRect.width,
                          openingAnimation.toRect.height
                        ) / 2,
                        20
                      ),
              opacity: 1,
            }}
            exit={{ opacity: 0 }}
            transition={{
              duration: 0.32,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <div
              className="absolute inset-0 border border-black/[0.08] bg-[var(--app-sidebar-surface-fill)] backdrop-blur-[24px] dark:border-white/[0.10]"
              style={{ borderRadius: "inherit" }}
              aria-hidden="true"
            />
          </motion.div>
        ) : null}
      </AnimatePresence>

      {!isCollapsed && (
        <aside
          className={cn(
            "relative z-[35] hidden overflow-visible md:flex md:w-[256px] md:shrink-0 md:pb-5 md:pl-4 md:pr-0 md:pt-4 transition-opacity duration-200",
            isDesktopAnimating && "pointer-events-none opacity-0"
          )}
        >
          <div
            ref={desktopSidebarPanelRef}
            className="relative h-[calc(100vh-36px)] w-[240px] overflow-visible rounded-[24px] [box-shadow:var(--app-sidebar-desk-shadow)]"
          >
            <div className="absolute inset-0 flex min-h-0 flex-col overflow-hidden rounded-[24px] border border-black/[0.06] bg-[var(--app-sidebar-surface-fill)] backdrop-blur-[16px] dark:border-white/[0.08]">
              {renderSidebarContent()}
            </div>
          </div>
        </aside>
      )}

      <div
        className={cn(
          "fixed inset-0 z-[55] bg-black/45 backdrop-blur-[3px] transition-opacity md:hidden",
          isMobileSidebarOpen
            ? isMobileAnimatingClose
              ? "opacity-0"
              : "opacity-100"
            : "pointer-events-none opacity-0"
        )}
        onClick={closeMobile}
      />

      <aside
        ref={(node) => {
          mobileSidebarPanelRef.current = node;
        }}
        className={cn(
          "fixed inset-0 z-[60] overflow-hidden rounded-none border-0 bg-transparent transition-[transform,opacity] duration-200 ease-out md:hidden",
          isMobileSidebarOpen
            ? isMobileAnimating
              ? "translate-x-0 opacity-0"
              : "translate-x-0 opacity-100"
            : "pointer-events-none -translate-x-[calc(100%+32px)] opacity-0"
        )}
      >
        <div className="absolute inset-0 flex min-h-0 flex-col bg-[var(--app-sidebar-surface-fill)] backdrop-blur-[24px]">
          {renderSidebarContent()}
        </div>
      </aside>

      {savedListContextMenu && (
        <ListContextMenu
          listId={savedListContextMenu.audience.short_id}
          listName={savedListContextMenu.audience.audience_name}
          isPinned={pinnedSavedListIdSet.has(savedListContextMenu.audience.short_id)}
          open={savedListContextMenu !== null}
          position={{ x: savedListContextMenu.x, y: savedListContextMenu.y }}
          onOpenChange={(open) => {
            if (!open) closeSavedListContextMenu();
          }}
          onOpenList={() => handleOpenSavedList(savedListContextMenu.audience.short_id)}
          onCreateCampaign={() => {
            closeSavedListContextMenu();
            void handleCreateCampaignForSavedList(savedListContextMenu.audience);
          }}
          onTogglePin={() => {
            closeSavedListContextMenu();
            if (pinnedSavedListIdSet.has(savedListContextMenu.audience.short_id)) {
              handleUnpinSavedList(savedListContextMenu.audience);
              return;
            }

            handlePinSavedList(savedListContextMenu.audience);
          }}
          onDuplicate={() => {
            closeSavedListContextMenu();
            void handleDuplicateSavedList(savedListContextMenu.audience);
          }}
          onDelete={() => {
            setSavedListPendingDelete(savedListContextMenu.audience);
            closeSavedListContextMenu();
          }}
        />
      )}

      <AlertDialog
        open={savedListPendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setSavedListPendingDelete(null);
        }}
      >
        <AlertDialogContent className="border-neutral-border bg-primary-card">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-primary-text">
              Delete this list?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-secondary-text">
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setSavedListPendingDelete(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                void handleConfirmSavedListDelete();
              }}
              className="bg-red hover:bg-red/90"
              disabled={deleteAudience.isPending}
            >
              {deleteAudience.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <NewListTypeDialog
        open={showNewListTypeDialog}
        onOpenChange={setShowNewListTypeDialog}
        onSelectStatic={handleSelectSidebarStaticList}
        onSelectDynamic={handleSelectSidebarDynamicList}
      />

      <NewStaticListDialog
        open={showNewStaticListDialog}
        onOpenChange={setShowNewStaticListDialog}
        onSuccess={() => {
          toast({
            title: "List created",
            description: "Your static list has been created successfully.",
          });
        }}
      />

      <NewDynamicListDialog
        open={showNewDynamicListDialog}
        onOpenChange={setShowNewDynamicListDialog}
        nameOnlyMode
        onSuccess={() => {
          toast({
            title: "List created",
            description: "Your dynamic list has been created successfully.",
          });
        }}
      />

      <AlertDialog
        open={deletingWatchlist !== null}
        onOpenChange={(open) => !open && setDeletingWatchlist(null)}
      >
        <AlertDialogContent className="bg-primary-card border-neutral-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-primary-text">
              Delete List
            </AlertDialogTitle>
            <AlertDialogDescription className="text-secondary-text">
              Are you sure you want to delete &quot;{deletingWatchlist?.watchlist_name}&quot;?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingWatchlist(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeleteWatchlist}
              className="bg-red hover:bg-red/90"
              disabled={deleteWatchlist.isPending}
            >
              {deleteWatchlist.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
