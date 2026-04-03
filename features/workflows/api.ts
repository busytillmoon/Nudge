import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { ReplyWorkflowCandidate, Workflow, WorkflowRun } from "./types";

type ApiResponse<T> = {
  success: boolean;
  data: T;
  message?: string;
  total?: number;
};

async function authHeaders(): Promise<Record<string, string>> {
  const token = await getClerkToken();
  if (!token) throw new Error("No authentication token found");
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
  };
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  const auth = await authHeaders();
  Object.entries(auth).forEach(([key, value]) => headers.set(key, value));

  const response = await fetch(`/api/workflows${path}`, {
    ...init,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || error.detail || error.message || `HTTP ${response.status}`);
  }

  return response.json();
}

async function listWorkflows(): Promise<Workflow[]> {
  const res = await fetchJson<ApiResponse<Workflow[]>>("");
  return res.data || [];
}

async function getWorkflow(workflowId: string): Promise<Workflow> {
  const res = await fetchJson<ApiResponse<Workflow>>(`/${workflowId}`);
  return res.data;
}

async function createWorkflow(body: Partial<Workflow>): Promise<Workflow> {
  const res = await fetchJson<ApiResponse<Workflow>>("", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.data;
}

async function runWorkflow(workflowId: string, body: Record<string, unknown>) {
  return fetchJson<ApiResponse<{ run_id: string; status: string; stats: Record<string, unknown> }>>(
    `/${workflowId}/run`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {}),
    },
  );
}

async function patchWorkflowConfig(workflowId: string, body: Record<string, unknown>) {
  const res = await fetchJson<ApiResponse<Workflow>>(`/${workflowId}/config`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });
  return res.data;
}

async function patchWorkflowMeta(workflowId: string, body: Record<string, unknown>) {
  const res = await fetchJson<ApiResponse<Workflow>>(`/${workflowId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });
  return res.data;
}

async function pauseWorkflow(workflowId: string) {
  const res = await fetchJson<ApiResponse<Workflow>>(`/${workflowId}/pause`, {
    method: "POST",
  });
  return res.data;
}

async function resumeWorkflow(workflowId: string) {
  const res = await fetchJson<ApiResponse<Workflow>>(`/${workflowId}/resume`, {
    method: "POST",
  });
  return res.data;
}

async function archiveWorkflow(workflowId: string) {
  const res = await fetchJson<ApiResponse<Workflow>>(`/${workflowId}/archive`, {
    method: "POST",
  });
  return res.data;
}

async function getWorkflowRuns(workflowId: string): Promise<WorkflowRun[]> {
  const res = await fetchJson<ApiResponse<WorkflowRun[]>>(`/${workflowId}/runs`);
  return res.data || [];
}

async function getWorkflowCandidates(workflowId: string): Promise<ReplyWorkflowCandidate[]> {
  const res = await fetchJson<ApiResponse<ReplyWorkflowCandidate[]>>(`/${workflowId}/candidates`);
  return res.data || [];
}

const workflowsQueryOptions = queryOptions({
  queryKey: ["workflows", "list"],
  queryFn: listWorkflows,
});

export function useWorkflows() {
  return useQuery(workflowsQueryOptions);
}

export function useWorkflow(workflowId?: string) {
  return useQuery({
    queryKey: ["workflows", "detail", workflowId],
    queryFn: () => getWorkflow(workflowId!),
    enabled: !!workflowId,
  });
}

export function useWorkflowRuns(workflowId?: string) {
  return useQuery({
    queryKey: ["workflows", "runs", workflowId],
    queryFn: () => getWorkflowRuns(workflowId!),
    enabled: !!workflowId,
    refetchInterval: 30000,
  });
}

export function useWorkflowCandidates(workflowId?: string) {
  return useQuery({
    queryKey: ["workflows", "candidates", workflowId],
    queryFn: () => getWorkflowCandidates(workflowId!),
    enabled: !!workflowId,
    refetchInterval: 30000,
  });
}

export function useCreateWorkflow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createWorkflow,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workflows"] });
    },
  });
}

export function useRunWorkflow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ workflowId, body }: { workflowId: string; body: Record<string, unknown> }) =>
      runWorkflow(workflowId, body),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["workflows", "runs", variables.workflowId] });
      queryClient.invalidateQueries({ queryKey: ["workflows", "candidates", variables.workflowId] });
    },
  });
}

export function usePatchWorkflowConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ workflowId, body }: { workflowId: string; body: Record<string, unknown> }) =>
      patchWorkflowConfig(workflowId, body),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["workflows", "detail", variables.workflowId] });
    },
  });
}

export function usePatchWorkflowMeta() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ workflowId, body }: { workflowId: string; body: Record<string, unknown> }) =>
      patchWorkflowMeta(workflowId, body),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["workflows", "detail", variables.workflowId] });
      queryClient.invalidateQueries({ queryKey: ["workflows", "list"] });
    },
  });
}

export function usePauseWorkflow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: pauseWorkflow,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workflows"] }),
  });
}

export function useResumeWorkflow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resumeWorkflow,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workflows"] }),
  });
}

export function useArchiveWorkflow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: archiveWorkflow,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workflows"] }),
  });
}
