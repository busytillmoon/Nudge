type SidebarExpandableChild = {
  id: string;
  children?: unknown[];
};

type SidebarExpandableSection = {
  id: string;
  children: SidebarExpandableChild[];
};

export function buildSidebarExpansionState(
  sections: SidebarExpandableSection[],
  previous: Record<string, boolean>
): Record<string, boolean> {
  const next: Record<string, boolean> = {};

  for (const section of sections) {
    next[section.id] = previous[section.id] ?? false;

    for (const child of section.children) {
      if (child.children?.length) {
        next[child.id] = previous[child.id] ?? false;
      }
    }
  }

  return next;
}

type SavedListLike = {
  short_id: string;
};

type SidebarSavedListChild<TSavedList extends SavedListLike = SavedListLike> = {
  savedList?: TSavedList | null;
};

export function getPinnedSavedListChildren<
  TChild extends SidebarSavedListChild,
>(children: TChild[], pinnedIds: Set<string>): TChild[] {
  return children.filter((child) => {
    const shortId = child.savedList?.short_id;
    return typeof shortId === "string" && pinnedIds.has(shortId);
  });
}

export function shouldShowPinnedSavedListPreview(args: {
  sectionId: string;
  isExpanded: boolean;
  pinnedCount: number;
}): boolean {
  return (
    args.sectionId === "saved-by-you" &&
    !args.isExpanded &&
    args.pinnedCount > 0
  );
}

export function formatShowAllListsLabel(totalSavedLists: number): string {
  return `Show all lists (${Math.max(0, totalSavedLists)})`;
}

