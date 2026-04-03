// @vitest-environment jsdom

import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DirectoryPage from "@/app/directory/page";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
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
  useRouter: () => ({
    push: mocks.push,
  }),
}));

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe("DirectoryPage", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.fetch.mockReset();
  });

  it("[directory-page-intent-first-entry] shows goal-led entry points before the lower-level view browser", () => {
    render(React.createElement(DirectoryPage));

    expect(
      screen.getByRole("heading", {
        name: "Find the right people in Web3",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText("Ask in plain English, or start with a template if you want a faster path.")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Recommended" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Customers" })).toBeInTheDocument();
    expect(screen.getByText("Find likely customers")).toBeInTheDocument();
    expect(screen.getByText("Creators in RWA")).toBeInTheDocument();
    expect(screen.getByText("Map company teams")).toBeInTheDocument();
    expect(screen.getByText("Or browse directly:")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All people" })).toBeInTheDocument();
  });

  it("[directory-page-guided-search-redirect] sends prompt searches through the assistant route and opens the results view when a search is resolved", async () => {
    mocks.fetch.mockResolvedValue(
      createJsonResponse({
        message: "Built a directory search.",
        search: {
          href: "/directory/all?tags=vc",
        },
      })
    );

    render(React.createElement(DirectoryPage));

    await userEvent.type(
      screen.getByLabelText("Ask the directory"),
      "Show me VCs based in the US."
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Search" })
    );

    await waitFor(() => {
      expect(mocks.fetch).toHaveBeenCalledWith(
        "/api/directory/chat-filter",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            "Content-Type": "application/json",
          }),
          body: JSON.stringify({
            query: "Show me VCs based in the US.",
          }),
        })
      );
    });

    await waitFor(() => {
      expect(mocks.push).toHaveBeenCalledWith("/directory/all?tags=vc");
    });
  });

  it("[directory-page-guided-search-recovery] shows a visible recovery message when the prompt cannot be mapped into a search", async () => {
    mocks.fetch.mockResolvedValue(
      createJsonResponse({
        message: "Could not map that request yet.",
        search: null,
      })
    );

    render(React.createElement(DirectoryPage));

    await userEvent.click(
      screen.getByRole("button", { name: "Search" })
    );

    expect(
      screen.queryByText("Describe who you want to find first, then run the guided search.")
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Ask for an audience, company, or signal first, then run the search.")
    ).toBeInTheDocument();

    await userEvent.type(
      screen.getByLabelText("Ask the directory"),
      "Find the right people"
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Search" })
    );

    await waitFor(() => {
      expect(
        screen.getByText("Could not map that request yet.")
      ).toBeInTheDocument();
    });
    expect(mocks.push).not.toHaveBeenCalled();
  });
});
