// @vitest-environment jsdom

import type { ReactNode } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DirectoryResultsView from "@/features/directory/components/DirectoryResultsView";

const mocks = vi.hoisted(() => ({
  searchParams: new URLSearchParams(),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => mocks.searchParams,
}));

vi.mock("@/features/directory/components/DirectoryFilterBar", () => ({
  default: ({
    className,
    tableSummary,
  }: {
    className?: string;
    tableSummary?: ReactNode;
  }) => (
    <div data-testid="directory-filter-bar" className={className}>
      <div data-testid="directory-filter-summary">{tableSummary}</div>
      <div>Directory filters</div>
    </div>
  ),
}));

vi.mock("@/features/directory/components/DirectoryTable", () => ({
  default: () => <div data-testid="directory-table">Directory table</div>,
}));

vi.mock("@/features/directory/api", () => ({
  useEventsFilterOptions: () => ({
    data: {},
    isLoading: false,
  }),
}));

vi.mock("@/features/competitors/api", () => ({
  useCommonFollowersFilterOptions: () => ({
    data: {},
    isLoading: false,
  }),
}));

vi.mock("@/features/directory/assistant/shared", () => ({
  parseDirectoryFiltersFromSearchParams: () => ({}),
}));

describe("DirectoryResultsView", () => {
  beforeEach(() => {
    mocks.searchParams = new URLSearchParams();

    vi.stubGlobal(
      "ResizeObserver",
      class ResizeObserver {
        private readonly callback: ResizeObserverCallback;

        constructor(callback: ResizeObserverCallback) {
          this.callback = callback;
        }

        observe() {
          this.callback([], this);
        }

        disconnect() {}

        unobserve() {}
      }
    );

    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function () {
      const testId = this.getAttribute("data-testid");
      const top =
        testId === "directory-results-table-area"
          ? 240
          : testId === "directory-results-toolbar-shell"
            ? 128
            : 0;
      const height =
        testId === "directory-results-header-block"
          ? 112
          : testId === "directory-results-toolbar-shell"
            ? 84
            : testId === "directory-results-table-area"
              ? 360
            : 0;

      return {
        width: 0,
        height,
        top,
        left: 0,
        bottom: top + height,
        right: 0,
        x: 0,
        y: top,
        toJSON() {
          return {};
        },
      } as DOMRect;
    });
  });

  it("[directory-results-mobile-sticky-shell] lets the header and filter controls scroll away before the table region reaches the mobile sticky boundary", async () => {
    render(<DirectoryResultsView />);

    const viewport = screen.getByTestId("directory-results-viewport");
    const toolbarShell = screen.getByTestId("directory-results-toolbar-shell");
    const tableArea = screen.getByTestId("directory-results-table-area");

    await waitFor(() => {
      expect(
        viewport.style.getPropertyValue("--directory-mobile-scroll-offset")
      ).toBe("256px");
    });

    expect(viewport).toHaveClass("directory-results-mobile-viewport");
    expect(toolbarShell).toHaveClass("-mt-4");
    expect(toolbarShell).not.toHaveClass("sticky");
    expect(tableArea).toHaveClass(
      "!flex-none",
      "!overflow-visible",
      "sm:!flex-1",
      "sm:!overflow-hidden"
    );
    expect(tableArea).toBeInTheDocument();
    expect(screen.getByTestId("directory-filter-bar")).toHaveClass("gap-6");
    expect(screen.getByTestId("directory-table")).toBeInTheDocument();
  });
});
