import { gateway } from "@ai-sdk/gateway";
import {
  pruneMessages,
  stepCountIs,
  ToolLoopAgent,
  type InferAgentUIMessage,
  type ModelMessage,
  type PrepareStepFunction,
  type StepResult,
  type TelemetrySettings,
} from "ai";
import { z } from "zod";
import {
  buildAgentSystemPrompt,
  type AgentUserInfo,
} from "@/lib/agent/system-prompt";
import {
  AGENT_DEFAULT_ACTIVE_TOOL_NAMES,
  AGENT_GUARDED_WRITE_TOOL_NAMES,
  AGENT_READ_ONLY_TOOL_NAMES,
  createAgentTools,
  type AgentTools,
} from "@/lib/agent/tools";
import type {
  DirectoryAssistantCatalog,
  UserContext,
} from "@/features/agent/shared";
import type { AgentUserProfile } from "@/lib/agent/user-profile";
import {
  agentIntentSchema,
  type ResolvedAgentIntent,
} from "@/lib/agent/intent-router";

const AGENT_MODEL =
  process.env.AGENT_MODEL?.trim() ||
  process.env.AI_MODEL?.trim() ||
  "openai/gpt-oss-20b";

const AGENT_FUNCTION_ID = "dopamyn-agent-chat";
const TELEMETRY_FLAG =
  process.env.AI_SDK_TELEMETRY?.trim() === "1" ||
  process.env.NODE_ENV !== "production";

const catalogOptionSchema = z.object({
  value: z.string(),
  label: z.string(),
});

const userContextSchema = z.object({
  watchlists: z
    .array(
      z.object({
        short_id: z.string(),
        name: z.string(),
        items_count: z.number(),
      })
    )
    .default([]),
  audiences: z
    .array(
      z.object({
        short_id: z.string(),
        name: z.string(),
        type: z.string(),
        items_count: z.number(),
      })
    )
    .default([]),
});

const userProfileSchema = z.object({
  companyName: z.string().optional(),
  companyDescription: z.string().optional(),
  role: z.string().optional(),
  industry: z.string().optional(),
  targetMarket: z.string().optional(),
  goals: z.array(z.string()).optional(),
  notes: z.string().optional(),
});

const userInfoSchema = z.object({
  handle: z.string().nullable().optional(),
  score: z.number().nullable().optional(),
  persona: z.array(z.string()).nullable().optional(),
  narratives: z.array(z.string()).nullable().optional(),
  twitter_profile: z
    .object({
      bio: z.string().nullable().optional(),
      profile_image_url: z.string().nullable().optional(),
      url_in_bio: z.string().nullable().optional(),
      followers_count: z.number().nullable().optional(),
      is_verified: z.boolean().nullable().optional(),
    })
    .nullable()
    .optional(),
  social_links: z.record(z.string(), z.string().nullable()).nullable().optional(),
  token_id: z.string().nullable().optional(),
  token_symbol: z.string().nullable().optional(),
  token_name: z.string().nullable().optional(),
  token_chain: z.string().nullable().optional(),
  token_status: z.string().nullable().optional(),
  team_members: z
    .array(
      z.object({
        name: z.string().nullable().optional(),
        twitter: z.string().nullable().optional(),
        role: z.string().nullable().optional(),
      })
    )
    .nullable()
    .optional(),
  competitors: z
    .array(
      z.object({
        competitor_handle: z.string().nullable().optional(),
        match_score: z.number().nullable().optional(),
      })
    )
    .nullable()
    .optional(),
  engagement_summary: z
    .object({
      followers_count: z.number().nullable().optional(),
      smart_followers_count: z.number().nullable().optional(),
      posting_frequency_7d: z.number().nullable().optional(),
      engagement_ratio_7d: z.number().nullable().optional(),
      average_views_7d: z.number().nullable().optional(),
    })
    .nullable()
    .optional(),
});

export const agentChatCallOptionsSchema = z.object({
  authHeader: z.string().nullable(),
  sessionId: z.string().nullable(),
  userContext: userContextSchema,
  userProfile: userProfileSchema.default({}),
  userInfo: userInfoSchema.default({}),
  availableOptions: z
    .record(z.string(), z.array(catalogOptionSchema))
    .default({}),
  resolvedIntent: agentIntentSchema.nullable().optional(),
  requestId: z.string(),
});

export type AgentChatCallOptions = z.infer<typeof agentChatCallOptionsSchema>;

const defaultAgentTools = createAgentTools(null, {});

function getTextFromMessageContent(content: ModelMessage["content"]): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";

  return content
    .map((part) => {
      if (typeof part === "string") return part;
      if (part && typeof part === "object" && "type" in part) {
        if (part.type === "text" && "text" in part) {
          return typeof part.text === "string" ? part.text : "";
        }
      }
      return "";
    })
    .join(" ")
    .trim();
}

function getLastUserText(messages: ModelMessage[]) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message.role === "user") {
      return getTextFromMessageContent(message.content);
    }
  }

  return "";
}

function getLastUserMessageIndex(messages: ModelMessage[]) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index]?.role === "user") {
      return index;
    }
  }

  return -1;
}

export function isExplicitAudienceIntent(input: string) {
  return /(?:save|create|build|make|turn|add).*(?:audience|list|watchlist)|(?:audience|list|watchlist).*(?:save|create|build|make)/i.test(
    input
  );
}

export function shouldForceFollowerDmDrafts(input: string) {
  const normalized = input.toLowerCase();
  if (!normalized) return false;

  const mentionsTargetAudience =
    /\bfollowers?\b/.test(normalized) ||
    /\bkols?\b/.test(normalized) ||
    /\bvcs?\b/.test(normalized) ||
    /\btraders?\b/.test(normalized) ||
    /\b(founders|creators|accounts|people|users)\b/.test(normalized) ||
    /\b(audience|watchlist|list)\b/.test(normalized) ||
    /(^|\s)@[a-z0-9_]{1,15}\b/i.test(normalized) ||
    normalized.includes("smart follower") ||
    normalized.includes("smart followers");
  const mentionsDmIntent =
    /\b(dm|dms|direct message|direct messages|message|messages|send|sending|reach out|outreach)\b/.test(
      normalized
    );

  return mentionsTargetAudience && mentionsDmIntent;
}

function looksLikeAudienceTargetingClarification(input: string) {
  const normalized = input.toLowerCase();
  if (!normalized) return false;

  return (
    /\b(vcs?|investors?|kols?|traders?|founders?|creators?|accounts|people|users|followers?|audience|sector|token|location|region)\b/.test(
      normalized
    ) ||
    /followers?\s*(?:>=|<=|>|<|=)\s*\d+/.test(normalized) ||
    /\bnot specific\b/.test(normalized)
  );
}

function isAudienceClarificationPrompt(input: string) {
  const normalized = input.toLowerCase();
  if (!normalized) return false;

  const asksForTargetingDetails =
    /\b(audience|audiences|sector|token|location|follower(?:-count)?|followers?|tags?|quality score|split|campaign|goal)\b/.test(
      normalized
    ) &&
    (normalized.includes("?") ||
      normalized.includes("double-check") ||
      normalized.includes("could you let me know") ||
      normalized.includes("once i know") ||
      normalized.includes("once i have those details"));

  const referencesOutreachTask =
    /\b(dm|dms|direct message|outreach|accounts|template|invite|invitation|product invitation)\b/.test(
      normalized
    );

  return asksForTargetingDetails && referencesOutreachTask;
}

function shouldContinueDmDraftFlow(messages: ModelMessage[]) {
  const lastUserIndex = getLastUserMessageIndex(messages);
  if (lastUserIndex < 0) return false;

  const lastUserText = getTextFromMessageContent(messages[lastUserIndex].content);
  if (shouldForceFollowerDmDrafts(lastUserText)) {
    return true;
  }

  if (!looksLikeAudienceTargetingClarification(lastUserText)) {
    return false;
  }

  let sawClarifyingAssistantPrompt = false;

  for (let index = lastUserIndex - 1; index >= 0; index -= 1) {
    const message = messages[index];
    const text = getTextFromMessageContent(message.content);

    if (message.role === "assistant" && isAudienceClarificationPrompt(text)) {
      sawClarifyingAssistantPrompt = true;
      continue;
    }

    if (message.role === "user" && shouldForceFollowerDmDrafts(text)) {
      return sawClarifyingAssistantPrompt;
    }

    if (message.role === "user" && text.trim()) {
      break;
    }
  }

  return false;
}

type ForceableAgentToolName = Exclude<ResolvedAgentIntent["suggestedTool"], "none">;

type ForcedAgentToolChoice = {
  type: "tool";
  toolName: ForceableAgentToolName;
};

function resolveForcedToolChoiceFromIntent(
  resolvedIntent: ResolvedAgentIntent | null | undefined
): ForcedAgentToolChoice | undefined {
  if (
    resolvedIntent?.shouldForceTool &&
    resolvedIntent.suggestedTool !== "none"
  ) {
    return {
      type: "tool",
      toolName: resolvedIntent.suggestedTool,
    };
  }

  return undefined;
}

export function resolveForcedAgentToolChoice(
  resolvedIntent?: ResolvedAgentIntent | null,
  messages?: ModelMessage[],
  prompt?: string
): ForcedAgentToolChoice | undefined {
  const fromIntent = resolveForcedToolChoiceFromIntent(resolvedIntent);
  if (fromIntent) {
    return fromIntent;
  }

  if (messages && shouldContinueDmDraftFlow(messages)) {
    return {
      type: "tool",
      toolName: "prepareSmartFollowerDmDrafts",
    };
  }

  if (prompt && shouldForceFollowerDmDrafts(prompt)) {
    return {
      type: "tool",
      toolName: "prepareSmartFollowerDmDrafts",
    };
  }

  return undefined;
}

/** Returns true if the given toolName already appears as a tool-call in the message history.
 *  Used to prevent forcedToolChoice from re-firing on auto-retry requests after tool results.
 *  Each HTTP request starts with steps=[], so without this guard the forced choice re-fires
 *  on every client auto-retry causing an infinite loop. */
function hasSuggestedToolResultInMessages(
  messages: ModelMessage[],
  toolName: string,
): boolean {
  return messages.some((m) => {
    if (m.role !== "assistant") return false;
    const content = m.content;
    if (!Array.isArray(content)) return false;
    return content.some(
      (p: unknown) =>
        typeof p === "object" &&
        p !== null &&
        (p as { type?: string; toolName?: string }).type === "tool-call" &&
        (p as { type?: string; toolName?: string }).toolName === toolName,
    );
  });
}

function hasSuccessfulGuardedWriteStep(steps: StepResult<AgentTools>[]) {
  return steps.some((step) =>
    step.toolResults.some(
      (result) =>
        AGENT_GUARDED_WRITE_TOOL_NAMES.includes(
          result.toolName as (typeof AGENT_GUARDED_WRITE_TOOL_NAMES)[number]
        ) &&
        (((result.output as { success?: boolean } | undefined)?.success ?? true) !==
          false)
    )
  );
}

function buildTelemetrySettings(
  options: AgentChatCallOptions
): TelemetrySettings {
  return {
    isEnabled: TELEMETRY_FLAG,
    functionId: AGENT_FUNCTION_ID,
    metadata: {
      requestId: options.requestId,
      sessionId: options.sessionId ?? "none",
      userHandle: options.userInfo.handle ?? "unknown",
      environment: process.env.NODE_ENV ?? "unknown",
      startedAtMs: Date.now(),
    },
  };
}

function pickToolNames(step: StepResult<AgentTools>) {
  return step.toolCalls.map((toolCall) => toolCall.toolName);
}

function logStep(step: StepResult<AgentTools>) {
  console.info("[dopamyn-agent][step]", {
    finishReason: step.finishReason,
    toolCalls: pickToolNames(step),
    usage: step.usage,
  });
}

function logFinish(event: StepResult<AgentTools> & { steps: StepResult<AgentTools>[] }) {
  console.info("[dopamyn-agent][finish]", {
    finishReason: event.finishReason,
    stepCount: event.steps.length,
    toolCalls: event.steps.flatMap(pickToolNames),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    usage: "totalUsage" in event ? (event as any).totalUsage : event.usage,
  });
}

export function buildAgentCall(options: AgentChatCallOptions) {
  return {
    instructions: buildAgentSystemPrompt(
      options.userContext as UserContext,
      options.userProfile as AgentUserProfile,
      options.availableOptions as DirectoryAssistantCatalog,
      options.userInfo as AgentUserInfo
    ),
    tools: createAgentTools(
      options.authHeader,
      options.availableOptions as DirectoryAssistantCatalog
    ),
    experimental_context: options,
    experimental_telemetry: buildTelemetrySettings(options),
  };
}

export const buildAgentPrepareStep: PrepareStepFunction<AgentTools> = ({
  steps,
  messages,
  experimental_context,
}) => {
  const options = experimental_context as AgentChatCallOptions | undefined;
  const lastUserText = getLastUserText(messages);
  const createAudienceAllowed = isExplicitAudienceIntent(lastUserText);
  const resolvedIntent = options?.resolvedIntent;

  // Compute the candidate forced choice (only on the first step of each HTTP request)
  const pendingForcedChoice =
    steps.length === 0
      ? resolveForcedAgentToolChoice(resolvedIntent, messages)
      : undefined;

  // Guard: if the suggested tool already appears in the message history as a completed
  // tool-call, skip forcing it. This prevents the infinite loop where each HTTP request
  // (steps=[] on every request) re-forces the same tool after the client auto-retries.
  const toolAlreadyInHistory =
    pendingForcedChoice != null
      ? hasSuggestedToolResultInMessages(messages, pendingForcedChoice.toolName)
      : null;

  const forcedToolChoice =
    pendingForcedChoice && !toolAlreadyInHistory
      ? pendingForcedChoice
      : undefined;

  const writeToolAlreadyExecuted = hasSuccessfulGuardedWriteStep(steps);
  const activeTools = writeToolAlreadyExecuted
    ? [...AGENT_READ_ONLY_TOOL_NAMES, "updateUserProfile"]
    : resolvedIntent?.workflow === "dm_draft"
      ? ([...AGENT_READ_ONLY_TOOL_NAMES, "updateUserProfile"] as const)
      : createAudienceAllowed
        ? [...AGENT_DEFAULT_ACTIVE_TOOL_NAMES]
        : [...AGENT_READ_ONLY_TOOL_NAMES, "updateUserProfile"];

  const nextSettings: {
    activeTools: Array<keyof AgentTools>;
    messages?: ModelMessage[];
    toolChoice?: {
      type: "tool";
      toolName: ForceableAgentToolName;
    };
  } = {
    activeTools: activeTools as Array<keyof AgentTools>,
  };

  if (forcedToolChoice) {
    nextSettings.toolChoice = forcedToolChoice;
  }

  if (messages.length > 40) {
    nextSettings.messages = pruneMessages({
      messages,
      reasoning: "before-last-message",
      toolCalls: "before-last-20-messages",
      emptyMessages: "remove",
    });
  }

  return nextSettings;
};

export const dopamynAgent = new ToolLoopAgent<
  AgentChatCallOptions,
  AgentTools
>({
  id: AGENT_FUNCTION_ID,
  model: gateway(AGENT_MODEL) as any,
  tools: defaultAgentTools,
  stopWhen: stepCountIs(8),
  callOptionsSchema: agentChatCallOptionsSchema,
  prepareCall: async ({ options, messages, prompt, model }) => ({
    ...buildAgentCall(options),
    model,
    // toolChoice is NOT set here — buildAgentPrepareStep (prepareStep) is the sole authority.
    // Setting it here causes the infinite loop: prepareCall runs on EVERY HTTP request with
    // shouldForceTool=true from the re-sent resolvedIntent, overriding the history-guard check
    // in buildAgentPrepareStep that prevents re-forcing a tool that was already called.
    ...(messages ? { messages } : { prompt }),
  }),
  prepareStep: buildAgentPrepareStep,
  onStepFinish: logStep,
  onFinish: logFinish,
});

export type DopamynAgentUIMessage = InferAgentUIMessage<typeof dopamynAgent>;
