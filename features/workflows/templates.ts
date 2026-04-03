import type { WorkflowAudienceSourceKind, WorkflowMode, WorkflowType } from "./types";

export type WorkflowTemplate = {
  id: string;
  name: string;
  workflow_type: WorkflowType;
  description: string;
  summary: string;
  execution_mode: WorkflowMode;
  global_daily_cap: number;
  workflow_daily_cap: number;
  confidence_threshold: number;
  auto_reply_enabled: boolean;
  audience_source_kind: WorkflowAudienceSourceKind;
  message_template: string;
  manual_handles: string[];
  run_candidates_example?: string;
};

export const WORKFLOW_TEMPLATES: WorkflowTemplate[] = [
  {
    id: "mass-dm-prospecting",
    name: "Mass DM Prospecting",
    workflow_type: "mass_dm",
    description: "Personalized outbound DMs to curated prospects with controlled daily caps.",
    summary: "Audience list + message template + human-reviewed sends.",
    execution_mode: "semi_auto",
    global_daily_cap: 50,
    workflow_daily_cap: 30,
    confidence_threshold: 0.78,
    auto_reply_enabled: false,
    audience_source_kind: "saved_list",
    message_template:
      "Hey {{name}}, loved your recent updates on {{topic}}. Open to a quick exchange this week?",
    manual_handles: [],
  },
  {
    id: "reply-guy-assistant",
    name: "Reply Guy Assistant",
    workflow_type: "reply_guy",
    description:
      "Monitor selected accounts and prepare contextual replies with Telegram one-tap approval.",
    summary: "Fresh inbound tweets + scored suggestions + human-in-the-loop send.",
    execution_mode: "semi_auto",
    global_daily_cap: 50,
    workflow_daily_cap: 30,
    confidence_threshold: 0.78,
    auto_reply_enabled: false,
    audience_source_kind: "saved_list",
    message_template: "Keep replies concise, specific, and helpful. Avoid hype and generic praise.",
    manual_handles: [],
    run_candidates_example:
      '[{"target_author_handle":"example","target_tweet_id":"1234567890","target_tweet_text":"Launching next week"}]',
  },
];

export function getWorkflowTemplate(templateId?: string | null): WorkflowTemplate | undefined {
  if (!templateId) return undefined;
  return WORKFLOW_TEMPLATES.find((template) => template.id === templateId);
}
