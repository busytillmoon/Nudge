// @vitest-environment jsdom

import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CommunityPage from "@/app/data-room/community/page";

const mocks = vi.hoisted(() => ({
  searchParams: new URLSearchParams(),
  user: null as { x_handle?: string | null } | null,
  isUserLoading: false,
  refreshUser: vi.fn(async () => {}),
  twitterUser: null as { username?: string | null } | null,
  isAuthenticated: false,
  isAuthLoading: false,
  login: vi.fn(),
  getClerkToken: vi.fn(async () => "test-token"),
  fetch: vi.fn(),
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
  useSearchParams: () => mocks.searchParams,
}));

vi.mock("@/lib/auth/context/user-context", () => ({
  useUser: () => ({
    user: mocks.user,
    isLoading: mocks.isUserLoading,
    refreshUser: mocks.refreshUser,
  }),
}));

vi.mock("@/lib/auth/context/auth-context", () => ({
  useTwitterAuth: () => ({
    user: mocks.twitterUser,
    isAuthenticated: mocks.isAuthenticated,
    isLoading: mocks.isAuthLoading,
    login: mocks.login,
  }),
}));

vi.mock("@/lib/auth/clerk-token", () => ({
  getClerkToken: mocks.getClerkToken,
}));

vi.mock("@/app/data-room/community/components/CommunityScoreCard", () => ({
  CommunityScoreCard: ({ score, max }: { score: number; max: number }) => (
    <div data-testid="community-score-card">{`${score}/${max}`}</div>
  ),
}));

vi.mock("@/features/followers-analytics/components/profiles-tab", () => ({
  FollowerProfiles: ({ activeHandle }: { activeHandle?: string }) => (
    <div data-testid="followers-profiles">{activeHandle || "no-handle"}</div>
  ),
}));

describe("CommunityPage", () => {
  beforeEach(() => {
    mocks.searchParams = new URLSearchParams();
    mocks.user = null;
    mocks.isUserLoading = false;
    mocks.refreshUser.mockReset();
    mocks.twitterUser = null;
    mocks.isAuthenticated = false;
    mocks.isAuthLoading = false;
    mocks.login.mockReset();
    mocks.getClerkToken.mockReset();
    mocks.getClerkToken.mockResolvedValue("test-token");
    mocks.fetch.mockReset();
  });

  it("[community-page-twitter-handle-fallback] uses the connected X username when the backend user handle is missing", async () => {
    mocks.isAuthenticated = true;
    mocks.twitterUser = { username: "fallback_handle" };
    mocks.fetch.mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/followers/fallback_handle/summary")) {
        return Promise.resolve(
          createJsonResponse({
            result: {
              followers: {
                total: 10_600,
                regional_distribution: {
                  Europe: { total: 4_500 },
                  Asia: { total: 3_100 },
                  Africa: { total: 2_000 },
                  Americas: { total: 1_000 },
                },
              },
              kols: { total: 311 },
              traders: { total: 119 },
              verified: { total: 246 },
              smarts: { total: 12 },
              category_segments: {
                kol: 246,
                traders: 119,
                project: 24,
                vc: 7,
                explicit_tagged_unique_total: 396,
              },
            },
          })
        );
      }

      if (url.includes("/api/user/analytics/fallback_handle/dope-score")) {
        return Promise.resolve(
          createJsonResponse({
            result: {
              pillars: {
                community_strength: {
                  score: 1.9,
                  max: 3,
                  sub_metrics: {
                    smart_followers: {
                      score: 0.1,
                      max: 1,
                      detail: "0.1% smart followers",
                    },
                  },
                },
              },
            },
          })
        );
      }

      return Promise.reject(new Error(`Unexpected fetch: ${url}`));
    });

    render(React.createElement(CommunityPage));

    await waitFor(() => {
      expect(screen.getByTestId("community-score-card")).toHaveTextContent("1.9/3");
    });

    expect(screen.getByTestId("followers-profiles")).toHaveTextContent("fallback_handle");
    expect(mocks.fetch).toHaveBeenCalledWith(
      "/api/user/analytics/followers/fallback_handle/summary",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer test-token",
        }),
      })
    );
    expect(mocks.fetch).toHaveBeenCalledWith(
      "/api/user/analytics/fallback_handle/dope-score",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer test-token",
        }),
      })
    );
  });

  it("[community-page-next-action-module] renders the next-action module once the live community signals resolve", async () => {
    mocks.isAuthenticated = true;
    mocks.user = { x_handle: "dopamyn_dev" };
    mocks.fetch.mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);

      if (url.includes("/followers/dopamyn_dev/summary")) {
        return Promise.resolve(
          createJsonResponse({
            result: {
              followers: {
                total: 12_400,
                regional_distribution: {
                  Europe: { total: 4_800 },
                  NorthAmerica: { total: 3_600 },
                  Asia: { total: 2_400 },
                  LATAM: { total: 1_600 },
                },
              },
              kols: { total: 360 },
              traders: { total: 210 },
              verified: { total: 180 },
              smarts: { total: 260 },
              category_segments: {
                kol: 360,
                traders: 210,
                project: 94,
                vc: 18,
                explicit_tagged_unique_total: 682,
              },
            },
          })
        );
      }

      if (url.includes("/api/user/analytics/dopamyn_dev/dope-score")) {
        return Promise.resolve(
          createJsonResponse({
            result: {
              pillars: {
                community_strength: {
                  score: 6.8,
                  max: 10,
                  sub_metrics: {
                    repeat_engagement: {
                      score: 0.5,
                      max: 1,
                      detail: "Repeat engagement is strongest among returning creator accounts.",
                    },
                  },
                },
              },
            },
          })
        );
      }

      return Promise.reject(new Error(`Unexpected fetch: ${url}`));
    });

    render(React.createElement(CommunityPage));

    await waitFor(() => {
      expect(screen.getByText("Next actions")).toBeInTheDocument();
    });

    expect(
      screen.getByText("Run the high-signal reply wave")
    ).toBeInTheDocument();
    expect(screen.getByText("Agent activity")).toBeInTheDocument();
  });

  it("[community-page-recovery-state] shows a sign-in recovery state instead of rendering a blank page", async () => {
    render(React.createElement(CommunityPage));

    expect(
      screen.getByText("Community analytics are unavailable right now.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Sign in to load community analytics.")
    ).toBeInTheDocument();
    expect(mocks.fetch).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(mocks.login).toHaveBeenCalledTimes(1);
  });

  it("[community-page-auth-error-recovery] prompts the user to sign in again when the analytics API rejects the token", async () => {
    mocks.isAuthenticated = true;
    mocks.user = { x_handle: "dopamyn_dev" };
    mocks.fetch.mockResolvedValue(
      createJsonResponse(
        { error: "Authentication failed - token may be invalid or expired" },
        { ok: false, status: 401 }
      )
    );

    render(React.createElement(CommunityPage));

    await waitFor(() => {
      expect(
        screen.getByText("Authentication failed - token may be invalid or expired")
      ).toBeInTheDocument();
    });

    await userEvent.click(screen.getByRole("button", { name: "Sign in again" }));

    expect(mocks.login).toHaveBeenCalledTimes(1);
  });
});
