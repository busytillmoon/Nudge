// UI-facing types for XDM feature

export type DmJobStatus = "pending" | "in_progress" | "completed" | "failed";
export type DmMessageStatus = "pending" | "sent" | "failed";
export type DmSource = "manual" | "bulk" | "bulk_list" | "workflow" | "auto_reply";

export interface XdmAccount {
  x_id: string;
  x_handle: string;
  dm_connected: boolean;
  scopes: string;
  daily_sent: number;
  daily_limit: number;
  daily_remaining: number;
  token_expires_at?: string | null;
  needs_reconnect: boolean;
  status_message?: string | null;
}

export interface XdmStatus {
  dm_connected: boolean;
  accounts: XdmAccount[];
  total_daily_sent: number;
  total_daily_limit: number;
  total_daily_remaining: number;
  needs_reconnect: boolean;
  reconnect_required_accounts: number;
}

export interface DmHistoryEntry {
  id: string;
  sender_x_id: string;
  sender_x_handle: string;
  recipient_x_handle: string;
  recipient_x_id: string;
  dm_conversation_id: string | null;
  message_text: string;
  status: DmMessageStatus;
  twitter_dm_event_id: string | null;
  error_message: string | null;
  job_id: string | null;
  source: DmSource;
  sent_at: string | null;
  created_at: string;
  scheduled_time: string | null;
}

export interface RateLimitStatus {
  sender_x_id: string;
  current_window: {
    limit: number;
    remaining: number;
    resets_at: string | null;
  };
  last_api_update: string | null;
  queued_messages: number;
  estimated_completion: string | null;
}

export interface DmJob {
  job_id: string;
  sender_x_id: string;
  sender_x_handle: string;
  watchlist_id: string | null;
  message_text: string;
  total_recipients: number;
  sent_count: number;
  failed_count: number;
  status: DmJobStatus;
  source: string;
  scheduled_at: string | null;
  created_at: string;
  completed_at: string | null;
}
