export type SerializedAgentPart =
  | { type: "text"; text: string }
  | {
      type: string;
      toolName?: string;
      state?: string;
      input?: unknown;
      output?: unknown;
      metadata?: Record<string, unknown>;
    };

export interface AgentMessageRecord {
  id: string;
  role: "user" | "assistant";
  createdAt?: string;
  parts: SerializedAgentPart[];
}

export interface AgentSessionRecord {
  id: string;
  title: string;
  messages: AgentMessageRecord[];
  createdAt: number;
  updatedAt: number;
}
