"use client";

import * as React from "react";
import { ChevronRight, Plus, Loader2 } from "@/components/icons";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useFolders, useCreateFolder } from "../api";
import type { FolderSummary } from "../types";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface FolderSelectProps {
  value?: number | null;
  onValueChange?: (folderId: number | null) => void;
  placeholder?: string;
  className?: string;
  showCreateOption?: boolean;
}

export function FolderSelect({
  value,
  onValueChange,
  placeholder = "Select folder",
  className,
  showCreateOption = true,
}: FolderSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [isCreating, setIsCreating] = React.useState(false);
  const [newFolderName, setNewFolderName] = React.useState("");
  const [showCreateInput, setShowCreateInput] = React.useState(false);

  const { data: foldersData, isLoading } = useFolders({});
  const createFolder = useCreateFolder();
  const { toast } = useToast();

  const folders = foldersData?.folders || [];
  // Filter root folders (parent_folder_id is null) for one-level display
  const rootFolders = folders.filter((f) => f.parent_folder_id === null);

  const selectedFolder = folders.find((f) => f.id === value);

  const handleSelectFolder = (folder: FolderSummary) => {
    onValueChange?.(folder.id);
    setOpen(false);
  };

  const handleCreateNew = async () => {
    if (!newFolderName.trim()) return;

    try {
      setIsCreating(true);
      const result = await createFolder.mutateAsync({
        folder_name: newFolderName.trim(),
        parent_folder_id: null, // Root level for now
      });

      if (result.success && result.folder) {
        onValueChange?.(result.folder.id);
        setOpen(false);
        setNewFolderName("");
        setShowCreateInput(false);
        toast({
          title: "Folder created",
          description: `"${newFolderName}" has been created successfully.`,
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
      setIsCreating(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className={cn(
            "flex items-center justify-between w-full px-3 py-2 text-sm rounded-md border border-neutral-border bg-secondary-bg hover:bg-tertiary-bg transition-colors text-left",
            className
          )}
        >
          <span className={cn("truncate", !selectedFolder && "text-tertiary-text")}>
            {selectedFolder ? (
              <span className="flex items-center gap-1.5">
                <span>{selectedFolder.folder_name}</span>
              </span>
            ) : (
              placeholder
            )}
          </span>
          <ChevronRight className="h-4 w-4 text-tertiary-text flex-shrink-0 ml-2" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[240px] p-0 bg-primary-card border border-neutral-border rounded-lg text-primary-text backdrop-blur-[50px]"
        align="start"
        sideOffset={4}
      >
        <div className="flex flex-col items-start p-1">
          {isLoading ? (
            <div className="flex items-center justify-center py-4 w-full">
              <Loader2 className="h-4 w-4 animate-spin text-tertiary-text" />
            </div>
          ) : (
            <>
              {/* Folder list */}
              <div className="flex flex-col items-start p-1 w-full">
                <div className="flex flex-row items-start px-2 py-1.5 w-full">
                  <span className="text-xs font-medium text-tertiary-text leading-4">
                    Select folder
                  </span>
                </div>

                {/* None option */}
                <button
                  onClick={() => {
                    onValueChange?.(null);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex flex-row items-center px-2 py-1.5 gap-2 w-full rounded-md transition-colors text-left",
                    "hover:bg-secondary-bg",
                    !value && "bg-secondary-bg"
                  )}
                >
                  <span className="text-sm font-normal text-primary-text leading-5">
                    None (Uncategorized)
                  </span>
                </button>

                {/* Folders */}
                {rootFolders.map((folder) => {
                  const isSelected = value === folder.id;
                  return (
                    <button
                      key={folder.id}
                      onClick={() => handleSelectFolder(folder)}
                      className={cn(
                        "flex flex-row items-center px-2 py-1.5 gap-2 w-full rounded-md transition-colors text-left",
                        "hover:bg-secondary-bg",
                        isSelected && "bg-secondary-bg"
                      )}
                    >
                      <ChevronRight className="w-4 h-4 text-tertiary-text flex-shrink-0" />
                      <span className="text-sm font-normal text-primary-text leading-5 truncate flex-1">
                        {folder.folder_name}
                      </span>
                    </button>
                  );
                })}

                {/* Create new option */}
                {showCreateOption && !showCreateInput && (
                  <button
                    onClick={() => setShowCreateInput(true)}
                    className="flex flex-row items-center px-2 py-1.5 gap-2 w-full rounded-md transition-colors text-left hover:bg-secondary-bg mt-1"
                  >
                    <div className="flex items-center justify-center w-4 h-4 flex-shrink-0">
                      <Plus className="w-4 h-4 text-tertiary-text" />
                    </div>
                    <span className="text-sm font-normal text-tertiary-text leading-5">
                      Create new folder
                    </span>
                  </button>
                )}
              </div>

              {/* Create new input section */}
              {showCreateInput && (
                <div className="w-full p-1 border-t border-neutral-border mt-1">
                  <Input
                    placeholder="Folder name"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleCreateNew();
                      } else if (e.key === "Escape") {
                        setShowCreateInput(false);
                        setNewFolderName("");
                      }
                    }}
                    className="w-full mb-2 bg-secondary-bg border-[0.5px] border-neutral-border rounded-md text-sm"
                    autoFocus
                  />
                  <div className="flex gap-2">
                    <Button
                      
                      variant="default"
                      onClick={handleCreateNew}
                      disabled={!newFolderName.trim() || isCreating}
                      className="flex-1 h-8 text-xs"
                    >
                      {isCreating ? (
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
                        setShowCreateInput(false);
                        setNewFolderName("");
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
  );
}
