import { useQuery } from "@tanstack/react-query";
import { getClerkToken } from "@/lib/auth/clerk-token";
import {
  fetchMockCommunityAudienceDashboard,
  fetchMockContentDashboard,
  fetchMockEngagementDashboard,
} from "../mock-api";
import type {
  CommunityAudienceDashboardResponse,
  ContentDashboardResponse,
  EngagementDashboardResponse,
  EngagementMetrics,
  MyPostsResponse,
} from "../types";

async function fetchEngagementMetrics(
  handle?: string
): Promise<EngagementMetrics> {
  const token = await getClerkToken();

  if (!token) {
    throw new Error("No authentication token found");
  }

  const url = new URL(
    "/api/dataroom/engagement/metrics",
    typeof window !== "undefined" ? window.location.origin : ""
  );
  if (handle) url.searchParams.set("handle", handle);

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(
      error.error ||
        error.detail ||
        `Failed to fetch engagement metrics: HTTP ${res.status}`
    );
  }

  const data = await res.json();
  const responseData = data.data;
  if (!responseData) {
    return { handle: "", account_metrics: [], quest_dates: [] };
  }

  return {
    ...responseData,
    account_metrics: Array.isArray(responseData.account_metrics)
      ? responseData.account_metrics
      : [],
    quest_dates: Array.isArray(responseData.quest_dates)
      ? responseData.quest_dates
      : [],
  };
}

async function fetchMyPosts(handle?: string): Promise<MyPostsResponse> {
  const token = await getClerkToken();

  if (!token) {
    throw new Error("No authentication token found");
  }

  const url = new URL(
    "/api/dataroom/engagement/my-posts",
    typeof window !== "undefined" ? window.location.origin : ""
  );
  if (handle) url.searchParams.set("handle", handle);

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(
      error.error || error.detail || `Failed to fetch my posts: HTTP ${res.status}`
    );
  }

  const data = await res.json();
  const responseData = data.data;
  if (!responseData) {
    return { tweets: [] };
  }

  return {
    ...responseData,
    tweets: Array.isArray(responseData.tweets) ? responseData.tweets : [],
  };
}

export function useEngagementMetrics(
  handle?: string,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ["engagement-metrics", handle ?? "current"],
    queryFn: () => fetchEngagementMetrics(handle),
    staleTime: 5 * 60 * 1000,
    enabled: options?.enabled !== false,
  });
}

export function useMyPosts(handle?: string) {
  return useQuery({
    queryKey: ["my-posts", handle ?? "current"],
    queryFn: () => fetchMyPosts(handle),
    staleTime: 2 * 60 * 1000,
  });
}

export function useMockEngagementDashboard(handle?: string) {
  return useQuery<EngagementDashboardResponse>({
    queryKey: ["mock-engagement-dashboard", handle ?? "current"],
    queryFn: () => fetchMockEngagementDashboard(handle),
    staleTime: 60 * 1000,
  });
}

export function useMockCommunityAudienceDashboard(handle?: string) {
  return useQuery<CommunityAudienceDashboardResponse>({
    queryKey: ["mock-community-audience-dashboard", handle ?? "current"],
    queryFn: () => fetchMockCommunityAudienceDashboard(handle),
    staleTime: 60 * 1000,
  });
}

export function useMockContentDashboard(handle?: string) {
  return useQuery<ContentDashboardResponse>({
    queryKey: ["mock-content-dashboard", handle ?? "current"],
    queryFn: () => fetchMockContentDashboard(handle),
    staleTime: 60 * 1000,
  });
}
