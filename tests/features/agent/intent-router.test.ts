import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  generateObject: vi.fn(),
  gateway: vi.fn((model: string) => ({ model })),
}));

vi.mock("ai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("ai")>();

  return {
    ...actual,
    generateObject: mocks.generateObject,
  };
});

vi.mock("@ai-sdk/gateway", () => ({
  gateway: mocks.gateway,
}));

describe("agent intent router", () => {
  beforeEach(() => {
    vi.resetModules();
    mocks.generateObject.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("[agent-intent-router-resolves-dm-draft-workflow] resolves outreach requests that combine account discovery with DM drafting into the DM draft workflow", async () => {
    mocks.generateObject.mockResolvedValue({
      object: {
        workflow: "dm_draft",
        suggestedTool: "prepareSmartFollowerDmDrafts",
        shouldForceTool: true,
        continueExistingWorkflow: true,
        needsClarification: false,
        confidence: "high",
        reason: "The user wants to find investor accounts and DM them.",
      },
    });

    const { resolveAgentIntent } = await import("@/lib/agent/intent-router");
    const result = await resolveAgentIntent({
      messages: [
        {
          role: "user",
          content: "Find 20 high-intent accounts and draft first DM wave",
        },
        {
          role: "assistant",
          content:
            "Let me know which criteria best fits your goal so I can pull the right 20 accounts and draft a DM wave for you.",
        },
        {
          role: "user",
          content: "Investors/VCs dont use quality score followers>1k dm them",
        },
      ] as any,
    });

    expect(result).toEqual(
      expect.objectContaining({
        workflow: "dm_draft",
        suggestedTool: "prepareSmartFollowerDmDrafts",
        shouldForceTool: true,
      })
    );
  });

  it("[agent-intent-router-fallback-preserves-dm-draft] falls back to DM draft routing when structured intent generation fails for an outreach request", async () => {
    mocks.generateObject.mockRejectedValue(new Error("intent generation failed"));

    const { resolveAgentIntent } = await import("@/lib/agent/intent-router");
    const result = await resolveAgentIntent({
      messages: [
        {
          role: "user",
          content: "Investors/VCs dont use quality score followers>1k dm them",
        },
      ] as any,
    });

    expect(result).toEqual(
      expect.objectContaining({
        workflow: "dm_draft",
        suggestedTool: "prepareSmartFollowerDmDrafts",
        shouldForceTool: true,
      })
    );
  });

  it("[agent-intent-router-fallback-routes-dm-analysis] falls back to DM analysis routing when the user asks about scheduled DMs and replies", async () => {
    mocks.generateObject.mockRejectedValue(new Error("intent generation failed"));

    const { resolveAgentIntent } = await import("@/lib/agent/intent-router");
    const result = await resolveAgentIntent({
      messages: [
        {
          role: "user",
          content: "What DMs are scheduled today and who replied to my last campaign?",
        },
      ] as any,
    });

    expect(result).toEqual(
      expect.objectContaining({
        workflow: "analysis",
        suggestedTool: "analyzeDmHistory",
        shouldForceTool: true,
      })
    );
  });

  it("[agent-intent-router-fallback-routes-top-tweet-analysis] falls back to top-tweet analysis routing when the user asks for account context for replies or DMs", async () => {
    mocks.generateObject.mockRejectedValue(new Error("intent generation failed"));

    const { resolveAgentIntent } = await import("@/lib/agent/intent-router");
    const result = await resolveAgentIntent({
      messages: [
        {
          role: "user",
          content: "Analyze @seedstrat's top tweets so I know what to reply about and how to DM them.",
        },
      ] as any,
    });

    expect(result).toEqual(
      expect.objectContaining({
        workflow: "analysis",
        suggestedTool: "analyzeTweets",
        shouldForceTool: true,
      })
    );
  });
});
