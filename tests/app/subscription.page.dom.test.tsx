// @vitest-environment jsdom

import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SubscriptionPage from "@/app/subscription/page";

const mocks = vi.hoisted(() => ({
  createSubscriptionPayment: vi.fn(),
  getSubscriptionPlans: vi.fn(),
  getSubscriptionStatus: vi.fn(),
  isAuthenticated: false,
  login: vi.fn(),
  refreshUser: vi.fn(),
  searchParams: new URLSearchParams(),
  toast: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => mocks.searchParams,
}));

vi.mock("@/lib/auth/context/user-context", () => ({
  useUser: () => ({
    refreshUser: mocks.refreshUser,
  }),
}));

vi.mock("@/hooks/useTwitterDatabaseSync", () => ({
  useTwitterDatabaseSync: () => ({
    isAuthenticated: mocks.isAuthenticated,
    login: mocks.login,
  }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({
    toast: mocks.toast,
  }),
}));

vi.mock("@/features/subscriptions/api", () => ({
  createSubscriptionPayment: mocks.createSubscriptionPayment,
  getSubscriptionPlans: mocks.getSubscriptionPlans,
  getSubscriptionStatus: mocks.getSubscriptionStatus,
}));

describe("SubscriptionPage", () => {
  beforeEach(() => {
    mocks.createSubscriptionPayment.mockReset();
    mocks.getSubscriptionPlans.mockReset();
    mocks.getSubscriptionStatus.mockReset();
    mocks.login.mockReset();
    mocks.refreshUser.mockReset();
    mocks.toast.mockReset();
    mocks.isAuthenticated = false;
    mocks.searchParams = new URLSearchParams();
  });

  it("[subscription-page-signin-gate] renders the sign-in prompt and calls login", async () => {
    render(React.createElement(SubscriptionPage));

    expect(screen.getByRole("heading", { name: "Sign in to subscribe" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(mocks.login).toHaveBeenCalledTimes(1);
  });

  it("[subscription-page-success-toast] handles payment success query params and refreshes the user", async () => {
    mocks.searchParams = new URLSearchParams("success=1");

    const replaceStateSpy = vi.spyOn(window.history, "replaceState");

    render(React.createElement(SubscriptionPage));

    await waitFor(() => {
      expect(mocks.toast).toHaveBeenCalledWith({
        title: "Payment successful",
        description: "Your subscription has been activated.",
      });
    });

    expect(mocks.refreshUser).toHaveBeenCalledTimes(1);
    expect(replaceStateSpy).toHaveBeenCalledWith({}, "", "/subscription");

    replaceStateSpy.mockRestore();
  });
});
