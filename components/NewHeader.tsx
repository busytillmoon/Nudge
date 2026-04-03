/**
 * NewHeader Component
 *
 * A reusable header component that spans the width after the sidebar.
 * Features:
 * - Fixed positioning at the top (starts after sidebar width)
 * - Customizable left side content via HeaderContext
 * - Right side: Authentication UI and Telegram link (same across all pages)
 *
 * Usage:
 * Import and use the `useHeader` hook in any component to customize the left side:
 *
 * ```tsx
 * import { useHeader } from "@/contexts/HeaderContext";
 *
 * function MyPage() {
 *   const { setHeaderContent } = useHeader();
 *
 *   useEffect(() => {
 *     setHeaderContent(
 *       <div className="flex items-center gap-4">
 *         <h1>My Page Title</h1>
 *         <button>Action Button</button>
 *       </div>
 *     );
 *
 *     return () => setHeaderContent(null); // Cleanup
 *   }, [setHeaderContent]);
 * }
 * ```
 */

"use client";

import { UpdateWalletDialog } from "@/components/update-wallet-dialog";
import {
  PwaInstallBanner,
  PwaInstallDialog,
} from "@/components/pwa-install-dialog";
import { MobileSidebarTriggerButton, MobileTopBar } from "@/components/MobileTopBar";
import { useHeader } from "@/contexts/HeaderContext";
import { useWalletDialog } from "@/contexts/WalletDialogContext";
import dynamic from "next/dynamic";
import AgentChatEntry from "@/features/agent/components/AgentChatEntry";

const MainNavNotification = dynamic(
  () =>
    import("@/features/notification/components/main-nav-notification").then(
      (m) => ({ default: m.MainNavNotification }),
    ),
  { ssr: false, loading: () => null },
);
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import {
  dispatchSidebarOpenFromTrigger,
  readSidebarCollapsed,
  SIDEBAR_COLLAPSE_CHANGE_EVENT,
} from "@/lib/sidebar-state";
import { cn } from "@/lib/utils";
import { TgIcon } from "@/public/icons/TgIcon";
import { XIcon } from "@/public/icons/XIcon";
import {
  ChevronLeft,
  ChevronRight,
} from "@/components/icons";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useMemo, useState } from "react";
import HeaderProfilePopover from "./HeaderProfilePopover";
import WalletIcon from "./icons/wallet-icon";
import { Button } from "./ui/button";
import { Popover, PopoverTrigger } from "./ui/popover";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "./ui/breadcrumb";
import {
  BreadcrumbDropdown,
  type BreadcrumbDropdownOption,
} from "./breadcrumb-dropdown";

type BreadcrumbNode = {
  label: string;
  href?: string;
  children?: BreadcrumbNode[];
};

type NavigationHistoryState = {
  entries: string[];
  index: number;
};

type MobilePageBreadcrumbState = {
  title: string;
  iconSrc: string | null;
};

const NAVIGATION_HISTORY_STORAGE_KEY = "dopamyn-header-navigation-history";
const MAX_NAVIGATION_HISTORY_ENTRIES = 60;
const MOBILE_BREADCRUMB_FALLBACK_ICON_SRC = "/icons/globe.svg";
const EMPTY_NAVIGATION_HISTORY: NavigationHistoryState = {
  entries: [],
  index: -1,
};

const BREADCRUMB_TREE: BreadcrumbNode[] = [
  { label: "Agents", href: "/agents" },
  {
    label: "Onboarding lab",
    children: [{ label: "Test flow", href: "/onboarding-lab" }],
  },
  {
    label: "Profile reports",
    children: [
      { label: "Community Quality", href: "/data-room/community" },
      { label: "ICP Coverage", href: "/data-room/target-users" },
      { label: "Target token buyers", href: "/data-room/target-token-buyers" },
      {
        label: "Competitors",
        children: [
          { label: "Competitive Gaps", href: "/competitors/performance" },
          { label: "Audience", href: "/competitors/audience" },
        ],
      },
      { label: "Engagement", href: "/data-room/engagement" },
      { label: "Content", href: "/data-room/content" },
    ],
  },
  { label: "Event calendar", href: "/research/event-calendar" },
  {
    label: "Web3 Directory",
    href: "/directory",
    children: [
      { label: "All people", href: "/directory/all" },
      {
        label: "Employees of Web3 companies",
        href: "/directory/companies",
      },
    ],
  },
  {
    label: "Web3 Events",
    href: "/events",
  },
  {
    label: "Audience lists",
    children: [
      {
        label: "Create new list",
        href: "/audience-lists/templates?action=new-list",
      },
      { label: "Saved", href: "/saved-by-you" },
    ],
  },
  {
    label: "Strategies",
    children: [
      { label: "New strategy", href: "/studio/workflows/new" },
      { label: "Drafts", href: "/studio/workflows?view=drafts" },
      { label: "Hosted by you", href: "/studio/workflows?view=hosted" },
    ],
  },
  {
    label: "Contacts",
    children: [
      { label: "Ongoing", href: "/contacts/ongoing" },
      { label: "Waiting", href: "/contacts/waiting" },
      { label: "Archive", href: "/contacts/archive" },
    ],
  },
  {
    label: "GTM",
    children: [
      { label: "My calendar", href: "/gtm/calendar" },
      {
        label: "Outreach",
        href: "/gtm/outreach",
        children: [
          { label: "VCs / Funding", href: "/gtm/outreach/vcs-funding" },
          { label: "My Network", href: "/gtm/outreach/my-network" },
          { label: "People", href: "/gtm/outreach/people" },
          { label: "Customers", href: "/gtm/outreach/customers" },
        ],
      },
    ],
  },
  {
    label: "Studio",
    children: [
      {
        label: "Campaigns",
        href: "/studio/campaigns",
        children: [
          { label: "Create", href: "/studio/campaigns/strategies" },
          { label: "My Campaigns", href: "/studio/campaigns/my-campaigns" },
        ],
      },
      { label: "Brands", href: "/studio/brands" },
      { label: "Creators", href: "/studio/creators" },
    ],
  },
  {
    label: "Saved by You",
    href: "/saved-by-you",
  },
  { label: "Communities", href: "/communities" },
  { label: "Projects", href: "/projects" },
  { label: "Profile DNA", href: "/profile-dna" },
  { label: "My Earnings", href: "/my-earnings" },
  { label: "My Jobs", href: "/my-jobs" },
  { label: "Inactive KOLs", href: "/inactive-kols" },
];

/** Path segments to omit from breadcrumbs (e.g. "Research" parent) */
const SKIP_BREADCRUMB_SEGMENTS = new Set(["research", "strategise"]);

/** Maps path segments to display labels for dynamic routes */
const SEGMENT_LABELS: Record<string, string> = {
  campaigns: "Campaigns",
  create: "Create",
  "my-campaigns": "My Campaigns",
  "saved-by-you": "Saved by You",
  studio: "Studio",
  creators: "Creators",
  brands: "Brands",
  relationships: "Relationships",
  crm: "Web3 Directory",
  directory: "Web3 Directory",
  communities: "Communities",
  projects: "Projects",
  tasks: "Tasks",
  "data-room": "Profile reports",
  community: "Community Quality",
  "target-users": "ICP Coverage",
  "target-token-buyers": "Target token buyers",
  "follower-analytics": "Community Quality",
  engagement: "Engagement",
  content: "Content",
  competitors: "Competitors",
  performance: "Competitive Gaps",
  audience: "Audience",
  "common-fans": "Common Fans",
  gtm: "GTM",
  calendar: "My calendar",
  outreach: "Outreach",
  "vcs-funding": "VCs / Funding",
  people: "People",
  customers: "Customers",
  "add-wallets": "Add Wallets",
  "profile-dna": "Profile DNA",
  "profile-summary": "Profile DNA",
  "my-profile": "My Profile",
  "my-earnings": "My Earnings",
  "my-jobs": "My Jobs",
  "inactive-kols": "Inactive KOLs",
  traders: "Traders",
  "web3-directory": "Directory",
  "my-network": "My Network",
  "event-calendar": "Event calendar",
  events: "Web3 Events",
  new: "New",
  agents: "Agents",
  "for-you": "For you",
  "onboarding-lab": "Onboarding lab",
  "profile-reports": "Profile reports",
  "audience-lists": "Audience lists",
  templates: "Templates",
  contacts: "Contacts",
  ongoing: "Ongoing",
  waiting: "Waiting",
  archive: "Archive",
  workflows: "Strategies",
};

function findBreadcrumbsForPath(pathname: string): BreadcrumbNode[] {
  const matchNode = (
    node: BreadcrumbNode,
    currentPath: BreadcrumbNode[],
  ): BreadcrumbNode[] | null => {
    const pathSoFar = [...currentPath, node];
    // Check children first for more specific match (e.g. Create before Campaigns)
    if (node.children) {
      for (const child of node.children) {
        const result = matchNode(child, pathSoFar);
        if (result) return result;
      }
    }
    if (
      node.href &&
      (pathname === node.href || pathname.startsWith(`${node.href}/`))
    ) {
      return pathSoFar;
    }
    return null;
  };

  for (const root of BREADCRUMB_TREE) {
    const result = matchNode(root, []);
    if (result) return result;
  }

  return [];
}

/** Build breadcrumbs from path segments for dynamic routes (e.g. /studio/campaigns/abc123, /saved-by-you/xyz) */
function buildBreadcrumbsFromPath(pathname: string): BreadcrumbNode[] {
  if (!pathname || pathname === "/") return [];

  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return [];

  const crumbs: BreadcrumbNode[] = [];
  let href = "";

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    href += `/${seg}`;
    const prevSeg = segments[i - 1];

    if (SKIP_BREADCRUMB_SEGMENTS.has(seg)) continue;

    // Known static segment - use mapped label
    if (SEGMENT_LABELS[seg]) {
      crumbs.push({
        label: SEGMENT_LABELS[seg],
        href: i < segments.length - 1 ? href : undefined,
      });
      continue;
    }

    // Dynamic segment (ID, handle, etc.) - check if parent is a known route that has dynamic children
    const dynamicLabel = getDynamicSegmentLabel(prevSeg);
    if (dynamicLabel) {
      crumbs.push({
        label: dynamicLabel,
        href: i < segments.length - 1 ? href : undefined,
      });
    } else {
      crumbs.push({
        label: formatSegmentAsLabel(seg),
        href: i < segments.length - 1 ? href : undefined,
      });
    }
  }

  return crumbs;
}

function getDynamicSegmentLabel(
  prevSegment: string | undefined,
): string | null {
  const parentLabels: Record<string, string> = {
    campaigns: "Campaign",
    "my-campaigns": "Campaign",
    "saved-by-you": "Audience",
    creators: "Creator",
    brands: "Brand",
    communities: "Community",
    projects: "Project",
    claim: "Claim",
    "inactive-kols": "Profile",
    winnerId: "Winner",
  };
  return parentLabels[prevSegment ?? ""] ?? null;
}

function formatSegmentAsLabel(seg: string): string {
  return seg
    .split(/[-_]/)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase())
    .join(" ");
}

function sanitizeNavigationHistoryState(
  value: unknown,
): NavigationHistoryState {
  if (!value || typeof value !== "object") {
    return EMPTY_NAVIGATION_HISTORY;
  }

  const candidate = value as {
    entries?: unknown;
    index?: unknown;
  };

  const entries = Array.isArray(candidate.entries)
    ? candidate.entries.filter(
        (entry): entry is string =>
          typeof entry === "string" && entry.length > 0,
      )
    : [];

  if (entries.length === 0) {
    return EMPTY_NAVIGATION_HISTORY;
  }

  const requestedIndex =
    typeof candidate.index === "number" && Number.isFinite(candidate.index)
      ? Math.trunc(candidate.index)
      : entries.length - 1;

  return {
    entries,
    index: Math.min(Math.max(requestedIndex, 0), entries.length - 1),
  };
}

function readNavigationHistoryState(): NavigationHistoryState {
  if (typeof window === "undefined") {
    return EMPTY_NAVIGATION_HISTORY;
  }

  try {
    const stored = window.sessionStorage.getItem(
      NAVIGATION_HISTORY_STORAGE_KEY,
    );
    if (!stored) {
      return EMPTY_NAVIGATION_HISTORY;
    }
    return sanitizeNavigationHistoryState(JSON.parse(stored));
  } catch {
    return EMPTY_NAVIGATION_HISTORY;
  }
}

function writeNavigationHistoryState(state: NavigationHistoryState) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.setItem(
      NAVIGATION_HISTORY_STORAGE_KEY,
      JSON.stringify(state),
    );
  } catch {
    // Ignore storage failures and keep the control functional for this session.
  }
}

function syncNavigationHistoryState(
  currentRoute: string,
): NavigationHistoryState {
  const previous = readNavigationHistoryState();

  if (previous.entries.length === 0) {
    const initialState = { entries: [currentRoute], index: 0 };
    writeNavigationHistoryState(initialState);
    return initialState;
  }

  const currentEntry = previous.entries[previous.index];
  if (currentEntry === currentRoute) {
    return previous;
  }

  if (
    previous.index > 0 &&
    previous.entries[previous.index - 1] === currentRoute
  ) {
    const nextState = { ...previous, index: previous.index - 1 };
    writeNavigationHistoryState(nextState);
    return nextState;
  }

  if (
    previous.index < previous.entries.length - 1 &&
    previous.entries[previous.index + 1] === currentRoute
  ) {
    const nextState = { ...previous, index: previous.index + 1 };
    writeNavigationHistoryState(nextState);
    return nextState;
  }

  const truncatedEntries = previous.entries.slice(0, previous.index + 1);
  const nextEntries = [...truncatedEntries, currentRoute].slice(
    -MAX_NAVIGATION_HISTORY_ENTRIES,
  );
  const nextState = {
    entries: nextEntries,
    index: nextEntries.length - 1,
  };

  writeNavigationHistoryState(nextState);
  return nextState;
}

export default function NewHeader() {
  const [isPwaOpen, setIsPwaOpen] = useState(false);
  const [isDesktopSidebarCollapsed, setIsDesktopSidebarCollapsed] =
    useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [mobilePageBreadcrumb, setMobilePageBreadcrumb] =
    useState<MobilePageBreadcrumbState | null>(null);
  const [showMobilePageBreadcrumb, setShowMobilePageBreadcrumb] = useState(false);
  const [navigationHistory, setNavigationHistory] =
    useState<NavigationHistoryState>(EMPTY_NAVIGATION_HISTORY);
  const { headerContent, breadcrumbLabelOverride, breadcrumbOverride } =
    useHeader();
  const { isWalletDialogOpen, openWalletDialog, closeWalletDialog } =
    useWalletDialog();
  const router = useRouter();
  const { isAuthenticated, isLoading, login, isProcessing } =
    useTwitterDatabaseSync();

  useEffect(() => {
    setIsDesktopSidebarCollapsed(readSidebarCollapsed(false));

    const onSidebarCollapseChange = (event: Event) => {
      const customEvent = event as CustomEvent<{ collapsed?: boolean }>;
      if (typeof customEvent.detail?.collapsed === "boolean") {
        setIsDesktopSidebarCollapsed(customEvent.detail.collapsed);
      }
    };

    window.addEventListener(
      SIDEBAR_COLLAPSE_CHANGE_EVENT,
      onSidebarCollapseChange as EventListener,
    );

    return () => {
      window.removeEventListener(
        SIDEBAR_COLLAPSE_CHANGE_EVENT,
        onSidebarCollapseChange as EventListener,
      );
    };
  }, []);

  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchParamsString = searchParams?.toString() ?? "";
  const currentRoute = useMemo(() => {
    const normalizedPathname = pathname || "/";
    return searchParamsString
      ? `${normalizedPathname}?${searchParamsString}`
      : normalizedPathname;
  }, [pathname, searchParamsString]);
  const isLandingRoute = pathname === "/";
  const isSidebarHiddenRoute =
    isLandingRoute ||
    pathname === "/add-wallets" ||
    pathname.startsWith("/onboarding");
  const treeBreadcrumbs = pathname ? findBreadcrumbsForPath(pathname) : [];
  const lastTreeHref = treeBreadcrumbs[treeBreadcrumbs.length - 1]?.href;
  const isExactTreeMatch =
    treeBreadcrumbs.length > 0 && pathname === lastTreeHref;
  const computedBreadcrumbs =
    pathname && pathname !== "/"
      ? isExactTreeMatch
        ? treeBreadcrumbs
        : buildBreadcrumbsFromPath(pathname)
      : [];
  const baseBreadcrumbs =
    breadcrumbOverride != null && breadcrumbOverride.length > 0
      ? breadcrumbOverride
      : computedBreadcrumbs;
  const breadcrumbs = useMemo(() => {
    const next = [...baseBreadcrumbs];
    if (pathname === "/directory") {
      const view = (searchParams?.get("view") ?? "").toLowerCase();
      const directoryViewLabelMap: Record<string, string> = {
        projects: "Projects",
        creators: "Creators",
        events: "Events",
      };
      const viewLabel = directoryViewLabelMap[view];
      if (
        viewLabel &&
        next.length > 0 &&
        next[next.length - 1]?.label === "Web3 Directory"
      ) {
        next.push({ label: viewLabel });
      }
    }
    return next;
  }, [baseBreadcrumbs, pathname, searchParams]);
  const shouldShowBreadcrumbs = false;
  const canGoBack = navigationHistory.index > 0;
  const canGoForward =
    navigationHistory.index > -1 &&
    navigationHistory.index < navigationHistory.entries.length - 1;

  const handleExpandSidebar = (event: React.MouseEvent<HTMLButtonElement>) => {
    dispatchSidebarOpenFromTrigger("desktop", event.currentTarget);
  };

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const nextState = syncNavigationHistoryState(currentRoute);
    setNavigationHistory(nextState);

    const handlePopState = () => {
      setNavigationHistory(readNavigationHistoryState());
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [currentRoute]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const mediaQuery = window.matchMedia("(max-width: 767px)");
    const syncViewport = () => {
      setIsMobileViewport(mediaQuery.matches);
    };

    syncViewport();

    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", syncViewport);
      return () => {
        mediaQuery.removeEventListener("change", syncViewport);
      };
    }

    mediaQuery.addListener(syncViewport);
    return () => {
      mediaQuery.removeListener(syncViewport);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    if (!isMobileViewport || isLandingRoute || isSidebarHiddenRoute) {
      setShowMobilePageBreadcrumb(false);
      setMobilePageBreadcrumb(null);
      return;
    }

    const scrollRoot = document.querySelector("main");
    const getPageHeader = () =>
      (scrollRoot?.querySelector(".page-header") as HTMLElement | null) ??
      (document.querySelector(".page-header") as HTMLElement | null);

    const updateState = () => {
      const pageHeader = getPageHeader();
      if (!pageHeader) {
        setShowMobilePageBreadcrumb(false);
        setMobilePageBreadcrumb(null);
        return;
      }

      const titleNode = pageHeader.querySelector(".page-header-title");
      const title = titleNode?.textContent?.trim() ?? "";
      const iconNode = pageHeader.querySelector(
        "[data-page-header-icon-chip='true']",
      ) as HTMLElement | null;
      const iconSrc =
        iconNode?.getAttribute("data-icon-src") ??
        MOBILE_BREADCRUMB_FALLBACK_ICON_SRC;
      setMobilePageBreadcrumb(title ? { title, iconSrc } : null);

      const headerRect = pageHeader.getBoundingClientRect();
      const rootTop = scrollRoot
        ? scrollRoot.getBoundingClientRect().top
        : 0;
      const hasScrolledPastPageHeader = headerRect.bottom <= rootTop + 4;
      setShowMobilePageBreadcrumb(hasScrolledPastPageHeader && Boolean(title));
    };

    updateState();
    const delayedSync = window.setTimeout(updateState, 300);

    const scrollTarget: EventTarget = scrollRoot ?? window;
    scrollTarget.addEventListener("scroll", updateState, { passive: true });
    window.addEventListener("resize", updateState);

    return () => {
      window.clearTimeout(delayedSync);
      scrollTarget.removeEventListener("scroll", updateState as EventListener);
      window.removeEventListener("resize", updateState);
    };
  }, [currentRoute, isLandingRoute, isMobileViewport, isSidebarHiddenRoute]);

  const handleBackNavigation = () => {
    if (canGoBack) {
      router.back();
    }
  };

  const handleForwardNavigation = () => {
    if (canGoForward) {
      router.forward();
    }
  };

  const mobileHeaderRightContent = isLandingRoute ? null : isLoading ? (
    <div className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-black/8 bg-[color-mix(in_srgb,var(--primary-bg)_72%,white_28%)] shadow-[0_10px_24px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-[color-mix(in_srgb,var(--primary-bg)_88%,white_10%)] dark:shadow-[0_14px_28px_rgba(0,0,0,0.22)]">
      <div className="h-8 w-8 rounded-full bg-dark-secondary animate-pulse" />
    </div>
  ) : !isAuthenticated ? (
    <Button
      size="sm"
      onClick={login}
      disabled={isProcessing}
      className="h-11 rounded-full px-4"
    >
      {isProcessing ? "Connecting..." : "Login"}
    </Button>
  ) : (
    <HeaderProfilePopover
      triggerClassName="inline-flex items-center justify-center rounded-full shadow-[0_10px_24px_rgba(15,23,42,0.12)] dark:shadow-[0_14px_28px_rgba(0,0,0,0.22)]"
      triggerSize={40}
      sideOffset={8}
    />
  );

  const mobileHeaderLeftContent =
    !isSidebarHiddenRoute ? (
      <div className="flex min-w-0 items-center gap-2">
        <MobileSidebarTriggerButton />
        {showMobilePageBreadcrumb && mobilePageBreadcrumb ? (
          <div className="inline-flex min-w-0 items-center gap-2">
            {mobilePageBreadcrumb.iconSrc ? (
              <span
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#0b65c2]/10 text-[#0b65c2]"
                aria-hidden="true"
              >
                <span
                  className="h-3.5 w-3.5 bg-current"
                  style={{
                    maskImage: `url(${mobilePageBreadcrumb.iconSrc})`,
                    WebkitMaskImage: `url(${mobilePageBreadcrumb.iconSrc})`,
                    maskRepeat: "no-repeat",
                    WebkitMaskRepeat: "no-repeat",
                    maskPosition: "center",
                    WebkitMaskPosition: "center",
                    maskSize: "14px 14px",
                    WebkitMaskSize: "14px 14px",
                  }}
                />
              </span>
            ) : null}
            <span
              className="truncate text-sm font-medium leading-none text-primary-text"
              title={mobilePageBreadcrumb.title}
            >
              {mobilePageBreadcrumb.title}
            </span>
          </div>
        ) : null}
      </div>
    ) : null;

  // Hide header on quest details pages (/studio/campaigns/[questId])
  // if (pathname?.startsWith("/studio/campaigns/") && pathname !== "/studio/campaigns") {
  //   return null;
  // }

  return (
    <>
      <header
        data-testid="app-shell-header"
        className={cn(
          "sticky top-0 z-50 overflow-visible transition-[height] duration-300 ease-out",
          isPwaOpen ? "h-auto" : "h-app-header",
        )}
      >
        <PwaInstallDialog>
          <PwaInstallBanner
            onBannerVisible={() => setIsPwaOpen(true)}
            onBannerHidden={() => setIsPwaOpen(false)}
          />
        </PwaInstallDialog>

        <div
          className="app-topbar-glass w-full max-w-none px-0 pt-0 transition-[transform,opacity] duration-300 ease-out md:px-4 md:pt-2"
        >
          <div className="relative z-10">
          {!isLandingRoute ? (
            <MobileTopBar
              leftSlot={mobileHeaderLeftContent}
              rightSlot={mobileHeaderRightContent}
            />
          ) : null}

          <div className="hidden h-app-header items-center justify-between gap-4 rounded-full md:flex">
            <div className="flex min-w-0 items-center">
              <div className="flex min-w-0 items-center gap-3">
                {!isSidebarHiddenRoute && isDesktopSidebarCollapsed && (
                  <button
                    type="button"
                    onClick={handleExpandSidebar}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-subtle-border bg-secondary-bg text-secondary-text transition-colors hover:bg-tertiary-bg hover:text-primary-text"
                    aria-label="Expand sidebar"
                    title="Expand sidebar"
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
                )}
                {!isLandingRoute && (
                  <div className="topbar-control-surface topbar-nav-surface px-1.5">
                    <button
                      type="button"
                      onClick={handleBackNavigation}
                      disabled={!canGoBack}
                      className="topbar-icon-btn topbar-icon-btn--grouped disabled:pointer-events-none disabled:opacity-35"
                      aria-label="Go back"
                      title="Go back"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <div className="topbar-control-divider" />
                    <button
                      type="button"
                      onClick={handleForwardNavigation}
                      disabled={!canGoForward}
                      className="topbar-icon-btn topbar-icon-btn--grouped disabled:pointer-events-none disabled:opacity-35"
                      aria-label="Go forward"
                      title="Go forward"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
                {headerContent && (
                  <div className="flex items-center">{headerContent}</div>
                )}
                {shouldShowBreadcrumbs && breadcrumbs.length > 0 && (
                  <div className="flex items-center gap-2.5">
                    <Breadcrumb>
                      <BreadcrumbList className="text-xs text-tertiary-text">
                        {breadcrumbs.map((crumb, index) => {
                          const isLast = index === breadcrumbs.length - 1;
                          const nextCrumb = breadcrumbs[index + 1];
                          const crumbWithChildren = crumb as BreadcrumbNode;
                          const hasDropdown =
                            "children" in crumb &&
                            crumbWithChildren.children?.length &&
                            nextCrumb?.href &&
                            crumbWithChildren.children.some(
                              (c: BreadcrumbNode) =>
                                c.href && nextCrumb!.href === c.href,
                            );
                          const dropdownOptions: BreadcrumbDropdownOption[] =
                            "children" in crumb
                              ? (crumbWithChildren.children
                                  ?.filter(
                                    (
                                      c: BreadcrumbNode,
                                    ): c is BreadcrumbNode & { href: string } =>
                                      Boolean(c.href),
                                  )
                                  .map((c) => ({
                                    label: c.label,
                                    href: c.href,
                                  })) ?? [])
                              : [];

                          const label =
                            isLast &&
                            breadcrumbOverride == null &&
                            breadcrumbLabelOverride != null
                              ? breadcrumbLabelOverride
                              : crumb.label;

                          return (
                            <React.Fragment key={`${crumb.label}-${index}`}>
                              {index > 0 && <BreadcrumbSeparator />}
                              <BreadcrumbItem>
                                {hasDropdown && dropdownOptions.length > 0 ? (
                                  <BreadcrumbDropdown
                                    label={crumb.label}
                                    options={dropdownOptions}
                                    currentPathname={pathname ?? ""}
                                    className="text-xs"
                                  />
                                ) : isLast || !crumb.href ? (
                                  <BreadcrumbPage
                                    className={cn(
                                      "font-medium",
                                      isLast
                                        ? "text-primary-text"
                                        : "text-tertiary-text",
                                    )}
                                  >
                                    {label}
                                  </BreadcrumbPage>
                                ) : (
                                  <BreadcrumbLink asChild>
                                    <Link
                                      href={crumb.href}
                                      className="text-tertiary-text hover:text-primary-text"
                                    >
                                      {label}
                                    </Link>
                                  </BreadcrumbLink>
                                )}
                              </BreadcrumbItem>
                            </React.Fragment>
                          );
                        })}
                      </BreadcrumbList>
                    </Breadcrumb>
                  </div>
                )}
              </div>
            </div>

            <div className="ml-auto flex shrink-0 items-center gap-2">
              {!isLoading && isAuthenticated && <AgentChatEntry />}

              {!isLandingRoute && (
                <div className="topbar-control-surface inline-flex px-1.5">
                  <a
                    href="https://x.com/Dopamyn_fun"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="topbar-icon-btn topbar-icon-btn--grouped"
                  >
                    <XIcon width={16} height={16} />
                  </a>
                  <div className="topbar-control-divider" />
                  <a
                    href="https://t.co/NGldDE2RIn"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="topbar-icon-btn topbar-icon-btn--grouped"
                  >
                    <TgIcon width={16} height={16} />
                  </a>

                  {!isLoading && isAuthenticated && (
                    <>
                      <div className="topbar-control-divider" />
                      <MainNavNotification triggerClassName="topbar-icon-btn--grouped" />
                      <div className="topbar-control-divider" />
                      <WalletButton
                        open={isWalletDialogOpen}
                        onOpen={openWalletDialog}
                        onClose={closeWalletDialog}
                      />
                    </>
                  )}
                </div>
              )}

              {isLandingRoute ? null : isLoading ? (
                <div className="topbar-round-surface">
                  <div className="h-8 w-8 animate-pulse rounded-full bg-dark-secondary" />
                </div>
              ) : !isAuthenticated ? (
                <Button
                  size="sm"
                  onClick={login}
                  disabled={isProcessing}
                  className="flex items-center gap-2"
                >
                  {isProcessing ? (
                    "Connecting..."
                  ) : (
                    <>
                      Login with
                      <XIcon width={16} height={16} />
                    </>
                  )}
                </Button>
              ) : (
                <HeaderProfilePopover
                  triggerClassName="inline-flex items-center justify-center topbar-round-surface"
                  triggerSize={36}
                />
              )}
            </div>
          </div>
          </div>
        </div>
      </header>

    </>
  );
}

type WalletButtonProps = {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
};

function WalletButton({ open, onOpen, onClose }: WalletButtonProps) {
  return (
    <>
      <Link
        href="/add-wallets"
        className="topbar-icon-btn md:hidden "
        title="Manage Wallets"
      >
        <WalletIcon />
      </Link>

      <Popover
        open={open}
        onOpenChange={(nextOpen) => {
          if (nextOpen) {
            onOpen();
            return;
          }
          onClose();
        }}
      >
        <PopoverTrigger asChild>
          <button
            className="topbar-icon-btn relative hidden md:inline-flex topbar-icon-btn--grouped"
            title="Manage Wallets"
          >
            <WalletIcon />
          </button>
        </PopoverTrigger>

        <UpdateWalletDialog open={open} onClose={onClose} />
      </Popover>
    </>
  );
}
