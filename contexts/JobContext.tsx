"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useUser } from "@/lib/auth/context/user-context";
import { useToast } from "@/hooks/use-toast";

export type JobStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed"
  | "archived";

export interface Job {
  jobId: string;
  jobType: string;
  status: JobStatus;
  errorMessage?: string | null;
  statusMessage?: string | null;
  retryCount: number;
  maxRetries: number;
  createdAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  txHash?: string | null;
  tokensEarned?: number | null;
  amountBase?: number | null;
  questId?: string | null;
}

interface JobsContextValue {
  jobs: Record<string, Job>;
  setJobsFromSnapshot: (jobs: any[]) => void;
  upsertJob: (job: Partial<Job> & { jobId: string }) => void;
  clearJobs: () => void;
}

const JobsContext = createContext<JobsContextValue | undefined>(undefined);

function normalizeStatus(status: unknown): JobStatus {
  const s = String(status || "").toLowerCase();
  if (
    s === "pending" ||
    s === "processing" ||
    s === "completed" ||
    s === "failed" ||
    s === "archived"
  ) {
    return s;
  }
  return "pending";
}

function formatJobLabel(jobType: string) {
  const cleaned = jobType.replace(/[_-]+/g, " ").trim() || "Job";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function normalizeSnapshotJob(raw: any): Job | null {
  if (!raw || !raw.job_id) return null;

  return {
    jobId: String(raw.job_id),
    jobType: String(raw.job_type || raw.type || "unknown"),
    status: normalizeStatus(raw.job_status),
    errorMessage: raw.error_message ?? null,
    statusMessage:
      raw.status_message ??
      raw.message ??
      raw.data?.status_message ??
      raw.data?.message ??
      null,
    retryCount: typeof raw.retry_count === "number" ? raw.retry_count : 0,
    maxRetries: typeof raw.max_retries === "number" ? raw.max_retries : 0,
    createdAt: raw.created_at ?? null,
    startedAt: raw.started_at ?? null,
    completedAt: raw.completed_at ?? null,
    txHash: raw.tx_hash ?? null,
    tokensEarned:
      typeof raw.tokens_earned === "number" ? raw.tokens_earned : null,
    amountBase: typeof raw.amount_base === "number" ? raw.amount_base : null,
    questId: raw.quest_id ?? null,
  };
}

function applyJobUpdate(prev: Job | undefined, update: any): Job | null {
  const jobId = update?.data?.job_id ?? update?.job_id;
  if (!jobId) return null;

  const status = normalizeStatus(
    update?.status ?? update?.job_status ?? prev?.status ?? "pending"
  );

  const base: Job = prev || {
    jobId: String(jobId),
    jobType: String(update?.data?.job_type ?? update?.job_type ?? "unknown"),
    status,
    errorMessage: null,
    statusMessage: null,
    retryCount: 0,
    maxRetries: 0,
    createdAt: update?.data?.created_at ?? null,
    startedAt: update?.data?.started_at ?? null,
    completedAt: update?.data?.completed_at ?? null,
    txHash: update?.data?.tx_hash ?? null,
    tokensEarned:
      typeof update?.data?.tokens_earned === "number"
        ? update.data.tokens_earned
        : null,
    amountBase:
      typeof update?.data?.amount_base === "number"
        ? update.data.amount_base
        : null,
    questId: update?.data?.quest_id ?? null,
  };

  return {
    ...base,
    status,
    jobType: update?.data?.job_type ?? update?.job_type ?? base.jobType,
    errorMessage:
      update?.data?.error ?? update?.error ?? base.errorMessage ?? null,
    statusMessage:
      update?.data?.status_message ??
      update?.status_message ??
      update?.data?.message ??
      update?.message ??
      base.statusMessage ??
      null,
    retryCount:
      typeof update?.data?.retry_count === "number"
        ? update.data.retry_count
        : typeof update?.retry_count === "number"
        ? update.retry_count
        : base.retryCount,
    maxRetries:
      typeof update?.data?.max_retries === "number"
        ? update.data.max_retries
        : typeof update?.max_retries === "number"
        ? update.max_retries
        : base.maxRetries,
    createdAt: update?.data?.created_at ?? base.createdAt,
    startedAt: update?.data?.started_at ?? base.startedAt,
    completedAt: update?.data?.completed_at ?? base.completedAt,
    txHash: update?.data?.tx_hash ?? base.txHash,
    tokensEarned:
      typeof update?.data?.tokens_earned === "number"
        ? update.data.tokens_earned
        : base.tokensEarned,
    amountBase:
      typeof update?.data?.amount_base === "number"
        ? update.data.amount_base
        : base.amountBase,
    questId: update?.data?.quest_id ?? base.questId,
  };
}

export function JobsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const { toast } = useToast();
  const [jobs, setJobs] = useState<Record<string, Job>>({});
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const notifiedStatusesRef = useRef<Record<string, JobStatus | undefined>>({});

  const clearJobs = useCallback(() => {
    setJobs({});
    notifiedStatusesRef.current = {};
  }, []);

  const setJobsFromSnapshot = useCallback((snapshotJobs: any[]) => {
    if (!Array.isArray(snapshotJobs)) return;
    setJobs((prev) => {
      const next: Record<string, Job> = { ...prev };
      snapshotJobs.forEach((raw) => {
        const job = normalizeSnapshotJob(raw);
        if (job) {
          next[job.jobId] = job;
        }
      });
      return next;
    });
  }, []);

  const upsertJob = useCallback((job: Partial<Job> & { jobId: string }) => {
    if (!job.jobId) return;
    setJobs((prev) => {
      const existing = prev[job.jobId];
      const merged: Job = {
        jobId: job.jobId,
        jobType: job.jobType ?? existing?.jobType ?? "unknown",
        status: job.status ?? existing?.status ?? "pending",
        errorMessage: job.errorMessage ?? existing?.errorMessage ?? null,
        statusMessage: job.statusMessage ?? existing?.statusMessage ?? null,
        retryCount:
          typeof job.retryCount === "number"
            ? job.retryCount
            : existing?.retryCount ?? 0,
        maxRetries:
          typeof job.maxRetries === "number"
            ? job.maxRetries
            : existing?.maxRetries ?? 0,
        createdAt: job.createdAt ?? existing?.createdAt ?? null,
        startedAt: job.startedAt ?? existing?.startedAt ?? null,
        completedAt: job.completedAt ?? existing?.completedAt ?? null,
        txHash: job.txHash ?? existing?.txHash ?? null,
        tokensEarned:
          typeof job.tokensEarned === "number"
            ? job.tokensEarned
            : existing?.tokensEarned ?? null,
        amountBase:
          typeof job.amountBase === "number"
            ? job.amountBase
            : existing?.amountBase ?? null,
        questId: job.questId ?? existing?.questId ?? null,
      };
      return {
        ...prev,
        [job.jobId]: merged,
      };
    });
  }, []);

  const closeEventSource = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  }, []);

  // SSE connection
  useEffect(() => {
    const userHandle = user?.x_handle;

    if (!userHandle) {
      // No user: cleanup SSE and jobs
      closeEventSource();
      clearJobs();
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
      setReconnectAttempts(0);
      return;
    }

    let cancelled = false;

    const connect = () => {
      if (cancelled || typeof window === "undefined") return;

      // Always close any existing connection before opening a new one
      closeEventSource();

      const apiBase =
        process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "http://localhost:8000";
      const normalizedBase = apiBase.replace(/\/+$/, "");
      const url = `${normalizedBase}/notifications/user/${encodeURIComponent(
        userHandle
      )}/stream`;

      const es = new EventSource(url);
      eventSourceRef.current = es;

      es.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);

          if (payload?.type === "jobs_snapshot") {
            if (Array.isArray(payload.jobs)) {
              setJobsFromSnapshot(payload.jobs);
            }
            return;
          }

          const jobId = payload?.data?.job_id ?? payload?.job_id;
          if (!jobId) return;

          setJobs((prev) => {
            const existing = prev[jobId];
            const updated = applyJobUpdate(existing, payload);
            if (!updated) return prev;
            return {
              ...prev,
              [jobId]: updated,
            };
          });
        } catch (err) {
          console.error("Failed to handle jobs SSE event", err);
        }
      };

      es.onerror = () => {
        // Close current connection and schedule reconnect with backoff
        closeEventSource();
        if (cancelled) return;

        setReconnectAttempts((prev) => {
          const next = prev + 1;
          const delay = Math.min(1000 * 2 ** prev, 30000);
          if (!reconnectTimeoutRef.current) {
            reconnectTimeoutRef.current = setTimeout(() => {
              reconnectTimeoutRef.current = null;
              connect();
            }, delay);
          }
          return next;
        });
      };
    };

    connect();

    return () => {
      cancelled = true;
      closeEventSource();
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };
  }, [user?.x_handle, clearJobs, closeEventSource, setJobsFromSnapshot]);

  // Surface job outcomes globally so any page can react to claim / payout status
  useEffect(() => {
    const seen = notifiedStatusesRef.current;

    Object.values(jobs).forEach((job) => {
      if (!job) return;

      const previousStatus = seen[job.jobId];

      // Only show toast for actual status transitions (not initial load)
      // Skip if status hasn't changed or if job was already in terminal state
      if (previousStatus === job.status) return;

      // Only show toast when transitioning TO completed/failed FROM a non-terminal state
      // This prevents showing toasts for jobs that were already completed when page loaded
      const isTerminalState = (status: JobStatus) =>
        status === "completed" || status === "failed";
      if (
        isTerminalState(job.status) &&
        previousStatus !== undefined &&
        !isTerminalState(previousStatus)
      ) {
        const jobLabel = formatJobLabel(job.jobType);
        const description =
          job.status === "failed"
            ? job.errorMessage ||
              job.statusMessage ||
              "Something went wrong. Please try again."
            : job.statusMessage || "Completed successfully.";

        toast({
          title: `${jobLabel} ${
            job.status === "completed" ? "completed" : "failed"
          }`,
          description,
          variant: job.status === "failed" ? "destructive" : "default",
        });
      }

      seen[job.jobId] = job.status;
    });
  }, [jobs, toast]);

  const value: JobsContextValue = {
    jobs,
    setJobsFromSnapshot,
    upsertJob,
    clearJobs,
  };

  return <JobsContext.Provider value={value}>{children}</JobsContext.Provider>;
}

function useJobsContext() {
  const ctx = useContext(JobsContext);
  if (!ctx) {
    throw new Error("useJobsContext must be used within a JobsProvider");
  }
  return ctx;
}

export function useJobs(): Job[] {
  const { jobs } = useJobsContext();
  return Object.values(jobs).sort((a, b) => {
    const aTime = a.createdAt ? Date.parse(a.createdAt) : 0;
    const bTime = b.createdAt ? Date.parse(b.createdAt) : 0;
    return bTime - aTime;
  });
}

export function useJob(jobId?: string | null): Job | undefined {
  const { jobs } = useJobsContext();
  if (!jobId) return undefined;
  return jobs[jobId];
}

export function useJobActions() {
  const { upsertJob, clearJobs } = useJobsContext();
  return { upsertJob, clearJobs };
}
