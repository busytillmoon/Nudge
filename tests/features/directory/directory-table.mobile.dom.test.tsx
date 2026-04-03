// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DirectoryTable from "@/features/directory/components/DirectoryTable";
import type { DirectoryProfile } from "@/features/directory/types";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  transformDirectoryProfile: vi.fn(),
  transformDirectoryProfiles: vi.fn(),
  useDirectoryProfiles: vi.fn(),
  useDirectoryProfilesByHandles: vi.fn(),
}));

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => true,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mocks.push,
  }),
}));

vi.mock("@/features/directory/api", () => ({
  useDirectoryProfiles: mocks.useDirectoryProfiles,
  useDirectoryProfilesByHandles: mocks.useDirectoryProfilesByHandles,
}));

vi.mock("@/features/directory/dto", () => ({
  transformDirectoryProfile: mocks.transformDirectoryProfile,
  transformDirectoryProfiles: mocks.transformDirectoryProfiles,
}));

vi.mock("@/features/table/table", () => ({
  Container: () => <div data-testid="directory-desktop-table-container" />,
}));

vi.mock("@/features/audiences/components", () => ({
  SaveToAudienceModal: ({
    profile,
    className,
  }: {
    profile: { author_handle: string };
    className?: string;
  }) => (
    <button type="button" className={className} aria-label={`Save ${profile.author_handle}`}>
      Save
    </button>
  ),
}));

vi.mock("@/components/account-table/AccountTableSelection", () => ({
  SelectionBar: () => null,
  RowContextMenuPortal: () => null,
  DragGhost: () => null,
  SaveToAudienceModalBatch: () => null,
  useSelectionDragDrop: () => ({
    ghostCount: 0,
    ghostPos: { x: 0, y: 0 },
    isDragging: false,
    startDrag: vi.fn(),
  }),
  useAddSelectedToAudience: () => ({
    addToAudience: vi.fn(),
  }),
}));

describe("DirectoryTable mobile layout", () => {
  beforeEach(() => {
    const profile = {
      id: "andrew-kang",
      handle: "@andrewkang",
      name: "Andrew Kang",
      authorId: "101",
      profession: "investor",
      entityType: "person",
      qualityScore: 8.6,
      followers: 120000,
      smartFollowers: 4200,
      smartFollowersPercent: 3.5,
      avgViews7d: 92000,
      avgViews30d: 81000,
      totalTweets30d: 38,
      totalEngagements30d: 24000,
      tags: ["investor"],
      sectorFocus: [],
      ecosystems: [],
      project: [],
      lumaEventsCount: 0,
      associatedProjects: [],
      contributorTo: [],
      currentCompany: "Mechanism",
      currentRoleTitle: "General Partner",
      influencersCount: 0,
      lumaNumTicketsRegistered: 0,
      narrative: [],
      pastCompanies: ["A16Z"],
      secondaryProfessions: [],
      technicalSkills: [],
      tweetsDistribution: {
        actual_total_tweets_30day: 38,
        actual_total_tweets_7day: 12,
        average_views_30day: "81000",
        average_views_7day: "92000",
        avg_likes_30day: null,
        avg_likes_7day: null,
        avg_replies_30day: null,
        avg_replies_7day: null,
        avg_retweets_30day: null,
        avg_retweets_7day: null,
        comments_authored_30day: 0,
        comments_authored_7day: 0,
        engagements_impressions_ratio_30day: null,
        engagements_impressions_ratio_7day: null,
        likes_to_rt_ratio_30day: null,
        likes_to_rt_ratio_7day: null,
        median_likes_30day: null,
        median_likes_7day: null,
        median_replies_30day: null,
        median_replies_7day: null,
        median_retweets_30day: null,
        median_retweets_7day: null,
        median_views_30day: null,
        median_views_7day: null,
        retweets_activity_30day: 0,
        retweets_activity_7day: 0,
        total_engagements_30day: 24000,
        total_engagements_7day: 0,
        total_likes_30day: 18000,
        total_likes_7day: 0,
        total_quotes_30day: 0,
        total_quotes_7day: 0,
        total_replies_30day: 1200,
        total_replies_7day: 0,
        total_retweets_30day: 4800,
        total_retweets_7day: 0,
        total_tweets_30day: 38,
        total_tweets_7day: 12,
        total_views_30day: 0,
        total_views_7day: 0,
        views_followers_ratio_30day: null,
        views_followers_ratio_7day: null,
      },
      followersDistribution: {
        followings_count: "1100",
        influencers_count: 0,
        projects_count: 0,
        smart_followers_count: 4200,
        user_protected: 0,
        venture_capitals_count: 0,
      },
    } as DirectoryProfile;

    mocks.push.mockReset();
    mocks.transformDirectoryProfile.mockReset();
    mocks.transformDirectoryProfiles.mockReset().mockReturnValue([profile]);
    mocks.useDirectoryProfiles.mockReset().mockReturnValue({
      data: {
        pages: [
          {
            profiles: [{}],
            total_count: 1,
            is_more_data: false,
          },
        ],
      },
      error: null,
      fetchNextPage: vi.fn(),
      hasNextPage: false,
      isLoading: false,
    });
    mocks.useDirectoryProfilesByHandles.mockReset().mockReturnValue({
      data: undefined,
      error: null,
      isLoading: false,
    });

    vi.stubGlobal(
      "IntersectionObserver",
      class IntersectionObserver {
        disconnect() {}
        observe() {}
        unobserve() {}
      }
    );
  });

  it("[directory-table-mobile-three-row-list-layout] renders mobile directory results as a three-row stack without a mobile subheader, keeps About on its own single line, and leaves avg views plus engagement inside the more-actions menu", async () => {
    const user = userEvent.setup();

    render(<DirectoryTable activeTab="all" />);

    const row = screen.getByTestId("directory-mobile-row-0");

    expect(screen.getByTestId("directory-table-mobile-list")).toBeInTheDocument();
    expect(screen.queryByTestId("directory-desktop-table-container")).not.toBeInTheDocument();
    expect(screen.queryByTestId("directory-table-mobile-sticky-header")).not.toBeInTheDocument();

    expect(within(row).getByText("Andrew Kang")).toBeInTheDocument();
    const aboutLine = within(row).getByText("General Partner at Mechanism, Ex-A16Z");
    expect(aboutLine).toHaveClass("col-span-2");
    expect(aboutLine).toHaveClass("truncate");
    expect(aboutLine).toHaveClass("whitespace-nowrap");
    expect(within(row).getByRole("button", { name: "Save andrewkang" })).toBeInTheDocument();
    expect(within(row).getByText("Followers")).toBeInTheDocument();
    expect(within(row).getByText("Smarts")).toBeInTheDocument();
    expect(within(row).getByText("Avg Views")).toBeInTheDocument();
    expect(within(row).getByText("Engagement")).toBeInTheDocument();

    await user.click(
      within(row).getByRole("button", { name: "More actions for Andrew Kang" })
    );

    const avgViewsLabels = await screen.findAllByText("Avg Views");
    const engagementLabels = screen.getAllByText("Engagement");
    expect(avgViewsLabels.length).toBeGreaterThan(1);
    expect(engagementLabels.length).toBeGreaterThan(1);
    expect(screen.getByRole("menuitem", { name: "View details" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Open on X" })).toBeInTheDocument();
  });
});
