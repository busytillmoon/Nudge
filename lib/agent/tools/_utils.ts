/**
 * Shared utilities for agent tools.
 *
 * All tools run server-side inside the API route handler, so they call the
 * backend directly (CREDBUZZ_API_URL) rather than going through Next.js proxy
 * routes.  This file centralises the fetch helper, error handling, and common
 * constants so individual tool files stay focused on schema + execute logic.
 */

export const BACKEND_URL =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "http://localhost:8000";

/** Default timeout for backend calls from agent tools (15 s). */
const DEFAULT_TIMEOUT_MS = 15_000;

function describeBackendError(value: unknown, depth = 0): string {
  if (typeof value === "string") {
    return value.trim();
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  if (!value || depth > 2) {
    return "";
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => describeBackendError(item, depth + 1))
      .filter(Boolean)
      .join("; ");
  }

  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    const preferredKeys = ["detail", "error", "message", "reason", "title"];

    for (const key of preferredKeys) {
      const description = describeBackendError(record[key], depth + 1);
      if (description) return description;
    }

    return Object.values(record)
      .map((item) => describeBackendError(item, depth + 1))
      .filter(Boolean)
      .join("; ");
  }

  return "";
}

// ---------------------------------------------------------------------------
// Generic typed fetch helper
// ---------------------------------------------------------------------------

interface FetchBackendOpts {
  /** Absolute backend path, e.g. "/dataroom/engagement/metrics" */
  path: string;
  /** Bearer token header forwarded from the incoming request. */
  authHeader: string | null;
  /** HTTP method — defaults to GET. */
  method?: "GET" | "POST" | "PUT" | "DELETE";
  /** Query params appended to the URL. */
  params?: Record<string, string | number | boolean | undefined | null>;
  /** JSON body for POST/PUT requests. */
  body?: unknown;
  /** Per-request timeout override in ms. */
  timeoutMs?: number;
}

/**
 * Fetches data from the Dopamyn backend.
 *
 * Returns `{ ok, data, status, error }`.  Callers decide how to surface
 * failures to the LLM — the helper never throws.
 */
export async function fetchBackend<T = unknown>(
  opts: FetchBackendOpts
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const {
    path,
    authHeader,
    method = "GET",
    params,
    body,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  } = opts;

  const url = new URL(`${BACKEND_URL}${path}`);
  if (params) {
    for (const [key, val] of Object.entries(params)) {
      if (val != null && val !== "") url.searchParams.set(key, String(val));
    }
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  if (authHeader) headers.Authorization = authHeader;

  try {
    const res = await fetch(url.toString(), {
      method,
      headers,
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      const msg = describeBackendError(errJson) || `HTTP ${res.status}`;
      return { ok: false, status: res.status, error: msg };
    }

    const json = await res.json();
    // Most backend endpoints wrap in { success, data, message }.
    // Return the inner .data if present, otherwise the full response.
    const data = (json?.data !== undefined ? json.data : json) as T;
    return { ok: true, data };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, status: 0, error: message };
  }
}

// ---------------------------------------------------------------------------
// Formatting helpers — keep tool output concise for the LLM context window
// ---------------------------------------------------------------------------

/** Round a number to `n` decimal places. */
export function round(value: number, decimals = 2): number {
  return Math.round(value * 10 ** decimals) / 10 ** decimals;
}

/** Format a number with commas for readability. */
export function fmt(n: number | null | undefined): string {
  if (n == null) return "N/A";
  return n.toLocaleString("en-US");
}

/** Format a percentage (0-1 float → "12.34%"). */
export function pct(n: number | null | undefined): string {
  if (n == null) return "N/A";
  return `${round(n * 100)}%`;
}

/** Safely access nested values without throwing. */
export function pick<T>(obj: unknown, ...keys: string[]): T | undefined {
  let cur: unknown = obj;
  for (const k of keys) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[k];
  }
  return cur as T | undefined;
}
