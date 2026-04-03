// @vitest-environment jsdom

import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import TargetUsersPage from "@/app/data-room/target-users/page";

describe("TargetUsersPage", () => {
  it(
    "[target-users-kpi-gap-actions] keeps a single primary CTA and updates it when the selected ranked action changes",
    () => {
      render(React.createElement(TargetUsersPage));

      expect(screen.getByRole("heading", { name: "ICP Coverage" })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "Other ranked actions" })).toBeInTheDocument();
      expect(screen.getAllByTestId("icp-action-card")).toHaveLength(6);

      const primaryCta = screen.getByTestId("icp-primary-cta");
      expect(primaryCta).toHaveTextContent("Launch DM campaign");
      expect(primaryCta).toHaveAttribute("href", "/studio/dm-actions");

      fireEvent.click(screen.getByRole("button", { name: /creator explainer burst/i }));

      expect(screen.getAllByText("Expected lift: +3.0 pts top-of-funnel ICP reach.").length).toBeGreaterThan(0);
      expect(screen.getByTestId("icp-primary-cta")).toHaveTextContent("Create creator campaign");
      expect(screen.getByTestId("icp-primary-cta")).toHaveAttribute(
        "href",
        "/studio/campaigns/create/new"
      );
    },
    10000
  );
});
