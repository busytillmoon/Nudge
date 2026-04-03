"use client";

import {
  ExternalLink,
  Files,
  Play,
  PushPin,
  PushPinSlash,
  Trash2,
} from "@/components/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type ListContextMenuProps = {
  listId: string;
  listName: string;
  isPinned: boolean;
  open: boolean;
  position: { x: number; y: number } | null;
  onOpenChange: (open: boolean) => void;
  onOpenList: () => void;
  onCreateCampaign: () => void;
  onTogglePin: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
};

export function ListContextMenu({
  listId,
  listName,
  isPinned,
  open,
  position,
  onOpenChange,
  onOpenList,
  onCreateCampaign,
  onTogglePin,
  onDuplicate,
  onDelete,
}: ListContextMenuProps) {
  if (!position) return null;

  return (
    <DropdownMenu
      key={`${listId}-${position.x}-${position.y}`}
      open={open}
      onOpenChange={onOpenChange}
      modal={false}
    >
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          data-list-context-trigger={listId}
          className="pointer-events-none fixed h-0 w-0 opacity-0"
          style={{ left: position.x, top: position.y }}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        side="bottom"
        sideOffset={8}
        collisionPadding={12}
        className="min-w-[220px] rounded-[16px] border border-[rgba(255,255,255,0.55)] bg-white/72 p-1.5 font-sans text-primary-text shadow-[0_12px_30px_rgba(15,23,42,0.12)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/12 dark:bg-[rgba(24,26,31,0.72)] dark:text-white dark:shadow-[0_18px_60px_rgba(0,0,0,0.36)]"
        aria-label={`${listName} actions`}
      >
        <DropdownMenuItem
          onSelect={onOpenList}
          className="rounded-[10px] px-2.5 py-2 text-[12.5px] font-medium leading-[18px] tracking-[-0.01em] text-primary-text focus:bg-black/5 focus:text-primary-text dark:text-white/92 dark:focus:bg-white/10 dark:focus:text-white"
        >
          <ExternalLink className="h-4 w-4 shrink-0 text-current" />
          Open List
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={onCreateCampaign}
          className="rounded-[10px] px-2.5 py-2 text-[12.5px] font-medium leading-[18px] tracking-[-0.01em] text-primary-text focus:bg-black/5 focus:text-primary-text dark:text-white/92 dark:focus:bg-white/10 dark:focus:text-white"
        >
          <Play className="h-4 w-4 shrink-0 text-current" />
          Create Campaign
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={onTogglePin}
          className="rounded-[10px] px-2.5 py-2 text-[12.5px] font-medium leading-[18px] tracking-[-0.01em] text-primary-text focus:bg-black/5 focus:text-primary-text dark:text-white/92 dark:focus:bg-white/10 dark:focus:text-white"
        >
          {isPinned ? (
            <PushPinSlash className="h-4 w-4 shrink-0 text-current" />
          ) : (
            <PushPin className="h-4 w-4 shrink-0 text-current" />
          )}
          {isPinned ? "Unpin" : "Pin to Top"}
        </DropdownMenuItem>

        <DropdownMenuSeparator className="my-1 bg-[rgba(15,23,42,0.065)] dark:bg-white/10" />

        <DropdownMenuItem
          onSelect={onDuplicate}
          className="rounded-[10px] px-2.5 py-2 text-[12.5px] font-medium leading-[18px] tracking-[-0.01em] text-primary-text focus:bg-black/5 focus:text-primary-text dark:text-white/92 dark:focus:bg-white/10 dark:focus:text-white"
        >
          <Files className="h-4 w-4 shrink-0 text-current" />
          Duplicate List
        </DropdownMenuItem>
        <DropdownMenuSeparator className="my-1 bg-[rgba(15,23,42,0.065)] dark:bg-white/10" />

        <DropdownMenuItem
          onSelect={onDelete}
          className="rounded-[10px] px-2.5 py-2 text-[12.5px] font-medium leading-[18px] tracking-[-0.01em] text-[#d94141] focus:bg-[#d94141]/10 focus:text-[#c53131] dark:text-[#ff7b7b] dark:focus:bg-[#ff7b7b]/12 dark:focus:text-[#ff8f8f]"
        >
          <Trash2 className="h-4 w-4 shrink-0 text-current" />
          Delete List
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
