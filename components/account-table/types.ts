/**
 * Shared types for the unified account table system.
 * All account-list pages import from here.
 */

/** Accessors used by the shared selection system to read profile identity from any row shape. */
export interface AccountSelectionAccessors<TData> {
  getAuthorId: (row: TData) => bigint | string;
  getHandle: (row: TData) => string;
  getName?: (row: TData) => string | undefined;
}

/** A sort preset shown in the toolbar dropdown */
export interface SortOption {
  /** Unique key */
  value: string;
  /** Shown in the dropdown list */
  label: string;
  /** Shown on the trigger when selected */
  selectedLabel: string;
  /** TanStack column id to sort by */
  columnId: string;
  /** Sort direction */
  desc: boolean;
}
