import {
  isTextUIPart,
  isToolUIPart,
  type UIMessage,
} from "ai";
import { AGENT_DEFAULT_ACTIVE_TOOL_NAMES } from "@/lib/agent/tools";
import type {
  AgentMessageRecord,
  AgentSessionRecord,
  SerializedAgentPart,
} from "./session-types";

type SessionSourcePart = UIMessage["parts"][number];

const VALID_TOOL_NAMES = new Set<string>(AGENT_DEFAULT_ACTIVE_TOOL_NAMES);
const TERMINAL_TOOL_STATES = new Set([
  "output-available",
  "output-error",
  "output-denied",
]);

export interface AgentSessionStore {
  listSessions(): AgentSessionRecord[];
  getSession(id: string): AgentSessionRecord | null;
  createSession(): AgentSessionRecord;
  saveSession(session: AgentSessionRecord): void;
  deleteSession(id: string): void;
}

export function hasPersistableSessionContent(session: AgentSessionRecord): boolean {
  return session.messages.some(
    (message) => Array.isArray(message.parts) && message.parts.length > 0
  );
}

function serializeFallbackMetadata(
  value: unknown
): Record<string, unknown> | undefined {
  if (value == null || typeof value !== "object") return undefined;

  try {
    return JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
  } catch {
    return undefined;
  }
}

function extractToolName(part: SessionSourcePart) {
  return part.type.startsWith("tool-")
    ? part.type.slice(5)
    : (part as { toolName?: string }).toolName;
}

function normalizeToolName(toolName: string | undefined) {
  if (!toolName) return null;

  const trimmedToolName = toolName.trim();
  if (VALID_TOOL_NAMES.has(trimmedToolName)) {
    return trimmedToolName;
  }

  const repairedToolName = trimmedToolName.replace(/<\|.*$/, "").trim();
  return VALID_TOOL_NAMES.has(repairedToolName) ? repairedToolName : null;
}

function isTerminalToolState(state: unknown): state is string {
  return typeof state === "string" && TERMINAL_TOOL_STATES.has(state);
}

function serializeCreatedAt(value: unknown) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? undefined : value.toISOString();
  }

  if (typeof value === "string" || typeof value === "number") {
    const parsedDate = new Date(value);
    return Number.isNaN(parsedDate.getTime())
      ? undefined
      : parsedDate.toISOString();
  }

  return undefined;
}

function serializePart(part: SessionSourcePart): SerializedAgentPart | null {
  if (isTextUIPart(part) && part.text) {
    return { type: "text", text: part.text };
  }

  if (part.type === "step-start") {
    return { type: "step-start" };
  }

  if (isToolUIPart(part)) {
    const toolName = normalizeToolName(extractToolName(part));
    const input = "input" in part ? part.input : undefined;
    const output = "output" in part ? part.output : undefined;

    if (!toolName || !isTerminalToolState(part.state) || typeof input === "undefined") {
      return null;
    }

    if (part.state === "output-available" && typeof output === "undefined") {
      return null;
    }

    const {
      toolCallId,
      title,
      providerExecuted,
      errorText,
      preliminary,
      approval,
      callProviderMetadata,
      resultProviderMetadata,
    } = part as SessionSourcePart & {
      toolCallId?: string;
      title?: string;
      providerExecuted?: boolean;
      errorText?: string;
      preliminary?: boolean;
      approval?: unknown;
      callProviderMetadata?: unknown;
      resultProviderMetadata?: unknown;
    };

    return {
      type: `tool-${toolName}`,
      toolName,
      state: part.state,
      input,
      output,
      metadata: serializeFallbackMetadata({
        toolCallId,
        title,
        providerExecuted,
        errorText,
        preliminary,
        approval,
        callProviderMetadata,
        resultProviderMetadata,
      }),
    };
  }

  return null;
}

export function serializeMessages(
  messages: UIMessage[]
): AgentSessionRecord["messages"] {
  return messages
    .filter(
      (message): message is UIMessage & { role: "user" | "assistant" } =>
        message.role === "user" || message.role === "assistant"
    )
    .map((message) => ({
      id: message.id,
      role: message.role,
      createdAt: serializeCreatedAt(
        (message as { createdAt?: Date | string | number }).createdAt
      ),
      parts: message.parts
        .map(serializePart)
        .filter((part): part is SerializedAgentPart => part !== null),
    }))
    .filter((message) => message.parts.length > 0);
}

export function deserializeMessages<TMessage extends UIMessage = UIMessage>(
  stored: AgentSessionRecord["messages"]
): TMessage[] {
  return stored
    .map((message) => ({
      id: message.id,
      role: message.role,
      createdAt: message.createdAt ? new Date(message.createdAt) : new Date(),
      parts: message.parts
        .map((part) => {
          if (part.type === "text" && "text" in part) {
            return { type: "text" as const, text: part.text };
          }

          if (part.type === "step-start") {
            return { type: "step-start" as const };
          }

          const toolName = normalizeToolName(
            "toolName" in part && part.toolName
              ? part.toolName
              : part.type.startsWith("tool-")
                ? part.type.slice(5)
                : undefined
          );

          if (
            !toolName ||
            !("state" in part) ||
            !isTerminalToolState(part.state) ||
            !("input" in part) ||
            typeof part.input === "undefined"
          ) {
            return null;
          }

          const payload: Record<string, unknown> = {
            type: `tool-${toolName}`,
            toolName,
            state: part.state,
            input: part.input,
            ...(("metadata" in part ? part.metadata : undefined) ?? {}),
          };

          if ("output" in part && typeof part.output !== "undefined") {
            payload.output = part.output;
          }

          return payload;
        })
        .filter((part): part is Exclude<typeof part, null> => part !== null),
    }))
    .filter((message) => message.parts.length > 0) as unknown as TMessage[];
}

export function sanitizeMessages<TMessage extends UIMessage = UIMessage>(
  messages: UIMessage[]
): TMessage[] {
  return deserializeMessages<TMessage>(serializeMessages(messages));
}

export function titleFromMessages(messages: AgentMessageRecord[]): string {
  const firstUserMessage = messages.find((message) => message.role === "user");
  if (!firstUserMessage) return "New Chat";

  const title = firstUserMessage.parts
    .filter((part): part is Extract<SerializedAgentPart, { type: "text" }> => {
      return part.type === "text";
    })
    .map((part) => part.text)
    .join(" ")
    .trim();

  return title ? title.slice(0, 60) : "New Chat";
}
