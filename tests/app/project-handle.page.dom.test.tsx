// @vitest-environment jsdom

import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ProjectHandlePage from "@/app/project/[handle]/page";

const mocks = vi.hoisted(() => ({
  useQuestsInfiniteQuery: vi.fn(),
  getBrandByHandle: vi.fn(),
  getCreatorByHandle: vi.fn(),
}));

vi.mock("@/features/campaign/api", () => ({
  useQuestsInfiniteQuery: mocks.useQuestsInfiniteQuery,
}));

vi.mock("@/features/studio/api", () => ({
  getBrandByHandle: mocks.getBrandByHandle,
  getCreatorByHandle: mocks.getCreatorByHandle,
}));

describe("ProjectHandlePage", () => {
  beforeEach(() => {
    mocks.getBrandByHandle.mockReset().mockResolvedValue({
      project_handle: "dopamynhq",
      total_campaigns: 2,
      total_participants: 100,
      total_rewards_distributed_usd: 0,
      profile: {
        name: "Dopamyn",
        profile_image_url: "https://pbs.twimg.com/profile_images/test/avatar.png",
      },
    });
    mocks.getCreatorByHandle.mockReset().mockResolvedValue(null);
    mocks.useQuestsInfiniteQuery.mockReset().mockReturnValue({
      data: {
        pages: [
          [
            {
              id: "quest-1",
              sharable_id: "quest-1",
              creator_x_handle: "dopamynhq",
              title: "Dopamyn spring launch sprint",
              reward_pool: 1200,
              total_participants: 320,
              total_users_to_reward: 120,
              total_claimed: 44,
              tasks: [{ task_id: "task-1" }],
            },
            {
              id: "quest-2",
              sharable_id: "quest-2",
              creator_x_handle: "dopamynhq",
              title: "Dopamyn creator quest wave",
              reward_pool: 800,
              total_participants: 210,
              total_users_to_reward: 80,
              total_claimed: 24,
              tasks: [{ task_id: "task-2" }, { task_id: "task-3" }],
            },
          ],
        ],
      },
      isLoading: false,
      hasNextPage: false,
      isFetchingNextPage: false,
      fetchNextPage: vi.fn(),
    });
  });

  it("[project-handle-stacked-coverage-sections] renders hero summary card and ICP or token buyer table tabs", async () => {
    const ui = await ProjectHandlePage({
      params: Promise.resolve({ handle: "dopamynhq" }),
    });

    render(React.createElement(React.Fragment, null, ui));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Dopamyn" })).toBeInTheDocument();
    });
    expect(screen.getByRole("img", { name: "Dopamyn" })).toHaveAttribute(
      "src",
      "https://pbs.twimg.com/profile_images/test/avatar.png",
    );
    expect(screen.getByTestId("project-coverage-hero")).toBeInTheDocument();
    expect(screen.getByTestId("icp-coverage-summary-card")).toBeInTheDocument();
    expect(screen.getByText("Warm ICP accounts")).toBeInTheDocument();
    expect(screen.getByText("Untouched ICP gap")).toBeInTheDocument();
    expect(screen.getByText("They match your target")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "ICP Coverage" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Token buyers" })).toBeInTheDocument();
    expect(screen.getByTestId("project-audience-table-tabs")).toBeInTheDocument();
    expect(screen.getByText("@vitalik_dev")).toBeInTheDocument();
    expect(screen.getAllByText(/You have .* accounts to reach/).length).toBe(1);
    expect(
      within(screen.getByTestId("project-coverage-hero")).getByText(/~\d+% reached/),
    ).toHaveClass("text-red");
    expect(screen.getByTestId("icp-primary-cta")).toHaveTextContent(/Start outreach/i);
    expect(screen.queryByRole("heading", { name: "@dopamynhq ICP Coverage" })).not.toBeInTheDocument();
  });

  it("[project-handle-token-buyers-tab-tooltip] shows token-buyer copy in the info tooltip on the token buyers tab", async () => {
    const user = userEvent.setup();
    const ui = await ProjectHandlePage({
      params: Promise.resolve({ handle: "dopamynhq" }),
    });

    render(React.createElement(React.Fragment, null, ui));

    await waitFor(() => {
      expect(screen.getByTestId("project-audience-table-tabs")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("tab", { name: "Token buyers" }));
    expect(screen.getByText("@whale_watch_eth")).toBeInTheDocument();
    expect(screen.queryByText("@vitalik_dev")).not.toBeInTheDocument();

    await user.hover(screen.getByTestId("project-audience-table-tooltip-trigger"));
    expect(
      await screen.findByRole("tooltip", {
        name: /Measure how much of @dopamynhq's ideal token-buyer market is already within reach/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("icp-primary-cta")).toHaveTextContent(/Start outreach/i);
  });

  it("[project-handle-live-campaigns-dm-style-rows] renders the host's live campaigns as stacked rows", async () => {
    const ui = await ProjectHandlePage({
      params: Promise.resolve({ handle: "dopamynhq" }),
    });

    render(React.createElement(React.Fragment, null, ui));

    await waitFor(() => {
      expect(screen.getByTestId("project-live-campaigns-section")).toBeInTheDocument();
    });

    expect(screen.getByRole("heading", { name: "Live campaigns" })).toBeInTheDocument();
    expect(screen.getByText("Dopamyn spring launch sprint")).toBeInTheDocument();
    expect(screen.getByText("Dopamyn creator quest wave")).toBeInTheDocument();
    expect(screen.getAllByText("Active").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /Dopamyn spring launch sprint/i })).toHaveAttribute(
      "href",
      "/studio/campaigns/quest-1",
    );
  });
});
