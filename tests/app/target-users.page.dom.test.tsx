// @vitest-environment jsdom

import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TargetUsersPage from "@/app/data-room/target-users/page";

describe("TargetUsersPage", () => {
  it("[target-users-kpi-gap-actions] keeps a single primary CTA aligned to the top-ranked action", () => {
    render(React.createElement(TargetUsersPage));

    expect(
      screen.getByRole("heading", { name: /Your target map/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Other ranked actions" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Recent activity" })).not.toBeInTheDocument();

    const primaryCta = screen.getByTestId("icp-primary-cta");
    expect(primaryCta).toHaveTextContent(/Start outreach/i);
    expect(primaryCta).toHaveAttribute("href", "/studio/dm-actions");
    expect(screen.getByTestId("icp-coverage-summary-card")).toBeInTheDocument();
    expect(screen.getByText("2 Core Personas")).toBeInTheDocument();
    expect(screen.getByText("2 Exclusions")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "How we find them" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Launch actions" })).toBeInTheDocument();
  });

  it("[target-users-console-controls] switches the active persona and toggles editable targeting chips", async () => {
    const user = userEvent.setup();

    render(React.createElement(TargetUsersPage));

    const lockedTarget = screen.getByRole("status");
    expect(lockedTarget).toHaveTextContent("Web3 Growth Operator");

    await user.click(screen.getByRole("button", { name: /Activate creators/i }));
    expect(lockedTarget).toHaveTextContent("Web3 Creator");

    const roleSignal = screen.getByRole("button", { name: /Role contains/i });
    expect(roleSignal).toHaveTextContent("Founder / Growth");
    expect(roleSignal).toHaveAttribute("aria-pressed", "false");

    await user.click(roleSignal);
    expect(roleSignal).toHaveTextContent("Operator / BD");
    expect(roleSignal).toHaveAttribute("aria-pressed", "true");
  });
});
