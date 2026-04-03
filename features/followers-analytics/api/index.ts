import { createQS } from "@/lib/utils";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { getClerkToken } from "@/lib/auth/clerk-token";

type GetFollowers = {
  handle: string;
  page: number;
  sortBy?: string;
  segment?: string;
  limit?: number;
};
async function getFollowers({ handle, page, sortBy, segment, limit }: GetFollowers) {
  console.log("params", { handle, page, sortBy });
  const token = await getClerkToken();
  if (!token) {
    throw new Error("No authentication token found");
  }
  if (!handle) {
    return {
      followers: [],
      total: 0,
      page: null,
      limit: 10,
    };
  }
  const qs = createQS({
    page,
    limit,
    sort_by: sortBy,
    segment,
  });

  const res = await fetch(
    `/api/user/analytics/followers/${handle}/list?${qs}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const json = await res.json();

  const data = json.result;

  return data as {
    followers: any[];
    limit: number;
    page: number;
    total: number;
  };
}

function useFollowersQuery({
  handle,
  sortBy,
  segment,
  limit,
}: Pick<GetFollowers, "handle" | "sortBy" | "segment" | "limit">) {
  const query = useInfiniteQuery({
    queryKey: [handle, "followers", "profiles", sortBy, segment, limit],
    queryFn: ({ pageParam }) =>
      getFollowers({ handle: handle, page: pageParam, sortBy, segment, limit }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      if (!lastPage || !lastPage.followers) return undefined;
      // If we got fewer followers than the limit, we've reached the end
      if (lastPage.followers.length < (lastPage.limit ?? 10)) {
        return undefined;
      }
      // Otherwise, fetch the next page
      return (lastPage.page ?? 0) + 1;
    },
    enabled: Boolean(handle && handle.trim()), // Only run query if handle exists
  });

  return query;
}

export type TagSegment = {
  key: string;
  label: string;
  count: number;
};

async function getFollowerTagSegments(handle: string) {
  const token = await getClerkToken();
  if (!token) {
    throw new Error("No authentication token found");
  }
  if (!handle) {
    return [] as TagSegment[];
  }

  const res = await fetch(
    `/api/user/analytics/followers/${handle}/tag-segments`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const json = await res.json();
  const segments = json?.result?.segments ?? [];
  return segments as TagSegment[];
}

function useFollowerTagSegmentsQuery(handle: string) {
  return useQuery({
    queryKey: [handle, "followers", "tag-segments"],
    queryFn: () => getFollowerTagSegments(handle),
    enabled: Boolean(handle && handle.trim()),
    staleTime: 30_000,
  });
}

type GetFollowersCampaignsOpts = {
  creatorHandle: string;
  page: number;
  limit?: number;
  sortBy?: string;
  status?: string;
  campaignType?: string;
};

async function getFollowersCampaigns({
  creatorHandle,
  page,
  limit,
  sortBy,
  status,
  campaignType,
}: GetFollowersCampaignsOpts) {
  const qs = createQS({
    page,
    limit,
    sort_by: sortBy,
    status,
    campaign_type: campaignType,
  });
  // await new Promise(r => setTimeout(r, 10000))
  const token = await getClerkToken();
  if (!token) {
    throw new Error("No authentication token found");
  }
  if (!creatorHandle)
    return {
      campaigns: [],
      total: 0,
      page: null,
      limit: 0,
    };

  const res = await fetch(
    `/api/user/analytics/followers/${creatorHandle}/campaigns?${qs}`,
    {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!res.ok) {
    throw res;
  }

  const json = await res.json();

  const data = json.result;

  return data as {
    campaigns: any[];
    total: number;
    page: null | number;
    limit: number;
  };
}

function useFollowersCampaignsQuery({
  creatorHandle,
  sortBy,
  campaignType,
  status,
}: Pick<
  GetFollowersCampaignsOpts,
  "creatorHandle" | "status" | "sortBy" | "campaignType"
>) {
  const query = useInfiniteQuery({
    queryKey: [
      creatorHandle,
      "followers",
      "campaigns",
      { sortBy, campaignType, status },
    ],
    queryFn: ({ pageParam }) =>
      getFollowersCampaigns({
        creatorHandle,
        page: pageParam,
        campaignType,
        sortBy,
        status,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.campaigns.length < (lastPage.limit ?? 10)
        ? undefined
        : (lastPage.page ?? 0) + 1,
    enabled: Boolean(creatorHandle && creatorHandle.trim()),
  });

  return query;
}

export {
  getFollowers,
  getFollowerTagSegments,
  getFollowersCampaigns,
  useFollowerTagSegmentsQuery,
  useFollowersCampaignsQuery,
  useFollowersQuery,
};
