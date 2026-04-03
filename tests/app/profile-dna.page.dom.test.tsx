// @vitest-environment jsdom

import React from "react";
import { render, screen } from "@testing-library/react";
import ProfileDnaPage from "@/app/profile-dna/page";

const mocks = vi.hoisted(() => ({
  useUser: vi.fn(),
}));

vi.mock("@/lib/auth/context/user-context", () => ({
  useUser: mocks.useUser,
}));

vi.mock("@/features/profile-dna/components/ProfileDnaPageClient", () => ({
  default: ({ profileHandle }: { profileHandle: string }) => (
    <div>profile-handle:{profileHandle}</div>
  ),
}));

describe("profile-dna page", () => {
  it("[profile-dna-page-uses-logged-in-handle] uses the logged-in x handle as the merged profile summary project key", () => {
    mocks.useUser.mockReturnValue({
      isLoading: false,
      user: { x_handle: "custom_handle" },
    });

    render(React.createElement(ProfileDnaPage));

    expect(screen.getByText("profile-handle:custom_handle")).toBeInTheDocument();
  });

  it("[profile-dna-page-default-project-fallback] falls back to dopamyn_fun when no logged-in handle is available", () => {
    mocks.useUser.mockReturnValue({
      isLoading: false,
      user: null,
    });

    render(React.createElement(ProfileDnaPage));

    expect(screen.getByText("profile-handle:dopamyn_fun")).toBeInTheDocument();
  });

  it("[profile-dna-page-shows-loading-shell-before-handle-resolution] avoids rendering the dopamyn fallback while the signed-in handle is still loading", () => {
    mocks.useUser.mockReturnValue({
      isLoading: true,
      user: null,
    });

    render(React.createElement(ProfileDnaPage));

    expect(screen.getByRole("heading", { name: "Loading profile context" })).toBeInTheDocument();
    expect(screen.queryByText("profile-handle:dopamyn_fun")).not.toBeInTheDocument();
  });
});
