// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AccountTableToolbar from "@/components/account-table/AccountTableToolbar";
import type { SortOption } from "@/components/account-table";

const SORT_OPTIONS: SortOption[] = [
  {
    value: "top_scorers",
    label: "Top scorers",
    selectedLabel: "Top scorers",
    columnId: "score",
    desc: true,
  },
];

describe("AccountTableToolbar", () => {
  it("[account-table-toolbar-mobile-actions-inline] keeps the summary on the left while pinning search and sort to the right on mobile", () => {
    render(
      <AccountTableToolbar
        tableSummary={<span>3,22,681 accounts • 0 filters applied</span>}
        searchTerm=""
        onSearchChange={vi.fn()}
        sortOptions={SORT_OPTIONS}
        currentSort="top_scorers"
        onSortChange={vi.fn()}
      />
    );

    expect(screen.getByTestId("account-table-toolbar-row")).toHaveClass(
      "grid",
      "grid-cols-[minmax(0,1fr)_auto]"
    );
    expect(screen.getByTestId("account-table-toolbar-actions")).toHaveClass(
      "justify-self-end"
    );

    const sortTrigger = screen.getByLabelText("Sort by Top scorers");
    expect(sortTrigger).toHaveClass("w-8", "p-0", "sm:w-auto");
  });
});
