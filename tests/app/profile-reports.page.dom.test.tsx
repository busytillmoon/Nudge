// @vitest-environment jsdom

import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import ProfileReportsPage from "@/app/profile-reports/page";

const mocks = vi.hoisted(() => ({
  competitorsData: {
    competitors: [{ handle: "rival_one" }, { handle: "rival_two" }],
  },
  audiencesData: {
    audiences: [{ short_id: "aud_1" }, { short_id: "aud_2" }],
  },
  workflowsData: [{ id: "wf_1" }],
  canAccessTargetTokenBuyers: false,
}));

vi.mock("@/features/competitors/api", () => ({
  useCompetitors: () => ({ data: mocks.competitorsData }),
}));

vi.mock("@/features/audiences/api", () => ({
  useAudiencesList: () => ({ data: mocks.audiencesData }),
}));

vi.mock("@/features/workflows", () => ({
  useWorkflows: () => ({ data: mocks.workflowsData }),
}));

vi.mock("@/features/profile-reports/access", () => ({
  useProfileReportAccessState: () => ({
    canAccessTargetTokenBuyers: mocks.canAccessTargetTokenBuyers,
  }),
}));

describe("ProfileReportsPage", () => {
  beforeEach(() => {
    mocks.competitorsData = {
      competitors: [{ handle: "rival_one" }, { handle: "rival_two" }],
    };
    mocks.audiencesData = {
      audiences: [{ short_id: "aud_1" }, { short_id: "aud_2" }],
    };
    mocks.workflowsData = [{ id: "wf_1" }];
    mocks.canAccessTargetTokenBuyers = false;
    document.documentElement.style.setProperty("--app-sticky-top", "64px");
  });

  it(
    "[profile-reports-founder-journey-layout] keeps every stage visible while showing the full report roadmap inside each stage section",
    () => {
    mocks.competitorsData = { competitors: [] };
    mocks.workflowsData = [];

    render(React.createElement(ProfileReportsPage));

    expect(screen.getByTestId("reports-hero")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Profile Reports" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Your growth roadmap: what to do next, why it matters, and how it’s going."
      )
    ).toBeInTheDocument();
    expect(screen.queryByTestId("roadmap-summary-card")).not.toBeInTheDocument();
    expect(screen.getAllByTestId("guided-stage-card")).toHaveLength(5);
    expect(screen.getAllByTestId("guided-stage-toggle")).toHaveLength(5);
    expect(screen.getAllByTestId("journey-stage-section")).toHaveLength(5);
    expect(screen.getAllByTestId("guided-topic-card")).toHaveLength(15);
    expect(screen.getByRole("heading", { name: "Find Your Market" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Today's priorities" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Agent activity" })).toBeInTheDocument();
    },
    15000
  );

  it("[profile-reports-start-here-decision-loop] gives onboarded users the compact KPI brief without losing the journey structure", () => {
    render(React.createElement(ProfileReportsPage));

    expect(screen.getAllByTestId("operator-kpi-card")).toHaveLength(3);
    expect(screen.getAllByTestId("guided-stage-card")).toHaveLength(5);
    expect(screen.getAllByTestId("guided-topic-card")).toHaveLength(15);
    expect(screen.getAllByTestId("journey-stage-section")).toHaveLength(5);
    expect(screen.getByText("What moved today")).toBeInTheDocument();
    expect(screen.getByText("Today's priorities")).toBeInTheDocument();
    expect(screen.getByText("Agent activity")).toBeInTheDocument();
    expect(screen.getByText("Benchmark check complete")).toBeInTheDocument();
  });

  it("[profile-reports-guided-setup-states] keeps setup gaps contextual instead of falling back to generic locked cards", () => {
    mocks.competitorsData = { competitors: [] };
    mocks.workflowsData = [];

    render(React.createElement(ProfileReportsPage));

    expect(
      screen.getByText(
        "Your growth roadmap: what to do next, why it matters, and how it’s going."
      )
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Find Your Market" })).toBeInTheDocument();
    expect(screen.getByText("No benchmark set yet")).toBeInTheDocument();
    expect(screen.queryByText("Locked reports")).not.toBeInTheDocument();
  });

  it("[profile-reports-stage-section-expand-collapse] lets the user collapse a stage while keeping the stage itself visible in the roadmap", () => {
    mocks.competitorsData = { competitors: [] };
    mocks.workflowsData = [];

    render(React.createElement(ProfileReportsPage));

    expect(screen.getAllByTestId("guided-topic-card")).toHaveLength(15);

    fireEvent.click(screen.getAllByTestId("guided-stage-toggle")[0]);

    expect(screen.getAllByTestId("guided-topic-card")).toHaveLength(12);
    expect(screen.getByRole("heading", { name: "Find Your Market" })).toBeInTheDocument();
    expect(screen.getByText("See reports")).toBeInTheDocument();
    expect(screen.getAllByText("1 ready now").length).toBeGreaterThan(0);
  });

  it("[profile-reports-topic-hover-detail] opens educational detail only from the why-it-matters trigger and hides it after leaving the card", () => {
    mocks.competitorsData = { competitors: [] };
    mocks.workflowsData = [];
    render(React.createElement(ProfileReportsPage));

    const firstTopicCard = screen.getAllByTestId("guided-topic-card")[0];
    const firstTopicTrigger = screen.getAllByTestId(
      "guided-topic-detail-trigger"
    )[0];
    const firstTopicRegion = screen.getAllByTestId("guided-topic-detail-region")[0];

    expect(screen.queryByTestId("guided-topic-detail")).not.toBeInTheDocument();

    fireEvent.pointerEnter(firstTopicCard);
    expect(screen.queryByTestId("guided-topic-detail")).not.toBeInTheDocument();

    fireEvent.pointerEnter(firstTopicTrigger);
    const detail = screen.getByTestId("guided-topic-detail");
    expect(detail).toBeInTheDocument();
    expect(detail).toHaveTextContent(
      "If the right people are not within reach, every later growth move gets harder and more expensive."
    );
    expect(detail).toHaveTextContent(
      "A growing pool of warm accounts, with more of them contacted and replying each week."
    );

    fireEvent.pointerLeave(firstTopicRegion);
    expect(screen.queryByTestId("guided-topic-detail")).not.toBeInTheDocument();
  });

  it("[profile-reports-stage-rail-scroll-nav] uses the stage rail as a navigator that scrolls to the matching stage section", () => {
    const scrollToSpy = vi.fn();
    window.scrollTo = scrollToSpy;
    Object.defineProperty(window, "scrollY", {
      configurable: true,
      value: 180,
    });

    if (typeof window.matchMedia !== "function") {
      Object.defineProperty(window, "matchMedia", {
        configurable: true,
        value: vi.fn().mockReturnValue({
          matches: false,
          media: "",
          onchange: null,
          addListener: vi.fn(),
          removeListener: vi.fn(),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn(),
        }),
      });
    }

    render(React.createElement(ProfileReportsPage));

    const stageNav = screen.getByTestId("journey-stage-nav");
    vi.spyOn(stageNav, "getBoundingClientRect").mockReturnValue({
      width: 1180,
      height: 92,
      top: 0,
      left: 0,
      right: 1180,
      bottom: 92,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);

    const sections = screen.getAllByTestId("journey-stage-section");
    vi.spyOn(sections[3], "getBoundingClientRect").mockReturnValue({
      width: 860,
      height: 540,
      top: 640,
      left: 0,
      right: 860,
      bottom: 1180,
      x: 0,
      y: 640,
      toJSON: () => ({}),
    } as DOMRect);

    const stageButtons = screen.getAllByTestId("guided-stage-card");
    fireEvent.click(stageButtons[3]);

    expect(stageButtons[3]).toHaveAttribute("aria-current", "step");
    expect(stageButtons[3]).toHaveAttribute("aria-controls", "stage-sales-bd");
    expect(scrollToSpy).toHaveBeenCalledWith({
      top: 644,
      behavior: "smooth",
    });
  });

  it("[profile-reports-stage-rail-scroll-sync] updates the selected stage as the reader scrolls through the roadmap", async () => {
    mocks.competitorsData = { competitors: [] };
    mocks.workflowsData = [];

    const originalWindowRequestAnimationFrame = window.requestAnimationFrame;
    const originalWindowCancelAnimationFrame = window.cancelAnimationFrame;
    const originalGlobalRequestAnimationFrame = globalThis.requestAnimationFrame;
    const originalGlobalCancelAnimationFrame = globalThis.cancelAnimationFrame;

    const requestAnimationFrameMock = ((callback: FrameRequestCallback) => {
      return setTimeout(() => callback(0), 0) as unknown as number;
    }) as typeof window.requestAnimationFrame;
    const cancelAnimationFrameMock = ((id: number) => {
      clearTimeout(id);
    }) as typeof window.cancelAnimationFrame;

    window.requestAnimationFrame = requestAnimationFrameMock;
    window.cancelAnimationFrame = cancelAnimationFrameMock;
    globalThis.requestAnimationFrame = requestAnimationFrameMock;
    globalThis.cancelAnimationFrame = cancelAnimationFrameMock;

    try {
      render(
        React.createElement(
          "main",
          { className: "overflow-y-auto" },
          React.createElement(ProfileReportsPage)
        )
      );

      const scrollContainer = document.querySelector("main") as HTMLElement;
      expect(scrollContainer).toBeInTheDocument();

      const stageNav = screen.getByTestId("journey-stage-nav");
      vi.spyOn(stageNav, "getBoundingClientRect").mockReturnValue({
        width: 1180,
        height: 60,
        top: 0,
        left: 0,
        right: 1180,
        bottom: 60,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect);

      const sections = screen.getAllByTestId("journey-stage-section");
      const sectionTops = [360, 980, 1600, 2220, 2840];

      sections.forEach((section, index) => {
        vi.spyOn(section, "getBoundingClientRect").mockImplementation(
          () =>
            ({
              width: 860,
              height: 540,
              top: sectionTops[index],
              left: 0,
              right: 860,
              bottom: sectionTops[index] + 540,
              x: 0,
              y: sectionTops[index],
              toJSON: () => ({}),
            }) as DOMRect
        );
      });

      await act(async () => {
        fireEvent.scroll(scrollContainer);
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      expect(screen.getAllByTestId("guided-stage-card")[0]).toHaveAttribute(
        "aria-current",
        "step"
      );

      sectionTops.splice(0, sectionTops.length, -940, -360, -40, 108, 820);
      await act(async () => {
        fireEvent.scroll(scrollContainer);
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      expect(screen.getAllByTestId("guided-stage-card")[3]).toHaveAttribute(
        "aria-current",
        "step"
      );
      expect(screen.getAllByTestId("guided-stage-card")[0]).not.toHaveAttribute(
        "aria-current",
        "step"
      );
    } finally {
      window.requestAnimationFrame = originalWindowRequestAnimationFrame;
      window.cancelAnimationFrame = originalWindowCancelAnimationFrame;
      globalThis.requestAnimationFrame = originalGlobalRequestAnimationFrame;
      globalThis.cancelAnimationFrame = originalGlobalCancelAnimationFrame;
    }
  });
});
