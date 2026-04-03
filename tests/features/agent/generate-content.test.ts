import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createGenerateContentTool } from "@/lib/agent/tools/generate-content";

describe("generateContent tool", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("[agent-generate-content-dm-template-defaults-to-single-draft] defaults DM template generation to one strong draft unless the user explicitly asks for alternatives", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: vi.fn().mockResolvedValue({
        data: {
          result: {
            text: "Thanks for sharing this. I took a look and would love to hear what kind of support would be most helpful from my side.",
          },
        },
      }),
    } as unknown as Response);

    const tool = createGenerateContentTool(
      "Bearer test-token"
    ) as unknown as {
      execute: (input: {
        contentType: "dm_template";
        topic: string;
        context?: string;
      }) => Promise<{
        success: boolean;
        generatedContent?: string;
        topic?: string;
      }>;
    };

    const result = await tool.execute({
      contentType: "dm_template",
      topic: "Reply to a founder who sent their campaign link and asked for support",
      context:
        "Existing synced DM thread. Latest inbound message shares a campaign link and asks for support.",
    });

    expect(result.success).toBe(true);
    expect(result.generatedContent).toContain("Thanks for sharing this");

    const request = fetchMock.mock.calls[0];
    const body = JSON.parse(String(request[1]?.body ?? "{}"));
    const prompt = String(body.contents[0]?.parts?.[0]?.text ?? "");

    expect(prompt).toContain("Generate one strong DM draft.");
    expect(prompt).toContain(
      "Return exactly one final draft. Do not label multiple options."
    );
    expect(prompt).toContain("prefer {{first_name}} first");
    expect(prompt).not.toContain("Label them Option 1");
  });

  it("[agent-generate-content-infers-topic-from-context] accepts rich context without a separate topic and synthesizes a usable topic internally", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: vi.fn().mockResolvedValue({
        data: {
          result: {
            text: "Appreciate you sending this over. I reviewed the campaign and can help by sharing it with a few relevant people if that would be useful.",
          },
        },
      }),
    } as unknown as Response);

    const tool = createGenerateContentTool(
      "Bearer test-token"
    ) as unknown as {
      execute: (input: {
        contentType: "dm_template";
        context: string;
      }) => Promise<{
        success: boolean;
        generatedContent?: string;
        topic?: string;
      }>;
    };

    const result = await tool.execute({
      contentType: "dm_template",
      context:
        "Existing conversation with @alice. Latest inbound message says: 'Hey! We are reaching out from the campaign community. Campaign link: http://localhost:3000/studio/campaigns/123'. User wants one reply draft.",
    });

    expect(result.success).toBe(true);
    expect(result.topic).toBe("Write a DM reply or DM draft based on the provided context.");
    expect(result.generatedContent).toContain("Appreciate you sending this over");
  });

  it("[agent-generate-content-requires-topic-or-context] returns a clear validation-style error when neither topic nor context is provided", async () => {
    const tool = createGenerateContentTool(
      "Bearer test-token"
    ) as unknown as {
      execute: (input: {
        contentType: "general";
      }) => Promise<{
        success: boolean;
        error?: string;
      }>;
    };

    const result = await tool.execute({
      contentType: "general",
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe(
      "Provide either a topic or enough context to generate the requested content."
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
