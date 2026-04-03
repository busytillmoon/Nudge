import type { XdmStatus, XdmAccount, DmHistoryEntry, DmJob } from "../types";

// API responses match UI types closely for XDM, so transforms are minimal.
// These exist for consistency with the codebase pattern and future-proofing.

export function transformXdmAccount(data: any): XdmAccount {
  return {
    x_id: String(data.x_id ?? ""),
    x_handle: data.x_handle ?? "",
    dm_connected: data.dm_connected ?? false,
    scopes: data.scopes ?? "",
    daily_sent: data.daily_sent ?? 0,
    daily_limit: data.daily_limit ?? 500,
    daily_remaining: data.daily_remaining ?? 0,
    token_expires_at: data.token_expires_at ?? null,
    needs_reconnect: data.needs_reconnect ?? false,
    status_message: data.status_message ?? null,
  };
}

export function transformXdmStatus(data: any): XdmStatus {
  return {
    dm_connected: data.dm_connected ?? false,
    accounts: (data.accounts ?? []).map(transformXdmAccount),
    total_daily_sent: data.total_daily_sent ?? 0,
    total_daily_limit: data.total_daily_limit ?? 500,
    total_daily_remaining: data.total_daily_remaining ?? 0,
    needs_reconnect: data.needs_reconnect ?? false,
    reconnect_required_accounts: data.reconnect_required_accounts ?? 0,
  };
}

export function transformDmHistoryEntry(item: any): DmHistoryEntry {
  return {
    id: item.id,
    sender_x_id: item.sender_x_id,
    sender_x_handle: item.sender_x_handle,
    recipient_x_handle: item.recipient_x_handle,
    recipient_x_id: item.recipient_x_id,
    dm_conversation_id: item.dm_conversation_id ?? null,
    message_text: item.message_text,
    status: item.status ?? "pending",
    twitter_dm_event_id: item.twitter_dm_event_id ?? null,
    error_message: item.error_message ?? null,
    job_id: item.job_id ?? null,
    source: item.source ?? "manual",
    sent_at: item.sent_at ?? null,
    created_at: item.created_at,
    scheduled_time: item.scheduled_time ?? null,
  };
}

export function transformDmJob(item: any): DmJob {
  return {
    job_id: item.job_id,
    sender_x_id: item.sender_x_id,
    sender_x_handle: item.sender_x_handle,
    watchlist_id: item.watchlist_id ?? null,
    message_text: item.message_text,
    total_recipients: item.total_recipients ?? 0,
    sent_count: item.sent_count ?? 0,
    failed_count: item.failed_count ?? 0,
    status: item.status ?? "pending",
    source: item.source ?? "bulk",
    scheduled_at: item.scheduled_at != null
      ? String(item.scheduled_at).replace(" ", "T") + "Z"
      : null,
    created_at: item.created_at,
    completed_at: item.completed_at ?? null,
  };
}
