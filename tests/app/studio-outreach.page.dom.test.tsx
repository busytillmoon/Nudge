// @vitest-environment jsdom

import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import StudioOutreachPage from "@/app/studio/outreach/page";
import StudioOutreachCreatePage from "@/app/studio/outreach/create/page";

vi.mock("@/components/KolListBuilder", () => ({
  default: ({
    existingList = [],
    onApply,
    onClose,
  }: {
    existingList?: Array<Record<string, unknown>>;
    onApply: (kols: Array<{ handle: string; name?: string }>) => void;
    onClose: () => void;
  }) => (
    <div>
      <p>Mock KolListBuilder</p>
      <p data-testid="mock-existing-list-count">{existingList.length}</p>
      <button
        type="button"
        onClick={() => {
          onApply([{ handle: "legend", name: "Legend" }]);
          onClose();
        }}
      >
        Apply mock list
      </button>
    </div>
  ),
}));

describe("Studio outreach page", () => {
  it("[studio-outreach-page-renders-hero-shell] renders the outreach hero with peer DM positioning, CTA buttons, and KPI cards", () => {
    render(React.createElement(StudioOutreachPage));

    expect(screen.getByLabelText("Outreach workspace")).toBeInTheDocument();
    expect(screen.getByText("Peer-to-peer DM campaigns")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /reach your icp through dms at scale/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /launch campaign/i })).toHaveAttribute(
      "href",
      "/studio/outreach/create"
    );
    expect(screen.getByRole("button", { name: /join as participant/i })).toBeInTheDocument();
    expect(screen.getByText("1,240+")).toBeInTheDocument();
    expect(screen.getByText("42%")).toBeInTheDocument();
    expect(screen.getByText("$0.10")).toBeInTheDocument();
  });
});

describe("Studio outreach create page", () => {
  it("[studio-outreach-create-step-one-layout] renders the step-one audience picker and tabbed message composer before the user can continue", async () => {
    const user = userEvent.setup();

    render(React.createElement(StudioOutreachCreatePage));

    expect(screen.getByText("Build your outreach audience and message")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Templates" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "AI Assist" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Write Manually" })).toBeInTheDocument();

    const continueButton = screen.getByRole("button", { name: /continue/i });
    expect(continueButton).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByText("Mock KolListBuilder")).toBeInTheDocument();
    expect(screen.getByTestId("mock-existing-list-count")).toHaveTextContent("0");

    await user.click(screen.getByRole("button", { name: "Apply mock list" }));

    expect(screen.getByText("@legend")).toBeInTheDocument();
    expect(continueButton).toBeDisabled();

    await user.click(
      screen.getByRole("button", { name: /direct intro/i })
    );
    expect(continueButton).toBeEnabled();
  });

  it("[studio-outreach-create-step-two-pricing-summary] lets the user advance to the pricing summary once audience and message are set", async () => {
    const user = userEvent.setup();

    render(React.createElement(StudioOutreachCreatePage));

    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(screen.getByRole("button", { name: "Apply mock list" }));
    await user.click(
      screen.getByRole("button", { name: /direct intro/i })
    );
    await user.click(screen.getByRole("button", { name: /continue/i }));

    expect(screen.getByLabelText("Outreach pricing step")).toBeInTheDocument();
    expect(screen.getByText("Pricing summary")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getAllByText("$0.20").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("$0.02")).toBeInTheDocument();
    expect(screen.getByText("$0.22")).toBeInTheDocument();
    expect(screen.getByText(/service fee \(10%\)/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /previous/i })).toBeEnabled();
  });
});
