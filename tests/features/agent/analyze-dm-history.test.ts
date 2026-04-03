import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAnalyzeDmHistoryTool } from "@/lib/agent/tools/analyze-dm-history";

function jsonResponse(payload: unknown) {
  return {
    ok: true,
    json: vi.fn().mockResolvedValue(payload),
  } as unknown as Response;
}

describe("analyzeDmHistory tool", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("[agent-dm-history-overview-summarizes-synced-jobs-and-replies] summarizes pending jobs, pending messages, and recent reply activity from synced XDM data", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: [
            {
              id: "hist-1",
              recipient_x_handle: "alice",
              status: "pending",
              created_at: "2026-03-30T08:00:00.000Z",
              job_id: "job-1",
            },
            {
              id: "hist-2",
              recipient_x_handle: "bob",
              status: "sent",
              sent_at: "2026-03-29 09:00:00",
              created_at: "2026-03-29T09:00:00.000Z",
              job_id: "job-1",
            },
          ],
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: [
            {
              job_id: "job-1",
              status: "pending",
              total_recipients: 25,
              sent_count: 10,
              failed_count: 1,
              scheduled_at: "2026-03-30 12:00:00",
            },
          ],
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            data: [
              {
                id: "event-1",
                text: "Sure, send me more details.",
                dm_conversation_id: "me-1-user-2",
                sender_id: "user-2",
                created_at: "2026-03-30T09:30:00.000Z",
                event_type: "message_create",
              },
              {
                id: "event-2",
                text: "Happy to share more context.",
                dm_conversation_id: "me-1-user-2",
                sender_id: "me-1",
                created_at: "2026-03-29T09:00:00.000Z",
                event_type: "message_create",
              },
            ],
            users: {
              "user-2": {
                x_handle: "bob",
                name: "Bob",
              },
            },
          },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            accounts: [{ x_id: "me-1" }],
          },
        })
      );

    const tool = createAnalyzeDmHistoryTool("Bearer test-token") as unknown as {
      execute: (input: {
        mode?: "overview" | "recent_replies" | "thread";
        lookbackDays?: number;
        recipientHandle?: string | null;
        jobId?: string | null;
        maxItems?: number;
      }) => Promise<Record<string, unknown>>;
    };

    const result = await tool.execute({
      mode: "overview",
      lookbackDays: 7,
      maxItems: 5,
    });

    expect(result.success).toBe(true);
    expect(result.summary).toContain("last 7 days");
    expect(result.overview).toContain("1 pending jobs");
    expect(result.metrics).toEqual(
      expect.objectContaining({
        pendingJobs: 1,
        pendingMessages: 1,
        recentReplies: 1,
      })
    );
    expect(result.recentReplies).toEqual([
      expect.objectContaining({
        recipient: "@bob",
        classification: "Asked for more info",
      }),
    ]);
  });

  it("[agent-dm-history-thread-loads-recipient-conversation] returns the latest synced conversation details for a specific recipient handle", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: [],
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: [],
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            data: [
              {
                id: "event-1",
                text: "Happy to share more context.",
                dm_conversation_id: "me-1-user-2",
                sender_id: "me-1",
                created_at: "2026-03-29T09:00:00.000Z",
                event_type: "message_create",
              },
              {
                id: "event-2",
                text: "Sounds interesting. Can you send details?",
                dm_conversation_id: "me-1-user-2",
                sender_id: "user-2",
                created_at: "2026-03-30T09:30:00.000Z",
                event_type: "message_create",
              },
            ],
            users: {
              "user-2": {
                x_handle: "alice",
                name: "Alice",
              },
            },
          },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            accounts: [{ x_id: "me-1" }],
          },
        })
      );

    const tool = createAnalyzeDmHistoryTool("Bearer test-token") as unknown as {
      execute: (input: {
        mode?: "overview" | "recent_replies" | "thread";
        lookbackDays?: number;
        recipientHandle?: string | null;
        jobId?: string | null;
        maxItems?: number;
      }) => Promise<Record<string, unknown>>;
    };

    const result = await tool.execute({
      mode: "thread",
      recipientHandle: "@alice",
      maxItems: 4,
    });

    expect(result.success).toBe(true);
    expect(result.summary).toContain("@alice");
    expect(result.thread).toEqual(
      expect.objectContaining({
        recipient: "@alice",
        classification: "Asked for more info",
        awaitingReplyFrom: "me",
      })
    );
    expect(result.recentMessages).toEqual([
      expect.objectContaining({
        direction: "outbound",
        text: "Happy to share more context.",
      }),
      expect.objectContaining({
        direction: "inbound",
        text: "Sounds interesting. Can you send details?",
      }),
    ]);
  });

  it("[agent-dm-history-caps-history-fetch-limit] caps synced DM history fetches to the backend-supported maximum so overview mode does not fail on limit validation", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: [],
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: [],
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            data: [],
            users: {},
          },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            accounts: [],
          },
        })
      );

    const tool = createAnalyzeDmHistoryTool("Bearer test-token") as unknown as {
      execute: (input: {
        mode?: "overview" | "recent_replies" | "thread";
        lookbackDays?: number;
        recipientHandle?: string | null;
        jobId?: string | null;
        maxItems?: number;
      }) => Promise<Record<string, unknown>>;
    };

    const result = await tool.execute({
      mode: "overview",
      lookbackDays: 7,
    });

    expect(result.success).toBe(true);

    const historyUrl = new URL(fetchMock.mock.calls[0][0] as string);
    const jobsUrl = new URL(fetchMock.mock.calls[1][0] as string);

    expect(historyUrl.pathname).toContain("/xdm/history");
    expect(historyUrl.searchParams.get("limit")).toBe("200");
    expect(jobsUrl.pathname).toContain("/xdm/jobs");
    expect(jobsUrl.searchParams.get("limit")).toBe("100");
  });

  it("[agent-dm-history-no-connected-dm-access-empty-state] returns a truthful empty-state summary when no X account with DM access is connected instead of failing the tool call", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: [],
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: [],
        })
      )
      .mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: vi.fn().mockResolvedValue({
          error: "No connected X account with DM access",
        }),
      } as unknown as Response)
      .mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: vi.fn().mockResolvedValue({
          error: "No connected X account with DM access",
        }),
      } as unknown as Response);

    const tool = createAnalyzeDmHistoryTool("Bearer test-token") as unknown as {
      execute: (input: {
        mode?: "overview" | "recent_replies" | "thread";
        lookbackDays?: number;
        recipientHandle?: string | null;
        jobId?: string | null;
        maxItems?: number;
      }) => Promise<Record<string, unknown>>;
    };

    const result = await tool.execute({
      mode: "overview",
      lookbackDays: 7,
      maxItems: 5,
    });

    expect(result.success).toBe(true);
    expect(result.summary).toContain("No connected X account with DM access");
    expect(result.overview).toContain("Connect or reconnect");
    expect(result.cta).toEqual(
      expect.objectContaining({
        label: "Connect X for DMs",
        href: "/studio/integrations/xdm",
      })
    );
    expect(result.recentReplies).toEqual([]);
    expect(result.metrics).toEqual(
      expect.objectContaining({
        pendingJobs: 0,
        recentReplies: 0,
      })
    );
  });
});
