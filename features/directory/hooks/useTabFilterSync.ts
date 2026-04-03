"use client";

export interface UseTabFilterSyncOptions {
  /** Deprecated: tabs have been removed from directory UX. */
  tabs?: Array<{ id: string; filters?: { tags?: string; entityType?: string } }>;
  filterConfig: Record<string, string> | null | undefined;
  selectedTags?: string;
  onTagsChange?: (tags: string) => void;
}

export interface UseTabFilterSyncResult {
  activeTab: string;
  handleTabChange: (tabId: string) => void;
  tabFilters: { tags?: string; entityType?: string };
}

// Deprecated no-op to keep backwards compatibility for any stale imports.
export function useTabFilterSync(
  _options: UseTabFilterSyncOptions
): UseTabFilterSyncResult {
  return {
    activeTab: "all",
    handleTabChange: () => {},
    tabFilters: {},
  };
}
