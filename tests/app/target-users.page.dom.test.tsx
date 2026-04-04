// @vitest-environment jsdom

import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import TargetUsersPage from "@/app/data-room/target-users/page";

const mocks = vi.hoisted(() => ({
  getIcpDirectoryFilters: vi.fn(),
}));

vi.mock("@/features/onboarding/api", async () => {
  const actual = await vi.importActual<typeof import("@/features/onboarding/api")>(
    "@/features/onboarding/api"
  );

  return {
    ...actual,
    getIcpDirectoryFilters: mocks.getIcpDirectoryFilters,
  };
});

describe("TargetUsersPage", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/data-room/target-users");
    window.sessionStorage.clear();
    mocks.getIcpDirectoryFilters.mockReset().mockResolvedValue({
      success: true,
      status: 200,
      data: {
        handle: "dopamyn_fun",
        bioSearchQuery: "founder,growth,Web3,DeFi,trader,crypto VC",
        accountCount: 4821,
        modelUsed: "gemini-2.5-flash",
        generatedAt: "2026-04-04T09:32:50Z",
        source: "cache",
      },
    });
  });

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

  it("[target-users-hackathon-icp-render] renders stored hackathon ICP data and the ready directory filters payload", async () => {
    window.history.replaceState(
      {},
      "",
      "/data-room/target-users?source=hackathon&handle=dopamyn_fun"
    );
    window.sessionStorage.setItem(
      "hackathon-icp:dopamyn_fun",
      JSON.stringify({
        handle: "dopamyn_fun",
        generatedAt: "2026-04-04T09:32:50Z",
        modelUsed: "gemini-2.5-flash",
        sourceProvider: "gemini",
        icp: {
          project_overview: {
            project_name: "Dopamyn",
            one_line_description: "AI-guided growth engine for Web3 brands and creator-driven campaigns.",
            category: "Web3 Marketing",
            stage: "Growth",
            key_differentiators: ["AI-assisted ICP discovery"],
          },
          personas: [
            {
              persona_id: "p1",
              persona_label: "Web3 Growth-Focused Founder / Marketing Lead",
              description: "Early to mid-stage Web3 operators looking for scalable growth.",
              estimated_audience_size: "Medium",
              conversion_likelihood: "High",
              pain_points: ["Campaign ROI is difficult to prove in Web3."],
              behavioral_signals: {
                twitter_bio_keywords: ["Founder", "Growth", "Web3"],
              },
            },
          ],
          anti_icp: [
            {
              label: "Traditional Web2 Marketer",
              description: "Low crypto-native context.",
              why_not_target: ["Requires too much education."],
            },
          ],
          primary_channels: [
            {
              channel: "Twitter/X",
              priority: "high",
              rationale: "Strong audience-fit signals already show up on X.",
            },
          ],
          keyword_universe: {
            primary_keywords: ["Web3 marketing", "creator campaigns"],
            hashtags: ["#Web3Marketing"],
          },
          content_themes: [
            {
              theme: "Campaign ROI and Attribution",
              description: "Show how growth teams can connect execution to measurable outcomes.",
              content_formats: ["Thread"],
            },
          ],
          confidence: {
            overall_score: 0.82,
            reasons: ["The project looks crypto-native."],
            data_gaps: ["No live follower overlap yet."],
          },
          positioning_statement:
            "Dopamyn helps Web3 teams turn audience attention into measurable growth.",
        },
        directoryFilters: {
          status: "pending",
        },
      })
    );

    render(React.createElement(TargetUsersPage));

    expect(
      await screen.findByRole("heading", { name: "@dopamyn_fun ICP Coverage" })
    ).toBeInTheDocument();
    expect(screen.getByText("Hackathon ICP")).toBeInTheDocument();
    expect(screen.getByText("Directory filters")).toBeInTheDocument();
    expect(await screen.findByText(/~4,821 matching accounts/i)).toBeInTheDocument();
    expect(screen.getByText("founder,growth,Web3,DeFi,trader,crypto VC")).toBeInTheDocument();
    expect(screen.getByText("Web3 Growth-Focused Founder / Marketing Lead")).toBeInTheDocument();
    expect(screen.getByText("Traditional Web2 Marketer")).toBeInTheDocument();
    expect(mocks.getIcpDirectoryFilters.mock.calls[0]?.[0]).toEqual("dopamyn_fun");
  });
});
