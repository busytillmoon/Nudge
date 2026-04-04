// @vitest-environment jsdom

import React from "react";
import { render, screen } from "@testing-library/react";
import TargetUsersPage from "@/app/data-room/target-users/page";

describe("TargetUsersPage", () => {
  it("[target-users-kpi-gap-actions] keeps a single primary CTA aligned to the top-ranked action", () => {
    render(React.createElement(TargetUsersPage));

    expect(
      screen.getByRole("heading", { name: /You have .* accounts to reach/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Other ranked actions" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Recent activity" })).not.toBeInTheDocument();

    const primaryCta = screen.getByTestId("icp-primary-cta");
    expect(primaryCta).toHaveTextContent(/Start outreach/i);
    expect(primaryCta).toHaveAttribute("href", "/studio/dm-actions");
    expect(screen.getByTestId("icp-coverage-summary-card")).toBeInTheDocument();
    expect(screen.getByText("Warm ICP accounts")).toBeInTheDocument();
    expect(screen.getByText("Untouched ICP gap")).toBeInTheDocument();
  });
});
