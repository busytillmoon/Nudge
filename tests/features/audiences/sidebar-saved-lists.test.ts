import {
  buildSidebarExpansionState,
  formatShowAllListsLabel,
  getPinnedSavedListChildren,
  shouldShowPinnedSavedListPreview,
} from "@/features/audiences/utils/sidebarSavedLists";

describe("sidebarSavedLists", () => {
  it("[audiences-sidebar-expansion-default-collapsed] initializes all sections and expandable children as collapsed on first load", () => {
    const next = buildSidebarExpansionState(
      [
        {
          id: "saved-by-you",
          children: [
            { id: "saved-list-a" },
            { id: "saved-list-group", children: [{ id: "saved-list-group-child" }] },
          ],
        },
      ],
      {}
    );

    expect(next["saved-by-you"]).toBe(false);
    expect(next["saved-list-group"]).toBe(false);
  });

  it("[audiences-sidebar-expansion-preserves-existing-toggles] preserves previously toggled section state when rebuilding expansion map", () => {
    const next = buildSidebarExpansionState(
      [
        {
          id: "saved-by-you",
          children: [{ id: "saved-list-group", children: [{ id: "x" }] }],
        },
      ],
      {
        "saved-by-you": true,
        "saved-list-group": true,
      }
    );

    expect(next["saved-by-you"]).toBe(true);
    expect(next["saved-list-group"]).toBe(true);
  });

  it("[audiences-sidebar-pinned-preview-only-for-collapsed-saved-by-you] returns pinned children and only shows preview when Saved by You is collapsed", () => {
    const children = [
      { id: "saved-list-1", savedList: { short_id: "list_1" } },
      { id: "saved-list-2", savedList: { short_id: "list_2" } },
    ];
    const pinnedIds = new Set(["list_2"]);

    const previewChildren = getPinnedSavedListChildren(children, pinnedIds);

    expect(previewChildren).toHaveLength(1);
    expect(previewChildren[0]?.id).toBe("saved-list-2");
    expect(
      shouldShowPinnedSavedListPreview({
        sectionId: "saved-by-you",
        isExpanded: false,
        pinnedCount: previewChildren.length,
      })
    ).toBe(true);
    expect(
      shouldShowPinnedSavedListPreview({
        sectionId: "saved-by-you",
        isExpanded: true,
        pinnedCount: previewChildren.length,
      })
    ).toBe(false);
    expect(
      shouldShowPinnedSavedListPreview({
        sectionId: "profile-reports",
        isExpanded: false,
        pinnedCount: previewChildren.length,
      })
    ).toBe(false);
  });

  it("[audiences-sidebar-show-all-label-includes-total-saved-list-count] formats the show-all label with total saved list count", () => {
    expect(formatShowAllListsLabel(12)).toBe("Show all lists (12)");
  });
});

