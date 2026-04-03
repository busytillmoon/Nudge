"use client";

import { useXdmJob } from "../api";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Loader2, CheckCircle2, XCircle, Clock } from "@/components/icons";
import type { DmJobStatus } from "../types";

interface BulkDmProgressProps {
  jobId: string;
}

const statusConfig: Record<DmJobStatus, { label: string; icon: React.ReactNode; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: {
    label: "Pending",
    icon: <Clock className="h-3 w-3" />,
    variant: "secondary",
  },
  in_progress: {
    label: "In Progress",
    icon: <Loader2 className="h-3 w-3 animate-spin" />,
    variant: "default",
  },
  completed: {
    label: "Completed",
    icon: <CheckCircle2 className="h-3 w-3" />,
    variant: "outline",
  },
  failed: {
    label: "Failed",
    icon: <XCircle className="h-3 w-3" />,
    variant: "destructive",
  },
};

export function BulkDmProgress({ jobId }: BulkDmProgressProps) {
  const { data: job, isLoading, error } = useXdmJob(jobId);

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-4">
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Loading job status...</span>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="py-4 text-sm text-destructive">
        Failed to load job status: {error?.message || "Job not found"}
      </div>
    );
  }

  const processed = job.sent_count + job.failed_count;
  const progress = job.total_recipients > 0 ? (processed / job.total_recipients) * 100 : 0;
  const config = statusConfig[job.status];

  return (
    <div className="flex flex-col gap-3 py-2">
      <div className="flex items-center justify-between">
        <Badge variant={config.variant} className="gap-1">
          {config.icon}
          {config.label}
        </Badge>
        <span className="text-xs text-muted-foreground">
          {processed} / {job.total_recipients}
        </span>
      </div>

      <Progress value={progress} className="h-2" />

      <div className="flex gap-4 text-xs text-muted-foreground">
        <span className="text-green-400">Sent: {job.sent_count}</span>
        {job.failed_count > 0 && (
          <span className="text-destructive">Failed: {job.failed_count}</span>
        )}
        <span>Total: {job.total_recipients}</span>
      </div>

      {job.message_text && (
        <div className="text-xs text-muted-foreground border rounded-md p-2 bg-muted/30">
          <span className="font-medium">Message: </span>
          {job.message_text.length > 120
            ? `${job.message_text.slice(0, 120)}...`
            : job.message_text}
        </div>
      )}
    </div>
  );
}
