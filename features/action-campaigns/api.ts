import { getClerkToken } from "@/lib/auth/clerk-token";
import { getRemainingActionsAfterExecute, hasActionLimit } from "@/features/action-campaigns/limits";
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

export type ActionKind = "x_dm" | "x_reply";

export type ActionTarget = {
  target_id: number;
  target_key: string;
  internal_target_key?: string;
  target_payload?: Record<string, unknown>;
  reservation_expires_at?: string | null;
  source_type?: string | null;
  source_id?: string | null;
  source_run_id?: string | null;
  profile_image_url?: string | null;
  display_name?: string | null;
};

export type ActionCampaignFeedItem = {
  quest_id: string;
  title: string;
  creator_x_handle: string;
  status: string;
  start_date?: string | null;
  end_date?: string | null;
  parent_quest_id?: string | null;
  chain: string;
  token_address?: string | null;
  reward_pool: number;
  total_users_to_reward: number;
  action_kind: ActionKind;
  reward_timing: "pending_claim" | "instant";
  assignment_mode: string;
  max_actions_per_user: number | null;
  required_actions_per_target: number;
  instructions?: string | null;
  default_message?: string | null;
  reward_per_action?: number | null;
  dope_points_per_action?: number | null;
  config_json?: Record<string, unknown>;
  eligibility: {
    is_eligible: boolean;
    message?: string | null;
    user_reward?: number;
  };
  progress: {
    completed_actions: number;
    remaining_actions: number | null;
    max_actions_per_user: number | null;
    total_targets: number;
    completed_targets: number;
    available_targets: number;
  };
  quest_completion: {
    claim_open: boolean;
    all_targets_completed: boolean;
    end_date_reached: boolean;
    status: string;
  };
  pending_claims: {
    count: number;
    usd_value: number;
    tokens_amount: number;
  };
  can_participate: boolean;
  active_reservation?: ActionTarget | null;
  preview_targets?: ActionTarget[];
  scheduled_job_id?: string | null;
  scheduled_handles?: string[] | null;
  scheduled_messages?: Array<{
    handle: string;
    scheduled_time: string | null;
    status: string;
  }> | null;
  completed_handles?: Array<{
    handle: string;
    status: string;
    profile_image_url?: string | null;
    display_name?: string | null;
  }> | null;
};

export type ActionCampaignFeed = {
  items: ActionCampaignFeedItem[];
  count: number;
  limit: number;
  offset: number;
};

export type ReserveTargetResult = {
  quest_id: string;
  target: ActionTarget | null;
  has_target: boolean;
};

export type ExecuteTargetResult = {
  idempotent: boolean;
  dope_points_earned?: number | null;
  completion?: {
    id?: number;
    quest_id?: string;
    target_id?: number;
    user_x_handle?: string;
    action_kind?: ActionKind;
    action_reference_id?: string | null;
    action_payload?: Record<string, unknown>;
    idempotency_key?: string | null;
    created_at?: string | null;
  };
  claim?: Record<string, unknown>;
};

export type ClaimAllEarningsResult = {
  claimed_group_count?: number;
  skipped_group_count?: number;
  claimed_groups?: unknown[];
  skipped_groups?: unknown[];
  [key: string]: unknown;
};

export type ScheduleAllTargetsResult = {
  job_id: string;
  scheduled_count: number;
  /** When the backend returns explicit recipients, use for UI rows (order preserved). */
  recipient_handles?: string[];
};

type ActionFeedParams = {
  actionKind: ActionKind;
  limit?: number;
  offset?: number;
  previewTargetsLimit?: number;
  includeClosed?: boolean;
};

async function authHeaders(): Promise<Record<string, string>> {
  const token = await getClerkToken();
  if (!token) {
    throw new Error("No authentication token found");
  }

  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
    "Content-Type": "application/json",
  };
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object") {
    return value as Record<string, unknown>;
  }
  return {};
}

/** Parses `data` from a successful schedule-all API envelope (exported for unit tests). */
export function parseScheduleAllResultData(data: Record<string, unknown>): ScheduleAllTargetsResult {
  const scheduledCount = Number(data.scheduled_count || 0);

  const rawHandles =
    data.recipient_handles ??
    data.scheduled_handles ??
    data.handles ??
    data.recipient_x_handles;
  let recipient_handles: string[] | undefined;
  if (Array.isArray(rawHandles) && rawHandles.length > 0) {
    recipient_handles = rawHandles
      .map((entry) => {
        if (typeof entry === "string") return entry.trim();
        if (entry && typeof entry === "object") {
          const o = entry as Record<string, unknown>;
          const h =
            o.author_handle ??
            o.handle ??
            o.x_handle ??
            o.twitter_handle ??
            o.recipient_x_handle;
          return typeof h === "string" ? h.trim() : "";
        }
        return "";
      })
      .filter(Boolean);
    if (recipient_handles.length === 0) recipient_handles = undefined;
  }

  return {
    job_id: String(data.job_id || ""),
    scheduled_count: scheduledCount,
    recipient_handles,
  };
}

function parseApiError(errorPayload: unknown, fallback: string) {
  const payload = asRecord(errorPayload);
  return (
    (typeof payload.detail === "string" && payload.detail) ||
    (typeof payload.message === "string" && payload.message) ||
    (typeof payload.error === "string" && payload.error) ||
    fallback
  );
}

function updateFeedAfterExecute(
  feed: ActionCampaignFeed | undefined,
  input: {
    questId: string;
    targetId?: number;
    targetHandle?: string;
  },
  result: ExecuteTargetResult
): ActionCampaignFeed | undefined {
  if (!feed) return feed;

  return {
    ...feed,
    items: feed.items.map((item) => {
      if (item.quest_id !== input.questId) return item;

      const currentProgress = item.progress;
      const nextCompletedActions = currentProgress.completed_actions + 1;
      const nextRemainingActions = getRemainingActionsAfterExecute(
        currentProgress,
        nextCompletedActions
      );
      const nextAvailableTargets = Math.max(
        currentProgress.available_targets - 1,
        0
      );
      const nextCompletedTargets = Math.min(
        currentProgress.completed_targets + 1,
        currentProgress.total_targets
      );
      const nextPreviewTargets = Array.isArray(item.preview_targets)
        ? item.preview_targets.filter((target) => target.target_id !== input.targetId)
        : [];
      const nextPendingClaimCount =
        item.pending_claims.count + (result.claim ? 1 : 0);
      const nextPendingUsd =
        item.pending_claims.usd_value + Number(item.reward_per_action ?? 0);

      // Optimistically append the just-completed target to completed_handles
      const nextCompletedHandles = [...(item.completed_handles ?? [])];
      if (input.targetHandle) {
        const handle = input.targetHandle.replace(/^@+/, "");
        const alreadyExists = nextCompletedHandles.some(
          (c) => c.handle.toLowerCase() === handle.toLowerCase()
        );
        if (!alreadyExists) {
          nextCompletedHandles.push({ handle, status: "sent" });
        }
      }

      return {
        ...item,
        active_reservation: null,
        preview_targets: nextPreviewTargets,
        completed_handles: nextCompletedHandles,
        progress: {
          ...currentProgress,
          completed_actions: nextCompletedActions,
          remaining_actions: nextRemainingActions,
          available_targets: nextAvailableTargets,
          completed_targets: nextCompletedTargets,
        },
        pending_claims: {
          ...item.pending_claims,
          count: nextPendingClaimCount,
          usd_value: nextPendingUsd,
        },
        can_participate:
          !item.quest_completion.claim_open &&
          (!hasActionLimit(currentProgress) || (nextRemainingActions ?? 0) > 0) &&
          nextAvailableTargets > 0,
      };
    }),
  };
}

async function fetchActionCampaignFeed(
  params: ActionFeedParams
): Promise<ActionCampaignFeed> {
  const searchParams = new URLSearchParams();
  searchParams.set("action_kind", params.actionKind);
  if (params.limit != null) searchParams.set("limit", String(params.limit));
  if (params.offset != null) searchParams.set("offset", String(params.offset));
  if (params.previewTargetsLimit != null) {
    searchParams.set("preview_targets_limit", String(params.previewTargetsLimit));
  }
  if (params.includeClosed != null) {
    searchParams.set("include_closed", String(params.includeClosed));
  }

  const response = await fetch(
    `/api/quests/actions/feed?${searchParams.toString()}`,
    {
      method: "GET",
      headers: await authHeaders(),
    }
  );

  const payload = asRecord(await response.json().catch(() => ({})));
  if (!response.ok || !payload?.success) {
    throw new Error(parseApiError(payload, "Failed to load action campaigns"));
  }

  const data = asRecord(payload.data);
  return {
    items: Array.isArray(data.items)
      ? (data.items as ActionCampaignFeedItem[])
      : [],
    count: Number(data.count || 0),
    limit: Number(data.limit || params.limit || 20),
    offset: Number(data.offset || params.offset || 0),
  };
}

async function reserveNextTarget(questId: string, preferredTargetKey?: string): Promise<ReserveTargetResult> {
  const response = await fetch(`/api/quests/${questId}/actions/reserve-next`, {
    method: "POST",
    headers: await authHeaders(),
    body: JSON.stringify(preferredTargetKey ? { preferred_target_key: preferredTargetKey } : {}),
  });

  const payload = asRecord(await response.json().catch(() => ({})));
  if (!response.ok || !payload?.success) {
    throw new Error(parseApiError(payload, "Failed to reserve next target"));
  }

  const data = asRecord(payload.data);
  return {
    quest_id: String(data.quest_id || questId),
    target: (data.target as ActionTarget | null) || null,
    has_target: Boolean(data.has_target),
  };
}

async function executeTargetAction(input: {
  questId: string;
  targetId?: number;
  messageText?: string;
  senderXId?: string | number;
  targetTweetId?: string;
  idempotencyKey?: string;
  /** Used for optimistic completed_handles update only — not sent to backend */
  targetHandle?: string;
}): Promise<ExecuteTargetResult> {
  const response = await fetch(`/api/quests/${input.questId}/actions/execute`, {
    method: "POST",
    headers: await authHeaders(),
    body: JSON.stringify({
      target_id: input.targetId,
      message_text: input.messageText,
      // Send as string to avoid JS float precision loss for large Twitter IDs
      sender_x_id: input.senderXId != null ? String(input.senderXId) : undefined,
      target_tweet_id: input.targetTweetId,
      idempotency_key: input.idempotencyKey,
    }),
  });

  const payload = asRecord(await response.json().catch(() => ({})));
  if (!response.ok || !payload?.success) {
    throw new Error(parseApiError(payload, "Failed to execute action"));
  }

  return (payload.data as ExecuteTargetResult) || { idempotent: false };
}

async function claimEarnings(questIds?: string[]): Promise<ClaimAllEarningsResult> {
  const body: Record<string, unknown> = {};
  if (questIds && questIds.length > 0) {
    body.quest_ids = questIds;
  }

  const response = await fetch("/api/user/earnings/claim", {
    method: "POST",
    headers: await authHeaders(),
    body: JSON.stringify(body),
  });

  const payload = asRecord(await response.json().catch(() => ({})));
  if (!response.ok) {
    throw new Error(parseApiError(payload, "Failed to claim earnings"));
  }

  const resultPayload = asRecord(payload.result) as ClaimAllEarningsResult;
  if (Object.keys(resultPayload).length > 0) {
    return resultPayload;
  }

  const dataPayload = asRecord(payload.data) as ClaimAllEarningsResult;
  if (Object.keys(dataPayload).length > 0) {
    return dataPayload;
  }

  return {};
}

export function actionCampaignFeedKey(params: ActionFeedParams) {
  return ["action-campaigns", "feed", params] as const;
}

export function actionCampaignFeedOpts(params: ActionFeedParams) {
  return queryOptions({
    queryKey: actionCampaignFeedKey(params),
    queryFn: () => fetchActionCampaignFeed(params),
  });
}

export function useActionCampaignFeed(
  params: ActionFeedParams,
  options?: { refetchInterval?: number | false },
) {
  return useQuery({
    ...actionCampaignFeedOpts(params),
    ...(options?.refetchInterval !== undefined && { refetchInterval: options.refetchInterval }),
  });
}

export function useReserveNextTarget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ questId, preferredTargetKey }: { questId: string; preferredTargetKey?: string }) =>
      reserveNextTarget(questId, preferredTargetKey),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["action-campaigns", "feed"] });
    },
  });
}

async function unreserveTarget(questId: string): Promise<{ released: boolean }> {
  const response = await fetch(`/api/quests/${questId}/actions/unreserve`, {
    method: "POST",
    headers: await authHeaders(),
    body: JSON.stringify({}),
  });

  const payload = asRecord(await response.json().catch(() => ({})));
  if (!response.ok || !payload?.success) {
    throw new Error(parseApiError(payload, "Failed to unreserve target"));
  }

  const data = asRecord(payload.data);
  return { released: Boolean(data.released) };
}

export function useUnreserveTarget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (questId: string) => unreserveTarget(questId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["action-campaigns", "feed"] });
    },
  });
}

export function useExecuteTargetAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: executeTargetAction,
    onSuccess: async (result, input) => {
      queryClient.setQueriesData<ActionCampaignFeed | undefined>(
        { queryKey: ["action-campaigns", "feed"] },
        (existing) => updateFeedAfterExecute(existing, input, result)
      );
      await queryClient.invalidateQueries({ queryKey: ["action-campaigns", "feed"] });
      await queryClient.invalidateQueries({ queryKey: ["dm-action-earnings"] });
    },
  });
}

async function scheduleAllTargets(input: {
  questId: string;
  senderXId: string | number;
  timeGapSeconds?: number;
  messageText?: string;
}): Promise<ScheduleAllTargetsResult> {
  const response = await fetch(`/api/quests/${input.questId}/actions/schedule-all`, {
    method: "POST",
    headers: await authHeaders(),
    body: JSON.stringify({
      // Send as string to avoid JS float precision loss for large Twitter IDs
      sender_x_id: String(input.senderXId),
      time_gap_seconds: input.timeGapSeconds ?? 300,
      message_text: input.messageText ?? null,
    }),
  });

  const payload = asRecord(await response.json().catch(() => ({})));
  if (!response.ok || !payload?.success) {
    throw new Error(parseApiError(payload, "Failed to schedule DMs"));
  }

  const data = asRecord(payload.data);
  return parseScheduleAllResultData(data);
}

export function useScheduleAllTargets() {
  const queryClient = useQueryClient();
  return useMutation<ScheduleAllTargetsResult, Error, { questId: string; senderXId: string | number; timeGapSeconds?: number; messageText?: string }>({
    mutationFn: scheduleAllTargets,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["action-campaigns", "feed"] });
      await queryClient.invalidateQueries({ queryKey: ["xdm-jobs"] });
    },
  });
}

export function useClaimAllEarnings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => claimEarnings(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["action-campaigns", "feed"] });
      await queryClient.invalidateQueries({ queryKey: ["earnings"] });
      await queryClient.invalidateQueries({ queryKey: ["transaction-history"] });
      await queryClient.invalidateQueries({ queryKey: ["dm-action-earnings"] });
    },
  });
}

export function useClaimQuestEarnings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (questIds: string[]) => claimEarnings(questIds),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["action-campaigns", "feed"] });
      await queryClient.invalidateQueries({ queryKey: ["earnings"] });
      await queryClient.invalidateQueries({ queryKey: ["transaction-history"] });
      await queryClient.invalidateQueries({ queryKey: ["dm-action-earnings"] });
    },
  });
}

// ---------------------------------------------------------------------------
// DM Action Earnings
// ---------------------------------------------------------------------------

export type DmEarningsCampaign = {
  quest_id: string;
  title: string;
  action_kind: string;
  reward_per_action: number | null;
  completed_actions: number;
  pending_usd: number;
  pending_count: number;
  claimed_usd: number;
  total_earned_usd: number;
  status: "pending" | "claimed" | "partial";
  tx_hash?: string | null;
  chain?: string | null;
  completed_handles: Array<{
    handle: string;
    status: string;
    profile_image_url?: string | null;
    display_name?: string | null;
  }>;
};

export type DmEarningsResponse = {
  total_earned_usd: number;
  total_pending_usd: number;
  total_claimed_usd: number;
  total_campaigns: number;
  campaigns: DmEarningsCampaign[];
};

async function fetchDmActionEarnings(actionKind: ActionKind): Promise<DmEarningsResponse> {
  const response = await fetch(
    `/api/quests/actions/my-earnings?action_kind=${actionKind}`,
    { method: "GET", headers: await authHeaders() }
  );

  const payload = asRecord(await response.json().catch(() => ({})));
  if (!response.ok || !payload?.success) {
    return { total_earned_usd: 0, total_pending_usd: 0, total_claimed_usd: 0, total_campaigns: 0, campaigns: [] };
  }

  const data = asRecord(payload.data);
  return {
    total_earned_usd: Number(data.total_earned_usd || 0),
    total_pending_usd: Number(data.total_pending_usd || 0),
    total_claimed_usd: Number(data.total_claimed_usd || 0),
    total_campaigns: Number(data.total_campaigns || 0),
    campaigns: Array.isArray(data.campaigns)
      ? (data.campaigns as DmEarningsCampaign[])
      : [],
  };
}

export function useDmActionEarnings(actionKind: ActionKind = "x_dm") {
  return useQuery({
    queryKey: ["dm-action-earnings", actionKind],
    queryFn: () => fetchDmActionEarnings(actionKind),
  });
}

