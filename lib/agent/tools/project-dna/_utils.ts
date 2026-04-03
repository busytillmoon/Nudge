import { getProjectDnaApiBaseUrl } from "@/features/project/api/project-dna";

/** Twitter/X handles are case-insensitive — always normalize to lowercase before any API call. */
const normalizeHandle = (handle: string) => handle.toLowerCase().trim();

export type ReadProjectSectionResult = {
  data: { last_updated: string | null; [key: string]: unknown } | null;
  /** Status of the latest refresh job for this handle, or null if none exists. */
  latestJobStatus: string | null;
};

/** Read section data from the DB (cached 5 min). Always returns latestJobStatus so callers
 *  can decide whether to queue a new full refresh or not. */
export async function readProjectSection(
  handle: string,
  keys: string[],
): Promise<ReadProjectSectionResult> {
  const upstream = await fetch(
    `${getProjectDnaApiBaseUrl()}/api/projects/${encodeURIComponent(normalizeHandle(handle))}`,
    { next: { revalidate: 300 } } as RequestInit,
  );

  if (upstream.status === 404) return { data: null, latestJobStatus: null };
  if (!upstream.ok) return { data: null, latestJobStatus: null };

  const payload = (await upstream.json()) as {
    project?: { handle?: string | null } | null;
    summary?: {
      summaryJson?: Record<string, unknown> | null;
      generatedAt?: string | null;
    } | null;
    latestJob?: { status?: string | null } | null;
  };

  const latestJobStatus = payload.latestJob?.status ?? null;
  const summaryJson = payload.summary?.summaryJson;

  if (!summaryJson || typeof summaryJson !== "object") {
    return { data: null, latestJobStatus };
  }

  const lastUpdated: string | null = payload.summary?.generatedAt ?? null;
  const picked =
    keys.length > 0
      ? Object.fromEntries(
          keys.filter((k) => k in summaryJson).map((k) => [k, summaryJson[k]]),
        )
      : summaryJson;

  // If we requested specific keys but none exist in stored data, treat as not found
  if (keys.length > 0 && Object.keys(picked).length === 0) {
    return { data: null, latestJobStatus };
  }

  return {
    data: {
      handle: payload.project?.handle ?? handle,
      last_updated: lastUpdated,
      ...picked,
    },
    latestJobStatus,
  };
}

/** Run only ONE prompt for this handle on demand (~15–20s). Does not write to DB. */
export async function curateSection(
  handle: string,
  sectionKey: string,
): Promise<Record<string, unknown> | null> {
  const res = await fetch(
    `${getProjectDnaApiBaseUrl()}/api/projects/${encodeURIComponent(normalizeHandle(handle))}/curate-section`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sectionKey }),
    },
  );
  if (!res.ok) return null;
  const body = (await res.json()) as { data?: Record<string, unknown> };
  return body.data ?? null;
}

/** Fire-and-forget: queue full 14-prompt background curation. Does not block.
 *  Only call this when latestJobStatus is null, 'failed', or 'completed' —
 *  never when a job is already 'queued' or 'running'. */
export function queueFullRefresh(handle: string): void {
  fetch(
    `${getProjectDnaApiBaseUrl()}/api/projects/${encodeURIComponent(normalizeHandle(handle))}/refresh`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestedBy: "agent-background" }),
    },
  ).catch(() => {});
}

/** Returns true if a full refresh should be queued (no active job exists). */
export function shouldQueueRefresh(latestJobStatus: string | null): boolean {
  return !latestJobStatus || latestJobStatus === "failed" || latestJobStatus === "completed";
}
