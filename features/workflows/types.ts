import type { BuilderGraph } from "./builder/core/types";

export type WorkflowType = "mass_dm" | "reply_guy";
export type WorkflowMode = "manual" | "semi_auto" | "full_auto";
export type WorkflowStatus = "active" | "paused" | "archived";
export type WorkflowAudienceSourceKind = "saved_list" | "manual_handles";

export type WorkflowConfig = {
  audience_source_kind?: WorkflowAudienceSourceKind;
  manual_handles?: string[];
  message_template?: string;
  sender_x_id?: number | string;
  builder?: BuilderGraph;
} & Record<string, unknown>;

export type Workflow = {
  id: string;
  owner_x_handle: string;
  name: string;
  workflow_type: WorkflowType;
  audience_id?: string | null;
  execution_mode: WorkflowMode;
  status: WorkflowStatus;
  global_daily_cap: number;
  workflow_daily_cap: number;
  auto_reply_enabled: boolean;
  confidence_threshold: number;
  policy?: Record<string, unknown>;
  config?: WorkflowConfig;
  created_at?: string | null;
  updated_at?: string | null;
};

export type WorkflowRun = {
  id: string;
  workflow_id: string;
  triggered_by: string;
  status: "pending" | "in_progress" | "completed" | "failed";
  started_at?: string | null;
  completed_at?: string | null;
  error_message?: string | null;
  stats?: Record<string, unknown>;
  created_at?: string | null;
};

export type ReplyWorkflowCandidate = {
  id: string;
  workflow_id: string;
  run_id?: string | null;
  owner_x_handle: string;
  target_author_handle?: string | null;
  target_tweet_id?: string | null;
  target_tweet_text?: string | null;
  proposed_reply_text?: string | null;
  readiness_score: number;
  status:
    | "new"
    | "suggested"
    | "alerted"
    | "sent"
    | "skipped"
    | "failed"
    | "expired";
  decision_source?: string | null;
  error_message?: string | null;
  sent_tweet_id?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};
