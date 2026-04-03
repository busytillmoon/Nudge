"use client";

import * as React from "react";
import { Bookmark, Check, Plus, Loader2 } from "@/components/icons";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  useAudiencesList,
  useCreateAudience,
  useUpdateAudienceItems,
} from "../api";
import type { AudienceItemInput, AudienceSummary } from "../types";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { ToastAction } from "@/components/ui/toast";

interface SaveToAudienceModalProps {
  profile: Partial<AudienceItemInput> & { author_handle: string };
  onSuccess?: () => void;
  className?: string;
  triggerVariant?: "default" | "icon";
}

export function SaveToAudienceModal({
  profile,
  onSuccess,
  className,
  triggerVariant = "default",
}: SaveToAudienceModalProps) {
  const [open, setOpen] = React.useState(false);
  const [isCreatingList, setIsCreatingList] = React.useState(false);
  const [newAudienceName, setNewAudienceName] = React.useState("");
  const [showCreateListInput, setShowCreateListInput] = React.useState(false);
  const [selectedAudienceId, setSelectedAudienceId] =
    React.useState<string | null>(null);

  const { data: audiencesData, isLoading } = useAudiencesList({});
  const createAudience = useCreateAudience();
  const updateItems = useUpdateAudienceItems();
  const { toast } = useToast();
  const router = useRouter();

  const parseCandidateAuthorId = React.useCallback((candidate: unknown): number | null => {
    if (!candidate || typeof candidate !== "object") return null;
    const record = candidate as Record<string, unknown>;
    const rawId = record.author_id ?? record.user_id ?? record.twitter_id ?? record.x_id ?? record.id;
    const parsed = Number(rawId);
    if (!Number.isFinite(parsed) || parsed <= 0) return null;
    return parsed;
  }, []);

  const resolveProfileItem = React.useCallback(async (): Promise<AudienceItemInput | null> => {
    const authorHandle = (profile?.author_handle || "").replace("@", "").trim();
    if (!authorHandle) return null;

    const initialId = Number(profile?.author_id);
    if (Number.isFinite(initialId) && initialId > 0) {
      return {
        author_id: initialId,
        author_handle: authorHandle,
      };
    }

    try {
      const res = await fetch(
        `/api/user/search-authors?search_term=${encodeURIComponent(authorHandle)}&limit=10&start=0`,
        {
          headers: { Accept: "application/json" },
        }
      );
      if (!res.ok) return null;
      const payload = await res.json();
      const result: unknown[] = Array.isArray(payload?.result) ? payload.result : [];

      const normalized = authorHandle.toLowerCase();
      const exactMatch =
        result.find((item) => {
          const record = item as Record<string, unknown> | null;
          const handle =
            typeof record?.author_handle === "string"
              ? record.author_handle.replace(/^@+/, "").toLowerCase()
              : "";
          return handle === normalized;
        }) ?? null;

      const resolvedId = parseCandidateAuthorId(exactMatch) ?? parseCandidateAuthorId(result[0]);
      if (!resolvedId) return null;

      return {
        author_id: resolvedId,
        author_handle: authorHandle,
      };
    } catch {
      return null;
    }
  }, [parseCandidateAuthorId, profile?.author_handle, profile?.author_id]);

  const staticAudiences = React.useMemo(() => {
    return (audiencesData?.audiences || [])
      .filter((a) => a.type === "static")
      .sort((a, b) => a.audience_name.localeCompare(b.audience_name));
  }, [audiencesData?.audiences]);

  const handleSelectAudience = async (audience: AudienceSummary) => {
    const resolvedProfileItem = await resolveProfileItem();
    if (!resolvedProfileItem) {
      toast({
        title: "Could not save creator",
        description: "Unable to resolve creator ID from handle. Please try again.",
        variant: "destructive",
      });
      return;
    }

    try {
      setSelectedAudienceId(audience.short_id);
      await updateItems.mutateAsync({
        short_id: audience.short_id,
        update_type: "add",
        items: [resolvedProfileItem],
      });
      setOpen(false);
      onSuccess?.();
    } catch (error) {
      console.error("Error adding to audience:", error);
    }
  };

  const handleCreateNewList = async () => {
    if (!newAudienceName.trim()) return;
    const resolvedProfileItem = await resolveProfileItem();
    if (!resolvedProfileItem) {
      toast({
        title: "Could not create list",
        description: "Unable to resolve creator ID from handle. Please try again.",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsCreatingList(true);

      const result = await createAudience.mutateAsync({
        audience_name: newAudienceName.trim(),
        type: "static",
        items: [resolvedProfileItem],
        folder_id: null,
      });

      if (result.success && result.audience) {
        const createdName = newAudienceName.trim();
        setOpen(false);
        setNewAudienceName("");
        setShowCreateListInput(false);
        onSuccess?.();

        toast({
          title: "List created",
          description: `"${createdName}" has been created successfully.`,
          action: (
            <ToastAction
              altText="View list"
              onClick={() => router.push("/saved-by-you")}
            >
              View
            </ToastAction>
          ),
        });
      }
    } catch (error: unknown) {
      console.error("Error creating audience:", error);
      const message =
        error instanceof Error
          ? error.message
          : "Failed to create list. Please try again.";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsCreatingList(false);
    }
  };

  const isInAudience = (audience: AudienceSummary) => {
    return selectedAudienceId === audience.short_id;
  };

  return (
    <TooltipProvider>
      <Popover open={open} onOpenChange={setOpen}>
        <Tooltip>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label="Save creator"
                className={cn(
                  triggerVariant === "icon"
                    ? "group/save inline-flex h-5 w-5 items-center justify-center text-tertiary-text transition-colors duration-150 hover:text-secondary-text"
                    : "group/save inline-flex h-8 w-8 items-center justify-center rounded-full border border-subtle-border bg-secondary-bg text-tertiary-text shadow-[var(--table-chip-shadow)] transition-colors duration-150 hover:bg-tertiary-bg hover:text-primary-text",
                  className
                )}
              >
                {triggerVariant === "icon" ? (
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 bg-current opacity-70 transition-opacity group-hover/save:opacity-100"
                    style={{
                      maskImage: "url(/icons/square-and-arrow-down-fill.svg)",
                      WebkitMaskImage: "url(/icons/square-and-arrow-down-fill.svg)",
                      maskRepeat: "no-repeat",
                      WebkitMaskRepeat: "no-repeat",
                      maskPosition: "center",
                      WebkitMaskPosition: "center",
                      maskSize: "16px 16px",
                      WebkitMaskSize: "16px 16px",
                    }}
                  />
                ) : (
                  <Bookmark className="h-4 w-4 transition-colors group-hover/save:text-primary-text" />
                )}
              </button>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent>
            <p>Save creator</p>
          </TooltipContent>
        </Tooltip>

        <PopoverContent
          className="dropdown-surface w-[260px] rounded-xl p-0 text-primary-text"
          align="start"
          sideOffset={4}
        >
          <div className="flex flex-col p-2">
            <div className="px-2 py-1.5">
              <span className="text-xs font-medium text-tertiary-text leading-4">
                Save 𝕏 profile to
              </span>
            </div>

            {isLoading ? (
              <div className="flex w-full items-center justify-center py-4">
                <Loader2 className="h-4 w-4 animate-spin text-tertiary-text" />
              </div>
            ) : (
              <>
                <div className="max-h-64 overflow-y-auto pr-1">
                  {staticAudiences.length > 0 ? (
                    staticAudiences.map((audience) => {
                      const isSelected = isInAudience(audience);
                      return (
                        <button
                          key={audience.short_id}
                          onClick={() => handleSelectAudience(audience)}
                          className={cn(
                            "flex w-full items-center gap-2 rounded-md px-2 py-2 text-left transition-colors hover:bg-secondary-bg",
                            isSelected && "bg-secondary-bg"
                          )}
                        >
                          <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-normal text-primary-text leading-5">
                              {audience.audience_name}
                            </span>
                            <span className="shrink-0 text-xs text-secondary-text leading-4">
                              {audience.items_count} {audience.items_count === 1 ? "member" : "members"}
                            </span>
                          </div>
                          {isSelected ? (
                            <Check className="h-4 w-4 flex-shrink-0 text-secondary-text" />
                          ) : null}
                        </button>
                      );
                    })
                  ) : (
                    <div className="px-2 py-3 text-sm text-tertiary-text">
                      No lists yet.
                    </div>
                  )}
                </div>

                {!showCreateListInput ? (
                  <button
                    onClick={() => {
                      setShowCreateListInput(true);
                      setNewAudienceName("");
                    }}
                    className="mt-1 flex w-full items-center gap-2 border-t border-neutral-border px-2 py-2 text-left text-sm text-tertiary-text transition-colors hover:bg-secondary-bg"
                  >
                    <Plus className="h-4 w-4 flex-shrink-0" />
                    <span>Create new list</span>
                  </button>
                ) : (
                  <div className="mt-1 border-t border-neutral-border pt-2">
                    <Input
                      placeholder="List name"
                      value={newAudienceName}
                      onChange={(e) => setNewAudienceName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleCreateNewList();
                        } else if (e.key === "Escape") {
                          setShowCreateListInput(false);
                          setNewAudienceName("");
                        }
                      }}
                      className="mb-2 w-full rounded-md border-[0.5px] border-neutral-border bg-secondary-bg text-sm"
                      autoFocus
                    />
                    <div className="flex gap-2">
                      <Button
                        variant="default"
                        onClick={handleCreateNewList}
                        disabled={!newAudienceName.trim() || isCreatingList}
                        className="h-8 flex-1 text-xs"
                      >
                        {isCreatingList ? (
                          <>
                            <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                            Creating...
                          </>
                        ) : (
                          "Create"
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setShowCreateListInput(false);
                          setNewAudienceName("");
                        }}
                        className="h-8 text-xs"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </TooltipProvider>
  );
}
