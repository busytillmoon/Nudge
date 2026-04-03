"use client";

/**
 * Re-exports from the shared account-table selection system.
 * Kept as a thin re-export layer so existing imports continue to work.
 */
export {
  SelectionBar,
  RowContextMenuPortal,
  DragGhost,
  useSelectionDragDrop,
  SaveToAudienceModalBatch,
  useAddSelectedToAudience,
} from "@/components/account-table/AccountTableSelection";

export type { ContextMenuState } from "@/components/account-table/AccountTableSelection";
