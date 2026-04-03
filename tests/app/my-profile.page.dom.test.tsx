// @vitest-environment jsdom

import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import MyProfile from "@/app/my-profile/page";
import type { ProfileDNA } from "@/features/profile-dna/model";

const sampleDNA: ProfileDNA = {
  headline:
    "@dopamyn reads as a founder profile, but market context is still incomplete.",
  readinessLabel: "Needs context",
  readinessTone: "yellow",
  readinessSummary:
    "The profile has some useful signal, but agents should treat market assumptions carefully.",
  coveragePercent: 48,
  compactFacts: [
    { label: "Persona", value: "Founder", tone: "green" },
    { label: "Market", value: "Missing", tone: "yellow" },
    { label: "Audience", value: "12.4K followers", tone: "green" },
    { label: "Coverage", value: "48%", tone: "yellow" },
  ],
  primaryGap: "Market context",
  missingCritical: ["Market context"],
  sections: [
    {
      id: "identity",
      title: "Identity",
      summary: "Founder profile with partial account typing.",
      status: "partial",
      items: [{ label: "Persona", value: "Founder" }],
    },
    {
      id: "sources",
      title: "Sources",
      summary: "These are the inputs currently shaping Profile DNA.",
      status: "partial",
      items: [{ label: "User profile", value: "Available" }],
    },
  ],
};

const baseUser = {
  name: "Dopamyn",
  x_handle: "dopamyn",
  followers: 12400,
  smart_followers: 321,
  total_points: 0,
  referral_code: "dope123",
  tg_username: null,
  profile_image_url: null,
  is_verified: true,
};

const mocks = vi.hoisted(() => ({
  getClerkToken: vi.fn(async () => "test-token"),
  toast: vi.fn(),
  login: vi.fn(),
  getTwitterHandle: vi.fn(() => "dopamyn"),
  routerPush: vi.fn(),
  routerReplace: vi.fn(),
  fetch: vi.fn(),
  refetchReferralEarnings: vi.fn(async () => {}),
  claimReferralEarnings: vi.fn(async () => {}),
  useUser: vi.fn(),
}));

function createJsonResponse(body: unknown, init?: { ok?: boolean; status?: number }) {
  return {
    ok: init?.ok ?? true,
    status: init?.status ?? 200,
    json: async () => body,
  } as Response;
}

vi.stubGlobal("fetch", mocks.fetch);

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mocks.routerPush,
    replace: mocks.routerReplace,
  }),
}));

vi.mock("@/lib/auth/context/user-context", () => ({
  useUser: mocks.useUser,
}));

vi.mock("@/lib/auth/clerk-token", () => ({
  getClerkToken: mocks.getClerkToken,
}));

vi.mock("@/features/settings/components/DopamynSettings", () => ({
  DopamynSettings: () => <div data-testid="dopamyn-settings" />,
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({
    toast: mocks.toast,
  }),
}));

vi.mock("@/hooks/useTwitterDatabaseSync", () => ({
  useTwitterDatabaseSync: () => ({
    isAuthenticated: true,
    login: mocks.login,
    getTwitterHandle: mocks.getTwitterHandle,
    isProcessing: false,
  }),
}));

vi.mock("@/hooks/useReferralEarnings", () => ({
  useReferralEarnings: () => ({
    referrals: [],
    aggregates: { pending_usd: 0 },
    loading: false,
    claiming: false,
    claimQueued: false,
    claimReferralEarnings: mocks.claimReferralEarnings,
    refetchReferralEarnings: mocks.refetchReferralEarnings,
  }),
}));

vi.mock("@/hooks/useProfileCompletion", () => ({
  useProfileCompletion: () => ({
    hasWallet: false,
    hasTelegram: false,
    hasConnectedX: true,
    followsDopamyn: false,
    completedCount: 1,
    completionPercentage: 25,
  }),
}));

vi.mock("@/contexts/JobContext", () => ({
  useJob: () => null,
}));

vi.mock("@/hooks/useDominantColor", () => ({
  useDominantColor: () => ({
    dominantColor: null,
  }),
}));

vi.mock("@/features/profile-dna/useProfileDNA", () => ({
  useProfileDNA: () => ({
    dna: sampleDNA,
    isLoading: false,
    onboardingState: null,
  }),
}));

describe("MyProfile", () => {
  beforeEach(() => {
    mocks.getClerkToken.mockReset();
    mocks.getClerkToken.mockResolvedValue("test-token");
    mocks.toast.mockReset();
    mocks.login.mockReset();
    mocks.getTwitterHandle.mockReset();
    mocks.getTwitterHandle.mockReturnValue("dopamyn");
    mocks.routerPush.mockReset();
    mocks.routerReplace.mockReset();
    mocks.fetch.mockReset();
    mocks.refetchReferralEarnings.mockReset();
    mocks.refetchReferralEarnings.mockResolvedValue(undefined);
    mocks.claimReferralEarnings.mockReset();
    mocks.claimReferralEarnings.mockResolvedValue(undefined);
    mocks.useUser.mockReset();
    mocks.useUser.mockReturnValue({ user: baseUser });

    mocks.fetch.mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);

      if (url.includes("/api/user/earnings/summary")) {
        return Promise.resolve(
          createJsonResponse({
            result: {
              referral_earnings: {
                direct_referrals: 0,
                total_referrals: 0,
                total_claimed: 0,
                total_pending: 0,
                total_lifetime: 0,
              },
              campaign_earnings: 0,
              campaigns_completed: 0,
              total_participations: 0,
              total_wins: 0,
              total_earnings: 0,
            },
          })
        );
      }

      if (url.includes("/api/user/quest-earnings")) {
        return Promise.resolve(createJsonResponse({ result: { quests: [] } }));
      }

      if (url.includes("/api/user/points-history")) {
        return Promise.resolve(
          createJsonResponse({ result: { entries: [], total: 0 } })
        );
      }

      if (url.includes("/api/user/transaction-history")) {
        return Promise.resolve(
          createJsonResponse({ data: { transactions: [], total: 0 } })
        );
      }

      return Promise.reject(new Error(`Unexpected fetch: ${url}`));
    });
  });

  it(
    "[my-profile-page-dna-and-completion] renders Profile DNA alongside the existing completion checklist",
    async () => {
      render(React.createElement(MyProfile));

      await waitFor(() => {
        expect(
          screen.getByText("The operating context agents use before they act.")
        ).toBeInTheDocument();
      });

      expect(screen.getByText("Read the full DNA")).toBeInTheDocument();
      expect(screen.getByText("Profile intelligence")).toBeInTheDocument();
      expect(
        screen.getByText("Wikipedia-style profile context")
      ).toBeInTheDocument();
      expect(screen.getByText("Contents")).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: "Business model and distribution" })
      ).toBeInTheDocument();
      expect(screen.getAllByText("49K").length).toBeGreaterThan(0);
      expect(screen.getAllByText("No native token").length).toBeGreaterThan(0);
      expect(screen.getByText("Complete your profile")).toBeInTheDocument();
      expect(screen.getByText("Market context")).toBeInTheDocument();
    },
    15000
  );

  it(
    "[my-profile-page-x-verification-flag] shows icon-only X verification status with hover labels for verified and unverified accounts",
    async () => {
      const verifiedView = render(React.createElement(MyProfile));

      await waitFor(() => {
        expect(screen.getByLabelText("X Verified")).toBeInTheDocument();
      });

      expect(screen.queryByText("X Verified")).not.toBeInTheDocument();
      expect(screen.getByLabelText("X Verified")).toHaveAttribute("title", "X Verified");

      verifiedView.unmount();

      mocks.useUser.mockReturnValue({
        user: {
          ...baseUser,
          is_verified: false,
        },
      });

      render(React.createElement(MyProfile));

      await waitFor(() => {
        expect(screen.getByLabelText("X Not Verified")).toBeInTheDocument();
      });

      expect(screen.queryByText("X Not Verified")).not.toBeInTheDocument();
      expect(screen.getByLabelText("X Not Verified")).toHaveAttribute("title", "X Not Verified");
    },
    15000
  );
});
