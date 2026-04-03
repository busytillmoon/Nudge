"use client";

import * as React from "react";
import { ChevronDown, ChevronRight, Plus, Folder } from "@/components/icons";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useFolders, useCreateAudience, useCreateFolder } from "../api";
import { AudienceListItem } from "./AudienceListItem";
import type { AudienceSummary, FolderSummary } from "../types";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface FolderSectionProps {
  audiences: AudienceSummary[];
  selectedAudienceId?: string | null;
  onSelectAudience?: (audience: AudienceSummary) => void;
  onEditAudience?: (audience: AudienceSummary) => void;
  onDeleteAudience?: (audience: AudienceSummary) => void;
  className?: string;
}

export function FolderSection({
  audiences,
  selectedAudienceId,
  onSelectAudience,
  onEditAudience,
  onDeleteAudience,
  className,
}: FolderSectionProps) {
  const { data: foldersData, isLoading: foldersLoading } = useFolders({});
  const createAudience = useCreateAudience();
  const createFolder = useCreateFolder();
  const { toast } = useToast();

  const folders = foldersData?.folders || [];
  const rootFolders = folders.filter((f) => f.parent_folder_id === null);

  // Group audiences by folder
  const audiencesByFolder = React.useMemo(() => {
    const grouped: Record<number | "none", AudienceSummary[]> = { none: [] };
    audiences.forEach((audience) => {
      const folderKey = audience.folder_id ?? "none";
      if (!grouped[folderKey]) {
        grouped[folderKey] = [];
      }
      grouped[folderKey].push(audience);
    });
    return grouped;
  }, [audiences]);

  // Calculate folder stats
  const folderStats = React.useMemo(() => {
    const stats: Record<number | "none", { listCount: number; totalMembers: number }> = {
      none: {
        listCount: 0,
        totalMembers: 0
      }
    };
    
    Object.keys(audiencesByFolder).forEach((key) => {
      const folderKey = key === "none" ? "none" : Number(key);
      const folderAudiences = audiencesByFolder[folderKey];
      stats[folderKey] = {
        listCount: folderAudiences.length,
        totalMembers: folderAudiences.reduce((sum, a) => sum + a.items_count, 0),
      };
    });
    
    return stats;
  }, [audiencesByFolder]);

  // Expanded state for folders (default: all expanded)
  const [expandedFolders, setExpandedFolders] = React.useState<Set<number | "none">>(new Set());

  // Initialize expanded folders when folders load
  React.useEffect(() => {
    if (rootFolders.length > 0 && expandedFolders.size === 0) {
      setExpandedFolders(new Set([...rootFolders.map((f) => f.id), "none"]));
    }
  }, [rootFolders, expandedFolders.size]);
  
  // Create list state
  const [creatingListInFolder, setCreatingListInFolder] = React.useState<number | "none" | null>(null);
  const [newListName, setNewListName] = React.useState("");
  const [isCreatingList, setIsCreatingList] = React.useState(false);

  // Create folder state
  const [showCreateFolder, setShowCreateFolder] = React.useState(false);
  const [newFolderName, setNewFolderName] = React.useState("");
  const [isCreatingFolder, setIsCreatingFolder] = React.useState(false);

  const toggleFolder = (folderId: number | "none") => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) {
        next.delete(folderId);
      } else {
        next.add(folderId);
      }
      return next;
    });
  };

  const handleCreateList = async (folderId: number | "none") => {
    if (!newListName.trim()) return;

    try {
      setIsCreatingList(true);
      const actualFolderId = folderId === "none" ? null : folderId;
      
      await createAudience.mutateAsync({
        audience_name: newListName.trim(),
        type: "static",
        items: [],
        folder_id: actualFolderId,
      });

      toast({
        title: "List created",
        description: `"${newListName.trim()}" has been created successfully.`,
      });

      setNewListName("");
      setCreatingListInFolder(null);
    } catch (error: any) {
      console.error("Error creating list:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to create list. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsCreatingList(false);
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;

    try {
      setIsCreatingFolder(true);
      await createFolder.mutateAsync({
        folder_name: newFolderName.trim(),
        parent_folder_id: null,
      });

      toast({
        title: "Folder created",
        description: `"${newFolderName.trim()}" folder has been created successfully.`,
      });

      setNewFolderName("");
      setShowCreateFolder(false);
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

  if (foldersLoading) {
    return (
      <div className={cn("flex items-center justify-center py-8", className)}>
        <p className="text-sm text-secondary-text">Loading folders...</p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {/* Uncategorized Section - Show if it has audiences */}
      {audiencesByFolder.none && audiencesByFolder.none.length > 0 ? (
        <Card className="bg-primary-card border-[0.5px] border-primary-border">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <button
                onClick={() => toggleFolder("none")}
                className="flex items-center gap-2 flex-1 text-left group"
              >
                {expandedFolders.has("none") ? (
                  <ChevronDown className="h-4 w-4 text-tertiary-text group-hover:text-primary-text transition-colors" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-tertiary-text group-hover:text-primary-text transition-colors" />
                )}
                <Folder className="h-4 w-4 text-tertiary-text" />
                <span className="text-sm font-semibold text-primary-text">
                  Uncategorized
                </span>
                <span className="text-xs text-tertiary-text ml-2">
                  ({folderStats.none?.listCount || 0} lists, {folderStats.none?.totalMembers || 0} members)
                </span>
              </button>
              {expandedFolders.has("none") && (
                <Button
                  variant="ghost"
                  
                  onClick={(e) => {
                    e.stopPropagation();
                    setCreatingListInFolder("none");
                    setNewListName("");
                  }}
                  className="h-7 text-xs"
                >
                  <Plus className="h-3 w-3 mr-1" />
                  Add List
                </Button>
              )}
            </div>
          </CardHeader>
          {expandedFolders.has("none") && (
            <CardContent className="pt-0">
              <div className="space-y-2">
                {audiencesByFolder.none.map((audience) => (
                  <AudienceListItem
                    key={audience.short_id}
                    audience={audience}
                    isSelected={selectedAudienceId === audience.short_id}
                    onSelect={onSelectAudience}
                    onEdit={onEditAudience}
                    onDelete={onDeleteAudience}
                  />
                ))}
                
                {/* Create list input */}
                {creatingListInFolder === "none" && (
                  <div className="p-3 bg-secondary-bg rounded-lg border border-neutral-border">
                    <Input
                      placeholder="List name"
                      value={newListName}
                      onChange={(e) => setNewListName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleCreateList("none");
                        } else if (e.key === "Escape") {
                          setCreatingListInFolder(null);
                          setNewListName("");
                        }
                      }}
                      className="mb-2 bg-primary-card border-[0.5px] border-neutral-border"
                      autoFocus
                    />
                    <div className="flex gap-2">
                      <Button
                        
                        variant="default"
                        onClick={() => handleCreateList("none")}
                        disabled={!newListName.trim() || isCreatingList}
                        className="flex-1 h-7 text-xs"
                      >
                        {isCreatingList ? "Creating..." : "Create"}
                      </Button>
                      <Button
                        
                        variant="ghost"
                        onClick={() => {
                          setCreatingListInFolder(null);
                          setNewListName("");
                        }}
                        className="h-7 text-xs"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          )}
        </Card>
      ) : null}

      {/* Folder Sections - Show all folders, even empty ones */}
      {rootFolders.map((folder) => {
        const folderAudiences = audiencesByFolder[folder.id] || [];
        const stats = folderStats[folder.id] || { listCount: 0, totalMembers: 0 };
        const isExpanded = expandedFolders.has(folder.id);

        return (
          <Card key={folder.id} className="bg-primary-card border-[0.5px] border-primary-border">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => toggleFolder(folder.id)}
                  className="flex items-center gap-2 flex-1 text-left group"
                >
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4 text-tertiary-text group-hover:text-primary-text transition-colors" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-tertiary-text group-hover:text-primary-text transition-colors" />
                  )}
                  <Folder className="h-4 w-4 text-tertiary-text" />
                  <span className="text-sm font-semibold text-primary-text">
                    {folder.folder_name}
                  </span>
                  <span className="text-xs text-tertiary-text ml-2">
                    ({stats.listCount} lists, {stats.totalMembers} members)
                  </span>
                </button>
                {isExpanded && (
                  <Button
                    variant="ghost"
                    
                    onClick={(e) => {
                      e.stopPropagation();
                      setCreatingListInFolder(folder.id);
                      setNewListName("");
                    }}
                    className="h-7 text-xs"
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Add List
                  </Button>
                )}
              </div>
            </CardHeader>
            {isExpanded && (
              <CardContent className="pt-0">
                <div className="space-y-2">
                  {folderAudiences.length > 0 ? (
                    folderAudiences.map((audience) => (
                      <AudienceListItem
                        key={audience.short_id}
                        audience={audience}
                        isSelected={selectedAudienceId === audience.short_id}
                        onSelect={onSelectAudience}
                        onEdit={onEditAudience}
                        onDelete={onDeleteAudience}
                      />
                    ))
                  ) : (
                    <div className="py-4 text-center text-sm text-tertiary-text">
                      No lists in this folder yet
                    </div>
                  )}
                  
                  {/* Create list input */}
                  {creatingListInFolder === folder.id && (
                    <div className="p-3 bg-secondary-bg rounded-lg border border-neutral-border">
                      <Input
                        placeholder="List name"
                        value={newListName}
                        onChange={(e) => setNewListName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            handleCreateList(folder.id);
                          } else if (e.key === "Escape") {
                            setCreatingListInFolder(null);
                            setNewListName("");
                          }
                        }}
                        className="mb-2 bg-primary-card border-[0.5px] border-neutral-border"
                        autoFocus
                      />
                      <div className="flex gap-2">
                        <Button
                          
                          variant="default"
                          onClick={() => handleCreateList(folder.id)}
                          disabled={!newListName.trim() || isCreatingList}
                          className="flex-1 h-7 text-xs"
                        >
                          {isCreatingList ? "Creating..." : "Create"}
                        </Button>
                        <Button
                          
                          variant="ghost"
                          onClick={() => {
                            setCreatingListInFolder(null);
                            setNewListName("");
                          }}
                          className="h-7 text-xs"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            )}
          </Card>
        );
      })}

      {/* Create New Folder */}
      {!showCreateFolder ? (
        <Card className="bg-secondary-bg border-[0.5px] border-dashed border-neutral-border hover:border-primary-border transition-colors">
          <CardContent className="py-4">
            <Button
              variant="ghost"
              onClick={() => setShowCreateFolder(true)}
              className="w-full justify-center text-tertiary-text hover:text-primary-text"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create New Folder
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-primary-card border-[0.5px] border-primary-border">
          <CardContent className="py-4">
            <Input
              placeholder="Folder name"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleCreateFolder();
                } else if (e.key === "Escape") {
                  setShowCreateFolder(false);
                  setNewFolderName("");
                }
              }}
              className="mb-3 bg-secondary-bg border-[0.5px] border-neutral-border"
              autoFocus
            />
            <div className="flex gap-2">
              <Button
                
                variant="default"
                onClick={handleCreateFolder}
                disabled={!newFolderName.trim() || isCreatingFolder}
                className="flex-1 h-8 text-xs"
              >
                {isCreatingFolder ? "Creating..." : "Create Folder"}
              </Button>
              <Button
                
                variant="ghost"
                onClick={() => {
                  setShowCreateFolder(false);
                  setNewFolderName("");
                }}
                className="h-8 text-xs"
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
