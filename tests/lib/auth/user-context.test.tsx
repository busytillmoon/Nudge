// @vitest-environment jsdom

import React from "react";
import { act, render, screen } from "@testing-library/react";
import { UserProvider, useUser } from "@/lib/auth/context/user-context";

const mocks = vi.hoisted(() => ({
  isAuthenticated: true,
  getToken: vi.fn<() => Promise<string | null>>(),
  toast: vi.fn(),
  fetch: vi.fn(),
  localStorage: {
    getItem: vi.fn(() => null),
    setItem: vi.fn(),
    removeItem: vi.fn(),
  },
}));

vi.stubGlobal("fetch", mocks.fetch);

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({
    toast: mocks.toast,
  }),
}));

vi.mock("@/lib/auth/context/auth-context", () => ({
  useTwitterAuth: () => ({
    isAuthenticated: mocks.isAuthenticated,
  }),
}));

vi.mock("@clerk/nextjs", () => ({
  useAuth: () => ({
    getToken: mocks.getToken,
  }),
}));

function UserProbe() {
  const { user, isLoading } = useUser();

  return (
    <div>
      <div data-testid="loading">{isLoading ? "loading" : "ready"}</div>
      <div data-testid="handle">{user?.x_handle ?? "none"}</div>
    </div>
  );
}

describe("UserProvider", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mocks.isAuthenticated = true;
    mocks.getToken.mockReset();
    mocks.toast.mockReset();
    mocks.fetch.mockReset();
    mocks.localStorage.getItem.mockReset();
    mocks.localStorage.getItem.mockReturnValue(null);
    mocks.localStorage.setItem.mockReset();
    mocks.localStorage.removeItem.mockReset();
    Object.defineProperty(window, "localStorage", {
      value: mocks.localStorage,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("[user-provider-retries-missing-clerk-token] retries auth bootstrap when Clerk has not minted the session token on the first attempt", async () => {
    mocks.getToken
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce("clerk-session-token");

    mocks.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        result: {
          x_handle: "dopamyn_dev",
          followers_count: 42,
          smart_followers_count: 3,
        },
      }),
    } as Response);

    render(
      <UserProvider>
        <UserProbe />
      </UserProvider>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });

    expect(screen.getByTestId("loading")).toHaveTextContent("ready");
    expect(screen.getByTestId("handle")).toHaveTextContent("dopamyn_dev");

    expect(mocks.getToken).toHaveBeenCalledTimes(2);
    expect(mocks.fetch).toHaveBeenCalledWith(
      "/api/auth/me",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer clerk-session-token",
        }),
      })
    );
  }, 15_000);
});
