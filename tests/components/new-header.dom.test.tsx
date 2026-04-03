// @vitest-environment jsdom

import type { ReactNode } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NewHeader from "@/components/NewHeader";

const mocks = vi.hoisted(() => ({
  pathname: "/directory/all",
  searchParams: new URLSearchParams(),
  dispatchSidebarOpenFromTrigger: vi.fn(),
  setMobileSidebarOpen: vi.fn(),
  router: {
    back: vi.fn(),
    forward: vi.fn(),
  },
}));

vi.mock("next/dynamic", () => ({
  default: () => function DynamicMock() {
    return null;
  },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => mocks.pathname,
  useRouter: () => mocks.router,
  useSearchParams: () => mocks.searchParams,
}));

vi.mock("@/contexts/HeaderContext", () => ({
  useHeader: () => ({
    headerContent: null,
    breadcrumbLabelOverride: null,
    breadcrumbOverride: null,
  }),
}));

vi.mock("@/contexts/WalletDialogContext", () => ({
  useWalletDialog: () => ({
    isWalletDialogOpen: false,
    openWalletDialog: vi.fn(),
    closeWalletDialog: vi.fn(),
  }),
}));

vi.mock("@/contexts/MobileSidebarContext", () => ({
  useMobileSidebar: () => ({
    isOpen: false,
    setIsOpen: mocks.setMobileSidebarOpen,
  }),
}));

vi.mock("@/hooks/useTwitterDatabaseSync", () => ({
  useTwitterDatabaseSync: () => ({
    isAuthenticated: true,
    isLoading: false,
    isProcessing: false,
    login: vi.fn(),
  }),
}));

vi.mock("@/lib/sidebar-state", () => ({
  SIDEBAR_COLLAPSE_CHANGE_EVENT: "dopamyn:sidebar-collapse-change",
  dispatchSidebarOpenFromTrigger: mocks.dispatchSidebarOpenFromTrigger,
  readSidebarCollapsed: () => false,
}));

vi.mock("@/components/pwa-install-dialog", () => ({
  PwaInstallBanner: () => null,
  PwaInstallDialog: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock("@/components/update-wallet-dialog", () => ({
  UpdateWalletDialog: () => null,
}));

vi.mock("@/features/agent/components/AgentChatEntry", () => ({
  default: () => null,
}));

vi.mock("@/components/HeaderProfilePopover", () => ({
  default: () => (
    <button type="button" data-testid="header-profile-trigger" aria-label="Open account menu">
      Profile
    </button>
  ),
}));

describe("NewHeader", () => {
  beforeEach(() => {
    mocks.pathname = "/directory/all";
    mocks.searchParams = new URLSearchParams();
    mocks.dispatchSidebarOpenFromTrigger.mockReset();
    mocks.setMobileSidebarOpen.mockReset();
    mocks.router.back.mockReset();
    mocks.router.forward.mockReset();
    window.sessionStorage.clear();
    document.documentElement.style.setProperty("--app-header-height-base", "52px");
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: 390,
    });
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === "(min-width: 768px)" ? false : false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  it("[new-header-mobile-chat-style-layout] keeps the mobile header to a left sidebar trigger and a right profile trigger without the centered brand logo", () => {
    render(<NewHeader />);

    const mobileBar = screen.getByTestId("mobile-top-bar");
    const leftSlot = mobileBar.children[0] as HTMLElement;
    const rightSlot = mobileBar.children[1] as HTMLElement;

    const sidebarTrigger = within(leftSlot).getByTestId("mobile-sidebar-trigger");
    expect(within(rightSlot).getByTestId("header-profile-trigger")).toBeInTheDocument();
    expect(within(mobileBar).queryByRole("link", { name: /dopamyn/i })).not.toBeInTheDocument();
    expect(within(mobileBar).getAllByRole("button")).toHaveLength(2);

    fireEvent.click(sidebarTrigger);

    expect(mocks.dispatchSidebarOpenFromTrigger).toHaveBeenCalledTimes(1);
    expect(mocks.dispatchSidebarOpenFromTrigger).toHaveBeenCalledWith(
      "mobile",
      sidebarTrigger
    );
  });

  it("[new-header-mobile-scroll-direction-visibility] keeps the mobile header visible while scrolling instead of collapsing it", () => {
    render(
      <main>
        <NewHeader />
      </main>
    );

    const appShellHeader = screen.getByTestId("app-shell-header");
    expect(appShellHeader).toHaveClass("sticky");

    const scrollContainer = appShellHeader.closest("main") as HTMLElement;

    expect(document.documentElement.style.getPropertyValue("--app-header-height")).toBe("");
    expect(document.documentElement.style.getPropertyValue("--app-sticky-top")).toBe("");

    scrollContainer.scrollTop = 64;
    fireEvent.scroll(scrollContainer);

    expect(document.documentElement.style.getPropertyValue("--app-header-height")).toBe("");
    expect(document.documentElement.style.getPropertyValue("--app-sticky-top")).toBe("");

    scrollContainer.scrollTop = 16;
    fireEvent.scroll(scrollContainer);

    expect(document.documentElement.style.getPropertyValue("--app-header-height")).toBe("");
    expect(document.documentElement.style.getPropertyValue("--app-sticky-top")).toBe("");
  });
});
