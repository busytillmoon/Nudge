"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useHeader } from "@/contexts/HeaderContext";
import {
  useAudiencesList,
  useDeleteAudience,
  useUpdateAudienceName,
  useAudience,
  getAudienceMembersLite,
} from "@/features/audiences/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Plus,
  Loader2,
  RadioTower,
  SlidersHorizontal,
  Tag,
  Edit2,
  Trash2,
  X,
  MoreHorizontal,
} from "@/components/icons";
import type { AudienceSummary, AudienceFilterConfig } from "@/features/audiences/types";
import { getMegaEventDisplayName } from "@/features/audiences/audienceFilterConfig";

import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { getTemplateById } from "@/lib/questTemplates";
import { createDraft } from "@/lib/draftManager";
import { useEventsFilterOptions } from "@/features/directory/api";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  CampaignPreparingModal,
  NewDynamicListDialog,
  NewListTypeDialog,
  NewStaticListDialog,
} from "@/features/audiences/components";
import { PageHeader, PageHeaderIconChip } from "@/components/ui/page-header";
import { createColumnHelper } from "@/features/table/utils";
import { useReactTable } from "@/features/table/hook";
import * as Table from "@/features/table/table";
import { resolveCreateListOrigin } from "@/features/audiences/utils/newListLaunch";

const listCountFormatter = new Intl.NumberFormat("fr-FR");

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

function formatCreatedOnDate(createdAt?: string | null): string {
  if (!createdAt) return "—";
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return "—";

  const day = date.getDate();
  const suffix =
    day % 10 === 1 && day % 100 !== 11
      ? "st"
      : day % 10 === 2 && day % 100 !== 12
        ? "nd"
        : day % 10 === 3 && day % 100 !== 13
          ? "rd"
          : "th";
  const month = date.toLocaleDateString("en-GB", { month: "short" });
  const year = date.getFullYear();
  return `${day}${suffix} ${month}, ${year}`;
}

// Table component for audiences
function AudiencesTable({
  audiences,
  isLoading,
  error,
  editingAudienceId,
  editingAudienceName,
  onEditingNameChange,
  onEdit,
  onDelete,
  onRunCampaign,
  onSaveEdit,
  onCancelEdit,
  onRowClick,
  isUpdating,
  runningCampaignAudienceId,
}: {
  audiences: AudienceSummary[];
  isLoading: boolean;
  error: any;
  editingAudienceId: string | null;
  editingAudienceName: string;
  onEditingNameChange: (name: string) => void;
  onEdit: (audience: AudienceSummary) => void;
  onDelete: (audience: AudienceSummary) => void;
  onRunCampaign: (audience: AudienceSummary) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onRowClick?: (audience: AudienceSummary) => void;
  isUpdating: boolean;
  runningCampaignAudienceId: string | null;
}) {
  const columnBuilder = createColumnHelper<AudienceSummary>();

  const { columns } = columnBuilder.build([
    columnBuilder.accessorFn((row) => row, {
      id: "list",
      label: "List",
      enableHiding: false,
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-secondary-text">
          List
        </span>
      ),
      cell: (props) => {
        const audience = props.getValue();
        return (
          <AudienceNameCell
            audience={audience}
            isEditing={editingAudienceId === audience.short_id}
            editingName={editingAudienceName}
            onEditingNameChange={onEditingNameChange}
            onSaveEdit={onSaveEdit}
            onCancelEdit={onCancelEdit}
            isUpdating={isUpdating}
          />
        );
      },
    }),
    columnBuilder.accessorFn((row) => row.items_count, {
      id: "accounts",
      label: "Accounts",
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-secondary-text">
          Accounts
        </span>
      ),
      cell: (props) => {
        const count = props.getValue();
        return (
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-primary-text">
              {listCountFormatter.format(count)}
            </span>
          </div>
        );
      },
    }),
    columnBuilder.accessorFn((row) => row.created_at, {
      id: "created_on",
      label: "Created on",
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-secondary-text">
          Created on
        </span>
      ),
      cell: (props) => {
        return <span className="text-sm text-secondary-text">{formatCreatedOnDate(props.getValue())}</span>;
      },
    }),
    columnBuilder.accessorFn((row) => row, {
      id: "actions",
      label: "",
      header: () => null,
      cell: (props) => {
        const audience = props.getValue();
        const isEditing = editingAudienceId === audience.short_id;
        const isRunningCampaign = runningCampaignAudienceId === audience.short_id;

        return (
          <div className="flex items-center gap-1 ml-auto">
            <TooltipProvider delayDuration={200}>
              {!isEditing && (
                <>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        className="h-8 w-8 p-0 text-secondary-text hover:text-primary-text"
                        onClick={(e) => {
                          e.stopPropagation();
                        }}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-32">
                      <DropdownMenuItem
                        onClick={() => onEdit(audience)}
                        className="gap-2"
                      >
                        <Edit2 className="h-4 w-4" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => onDelete(audience)}
                        className="gap-2 text-red focus:text-red"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        className="h-8 w-8 p-0 text-secondary-text hover:text-primary-text disabled:cursor-not-allowed disabled:opacity-50"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRunCampaign(audience);
                        }}
                        disabled={isRunningCampaign}
                        aria-label="Run outreach campaign"
                      >
                        <RadioTower className="h-4 w-4" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="left">
                      <p>Create targeted outreach campaign</p>
                    </TooltipContent>
                  </Tooltip>
                </>
              )}
            </TooltipProvider>
          </div>
        );
      },
    }),
  ]);

  const table = useReactTable({
    columns,
    data: audiences,
    manualSorting: true,
    manualFiltering: true,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-sm text-secondary-text">Loading lists...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <p className="text-sm text-red">
          Error loading lists: {error.message}
        </p>
      </div>
    );
  }

  if (audiences.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p className="text-sm text-secondary-text mb-2">
            No lists found
          </p>
          <p className="text-xs text-tertiary-text">
            Create a new list using the buttons above
          </p>
        </div>
      </div>
    );
  }

  return (
    <Table.Container
      isLoading={false}
      error={undefined}
      className="table-viewport-scroll h-full"
      defaultColumnTemplate="minmax(420px,1fr) 120px 150px 88px"
      table={table}
      rowClassName="hover:bg-subtle-bg transition-colors"
      onRowClick={onRowClick ? (data) => onRowClick(data) : undefined}
      spacer={false}
    />
  );
}

// Component to display audience name with filters tooltip
function AudienceNameCell({
  audience,
  isEditing,
  editingName,
  onEditingNameChange,
  onSaveEdit,
  onCancelEdit,
  isUpdating,
}: {
  audience: AudienceSummary;
  isEditing?: boolean;
  editingName?: string;
  onEditingNameChange?: (name: string) => void;
  onSaveEdit?: () => void;
  onCancelEdit?: () => void;
  isUpdating?: boolean;
}) {
  const { data: audienceDetail, isLoading } = useAudience({
    shortId: audience.short_id,
  });
  const { data: filterOptions } = useEventsFilterOptions();

  const filterConfig = audienceDetail?.audience?.filter_config;

  const formatFilterValue = (key: string, value: string | undefined, displayValue?: string) => {
    if (!value) return null;
    const label = key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim();
    return { label, value: displayValue ?? value };
  };

  const formatNumericRange = (gte?: string, lte?: string) =>
    gte && lte && gte === lte ? gte : gte && lte ? `${gte} - ${lte}` : gte ? `≥ ${gte}` : lte ? `≤ ${lte}` : "";

  const activeFilters = useMemo(() => {
    if (!filterConfig) return [];
    const filters: Array<{ label: string; value: string }> = [];

    if (filterConfig.profession) filters.push(formatFilterValue("Profession", filterConfig.profession)!);
    if (filterConfig.tags) filters.push(formatFilterValue("Tags", filterConfig.tags)!);
    if (filterConfig.handleSearchKey) filters.push(formatFilterValue("Handle", filterConfig.handleSearchKey)!);
    if (filterConfig.entityType) filters.push(formatFilterValue("Entity Type", filterConfig.entityType)!);
    if (filterConfig.megaEventId) filters.push(formatFilterValue("Mega Event", filterConfig.megaEventId, getMegaEventDisplayName(filterConfig.megaEventId, filterOptions?.mega_events))!);
    if (filterConfig.eventId) filters.push(formatFilterValue("Event", filterConfig.eventId)!);
    if (filterConfig.tge_status) filters.push(formatFilterValue("TGE Status", filterConfig.tge_status)!);
    if (filterConfig.asset_class) filters.push(formatFilterValue("Asset Class", filterConfig.asset_class)!);

    const numericRanges: Array<{ label: string; gte?: string; lte?: string }> = [
      { label: "Followers", gte: filterConfig.followers_count_gte, lte: filterConfig.followers_count_lte },
      { label: "Smart followers", gte: filterConfig.smart_followers_count_gte, lte: filterConfig.smart_followers_count_lte },
      { label: "Quality score", gte: filterConfig.quality_score_gte, lte: filterConfig.quality_score_lte },
      { label: "Avg views (7d)", gte: filterConfig.average_views_7day_gte, lte: filterConfig.average_views_7day_lte },
      { label: "Avg views (30d)", gte: filterConfig.average_views_30day_gte, lte: filterConfig.average_views_30day_lte },
      { label: "Tweets (30d)", gte: filterConfig.total_tweets_30day_gte, lte: filterConfig.total_tweets_30day_lte },
      { label: "Engagements (30d)", gte: filterConfig.total_engagements_30day_gte, lte: filterConfig.total_engagements_30day_lte },
      { label: "Following", gte: filterConfig.followings_count_gte, lte: filterConfig.followings_count_lte },
      { label: "Influencers", gte: filterConfig.influencers_count_gte, lte: filterConfig.influencers_count_lte },
      { label: "VC count", gte: filterConfig.venture_capitals_count_gte, lte: filterConfig.venture_capitals_count_lte },
      { label: "Projects count", gte: filterConfig.projects_count_gte, lte: filterConfig.projects_count_lte },
    ];
    for (const { label, gte, lte } of numericRanges) {
      if (gte || lte) {
        const val = formatNumericRange(gte, lte);
        if (val) filters.push({ label, value: val });
      }
    }

    return filters;
  }, [filterConfig, filterOptions?.mega_events]);

  const hasFilters = activeFilters.length > 0;
  const audienceNotes = audience.description?.trim();
  const IconComponent = audience.type === "dynamic" ? SlidersHorizontal : RadioTower;

  if (isEditing) {
    return (
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <IconComponent
          className={cn(
            "h-4 w-4 shrink-0",
            audience.type === "dynamic" ? "text-blue" : "text-red"
          )}
        />
        <Input
          value={editingName}
          onChange={(e) => onEditingNameChange?.(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              onSaveEdit?.();
            } else if (e.key === "Escape") {
              onCancelEdit?.();
            }
          }}
          className="max-w-md flex-1 bg-primary-card border-1/2 border-neutral-border text-sm h-8"
          autoFocus
          onClick={(e) => e.stopPropagation()}
        />
        <Button

          variant="ghost"
          onClick={(e) => {
            e.stopPropagation();
            onSaveEdit?.();
          }}
          disabled={isUpdating || !editingName?.trim()}
          className="h-7 w-7 p-0"
        >
          {isUpdating ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Edit2 className="h-3 w-3" />
          )}
        </Button>
        <Button

          variant="ghost"
          onClick={(e) => {
            e.stopPropagation();
            onCancelEdit?.();
          }}
          className="h-7 w-7 p-0"
        >
          <X className="h-3 w-3" />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 w-full min-w-0">
      <IconComponent
        className={cn(
          "h-4 w-4 shrink-0",
          audience.type === "dynamic" ? "text-blue" : "text-red"
        )}
      />
      <div className="flex items-center gap-4 w-full min-w-0">
        <div className="min-w-0 max-w-[240px]">
          {audience.type === "dynamic" && !isLoading ? (
            hasFilters ? (
              <TooltipProvider delayDuration={200}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="text-sm font-semibold text-primary-text cursor-help truncate block">
                      {audience.audience_name}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent
                    side="right"
                    className="bg-primary-card border-subtle-border p-3 max-w-xs"
                  >
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-primary-text mb-2">Filters:</p>
                      <div className="space-y-1.5">
                        {activeFilters.map((filter, idx) => (
                          <div key={idx} className="flex items-start gap-2">
                            <Tag className="h-3 w-3 text-secondary-text mt-0.5 flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <span className="text-xs font-medium text-secondary-text">{filter.label}:</span>
                              <span className="text-xs text-primary-text ml-1">{filter.value}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ) : (
              <span className="text-sm font-semibold text-primary-text truncate block">
                {audience.audience_name}
              </span>
            )
          ) : (
            <span className="text-sm font-semibold text-primary-text truncate block">
              {audience.audience_name}
            </span>
          )}
        </div>
        <p className="text-sm text-secondary-text italic truncate min-w-0">
          {audienceNotes || ""}
        </p>
      </div>
    </div>
  );
}

export function SavedByYouClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { setBreadcrumbOverride } = useHeader();
  const [hasMounted, setHasMounted] = useState(false);
  const [showNewListTypeDialog, setShowNewListTypeDialog] = useState(false);
  const [createDialogOriginHref, setCreateDialogOriginHref] = useState<string | null>(null);
  const [showNewStaticListDialog, setShowNewStaticListDialog] = useState(false);
  const [showNewDynamicListDialog, setShowNewDynamicListDialog] = useState(false);
  const [editingAudienceId, setEditingAudienceId] = useState<string | null>(null);
  const [editingAudienceName, setEditingAudienceName] = useState("");
  const [deletingAudienceId, setDeletingAudienceId] = useState<string | null>(null);
  const [runningCampaignAudienceId, setRunningCampaignAudienceId] = useState<string | null>(null);
  const [isCampaignLoadLong, setIsCampaignLoadLong] = useState(false);
  const campaignLoadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const campaignAbortControllerRef = useRef<AbortController | null>(null);

  const { data: audiencesData, isLoading: audiencesLoading, error: audiencesError } = useAudiencesList({});
  const updateAudienceName = useUpdateAudienceName();
  const deleteAudience = useDeleteAudience();
  const { toast } = useToast();

  const audiences = useMemo(() => audiencesData?.audiences ?? [], [audiencesData?.audiences]);

  // Calculate totals — use items_count from the list endpoint directly.
  // Live counts are fetched only when the user opens a specific list detail page.
  const totalLists = audiences.length;
  const totalAccounts = audiences.reduce((sum, audience) => sum + audience.items_count, 0);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
    const createParam = searchParams?.get("create");
    if (!createParam) return;

    const shouldOpenCreateDialog = ["1", "true", "new", "yes"].includes(
      createParam.toLowerCase()
    );
    if (!shouldOpenCreateDialog) return;

    setCreateDialogOriginHref(
      resolveCreateListOrigin(searchParams?.get("origin"))
    );
    setShowNewListTypeDialog(true);

    const nextParams = new URLSearchParams(searchParams?.toString());
    nextParams.delete("create");
    nextParams.delete("origin");
    const nextQuery = nextParams.toString();
    router.replace(nextQuery ? `/saved-by-you?${nextQuery}` : "/saved-by-you");
  }, [router, searchParams]);

  useEffect(() => {
    setBreadcrumbOverride([{ label: "Saved by You", href: "/saved-by-you" }]);
    return () => setBreadcrumbOverride(null);
  }, [setBreadcrumbOverride]);

  useEffect(() => {
    return () => {
      if (campaignLoadTimerRef.current) {
        clearTimeout(campaignLoadTimerRef.current);
      }
      if (campaignAbortControllerRef.current) {
        campaignAbortControllerRef.current.abort();
      }
    };
  }, []);

  const handleOpenNewListTypeDialog = () => {
    setCreateDialogOriginHref(null);
    setShowNewListTypeDialog(true);
  };

  const handleSelectStaticList = () => {
    setCreateDialogOriginHref(null);
    setShowNewListTypeDialog(false);
    setShowNewStaticListDialog(true);
  };

  const handleSelectDynamicList = () => {
    setCreateDialogOriginHref(null);
    setShowNewListTypeDialog(false);
    setShowNewDynamicListDialog(true);
  };

  const handleNewListTypeDialogOpenChange = (open: boolean) => {
    setShowNewListTypeDialog(open);
    if (!open && createDialogOriginHref) {
      const destination = createDialogOriginHref;
      setCreateDialogOriginHref(null);
      router.push(destination);
    }
  };

  const handleEditAudience = (audience: AudienceSummary) => {
    setEditingAudienceId(audience.short_id);
    setEditingAudienceName(audience.audience_name);
  };

  const handleSaveEdit = async () => {
    if (!editingAudienceId || !editingAudienceName.trim()) return;

    try {
      await updateAudienceName.mutateAsync({
        short_id: editingAudienceId,
        audience_name: editingAudienceName.trim(),
      });

      toast({
        title: "List updated",
        description: `List name has been updated successfully.`,
      });

      setEditingAudienceId(null);
      setEditingAudienceName("");
    } catch (error: any) {
      console.error("Error updating list:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to update list. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleCancelEdit = () => {
    setEditingAudienceId(null);
    setEditingAudienceName("");
  };

  const handleDeleteAudience = (audience: AudienceSummary) => {
    setDeletingAudienceId(audience.short_id);
  };

  const handleConfirmDelete = async () => {
    if (!deletingAudienceId) return;

    const audienceToDelete = audiences.find(a => a.short_id === deletingAudienceId);
    if (!audienceToDelete) return;

    try {
      await deleteAudience.mutateAsync({
        short_id: deletingAudienceId,
      });
      toast({
        title: "List deleted",
        description: `"${audienceToDelete.audience_name}" has been deleted.`,
      });
      setDeletingAudienceId(null);
    } catch (error: any) {
      console.error("Error deleting list:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete list. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleCancelCampaignPreparation = () => {
    if (campaignAbortControllerRef.current) {
      campaignAbortControllerRef.current.abort();
      campaignAbortControllerRef.current = null;
    }
    if (campaignLoadTimerRef.current) {
      clearTimeout(campaignLoadTimerRef.current);
      campaignLoadTimerRef.current = null;
    }
    setIsCampaignLoadLong(false);
    setRunningCampaignAudienceId(null);
  };

  const handleRunCampaign = async (audience: AudienceSummary) => {
    if (campaignAbortControllerRef.current) return;

    const abortController = new AbortController();
    campaignAbortControllerRef.current = abortController;
    setRunningCampaignAudienceId(audience.short_id);
    setIsCampaignLoadLong(false);
    if (campaignLoadTimerRef.current) {
      clearTimeout(campaignLoadTimerRef.current);
    }
    campaignLoadTimerRef.current = setTimeout(() => {
      setIsCampaignLoadLong(true);
    }, 10000);

    try {
      // Get the "grow-verified-followers" template
      const template = getTemplateById("grow-verified-followers");
      if (!template) {
        throw new Error("Template not found");
      }

      const liteMembers = await getAudienceMembersLite({
        shortId: audience.short_id,
        signal: abortController.signal,
      });
      const kolList = liteMembers.flatMap((member) => {
          const normalizedHandle = (member?.handle || "")
            .replace(/^@+/, "")
            .trim();
          if (!normalizedHandle) return [];
          return [{
            handle: `@${normalizedHandle}`,
            profile_image_url:
              typeof member?.profile_image_url === "string" &&
              member.profile_image_url.trim()
                ? member.profile_image_url.trim()
                : undefined,
          }];
        });

      // Create draft with template data and KOL list
      const draftId = createDraft({
        ...template.data,
        eligibleKolListData: kolList,
        eligibility_type: "kol_list",
      });

      // Navigate to create campaign page with draft ID
      router.push(`/studio/campaigns/create/new?draftId=${draftId}&fromList=1`);

      toast({
        title: "Campaign draft created",
        description: `Loaded ${kolList.length} eligible KOLs from your list.`,
      });
    } catch (error: unknown) {
      if (isAbortError(error)) {
        return;
      }
      console.error("Error creating campaign:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to create campaign. Please try again.",
        variant: "destructive",
      });
    } finally {
      if (campaignAbortControllerRef.current === abortController) {
        campaignAbortControllerRef.current = null;
      }
      if (campaignAbortControllerRef.current !== null) {
        return;
      }
      if (campaignLoadTimerRef.current) {
        clearTimeout(campaignLoadTimerRef.current);
        campaignLoadTimerRef.current = null;
      }
      setIsCampaignLoadLong(false);
      setRunningCampaignAudienceId(null);
    }
  };

  if (!hasMounted) {
    return (
      <div className="flex flex-col h-screen-minus-header overflow-hidden bg-primary-bg">
        <div className="flex flex-1 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-secondary-text" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen-minus-header overflow-hidden">
      {/* Header */}
      <div className="pt-2">
        <section className="section-heading !mb-0 !space-y-0 border-b border-subtle-border pb-3">
          <PageHeader
            title={
              <span className="flex items-center gap-2.5">
                <PageHeaderIconChip iconSrc="/icons/save.fill.svg" />
                <span>Saved by You</span>
              </span>
            }
            description={`${totalLists} lists • ${totalAccounts.toLocaleString()} accounts`}
            className="mb-0"
            action={
              <Button
                variant="dropdown"
                size="sm"
                className="h-8 px-3 text-sm"
                onClick={handleOpenNewListTypeDialog}
              >
                <Plus className="h-4 w-4 mr-1" />
                Create new list
              </Button>
            }
          />
        </section>
      </div>

      <CampaignPreparingModal
        open={Boolean(runningCampaignAudienceId)}
        isLongLoad={isCampaignLoadLong}
        onCancel={handleCancelCampaignPreparation}
      />

      {/* Lists Table */}
      <div className="table-region-fill min-h-0 flex-1 overflow-hidden pt-2 pb-6">
        <AudiencesTable
          audiences={audiences}
          isLoading={audiencesLoading}
          error={audiencesError}
          editingAudienceId={editingAudienceId}
          editingAudienceName={editingAudienceName}
          onEditingNameChange={setEditingAudienceName}
          onEdit={handleEditAudience}
          onDelete={handleDeleteAudience}
          onRunCampaign={handleRunCampaign}
          onSaveEdit={handleSaveEdit}
          onCancelEdit={handleCancelEdit}
          onRowClick={(audience) => {
            if (editingAudienceId === audience.short_id) return;
            router.push(`/saved-by-you/${audience.short_id}`);
          }}
          isUpdating={updateAudienceName.isPending}
          runningCampaignAudienceId={runningCampaignAudienceId}
        />
      </div>

      <NewListTypeDialog
        open={showNewListTypeDialog}
        onOpenChange={handleNewListTypeDialogOpenChange}
        onSelectStatic={handleSelectStaticList}
        onSelectDynamic={handleSelectDynamicList}
      />

      <NewStaticListDialog
        open={showNewStaticListDialog}
        onOpenChange={setShowNewStaticListDialog}
        onSuccess={() => {
          toast({
            title: "List created",
            description: "Your static list has been created successfully.",
          });
        }}
      />

      {/* New Dynamic List Dialog */}
      <NewDynamicListDialog
        open={showNewDynamicListDialog}
        onOpenChange={setShowNewDynamicListDialog}
        nameOnlyMode
        onSuccess={() => {
          toast({
            title: "List created",
            description: "Your dynamic list has been created successfully.",
          });
        }}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deletingAudienceId !== null} onOpenChange={(open) => !open && setDeletingAudienceId(null)}>
        <AlertDialogContent className="bg-primary-card border-neutral-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-primary-text">Delete List</AlertDialogTitle>
            <AlertDialogDescription className="text-secondary-text">
              Are you sure you want to delete "{audiences.find(a => a.short_id === deletingAudienceId)?.audience_name}"?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingAudienceId(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-red hover:bg-red/90"
              disabled={deleteAudience.isPending}
            >
              {deleteAudience.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
