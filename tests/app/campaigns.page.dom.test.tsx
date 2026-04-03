// @vitest-environment jsdom

import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  QuestsClientFilter,
  getActionFilterParamForSelection,
} from "@/features/campaign/components/quests-client-filter";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  searchParams: new URLSearchParams(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/studio/campaigns",
  useRouter: () => ({
    push: mocks.push,
  }),
  useSearchParams: () => mocks.searchParams,
}));

describe("CampaignsPage", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.searchParams = new URLSearchParams();
  });

  it("[campaigns-page-default-active-without-concluded-toggle] keeps concluded campaigns toggle off by default", () => {
    render(React.createElement(QuestsClientFilter, {}));

    const toggle = screen.getByRole("switch", {
      name: /show concluded campaigns/i,
    });

    expect(toggle).toHaveAttribute("aria-checked", "false");
  });

  it("[campaigns-page-action-filter-default-all-actions] keeps all actions selected by default", () => {
    render(React.createElement(QuestsClientFilter, {}));

    expect(screen.getAllByText("All actions").length).toBeGreaterThan(0);
  });

  it("[campaigns-page-action-filter-select-dm-action] keeps dm_action as a query value while preserving existing params", () => {
    const params = new URLSearchParams("reward_system_filter=raffle");
    const nextActionFilter = getActionFilterParamForSelection("dm_action");

    if (nextActionFilter) {
      params.set("action_filter", nextActionFilter);
    } else {
      params.delete("action_filter");
    }

    expect(params.get("action_filter")).toBe("dm_action");
    expect(params.get("reward_system_filter")).toBe("raffle");
  });

  it("[campaigns-page-concluded-toggle-enables-ended-campaigns] sets status=all when enabling concluded campaigns", async () => {
    mocks.searchParams = new URLSearchParams("reward_system_filter=raffle");

    render(
      React.createElement(QuestsClientFilter, {
        statusParam: null,
        rewardSystemFilterParam: "raffle",
      }),
    );

    const toggle = screen.getByRole("switch", {
      name: /show concluded campaigns/i,
    });
    await userEvent.click(toggle);

    expect(mocks.push).toHaveBeenCalledTimes(1);
    const pushedUrl = String(mocks.push.mock.calls[0][0]);
    const params = new URLSearchParams(pushedUrl.split("?")[1] ?? "");

    expect(params.get("status")).toBe("all");
    expect(params.get("reward_system_filter")).toBe("raffle");
  });

  it("[campaigns-page-concluded-toggle-disables-ended-campaigns] removes status when disabling concluded campaigns", async () => {
    mocks.searchParams = new URLSearchParams("status=all&sort_by=ending_soon");

    render(
      React.createElement(QuestsClientFilter, {
        statusParam: "all",
        sortByParam: "ending_soon",
      }),
    );

    const toggle = screen.getByRole("switch", {
      name: /show concluded campaigns/i,
    });
    await userEvent.click(toggle);

    expect(mocks.push).toHaveBeenCalledTimes(1);
    const pushedUrl = String(mocks.push.mock.calls[0][0]);
    const params = new URLSearchParams(pushedUrl.split("?")[1] ?? "");

    expect(params.has("status")).toBe(false);
    expect(params.get("sort_by")).toBe("ending_soon");
  });
});
