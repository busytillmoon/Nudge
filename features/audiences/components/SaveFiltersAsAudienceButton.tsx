"use client";

import * as React from "react";
import { Plus, Loader2 } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useCreateAudience } from "../api";
import type { DirectoryFilterParams } from "@/features/directory/types";

interface SaveFiltersAsAudienceButtonProps {
  filters: DirectoryFilterParams;
  onSuccess?: () => void;
  className?: string;
}

export function SaveFiltersAsAudienceButton({
  filters,
  onSuccess,
  className,
}: SaveFiltersAsAudienceButtonProps) {
  const [open, setOpen] = React.useState(false);
  const [audienceName, setAudienceName] = React.useState("");
  const createAudience = useCreateAudience();

  const handleSave = async () => {
    if (!audienceName.trim()) return;

    try {
      await createAudience.mutateAsync({
        audience_name: audienceName.trim(),
        type: "dynamic",
        filter_config: filters,
      });
      setOpen(false);
      setAudienceName("");
      onSuccess?.();
    } catch (error) {
      console.error("Error saving filters as audience:", error);
    }
  };

  const hasFilters = Object.keys(filters).some(
    (key) => filters[key as keyof DirectoryFilterParams]
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          disabled={!hasFilters}
          className={cn(
            "inline-flex items-center justify-center gap-2 px-3 py-1.5 text-sm font-medium",
            "bg-primary-card text-primary-text border-[0.5px] border-primary-border rounded-xl",
            "hover:bg-secondary-bg transition-colors",
            "disabled:opacity-50 disabled:cursor-not-allowed",
            className
          )}
        >
          <Plus className="h-4 w-4" />
          Save as audience list
        </button>
      </DialogTrigger>
      <DialogContent className="bg-primary-card border-[0.5px] border-primary-border rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-primary-text">
            Save Filters as Audience List
          </DialogTitle>
          <DialogDescription className="text-tertiary-text">
            Create a dynamic audience list based on your current filter settings.
            The list will automatically update when filters change.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <label className="text-sm font-medium text-primary-text mb-2 block">
            Audience Name
          </label>
          <Input
            placeholder="e.g., Crypto VCs in US"
            value={audienceName}
            onChange={(e) => setAudienceName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSave();
              }
            }}
            className="bg-secondary-bg border-[0.5px] border-neutral-border rounded-lg focus-visible:ring-red"
            autoFocus
          />
          <div className="mt-3 p-3 bg-secondary-bg rounded-lg border-[0.5px] border-neutral-border">
            <p className="text-xs font-medium text-tertiary-text mb-2">
              Current Filters:
            </p>
            <div className="space-y-1">
              {filters.profession && (
                <div className="text-xs text-secondary-text">
                  Profession: {filters.profession}
                </div>
              )}
              {filters.tags && (
                <div className="text-xs text-secondary-text">
                  Tags: {filters.tags}
                </div>
              )}
              {filters.entityType && (
                <div className="text-xs text-secondary-text">
                  Type: {filters.entityType}
                </div>
              )}
              {filters.handleSearchKey && (
                <div className="text-xs text-secondary-text">
                  Search: {filters.handleSearchKey}
                </div>
              )}
              {!filters.profession &&
                !filters.tags &&
                !filters.entityType &&
                !filters.handleSearchKey && (
                  <div className="text-xs text-tertiary-text">
                    No filters applied
                  </div>
                )}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="secondary"
            onClick={() => {
              setOpen(false);
              setAudienceName("");
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={!audienceName.trim() || createAudience.isPending}
          >
            {createAudience.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Saving...
              </>
            ) : (
              "Save Audience"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
