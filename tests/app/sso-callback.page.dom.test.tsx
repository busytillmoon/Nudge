// @vitest-environment jsdom

import React from "react";
import { act, render, screen } from "@testing-library/react";
import SSOCallbackPage from "@/app/sso-callback/page";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  clerk: {
    loaded: true,
    handleRedirectCallback: vi.fn(),
  },
  login: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mocks.replace,
  }),
}));

vi.mock("@clerk/nextjs", () => ({
  useClerk: () => mocks.clerk,
}));

vi.mock("@/lib/auth/context/auth-context", () => ({
  useTwitterAuth: () => ({
    login: mocks.login,
  }),
}));

describe("SSOCallbackPage", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mocks.replace.mockReset();
    mocks.clerk.loaded = true;
    mocks.clerk.handleRedirectCallback.mockReset();
    mocks.clerk.handleRedirectCallback.mockResolvedValue(undefined);
    mocks.login.mockReset();
    window.history.replaceState({}, "", "/sso-callback");
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("[sso-callback-success-redirect] hands off to Clerk redirect handling and navigates to the returned destination", async () => {
    mocks.clerk.handleRedirectCallback.mockImplementation(
      async (
        _params: Record<string, unknown>,
        navigate?: (to: string) => Promise<unknown>
      ) => {
        await navigate?.("/for-you");
      }
    );

    render(React.createElement(SSOCallbackPage));

    await act(async () => {
      await Promise.resolve();
      await vi.advanceTimersByTimeAsync(2_300);
    });

    expect(mocks.clerk.handleRedirectCallback).toHaveBeenCalledWith(
      expect.objectContaining({
        transferable: true,
        signInForceRedirectUrl: "/",
        signUpForceRedirectUrl: "/onboarding",
      }),
      expect.any(Function)
    );
    expect(mocks.replace).toHaveBeenCalledWith("/for-you");
  });

  it("[sso-callback-signup-redirect] routes new-account callbacks to onboarding after the success handoff", async () => {
    mocks.clerk.handleRedirectCallback.mockImplementation(
      async (
        _params: Record<string, unknown>,
        navigate?: (to: string) => Promise<unknown>
      ) => {
        await navigate?.("/onboarding");
      }
    );

    render(React.createElement(SSOCallbackPage));

    await act(async () => {
      await Promise.resolve();
      await vi.advanceTimersByTimeAsync(200);
    });

    expect(screen.getByText("Redirecting...")).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000);
    });

    expect(mocks.replace).toHaveBeenCalledWith("/onboarding");
  });

  it("[sso-callback-timeout-failure] shows a visible failure state instead of silently redirecting home when the callback never resolves", async () => {
    mocks.clerk.handleRedirectCallback.mockImplementation(
      () => new Promise(() => {})
    );

    render(React.createElement(SSOCallbackPage));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(20_000);
    });

    expect(
      screen.getByRole("heading", { name: "Something went wrong" })
    ).toBeInTheDocument();
    expect(mocks.replace).not.toHaveBeenCalled();

    screen.getByRole("button", { name: "Try again with X" }).click();

    expect(mocks.login).toHaveBeenCalledTimes(1);
  }, 15_000);
});
