"use client";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDmHistory, useDeleteMessage } from "../api";
import type { DmSource, DmMessageStatus } from "../types";
import { Loader2, ChevronLeft, ChevronRight, Trash2 } from "@/components/icons";

const PAGE_SIZE = 20;

const statusStyles: Record<DmMessageStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  sent: { label: "Sent", variant: "outline" },
  pending: { label: "Pending", variant: "secondary" },
  failed: { label: "Failed", variant: "destructive" },
};

const sourceLabels: Record<DmSource, string> = {
  manual: "Manual",
  bulk: "Bulk",
  bulk_list: "List",
  workflow: "Workflow",
  auto_reply: "Auto Reply",
};

export function DmHistoryTable() {
  const [offset, setOffset] = useState(0);
  const [sourceFilter, setSourceFilter] = useState<DmSource | "all">("all");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; handle: string } | null>(null);

  const { data, isLoading } = useDmHistory({
    limit: PAGE_SIZE,
    offset,
    source: sourceFilter === "all" ? undefined : sourceFilter,
  });

  const { mutate: deleteMessage, isPending: isDeleting } = useDeleteMessage();

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const hasNext = offset + PAGE_SIZE < total;
  const hasPrev = offset > 0;

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    deleteMessage(deleteTarget.id, {
      onSettled: () => setDeleteTarget(null),
    });
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        {/* Filter */}
        <div className="flex items-center gap-3">
          <label className="text-sm text-muted-foreground">Source:</label>
          <Select
            value={sourceFilter}
            onValueChange={(v) => {
              setSourceFilter(v as DmSource | "all");
              setOffset(0);
            }}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="manual">Manual</SelectItem>
              <SelectItem value="bulk">Bulk</SelectItem>
              <SelectItem value="bulk_list">List</SelectItem>
              <SelectItem value="workflow">Workflow</SelectItem>
              <SelectItem value="auto_reply">Auto Reply</SelectItem>
            </SelectContent>
          </Select>
          <span className="text-xs text-muted-foreground ml-auto">
            {total} total messages
          </span>
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-12 text-sm text-muted-foreground">
            No DM history found.
          </div>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Recipient</TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Scheduled For</TableHead>
                  <TableHead>Sent At</TableHead>
                  <TableHead className="w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      @{item.recipient_x_handle}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-muted-foreground">
                      {item.message_text}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusStyles[item.status]?.variant ?? "secondary"}>
                        {statusStyles[item.status]?.label ?? item.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {sourceLabels[item.source] ?? item.source}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {item.scheduled_time
                        ? new Date(item.scheduled_time.replace(" ", "T") + "Z").toLocaleString()
                        : "-"}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {item.sent_at
                        ? new Date(item.sent_at.replace(" ", "T") + "Z").toLocaleString()
                        : "-"}
                    </TableCell>
                    <TableCell>
                      {item.status === "pending" && item.source !== "action_campaign_bulk" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleteTarget({ id: item.id, handle: item.recipient_x_handle })}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Pagination */}
        {total > PAGE_SIZE && (
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              Showing {offset + 1}-{Math.min(offset + PAGE_SIZE, total)} of {total}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={!hasPrev}
                onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                disabled={!hasNext}
                onClick={() => setOffset(offset + PAGE_SIZE)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Delete confirmation dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete scheduled message?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the pending DM to{" "}
              <span className="font-medium">@{deleteTarget?.handle}</span> and
              reschedule any messages behind it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
