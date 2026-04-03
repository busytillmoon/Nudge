import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type AgentChatCallOptions,
  buildAgentCall,
  buildAgentPrepareStep,
  resolveForcedAgentToolChoice,
} from "@/lib/agent/dopamyn-agent";

const BASE_OPTIONS: AgentChatCallOptions = {
  authHeader: "Bearer test-token",
  sessionId: "session-1",
  requestId: "request-1",
  userContext: {
    watchlists: [{ short_id: "wl_1", name: "Top targets", items_count: 12 }],
    audiences: [],
  },
  userProfile: {
    companyName: "Dopamyn",
    role: "Founder",
    goals: ["Grow pipeline"],
  },
  userInfo: {
    handle: "dopamyn",
    persona: ["founder"],
  },
  availableOptions: {
    tags: [{ value: "vc", label: "VC" }],
  },
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("dopamynAgent", () => {
  it("[agent-prepare-call-builds-request-scoped-tools] builds tools with the request auth header and uses them to execute protected actions", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: {
          audience: {
            short_id: "aud_1",
            items_count: 2,
          },
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const callConfig = buildAgentCall(BASE_OPTIONS);
    const executeCreateAudience = callConfig.tools.createAudience.execute as unknown as (
      args: {
        name: string;
        type: "static" | "dynamic";
        handles: string[];
      },
      options?: unknown
    ) => Promise<{ success: boolean }>;
    const result = await executeCreateAudience(
      {
        name: "VC targets",
        type: "static",
        handles: ["alice", "bob"],
      },
      undefined
    );

    expect(result.success).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8000/audiences/create",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer test-token",
        }),
      })
    );
  });

  it("[agent-prepare-call-injects-runtime-context-into-instructions] includes the current user profile and account context in the generated instructions", () => {
    const callConfig = buildAgentCall(BASE_OPTIONS);

    expect(callConfig.instructions).toContain("Dopamyn");
    expect(callConfig.instructions).toContain("@dopamyn");
    expect(callConfig.instructions).toContain("Grow pipeline");
  });

  it("[agent-prepare-step-disables-write-tool-follow-up-chains] removes guarded write tools after a successful audience creation step", () => {
    const result = buildAgentPrepareStep({
      steps: [
        {
          stepNumber: 0,
          toolResults: [
            {
              toolName: "createAudience",
              output: { success: true, shortId: "aud_1" },
            },
          ],
        },
      ] as any,
      stepNumber: 1,
      model: {} as any,
      messages: [
        {
          role: "user",
          content: "Save these to a list for me.",
        },
      ] as any,
      experimental_context: BASE_OPTIONS,
    }) as { activeTools?: string[] };

    expect(result?.activeTools).toContain("updateUserProfile");
    expect(result?.activeTools).not.toContain("createAudience");
  });

  it("[agent-prepare-step-forces-smart-follower-dm-drafts] forces the follower DM draft tool when the latest user prompt asks for follower outreach", () => {
    const result = buildAgentPrepareStep({
      steps: [] as any,
      stepNumber: 0,
      model: {} as any,
      messages: [
        {
          role: "user",
          content: "Send DMs to my followers",
        },
      ] as any,
      experimental_context: BASE_OPTIONS,
    }) as {
      toolChoice?: { type: "tool"; toolName: string };
      activeTools?: string[];
    };

    expect(result?.toolChoice).toEqual({
      type: "tool",
      toolName: "prepareSmartFollowerDmDrafts",
    });
    expect(result?.activeTools).toContain("prepareSmartFollowerDmDrafts");
  });

  it("[agent-prepare-step-keeps-dm-draft-flow-across-clarification-turn] keeps the DM draft tool selected when the user is answering targeting follow-ups for an earlier outreach request", () => {
    const result = buildAgentPrepareStep({
      steps: [] as any,
      stepNumber: 0,
      model: {} as any,
      messages: [
        {
          role: "user",
          content: "Find 20 high-intent accounts and draft first DM wave",
        },
        {
          role: "assistant",
          content:
            "Could you let me know the audience type, sector, and any location or follower-count filters so I can pull the right accounts and draft the first DM wave?",
        },
        {
          role: "user",
          content: "1 VCs 2 not specific 3 followers > 2000",
        },
      ] as any,
      experimental_context: BASE_OPTIONS,
    }) as {
      toolChoice?: { type: "tool"; toolName: string };
      activeTools?: string[];
    };

    expect(result?.toolChoice).toEqual({
      type: "tool",
      toolName: "prepareSmartFollowerDmDrafts",
    });
    expect(result?.activeTools).toContain("prepareSmartFollowerDmDrafts");
  });

  it("[agent-prepare-step-keeps-dm-draft-flow-across-split-clarification-turn] keeps the DM draft tool selected when the assistant asks for audience split and campaign clarification before drafting", () => {
    const result = buildAgentPrepareStep({
      steps: [] as any,
      stepNumber: 0,
      model: {} as any,
      messages: [
        {
          role: "user",
          content: "Find 20 high-intent accounts and draft first DM wave",
        },
        {
          role: "assistant",
          content: `Sure thing! Just want to double-check the mix of audiences you're after:

1 KOLs - Do you want 5 KOLs, or 1-person group?
2 not specific - Are you looking for two other types?
3 product invitation - Is this the campaign you'll send to all 20, or a separate set?

Once I know the exact split, I'll pull the accounts and craft the first-wave DM template for you.`,
        },
        {
          role: "user",
          content: "all 20 kols product invitation",
        },
      ] as any,
      experimental_context: BASE_OPTIONS,
    }) as {
      toolChoice?: { type: "tool"; toolName: string };
      activeTools?: string[];
    };

    expect(result?.toolChoice).toEqual({
      type: "tool",
      toolName: "prepareSmartFollowerDmDrafts",
    });
    expect(result?.activeTools).toContain("prepareSmartFollowerDmDrafts");
  });

  it("[agent-prepare-step-dm-draft-workflow-keeps-analysis-and-content-tools] keeps DM analysis and content generation available during DM draft workflows so the model can compose analyze -> generate -> draft steps", () => {
    const result = buildAgentPrepareStep({
      steps: [] as any,
      stepNumber: 0,
      model: {} as any,
      messages: [
        {
          role: "user",
          content:
            "Analyze my DM conversation with @alice, tell me what to reply, and prepare the draft if it looks good.",
        },
      ] as any,
      experimental_context: {
        ...BASE_OPTIONS,
        resolvedIntent: {
          workflow: "dm_draft",
          suggestedTool: "prepareSmartFollowerDmDrafts",
          shouldForceTool: false,
          continueExistingWorkflow: false,
          needsClarification: false,
          confidence: "high",
          reason: "reply flow may need analysis first",
        },
      },
    }) as {
      activeTools?: string[];
    };

    expect(result?.activeTools).toContain("analyzeDmHistory");
    expect(result?.activeTools).toContain("generateContent");
    expect(result?.activeTools).toContain("prepareSmartFollowerDmDrafts");
  });

  it("[agent-forced-tool-choice-keeps-dm-flow-for-investor-followup] resolves the DM draft tool for investor targeting follow-ups before the first model action", () => {
    const result = resolveForcedAgentToolChoice(undefined, [
      {
        role: "user",
        content: "Find 20 high-intent accounts and draft first DM wave",
      },
      {
        role: "assistant",
        content: `Sure thing! "High-intent" can mean different things—are you looking for:

Investors/VCs and founders
Accounts with a high Quality Score
Accounts that actively engage in your niche

Let me know which criteria best fits your goal so I can pull the right 20 accounts and draft a DM wave for you.`,
      },
      {
        role: "user",
        content: "Investors/VCs dont use quality score followers>1k dm them",
      },
    ] as any);

    expect(result).toEqual({
      type: "tool",
      toolName: "prepareSmartFollowerDmDrafts",
    });
  });

  it("[agent-observability-emits-request-and-step-metadata] attaches request, session, and user metadata to telemetry settings", () => {
    const callConfig = buildAgentCall(BASE_OPTIONS);

    expect(callConfig.experimental_telemetry).toEqual(
      expect.objectContaining({
        functionId: "dopamyn-agent-chat",
        metadata: expect.objectContaining({
          requestId: "request-1",
          sessionId: "session-1",
          userHandle: "dopamyn",
        }),
      })
    );
  });
});
