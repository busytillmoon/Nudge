// @vitest-environment jsdom

import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ProjectHandlePage from "@/app/project/[handle]/page";

const mocks = vi.hoisted(() => ({
  useQuestsInfiniteQuery: vi.fn(),
}));

vi.mock("@/features/campaign/api", () => ({
  useQuestsInfiniteQuery: mocks.useQuestsInfiniteQuery,
}));

describe("ProjectHandlePage", () => {
  beforeEach(() => {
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

  it("[project-handle-defaults-to-icp-coverage-tab] renders the project page with the ICP coverage tab active by default", async () => {
    const ui = await ProjectHandlePage({
      params: Promise.resolve({ handle: "dopamynhq" }),
    });

    render(React.createElement(React.Fragment, null, ui));

    expect(screen.getByRole("heading", { name: "@dopamynhq" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "ICP Coverage" })).toHaveAttribute(
      "data-state",
      "active",
    );
    expect(
      screen.getByRole("heading", { name: "@dopamynhq ICP Coverage" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Campaign host @dopamynhq")).toBeInTheDocument();
  });

  it("[project-handle-target-token-buyers-reuses-icp-ui] switches the second tab to the same report ui with target-token-buyer copy", async () => {
    const user = userEvent.setup();
    const ui = await ProjectHandlePage({
      params: Promise.resolve({ handle: "dopamynhq" }),
    });

    render(React.createElement(React.Fragment, null, ui));

    await user.click(screen.getByRole("tab", { name: "Target Token Buyers" }));

    expect(
      screen.getByRole("heading", { name: "@dopamynhq Target Token Buyers" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Measure how much of @dopamynhq's ideal token-buyer market is already within reach, then launch the action most likely to close the gap.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByTestId("icp-primary-cta")).toHaveTextContent(
      "Launch DM campaign",
    );
  });

  it("[project-handle-live-campaigns-tab-renders-host-campaigns] renders the host's live campaign cards inside the live campaigns tab", async () => {
    const user = userEvent.setup();
    const ui = await ProjectHandlePage({
      params: Promise.resolve({ handle: "dopamynhq" }),
    });

    render(React.createElement(React.Fragment, null, ui));

    await user.click(screen.getByRole("tab", { name: "Live Campaigns" }));

    expect(
      screen.getByRole("heading", { name: "@dopamynhq Live Campaigns" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Dopamyn spring launch sprint")).toBeInTheDocument();
    expect(screen.getByText("Dopamyn creator quest wave")).toBeInTheDocument();
    expect(screen.getAllByText("Active").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /Dopamyn spring launch sprint/i })).toHaveAttribute(
      "href",
      "/studio/campaigns/quest-1",
    );
  });
});
