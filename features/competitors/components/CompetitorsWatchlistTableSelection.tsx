"use client";

import type { Competitor } from "@/features/competitors/types";
import {
  SelectionBar,
  RowContextMenuPortal as SharedRowContextMenuPortal,
  DragGhost,
  useSelectionDragDrop,
  SaveToAudienceModalBatch as SharedSaveToAudienceModalBatch,
  useAddSelectedToAudience as useSharedAddSelectedToAudience,
} from "@/components/account-table/AccountTableSelection";
import type { ContextMenuState } from "@/components/account-table/AccountTableSelection";
import type { AccountSelectionAccessors } from "@/components/account-table/types";

const competitorSelectionAccessors: AccountSelectionAccessors<Competitor> = {
  getAuthorId: (competitor) => Number(competitor.id) || 0,
  getHandle: (competitor) => competitor.handle?.replace(/^@/, "") || "",
  getName: (competitor) => competitor.name,
};

interface RowContextMenuPortalProps {
  state: ContextMenuState;
  onClose: () => void;
  selectedCompetitors: Competitor[];
  onMoveToList: (listShortId: string, listName: string) => void;
  onTargetInCampaign: () => void;
}

export { SelectionBar, DragGhost, useSelectionDragDrop };
export type { ContextMenuState };

export function RowContextMenuPortal({
  state,
  onClose,
  selectedCompetitors,
  onMoveToList,
  onTargetInCampaign,
}: RowContextMenuPortalProps) {
  return (
    <SharedRowContextMenuPortal
      state={state}
      onClose={onClose}
      selectedProfiles={selectedCompetitors}
      accessors={competitorSelectionAccessors}
      onMoveToList={onMoveToList}
      onTargetInCampaign={onTargetInCampaign}
    />
  );
}

export function SaveToAudienceModalBatch({
  competitors,
  open,
  onOpenChange,
}: {
  competitors: Competitor[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <SharedSaveToAudienceModalBatch
      profiles={competitors}
      accessors={competitorSelectionAccessors}
      open={open}
      onOpenChange={onOpenChange}
    />
  );
}

export function useAddSelectedToAudience() {
  const { addToAudience, isLoading } = useSharedAddSelectedToAudience();

  return {
    addToAudience: (
      competitors: Competitor[],
      listShortId: string,
      listName: string
    ) =>
      addToAudience(
        competitors,
        listShortId,
        listName,
        competitorSelectionAccessors
      ),
    isLoading,
  };
}
