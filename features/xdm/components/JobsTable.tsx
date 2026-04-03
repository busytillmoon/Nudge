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
import { useXdmJobs, useDeleteJob } from "../api";
import { BulkDmProgress } from "./BulkDmProgress";
import type { DmJobStatus } from "../types";
import { Loader2, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Trash2 } from "@/components/icons";

const PAGE_SIZE = 20;

const statusStyles: Record<DmJobStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "Pending", variant: "secondary" },
  in_progress: { label: "In Progress", variant: "default" },
  completed: { label: "Completed", variant: "outline" },
  failed: { label: "Failed", variant: "destructive" },
};

export function JobsTable() {
  const [offset, setOffset] = useState(0);
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; preview: string } | null>(null);

  const { data: jobs, isLoading } = useXdmJobs({ limit: PAGE_SIZE, offset });
  const { mutate: deleteJob, isPending: isDeleting } = useDeleteJob();

  const items = jobs ?? [];

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    deleteJob(deleteTarget.id, {
      onSettled: () => setDeleteTarget(null),
    });
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-12 text-sm text-muted-foreground">
            No bulk DM jobs found.
          </div>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8"></TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead>Recipients</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Scheduled For</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((job) => (
                  <>
                    <TableRow
                      key={job.job_id}
                      className="cursor-pointer"
                      onClick={() =>
                        setExpandedJobId(
                          expandedJobId === job.job_id ? null : job.job_id
                        )
                      }
                    >
                      <TableCell>
                        {expandedJobId === job.job_id ? (
                          <ChevronUp className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-muted-foreground" />
                        )}
                      </TableCell>
                      <TableCell className="max-w-[180px] truncate text-muted-foreground">
                        {job.message_text}
                      </TableCell>
                      <TableCell>{job.total_recipients}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {job.sent_count} sent / {job.failed_count} failed
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusStyles[job.status]?.variant ?? "secondary"}>
                          {statusStyles[job.status]?.label ?? job.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {job.source}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {job.scheduled_at
                          ? new Date(job.scheduled_at).toLocaleString(undefined, {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                              timeZone: "UTC",
                            })
                          : "-"}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {new Date(job.created_at).toLocaleString()}
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        {job.status === "pending" && job.source !== "action_campaign_bulk" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            onClick={() =>
                              setDeleteTarget({
                                id: job.job_id,
                                preview: job.message_text?.slice(0, 60) ?? "",
                              })
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                    {expandedJobId === job.job_id && (
                      <TableRow key={`${job.job_id}-detail`}>
                        <TableCell colSpan={9} className="bg-muted/20 p-4">
                          <BulkDmProgress jobId={job.job_id} />
                        </TableCell>
                      </TableRow>
                    )}
                  </>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Pagination */}
        {items.length >= PAGE_SIZE && (
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              disabled={offset === 0}
              onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              disabled={items.length < PAGE_SIZE}
              onClick={() => setOffset(offset + PAGE_SIZE)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Delete confirmation dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete all pending messages in this job?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete all pending DMs for this job and
              reschedule any queued messages behind them.
              {deleteTarget?.preview && (
                <span className="mt-2 block rounded bg-muted px-3 py-2 text-xs font-mono text-foreground">
                  &ldquo;{deleteTarget.preview}{deleteTarget.preview.length >= 60 ? "…" : ""}&rdquo;
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete Job"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
