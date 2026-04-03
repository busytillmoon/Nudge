"use client";

import { SlidersHorizontal, UsersRound } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface NewListTypeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectStatic: () => void;
  onSelectDynamic: () => void;
}

export function NewListTypeDialog({
  open,
  onOpenChange,
  onSelectStatic,
  onSelectDynamic,
}: NewListTypeDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        bgBlur
        className="w-[92vw] max-w-xl bg-tertiary-bg border-neutral-border text-primary-text p-0 gap-0 overflow-hidden rounded-2xl"
      >
        <DialogHeader className="p-6 pb-4 border-b border-subtle-border">
          <DialogTitle className="text-xl font-semibold text-primary-text">
            Create New List
          </DialogTitle>
          <DialogDescription className="text-sm text-secondary-text">
            Choose the list type based on how you want to build and maintain
            accounts.
          </DialogDescription>
        </DialogHeader>

        <div className="p-6 grid grid-cols-1 gap-3">
          <button
            type="button"
            onClick={onSelectStatic}
            className="w-full rounded-2xl border border-subtle-border bg-primary-card px-4 py-4 text-left transition-colors hover:bg-secondary-bg"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-subtle-bg">
                <UsersRound className="h-4 w-4 text-primary-text" />
              </span>
              <span className="space-y-1">
                <span className="block text-base font-semibold text-primary-text">
                  Static List
                </span>
                <span className="block text-sm text-secondary-text">
                  Add accounts manually, search one by one, or upload CSV.
                </span>
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onSelectDynamic}
            className="w-full rounded-2xl border border-subtle-border bg-primary-card px-4 py-4 text-left transition-colors hover:bg-secondary-bg"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-subtle-bg">
                <SlidersHorizontal className="h-4 w-4 text-primary-text" />
              </span>
              <span className="space-y-1">
                <span className="block text-base font-semibold text-primary-text">
                  Dynamic List
                </span>
                <span className="block text-sm text-secondary-text">
                  Save filter rules and let matching accounts refresh
                  automatically.
                </span>
              </span>
            </div>
          </button>
        </div>

        <div className="px-6 pb-6 flex justify-end">
          <Button
            type="button"
            variant="secondary"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

