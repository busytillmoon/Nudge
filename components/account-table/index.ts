/**
 * Unified account table system.
 *
 * All account-list pages should import shared layout, selection, toolbar,
 * and cell components from this barrel to ensure visual consistency.
 */

// Types
export type { AccountSelectionAccessors, SortOption } from "./types";

// Toolbar
export { default as AccountTableToolbar } from "./AccountTableToolbar";
export type { AccountTableToolbarProps, SearchCategory } from "./AccountTableToolbar";
export { applySortOption, getCurrentSortValue } from "./sort";
export { default as AccountTable } from "./AccountTable";
export type { AccountTableProps } from "./AccountTable";

// Selection system
export {
  SelectionBar,
  RowContextMenuPortal,
  DragGhost,
  useSelectionDragDrop,
  SaveToAudienceModalBatch,
  useAddSelectedToAudience,
} from "./AccountTableSelection";
export type { ContextMenuState } from "./AccountTableSelection";

// Shared cell renderers
export {
  AuthorCell,
  AboutCell,
  FollowersCell,
  SmartFollowersCell,
  AvgViewsCell,
  EngagementCell,
  EngagementBreakdownBar,
  SaveActionCell,
  EntityTagIcons,
  StackedProjectIcons,
  STANDARD_COLUMN_WIDTHS,
  STANDARD_VISIBLE_COLUMN_IDS,
  STANDARD_SORT_OPTIONS,
  COMMON_FOLLOWERS_SORT_OPTIONS,
  FANS_SORT_OPTIONS,
  PRE_TGE_SORT_OPTIONS,
} from "./columns/shared-columns";
