// @vitest-environment jsdom

import React from "react";
import { render, screen } from "@testing-library/react";
import CompetitorsPerformancePage from "@/app/competitors/performance/page";

const mocks = vi.hoisted(() => ({
  searchParams: new URLSearchParams(),
  user: { x_handle: "dopamyn_dev" },
  competitorsData: {
    competitors: [] as Array<{ handle: string; profile_image_url?: string }>,
    short_id: null as string | null,
    watchlist_name: null as string | null,
  },
  watchlistData: null as
    | {
        items?: Array<{ author_handle: string }>;
        watchlist_name?: string;
      }
    | null,
  authorDetailsData: {
    pages: [
      {
        result: [] as Array<{
          author_handle?: string;
          profile_image_url?: string;
          name?: string;
        }>,
      },
    ],
  },
  commonFollowersData: null as
    | {
        pages: Array<{ watchlist_info?: { total_followers?: number }; result?: unknown[] }>;
      }
    | null,
  fansData: null as
    | {
        pages: Array<{ watchlist_info?: { total_fans?: number }; result?: unknown[] }>;
      }
    | null,
  preTgeData: null as
    | {
        pages: Array<{ watchlist_info?: { total_kols?: number }; result?: unknown[] }>;
      }
    | null,
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => mocks.searchParams,
}));

vi.mock("@/lib/auth/context/user-context", () => ({
  useUser: () => ({ user: mocks.user }),
}));

vi.mock("@/features/competitors/api", () => ({
  useCompetitors: () => ({ data: mocks.competitorsData }),
  useWatchlist: () => ({ data: mocks.watchlistData }),
  useAuthorDetails: () => ({ data: mocks.authorDetailsData }),
  useCommonFollowersV2: () => ({
    data: mocks.commonFollowersData,
    isLoading: false,
    isFetching: false,
    isFetchingNextPage: false,
    error: null,
  }),
  useFans: () => ({
    data: mocks.fansData,
    isLoading: false,
    isFetching: false,
    isFetchingNextPage: false,
  }),
  usePreTGEKOLs: () => ({
    data: mocks.preTgeData,
    isLoading: false,
    isFetching: false,
    isFetchingNextPage: false,
  }),
}));

vi.mock("@/features/competitors/components/CompetitorsPerformance", () => ({
  default: () => <div data-testid="competitor-benchmark-table">benchmark table</div>,
}));

vi.mock("@/features/competitors/components/CommonAudience", () => ({
  default: () => <div data-testid="common-audience-table">common audience</div>,
}));

vi.mock("@/features/competitors/components/CommonFans", () => ({
  default: () => <div data-testid="common-fans-table">common fans</div>,
}));

vi.mock("@/features/competitors/components/PreTGETable", () => ({
  default: () => <div data-testid="common-kols-table">common kols</div>,
}));

vi.mock("@/features/competitors/components/CommonFollowersFilterPills", () => ({
  default: () => <div data-testid="common-followers-filters">filters</div>,
}));

vi.mock("@/features/competitors/components/TitleCompetitorAvatars", () => ({
  default: () => <div data-testid="title-avatars">avatars</div>,
}));

vi.mock("@/features/competitors/components/CompetitorsResultsShell", () => ({
  default: ({
    title,
    description,
    children,
  }: {
    title: React.ReactNode;
    description?: React.ReactNode;
    children?: React.ReactNode;
  }) => (
    <section data-testid="competitors-results-shell">
      <div>{title}</div>
      {description ? <p>{description}</p> : null}
      <div>{children}</div>
    </section>
  ),
}));

vi.mock("@/features/competitors/components/AddCompetitorDialog", () => ({
  AddCompetitorDialog: () => <div data-testid="add-competitor-dialog">dialog</div>,
}));

vi.mock("@/features/common-followers/components/SaveAsAudienceDropdown", () => ({
  SaveAsAudienceDropdown: ({
    trigger,
  }: {
    trigger: React.ReactNode;
  }) => <div>{trigger}</div>,
}));

vi.mock("@/components/ui/select", () => ({
  Select: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectValue: ({ children }: { children?: React.ReactNode }) => <span>{children}</span>,
  SelectChevronDown: () => <span>v</span>,
  SelectContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectItem: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

describe("CompetitorsPerformancePage", () => {
  beforeEach(() => {
    mocks.searchParams = new URLSearchParams();
    mocks.user = { x_handle: "dopamyn_dev" };
    mocks.competitorsData = {
      competitors: [],
      short_id: null,
      watchlist_name: null,
    };
    mocks.watchlistData = null;
    mocks.authorDetailsData = { pages: [{ result: [] }] };
    mocks.commonFollowersData = null;
    mocks.fansData = null;
    mocks.preTgeData = null;
  });

  it("[competitors-page-benchmark-fallback] shows the guided benchmark setup state when no competitors are configured", () => {
    render(React.createElement(CompetitorsPerformancePage));

    expect(
      screen.getByText("Add benchmark competitors to unlock the live gap view.")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Add competitor account/i })
    ).toBeInTheDocument();
    expect(screen.getByText("Suggested benchmark set")).toBeInTheDocument();
  });

  it("[competitors-page-live-benchmark-summary] renders the benchmark summary and proof layers when competitor data exists", () => {
    mocks.competitorsData = {
      competitors: [{ handle: "rival_one" }, { handle: "rival_two" }],
      short_id: "watch_123",
      watchlist_name: "Benchmarks",
    };
    mocks.watchlistData = {
      items: [
        { author_handle: "rival_one" },
        { author_handle: "rival_two" },
      ],
      watchlist_name: "Benchmarks",
    };
    mocks.authorDetailsData = {
      pages: [
        {
          result: [
            {
              author_handle: "rival_one",
              profile_image_url: "https://example.com/a.png",
              name: "Rival One",
            },
            {
              author_handle: "rival_two",
              profile_image_url: "https://example.com/b.png",
              name: "Rival Two",
            },
          ],
        },
      ],
    };
    mocks.commonFollowersData = {
      pages: [{ watchlist_info: { total_followers: 1800 }, result: [] }],
    };
    mocks.fansData = {
      pages: [{ watchlist_info: { total_fans: 320 }, result: [] }],
    };
    mocks.preTgeData = {
      pages: [{ watchlist_info: { total_kols: 96 }, result: [] }],
    };

    render(React.createElement(CompetitorsPerformancePage));

    expect(
      screen.getByRole("heading", { name: "Competitive Gaps" })
    ).toBeInTheDocument();
    expect(screen.getByText("Benchmark summary")).toBeInTheDocument();
    expect(screen.getByText("Shared audience overlap")).toBeInTheDocument();
    expect(screen.getByText("Agent activity")).toBeInTheDocument();
    expect(screen.getAllByTestId("competitors-results-shell")).toHaveLength(2);
  });
});
