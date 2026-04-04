"use client";

const ICP_SESSION_KEY_PREFIX = "hackathon-icp:";

export interface StoredHackathonDirectoryFilters {
  status: "pending" | "ready";
  bioSearchQuery?: string | null;
  accountCount?: number | null;
  modelUsed?: string | null;
  generatedAt?: string | null;
  source?: string | null;
  message?: string | null;
}

export interface StoredHackathonIcpPayload {
  handle: string;
  icp: Record<string, unknown>;
  generatedAt?: string | null;
  modelUsed?: string | null;
  sourceProvider?: string | null;
  websiteUrl?: string | null;
  directoryFilters?: StoredHackathonDirectoryFilters | null;
}

function normalizeHandle(handle: string) {
  return handle.trim().replace(/^@+/, "").toLowerCase();
}

function getStorageKey(handle: string) {
  return `${ICP_SESSION_KEY_PREFIX}${normalizeHandle(handle)}`;
}

export function saveHackathonIcpSession(payload: StoredHackathonIcpPayload) {
  if (typeof window === "undefined") {
    return;
  }

  window.sessionStorage.setItem(getStorageKey(payload.handle), JSON.stringify(payload));
}

export function readHackathonIcpSession(handle: string) {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.sessionStorage.getItem(getStorageKey(handle));
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as StoredHackathonIcpPayload;
  } catch {
    return null;
  }
}

export function updateHackathonDirectoryFilters(
  handle: string,
  directoryFilters: StoredHackathonDirectoryFilters
) {
  const existing = readHackathonIcpSession(handle);
  if (!existing) {
    return;
  }

  saveHackathonIcpSession({
    ...existing,
    directoryFilters,
  });
}
