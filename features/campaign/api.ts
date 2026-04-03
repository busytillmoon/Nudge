import { QuestDetails, Quest, QuestAddonDetails, AddonTarget } from "@/lib/types";
import { getClerkToken } from "@/lib/auth/clerk-token";
import {
  infiniteQueryOptions,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";

type Arg<T extends (...args: never[]) => unknown> = Parameters<T>[0];

const fetchQuestDetails = async (shareableId: string) => {
  const token = await getClerkToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`/api/quests/${shareableId}/details`, {
    method: "GET",
    headers,
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data.data as QuestDetails | null;
};

const updateQuestDetails = async (campaignId: string, payload: any) => {
  const updateResponse = await fetch(`/api/quests/${campaignId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!updateResponse.ok) {
    throw new Error("Failed to update campaign status in database");
  }

  return true;
};

const fetchQuestAddons = async (
  parentQuestId: string
): Promise<QuestAddonDetails[]> => {
  const token = await getClerkToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`/api/quests/${parentQuestId}/addons`, {
    method: "GET",
    headers,
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const payload = await response.json();
  const payloadData = payload?.data;
  const items = Array.isArray(payload)
    ? payload
    : Array.isArray(payloadData)
      ? payloadData
      : Array.isArray(payloadData?.items)
        ? payloadData.items
        : Array.isArray(payloadData?.addons)
          ? payloadData.addons
          : Array.isArray(payload?.addons)
            ? payload.addons
            : Array.isArray(payload?.data?.addons)
              ? payload.data.addons
        : Array.isArray(payload?.result)
          ? payload.result
          : Array.isArray(payload?.items)
            ? payload.items
            : [];

  return items as QuestAddonDetails[];
};

export async function getQuests({
  status,
  creator,
  reward_system,
  reward_system_filter,
  participated,
  eligible,
  missed,
  sort_by,
  sort_order,
  start = 0,
  limit = 20,
}: {
  status?: string;
  creator?: string;
  reward_system?: string;
  reward_system_filter?: string;
  participated?: string;
  eligible?: boolean;
  missed?: boolean;
  sort_by?: string;
  sort_order?: "asc" | "desc";
  start?: number;
  limit?: number;
} = {}) {
  try {
    const params = new URLSearchParams();
    if (status && status !== "all") params.append("status", status);
    if (creator) params.append("creator", creator);
    if (reward_system && reward_system !== "all")
      params.append("reward_system", reward_system);
    if (participated) params.append("participated", participated);
    if (eligible !== undefined) params.append("eligible", eligible.toString());
    if (missed !== undefined) params.append("missed", missed.toString());
    if (reward_system_filter)
      params.append("reward_system_filter", reward_system_filter);
    if (sort_by) params.append("sort_by", sort_by);
    if (sort_order) params.append("sort_order", sort_order);

    // Add pagination parameters
    params.append("start", start.toString());
    params.append("limit", limit.toString());

    const queryString = params.toString();
    const url = `/api/quests/list${queryString ? `?${queryString}` : ""}`;

    // Get token from Clerk
    const token = await getClerkToken();

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      method: "GET",
      headers,
    });
    const data = await response.json();

    // Handle both new API response (with total) and legacy response
    const quests = data.data || [];
    const total = data.total || quests.length;

    return {
      quests: quests,
      total: total,
    };
  } catch (error) {
    console.error("Error fetching quests:", error);
    return { quests: [], total: 0 };
  }
}

export async function searchQuests(
  searchTerm: string,
  start: number = 0,
  limit: number = 10,
) {
  try {
    const params = new URLSearchParams();
    params.append("search", searchTerm);
    params.append("start", start.toString());
    params.append("limit", limit.toString());

    const queryString = params.toString();
    const url = `/api/quests/list${queryString ? `?${queryString}` : ""}`;

    const token = await getClerkToken();

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      method: "GET",
      headers,
    });
    const data = await response.json();

    const quests = data.data || [];
    const total = data.total || quests.length;

    return {
      quests: quests,
      total: total,
    };
  } catch (error) {
    console.error("Error searching quests:", error);
    return { quests: [], total: 0 };
  }
}

export function questsKey({
  statusParam = null,
  creatorParam = null,
  rewardSystemParam = null,
  rewardSystemFilterParam = null,
  participatedParam = null,
  eligibleParam = null,
  missedParam = null,
  sortByParam = null,
  sortOrderParam = null,
}: {
  statusParam?: string | null;
  creatorParam?: string | null;
  rewardSystemParam?: string | null;
  rewardSystemFilterParam?: string | null;
  participatedParam?: string | null;
  eligibleParam?: string | null;
  missedParam?: string | null;
  sortByParam?: string | null;
  sortOrderParam?: "asc" | "desc" | null;
}) {
  return [
    "campaign",
    {
      statusParam,
      creatorParam,
      rewardSystemParam,
      rewardSystemFilterParam,
      participatedParam,
      eligibleParam,
      missedParam,
      sortByParam,
      sortOrderParam,
    },
  ];
}

export type QuestsSortKey = "reward_amount" | "claimed_by" | "time_left";

export function questsSorter(
  key: QuestsSortKey | null,
  direction: "asc" | "desc" = "asc",
) {
  return (a: Quest, b: Quest): number => {
    if (!key) return 0;

    let aValue: any;
    let bValue: any;

    switch (key) {
      case "reward_amount":
        aValue = a.reward_pool / a.total_users_to_reward;
        bValue = b.reward_pool / b.total_users_to_reward;
        break;
      case "claimed_by":
        aValue = (a.total_claimed || 0) / a.total_users_to_reward;
        bValue = (b.total_claimed || 0) / b.total_users_to_reward;
        break;
      case "time_left":
        const now = new Date();
        aValue = new Date(a.end_date).getTime() - now.getTime();
        bValue = new Date(b.end_date).getTime() - now.getTime();
        break;
      default:
        return 0;
    }

    if (aValue < bValue) return direction === "asc" ? -1 : 1;
    if (aValue > bValue) return direction === "asc" ? 1 : -1;
    return 0;
  };
}

export function questsOpts({
  limit = 10,
  ...keyParam
}: Arg<typeof questsKey> & { limit?: number }) {
  const {
    statusParam,
    creatorParam,
    rewardSystemParam,
    rewardSystemFilterParam,
    participatedParam,
    eligibleParam,
    missedParam,
    sortByParam,
    sortOrderParam,
  } = keyParam;

  return infiniteQueryOptions({
    queryKey: questsKey(keyParam),
    queryFn: async ({ pageParam }) => {
      const result = await getQuests({
        status:
          statusParam === "all"
            ? undefined
            : statusParam ||
              (eligibleParam
                ? "active"
                : participatedParam || missedParam || creatorParam
                  ? undefined
                  : "active"),
        creator: creatorParam || undefined,
        reward_system:
          rewardSystemParam === "all"
            ? undefined
            : rewardSystemParam || undefined,
        participated: participatedParam || undefined,
        eligible: eligibleParam === "true" ? true : undefined,
        missed: missedParam === "true" ? true : undefined,
        reward_system_filter:
          rewardSystemFilterParam === "all"
            ? undefined
            : rewardSystemFilterParam || undefined,
        sort_by: sortByParam || undefined,
        sort_order: sortOrderParam || undefined,

        start: pageParam * limit,
        limit: limit,
      });
      const quests: Quest[] = result?.quests ?? [];
      return quests;
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, _, lastPageParam) => {
      if (!lastPage) return;
      if (lastPage.length < limit) return;

      return lastPageParam + 1;
    },
  });
}

export function useQuestsInfiniteQuery(opts: Arg<typeof questsOpts>) {
  return useInfiniteQuery(questsOpts(opts));
}

export function questDetailsKey(shareableId: string) {
  return ["quest", "details", shareableId] as const;
}

export function useQuestDetailsQuery(shareableId: string | null) {
  return useQuery({
    queryKey: questDetailsKey(shareableId!),
    queryFn: () => fetchQuestDetails(shareableId!),
    enabled: !!shareableId,
    staleTime: 1000 * 30, // 30 seconds — keep fresh so transient API failures don't stick
    retry: 2,
  });
}

export function questAddonsKey(parentQuestId: string) {
  return ["quest", "addons", parentQuestId] as const;
}

export function useQuestAddonsQuery(parentQuestId: string | null) {
  return useQuery({
    queryKey: questAddonsKey(parentQuestId!),
    queryFn: () => fetchQuestAddons(parentQuestId!),
    enabled: !!parentQuestId,
  });
}

const fetchAddonTargets = async (addonQuestId: string): Promise<AddonTarget[]> => {
  const token = await getClerkToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`/api/quests/${addonQuestId}/actions/targets`, {
    method: "GET",
    headers,
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const payload = await response.json();
  const items = Array.isArray(payload?.data)
    ? payload.data
    : Array.isArray(payload)
      ? payload
      : [];

  return items as AddonTarget[];
};

export function addonTargetsKey(addonQuestId: string) {
  return ["quest", "addon-targets", addonQuestId] as const;
}

export function useAddonTargetsQuery(addonQuestId: string | null) {
  return useQuery({
    queryKey: addonTargetsKey(addonQuestId!),
    queryFn: () => fetchAddonTargets(addonQuestId!),
    enabled: !!addonQuestId,
  });
}

export { fetchQuestAddons, fetchAddonTargets, fetchQuestDetails, updateQuestDetails };
