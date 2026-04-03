"use client";

import { useState, useCallback, useRef, useMemo, useEffect } from "react";
import { Bookmark, Target, FolderPlus, GripVertical, X, Check, Plus, Loader2 } from "@/components/icons";
import { useAudiencesList, useUpdateAudienceItems, useCreateAudience } from "@/features/audiences/api";
import type { AudienceItemInput } from "@/features/audiences/types";
import type { AccountSelectionAccessors } from "./types";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";

// ─── Selection Floating Bar ────────────────────────────────────────────────────

interface SelectionBarProps {
  count: number;
  onClear: () => void;
  onSaveToList: () => void;
}

export function SelectionBar({ count, onClear, onSaveToList }: SelectionBarProps) {
  if (count === 0) return null;

  return (
    <div className="flex items-center justify-between px-4 py-2 bg-[var(--red-bg)] border border-[color-mix(in_srgb,var(--red)_25%,transparent)] rounded-xl mb-2">
      <span className="text-sm font-medium text-[var(--red)]">
        {count} {count === 1 ? "account" : "accounts"} selected
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1 h-7 px-2.5 text-xs font-medium text-secondary-text rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.06] transition-colors"
        >
          <X className="size-3" />
          Clear
        </button>
        <button
          type="button"
          onClick={onSaveToList}
          className="inline-flex items-center gap-1.5 h-7 px-3 text-xs font-medium text-[var(--red)] border border-[color-mix(in_srgb,var(--red)_25%,transparent)] rounded-lg hover:bg-[var(--red-bg)] transition-colors"
        >
          <Bookmark className="size-3" />
          Save to list
        </button>
      </div>
    </div>
  );
}

// ─── Context Menu State + Portal ───────────────────────────────────────────────

export interface ContextMenuState {
  open: boolean;
  x: number;
  y: number;
}

function parsePositiveAuthorId(authorId: unknown): number | null {
  const parsed =
    typeof authorId === "number"
      ? authorId
      : typeof authorId === "string"
        ? Number(authorId)
        : NaN;
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return parsed;
}

function toAudienceItemInput<T>(
  profile: T,
  accessors: AccountSelectionAccessors<T>
): AudienceItemInput | null {
  const authorHandle = accessors.getHandle(profile).replace(/^@+/, "").trim();
  if (!authorHandle) return null;

  const directAuthorId = parsePositiveAuthorId(accessors.getAuthorId(profile));
  if (!directAuthorId) return null;

  return {
    author_id: directAuthorId,
    author_handle: authorHandle,
  };
}

interface RowContextMenuPortalProps<T> {
  state: ContextMenuState;
  onClose: () => void;
  selectedProfiles: T[];
  accessors: AccountSelectionAccessors<T>;
  onMoveToList: (listShortId: string, listName: string) => void;
  onTargetInCampaign: () => void;
}

export function RowContextMenuPortal<T>({
  state,
  onClose,
  selectedProfiles,
  accessors,
  onMoveToList,
  onTargetInCampaign,
}: RowContextMenuPortalProps<T>) {
  const { data: audiencesData } = useAudiencesList();
  const staticLists = useMemo(
    () => (audiencesData?.audiences ?? []).filter((a) => a.type === "static"),
    [audiencesData?.audiences]
  );
  const [showLists, setShowLists] = useState(false);

  const count = selectedProfiles.length;
  const label =
    count === 1
      ? accessors.getName?.(selectedProfiles[0]) || `@${accessors.getHandle(selectedProfiles[0])}`
      : `${count} accounts`;

  if (!state.open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[9998]"
        onMouseDown={onClose}
        onContextMenu={(e) => { e.preventDefault(); onClose(); }}
      />
      {/* Menu */}
      <div
        data-directory-selection-context-menu
        className="fixed z-[9999] min-w-[200px] overflow-hidden rounded-xl border border-black/[0.08] dark:border-white/[0.08] bg-[var(--primary-bg)] shadow-xl shadow-black/10 py-1"
        style={{ left: state.x, top: state.y }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-3 py-2 text-xs font-medium text-secondary-text border-b border-black/[0.06] dark:border-white/[0.06] truncate max-w-[200px]">
          {label}
        </div>

        {/* Move to list */}
        {!showLists ? (
          <>
            <button
              type="button"
              className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-primary-text hover:bg-subtle-bg transition-colors"
              onClick={() => setShowLists(true)}
            >
              <FolderPlus className="size-4 text-secondary-text" />
              Move to list
              <span className="ml-auto text-xs text-secondary-text">&rsaquo;</span>
            </button>
            <button
              type="button"
              className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-primary-text hover:bg-subtle-bg transition-colors"
              onClick={() => { onTargetInCampaign(); onClose(); }}
            >
              <Target className="size-4 text-secondary-text" />
              Target in campaign
            </button>
          </>
        ) : (
          /* Lists submenu */
          <>
            <button
              type="button"
              className="flex w-full items-center gap-2 px-3 py-2 text-xs font-medium text-secondary-text hover:bg-subtle-bg transition-colors border-b border-black/[0.06] dark:border-white/[0.06]"
              onClick={() => setShowLists(false)}
            >
              &lsaquo; Back
            </button>
            {staticLists.length === 0 ? (
              <div className="px-3 py-3 text-xs text-secondary-text text-center">
                No lists yet
              </div>
            ) : (
              staticLists.map((list) => (
                <button
                  key={list.short_id}
                  type="button"
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-primary-text hover:bg-subtle-bg transition-colors"
                  onClick={() => { onMoveToList(list.short_id, list.audience_name); onClose(); }}
                >
                  <Bookmark className="size-3.5 text-secondary-text" />
                  <span className="flex-1 truncate text-left">{list.audience_name}</span>
                  <span className="text-xs text-secondary-text">{list.items_count}</span>
                </button>
              ))
            )}
          </>
        )}
      </div>
    </>
  );
}

// ─── Drag Ghost ────────────────────────────────────────────────────────────────

interface DragGhostProps {
  count: number;
  position: { x: number; y: number };
  visible: boolean;
}

export function DragGhost({ count, position, visible }: DragGhostProps) {
  if (!visible) return null;

  return (
    <div
      className="fixed pointer-events-none z-[9999] flex items-center gap-2 rounded-lg bg-[var(--red)] px-3 py-1.5 text-white text-sm font-medium shadow-lg"
      style={{ left: position.x + 12, top: position.y + 12 }}
    >
      <GripVertical className="size-3.5" />
      {count} {count === 1 ? "account" : "accounts"}
    </div>
  );
}

// ─── Sidebar Drop Target Hook ──────────────────────────────────────────────────

export function useSelectionDragDrop<T>(
  selectedProfiles: T[],
  onDrop: (listShortId: string, listName: string) => void
) {
  const [isDragging, setIsDragging] = useState(false);
  const [ghostPos, setGhostPos] = useState({ x: 0, y: 0 });
  const dragStartPos = useRef<{ x: number; y: number } | null>(null);
  const hasMoved = useRef(false);
  const selectedCountRef = useRef(selectedProfiles.length);
  selectedCountRef.current = selectedProfiles.length;
  const onDropRef = useRef(onDrop);
  onDropRef.current = onDrop;

  const startDrag = useCallback((e: React.MouseEvent) => {
    if (selectedCountRef.current === 0) return;
    dragStartPos.current = { x: e.clientX, y: e.clientY };
    hasMoved.current = false;

    const onMouseMove = (moveEvent: MouseEvent) => {
      if (!hasMoved.current && dragStartPos.current) {
        const dx = moveEvent.clientX - dragStartPos.current.x;
        const dy = moveEvent.clientY - dragStartPos.current.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) {
          hasMoved.current = true;
          setIsDragging(true);
          document.body.classList.add("directory-dragging");
        }
      }
      if (hasMoved.current) {
        setGhostPos({ x: moveEvent.clientX, y: moveEvent.clientY });
      }
    };

    const onMouseUp = (upEvent: MouseEvent) => {
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
      document.body.classList.remove("directory-dragging");
      dragStartPos.current = null;

      if (hasMoved.current) {
        const target = document.elementFromPoint(upEvent.clientX, upEvent.clientY);
        const listItem = target?.closest("[data-droppable-list-id]") as HTMLElement | null;
        if (listItem) {
          const listId = listItem.getAttribute("data-droppable-list-id")!;
          const listName = listItem.getAttribute("data-droppable-list-name") || "List";
          onDropRef.current(listId, listName);
        }
      }

      setIsDragging(false);
      hasMoved.current = false;
    };

    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
  }, []); // stable — uses refs

  return { isDragging, ghostPos, ghostCount: selectedProfiles.length, startDrag };
}

// ─── Batch Save Modal ──────────────────────────────────────────────────────────

export function SaveToAudienceModalBatch<T>({
  profiles,
  accessors,
  open,
  onOpenChange,
}: {
  profiles: T[];
  accessors: AccountSelectionAccessors<T>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const updateItems = useUpdateAudienceItems();
  const createAudience = useCreateAudience();
  const { toast } = useToast();
  const { data: audiencesData } = useAudiencesList();
  const staticLists = useMemo(
    () => (audiencesData?.audiences ?? []).filter((a) => a.type === "static"),
    [audiencesData?.audiences]
  );
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [showCreateListInput, setShowCreateListInput] = useState(false);
  const [newAudienceName, setNewAudienceName] = useState("");

  useEffect(() => {
    if (!open) {
      setAddedIds(new Set());
      setShowCreateListInput(false);
      setNewAudienceName("");
    }
  }, [open]);

  const mappedItems = useMemo(
    () =>
      profiles
        .map((profile) => toAudienceItemInput(profile, accessors))
        .filter((item): item is AudienceItemInput => item !== null),
    [accessors, profiles]
  );

  const handleAdd = useCallback(
    async (listShortId: string, listName: string) => {
      if (mappedItems.length !== profiles.length || mappedItems.length === 0) {
        toast({
          title: "Failed to add accounts",
          description: "Unable to resolve one or more account IDs.",
          variant: "destructive",
        });
        return;
      }
      try {
        await updateItems.mutateAsync({
          short_id: listShortId,
          update_type: "add",
          items: mappedItems,
        });
        setAddedIds((prev) => new Set([...prev, listShortId]));
        toast({ title: `Added ${profiles.length} ${profiles.length === 1 ? "account" : "accounts"} to "${listName}"` });
      } catch {
        toast({ title: "Failed to add accounts", variant: "destructive" });
      }
    },
    [mappedItems, profiles.length, updateItems, toast]
  );

  const handleCreateList = useCallback(async () => {
    const audienceName = newAudienceName.trim();
    if (!audienceName) return;

    if (mappedItems.length !== profiles.length || mappedItems.length === 0) {
      toast({
        title: "Failed to create list",
        description: "Unable to resolve one or more account IDs.",
        variant: "destructive",
      });
      return;
    }

    try {
      const result = await createAudience.mutateAsync({
        audience_name: audienceName,
        type: "static",
        items: mappedItems,
        folder_id: null,
      });

      const createdList = result.audience;
      if (!result.success || !createdList?.short_id) {
        throw new Error(result.message || "Failed to create list.");
      }

      setAddedIds((prev) => new Set([...prev, createdList.short_id]));
      setShowCreateListInput(false);
      setNewAudienceName("");
      toast({
        title: "List created",
        description: `Added ${profiles.length} ${profiles.length === 1 ? "account" : "accounts"} to "${createdList.audience_name}".`,
      });
    } catch (error) {
      toast({
        title: "Failed to create list",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    }
  }, [createAudience, mappedItems, newAudienceName, profiles.length, toast]);

  const isBusy = updateItems.isPending || createAudience.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm p-0 gap-0 overflow-hidden">
        <div className="px-5 py-4 border-b border-black/[0.06] dark:border-white/[0.06]">
          <h3 className="text-sm font-semibold">
            Save {profiles.length} {profiles.length === 1 ? "account" : "accounts"} to a list
          </h3>
          <p className="text-xs text-secondary-text mt-0.5">
            Select a list to add the selected accounts to.
          </p>
        </div>
        <div className="border-b border-black/[0.06] px-5 py-3 dark:border-white/[0.06]">
          {!showCreateListInput ? (
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-lg border border-dashed border-black/[0.12] px-3 py-2 text-sm font-medium text-primary-text transition-colors hover:bg-subtle-bg dark:border-white/[0.12]"
              onClick={() => {
                setShowCreateListInput(true);
                setNewAudienceName("");
              }}
              disabled={isBusy}
            >
              <Plus className="size-4 shrink-0 text-secondary-text" />
              <span>Create new list</span>
            </button>
          ) : (
            <div className="space-y-2">
              <Input
                placeholder="List name"
                value={newAudienceName}
                onChange={(e) => setNewAudienceName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleCreateList();
                  } else if (e.key === "Escape") {
                    setShowCreateListInput(false);
                    setNewAudienceName("");
                  }
                }}
                className="h-9"
                autoFocus
                disabled={isBusy}
              />
              <div className="flex gap-2">
                <Button
                  type="button"
                  className="h-8 flex-1 text-xs"
                  onClick={() => void handleCreateList()}
                  disabled={!newAudienceName.trim() || isBusy}
                >
                  {createAudience.isPending ? (
                    <>
                      <Loader2 className="mr-1 size-3 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create and save"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-8 text-xs"
                  onClick={() => {
                    setShowCreateListInput(false);
                    setNewAudienceName("");
                  }}
                  disabled={isBusy}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
        <div className="max-h-[320px] overflow-y-auto py-2">
          {staticLists.length === 0 ? (
            <p className="text-xs text-secondary-text py-8 text-center">
              No lists yet. Create one above to save these accounts.
            </p>
          ) : (
            staticLists.map((list) => {
              const added = addedIds.has(list.short_id);
              return (
                <button
                  key={list.short_id}
                  type="button"
                  disabled={isBusy || added}
                  className={cn(
                    "flex w-full items-center gap-3 px-5 py-2.5 text-sm text-left transition-colors",
                    added
                      ? "opacity-60"
                      : "hover:bg-subtle-bg"
                  )}
                  onClick={() => !added && handleAdd(list.short_id, list.audience_name)}
                >
                  <Bookmark className="size-4 shrink-0 text-secondary-text" />
                  <span className="flex-1 truncate font-medium">{list.audience_name}</span>
                  <span className="text-xs text-secondary-text">{list.items_count}</span>
                  {added && <Check className="size-3.5 text-[var(--red)] shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Hook: Add to audience (batch) ─────────────────────────────────────────────

export function useAddSelectedToAudience() {
  const updateItems = useUpdateAudienceItems();
  const { toast } = useToast();

  const addToAudience = useCallback(
    async <T,>(
      profiles: T[],
      listShortId: string,
      listName: string,
      accessors: AccountSelectionAccessors<T>
    ) => {
      const mappedItems = profiles
        .map((profile) => toAudienceItemInput(profile, accessors))
        .filter((item): item is AudienceItemInput => item !== null);
      if (mappedItems.length !== profiles.length || mappedItems.length === 0) {
        toast({
          title: "Failed to add accounts",
          description: "Unable to resolve one or more account IDs.",
          variant: "destructive",
        });
        return;
      }
      try {
        await updateItems.mutateAsync({
          short_id: listShortId,
          update_type: "add",
          items: mappedItems,
        });
        toast({
          title: `Added ${profiles.length} ${profiles.length === 1 ? "account" : "accounts"} to "${listName}"`,
        });
      } catch {
        toast({ title: "Failed to add accounts", variant: "destructive" });
      }
    },
    [updateItems, toast]
  );

  return { addToAudience, isLoading: updateItems.isPending };
}
