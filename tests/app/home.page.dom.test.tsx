// @vitest-environment jsdom

import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import HomePage from "@/app/home/page";

const mocks = vi.hoisted(() => ({
  useBrandsInfiniteQuery: vi.fn(),
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mocks.push,
  }),
}));

vi.mock("@/features/studio/api", () => ({
  useBrandsInfiniteQuery: mocks.useBrandsInfiniteQuery,
}));

describe("HomePage", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.useBrandsInfiniteQuery.mockReset().mockReturnValue({
      data: {
        pages: [
          {
            projects: [
              {
                project_handle: "dopamynhq",
                total_campaigns: 6,
                total_participants: 240,
                total_rewards_distributed_usd: 4200,
                profile: {
                  name: "Dopamyn",
                  bio: "Campaign OS for smart distribution teams.",
                  profile_image_url: "https://example.com/dopamyn.png",
                  followers_count: 8200,
                },
              },
              {
                project_handle: "builderdao",
                total_campaigns: 4,
                total_participants: 180,
                total_rewards_distributed_usd: 2800,
                profile: {
                  name: "Builder DAO",
                  bio: "",
                  profile_image_url: null,
                  followers_count: null,
                },
              },
            ],
            has_next: false,
            total_count: 2,
          },
        ],
      },
      isLoading: false,
      fetchNextPage: vi.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    });
  });

  it("[home-page-host-cards-render-brand-api-data] renders campaign host cards directly from the campaign host api payload", async () => {
    render(React.createElement(HomePage));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Reach Out to Your Customers" }),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText("List of projects that have hosted ambassador outreach campaign"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "List your project" })).toBeInTheDocument();
    const dopamynHeading = screen.getByRole("heading", { name: "Dopamyn" });
    const dopamynCard = dopamynHeading.closest("a");

    expect(dopamynHeading).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Builder DAO" })).toBeInTheDocument();
    expect(screen.getByText("@dopamynhq")).toBeInTheDocument();
    expect(screen.getByText("Campaign OS for smart distribution teams.")).toBeInTheDocument();
    expect(screen.getByAltText("Dopamyn profile image")).toHaveAttribute(
      "src",
      "https://example.com/dopamyn.png",
    );
    expect(dopamynCard).not.toBeNull();
    expect(
      within(dopamynCard as HTMLElement).getByText("Web3 growth teams"),
    ).toBeInTheDocument();
    expect(
      within(dopamynCard as HTMLElement).getByText("Scaled audience"),
    ).toBeInTheDocument();
    expect(
      within(dopamynCard as HTMLElement).getByText("+1 more"),
    ).toBeInTheDocument();
    expect(within(dopamynCard as HTMLElement).getByText("$4,200")).toBeInTheDocument();
    expect(
      within(dopamynCard as HTMLElement).getByText("/ $5,200"),
    ).toBeInTheDocument();
    expect(
      within(dopamynCard as HTMLElement).getByText("240 of 540 people contacted"),
    ).toBeInTheDocument();
    expect(
      within(dopamynCard as HTMLElement).getByText("240 participants"),
    ).toBeInTheDocument();
    expect(screen.getByText("No project summary available yet.")).toBeInTheDocument();
    expect(
      within(dopamynCard as HTMLElement).queryByText("6 campaigns hosted"),
    ).not.toBeInTheDocument();
  });

  it("[home-page-host-card-links-to-project-icp-report] links each host card to the matching project icp coverage route", async () => {
    render(React.createElement(HomePage));

    const dopamynHeading = await screen.findByRole("heading", { name: "Dopamyn" });
    const dopamynCard = dopamynHeading.closest("a");

    expect(dopamynCard).not.toBeNull();
    expect(dopamynCard).toHaveAttribute("href", "/project/dopamynhq");
    expect(
      within(dopamynCard as HTMLElement).getByText("Open ICP coverage"),
    ).toBeInTheDocument();
  });

  it("[home-page-list-project-starts-new-project-onboarding] routes the list-your-project CTA into a fresh brand onboarding flow", async () => {
    const user = userEvent.setup();

    render(React.createElement(HomePage));

    await user.click(screen.getByRole("button", { name: "List your project" }));

    expect(mocks.push).toHaveBeenCalledWith(
      "/onboarding?mode=new-project&flow=brand&origin=%2Fhome",
    );
  });
});
