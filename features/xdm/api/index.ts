import { queryOptions, useQuery, useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { transformXdmStatus, transformDmHistoryEntry, transformDmJob } from "../dto";
import type { XdmStatus, DmHistoryEntry, DmJob, DmSource, RateLimitStatus } from "../types";

// ============================================================================
// API Response Types (raw backend shapes)
// ============================================================================

type XdmStatusAPIResponse = {
  success: boolean;
  data: {
    dm_connected: boolean;
    accounts: Array<{
      x_id: string;
      x_handle: string;
      dm_connected: boolean;
      scopes: string;
      daily_sent: number;
      daily_limit: number;
      daily_remaining: number;
      token_expires_at?: string | null;
      needs_reconnect?: boolean;
      status_message?: string | null;
    }>;
    total_daily_sent: number;
    total_daily_limit: number;
    total_daily_remaining: number;
    needs_reconnect?: boolean;
    reconnect_required_accounts?: number;
  };
  message: string;
};

type SendDmAPIResponse = {
  success: boolean;
  data: {
    message_id: string;
    dm_event_id: string;
    dm_conversation_id: string;
  };
  message: string;
};

type BulkDmAPIResponse = {
  success: boolean;
  data: {
    job_id: string;
    total_recipients: number;
    watchlist_id?: string;
  };
  message: string;
};

type AudienceRecipientsAPIResponse = {
  success: boolean;
  data: {
    recipients: Array<{
      author_handle: string;
      twitter_name?: string;
      first_name?: string;
      handle?: string;
    }>;
    total_recipients: number;
  };
  message?: string;
};

type DmHistoryAPIResponse = {
  success: boolean;
  data: any[];
  message: string;
  total: number;
};

type DmJobAPIResponse = {
  success: boolean;
  data: any;
  message: string;
};

type DmJobsListAPIResponse = {
  success: boolean;
  data: any[];
  message: string;
};

// ============================================================================
// Fetch Functions
// ============================================================================

async function authHeaders(): Promise<Record<string, string>> {
  const token = await getClerkToken();
  if (!token) throw new Error("No authentication token found");
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
  };
}

async function fetchXdmStatus(): Promise<XdmStatusAPIResponse> {
  const res = await fetch("/api/xdm/status", {
    headers: await authHeaders(),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `HTTP ${res.status}`);
  }

  return res.json();
}

async function sendDm(body: {
  recipient_handle: string;
  message: string;
  sender_x_id: string;
}): Promise<SendDmAPIResponse> {
  const res = await fetch("/api/xdm/send", {
    method: "POST",
    headers: {
      ...(await authHeaders()),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.message || error.detail || `HTTP ${res.status}`);
  }

  return res.json();
}

async function sendBulkDm(body: {
  handles: string[];
  message: string;
  sender_x_id: string;
  defaults?: Record<string, string>;
  personalization_data?: Array<Record<string, string>>;
  time_gap?: number;
  batch_size?: number;
  scheduled_at?: number;
}): Promise<BulkDmAPIResponse> {
  const isPersonalized = /\{\{[^}]+\}\}/.test(body.message);
  const payload = { ...body, is_personalized: isPersonalized };
  const res = await fetch("/api/xdm/send-bulk", {
    method: "POST",
    headers: {
      ...(await authHeaders()),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.message || error.detail || `HTTP ${res.status}`);
  }

  return res.json();
}

async function sendToList(body: {
  watchlist_id: string;
  message: string;
  sender_x_id?: string;
}): Promise<BulkDmAPIResponse> {
  const res = await fetch("/api/xdm/send-to-list", {
    method: "POST",
    headers: {
      ...(await authHeaders()),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.message || error.detail || `HTTP ${res.status}`);
  }

  return res.json();
}

async function sendToAudience(body: {
  audience_short_id: string;
  message: string;
  sender_x_id?: string;
}): Promise<BulkDmAPIResponse> {
  const res = await fetch("/api/xdm/send-to-audience", {
    method: "POST",
    headers: {
      ...(await authHeaders()),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.message || error.detail || `HTTP ${res.status}`);
  }

  return res.json();
}

async function fetchAudienceRecipients(body: {
  audience_short_id: string;
}): Promise<AudienceRecipientsAPIResponse> {
  const res = await fetch(
    `/api/xdm/audience-members?short_id=${encodeURIComponent(body.audience_short_id)}`,
    {
      method: "GET",
      headers: {
        ...(await authHeaders()),
        Accept: "application/json",
      },
    }
  );

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.message || error.detail || `HTTP ${res.status}`);
  }

  return res.json();
}

type DmHistoryParams = {
  limit?: number;
  offset?: number;
  source?: DmSource;
};

async function fetchDmHistory(
  params: DmHistoryParams
): Promise<DmHistoryAPIResponse> {
  const searchParams = new URLSearchParams();
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.offset) searchParams.set("offset", String(params.offset));
  if (params.source) searchParams.set("source", params.source);

  const qs = searchParams.toString();
  const res = await fetch(`/api/xdm/history${qs ? `?${qs}` : ""}`, {
    headers: await authHeaders(),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `HTTP ${res.status}`);
  }

  return res.json();
}

async function fetchXdmJob(jobId: string): Promise<DmJobAPIResponse> {
  const res = await fetch(`/api/xdm/jobs/${jobId}`, {
    headers: await authHeaders(),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `HTTP ${res.status}`);
  }

  return res.json();
}

type JobsListParams = {
  limit?: number;
  offset?: number;
};

async function fetchXdmJobs(
  params: JobsListParams
): Promise<DmJobsListAPIResponse> {
  const searchParams = new URLSearchParams();
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.offset) searchParams.set("offset", String(params.offset));

  const qs = searchParams.toString();
  const res = await fetch(`/api/xdm/jobs${qs ? `?${qs}` : ""}`, {
    headers: await authHeaders(),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `HTTP ${res.status}`);
  }

  return res.json();
}

async function disconnectAccount(xId: string): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`/api/xdm/accounts/${xId}`, {
    method: "DELETE",
    headers: await authHeaders(),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `HTTP ${res.status}`);
  }

  return res.json();
}

async function deleteMessage(msgId: string): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`/api/xdm/messages/${msgId}`, {
    method: "DELETE",
    headers: await authHeaders(),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.message || error.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

async function fetchDmEvents(): Promise<any> {
  const res = await fetch("/api/xdm/dm-events", {
    headers: await authHeaders(),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `HTTP ${res.status}`);
  }

  return res.json();
}

async function deleteJob(jobId: string): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`/api/xdm/jobs/${jobId}`, {
    method: "DELETE",
    headers: await authHeaders(),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.message || error.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

// ============================================================================
// Query Options
// ============================================================================

const xdmStatusOpts = () =>
  queryOptions({
    queryKey: ["xdm", "status"],
    queryFn: fetchXdmStatus,
    select: (data) => transformXdmStatus(data.data),
  });

const dmHistoryOpts = (params: DmHistoryParams) =>
  queryOptions({
    queryKey: ["xdm", "history", params],
    queryFn: () => fetchDmHistory(params),
    select: (data) => ({
      items: data.data.map(transformDmHistoryEntry),
      total: data.total,
    }),
  });

const xdmJobOpts = (jobId: string | null) =>
  queryOptions({
    queryKey: ["xdm", "jobs", jobId],
    queryFn: () => fetchXdmJob(jobId!),
    enabled: !!jobId,
    select: (data) => transformDmJob(data.data),
  });

const xdmJobsOpts = (params: JobsListParams) =>
  queryOptions({
    queryKey: ["xdm", "jobs", "list", params],
    queryFn: () => fetchXdmJobs(params),
    select: (data) => (data.data ?? []).map(transformDmJob),
  });

// ============================================================================
// Rate limit status
// ============================================================================

type RateLimitStatusAPIResponse = {
  success: boolean;
  data: Array<{
    sender_x_id: string;
    current_window: {
      limit: number;
      remaining: number;
      resets_at: string | null;
    };
    last_api_update: string | null;
    queued_messages: number;
    estimated_completion: string | null;
  }>;
  total: number;
};

async function fetchRateLimitStatus(): Promise<RateLimitStatusAPIResponse> {
  const res = await fetch("/api/xdm/rate-limit-status", {
    headers: await authHeaders(),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

// ============================================================================
// Hooks
// ============================================================================

export function useXdmStatus() {
  return useQuery(xdmStatusOpts());
}

export function useRateLimitStatus() {
  return useQuery({
    queryKey: ["xdm", "rate-limit-status"],
    queryFn: fetchRateLimitStatus,
    select: (data) =>
      (data.data ?? []).map((item): RateLimitStatus => ({
        sender_x_id: item.sender_x_id,
        current_window: {
          limit: item.current_window.limit,
          remaining: item.current_window.remaining,
          resets_at: item.current_window.resets_at ?? null,
        },
        last_api_update: item.last_api_update ?? null,
        queued_messages: item.queued_messages,
        estimated_completion: item.estimated_completion ?? null,
      })),
    refetchInterval: 30_000, // refresh every 30s
  });
}

export function useDmHistory(params: DmHistoryParams = {}) {
  return useQuery(dmHistoryOpts(params));
}

export function useXdmJob(jobId: string | null) {
  const query = useQuery({
    ...xdmJobOpts(jobId),
    refetchInterval: (query) => {
      const data = query.state.data as any;
      const status = data?.status ?? data?.data?.status;
      if (status === "pending" || status === "in_progress") return 5000;
      return false;
    },
  });
  return query;
}

export function useXdmJobs(params: JobsListParams = {}) {
  return useQuery(xdmJobsOpts(params));
}

export function useSendDm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendDm,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["xdm", "history"] });
      queryClient.invalidateQueries({ queryKey: ["xdm", "status"] });
      queryClient.invalidateQueries({ queryKey: ["xdm", "rate-limit-status"] });
    },
  });
}

export function useSendBulkDm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendBulkDm,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["xdm", "jobs"] });
      queryClient.invalidateQueries({ queryKey: ["xdm", "status"] });
      queryClient.invalidateQueries({ queryKey: ["xdm", "rate-limit-status"] });
    },
  });
}

export function useSendToList() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendToList,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["xdm", "jobs"] });
      queryClient.invalidateQueries({ queryKey: ["xdm", "status"] });
      queryClient.invalidateQueries({ queryKey: ["xdm", "rate-limit-status"] });
    },
  });
}

export function useSendToAudience() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendToAudience,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["xdm", "jobs"] });
      queryClient.invalidateQueries({ queryKey: ["xdm", "status"] });
      queryClient.invalidateQueries({ queryKey: ["xdm", "rate-limit-status"] });
    },
  });
}

export function useFetchAudienceRecipients() {
  return useMutation({
    mutationFn: fetchAudienceRecipients,
  });
}

export function useDisconnectAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: disconnectAccount,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["xdm", "status"] });
    },
  });
}

export function useDeleteMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteMessage,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["xdm", "history"] });
      queryClient.invalidateQueries({ queryKey: ["xdm", "rate-limit-status"] });
    },
  });
}

export function useDeleteJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteJob,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["xdm", "jobs"] });
      queryClient.invalidateQueries({ queryKey: ["xdm", "history"] });
      queryClient.invalidateQueries({ queryKey: ["xdm", "rate-limit-status"] });
    },
  });
}

export function useDmEvents(enabled: boolean) {
  return useQuery({
    queryKey: ["xdm", "dm-events"],
    queryFn: fetchDmEvents,
    enabled,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });
}

// Re-export types for consumers
export type { DmHistoryParams, JobsListParams };
