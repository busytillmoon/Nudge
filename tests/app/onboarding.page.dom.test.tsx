// @vitest-environment jsdom

import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect } from "vitest";
import OnboardingPage from "@/app/onboarding/page";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  searchParams: new URLSearchParams(),
  currentUser: null as null | {
    evm_wallet?: string;
    solana_wallet?: string;
    celo_wallet?: string;
    algorand_wallet?: string;
  },
  getUserInfo: vi.fn(),
  upsertUserInfo: vi.fn(),
  generateIcp: vi.fn(),
  getIcpJobStatus: vi.fn(),
  getIcpDirectoryFilters: vi.fn(),
  submitOnboardingData: vi.fn(),
  launchOnboardingDmCampaign: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mocks.push,
    replace: mocks.replace,
  }),
  useSearchParams: () => mocks.searchParams,
}));

vi.mock("@/lib/auth/context/auth-context", () => ({
  useTwitterAuth: () => ({
    isAuthenticated: true,
    isLoading: false,
  }),
}));

vi.mock("@/lib/auth/context/user-context", () => ({
  useUser: () => ({
    user: mocks.currentUser,
    isLoading: false,
  }),
}));

vi.mock("@/features/onboarding/api", () => ({
  getUserInfo: mocks.getUserInfo,
  upsertUserInfo: mocks.upsertUserInfo,
  generateIcp: mocks.generateIcp,
  getIcpJobStatus: mocks.getIcpJobStatus,
  getIcpDirectoryFilters: mocks.getIcpDirectoryFilters,
  submitOnboardingData: mocks.submitOnboardingData,
}));

vi.mock("@/features/onboarding/hooks/useOnboardingDmCampaignLauncher", () => ({
  useOnboardingDmCampaignLauncher: () => ({
    closeTransactionModal: vi.fn(),
    isSubmitting: false,
    isTransactionModalOpen: false,
    launchCampaign: mocks.launchOnboardingDmCampaign,
    retryLaunch: vi.fn(),
    transactionError: null,
    transactionSteps: [],
  }),
}));

describe("Onboarding page", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.replace.mockReset();
    mocks.searchParams = new URLSearchParams();
    mocks.currentUser = null;
    mocks.getUserInfo.mockReset().mockResolvedValue({
      success: true,
      data: {},
    });
    mocks.upsertUserInfo.mockReset().mockResolvedValue({
      success: true,
    });
    mocks.generateIcp.mockReset().mockResolvedValue({
      success: true,
      status: 202,
      data: {
        jobId: "65e4e45a-2352-42a3-80e7-02a15910ced4",
        handle: "dopamynhq",
        status: "queued",
        duplicated: false,
      },
    });
    mocks.getIcpJobStatus.mockReset().mockResolvedValue({
      success: true,
      data: {
        id: "65e4e45a-2352-42a3-80e7-02a15910ced4",
        handle: "dopamynhq",
        status: "completed",
        job_type: "generate_icp",
        icp: {
          project_overview: {
            project_name: "Dopamyn",
            project_handle: "dopamynhq",
            one_line_description: "AI-guided growth engine for Web3 brands.",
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
              rationale: "Strong audience-fit signals already show up on X.",
            },
          ],
          keyword_universe: {
            primary_keywords: ["Web3 marketing", "creator campaigns"],
          },
          confidence: {
            overall_score: 0.82,
          },
        },
        generatedAt: "2026-04-04T09:32:50Z",
        modelUsed: "gemini-2.5-flash",
        sourceProvider: "gemini",
      },
    });
    mocks.getIcpDirectoryFilters.mockReset().mockResolvedValue({
      success: true,
      status: 200,
      data: {
        handle: "dopamynhq",
        bioSearchQuery: "founder,growth,Web3,DeFi,trader,crypto VC",
        accountCount: 4821,
        source: "cache",
      },
    });
    mocks.submitOnboardingData.mockReset().mockResolvedValue({
      success: true,
    });
    mocks.launchOnboardingDmCampaign.mockReset().mockResolvedValue(undefined);
  });

  it("[onboarding-page-project-details-required] requires a twitter handle and website before continuing, then shows inline ICP coverage after analysis without another continue CTA", async () => {
    const user = userEvent.setup();

    render(<OnboardingPage />);

    await screen.findByRole("heading", { name: "Tell us about your project" });

    const twitterInput = screen.getByLabelText("Twitter handle");
    const websiteInput = screen.getByLabelText("Website");
    const continueButton = screen.getByRole("button", { name: "Continue" });

    expect(continueButton.hasAttribute("disabled")).toEqual(true);

    await user.type(twitterInput, "@dopamynhq");
    expect(continueButton.hasAttribute("disabled")).toEqual(true);

    await user.type(websiteInput, "dopamyn.fun");
    expect(continueButton.hasAttribute("disabled")).toEqual(false);

    await user.click(continueButton);

    await waitFor(() => {
      expect(mocks.upsertUserInfo.mock.calls.length).toEqual(1);
    }, { timeout: 7000 });
    await waitFor(() => {
      expect(mocks.generateIcp.mock.calls.length).toEqual(1);
    }, { timeout: 7000 });
    expect(mocks.replace.mock.calls.length).toEqual(0);

    expect(await screen.findByText("Analyzing your project presence")).toBeTruthy();
    expect(
      await screen.findByText(/Here's the live ICP coverage I generated/i, {}, { timeout: 7000 })
    ).toBeTruthy();
    expect(screen.getByText("Project overview")).toBeTruthy();
    expect(screen.getByText("Directory filters")).toBeTruthy();
    expect(await screen.findByText(/~4,821 matching accounts/i)).toBeTruthy();
    expect(screen.getByText("Web3 Growth-Focused Founder / Marketing Lead")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Continue" })).not.toBeInTheDocument();

    const savedState = mocks.upsertUserInfo.mock.calls[0]?.[0];
    const submittedState = await waitFor(() => mocks.submitOnboardingData.mock.calls[0]?.[0], {
      timeout: 7000,
    });

    expect(savedState?.flowType).toEqual("brand");
    expect(savedState?.currentStepId).toEqual("project-details");
    expect(savedState?.completedSteps).toEqual(["project-details"]);
    expect(savedState?.onboardingCompleted).toEqual(true);
    expect(savedState?.socialLinks?.twitter).toEqual("dopamynhq");
    expect(savedState?.socialLinks?.website).toEqual("https://dopamyn.fun");
    expect(mocks.generateIcp.mock.calls[0]?.[0]).toEqual("dopamynhq");
    expect(mocks.generateIcp.mock.calls[0]?.[1]).toEqual("https://dopamyn.fun");
    expect(submittedState?.socialLinks?.twitter).toEqual("dopamynhq");
    expect(submittedState?.socialLinks?.website).toEqual("https://dopamyn.fun");
    expect(mocks.replace.mock.calls.length).toEqual(0);
  }, 15000);

  it("[onboarding-page-project-icp-cache-hit-redirect] shows cached ICP coverage inline without leaving onboarding first", async () => {
    const user = userEvent.setup();

    mocks.generateIcp.mockResolvedValueOnce({
      success: true,
      status: 200,
      data: {
        handle: "dopamynhq",
        icp: { schema_version: "icp_v1" },
        generatedAt: "2026-04-04T09:32:50Z",
        modelUsed: "gemini-2.5-flash",
        sourceProvider: "gemini",
      },
    });

    render(<OnboardingPage />);

    await screen.findByRole("heading", { name: "Tell us about your project" });

    await user.type(screen.getByLabelText("Twitter handle"), "@dopamynhq");
    await user.type(screen.getByLabelText("Website"), "dopamyn.fun");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() => {
      expect(mocks.generateIcp.mock.calls.length).toEqual(1);
    }, { timeout: 7000 });

    expect(mocks.replace.mock.calls.length).toEqual(0);
    expect(
      await screen.findByText(/Here's the live ICP coverage I generated/i, {}, { timeout: 7000 })
    ).toBeTruthy();
    expect(screen.getByText("Project overview")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Continue" })).not.toBeInTheDocument();
  }, 15000);

  it("[onboarding-page-project-icp-missing-payload-guard] keeps the inline chat alive when the cached ICP payload is missing the old nested personas shape", async () => {
    const user = userEvent.setup();

    mocks.generateIcp.mockResolvedValueOnce({
      success: true,
      status: 200,
      data: {
        handle: "dopamynhq",
        result: {
          schema_version: "icp_v1",
        },
        generatedAt: "2026-04-04T09:32:50Z",
      },
    });

    render(<OnboardingPage />);

    await screen.findByRole("heading", { name: "Tell us about your project" });

    await user.type(screen.getByLabelText("Twitter handle"), "@dopamynhq");
    await user.type(screen.getByLabelText("Website"), "dopamyn.fun");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(
      await screen.findByText(/Here's the live ICP coverage I generated/i, {}, { timeout: 7000 })
    ).toBeTruthy();
    expect(screen.getByText("Project overview")).toBeTruthy();
    expect(screen.getByText("Directory filters")).toBeTruthy();
    expect(mocks.replace.mock.calls.length).toEqual(0);
  }, 15000);

  it("[onboarding-page-icp-outreach-planner-wallet-gate] shows the inline outreach planner with spend math, hardcoded templates, and a connect-wallet CTA when the user has no wallet", async () => {
    const user = userEvent.setup();

    render(<OnboardingPage />);

    await screen.findByRole("heading", { name: "Tell us about your project" });

    await user.type(screen.getByLabelText("Twitter handle"), "@dopamynhq");
    await user.type(screen.getByLabelText("Website"), "dopamyn.fun");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(
      await screen.findByText(/Here's the live ICP coverage I generated/i, {}, { timeout: 7000 })
    ).toBeTruthy();

    await user.click(
      await screen.findByRole("button", { name: /start outreach planning/i })
    );
    expect(screen.getByRole("button", { name: "$50.00" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "$200.00" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "$1,000.00" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "$2,000.00" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "$200.00" }));

    expect(screen.getByText(/\$0\.10/)).toBeInTheDocument();
    expect(screen.getByText("I want to spend $200.00 on outreach.")).toBeInTheDocument();
    expect(screen.getByText("$220.00")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /direct intro/i }));

    expect(screen.getByText("$20.00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Connect wallet" })).toBeInTheDocument();
    expect(screen.getByText(/Wallet needed to launch/i)).toBeInTheDocument();
  }, 15000);

  it("[onboarding-page-icp-outreach-planner-custom-template] lets the user write a custom outreach template and use it in the inline planner", async () => {
    const user = userEvent.setup();

    render(<OnboardingPage />);

    await screen.findByRole("heading", { name: "Tell us about your project" });

    await user.type(screen.getByLabelText("Twitter handle"), "@dopamynhq");
    await user.type(screen.getByLabelText("Website"), "dopamyn.fun");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(
      await screen.findByText(/Here's the live ICP coverage I generated/i, {}, { timeout: 7000 })
    ).toBeTruthy();

    await user.click(
      await screen.findByRole("button", { name: /start outreach planning/i })
    );
    await user.click(screen.getByRole("button", { name: "$50.00" }));

    const customTemplate =
      "Hey there, we are lining up a focused creator push next week and would love to share the brief if you're open.";
    await user.type(screen.getByLabelText("Custom message template"), customTemplate);
    await user.click(screen.getByRole("button", { name: "Use custom message" }));

    expect(screen.getByText("Use my custom message.")).toBeInTheDocument();
    expect(screen.getByText("Custom message")).toBeInTheDocument();
    const templateMessageCard = screen.getByText("Template message").closest("div");
    expect(templateMessageCard).toBeTruthy();
    expect(
      within(templateMessageCard as HTMLElement).getByText(/focused creator push next week/i)
    ).toBeInTheDocument();
    expect(
      within(templateMessageCard as HTMLElement).getByText(/share the brief if you're open/i)
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Connect wallet" })).toBeInTheDocument();
  }, 15000);

  it("[onboarding-page-icp-outreach-planner-launch-cta] switches the final planner action to launch-campaign and starts the direct onboarding DM launch flow when the user already has a wallet", async () => {
    const user = userEvent.setup();
    mocks.currentUser = {
      evm_wallet: "0xabc123",
      solana_wallet: "",
      celo_wallet: "",
      algorand_wallet: "",
    };

    render(<OnboardingPage />);

    await screen.findByRole("heading", { name: "Tell us about your project" });

    await user.type(screen.getByLabelText("Twitter handle"), "@dopamynhq");
    await user.type(screen.getByLabelText("Website"), "dopamyn.fun");
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(
      await screen.findByText(/Here's the live ICP coverage I generated/i, {}, { timeout: 7000 })
    ).toBeTruthy();

    await user.click(
      await screen.findByRole("button", { name: /start outreach planning/i })
    );
    await user.click(screen.getByRole("button", { name: "$50.00" }));
    await user.click(screen.getByRole("button", { name: /direct intro/i }));

    const launchButton = screen.getByRole("button", { name: "Launch campaign" });
    expect(launchButton).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Connect wallet" })).not.toBeInTheDocument();

    await user.click(launchButton);

    expect(mocks.launchOnboardingDmCampaign).toHaveBeenCalledWith({
      handle: "dopamynhq",
      budgetAmount: 50,
      messageTemplate:
        "Hey {{handle}}, love the work you're doing. We're opening a focused campaign and thought you could be a strong fit. Open to a quick look?",
      recipientCount: 500,
    });
    expect(mocks.push).not.toHaveBeenCalled();
  }, 15000);
});
