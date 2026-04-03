// @vitest-environment jsdom

import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import DirectoryCompaniesView from "@/features/directory/components/DirectoryCompaniesView";
import type { DirectoryProfile } from "@/features/directory/types";

const { mockUseDirectoryProfiles, mockTransformDirectoryProfiles } = vi.hoisted(
  () => ({
    mockUseDirectoryProfiles: vi.fn(),
    mockTransformDirectoryProfiles: vi.fn(),
  }),
);

vi.mock("@/features/directory/api", () => ({
  useDirectoryProfiles: mockUseDirectoryProfiles,
}));

vi.mock("@/features/directory/dto", () => ({
  transformDirectoryProfiles: mockTransformDirectoryProfiles,
}));

vi.mock("@/features/competitors/components/CommonFollowersFilterPills", () => ({
  default: () => <div data-testid="filter-pills" />,
}));

vi.mock("@/components/account-table", () => ({
  AccountTableToolbar: ({
    tableSummary,
    currentSort,
  }: {
    tableSummary: ReactNode;
    currentSort: string;
  }) => (
    <div>
      <div data-testid="table-summary">{tableSummary}</div>
      <div data-testid="current-sort">{currentSort}</div>
    </div>
  ),
  AccountTable: ({
    data,
    emptyMessage,
  }: {
    data: Array<{ currentCompany?: string }>;
    emptyMessage: string;
  }) => (
    <div>
      <div data-testid="row-count">{data.length}</div>
      <div data-testid="company-values">
        {data.map((item) => item.currentCompany || "EMPTY").join(",")}
      </div>
      <div>{emptyMessage}</div>
    </div>
  ),
  EntityTagIcons: () => null,
  FollowersCell: ({ count }: { count: number }) => <span>{count}</span>,
  SmartFollowersCell: ({ count }: { count: number }) => <span>{count}</span>,
}));

vi.mock("@/components/ui/page-header", () => ({
  PageHeader: ({
    title,
    description,
  }: {
    title: ReactNode;
    description: string;
  }) => (
    <div>
      <div>{title}</div>
      <div>{description}</div>
    </div>
  ),
}));

vi.mock("@/components/ui/page-shell", () => ({
  PageViewport: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PageSection: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PageBody: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PageTableArea: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

describe("DirectoryCompaniesView", () => {
  beforeEach(() => {
    mockUseDirectoryProfiles.mockReset();
    mockTransformDirectoryProfiles.mockReset();
  });

  it("[directory-companies-backend-total-count] uses backend total_count for the summary and does not filter rows client-side", () => {
    const profiles = [
      {
        id: "1",
        name: "Alice",
        handle: "@alice",
        followers: 1200,
        smartFollowers: 50,
        smartFollowersPercent: 4.2,
        currentCompany: "acme_labs",
        currentRoleTitle: "Founder",
        profileImage: undefined,
        profession: "founder/ceo",
        qualityScore: 95,
        tags: [],
        sectorFocus: [],
        project: [],
        narrative: [],
        entityType: "person",
        about: undefined,
        bio: undefined,
        twitterBio: undefined,
        websites: undefined,
        instagramHandle: undefined,
        youtubeHandle: undefined,
        tiktokHandle: undefined,
        linkedinHandle: undefined,
        telegramHandle: undefined,
        urlInTwitterBio: undefined,
        locations: [],
        signalStrength: undefined,
        traderAssetSummary: undefined,
        avgViews7d: 0,
        avgViews30d: 0,
        totalTweets30d: 0,
        totalEngagements30d: 0,
        followingsCount: undefined,
        influencersCount: 0,
        ventureCapitalsCount: 0,
        projectsCount: 0,
        ecosystems: [],
        pastCompanies: [],
        department: undefined,
        lumaEventsCount: 0,
        associatedProjects: [],
        contributorTo: [],
        lumaBioShort: undefined,
        lumaGuestId: undefined,
        lumaNumTicketsRegistered: 0,
        lumaUsername: undefined,
        primaryProfession: undefined,
        secondaryProfessions: [],
        technicalSkills: [],
        tweetsDistribution: { daily: [], hourly: [] },
        followersDistribution: { buckets: [] },
        rawProfile: undefined,
      },
      {
        id: "2",
        name: "Bob",
        handle: "@bob",
        followers: 800,
        smartFollowers: 30,
        smartFollowersPercent: 3.75,
        currentCompany: undefined,
        currentRoleTitle: undefined,
        profileImage: undefined,
        profession: "researcher",
        qualityScore: 88,
        tags: [],
        sectorFocus: [],
        project: [],
        narrative: [],
        entityType: "person",
        about: undefined,
        bio: undefined,
        twitterBio: undefined,
        websites: undefined,
        instagramHandle: undefined,
        youtubeHandle: undefined,
        tiktokHandle: undefined,
        linkedinHandle: undefined,
        telegramHandle: undefined,
        urlInTwitterBio: undefined,
        locations: [],
        signalStrength: undefined,
        traderAssetSummary: undefined,
        avgViews7d: 0,
        avgViews30d: 0,
        totalTweets30d: 0,
        totalEngagements30d: 0,
        followingsCount: undefined,
        influencersCount: 0,
        ventureCapitalsCount: 0,
        projectsCount: 0,
        ecosystems: [],
        pastCompanies: [],
        department: undefined,
        lumaEventsCount: 0,
        associatedProjects: [],
        contributorTo: [],
        lumaBioShort: undefined,
        lumaGuestId: undefined,
        lumaNumTicketsRegistered: 0,
        lumaUsername: undefined,
        primaryProfession: undefined,
        secondaryProfessions: [],
        technicalSkills: [],
        tweetsDistribution: { daily: [], hourly: [] },
        followersDistribution: { buckets: [] },
        rawProfile: undefined,
      },
    ] as unknown as DirectoryProfile[];

    mockUseDirectoryProfiles.mockReturnValue({
      data: {
        pages: [
          {
            profiles: [{ id: "raw-1" }, { id: "raw-2" }],
            total_count: 38476,
            is_more_data: false,
          },
        ],
      },
      error: null,
      hasNextPage: false,
      fetchNextPage: vi.fn(),
      isLoading: false,
    });
    mockTransformDirectoryProfiles.mockReturnValue(profiles);

    render(<DirectoryCompaniesView />);

    expect(mockUseDirectoryProfiles).toHaveBeenCalledWith(
      "quality_score_desc",
      { entityType: "person" },
    );
    expect(screen.getByTestId("table-summary")).toHaveTextContent("38,476 accounts");
    expect(screen.getByTestId("table-summary")).toHaveTextContent("0 filters applied");
    expect(screen.getByTestId("row-count")).toHaveTextContent("2");
    expect(screen.getByTestId("company-values")).toHaveTextContent("acme_labs,EMPTY");
    expect(screen.getByTestId("current-sort")).toHaveTextContent("top_scorers");
  });
});
