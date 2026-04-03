"use client";

import * as React from "react";
import { Plus, Loader2, Check, Folder, FolderPlus } from "@/components/icons";
import Image from "next/image";

// Custom icon component: Uses image from public folder
function FolderPlusIcon({ className }: { className?: string }) {
    return (
        <div className={cn("relative bg-tertiary-bg rounded-full p-2 flex items-center justify-center", className)}>
            <Image
                src="/Save Folder.png"
                alt="Save folder"
                width={16}
                height={16}
                className="w-4 h-4"
            />
        </div>
    );
}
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
import { useCreateAudience, useAudiencesList, useFolders, useCreateFolder } from "../api";
import type { DirectoryFilterParams } from "@/features/directory/types";
import type { AudienceSummary } from "../types";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { ToastAction } from "@/components/ui/toast";

interface SaveFiltersAsAudiencePopoverProps {
    filters: DirectoryFilterParams;
    onSuccess?: () => void;
    className?: string;
    trigger?: React.ReactNode;
    /** When true, only show folder names - no existing list names on hover. For creating new dynamic lists. */
    createNewOnly?: boolean;
    /** When createNewOnly, called when user clicks a folder - open NewDynamicListDialog with this folderId (null = Uncategorized) */
    onOpenNewDynamicList?: (folderId: number | null) => void;
}

export function SaveFiltersAsAudiencePopover({
    filters,
    onSuccess,
    className,
    trigger,
    createNewOnly = false,
    onOpenNewDynamicList,
}: SaveFiltersAsAudiencePopoverProps) {
    const [open, setOpen] = React.useState(false);
    const [isCreatingList, setIsCreatingList] = React.useState(false);
    const [isCreatingFolder, setIsCreatingFolder] = React.useState(false);
    const [newAudienceName, setNewAudienceName] = React.useState("");
    const [newFolderName, setNewFolderName] = React.useState("");
    const [showCreateListInput, setShowCreateListInput] = React.useState(false);
    const [showCreateFolderInput, setShowCreateFolderInput] = React.useState(false);
    const [selectedAudienceId, setSelectedAudienceId] = React.useState<string | null>(null);
    const [hoveredFolderId, setHoveredFolderId] = React.useState<number | "none" | null>(null);
    const [createListInFolderId, setCreateListInFolderId] = React.useState<number | "none" | null>(null);

    const { data: audiencesData, isLoading } = useAudiencesList({});
    const { data: foldersData } = useFolders({});
    const createAudience = useCreateAudience();
    const createFolder = useCreateFolder();
    const { toast } = useToast();
    const router = useRouter();

    const audiences = audiencesData?.audiences || [];
    const dynamicAudiences = audiences.filter((a) => a.type === "dynamic");
    const folders = foldersData?.folders || [];
    const rootFolders = folders.filter((f) => f.parent_folder_id === null);

    // Group audiences by folder
    const audiencesByFolder = React.useMemo(() => {
        const grouped: Record<number | "none", AudienceSummary[]> = { none: [] };
        dynamicAudiences.forEach((audience) => {
            const folderKey = audience.folder_id ?? "none";
            if (!grouped[folderKey]) {
                grouped[folderKey] = [];
            }
            grouped[folderKey].push(audience);
        });
        return grouped;
    }, [dynamicAudiences]);

    const handleSelectAudience = async (audience: AudienceSummary) => {
        try {
            setSelectedAudienceId(audience.short_id);
            // Create a new audience with same name and new filters
            // Note: We create a new one since API doesn't support updating filter_config
            const timestamp = new Date().toISOString().slice(0, 10);
            const newName = `${audience.audience_name} (${timestamp})`;

            const result = await createAudience.mutateAsync({
                audience_name: newName,
                type: "dynamic",
                filter_config: filters,
                folder_id: audience.folder_id,
            });

            if (result.success && result.audience) {
                setOpen(false);
                setSelectedAudienceId(null);
                onSuccess?.();
                toast({
                    title: "List created",
                    description: `"${newName}" has been created successfully.`,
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
        } catch (error: any) {
            console.error("Error creating audience:", error);
            setSelectedAudienceId(null);
            toast({
                title: "Error",
                description: error.message || "Failed to create audience. Please try again.",
                variant: "destructive",
            });
        }
    };

    const handleCreateNewList = async (folderId: number | "none" | null) => {
        if (!newAudienceName.trim()) return;

        try {
            setIsCreatingList(true);
            const actualFolderId = folderId === "none" ? null : folderId;

            const result = await createAudience.mutateAsync({
                audience_name: newAudienceName.trim(),
                type: "dynamic",
                filter_config: filters,
                folder_id: actualFolderId,
            });

            if (result.success && result.audience) {
                const createdName = newAudienceName.trim();
                setOpen(false);
                setNewAudienceName("");
                setCreateListInFolderId(null);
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
        } catch (error: any) {
            console.error("Error creating audience:", error);
            toast({
                title: "Error",
                description: error.message || "Failed to create list. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsCreatingList(false);
        }
    };

    const handleCreateNewFolder = async () => {
        if (!newFolderName.trim()) return;

        try {
            setIsCreatingFolder(true);
            const result = await createFolder.mutateAsync({
                folder_name: newFolderName.trim(),
                parent_folder_id: null,
            });

            if (result.success && result.folder) {
                setNewFolderName("");
                setShowCreateFolderInput(false);
                toast({
                    title: "Folder created",
                    description: `"${newFolderName.trim()}" folder has been created successfully.`,
                });
            }
        } catch (error: any) {
            console.error("Error creating folder:", error);
            toast({
                title: "Error",
                description: error.message || "Failed to create folder. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsCreatingFolder(false);
        }
    };

    const isInAudience = (audience: AudienceSummary) => {
        return selectedAudienceId === audience.short_id;
    };

    const hasFilters = Object.keys(filters).some(
        (key) => filters[key as keyof DirectoryFilterParams]
    );

    const defaultTrigger = (
        <button
            disabled={!hasFilters}
            className={cn(
                "inline-flex items-center justify-center rounded-md p-1.5 transition-colors",
                "disabled:opacity-50 disabled:cursor-not-allowed",
                className
            )}
        >
            <FolderPlusIcon />
        </button>
    );

    return (
        <TooltipProvider>
            <Popover open={open} onOpenChange={setOpen}>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <PopoverTrigger asChild>
                            {trigger || defaultTrigger}
                        </PopoverTrigger>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>Save current filters as audience list</p>
                    </TooltipContent>
                </Tooltip>
                <PopoverContent
                    className="w-[240px] p-0 bg-primary-card border border-subtle-border rounded-lg text-primary-text relative shadow-[var(--shadow-md)]"
                    align="start"
                    side="left"
                    sideOffset={4}
                    onMouseLeave={() => setHoveredFolderId(null)}
                >
                    <div className="flex flex-col items-start p-1">
                        {isLoading ? (
                            <div className="flex items-center justify-center py-4 w-full">
                                <Loader2 className="h-4 w-4 animate-spin text-tertiary-text" />
                            </div>
                        ) : (
                            <>
                                <div className="flex flex-col items-start p-1 w-full">
                                    {/* Create new folder option */}
                                    {!showCreateFolderInput ? (
                                        <button
                                            onClick={() => setShowCreateFolderInput(true)}
                                            className="flex flex-row items-center px-2 py-1.5 gap-2 w-full rounded-md transition-colors text-left"
                                        >
                                            <FolderPlus className="w-4 h-4 text-tertiary-text flex-shrink-0" />
                                            <span className="text-sm font-normal text-primary-text leading-5">
                                                Create new
                                            </span>
                                        </button>
                                    ) : (
                                        <div className="w-full p-1">
                                            <Input
                                                placeholder="Folder name"
                                                value={newFolderName}
                                                onChange={(e) => setNewFolderName(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter") {
                                                        handleCreateNewFolder();
                                                    } else if (e.key === "Escape") {
                                                        setShowCreateFolderInput(false);
                                                        setNewFolderName("");
                                                    }
                                                }}
                                                className="w-full mb-2 bg-secondary-bg border-[0.5px] border-neutral-border rounded-md text-sm"
                                                autoFocus
                                            />
                                            <div className="flex gap-2">
                                                <Button
                                                    
                                                    variant="default"
                                                    onClick={handleCreateNewFolder}
                                                    disabled={!newFolderName.trim() || isCreatingFolder}
                                                    className="flex-1 h-8 text-xs"
                                                >
                                                    {isCreatingFolder ? (
                                                        <>
                                                            <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                                            Creating...
                                                        </>
                                                    ) : (
                                                        "Create Folder"
                                                    )}
                                                </Button>
                                                <Button
                                                    
                                                    variant="ghost"
                                                    onClick={() => {
                                                        setShowCreateFolderInput(false);
                                                        setNewFolderName("");
                                                    }}
                                                    className="h-8 text-xs"
                                                >
                                                    Cancel
                                                </Button>
                                            </div>
                                        </div>
                                    )}

                                    {/* Separator */}
                                    {(rootFolders.length > 0 || (audiencesByFolder.none && audiencesByFolder.none.length > 0)) && (
                                        <div className="w-full h-[1px] bg-neutral-border my-1" />
                                    )}

                                    {/* Folders */}
                                    {rootFolders.map((folder) => {
                                        const folderAudiences = audiencesByFolder[folder.id] || [];
                                        const isHovered = !createNewOnly && hoveredFolderId === folder.id;
                                        return (
                                            <div
                                                key={folder.id}
                                                className="relative w-full"
                                                onMouseEnter={!createNewOnly ? () => setHoveredFolderId(folder.id) : undefined}
                                                onMouseLeave={!createNewOnly ? () => {
                                                    if (createListInFolderId !== folder.id) {
                                                        setHoveredFolderId(null);
                                                    }
                                                } : undefined}
                                                onClick={createNewOnly ? () => {
                                                    setOpen(false);
                                                    onOpenNewDynamicList?.(folder.id);
                                                } : undefined}
                                            >
                                                <div className={cn(
                                                    "flex flex-row items-center px-2 py-1.5 gap-2 w-full rounded-md transition-colors",
                                                    createNewOnly ? "hover:bg-red-bg cursor-pointer" : isHovered ? "bg-red text-white" : "hover:bg-red-bg"
                                                )}>
                                                    <Folder className={cn(
                                                        "w-4 h-4 flex-shrink-0",
                                                        isHovered ? "text-white" : "text-tertiary-text"
                                                    )} />
                                                    <span className={cn(
                                                        "text-sm font-normal leading-5 truncate flex-1",
                                                        isHovered ? "text-white" : "text-primary-text"
                                                    )}>
                                                        {folder.folder_name}
                                                    </span>
                                                </div>

                                                {/* Submenu for folder lists (only when not createNewOnly) */}
                                                {!createNewOnly && hoveredFolderId === folder.id && (
                                                    <div
                                                        className="absolute right-full top-0 mr-1 w-[240px] p-1 bg-primary-card border border-neutral-border rounded-lg shadow-lg z-50"
                                                        onMouseEnter={() => setHoveredFolderId(folder.id)}
                                                        onMouseLeave={() => {
                                                            if (createListInFolderId !== folder.id) {
                                                                setHoveredFolderId(null);
                                                            }
                                                        }}
                                                    >
                                                        {folderAudiences.length > 0 && (
                                                            <>
                                                                {folderAudiences.map((audience) => {
                                                                    const isSelected = isInAudience(audience);
                                                                    return (
                                                                        <button
                                                                            key={audience.short_id}
                                                                            onClick={() => handleSelectAudience(audience)}
                                                                            className={cn(
                                                                                "flex flex-row items-center px-2 py-1.5 gap-2 w-full rounded-md transition-colors text-left",
                                                                                "hover:bg-secondary-bg",
                                                                                isSelected && "bg-secondary-bg"
                                                                            )}
                                                                        >
                                                                            <div className="flex flex-col items-start flex-1 min-w-0">
                                                                                <span className="text-sm font-normal text-primary-text leading-5 truncate w-full">
                                                                                    {audience.audience_name}
                                                                                </span>
                                                                                {audience.items_count > 0 && (
                                                                                    <span className="text-xs font-normal text-secondary-text leading-4">
                                                                                        {audience.items_count} {audience.items_count === 1 ? "member" : "members"}
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                            {isSelected && (
                                                                                <div className="flex flex-col items-start w-4 h-4 flex-shrink-0">
                                                                                    <Check className="w-4 h-4 text-secondary-text" />
                                                                                </div>
                                                                            )}
                                                                        </button>
                                                                    );
                                                                })}
                                                            </>
                                                        )}

                                                        {/* Create new list button */}
                                                        {!showCreateListInput || createListInFolderId !== folder.id ? (
                                                            <button
                                                                onClick={() => {
                                                                    setCreateListInFolderId(folder.id);
                                                                    setShowCreateListInput(true);
                                                                    setNewAudienceName("");
                                                                }}
                                                                className={cn(
                                                                    "flex flex-row items-center px-2 py-1.5 gap-2 w-full rounded-md transition-colors text-left hover:bg-secondary-bg",
                                                                    folderAudiences.length > 0 && "mt-1 border-t border-neutral-border pt-1"
                                                                )}
                                                            >
                                                                <div className="flex items-center justify-center w-4 h-4 flex-shrink-0">
                                                                    <Plus className="w-4 h-4 text-tertiary-text" />
                                                                </div>
                                                                <span className="text-sm font-normal text-tertiary-text leading-5">
                                                                    Create new list
                                                                </span>
                                                            </button>
                                                        ) : (
                                                            <div className={cn("mt-1", folderAudiences.length > 0 && "border-t border-neutral-border pt-1")}>
                                                                <Input
                                                                    placeholder="List name"
                                                                    value={newAudienceName}
                                                                    onChange={(e) => setNewAudienceName(e.target.value)}
                                                                    onKeyDown={(e) => {
                                                                        if (e.key === "Enter") {
                                                                            handleCreateNewList(folder.id);
                                                                        } else if (e.key === "Escape") {
                                                                            setShowCreateListInput(false);
                                                                            setNewAudienceName("");
                                                                            setCreateListInFolderId(null);
                                                                            setHoveredFolderId(null);
                                                                        }
                                                                    }}
                                                                    className="w-full mb-2 bg-secondary-bg border-[0.5px] border-neutral-border rounded-md text-sm"
                                                                    autoFocus
                                                                />
                                                                <div className="flex gap-2">
                                                                    <Button
                                                                        
                                                                        variant="default"
                                                                        onClick={() => handleCreateNewList(folder.id)}
                                                                        disabled={!newAudienceName.trim() || isCreatingList}
                                                                        className="flex-1 h-8 text-xs"
                                                                    >
                                                                        {isCreatingList ? (
                                                                            <>
                                                                                <Loader2 className="h-3 w-3 animate-spin mr-1" />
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
                                                                            setCreateListInFolderId(null);
                                                                            setHoveredFolderId(null);
                                                                        }}
                                                                        className="h-8 text-xs"
                                                                    >
                                                                        Cancel
                                                                    </Button>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}

                                    {/* Uncategorized folder */}
                                    <div
                                        className="relative w-full"
                                        onMouseEnter={!createNewOnly ? () => setHoveredFolderId("none") : undefined}
                                        onMouseLeave={!createNewOnly ? () => {
                                            if (createListInFolderId !== "none") {
                                                setHoveredFolderId(null);
                                            }
                                        } : undefined}
                                        onClick={createNewOnly ? () => {
                                            setOpen(false);
                                            onOpenNewDynamicList?.(null);
                                        } : undefined}
                                    >
                                        <div className={cn(
                                            "flex flex-row items-center px-2 py-1.5 gap-2 w-full rounded-md transition-colors",
                                            createNewOnly ? "hover:bg-red-bg cursor-pointer" : hoveredFolderId === "none" ? "bg-red text-white" : "hover:bg-red/10"
                                        )}>
                                            <Folder className={cn(
                                                "w-4 h-4 flex-shrink-0",
                                                hoveredFolderId === "none" ? "text-white" : "text-tertiary-text"
                                            )} />
                                            <span className={cn(
                                                "text-sm font-normal leading-5 truncate flex-1",
                                                hoveredFolderId === "none" ? "text-white" : "text-primary-text"
                                            )}>
                                                Uncategorized
                                            </span>
                                        </div>

                                        {/* Submenu for uncategorized lists (only when not createNewOnly) */}
                                        {!createNewOnly && hoveredFolderId === "none" && (
                                            <div
                                                className="absolute right-full top-0 mr-1 w-[240px] p-1 bg-primary-card border border-neutral-border rounded-lg shadow-lg z-50"
                                                onMouseEnter={() => setHoveredFolderId("none")}
                                                onMouseLeave={() => {
                                                    if (createListInFolderId !== "none") {
                                                        setHoveredFolderId(null);
                                                    }
                                                }}
                                            >
                                                {audiencesByFolder.none && audiencesByFolder.none.length > 0 && (
                                                    <>
                                                        {audiencesByFolder.none.map((audience) => {
                                                            const isSelected = isInAudience(audience);
                                                            return (
                                                                <button
                                                                    key={audience.short_id}
                                                                    onClick={() => handleSelectAudience(audience)}
                                                                    className={cn(
                                                                        "flex flex-row items-center px-2 py-1.5 gap-2 w-full rounded-md transition-colors text-left",
                                                                        "hover:bg-secondary-bg",
                                                                        isSelected && "bg-secondary-bg"
                                                                    )}
                                                                >
                                                                    <div className="flex flex-col items-start flex-1 min-w-0">
                                                                        <span className="text-sm font-normal text-primary-text leading-5 truncate w-full">
                                                                            {audience.audience_name}
                                                                        </span>
                                                                        {audience.items_count > 0 && (
                                                                            <span className="text-xs font-normal text-secondary-text leading-4">
                                                                                {audience.items_count} {audience.items_count === 1 ? "member" : "members"}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    {isSelected && (
                                                                        <div className="flex flex-col items-start w-4 h-4 flex-shrink-0">
                                                                            <Check className="w-4 h-4 text-secondary-text" />
                                                                        </div>
                                                                    )}
                                                                </button>
                                                            );
                                                        })}
                                                    </>
                                                )}

                                                {/* Create new list button in submenu */}
                                                {!showCreateListInput || createListInFolderId !== "none" ? (
                                                    <button
                                                        onClick={() => {
                                                            setCreateListInFolderId("none");
                                                            setShowCreateListInput(true);
                                                            setNewAudienceName("");
                                                        }}
                                                        className="flex flex-row items-center px-2 py-1.5 gap-2 w-full rounded-md transition-colors text-left hover:bg-secondary-bg mt-1 border-t border-neutral-border pt-1"
                                                    >
                                                        <Plus className="w-4 h-4 text-tertiary-text flex-shrink-0" />
                                                        <span className="text-sm font-normal text-tertiary-text leading-5">
                                                            Create new list
                                                        </span>
                                                    </button>
                                                ) : (
                                                    <div className="mt-1 border-t border-neutral-border pt-1">
                                                        <Input
                                                            placeholder="List name"
                                                            value={newAudienceName}
                                                            onChange={(e) => setNewAudienceName(e.target.value)}
                                                            onKeyDown={(e) => {
                                                                if (e.key === "Enter") {
                                                                    handleCreateNewList("none");
                                                                } else if (e.key === "Escape") {
                                                                    setShowCreateListInput(false);
                                                                    setCreateListInFolderId(null);
                                                                    setNewAudienceName("");
                                                                }
                                                            }}
                                                            className="w-full mb-2 bg-secondary-bg border-[0.5px] border-neutral-border rounded-md text-sm"
                                                            autoFocus
                                                        />
                                                        <div className="flex gap-2">
                                                            <Button
                                                                
                                                                variant="default"
                                                                onClick={() => handleCreateNewList("none")}
                                                                disabled={!newAudienceName.trim() || isCreatingList}
                                                                className="flex-1 h-8 text-xs"
                                                            >
                                                                {isCreatingList ? (
                                                                    <>
                                                                        <Loader2 className="h-3 w-3 animate-spin mr-1" />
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
                                                                    setCreateListInFolderId(null);
                                                                    setNewAudienceName("");
                                                                    setHoveredFolderId(null);
                                                                }}
                                                                className="h-8 text-xs"
                                                            >
                                                                Cancel
                                                            </Button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </PopoverContent>
            </Popover>
        </TooltipProvider>
    );
}
