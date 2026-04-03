import { normalizeXHandle } from "@/lib/x-handle";
import { fetchBackend } from "./_utils";

export type XdmHistoryEntry = {
  id: string;
  senderXId: string | null;
  senderHandle: string | null;
  recipientHandle: string | null;
  recipientXId: string | null;
  conversationId: string | null;
  messageText: string;
  status: string;
  errorMessage: string | null;
  jobId: string | null;
  source: string;
  sentAt: string | null;
  createdAt: string;
  scheduledTime: string | null;
};

export type XdmJob = {
  jobId: string;
  senderXId: string | null;
  senderHandle: string | null;
  messageText: string;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  status: string;
  source: string;
  scheduledAt: string | null;
  createdAt: string | null;
  completedAt: string | null;
};

export type XdmEvent = {
  id: string;
  text: string;
  conversationId: string;
  senderId: string | null;
  createdAt: string;
  eventType: string | null;
};

export type XdmUserProfile = {
  xId: string;
  xHandle: string | null;
  name: string | null;
  profileImageUrl: string | null;
};

export type XdmConversationMessage = {
  id: string;
  text: string;
  createdAt: string;
  direction: "inbound" | "outbound" | "unknown";
  eventType: string | null;
};

export type XdmConversation = {
  conversationId: string;
  otherPartyId: string | null;
  handle: string | null;
  name: string | null;
  profileImageUrl: string | null;
  messages: XdmConversationMessage[];
  lastMessageAt: string | null;
  lastInboundAt: string | null;
  lastOutboundAt: string | null;
  awaitingReplyFrom: "me" | "them" | "unknown";
  latestReplyPreview: string | null;
  latestReplyClassification: "interested" | "needs_info" | "not_interested" | "neutral";
};

export type XdmIntelligenceSnapshot = {
  history: XdmHistoryEntry[];
  jobs: XdmJob[];
  events: XdmEvent[];
  users: Record<string, XdmUserProfile>;
  myIds: string[];
  hasDmAccess: boolean;
};

const XDM_HISTORY_LIMIT_MAX = 200;
const XDM_JOBS_LIMIT_MAX = 200;

function isMissingDmAccessError(error: string) {
  return /no connected x account with dm access/i.test(error);
}

function toRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

function toStringOrNull(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return null;
}

function toNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function parseIsoDate(value: string | null | undefined): string | null {
  if (!value) return null;

  const normalized = value.includes("T")
    ? value
    : value.includes(" ")
      ? `${value.replace(" ", "T")}Z`
      : value;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function normalizeHandle(value: unknown): string | null {
  const raw = toStringOrNull(value);
  if (!raw) return null;

  const normalized = normalizeXHandle(raw);
  return normalized || null;
}

function normalizeHistoryEntry(value: unknown): XdmHistoryEntry | null {
  const record = toRecord(value);
  if (!record) return null;

  const id = toStringOrNull(record.id);
  const createdAt = parseIsoDate(toStringOrNull(record.created_at));
  if (!id || !createdAt) return null;

  return {
    id,
    senderXId: toStringOrNull(record.sender_x_id),
    senderHandle: normalizeHandle(record.sender_x_handle),
    recipientHandle: normalizeHandle(record.recipient_x_handle),
    recipientXId: toStringOrNull(record.recipient_x_id),
    conversationId: toStringOrNull(record.dm_conversation_id),
    messageText: toStringOrNull(record.message_text) ?? "",
    status: toStringOrNull(record.status) ?? "pending",
    errorMessage: toStringOrNull(record.error_message),
    jobId: toStringOrNull(record.job_id),
    source: toStringOrNull(record.source) ?? "manual",
    sentAt: parseIsoDate(toStringOrNull(record.sent_at)),
    createdAt,
    scheduledTime: parseIsoDate(toStringOrNull(record.scheduled_time)),
  };
}

function normalizeJob(value: unknown): XdmJob | null {
  const record = toRecord(value);
  if (!record) return null;

  const jobId = toStringOrNull(record.job_id);
  if (!jobId) return null;

  return {
    jobId,
    senderXId: toStringOrNull(record.sender_x_id),
    senderHandle: normalizeHandle(record.sender_x_handle),
    messageText: toStringOrNull(record.message_text) ?? "",
    totalRecipients: toNumber(record.total_recipients),
    sentCount: toNumber(record.sent_count),
    failedCount: toNumber(record.failed_count),
    status: toStringOrNull(record.status) ?? "pending",
    source: toStringOrNull(record.source) ?? "bulk",
    scheduledAt: parseIsoDate(toStringOrNull(record.scheduled_at)),
    createdAt: parseIsoDate(toStringOrNull(record.created_at)),
    completedAt: parseIsoDate(toStringOrNull(record.completed_at)),
  };
}

function normalizeEvent(value: unknown): XdmEvent | null {
  const record = toRecord(value);
  if (!record) return null;

  const id = toStringOrNull(record.id);
  const conversationId = toStringOrNull(record.dm_conversation_id);
  const createdAt = parseIsoDate(toStringOrNull(record.created_at));
  if (!id || !conversationId || !createdAt) return null;

  return {
    id,
    text: toStringOrNull(record.text) ?? "",
    conversationId,
    senderId: toStringOrNull(record.sender_id),
    createdAt,
    eventType: toStringOrNull(record.event_type),
  };
}

function normalizeUsers(value: unknown): Record<string, XdmUserProfile> {
  const record = toRecord(value);
  if (!record) return {};

  const output: Record<string, XdmUserProfile> = {};
  for (const [xId, rawProfile] of Object.entries(record)) {
    const profile = toRecord(rawProfile);
    if (!profile) continue;

    output[xId] = {
      xId,
      xHandle: normalizeHandle(
        profile.x_handle ?? profile.handle ?? profile.username
      ),
      name: toStringOrNull(profile.name),
      profileImageUrl: toStringOrNull(profile.profile_image_url),
    };
  }

  return output;
}

function classifyReplyText(text: string): XdmConversation["latestReplyClassification"] {
  const normalized = text.trim().toLowerCase();
  if (!normalized) return "neutral";

  if (
    /\b(not interested|no thanks|pass|stop messaging|do not message|don't message|leave me alone|unsubscribe)\b/.test(
      normalized
    )
  ) {
    return "not_interested";
  }

  if (
    /\b(send (?:more )?(?:info|details|deck|docs|link)|share (?:more )?(?:info|details|deck|docs|link)|what is|tell me more|more info|more details|can you share)\b/.test(
      normalized
    )
  ) {
    return "needs_info";
  }

  if (
    /\b(interested|sounds good|sounds interesting|keen|would love|happy to|yes|yeah|sure|let's|lets|open to)\b/.test(
      normalized
    )
  ) {
    return "interested";
  }

  return "neutral";
}

function extractOtherPartyId(conversationId: string, myIds: string[]): string | null {
  const parts = conversationId.split("-");
  if (parts.length === 2) {
    if (myIds.includes(parts[0])) return parts[1];
    if (myIds.includes(parts[1])) return parts[0];
  }
  return null;
}

export function buildConversationSummaries(
  snapshot: XdmIntelligenceSnapshot
): XdmConversation[] {
  const grouped = new Map<string, XdmEvent[]>();

  for (const event of snapshot.events) {
    const current = grouped.get(event.conversationId) ?? [];
    current.push(event);
    grouped.set(event.conversationId, current);
  }

  const conversations: XdmConversation[] = [];

  for (const [conversationId, events] of grouped.entries()) {
    const sorted = [...events].sort(
      (left, right) =>
        new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime()
    );

    const otherPartyId =
      extractOtherPartyId(conversationId, snapshot.myIds) ??
      [...sorted]
        .reverse()
        .map((event) => event.senderId)
        .find((senderId): senderId is string =>
          Boolean(senderId) && !snapshot.myIds.includes(senderId)
        ) ??
      null;
    const otherPartyProfile = otherPartyId ? snapshot.users[otherPartyId] : undefined;
    const messages: XdmConversationMessage[] = sorted.map((event) => ({
      id: event.id,
      text: event.text,
      createdAt: event.createdAt,
      direction: event.senderId
        ? snapshot.myIds.includes(event.senderId)
          ? "outbound"
          : "inbound"
        : "unknown",
      eventType: event.eventType,
    }));

    const lastInbound = [...messages].reverse().find((message) => message.direction === "inbound");
    const lastOutbound = [...messages].reverse().find((message) => message.direction === "outbound");
    const lastMessage = messages[messages.length - 1];

    conversations.push({
      conversationId,
      otherPartyId,
      handle: otherPartyProfile?.xHandle ?? null,
      name: otherPartyProfile?.name ?? null,
      profileImageUrl: otherPartyProfile?.profileImageUrl ?? null,
      messages,
      lastMessageAt: lastMessage?.createdAt ?? null,
      lastInboundAt: lastInbound?.createdAt ?? null,
      lastOutboundAt: lastOutbound?.createdAt ?? null,
      awaitingReplyFrom:
        lastMessage?.direction === "inbound"
          ? "me"
          : lastMessage?.direction === "outbound"
            ? "them"
            : "unknown",
      latestReplyPreview: lastInbound?.text?.trim() || null,
      latestReplyClassification: classifyReplyText(lastInbound?.text ?? ""),
    });
  }

  return conversations.sort((left, right) => {
    const rightTs = right.lastMessageAt ? new Date(right.lastMessageAt).getTime() : 0;
    const leftTs = left.lastMessageAt ? new Date(left.lastMessageAt).getTime() : 0;
    return rightTs - leftTs;
  });
}

export function withinLookback(
  value: string | null | undefined,
  lookbackDays: number
): boolean {
  if (!value) return false;
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return false;
  const cutoff = Date.now() - lookbackDays * 24 * 60 * 60 * 1000;
  return timestamp >= cutoff;
}

export function buildRecentRecipientExclusionSet({
  history,
  conversations,
  lookbackDays,
  excludeConversationRecipients,
}: {
  history: XdmHistoryEntry[];
  conversations: XdmConversation[];
  lookbackDays: number;
  excludeConversationRecipients: boolean;
}) {
  const handles = new Set<string>();

  for (const entry of history) {
    const relevantTimestamp =
      entry.sentAt ?? entry.scheduledTime ?? entry.createdAt ?? null;
    const isRelevantStatus = entry.status === "sent" || entry.status === "pending";
    if (
      isRelevantStatus &&
      entry.recipientHandle &&
      withinLookback(relevantTimestamp, lookbackDays)
    ) {
      handles.add(entry.recipientHandle);
    }
  }

  if (excludeConversationRecipients) {
    for (const conversation of conversations) {
      if (conversation.handle) {
        handles.add(conversation.handle);
      }
    }
  }

  return handles;
}

export async function loadXdmIntelligenceSnapshot({
  authHeader,
  historyLimit = 500,
  jobsLimit = 100,
}: {
  authHeader: string | null;
  historyLimit?: number;
  jobsLimit?: number;
}): Promise<
  | { ok: true; snapshot: XdmIntelligenceSnapshot }
  | { ok: false; error: string }
> {
  const normalizedHistoryLimit = Math.min(
    XDM_HISTORY_LIMIT_MAX,
    Math.max(1, Math.floor(historyLimit))
  );
  const normalizedJobsLimit = Math.min(
    XDM_JOBS_LIMIT_MAX,
    Math.max(1, Math.floor(jobsLimit))
  );

  const [historyRes, jobsRes, eventsRes, statusRes] = await Promise.all([
    fetchBackend<unknown[]>({
      path: "/xdm/history",
      authHeader,
      params: { limit: normalizedHistoryLimit, offset: 0 },
      timeoutMs: 30_000,
    }),
    fetchBackend<unknown[]>({
      path: "/xdm/jobs",
      authHeader,
      params: { limit: normalizedJobsLimit, offset: 0 },
      timeoutMs: 30_000,
    }),
    fetchBackend<Record<string, unknown>>({
      path: "/xdm/dm-events",
      authHeader,
      timeoutMs: 30_000,
    }),
    fetchBackend<Record<string, unknown>>({
      path: "/xdm/status",
      authHeader,
      timeoutMs: 30_000,
    }),
  ]);

  const missingDmAccess =
    (!historyRes.ok && isMissingDmAccessError(historyRes.error)) ||
    (!jobsRes.ok && isMissingDmAccessError(jobsRes.error)) ||
    (!eventsRes.ok && isMissingDmAccessError(eventsRes.error)) ||
    (!statusRes.ok && isMissingDmAccessError(statusRes.error));

  const failed = [historyRes, jobsRes, eventsRes, statusRes].find((result) => {
    if (result.ok) return false;
    return !isMissingDmAccessError(result.error);
  }) as { ok: false; error: string } | undefined;
  if (failed) {
    return { ok: false, error: failed.error };
  }

  const rawEvents =
    eventsRes.ok && Array.isArray(eventsRes.data?.data) ? eventsRes.data.data : [];
  const rawUsers = eventsRes.ok ? toRecord(eventsRes.data?.users) : null;
  const rawAccounts =
    statusRes.ok && Array.isArray(statusRes.data?.accounts)
      ? statusRes.data.accounts
      : [];
  const hasConnectedAccount = rawAccounts.some((account) => {
    const normalized = toRecord(account);
    return normalized?.dm_connected === true;
  });

  return {
    ok: true,
    snapshot: {
      history: (historyRes.ok ? historyRes.data : [])
        .map(normalizeHistoryEntry)
        .filter((entry): entry is XdmHistoryEntry => entry !== null),
      jobs: (jobsRes.ok ? jobsRes.data : [])
        .map(normalizeJob)
        .filter((job): job is XdmJob => job !== null),
      events: rawEvents
        .map(normalizeEvent)
        .filter((event): event is XdmEvent => event !== null),
      users: normalizeUsers(rawUsers),
      myIds: rawAccounts
        .map((account) => toRecord(account))
        .map((account) => toStringOrNull(account?.x_id))
        .filter((value): value is string => Boolean(value)),
      hasDmAccess: !missingDmAccess && hasConnectedAccount,
    },
  };
}
