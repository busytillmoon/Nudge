"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ChevronDown,
  Check,
  CircleUser,
  Menu,
  LogOut,
  ExternalLink,
} from "@/components/icons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTwitterAuth } from "@/lib/auth/context/auth-context";
import { useUser } from "@/lib/auth/context/user-context";
import { getAnonymousDisplayName, cn } from "@/lib/utils";
import { getBestProfileImageUrl } from "@/lib/profile-image";
import {
  readSidebarCollapsed,
  SIDEBAR_COLLAPSE_CHANGE_EVENT,
  SIDEBAR_PRODUCT_STORAGE_KEY,
  syncSidebarCollapsed,
} from "@/lib/sidebar-state";
import { useMobileSidebar } from "@/contexts/MobileSidebarContext";
import { useCompetitors } from "@/features/competitors/api";
import LogoFullIcon from "@/public/icons/LogoFullIcon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type NavLeaf = {
  id: string;
  label: string;
  href: string;
  icon: string;
  disabled?: boolean;
  disabledReason?: string;
};

type NavSection = {
  id: string;
  label: string;
  href: string;
  icon: string;
  children: NavLeaf[];
  defaultOpen?: boolean;
};

type ProductKey = "dopamyn" | "dopestudio" | "dopebox";

const DOPAMYN_DIRECT_LINKS: NavLeaf[] = [
  { id: "for-you", label: "For you", href: "/for-you", icon: "/icons/dopamyn-sidebar-01.svg" },
];

const DOPAMYN_SECTIONS: NavSection[] = [
  {
    id: "onboarding-lab",
    label: "Onboarding lab",
    href: "/onboarding-lab",
    icon: "/icons/dopamyn-sidebar-02.svg",
    defaultOpen: true,
    children: [
      {
        id: "onboarding-lab-flow",
        label: "Test flow",
        href: "/onboarding-lab",
        icon: "/icons/dopamyn-sidebar-18.svg",
      },
    ],
  },
  {
    id: "profile-reports",
    label: "Profile reports",
    href: "/profile-reports",
    icon: "/icons/dopamyn-sidebar-02.svg",
    defaultOpen: true,
    children: [
      {
        id: "profile-reports-community",
        label: "Community",
        href: "/data-room/community",
        icon: "/icons/dopamyn-sidebar-18.svg",
      },
      {
        id: "profile-reports-competitors",
        label: "Competitors",
        href: "/competitors/performance",
        icon: "/icons/dopamyn-sidebar-03.svg",
        disabled: true,
        disabledReason: "Add competitors in For You to unlock",
      },
    ],
  },
  {
    id: "web3-directory",
    label: "Web3 Directory",
    href: "/directory",
    icon: "/icons/dopamyn-sidebar-16.svg",
    defaultOpen: true,
    children: [
      {
        id: "web3-projects",
        label: "Projects",
        href: "/directory?view=projects",
        icon: "/icons/dopamyn-sidebar-15.svg",
      },
      {
        id: "web3-creators",
        label: "Creators",
        href: "/directory?view=creators",
        icon: "/icons/dopamyn-sidebar-14.svg",
      },
      {
        id: "web3-events",
        label: "Events",
        href: "/directory?view=events",
        icon: "/icons/dopamyn-sidebar-13.svg",
        disabled: true,
        disabledReason: "Events - coming soon",
      },
      {
        id: "web3-common-followers",
        label: "Common Followers",
        href: "/common-followers",
        icon: "/icons/dopamyn-sidebar-18.svg",
      },
    ],
  },
  {
    id: "audience-lists",
    label: "Audience lists",
    href: "/audience-lists/templates",
    icon: "/icons/dopamyn-sidebar-12.svg",
    defaultOpen: true,
    children: [
      {
        id: "audience-new-list",
        label: "Create new list",
        href: "/audience-lists/templates?action=new-list",
        icon: "/icons/dopamyn-sidebar-11.svg",
      },
      {
        id: "audience-saved",
        label: "Saved",
        href: "/saved-by-you",
        icon: "/icons/dopamyn-sidebar-10.svg",
      },
    ],
  },
  {
    id: "strategies",
    label: "Strategies",
    href: "/studio/workflows?view=hosted",
    icon: "/icons/dopamyn-sidebar-03.svg",
    defaultOpen: true,
    children: [
      {
        id: "strategy-new",
        label: "New strategy",
        href: "/studio/workflows/new",
        icon: "/icons/dopamyn-sidebar-08.svg",
      },
      {
        id: "strategy-drafts",
        label: "Drafts",
        href: "/studio/workflows?view=drafts",
        icon: "/icons/dopamyn-sidebar-07.svg",
      },
      {
        id: "strategy-hosted",
        label: "Hosted by you",
        href: "/studio/workflows?view=hosted",
        icon: "/icons/dopamyn-sidebar-06.svg",
      },
    ],
  },
  {
    id: "contacts",
    label: "Contacts",
    href: "/contacts/ongoing",
    icon: "/icons/dopamyn-sidebar-05.svg",
    defaultOpen: true,
    children: [
      {
        id: "contacts-ongoing",
        label: "Ongoing",
        href: "/contacts/ongoing",
        icon: "/icons/dopamyn-sidebar-04.svg",
      },
      {
        id: "contacts-waiting",
        label: "Waiting",
        href: "/contacts/waiting",
        icon: "/icons/dopamyn-sidebar-06.svg",
      },
      {
        id: "contacts-archive",
        label: "Archive",
        href: "/contacts/archive",
        icon: "/icons/dopamyn-sidebar-02.svg",
      },
    ],
  },
];

const STUDIO_DIRECT_LINKS: NavLeaf[] = [];

const STUDIO_SECTIONS: NavSection[] = [
  {
    id: "dopamyn-studio",
    label: "Dopamyn Studio",
    href: "/studio/campaigns/my-campaigns",
    icon: "/icons/dopamyn-sidebar-03.svg",
    defaultOpen: true,
    children: [
      {
        id: "studio-campaigns",
        label: "Campaigns",
        href: "/studio/campaigns/my-campaigns",
        icon: "/icons/dopamyn-sidebar-11.svg",
      },
      {
        id: "studio-brands",
        label: "Brands",
        href: "/studio/brands",
        icon: "/icons/dopamyn-sidebar-15.svg",
      },
      {
        id: "studio-creators",
        label: "Creators",
        href: "/studio/creators",
        icon: "/icons/dopamyn-sidebar-14.svg",
      },
    ],
  },
];

const DOPEBOX_DIRECT_LINKS: NavLeaf[] = DOPAMYN_DIRECT_LINKS;
const DOPEBOX_SECTIONS: NavSection[] = DOPAMYN_SECTIONS;

const PRODUCT_OPTIONS: Array<{ key: ProductKey; label: string }> = [
  { key: "dopamyn", label: "Dopamyn" },
  { key: "dopestudio", label: "DopeStudio" },
  { key: "dopebox", label: "Dopebox" },
];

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
    landingHref: "/for-you",
    directLinks: DOPAMYN_DIRECT_LINKS,
    sections: DOPAMYN_SECTIONS,
  },
  dopestudio: {
    switcherTitle: "Dopamyn Studio",
    landingHref: "/studio/campaigns/my-campaigns",
    directLinks: STUDIO_DIRECT_LINKS,
    sections: STUDIO_SECTIONS,
  },
  dopebox: {
    switcherTitle: "Dopebox",
    landingHref: "/for-you",
    directLinks: DOPEBOX_DIRECT_LINKS,
    sections: DOPEBOX_SECTIONS,
  },
};

function SidebarIcon({
  src,
  active = false,
}: {
  src: string;
  active?: boolean;
}) {
  return (
    <Image
      src={src}
      alt=""
      aria-hidden="true"
      width={16}
      height={16}
      className={cn("h-4 w-4 shrink-0 transition-opacity", active ? "opacity-100" : "opacity-85")}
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

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useUser();
  const { data: competitorsData } = useCompetitors();
  const hasCompetitors = (competitorsData?.competitors?.length ?? 0) > 0;
  const userAvatarUrl = getBestProfileImageUrl(user?.profile_image_url);
  const { isAuthenticated, logout } = useTwitterAuth();
  const { isOpen: isMobileSidebarOpen, setIsOpen: setMobileSidebarOpen } = useMobileSidebar();

  const [selectedProduct, setSelectedProduct] = useState<ProductKey>("dopamyn");
  const activeProductNav = PRODUCT_NAV[selectedProduct];
  const activeDirectLinks = activeProductNav.directLinks;
  const activeSections = activeProductNav.sections;
  const resolvedSections = useMemo(
    () =>
      activeSections.map((section) => {
        if (section.id !== "profile-reports") return section;
        return {
          ...section,
          children: section.children.map((child) =>
            child.id === "profile-reports-competitors"
              ? { ...child, disabled: !hasCompetitors }
              : child
          ),
        };
      }),
    [activeSections, hasCompetitors]
  );

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const closeMobile = useCallback(() => setMobileSidebarOpen(false), [setMobileSidebarOpen]);

  useEffect(() => {
    setIsCollapsed(readSidebarCollapsed(false));
    try {
      const savedProduct = window.localStorage.getItem(SIDEBAR_PRODUCT_STORAGE_KEY);
      if (
        savedProduct === "dopamyn" ||
        savedProduct === "dopestudio" ||
        savedProduct === "dopebox"
      ) {
        setSelectedProduct(savedProduct);
      }
    } catch {
      // no-op
    }
  }, []);

  useEffect(() => {
    syncSidebarCollapsed(isCollapsed);
  }, [isCollapsed]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_PRODUCT_STORAGE_KEY, selectedProduct);
    } catch {
      // no-op
    }
  }, [selectedProduct]);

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
    setExpanded((prev) => {
      const next: Record<string, boolean> = {};
      for (const section of resolvedSections) {
        next[section.id] = prev[section.id] ?? (section.defaultOpen ?? false);
      }
      return next;
    });
  }, [resolvedSections]);

  useEffect(() => {
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isMobileSidebarOpen) closeMobile();
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [isMobileSidebarOpen, closeMobile]);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    if (isUserMenuOpen) {
      document.addEventListener("mousedown", onClickOutside);
      return () => document.removeEventListener("mousedown", onClickOutside);
    }
  }, [isUserMenuOpen]);

  const handleProductChange = (product: ProductKey) => {
    if (product === selectedProduct) return;
    setSelectedProduct(product);
    closeMobile();
    router.push(PRODUCT_NAV[product].landingHref);
  };

  const renderLeaf = (item: NavLeaf, nested = false) => {
    const active = isActiveHref(item.href, pathname ?? "", searchParams);

    if (item.disabled) {
      return (
        <TooltipProvider key={item.id} delayDuration={150}>
          <Tooltip>
            <TooltipTrigger asChild>
              <div
                className={cn(
                  "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-disabled-text",
                  nested && "ml-3"
                )}
                aria-disabled="true"
              >
                <SidebarIcon src={item.icon} />
                <span>{item.label}</span>
              </div>
            </TooltipTrigger>
            <TooltipContent side="top">
              <p>{item.disabledReason ?? "Unavailable"}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }

    return (
      <Link
        key={item.id}
        href={item.href}
        onClick={closeMobile}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
          nested && "ml-3",
          active
            ? "bg-subtle-bg text-red font-medium"
            : "text-primary-text hover:bg-subtle-bg hover:text-primary-text"
        )}
      >
        <SidebarIcon src={item.icon} active={active} />
        <span>{item.label}</span>
      </Link>
    );
  };

  const renderTopLevelLink = (item: NavLeaf) => {
    const active = isActiveHref(item.href, pathname ?? "", searchParams);
    return (
      <Link
        key={item.id}
        href={item.href}
        onClick={closeMobile}
        className={cn(
          "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium transition-colors",
          active
            ? "bg-subtle-bg text-primary-text"
            : "text-primary-text hover:bg-subtle-bg hover:text-primary-text"
        )}
      >
        <SidebarIcon src={item.icon} active={active} />
        <span>{item.label}</span>
        <ChevronDown className="ml-auto h-3.5 w-3.5 -rotate-90 text-tertiary-text" />
      </Link>
    );
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex h-[52px] items-center justify-between border-b border-subtle-border px-3">
        <div className="flex min-w-0 items-center gap-2">
          <div className="h-[24px] w-[96px] shrink-0">
            <LogoFullIcon width="96" height="24" />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex max-w-[128px] items-center gap-1 rounded-md border border-subtle-border bg-primary-card px-2 py-1 text-xs font-medium text-primary-text transition-colors hover:bg-subtle-bg"
                aria-label="Switch product"
              >
                <span className="truncate">{activeProductNav.switcherTitle}</span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-secondary-text" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
              {PRODUCT_OPTIONS.map((option) => (
                <DropdownMenuItem
                  key={option.key}
                  onClick={() => handleProductChange(option.key)}
                  className="flex items-center justify-between"
                >
                  <span>{option.label}</span>
                  {selectedProduct === option.key && <Check className="h-3.5 w-3.5 text-red" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <button
          type="button"
          onClick={() => setIsCollapsed(true)}
          className="hidden rounded-full p-2 text-secondary-text transition-colors hover:bg-subtle-bg md:inline-flex"
          aria-label="Collapse sidebar"
        >
          <Menu className="h-4 w-4" />
        </button>
        <Menu className="h-4 w-4 text-secondary-text md:hidden" />
      </div>

      <nav className="flex-1 overflow-y-auto px-1.5 py-2">
        <div className="space-y-1.5">
          {activeDirectLinks.map((item) => renderTopLevelLink(item))}
          {resolvedSections.map((section) => {
            const sectionActive =
              isActiveHref(section.href, pathname ?? "", searchParams) ||
              section.children.some((c) => isActiveHref(c.href, pathname ?? "", searchParams));

            return (
              <div key={section.id} className="space-y-0.5 rounded-md">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    className={cn(
                      "flex flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium transition-colors",
                      sectionActive
                        ? "bg-subtle-bg text-red"
                        : "text-primary-text hover:bg-subtle-bg"
                    )}
                      onClick={() => {
                        router.push(section.href);
                        closeMobile();
                      }}
                    >
                    <SidebarIcon src={section.icon} active={sectionActive} />
                    <span>{section.label}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={expanded[section.id] ? "Collapse section" : "Expand section"}
                    aria-expanded={expanded[section.id]}
                    onClick={() => setExpanded((prev) => ({ ...prev, [section.id]: !prev[section.id] }))}
                    className="rounded-md p-1.5 text-tertiary-text hover:bg-subtle-bg"
                  >
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform",
                        expanded[section.id] ? "rotate-0" : "-rotate-90"
                      )}
                    />
                  </button>
                </div>

                {expanded[section.id] && (
                  <div className="space-y-1 pl-1">{section.children.map((child) => renderLeaf(child, true))}</div>
                )}
              </div>
            );
          })}
        </div>
      </nav>

      {isAuthenticated && (
        <div ref={userMenuRef} className="border-t border-subtle-border p-3">
          <button
            type="button"
            onClick={() => setIsUserMenuOpen((prev) => !prev)}
            className="flex w-full items-center gap-2 rounded-md p-1.5 hover:bg-subtle-bg"
          >
            <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full bg-secondary-bg">
              {userAvatarUrl ? (
                <img src={userAvatarUrl} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <CircleUser className="h-8 w-8 text-secondary-text" />
              )}
            </div>
            <div className="min-w-0 flex-1 text-left">
              <p className="truncate text-sm font-medium text-primary-text">
                {user?.x_handle ? `@${user.x_handle}` : getAnonymousDisplayName(user?.referral_code)}
              </p>
            </div>
            <ChevronDown className={cn("h-4 w-4 text-secondary-text", isUserMenuOpen && "rotate-180")} />
          </button>

          {isUserMenuOpen && (
            <div className="mt-2 space-y-1 rounded-md border border-subtle-border bg-primary-card p-1.5 text-sm shadow-[var(--shadow-md)]">
              <Link
                href="/my-profile"
                onClick={() => {
                  setIsUserMenuOpen(false);
                  closeMobile();
                }}
                className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-tertiary-bg"
              >
                Profile
                <ExternalLink className="ml-auto h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  setIsUserMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-red hover:bg-red/10"
              >
                Sign out
                <LogOut className="ml-auto h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      {!isCollapsed && (
        <aside className="hidden md:flex md:w-64 md:shrink-0 md:p-2">
          <div className="h-[calc(100vh-16px)] w-full rounded-[20px] border border-subtle-border bg-[var(--sidebar-bg)] shadow-[var(--shadow-sm)]">
            {renderSidebarContent()}
          </div>
        </aside>
      )}

      <div
        className={cn(
          "fixed inset-0 z-[55] bg-black/60 transition-opacity md:hidden",
          isMobileSidebarOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={closeMobile}
      />

      <aside
        className={cn(
          "fixed right-0 top-0 z-[60] h-full w-64 border-l border-subtle-border bg-[var(--sidebar-bg)] transition-transform md:hidden",
          isMobileSidebarOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        {renderSidebarContent()}
      </aside>
    </>
  );
}
