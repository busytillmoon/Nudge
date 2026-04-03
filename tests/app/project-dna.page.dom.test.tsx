// @vitest-environment jsdom

import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import ProfileDnaPageClient from "@/features/profile-dna/components/ProfileDnaPageClient";
import { getProjectProfileSummaryData } from "@/features/project/api/profile-summary";

const mocks = vi.hoisted(() => ({
  useProfileDNA: vi.fn(),
  fetchProjectDnaSummaryViaRoute: vi.fn(),
}));

vi.mock("@/features/profile-dna/useProfileDNA", () => ({
  useProfileDNA: mocks.useProfileDNA,
}));

vi.mock("@/features/project/api/project-dna", () => ({
  fetchProjectDnaSummaryViaRoute: mocks.fetchProjectDnaSummaryViaRoute,
}));

describe("Project DNA page", () => {
  beforeEach(() => {
    mocks.fetchProjectDnaSummaryViaRoute.mockResolvedValue(null);
    mocks.useProfileDNA.mockReturnValue({
      isLoading: false,
      onboardingState: {
        flowType: "brand",
        brandType: "brand-project",
        goals: ["community-growth", "token-launch"],
        narratives: ["aiagent", "socialfi"],
        token: {
          tokenStatus: "post-tge",
          ticker: "DOPE",
          cashtag: "DOPE",
          blockchain: "Base",
          contractAddress: "0x123",
        },
        socialLinks: {
          website: "https://dopamyn.fun",
          telegram: "https://t.me/dopamyn",
        },
      },
      dna: { sections: [] },
    });
  });

  it("[project-dna-page-wikipedia-text-layout] renders the wikipedia-style text layout with merged profile facts", () => {
    render(<ProfileDnaPageClient profileHandle="dopamyn_fun" />);

    expect(
      screen.getByRole("heading", { name: "@dopamyn_fun Profile Summary" })
    ).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Contents" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Profile facts" })).toHaveAttribute(
      "href",
      "#profile-facts"
    );
    expect(screen.getByRole("heading", { name: "Profile facts" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /back/i })).not.toBeInTheDocument();
  });

  it("[project-dna-page-onboarding-categories-from-api] merges system and onboarding values into source-aware profile facts rows", () => {
    render(<ProfileDnaPageClient profileHandle="dopamyn_fun" />);

    expect(screen.getByText("Source")).toBeInTheDocument();
    expect(screen.getAllByText("Narratives").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Both").length).toBeGreaterThan(0);
    expect(screen.getAllByText("User").length).toBeGreaterThan(0);
    expect(screen.getAllByText("System").length).toBeGreaterThan(0);
    expect(screen.getByText(/System also identified:/i)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Onboarding goals" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Onboarding token" })).not.toBeInTheDocument();
  });

  it("[project-dna-page-sources-reference-links] renders deduplicated source references with tweet links", () => {
    render(<ProfileDnaPageClient profileHandle="dopamyn_fun" />);

    expect(screen.getByRole("heading", { name: "Sources" })).toBeInTheDocument();
    expect(screen.getByText(/Product: Dopamyn Platform \(Quests\)/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Product: Dopamyn Platform \(Quests\)/i })
    ).toHaveAttribute("href", "https://x.com/i/status/2035282975504601230");
    expect(
      screen.getByRole("link", { name: /Competition Prize \(Cypherpunk Demo Day\)/i })
    ).toBeInTheDocument();
  });

  it("[project-dna-page-onboarding-missing-state-cta] shows missing rows with a direct onboarding-edit link when user input is absent", () => {
    mocks.useProfileDNA.mockReturnValue({
      isLoading: false,
      onboardingState: {},
      dna: { sections: [] },
    });

    render(<ProfileDnaPageClient profileHandle="dopamyn_fun" />);

    expect(screen.getByRole("heading", { name: "Profile facts" })).toBeInTheDocument();
    expect(screen.getAllByText("Missing").length).toBeGreaterThan(0);
    const onboardingLinks = screen.getAllByRole("link", { name: "Fill onboarding details" });
    expect(onboardingLinks.length).toBeGreaterThan(0);
    expect(onboardingLinks[0]).toHaveAttribute("href", "/onboarding?origin=%2Fprofile-dna");
  });

  it("[project-dna-page-prefers-live-project-summary] replaces the fallback summary with live Project DNA when the local API returns a project payload", async () => {
    mocks.fetchProjectDnaSummaryViaRoute.mockResolvedValue({
      ...getProjectProfileSummaryData("dopamyn_fun"),
      core_technology: {
        ...getProjectProfileSummaryData("dopamyn_fun").core_technology,
        product_ecosystem: [
          {
            name: "Live Platform",
            description: "Fetched from the local Project DNA adapter route.",
            reference: {
              posted: "2026-03-26",
              tweetId: "999999999999999999",
            },
          },
        ],
      },
    });

    render(<ProfileDnaPageClient profileHandle="dopamyn_fun" />);

    await waitFor(() => {
      expect(screen.getAllByText(/Live Platform/).length).toBeGreaterThan(1);
    });
  });

  it("[project-dna-page-falls-back-to-backend-source-rows] renders source cards from live backend metadata when embedded tweet references are absent", async () => {
    mocks.fetchProjectDnaSummaryViaRoute.mockResolvedValue({
      handle: "askroger_ai",
      one_line_description: "The AI+Data Backbone of Web3.",
      narratives: ["ai", "web3"],
      __projectDnaMeta: {
        sourceProvider: "gemini",
        modelUsed: "gemini-2.5-flash",
        summaryShape: "legacy_curated_data_v1",
        sourceRows: [
          {
            id: "source-website",
            sourceType: "website_scrape",
            sourceUrl: "https://askroger.ai/",
            fetchedAt: "2026-03-28T08:01:31.704Z",
            payload: {
              title: "askRoger",
            },
          },
          {
            id: "source-directory",
            sourceType: "directory_profile",
            sourceUrl: "https://api.test.dopamyn.fun/user/search-authors?search_term=askroger_ai",
            fetchedAt: "2026-03-28T08:01:31.704Z",
            payload: {
              title: "Askroger Ai",
            },
          },
        ],
      },
    });

    render(<ProfileDnaPageClient profileHandle="askroger_ai" />);

    await waitFor(() => {
      expect(screen.getByText("Provider: gemini")).toBeInTheDocument();
    });

    expect(screen.getByText("2 source references")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Website Scrape: askRoger/i })).toHaveAttribute(
      "href",
      "https://askroger.ai/"
    );
    expect(screen.getByText(/Directory Profile: Askroger Ai/i)).toBeInTheDocument();
  });
});
