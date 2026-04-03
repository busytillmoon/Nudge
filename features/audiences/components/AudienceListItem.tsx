"use client";

import * as React from "react";
import { Trash2, Edit2, Paintbrush, SlidersHorizontal } from "@/components/icons";
import { Button } from "@/components/ui/button";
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
import type { AudienceSummary } from "../types";
import { cn } from "@/lib/utils";

interface AudienceListItemProps {
  audience: AudienceSummary;
  isSelected?: boolean;
  onSelect?: (audience: AudienceSummary) => void;
  onEdit?: (audience: AudienceSummary) => void;
  onDelete?: (audience: AudienceSummary) => void;
  className?: string;
}

export function AudienceListItem({
  audience,
  isSelected = false,
  onSelect,
  onEdit,
  onDelete,
  className,
}: AudienceListItemProps) {
  const [showDeleteDialog, setShowDeleteDialog] = React.useState(false);

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = () => {
    setShowDeleteDialog(false);
    onDelete?.(audience);
  };

  const IconComponent = audience.type === "dynamic" ? SlidersHorizontal : Paintbrush;

  return (
    <>
      <div
        className={cn(
          "flex items-center justify-between p-4 rounded-xl border-[0.5px] transition-colors",
          isSelected
            ? "bg-surface-secondary-bg border-red"
            : "bg-primary-card border-primary-border hover:bg-secondary-bg",
          className
        )}
      >
        <button
          onClick={() => onSelect?.(audience)}
          className="flex-1 text-left flex items-center gap-3 min-w-0"
        >
          {/* Icon on far left */}
          <div className="flex items-center justify-center w-10 h-10 rounded-full bg-secondary-bg shrink-0">
            <IconComponent className="h-5 w-5 text-tertiary-text" />
          </div>

          {/* Name, type, and member count in middle */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-sm font-semibold text-primary-text truncate">
                {audience.audience_name}
              </h3>
              {audience.type === "dynamic" && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 shrink-0">
                  Dynamic
                </span>
              )}
            </div>
            <p className="text-xs text-tertiary-text">
              {audience.items_count.toLocaleString()} {audience.items_count === 1 ? "member" : "members"}
            </p>
          </div>
        </button>

        {/* Action buttons on far right */}
        <div className="flex items-center gap-2 shrink-0 ml-4">
          {onEdit && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 hover:bg-secondary-bg"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(audience);
              }}
            >
              <Edit2 className="h-4 w-4 text-tertiary-text" />
            </Button>
          )}
          {onDelete && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 hover:bg-secondary-bg"
              onClick={handleDeleteClick}
            >
              <Trash2 className="h-4 w-4 text-tertiary-text hover:text-red" />
            </Button>
          )}
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-primary-card border-[0.5px] border-primary-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-primary-text">
              Delete Audience
            </AlertDialogTitle>
            <AlertDialogDescription className="text-secondary-text">
              Are you sure you want to delete "{audience.audience_name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setShowDeleteDialog(false)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-red hover:bg-red/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
