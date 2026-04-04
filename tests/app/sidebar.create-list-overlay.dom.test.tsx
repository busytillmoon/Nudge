// @vitest-environment jsdom

import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Sidebar from "@/components/Sidebar";

const mocks = vi.hoisted(() => ({
  pathname: "/directory/all",
  push: vi.fn(),
  setMobileSidebarOpen: vi.fn(),
  toast: vi.fn(),
  syncSidebarCollapsed: vi.fn(),
  audiencesQueryResult: { data: { audiences: [] as Array<Record<string, unknown>> } },
  watchlistsQueryResult: { data: { watchlists: [] as Array<Record<string, unknown>> } },
  useAudiencesList: vi.fn(),
  useUserWatchlists: vi.fn(),
  useProfileReportAccessState: vi.fn(),
  createAudience: { mutateAsync: vi.fn(), isPending: false },
  deleteAudience: { mutateAsync: vi.fn(), isPending: false },
  updateAudienceName: { mutateAsync: vi.fn(), isPending: false },
  deleteWatchlist: { mutate: vi.fn(), isPending: false },
  agentSessions: [] as Array<Record<string, unknown>>,
  activeAgentSessionId: null as string | null,
}));

vi.mock("@/lib/agentSessionManager", () => ({
  AGENT_SESSIONS_STORAGE_KEY: "dopamyn.agent-sessions",
  AGENT_SESSIONS_UPDATED_EVENT: "dopamyn-agent-sessions-updated",
  ACTIVE_AGENT_SESSION_EVENT: "dopamyn-active-agent-session-changed",
  getStoredAgentSessions: () => mocks.agentSessions,
  getActiveAgentSessionId: () => mocks.activeAgentSessionId ?? null,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => mocks.pathname,
  useRouter: () => ({ push: mocks.push }),
  useSearchParams: () => new URLSearchParams("sort=quality_score_desc"),
}));

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...rest
  }: {
    children: React.ReactNode;
    href: string;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => <img {...props} />,
}));

vi.mock("@/contexts/MobileSidebarContext", () => ({
  useMobileSidebar: () => ({
    isOpen: false,
    setIsOpen: mocks.setMobileSidebarOpen,
  }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mocks.toast }),
}));

vi.mock("@/lib/sidebar-state", () => ({
  readSidebarCollapsed: () => false,
  SIDEBAR_COLLAPSE_CHANGE_EVENT: "sidebar-collapse-change",
  SIDEBAR_OPEN_FROM_TRIGGER_EVENT: "sidebar-open-from-trigger",
  SIDEBAR_PRODUCT_STORAGE_KEY: "sidebar-product",
  syncSidebarCollapsed: mocks.syncSidebarCollapsed,
}));

vi.mock("@/features/profile-reports/access", () => ({
  useProfileReportAccessState: (options?: { enabled?: boolean }) =>
    mocks.useProfileReportAccessState(options),
}));

vi.mock("@/features/competitors/api", () => ({
  useUserWatchlists: (options?: { enabled?: boolean }) =>
    mocks.useUserWatchlists(options),
  useDeleteUserWatchlist: () => mocks.deleteWatchlist,
}));

vi.mock("@/features/audiences/api", () => ({
  useAudiencesList: (args?: Record<string, unknown>, options?: { enabled?: boolean }) =>
    mocks.useAudiencesList(args, options),
  useCreateAudience: () => mocks.createAudience,
  useDeleteAudience: () => mocks.deleteAudience,
  useUpdateAudienceName: () => mocks.updateAudienceName,
  getAudience: vi.fn(async () => ({})),
  getAudienceItems: vi.fn(async () => ({ items: [], has_more: false })),
}));

vi.mock("@/features/directory/api", () => ({
  getDirectoryProfiles: vi.fn(async () => ({ profiles: [] })),
}));

vi.mock("@/lib/draftManager", () => ({
  createDraft: vi.fn(() => "draft_1"),
  getDraftsSortedByDate: vi.fn(() => []),
  deleteDraft: vi.fn(),
}));

vi.mock("@/lib/questTemplates", () => ({
  getTemplateById: vi.fn(() => null),
  questTemplates: [],
}));

vi.mock("@/features/audiences/components", () => ({
  NewListTypeDialog: ({ open }: { open: boolean }) =>
    open ? <div data-testid="new-list-type-dialog" /> : null,
  NewStaticListDialog: () => null,
  NewDynamicListDialog: () => null,
}));

describe("Sidebar create-list launch", () => {
  beforeEach(() => {
    mocks.agentSessions = [];
    mocks.activeAgentSessionId = null;
    mocks.pathname = "/directory/all";
    mocks.push.mockReset();
    mocks.setMobileSidebarOpen.mockReset();
    mocks.toast.mockReset();
    mocks.syncSidebarCollapsed.mockReset();
    mocks.useAudiencesList.mockReset();
    mocks.useAudiencesList.mockReturnValue(mocks.audiencesQueryResult);
    mocks.useUserWatchlists.mockReset();
    mocks.useUserWatchlists.mockReturnValue(mocks.watchlistsQueryResult);
    mocks.useProfileReportAccessState.mockReset();
    mocks.useProfileReportAccessState.mockReturnValue({
      canAccessTargetTokenBuyers: true,
    });
    mocks.createAudience.mutateAsync.mockReset();
    mocks.deleteAudience.mutateAsync.mockReset();
    mocks.updateAudienceName.mutateAsync.mockReset();
    mocks.deleteWatchlist.mutate.mockReset();
  });

  it("[sidebar-header-no-product-switcher] renders the header wordmark without a product switcher control", () => {
    render(React.createElement(Sidebar));

    expect(
      screen.queryByRole("button", { name: /switch product/i }),
    ).not.toBeInTheDocument();
  });

  it("[sidebar-create-list-opens-inline-overlay-without-navigation] opens the create-list overlay in place without navigating to Saved by You", async () => {
    render(React.createElement(Sidebar));

    const createListButtons = screen.getAllByRole("button", {
      name: /create new list/i,
    });
    await userEvent.click(createListButtons[0] as HTMLElement);

    expect(screen.getByTestId("new-list-type-dialog")).toBeInTheDocument();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("[sidebar-parent-row-click-expands-section-with-children] expands parent rows with children on first click", async () => {
    render(React.createElement(Sidebar));

    expect(
      screen.queryByRole("button", { name: "Collapse section" })
    ).not.toBeInTheDocument();

    const savedByYouButtons = screen.getAllByRole("button", {
      name: /saved by you/i,
    });
    await userEvent.click(savedByYouButtons[0] as HTMLElement);

    expect(
      screen.getAllByRole("button", { name: "Collapse section" }).length
    ).toBeGreaterThan(0);
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("[sidebar-directory-landing-defers-shell-data-fetches] defers shell data queries on the directory landing until the user opens the related sections", async () => {
    mocks.pathname = "/directory";

    render(React.createElement(Sidebar));

    expect(mocks.useAudiencesList).toHaveBeenCalledWith(
      {},
      expect.objectContaining({ enabled: false })
    );
    expect(mocks.useUserWatchlists).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: false })
    );
    expect(mocks.useProfileReportAccessState).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: false })
    );

    await userEvent.click(
      screen.getAllByRole("button", { name: /saved by you/i })[0] as HTMLElement
    );

    expect(
      mocks.useAudiencesList.mock.calls.some(
        ([, options]: [Record<string, unknown>, { enabled?: boolean }]) =>
          options?.enabled === true
      )
    ).toBe(true);

    await userEvent.click(
      screen.getAllByRole("button", { name: /common followers/i })[0] as HTMLElement
    );

    expect(
      mocks.useUserWatchlists.mock.calls.some(
        ([options]: [{ enabled?: boolean }]) => options?.enabled === true
      )
    ).toBe(true);

    await userEvent.click(
      screen.getAllByRole("button", { name: /reports/i })[0] as HTMLElement
    );

    expect(
      mocks.useProfileReportAccessState.mock.calls.some(
        ([options]: [{ enabled?: boolean }]) => options?.enabled === true
      )
    ).toBe(true);
  });

  it("[sidebar-profile-dna-active-on-profile-dna] highlights the Profile DNA direct link on the canonical profile-dna route", () => {
    mocks.pathname = "/profile-dna";
    render(React.createElement(Sidebar));

    expect(screen.getAllByText("My data").length).toBeGreaterThan(0);
    const profileLinks = screen.getAllByRole("link", { name: "Profile DNA" });
    expect(profileLinks.length).toBeGreaterThan(0);
    expect(profileLinks.every((link) => link.getAttribute("aria-current") === "page")).toBe(true);
    expect(screen.getAllByRole("button", { name: /reports/i }).length).toBeGreaterThan(0);
  });

  it("[sidebar-new-session-active-on-agents-landing] highlights New Session on the agents landing route when no saved session is selected yet", () => {
    mocks.pathname = "/agents";
    mocks.agentSessions = [];

    render(React.createElement(Sidebar));

    const newSessionLinks = screen.getAllByRole("link", { name: "New Session" });
    expect(newSessionLinks.length).toBeGreaterThan(0);
    expect(newSessionLinks.every((link) => link.getAttribute("aria-current") === "page")).toBe(true);
  });

  it("[sidebar-agents-section-shows-new-and-active-sessions] shows New Session and active session links on the agents route", async () => {
    mocks.pathname = "/agents";
    mocks.agentSessions = [
      {
        id: "session_dm_wave_1",
        title: "Find 20 high-intent accounts and draft first DM wave",
        prompt: "Find 20 high-intent accounts and draft first DM wave",
        filter: "Outreach",
        createdAt: new Date("2026-03-25T10:15:00.000Z").toISOString(),
        status: "ready",
        runTraceId: "run_dm_wave_1",
        model: "openai/gpt-oss-20b",
        activeStepIndex: 3,
        selectedWaveHandles: ["yieldlane"],
      },
    ];

    render(React.createElement(Sidebar));

    expect(screen.queryByText("Agents")).not.toBeInTheDocument();
    const newAgentLinks = screen.getAllByRole("link", { name: "New Session" });
    expect(newAgentLinks.length).toBeGreaterThan(0);
    expect(newAgentLinks[0]?.getAttribute("href")).toBe("/agents?newAgent=1");
    expect(screen.getAllByText("Active Sessions").length).toBeGreaterThan(0);

    const activeAgentsButtons = screen.getAllByRole("button", {
      name: /active sessions/i,
    });
    await userEvent.click(activeAgentsButtons[0] as HTMLElement);

    const activeAgentLinks = screen.getAllByRole("link", {
      name: "Find 20 high-intent accounts and draft first DM wave",
    });
    expect(activeAgentLinks.length).toBeGreaterThan(0);
    expect(activeAgentLinks[0]?.getAttribute("href")).toBe(
      "/agents?agentSession=session_dm_wave_1"
    );
  });

  it("[sidebar-studio-outreach-link-order] shows the outreach studio tab below DM Actions and Reply Actions", () => {
    mocks.pathname = "/studio/outreach";

    render(React.createElement(Sidebar));

    const dmActionsLink = screen.getAllByRole("link", { name: "DM Actions" })[0];
    const replyActionsLink = screen.getAllByRole("link", { name: "Reply Actions" })[0];
    const outreachLink = screen.getAllByRole("link", { name: "Outreach" })[0];

    expect(outreachLink).toHaveAttribute("href", "/studio/outreach");
    expect(outreachLink).toHaveAttribute("aria-current", "page");
    expect(
      dmActionsLink.compareDocumentPosition(replyActionsLink) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      replyActionsLink.compareDocumentPosition(outreachLink) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });
});
