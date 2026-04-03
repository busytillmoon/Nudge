"use client";

import { useCallback, useMemo, useRef, useState } from "react";

export interface TableSelectionApi<TData> {
  selectedIds: Set<string>;
  hasSelection: boolean;
  selectionCount: number;
  handleRowClick: (id: string, rowIndex: number, event: React.MouseEvent) => void;
  clearSelection: () => void;
  isSelected: (id: string) => boolean;
  getSelectedItems: (data: TData[]) => TData[];
}

/**
 * Multi-select hook for table rows.
 * Supports click (single), Cmd/Ctrl+click (toggle), Shift+click (range).
 *
 * @param getId  - Extract a stable string ID from a row
 * @param allIds - Current ordered list of visible row IDs (used for shift-range)
 */
export function useTableSelection<TData>(
  getId: (data: TData) => string,
  allIds: string[]
): TableSelectionApi<TData> {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const lastClickedIndexRef = useRef<number | null>(null);
  // Keep allIds in a ref so callbacks don't need it as a dep (avoids re-memoization)
  const allIdsRef = useRef(allIds);
  allIdsRef.current = allIds;

  const handleRowClick = useCallback(
    (id: string, rowIndex: number, event: React.MouseEvent) => {
      if (event.shiftKey) event.preventDefault(); // prevent text selection

      setSelectedIds((prev) => {
        const next = new Set(prev);
        const ids = allIdsRef.current;

        if (event.shiftKey && lastClickedIndexRef.current !== null) {
          // Range select
          const start = Math.min(lastClickedIndexRef.current, rowIndex);
          const end = Math.max(lastClickedIndexRef.current, rowIndex);
          for (let i = start; i <= end; i++) {
            if (ids[i]) next.add(ids[i]);
          }
        } else if (event.metaKey || event.ctrlKey) {
          // Toggle
          if (next.has(id)) next.delete(id);
          else next.add(id);
        } else {
          // Single — deselect if it's the only one, else select only this
          if (next.has(id) && next.size === 1) next.clear();
          else { next.clear(); next.add(id); }
        }

        lastClickedIndexRef.current = rowIndex;
        return next;
      });
    },
    [] // stable — reads allIdsRef at call time
  );

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
    lastClickedIndexRef.current = null;
  }, []);

  const isSelected = useCallback(
    (id: string) => selectedIds.has(id),
    [selectedIds]
  );

  const getSelectedItems = useCallback(
    (data: TData[]) => data.filter((item) => selectedIds.has(getId(item))),
    [selectedIds, getId]
  );

  // Return stable object shape — only re-creates when state changes
  return useMemo(
    () => ({
      selectedIds,
      hasSelection: selectedIds.size > 0,
      selectionCount: selectedIds.size,
      handleRowClick,
      clearSelection,
      isSelected,
      getSelectedItems,
    }),
    [selectedIds, handleRowClick, clearSelection, isSelected, getSelectedItems]
  );
}
