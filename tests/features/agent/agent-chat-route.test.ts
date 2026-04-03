import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createAgentUIStreamResponse: vi.fn(),
  parse: vi.fn(),
  resolveAgentIntent: vi.fn(),
  agent: { id: "dopamyn-agent-chat" },
}));

vi.mock("ai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("ai")>();

  return {
    ...actual,
    createAgentUIStreamResponse: mocks.createAgentUIStreamResponse,
  };
});

vi.mock("@/lib/agent/dopamyn-agent", () => ({
  dopamynAgent: mocks.agent,
  agentChatCallOptionsSchema: {
    parse: mocks.parse,
  },
}));

vi.mock("@/lib/agent/intent-router", () => ({
  resolveAgentIntent: mocks.resolveAgentIntent,
}));

describe("agent chat route", () => {
  beforeEach(() => {
    vi.resetModules();
    mocks.createAgentUIStreamResponse.mockResolvedValue(new Response("ok"));
    mocks.parse.mockImplementation((value) => value);
    mocks.resolveAgentIntent.mockResolvedValue({
      workflow: "general",
      suggestedTool: "none",
      shouldForceTool: false,
      continueExistingWorkflow: false,
      needsClarification: false,
      confidence: "low",
      reason: "No specific tool forced.",
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("[agent-route-streams-tool-loop-agent-ui-messages] forwards ui messages and request-scoped options into createAgentUIStreamResponse", async () => {
    const { POST } = await import("@/app/api/agent/chat/route");
    const request = new Request("http://localhost/api/agent/chat", {
      method: "POST",
      headers: {
        authorization: "Bearer test-token",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        messages: [
          {
            id: "user-1",
            role: "user",
            parts: [{ type: "text", text: "hello" }],
          },
        ],
        sessionId: "session-1",
        userContext: { watchlists: [], audiences: [] },
        userProfile: { companyName: "Dopamyn" },
        userInfo: { handle: "dopamyn" },
        availableOptions: {},
      }),
    });

    const response = await POST(request);

    expect(response).toBeInstanceOf(Response);
    expect(mocks.parse).toHaveBeenCalledWith(
      expect.objectContaining({
        authHeader: "Bearer test-token",
        sessionId: "session-1",
        requestId: expect.any(String),
      })
    );

    const streamArgs = mocks.createAgentUIStreamResponse.mock.calls[0]?.[0];

    expect(streamArgs?.agent).toBe(mocks.agent);
    expect(streamArgs?.options?.authHeader).toBe("Bearer test-token");
    expect(streamArgs?.options?.sessionId).toBe("session-1");
    expect(streamArgs?.uiMessages?.[0]?.role).toBe("user");
    expect(streamArgs?.uiMessages?.[0]?.parts).toEqual([
      { type: "text", text: "hello" },
    ]);
  });

  it("[agent-chat-route-smart-follower-tool-choice] resolves structured DM intent before streaming when the user asks for outreach to a filtered audience", async () => {
    mocks.resolveAgentIntent.mockResolvedValue({
      workflow: "dm_draft",
      suggestedTool: "prepareSmartFollowerDmDrafts",
      shouldForceTool: true,
      continueExistingWorkflow: true,
      needsClarification: false,
      confidence: "high",
      reason: "The user wants to find investors and DM them.",
    });

    const { POST } = await import("@/app/api/agent/chat/route");
    const request = new Request("http://localhost/api/agent/chat", {
      method: "POST",
      headers: {
        authorization: "Bearer test-token",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        messages: [
          {
            id: "user-1",
            role: "user",
            parts: [
              { type: "text", text: "Investors/VCs dont use quality score followers>1k dm them" },
            ],
          },
        ],
        sessionId: "session-1",
        userContext: { watchlists: [], audiences: [] },
        userProfile: {},
        userInfo: {},
        availableOptions: {},
      }),
    });

    const response = await POST(request);

    expect(response.status).toBe(200);
    expect(mocks.resolveAgentIntent).toHaveBeenCalledWith(
      expect.objectContaining({
        messages: [
          expect.objectContaining({
            role: "user",
            parts: [{ type: "text", text: "Investors/VCs dont use quality score followers>1k dm them" }],
          }),
        ],
      })
    );
  });

  it("[agent-chat-route-saved-list-tool-choice] forces the DM draft tool when the latest user prompt asks to message a saved list with an explicit count", async () => {
    mocks.resolveAgentIntent.mockResolvedValue({
      workflow: "dm_draft",
      suggestedTool: "prepareSmartFollowerDmDrafts",
      shouldForceTool: true,
      continueExistingWorkflow: false,
      needsClarification: false,
      confidence: "high",
      reason: "The user wants to DM a saved list with an explicit count.",
    });

    const { POST } = await import("@/app/api/agent/chat/route");
    const request = new Request("http://localhost/api/agent/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer test-token",
      },
      body: JSON.stringify({
        messages: [
          {
            id: "user-1",
            role: "user",
            parts: [
              { type: "text", text: "DM 20 people from my saved list named New3 list" },
            ],
          },
        ],
        sessionId: "session-1",
        userContext: { watchlists: [], audiences: [] },
        userProfile: {},
        userInfo: {},
        availableOptions: {},
      }),
    });

    const response = await POST(request);

    expect(response.status).toBe(200);
    expect(mocks.parse).toHaveBeenCalledWith(
      expect.objectContaining({
        resolvedIntent: expect.objectContaining({
          workflow: "dm_draft",
          suggestedTool: "prepareSmartFollowerDmDrafts",
          shouldForceTool: true,
        }),
      })
    );
  });

  it("[agent-route-strips-unknown-tool-parts-before-streaming] drops malformed tool parts from stored history before passing messages to the agent", async () => {
    const { POST } = await import("@/app/api/agent/chat/route");
    const request = new Request("http://localhost/api/agent/chat", {
      method: "POST",
      headers: {
        authorization: "Bearer test-token",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        messages: [
          {
            id: "assistant-1",
            role: "assistant",
            parts: [
              { type: "text", text: "I found a list for you." },
              {
                type: "tool-createAudience<|channel|>commentary",
                toolCallId: "tool-1",
                state: "input-available",
              },
            ],
          },
        ],
        sessionId: "session-1",
        userContext: { watchlists: [], audiences: [] },
        userProfile: {},
        userInfo: {},
        availableOptions: {},
      }),
    });

    await POST(request);

    const streamArgs = mocks.createAgentUIStreamResponse.mock.calls[0]?.[0];

    expect(streamArgs?.uiMessages?.[0]?.role).toBe("assistant");
    expect(streamArgs?.uiMessages?.[0]?.parts).toEqual([
      { type: "text", text: "I found a list for you." },
    ]);
  });

  it("[agent-chat-route-stream-error-shape] returns transport-readable errorText when stream setup fails before streaming starts", async () => {
    const { POST } = await import("@/app/api/agent/chat/route");
    mocks.createAgentUIStreamResponse.mockRejectedValue(new Error("stream setup failed"));

    const request = new Request("http://localhost/api/agent/chat", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        messages: [],
      }),
    });

    const response = await POST(request);

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual(
      expect.objectContaining({
        errorText: "stream setup failed",
      })
    );
  });
});
