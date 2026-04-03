// features/agent/components/agent-chat-types.ts
import type { DopamynAgentUIMessage } from "@/lib/agent/dopamyn-agent";

export type AgentMessagePart = DopamynAgentUIMessage["parts"][number];

export type SuggestionTab =
  | "Recommended"
  | "Profile DNA"
  | "Research"
  | "Audience"
  | "Creators"
  | "Campaigns"
  | "Outreach";

export type TaggedSuggestion = {
  text: string;
  tab: SuggestionTab;
};

export type AssistantRenderablePart =
  | { kind: "text"; key: string; text: string }
  | { kind: "part"; key: string; part: AgentMessagePart };
