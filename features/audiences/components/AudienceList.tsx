"use client";

import * as React from "react";
import { Loader2, ChevronRight, ChevronDown } from "@/components/icons";
import { useAudiencesList, useFolders } from "../api";
import { AudienceListItem } from "./AudienceListItem";
import type { AudienceSummary } from "../types";
import { cn } from "@/lib/utils";

interface AudienceListProps {
  selectedAudienceId?: string | null;
  onSelectAudience?: (audience: AudienceSummary) => void;
  onEditAudience?: (audience: AudienceSummary) => void;
  onDeleteAudience?: (audience: AudienceSummary) => void;
  className?: string;
  filterType?: "static" | "dynamic" | "all";
}

export function AudienceList({
  selectedAudienceId,
  onSelectAudience,
  onEditAudience,
  onDeleteAudience,
  className,
  filterType = "all",
}: AudienceListProps) {
  const { data, isLoading, error } = useAudiencesList({});
  const { data: foldersData } = useFolders({});
  const [expandedFolders, setExpandedFolders] = React.useState<Set<number>>(new Set());

  const audiences = React.useMemo(() => {
    if (!data?.audiences) return [];
    let filtered = data.audiences;
    if (filterType !== "all") {
      filtered = filtered.filter((a) => a.type === filterType);
    }
    return filtered;
  }, [data, filterType]);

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

  const toggleFolder = (folderId: number) => {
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

  if (isLoading) {
    return (
      <div className={cn("flex items-center justify-center py-8", className)}>
        <Loader2 className="h-6 w-6 animate-spin text-tertiary-text" />
      </div>
    );
  }

  if (error) {
    return (
      <div className={cn("flex items-center justify-center py-8", className)}>
        <p className="text-sm text-red">Failed to load audiences</p>
      </div>
    );
  }

  if (audiences.length === 0) {
    return (
      <div className={cn("flex items-center justify-center py-8", className)}>
        <p className="text-sm text-tertiary-text">No audiences found</p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      {/* Uncategorized audiences */}
      {audiencesByFolder.none && audiencesByFolder.none.length > 0 && (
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
        </div>
      )}

      {/* Folders with their audiences */}
      {rootFolders.map((folder) => {
        const folderAudiences = audiencesByFolder[folder.id] || [];
        if (folderAudiences.length === 0) return null;
        
        const isExpanded = expandedFolders.has(folder.id);
        
        return (
          <div key={folder.id} className="space-y-2">
            {/* Folder header */}
            <button
              onClick={() => toggleFolder(folder.id)}
              className="flex items-center gap-2 w-full px-2 py-1.5 rounded-md hover:bg-secondary-bg transition-colors text-left"
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4 text-tertiary-text" />
              ) : (
                <ChevronRight className="h-4 w-4 text-tertiary-text" />
              )}
              <span className="text-sm font-medium text-primary-text">
                {folder.folder_name}
              </span>
              <span className="text-xs text-tertiary-text ml-auto">
                ({folderAudiences.length})
              </span>
            </button>
            
            {/* Folder audiences */}
            {isExpanded && (
              <div className="pl-6 space-y-2">
                {folderAudiences.map((audience) => (
                  <AudienceListItem
                    key={audience.short_id}
                    audience={audience}
                    isSelected={selectedAudienceId === audience.short_id}
                    onSelect={onSelectAudience}
                    onEdit={onEditAudience}
                    onDelete={onDeleteAudience}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
