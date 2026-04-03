// @vitest-environment jsdom

import type { ReactNode } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QuestsClient } from "@/features/campaign/components/quests-client";

const mocks = vi.hoisted(() => ({
  dismissPopup: vi.fn(),
  fetchNextPage: vi.fn(),
  getTwitterHandle: vi.fn(),
  isAuthenticated: true,
  isProcessing: false,
  loadMore: vi.fn(),
  login: vi.fn(),
  replace: vi.fn(),
  searchParams: new URLSearchParams(),
  toast: vi.fn(),
  upsertJob: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/campaigns",
  useRouter: () => ({
    replace: mocks.replace,
  }),
  useSearchParams: () => mocks.searchParams,
}));

vi.mock("@/features/campaign/api", () => ({
  getQuests: vi.fn(),
  questsSorter: () => () => 0,
  useQuestsInfiniteQuery: () => ({
    data: { pages: [[]] },
    isLoading: false,
    fetchNextPage: mocks.fetchNextPage,
    hasNextPage: false,
  }),
}));

vi.mock("@/lib/auth/context/user-context", () => ({
  useUser: () => ({ user: null }),
}));

vi.mock("@/lib/auth/clerk-token", () => ({
  getClerkToken: vi.fn(),
}));

vi.mock("@/hooks/useTwitterDatabaseSync", () => ({
  useTwitterDatabaseSync: () => ({
    getTwitterHandle: mocks.getTwitterHandle,
    isAuthenticated: mocks.isAuthenticated,
    isProcessing: mocks.isProcessing,
    login: mocks.login,
  }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mocks.toast }),
}));

vi.mock("@/contexts/JobContext", () => ({
  useJobActions: () => ({ upsertJob: mocks.upsertJob }),
}));

vi.mock("@/components/FollowXPopup", () => ({
  FollowXPopup: () => null,
  useFollowXPopup: () => ({
    shouldShowPopup: false,
    dismissPopup: mocks.dismissPopup,
  }),
}));

vi.mock("@/features/campaign/hooks/useQuestEligibility", () => ({
  useQuestEligibility: () => ({
    isUserEligible: () => true,
    getEligibilityReason: () => null,
  }),
}));

vi.mock("@/features/campaign/action-filter", () => ({
  matchesCampaignActionFilter: () => true,
}));

vi.mock("@/features/campaign/components/quests-grid", () => ({
  QuestsGrid: () => null,
}));

vi.mock("@/features/campaign/components/quest-table", () => ({
  QuestsTable: () => null,
}));

vi.mock("@/features/campaign/components/quests-client-filter", () => ({
  QuestsClientFilter: () => <div data-testid="quests-filter" />,
}));

vi.mock("@/features/campaign/components/celebration-modal", () => ({
  CelebrationModalRoot: () => null,
}));

vi.mock("@/components/TelegramBotJoin", () => ({
  default: () => null,
}));

vi.mock("@/components/ui/page-header", () => ({
  PageHeader: ({
    title,
    description,
    action,
  }: {
    title: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
  }) => (
    <div>
      <div>{title}</div>
      <div>{description}</div>
      {action}
    </div>
  ),
  PageHeaderIconChip: () => null,
}));

vi.mock("@/components/ui/page-shell", () => ({
  PageBody: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PageSection: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PageTableArea: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PageViewport: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

describe("QuestsClient telegram button", () => {
  const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);

  beforeEach(() => {
    mocks.dismissPopup.mockReset();
    mocks.fetchNextPage.mockReset();
    mocks.getTwitterHandle.mockReset();
    mocks.getTwitterHandle.mockReturnValue("dopamyn_fun");
    mocks.isAuthenticated = true;
    mocks.isProcessing = false;
    mocks.login.mockReset();
    mocks.replace.mockReset();
    mocks.searchParams = new URLSearchParams();
    mocks.toast.mockReset();
    mocks.upsertJob.mockReset();
    openSpy.mockClear();
    vi.stubGlobal("fetch", vi.fn());
  });

  it("[campaigns-header-notifications-button-opens-encrypted-telegram-link] opens the encrypted Telegram bot deep link for signed-in users", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ encryptedText: "enc-123" }),
    } as Response);

    render(<QuestsClient />);

    await userEvent.click(
      screen.getByRole("button", { name: /turn on notifications/i }),
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/encrypt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: "dopamyn_fun" }),
      });
    });

    expect(openSpy).toHaveBeenCalledWith(
      "https://t.me/dopamynfunbot?start=enc-123",
      "_blank",
    );
    expect(mocks.login).not.toHaveBeenCalled();
  });

  it("[campaigns-header-notifications-button-signin-handoff] starts login instead of opening Telegram when the user is signed out", async () => {
    mocks.isAuthenticated = false;
    const fetchMock = vi.mocked(fetch);

    render(<QuestsClient />);

    await userEvent.click(
      screen.getByRole("button", { name: /turn on notifications/i }),
    );

    expect(mocks.login).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(openSpy).not.toHaveBeenCalled();
  });
});
