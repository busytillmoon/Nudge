"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  Download,
  Loader2,
  SlidersHorizontalIcon,
  Users,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useCreateAudience } from "@/features/audiences/api";
import type {
  AudienceItemInput,
  AudienceFilterConfig,
  CreateAudienceRequest,
} from "@/features/audiences/types";

type SaveAudienceMode = "static" | "dynamic";

interface SaveAudienceActionProps {
  defaultName: string;
  filterConfig: AudienceFilterConfig;
  filteredCount?: number | null;
  trigger?: React.ReactNode;
  triggerLabel?: string;
  dropdownAlign?: "start" | "center" | "end";
  buildStaticPayload?: () => Promise<{
    items?: AudienceItemInput[];
    filter_config?: AudienceFilterConfig;
  }>;
}

function modeCopy(mode: SaveAudienceMode, countLabel: string) {
  if (mode === "static") {
    return {
      title: "Save as static list",
      description: `Save the current view (${countLabel} accounts) as a fixed snapshot list.`,
      actionLabel: "Save static list",
      successTitle: "Static list saved",
      successDescription: "is now available in Saved by You.",
    };
  }

  return {
    title: "Save as dynamic list",
    description:
      "Save the current view as a dynamic list. It will keep this source and filter logic.",
    actionLabel: "Save dynamic list",
    successTitle: "Dynamic list saved",
    successDescription: "is now available in Saved by You.",
  };
}

export function SaveAudienceAction({
  defaultName,
  filterConfig,
  filteredCount,
  trigger,
  triggerLabel = "Save list",
  dropdownAlign = "end",
  buildStaticPayload,
}: SaveAudienceActionProps) {
  const router = useRouter();
  const { toast } = useToast();
  const createAudience = useCreateAudience();

  const [mode, setMode] = React.useState<SaveAudienceMode | null>(null);
  const [audienceName, setAudienceName] = React.useState("");

  const countLabel =
    filteredCount != null ? filteredCount.toLocaleString() : "all";
  const copy = mode ? modeCopy(mode, countLabel) : null;

  const openDialog = (nextMode: SaveAudienceMode) => {
    setMode(nextMode);
    setAudienceName(defaultName);
  };

  const closeDialog = () => {
    if (createAudience.isPending) return;
    setMode(null);
    setAudienceName("");
  };

  const handleSave = async () => {
    if (!mode) return;

    const name = audienceName.trim();
    if (!name) return;

    try {
      const staticPayload =
        mode === "static" && buildStaticPayload
          ? await buildStaticPayload()
          : undefined;

      const request: CreateAudienceRequest = {
        audience_name: name,
        type: mode,
        ...(mode === "static"
          ? {
              items: staticPayload?.items,
              filter_config: staticPayload?.filter_config ?? filterConfig,
            }
          : {
              filter_config: filterConfig,
            }),
      };

      const result = await createAudience.mutateAsync(request);
      const destination = result.audience?.short_id
        ? `/saved-by-you/${result.audience.short_id}`
        : "/saved-by-you";

      closeDialog();
      toast({
        title: copy?.successTitle ?? "List saved",
        description: `"${name}" ${copy?.successDescription ?? "has been saved."}`,
        action: (
          <ToastAction
            altText="View list"
            onClick={() => router.push(destination)}
          >
            View list
          </ToastAction>
        ),
      });
    } catch (error: unknown) {
      toast({
        title: "Could not save list",
        description:
          error instanceof Error
            ? error.message
            : "Failed to save list. Please try again.",
        variant: "destructive",
      });
    }
  };

  const defaultTrigger = (
    <button
      type="button"
      className={cn(
        "flex h-8 items-center gap-2 rounded-xl px-3 text-sm",
        "bg-secondary-bg border border-neutral-border text-primary-text",
        "hover:bg-tertiary-bg hover:border-subtle-border transition-colors"
      )}
    >
      <Download className="size-4 shrink-0 text-tertiary-text" />
      <span>{triggerLabel}</span>
      <ChevronDown className="size-3.5 shrink-0 text-tertiary-text" />
    </button>
  );

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {trigger ?? defaultTrigger}
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align={dropdownAlign}
          className="w-56 bg-primary-card border-neutral-border text-primary-text"
        >
          <DropdownMenuItem
            className="gap-2 cursor-pointer focus:bg-subtle-bg focus:text-primary-text"
            onClick={() => openDialog("static")}
          >
            <Users className="h-4 w-4 text-secondary-text shrink-0" />
            <div className="flex flex-col">
              <span className="text-sm">Static list</span>
              <span className="text-xs text-tertiary-text">
                Save the current accounts as a snapshot
              </span>
            </div>
          </DropdownMenuItem>
          <DropdownMenuItem
            className="gap-2 cursor-pointer focus:bg-subtle-bg focus:text-primary-text"
            onClick={() => openDialog("dynamic")}
          >
            <SlidersHorizontalIcon className="h-4 w-4 text-secondary-text shrink-0" />
            <div className="flex flex-col">
              <span className="text-sm">Dynamic list</span>
              <span className="text-xs text-tertiary-text">
                Save the source and filters for live updates
              </span>
            </div>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={mode !== null} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent
          bgBlur
          className="w-[92vw] max-w-lg border-0 bg-tertiary-bg overflow-visible"
        >
          <DialogHeader>
            <DialogTitle className="text-primary-text">
              {copy?.title ?? "Save list"}
            </DialogTitle>
            <DialogDescription className="text-tertiary-text">
              {copy?.description ?? "Save the current view as a list."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-primary-text block mb-1.5">
                List name
              </label>
              <Input
                value={audienceName}
                onChange={(event) => setAudienceName(event.target.value)}
                placeholder="Enter a name..."
                disabled={createAudience.isPending}
                autoFocus
                className="bg-secondary-bg border-subtle-border focus-visible:ring-red"
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !createAudience.isPending) {
                    void handleSave();
                  }
                }}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={closeDialog}
              disabled={createAudience.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void handleSave()}
              disabled={!audienceName.trim() || createAudience.isPending}
            >
              {createAudience.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Saving...
                </>
              ) : (
                copy?.actionLabel ?? "Save list"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
