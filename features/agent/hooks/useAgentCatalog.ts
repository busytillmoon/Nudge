"use client";

import { useCallback, useEffect, useState } from "react";
import { getClerkToken } from "@/lib/auth/clerk-token";
import {
  buildAssistantCatalog,
  hasUsableAssistantCatalog,
  type AssistantCommonFollowersFilterOptions,
} from "@/features/agent/catalog";
import type {
  DirectoryEventsResponse,
  EventsFilterOptionsResponse,
} from "@/features/directory/types";
import type { DirectoryAssistantCatalog } from "@/features/agent/shared";

export function useAgentCatalog() {
  const [catalogStatus, setCatalogStatus] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [catalog, setCatalog] = useState<DirectoryAssistantCatalog>({});

  // Preload catalog on mount — with localStorage cache + retry
  useEffect(() => {
    if (catalogStatus !== "idle") return;

    const controller = new AbortController();
    const CACHE_KEY = "agent_filter_catalog:v2";
    const CACHE_TTL = 1000 * 60 * 60; // 1 hour
    const FETCH_TIMEOUT_MS = 12000;
    const RETRY_DELAYS_MS = [0, 2000, 5000];

    const fetchWithTimeout = async (
      url: string,
      authHeaders: HeadersInit,
      signal: AbortSignal
    ): Promise<Response | null> => {
      const requestController = new AbortController();
      const onAbort = () => requestController.abort();
      signal.addEventListener("abort", onAbort, { once: true });
      const timeoutId = window.setTimeout(() => {
        requestController.abort();
      }, FETCH_TIMEOUT_MS);

      try {
        return await fetch(url, {
          headers: { Accept: "application/json", ...authHeaders },
          signal: requestController.signal,
        }).catch(() => null);
      } finally {
        window.clearTimeout(timeoutId);
        signal.removeEventListener("abort", onAbort);
      }
    };

    const fetchCatalogFromAPIs = async (
      authHeaders: HeadersInit,
      signal: AbortSignal
    ): Promise<{
      common: AssistantCommonFollowersFilterOptions | null;
      events: EventsFilterOptionsResponse | null;
      allEvents: DirectoryEventsResponse | null;
    }> => {
      const [commonRes, eventsFilterRes, allEventsRes] = await Promise.all([
        fetchWithTimeout(
          "/api/common-followers/filter-options",
          authHeaders,
          signal
        ),
        fetchWithTimeout("/api/events/filter-options", authHeaders, signal),
        fetchWithTimeout("/api/directory/all-events", authHeaders, signal),
      ]);

      if (commonRes && !commonRes.ok) {
        console.warn("[AgentChat] common-followers/filter-options:", commonRes.status);
      }
      if (eventsFilterRes && !eventsFilterRes.ok) {
        console.warn("[AgentChat] events/filter-options:", eventsFilterRes.status);
      }

      const common =
        commonRes && commonRes.ok
          ? ((await commonRes.json()) as AssistantCommonFollowersFilterOptions)
          : null;
      const events =
        eventsFilterRes && eventsFilterRes.ok
          ? ((await eventsFilterRes.json()) as EventsFilterOptionsResponse)
          : null;
      const allEvts =
        allEventsRes && allEventsRes.ok
          ? ((await allEventsRes.json()) as DirectoryEventsResponse)
          : null;

      return { common, events, allEvents: allEvts };
    };

    const loadCatalog = async () => {
      setCatalogStatus("loading");
      let staleCachedCatalog: DirectoryAssistantCatalog | null = null;

      // 1. Try localStorage cache first
      try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) {
          const { catalog: cachedCatalog, ts } = JSON.parse(cached);
          if (
            Date.now() - ts < CACHE_TTL &&
            hasUsableAssistantCatalog(cachedCatalog)
          ) {
            console.log("[AgentChat] Catalog loaded from cache");
            setCatalog(cachedCatalog);
            setCatalogStatus("ready");
            return;
          }

          if (hasUsableAssistantCatalog(cachedCatalog)) {
            staleCachedCatalog = cachedCatalog;
          }
        }
      } catch {
        /* cache miss */
      }

      // 2. Fetch from APIs
      try {
        let builtCatalog: DirectoryAssistantCatalog = {};

        for (const [attempt, delayMs] of RETRY_DELAYS_MS.entries()) {
          if (delayMs > 0) {
            console.warn(
              `[AgentChat] Catalog still sparse after attempt ${attempt}, retrying in ${delayMs}ms...`
            );
            await new Promise((resolve) => setTimeout(resolve, delayMs));
            if (controller.signal.aborted) return;
          }

          const token = await getClerkToken();
          const authHeaders: HeadersInit = token
            ? { Authorization: `Bearer ${token}` }
            : {};

          const { common, events, allEvents } = await fetchCatalogFromAPIs(
            authHeaders,
            controller.signal
          );
          builtCatalog = buildAssistantCatalog(common, events, allEvents);

          if (hasUsableAssistantCatalog(builtCatalog)) {
            break;
          }
        }

        console.log(
          "[AgentChat] Catalog loaded:",
          Object.entries(builtCatalog).map(
            ([k, v]) => `${k}: ${Array.isArray(v) ? v.length : 0} options`
          )
        );

        if (hasUsableAssistantCatalog(builtCatalog)) {
          setCatalog(builtCatalog);
          setCatalogStatus("ready");

          // 3. Cache to localStorage only when the dynamic options are populated.
          try {
            localStorage.setItem(
              CACHE_KEY,
              JSON.stringify({ catalog: builtCatalog, ts: Date.now() })
            );
          } catch {
            /* quota exceeded — ignore */
          }
          return;
        }

        if (staleCachedCatalog) {
          console.warn(
            "[AgentChat] Using stale cached catalog because live fetch returned sparse options."
          );
          setCatalog(staleCachedCatalog);
          setCatalogStatus("ready");
          return;
        }

        console.warn(
          "[AgentChat] Catalog fetch completed but dynamic options are still sparse."
        );
        setCatalog(builtCatalog);
        setCatalogStatus("error");
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Failed to load assistant catalog:", error);
        setCatalogStatus("error");
      }
    };

    void loadCatalog();
    return () => controller.abort();
  }, [catalogStatus]);

  const retryCatalogLoad = useCallback(() => {
    setCatalogStatus("idle");
  }, []);

  const isCatalogReady = catalogStatus === "ready";
  const isCatalogLoading = catalogStatus === "idle" || catalogStatus === "loading";

  return { catalog, catalogStatus, retryCatalogLoad, isCatalogReady, isCatalogLoading };
}
