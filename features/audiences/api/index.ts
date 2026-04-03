import { queryOptions, useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import type { UseInfiniteQueryResult } from "@tanstack/react-query";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { getDirectoryProfilesByHandles } from "@/features/directory/api";
import type { DirectoryProfileAPI } from "@/features/directory/types";
import type {
  CreateAudienceRequest,
  UpdateAudienceNameRequest,
  UpdateAudienceItemsRequest,
  DeleteAudienceRequest,
  RestoreAudienceRequest,
  AudienceListResponse,
  AudienceResponse,
  AudienceItemsResponse,
  AudienceMemberLite,
  AudienceDetail,
  CreateFolderRequest,
  UpdateFolderRequest,
  DeleteFolderRequest,
  FolderListResponse,
  FolderResponse,
  FolderDetail,
} from "../types";

// ============================================================================
// List Audiences
// ============================================================================

type ListAudiencesArg = {};

type QueryToggleOptions = {
  enabled?: boolean;
};

async function listAudiences(args: ListAudiencesArg): Promise<AudienceListResponse> {
  const token = await getClerkToken();

  if (!token) {
    throw new Error("No authentication token found");
  }

  const res = await fetch("/api/audiences/list", {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `HTTP ${res.status}`);
  }

  return res.json();
}

const audiencesListOpts = (args: ListAudiencesArg) =>
  queryOptions({
    queryKey: ["audiences", "list"],
    queryFn: () => listAudiences(args),
  });

function useAudiencesList(
  args: ListAudiencesArg = {},
  options: QueryToggleOptions = {}
) {
  return useQuery({
    ...audiencesListOpts(args),
    enabled: options.enabled ?? true,
  });
}

// ============================================================================
// Get Audience
// ============================================================================

type GetAudienceArg = {
  shortId: string;
};

async function getAudience(args: GetAudienceArg): Promise<AudienceResponse> {
  const token = await getClerkToken();

  if (!token) {
    throw new Error("No authentication token found");
  }

  const res = await fetch(`/api/audiences/get?short_id=${args.shortId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `HTTP ${res.status}`);
  }

  return res.json();
}

const audienceOpts = (args: GetAudienceArg) =>
  queryOptions({
    queryKey: ["audiences", "get", args.shortId],
    queryFn: () => getAudience(args),
  });

function useAudience(args: GetAudienceArg) {
  return useQuery(audienceOpts(args));
}

// ============================================================================
// Get Audience Items (Static Lists)
// ============================================================================

type GetAudienceItemsArg = {
  shortId: string;
  page?: number;
  limit?: number;
};

async function getAudienceItems(args: GetAudienceItemsArg): Promise<AudienceItemsResponse> {
  const token = await getClerkToken();

  if (!token) {
    throw new Error("No authentication token found");
  }

  const params = new URLSearchParams({
    page: String(args.page || 1),
    limit: String(args.limit || 100),
  });

  const res = await fetch(`/api/audiences/${args.shortId}/items?${params}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `HTTP ${res.status}`);
  }

  return res.json();
}

const audienceItemsOpts = (args: GetAudienceItemsArg) =>
  queryOptions({
    queryKey: ["audiences", "items", args.shortId, args.page, args.limit],
    queryFn: () => getAudienceItems(args),
  });

function useAudienceItems(args: GetAudienceItemsArg) {
  return useQuery(audienceItemsOpts(args));
}

// ============================================================================
// Get Audience Members (Dynamic Lists)
// ============================================================================

type GetAudienceMembersArg = {
  shortId: string;
  start?: number;
  limit?: number;
  sortBy?: string;
};

type AudienceMembersNormalizedResponse = {
  profiles: DirectoryProfileAPI[];
  is_more_data: boolean;
  start: number;
  limit: number;
  total_count?: number;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function parseAuthorId(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function parseAuthorHandle(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/^@+/, "").trim();
}

function getCandidateRows(value: unknown): Record<string, unknown>[] {
  const row = asRecord(value);
  if (!row) return [];
  return [row, asRecord(row.profile), asRecord(row.member), asRecord(row.item), asRecord(row.data), asRecord(row.attributes)].filter(
    (candidate): candidate is Record<string, unknown> => candidate !== null
  );
}

function coerceDirectoryProfile(value: unknown): DirectoryProfileAPI | null {
  for (const candidate of getCandidateRows(value)) {
    const authorHandle = parseAuthorHandle(
      candidate.author_handle ??
        candidate.handle ??
        candidate.x_handle ??
        candidate.twitter_handle ??
        candidate.username
    );

    if (!authorHandle) continue;

    const authorId = parseAuthorId(
      candidate.author_id ??
        candidate.user_id ??
        candidate.twitter_id ??
        candidate.x_id ??
        candidate.id
    );

    return {
      ...(candidate as Partial<DirectoryProfileAPI>),
      author_handle: authorHandle,
      author_id: authorId,
    } as DirectoryProfileAPI;
  }

  return null;
}

function extractAuthorHandle(value: unknown): string {
  for (const candidate of getCandidateRows(value)) {
    const handle = parseAuthorHandle(
      candidate.author_handle ??
        candidate.handle ??
        candidate.x_handle ??
        candidate.twitter_handle ??
        candidate.username
    );
    if (handle) return handle;
  }
  return "";
}

async function normalizeAudienceMembersResponse(
  payload: any,
  fallbackStart: number,
  fallbackLimit: number
): Promise<AudienceMembersNormalizedResponse> {
  const isMoreData = Boolean(payload?.is_more_data ?? payload?.has_more);
  const start = Number(payload?.start ?? payload?.offset ?? fallbackStart);
  const limit = Number(payload?.limit ?? fallbackLimit);
  const totalCount =
    typeof payload?.total_count === "number"
      ? payload.total_count
      : typeof payload?.total === "number"
        ? payload.total
        : undefined;

  const rawProfiles: unknown[] = Array.isArray(payload?.profiles) ? payload.profiles : [];
  const typedProfiles = rawProfiles
    .map(coerceDirectoryProfile)
    .filter((profile): profile is DirectoryProfileAPI => profile !== null);
  if (typedProfiles.length > 0) {
    return {
      profiles: typedProfiles,
      is_more_data: isMoreData,
      start,
      limit,
      total_count: totalCount,
    };
  }

  const rawMembers: unknown[] = Array.isArray(payload?.members)
    ? payload.members
    : Array.isArray(payload?.items)
      ? payload.items
      : [];

  if (rawMembers.length === 0) {
    return {
      profiles: [],
      is_more_data: isMoreData,
      start,
      limit,
      total_count: totalCount ?? 0,
    };
  }

  const typedMembers = rawMembers
    .map(coerceDirectoryProfile)
    .filter((profile): profile is DirectoryProfileAPI => profile !== null);
  if (typedMembers.length > 0) {
    return {
      profiles: typedMembers,
      is_more_data: isMoreData,
      start,
      limit,
      total_count: totalCount ?? typedMembers.length,
    };
  }

  const handles = rawMembers.map(extractAuthorHandle).filter(Boolean);

  if (handles.length === 0) {
    return {
      profiles: [],
      is_more_data: isMoreData,
      start,
      limit,
      total_count: totalCount ?? 0,
    };
  }

  const resolved = await getDirectoryProfilesByHandles(handles);
  return {
    profiles: resolved.profiles ?? [],
    is_more_data: isMoreData,
    start,
    limit,
    total_count: totalCount ?? resolved.profiles?.length ?? 0,
  };
}

async function getAudienceMembers(args: GetAudienceMembersArg): Promise<any> {
  const token = await getClerkToken();

  if (!token) {
    throw new Error("No authentication token found");
  }

  const params = new URLSearchParams({
    start: String(args.start || 0),
    limit: String(args.limit || 30),
    sort_by: args.sortBy || "quality_score_desc",
  });

  const res = await fetch(`/api/audiences/${args.shortId}/members?${params}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `HTTP ${res.status}`);
  }

  const payload = await res.json();
  return normalizeAudienceMembersResponse(payload, args.start || 0, args.limit || 30);
}

type GetAudienceMembersLiteArg = {
  shortId: string;
  signal?: AbortSignal;
};

async function getAudienceMembersLite(args: GetAudienceMembersLiteArg): Promise<AudienceMemberLite[]> {
  const token = await getClerkToken();

  if (!token) {
    throw new Error("No authentication token found");
  }

  const res = await fetch(`/api/audiences/${args.shortId}/members-lite`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    signal: args.signal,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `HTTP ${res.status}`);
  }

  const payload = await res.json();
  return Array.isArray(payload) ? payload : [];
}

const audienceMembersOpts = (args: GetAudienceMembersArg) =>
  queryOptions({
    queryKey: ["audiences", "members", args.shortId, args.start, args.limit, args.sortBy],
    queryFn: () => getAudienceMembers(args),
  });

function useAudienceMembers(args: GetAudienceMembersArg) {
  return useQuery(audienceMembersOpts(args));
}

// ============================================================================
// Get Audience Members — infinite scroll (for saved-by-you detail page)
// Works for both static and dynamic audiences via the unified /members endpoint.
// ============================================================================

const MEMBERS_PAGE_SIZE = 30;

export function useAudienceMembersInfinite(
  shortId: string,
  sortBy: string = "quality_score_desc",
  enabled: boolean = true,
): UseInfiniteQueryResult<any, Error> {
  return useInfiniteQuery({
    queryKey: ["audiences", "members", "infinite", shortId, sortBy],
    queryFn: async ({ pageParam }) => {
      const start = (pageParam as number) * MEMBERS_PAGE_SIZE;
      return getAudienceMembers({ shortId, start, limit: MEMBERS_PAGE_SIZE, sortBy });
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage: any, _allPages: any[], lastPageParam: unknown) => {
      if (!lastPage?.is_more_data) return undefined;
      return (lastPageParam as number) + 1;
    },
    enabled: !!shortId && enabled,
    staleTime: 1000 * 60 * 5,
  });
}

// ============================================================================
// Create Audience
// ============================================================================

async function createAudience(args: CreateAudienceRequest): Promise<AudienceResponse> {
  const token = await getClerkToken();

  if (!token) {
    throw new Error("No authentication token found");
  }

  const res = await fetch("/api/audiences/create", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `Failed to create audience: HTTP ${res.status}`);
  }

  return res.json();
}

function useCreateAudience() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: createAudience,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["audiences"] });
    },
  });
}

// ============================================================================
// Update Audience Name
// ============================================================================

async function updateAudienceName(args: UpdateAudienceNameRequest): Promise<AudienceResponse> {
  const token = await getClerkToken();

  if (!token) {
    throw new Error("No authentication token found");
  }

  const res = await fetch("/api/audiences/edit", {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `Failed to update audience: HTTP ${res.status}`);
  }

  return res.json();
}

function useUpdateAudienceName() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: updateAudienceName,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["audiences"] });
      queryClient.invalidateQueries({ queryKey: ["audiences", "get", variables.short_id] });
    },
  });
}

// ============================================================================
// Sync Audience Count (fire-and-forget from detail page)
// ============================================================================

async function syncAudienceCount(shortId: string, itemsCount: number): Promise<void> {
  const token = await getClerkToken();
  if (!token) return;

  await fetch("/api/audiences/sync-count", {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ short_id: shortId, items_count: itemsCount }),
  });
}

// ============================================================================
// Update Audience Items
// ============================================================================

async function updateAudienceItems(args: UpdateAudienceItemsRequest): Promise<AudienceResponse> {
  const token = await getClerkToken();

  if (!token) {
    throw new Error("No authentication token found");
  }

  const res = await fetch("/api/audiences/update_items", {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `Failed to update items: HTTP ${res.status}`);
  }

  return res.json();
}

function useUpdateAudienceItems() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: updateAudienceItems,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["audiences"] });
      queryClient.invalidateQueries({ queryKey: ["audiences", "get", variables.short_id] });
      queryClient.invalidateQueries({ queryKey: ["audiences", "items", variables.short_id] });
    },
  });
}

// ============================================================================
// Delete Audience
// ============================================================================

async function deleteAudience(args: DeleteAudienceRequest): Promise<AudienceResponse> {
  const token = await getClerkToken();

  if (!token) {
    throw new Error("No authentication token found");
  }

  const res = await fetch("/api/audiences/delete", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `Failed to delete audience: HTTP ${res.status}`);
  }

  return res.json();
}

function useDeleteAudience() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: deleteAudience,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["audiences"] });
    },
  });
}

// ============================================================================
// Restore Audience
// ============================================================================

async function restoreAudience(args: RestoreAudienceRequest): Promise<AudienceResponse> {
  const token = await getClerkToken();

  if (!token) {
    throw new Error("No authentication token found");
  }

  const res = await fetch("/api/audiences/restore", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `Failed to restore audience: HTTP ${res.status}`);
  }

  return res.json();
}

function useRestoreAudience() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: restoreAudience,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["audiences"] });
    },
  });
}

// ============================================================================
// Exports
// ============================================================================

export {
  listAudiences,
  audiencesListOpts,
  useAudiencesList,
  getAudience,
  audienceOpts,
  useAudience,
  getAudienceItems,
  audienceItemsOpts,
  useAudienceItems,
  getAudienceMembers,
  getAudienceMembersLite,
  audienceMembersOpts,
  useAudienceMembers,
  createAudience,
  useCreateAudience,
  updateAudienceName,
  useUpdateAudienceName,
  syncAudienceCount,
  updateAudienceItems,
  useUpdateAudienceItems,
  deleteAudience,
  useDeleteAudience,
  restoreAudience,
  useRestoreAudience,
  // Folder APIs
  listFolders,
  foldersListOpts,
  useFolders,
  getFolder,
  folderOpts,
  useFolder,
  getFolderTree,
  folderTreeOpts,
  useFolderTree,
  createFolder,
  useCreateFolder,
  updateFolder,
  useUpdateFolder,
  deleteFolder,
  useDeleteFolder,
};

// ============================================================================
// List Folders
// ============================================================================

type ListFoldersArg = {};

async function listFolders(args: ListFoldersArg): Promise<FolderListResponse> {
  const token = await getClerkToken();

  if (!token) {
    throw new Error("No authentication token found");
  }

  const res = await fetch("/api/audiences/folders/list", {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `HTTP ${res.status}`);
  }

  return res.json();
}

const foldersListOpts = (args: ListFoldersArg) =>
  queryOptions({
    queryKey: ["audiences", "folders", "list"],
    queryFn: () => listFolders(args),
  });

function useFolders(args: ListFoldersArg = {}) {
  return useQuery(foldersListOpts(args));
}

// ============================================================================
// Get Folder
// ============================================================================

type GetFolderArg = {
  shortId: string;
};

async function getFolder(args: GetFolderArg): Promise<FolderResponse> {
  const token = await getClerkToken();

  if (!token) {
    throw new Error("No authentication token found");
  }

  const res = await fetch(`/api/audiences/folders/get?short_id=${args.shortId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `HTTP ${res.status}`);
  }

  return res.json();
}

const folderOpts = (args: GetFolderArg) =>
  queryOptions({
    queryKey: ["audiences", "folders", "get", args.shortId],
    queryFn: () => getFolder(args),
  });

function useFolder(args: GetFolderArg) {
  return useQuery(folderOpts(args));
}

// ============================================================================
// Get Folder Tree
// ============================================================================

type GetFolderTreeArg = {};

async function getFolderTree(args: GetFolderTreeArg): Promise<FolderListResponse> {
  const token = await getClerkToken();

  if (!token) {
    throw new Error("No authentication token found");
  }

  const res = await fetch("/api/audiences/folders/tree", {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `HTTP ${res.status}`);
  }

  return res.json();
}

const folderTreeOpts = (args: GetFolderTreeArg) =>
  queryOptions({
    queryKey: ["audiences", "folders", "tree"],
    queryFn: () => getFolderTree(args),
  });

function useFolderTree(args: GetFolderTreeArg = {}) {
  return useQuery(folderTreeOpts(args));
}

// ============================================================================
// Create Folder
// ============================================================================

async function createFolder(args: CreateFolderRequest): Promise<FolderResponse> {
  const token = await getClerkToken();

  if (!token) {
    throw new Error("No authentication token found");
  }

  const res = await fetch("/api/audiences/folders/create", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `Failed to create folder: HTTP ${res.status}`);
  }

  return res.json();
}

function useCreateFolder() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: createFolder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["audiences", "folders"] });
      queryClient.invalidateQueries({ queryKey: ["audiences"] });
    },
  });
}

// ============================================================================
// Update Folder
// ============================================================================

async function updateFolder(args: UpdateFolderRequest): Promise<FolderResponse> {
  const token = await getClerkToken();

  if (!token) {
    throw new Error("No authentication token found");
  }

  const res = await fetch("/api/audiences/folders/edit", {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `Failed to update folder: HTTP ${res.status}`);
  }

  return res.json();
}

function useUpdateFolder() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: updateFolder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["audiences", "folders"] });
      queryClient.invalidateQueries({ queryKey: ["audiences"] });
    },
  });
}

// ============================================================================
// Delete Folder
// ============================================================================

async function deleteFolder(args: DeleteFolderRequest): Promise<FolderResponse> {
  const token = await getClerkToken();

  if (!token) {
    throw new Error("No authentication token found");
  }

  const res = await fetch("/api/audiences/folders/delete", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.detail || `Failed to delete folder: HTTP ${res.status}`);
  }

  return res.json();
}

function useDeleteFolder() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: deleteFolder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["audiences", "folders"] });
      queryClient.invalidateQueries({ queryKey: ["audiences"] });
    },
  });
}
