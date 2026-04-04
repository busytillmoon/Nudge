// @vitest-environment jsdom

import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect } from "vitest";
import OnboardingPage from "@/app/onboarding/page";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  searchParams: new URLSearchParams(),
  getUserInfo: vi.fn(),
  upsertUserInfo: vi.fn(),
  submitOnboardingData: vi.fn(),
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
    isLoading: false,
  }),
}));

vi.mock("@/features/onboarding/api", () => ({
  getUserInfo: mocks.getUserInfo,
  upsertUserInfo: mocks.upsertUserInfo,
  submitOnboardingData: mocks.submitOnboardingData,
}));

describe("Onboarding page", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.replace.mockReset();
    mocks.searchParams = new URLSearchParams();
    mocks.getUserInfo.mockReset().mockResolvedValue({
      success: true,
      data: {},
    });
    mocks.upsertUserInfo.mockReset().mockResolvedValue({
      success: true,
    });
    mocks.submitOnboardingData.mockReset().mockResolvedValue({
      success: true,
    });
  });

  it("[onboarding-page-project-details-required] requires a twitter handle and website before continuing", async () => {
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

    expect(screen.getByText("Dopamyn")).toBeTruthy();
    expect(screen.getByText("Tell us about your Twitter handle and website.")).toBeTruthy();
    expect(await screen.findByText("@dopamynhq")).toBeTruthy();
    expect(await screen.findByText("https://dopamyn.fun")).toBeTruthy();
    expect(
      await screen.findByText(/ICP coverage snapshot/i, {}, { timeout: 7000 })
    ).toBeTruthy();
    expect(screen.getByText("Project overview")).toBeTruthy();
    expect(screen.getByText("Primary channels")).toBeTruthy();
    expect(screen.getByText("Best-fit personas")).toBeTruthy();
    expect(screen.getByText("Web3 Growth-Focused Founder / Marketing Lead")).toBeTruthy();
    expect(screen.getByText("Keyword universe")).toBeTruthy();
    expect(screen.getByText("Confidence")).toBeTruthy();
    expect(screen.getByText("Segments to avoid")).toBeTruthy();

    await user.click(screen.getAllByRole("button", { name: "Continue" }).at(-1)!);

    await waitFor(() => {
      expect(mocks.upsertUserInfo.mock.calls.length).toEqual(1);
    }, { timeout: 7000 });

    const savedState = mocks.upsertUserInfo.mock.calls[0]?.[0];
    const submittedState = mocks.submitOnboardingData.mock.calls[0]?.[0];

    expect(savedState?.flowType).toEqual("brand");
    expect(savedState?.currentStepId).toEqual("project-details");
    expect(savedState?.completedSteps).toEqual(["project-details"]);
    expect(savedState?.onboardingCompleted).toEqual(true);
    expect(savedState?.socialLinks?.twitter).toEqual("dopamynhq");
    expect(savedState?.socialLinks?.website).toEqual("https://dopamyn.fun");
    expect(mocks.replace.mock.calls[0]?.[0]).toEqual("/data-room/target-users");
    expect(submittedState?.socialLinks?.twitter).toEqual("dopamynhq");
    expect(submittedState?.socialLinks?.website).toEqual("https://dopamyn.fun");
  }, 15000);
});
