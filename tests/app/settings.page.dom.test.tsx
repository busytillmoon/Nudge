// @vitest-environment jsdom

import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import SettingsPage from "@/app/settings/page";

const mocks = vi.hoisted(() => ({
  logout: vi.fn(),
  back: vi.fn(),
  push: vi.fn(),
  searchParams: new URLSearchParams(),
  toast: vi.fn(),
  getUserInfo: vi.fn(),
  upsertUserInfo: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    back: mocks.back,
    push: mocks.push,
  }),
  useSearchParams: () => mocks.searchParams,
}));

vi.mock("@/hooks/useTwitterDatabaseSync", () => ({
  useTwitterDatabaseSync: () => ({
    logout: mocks.logout,
  }),
}));

vi.mock("@/lib/auth/context/user-context", () => ({
  useUser: () => ({
    user: null,
  }),
}));

vi.mock("@clerk/nextjs", () => ({
  useUser: () => ({
    user: null,
  }),
  useSession: () => ({
    session: null,
  }),
}));

vi.mock("@/components/social-accounts-card", () => ({
  SocialAccountsCard: () => <div>Social Accounts</div>,
}));

vi.mock("@/app/my-earnings/MyEarningsClient", () => ({
  MyEarningsClient: () => <div>My Earnings</div>,
}));

vi.mock("@/features/onboarding/api", () => ({
  getUserInfo: mocks.getUserInfo,
  upsertUserInfo: mocks.upsertUserInfo,
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({
    toast: mocks.toast,
  }),
}));

describe("Settings page", () => {
  beforeEach(() => {
    mocks.logout.mockReset();
    mocks.back.mockReset();
    mocks.push.mockReset();
    mocks.searchParams = new URLSearchParams();
    mocks.toast.mockReset();
    mocks.getUserInfo.mockReset();
    mocks.getUserInfo.mockResolvedValue({ data: {} });
    mocks.upsertUserInfo.mockReset();
  });

  it("[settings-page-overlay-shell] renders the settings route as a modal-style overlay with a blurred backdrop", () => {
    mocks.searchParams = new URLSearchParams("tab=general");

    render(<SettingsPage />);

    expect(screen.getByTestId("settings-overlay")).toHaveClass(
      "overlay-scrim-soft",
      "backdrop-blur-sm",
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Settings" })).toBeInTheDocument();
  });

  it("[settings-page-signout-footer] renders a footer sign-out button and routes it through the shared logout action", () => {
    mocks.searchParams = new URLSearchParams("tab=capabilities");

    render(<SettingsPage />);

    const signOutButton = screen.getByRole("button", { name: "Sign out" });
    fireEvent.click(signOutButton);

    expect(mocks.logout).toHaveBeenCalledTimes(1);
  });
});
