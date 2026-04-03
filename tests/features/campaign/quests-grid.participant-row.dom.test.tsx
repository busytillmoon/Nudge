// @vitest-environment jsdom

import React from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QuestsGrid } from "@/features/campaign/components/quests-grid";
import type { Quest } from "@/lib/types";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  openWalletDialog: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mocks.push,
  }),
}));

vi.mock("@/contexts/WalletDialogContext", () => ({
  useWalletDialog: () => ({
    openWalletDialog: mocks.openWalletDialog,
  }),
}));

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}));

function buildLiveQuest(overrides: Partial<Quest> = {}): Quest {
  const start = new Date(Date.now() - 86_400_000).toISOString();
  const end = new Date(Date.now() + 86_400_000 * 7).toISOString();
  return {
    sharable_id: "q-test",
    id: "quest-id-1",
    creator_x_handle: "creator",
    title: "Quest grid participant row test campaign",
    reward_pool: 100,
    total_users_to_reward: 10,
    start_date: start,
    end_date: end,
    tasks: [
      {
        task_id: "t1",
        task_type: "follow",
        task_follow_handle: "someone",
      },
    ],
    reward_system: "first_come",
    status: "active",
    created_at: start,
    updated_at: start,
    chain: "base",
    total_participants: 0,
    ...overrides,
  };
}

describe("QuestsGrid", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.openWalletDialog.mockReset();
    vi.stubGlobal(
      "IntersectionObserver",
      class IntersectionObserver {
        disconnect() {}
        observe() {}
        unobserve() {}
      },
    );
  });

  it("[quests-grid-participant-row-no-invisible-sf-symbol-img] renders the participant count row without the light-theme-invisible person.2.fill asset", () => {
    const quest = buildLiveQuest();
    const noop = () => {};

    const { container } = render(
      <QuestsGrid
        quests={[quest]}
        loading={false}
        user={{ evm_wallet: "0x1" }}
        isUserEligible={() => true}
        getEligibilityReason={() => null}
        openTaskModal={noop}
        hasUnderReviewTask={() => false}
        verifyingQuestId={null}
        login={noop}
        isProcessing={false}
        openingTaskModalQuestId={null}
        hasMore={false}
        onLoadMore={noop}
        handleSort={noop}
        getSortIcon={() => null}
      />,
    );

    expect(
      container.querySelector('img[src="/icons/person.2.fill.svg"]'),
    ).toBeNull();
    expect(screen.getByText("Quest grid participant row test campaign")).toBeInTheDocument();
  });

  it("[quests-grid-mobile-two-column-layout] uses a two-column grid for the default breakpoint so two cards fit per row on mobile widths", () => {
    const quest = buildLiveQuest();
    const noop = () => {};

    const { container } = render(
      <QuestsGrid
        quests={[quest]}
        loading={false}
        user={{ evm_wallet: "0x1" }}
        isUserEligible={() => true}
        getEligibilityReason={() => null}
        openTaskModal={noop}
        hasUnderReviewTask={() => false}
        verifyingQuestId={null}
        login={noop}
        isProcessing={false}
        openingTaskModalQuestId={null}
        hasMore={false}
        onLoadMore={noop}
        handleSort={noop}
        getSortIcon={() => null}
      />,
    );

    const grid = container.querySelector(".mb-8.grid");
    expect(grid).toBeTruthy();
    expect(grid?.className).toContain("grid-cols-2");
  });

  it("[quests-grid-wide-max-three-columns] never switches to a four-column grid on extra-wide breakpoints", () => {
    const quest = buildLiveQuest();
    const noop = () => {};

    const { container } = render(
      <QuestsGrid
        quests={[quest]}
        loading={false}
        user={{ evm_wallet: "0x1" }}
        isUserEligible={() => true}
        getEligibilityReason={() => null}
        openTaskModal={noop}
        hasUnderReviewTask={() => false}
        verifyingQuestId={null}
        login={noop}
        isProcessing={false}
        openingTaskModalQuestId={null}
        hasMore={false}
        onLoadMore={noop}
        handleSort={noop}
        getSortIcon={() => null}
      />,
    );

    const grid = container.querySelector(".mb-8.grid");
    expect(grid?.className).toContain("lg:grid-cols-3");
    expect(grid?.className).not.toMatch(/(?:^|\s)xl:grid-cols-4(?:\s|$)/);
  });

  it("[quests-grid-event-style-card-hosted-by-winners] shows hosted-by host, task summary line, participants count, and winners fraction like the event-card layout", () => {
    const quest = buildLiveQuest({
      creator_x_handle: "alice_host",
      total_participants: 50,
      total_claimed: 4,
      total_users_to_reward: 10,
    });
    const noop = () => {};

    render(
      <QuestsGrid
        quests={[quest]}
        loading={false}
        user={{ evm_wallet: "0x1" }}
        isUserEligible={() => true}
        getEligibilityReason={() => null}
        openTaskModal={noop}
        hasUnderReviewTask={() => false}
        verifyingQuestId={null}
        login={noop}
        isProcessing={false}
        openingTaskModalQuestId={null}
        hasMore={false}
        onLoadMore={noop}
        handleSort={noop}
        getSortIcon={() => null}
      />,
    );

    expect(screen.getByText(/hosted by/i)).toBeInTheDocument();
    expect(screen.getByText("@alice_host")).toBeInTheDocument();
    expect(screen.getByText("1 task")).toBeInTheDocument();
    expect(screen.getByText("FCFS")).toBeInTheDocument();
    expect(screen.getByText(/50 participants/)).toBeInTheDocument();
    expect(screen.getByText(/4\/10 winners/)).toBeInTheDocument();
  });
});
