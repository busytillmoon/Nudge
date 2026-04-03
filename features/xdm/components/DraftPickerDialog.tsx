"use client";

import { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/button";
import { X } from "@/components/icons";

const DRAFT_STORAGE_KEY = "xdm_draft_messages";
const DRAFT_PREVIEW_CHARS = 20;

type DraftMessage = { name: string; message: string };

const getDraftPreview = (message: string) => {
  const trimmed = message.trim();
  if (trimmed.length <= DRAFT_PREVIEW_CHARS) return trimmed;
  return `${trimmed.slice(0, DRAFT_PREVIEW_CHARS)}...`;
};

interface DraftPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (draft: DraftMessage) => void;
}

export function DraftPickerDialog({ open, onOpenChange, onSelect }: DraftPickerDialogProps) {
  const [drafts, setDrafts] = useState<DraftMessage[]>([]);

  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    try {
      const stored = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!stored) {
        setDrafts([]);
        return;
      }
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        const cleaned = parsed
          .map((item) => {
            if (typeof item === "string") {
              return { name: "Untitled draft", message: item };
            }
            if (
              item &&
              typeof item === "object" &&
              typeof item.name === "string" &&
              typeof item.message === "string"
            ) {
              return { name: item.name, message: item.message };
            }
            return null;
          })
          .filter((item): item is DraftMessage => item !== null);
        setDrafts(cleaned);
      }
    } catch {
      setDrafts([]);
    }
  }, [open]);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange} modal={false}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          className="draft-picker-panel fixed right-0 top-0 z-[90] h-screen w-[320px] rounded-l-lg border border-subtle-border bg-tertiary-bg p-4 text-primary-text shadow-xl"
          onInteractOutside={(event) => {
            event.preventDefault();
          }}
          onFocusOutside={(event) => {
            event.preventDefault();
          }}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <p className="text-sm font-semibold text-primary-text">Use Draft</p>
              <p className="text-xs text-muted-foreground">Pick a saved draft.</p>
            </div>
            <DialogPrimitive.Close asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                aria-label="Close drafts"
              >
                <X className="h-4 w-4" />
              </Button>
            </DialogPrimitive.Close>
          </div>

          <div
            className="flex h-[calc(100vh-88px)] flex-col gap-2 overflow-y-auto pr-1 overscroll-contain"
            onWheel={(event) => event.stopPropagation()}
          >
            {drafts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No saved drafts yet.</p>
            ) : (
              drafts.map((draft, index) => (
                <div
                  key={`${draft.name}-${index}`}
                  className="flex items-start justify-between gap-3 rounded-md border border-border/60 bg-background p-2"
                >
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-medium text-foreground">{draft.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {getDraftPreview(draft.message)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      onSelect(draft);
                    }}
                  >
                    Use
                  </Button>
                </div>
              ))
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
