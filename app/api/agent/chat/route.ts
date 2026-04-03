import { createAgentUIStreamResponse, type UIMessage } from "ai";
import {
  agentChatCallOptionsSchema,
  dopamynAgent,
  type AgentChatCallOptions,
} from "@/lib/agent/dopamyn-agent";
import { sanitizeMessages } from "@/lib/agent/session-store";
import { resolveAgentIntent } from "@/lib/agent/intent-router";
import type {
  DirectoryAssistantCatalog,
  UserContext,
} from "@/features/agent/shared";
import type { AgentUserProfile } from "@/lib/agent/user-profile";
import type { AgentUserInfo } from "@/lib/agent/system-prompt";

export const maxDuration = 60;

type AgentChatRequestBody = {
  messages?: UIMessage[];
  sessionId?: string | null;
  userContext?: UserContext;
  userProfile?: AgentUserProfile;
  userInfo?: AgentUserInfo;
  availableOptions?: DirectoryAssistantCatalog;
};

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();

  try {
    const body = (await request.json()) as AgentChatRequestBody;
    const sanitizedMessages = sanitizeMessages(body.messages ?? []);
    const resolvedIntent = await resolveAgentIntent({
      messages: sanitizedMessages,
    });
    const options: AgentChatCallOptions = agentChatCallOptionsSchema.parse({
      authHeader: request.headers.get("authorization"),
      sessionId: body.sessionId ?? null,
      userContext: body.userContext ?? {
        watchlists: [],
        audiences: [],
      },
      userProfile: body.userProfile ?? {},
      userInfo: body.userInfo ?? {},
      availableOptions: body.availableOptions ?? {},
      resolvedIntent,
      requestId,
    });

    return await createAgentUIStreamResponse({
      agent: dopamynAgent,
      uiMessages: sanitizedMessages,
      options,
      abortSignal: request.signal,
    });
  } catch (error) {
    console.error("[agent/chat][error]", { requestId, error });

    return new Response(
      JSON.stringify({
        error: "Failed to process chat request",
        errorText:
          error instanceof Error ? error.message : "Failed to process chat request",
        details: error instanceof Error ? error.message : String(error),
        requestId,
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
