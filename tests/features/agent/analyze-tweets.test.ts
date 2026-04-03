import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAnalyzeTweetsTool } from "@/lib/agent/tools/analyze-tweets";

function jsonResponse(payload: unknown) {
  return {
    ok: true,
    json: vi.fn().mockResolvedValue(payload),
  } as unknown as Response;
}

describe("analyzeTweets tool", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("[agent-analyze-top-tweets-resolves-own-handle-and-builds-context] resolves the authenticated user's handle and turns top tweets into reply and DM context", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          data: {
            handle: "dopamyn",
          },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          result: [
            {
              tweet_id: "t1",
              author_handle: "dopamyn",
              body: "DeFi teams still underestimate distribution. $ETH liquidity is not the moat people think it is. What matters is repeat usage?",
              tweet_create_time: "2026-04-01T09:00:00.000Z",
              view_count: 12000,
              like_count: 410,
              reply_count: 38,
              retweet_count: 95,
              quote_count: 8,
            },
            {
              tweet_id: "t2",
              author_handle: "dopamyn",
              body: "If you're building on Base, retention matters more than launch-day hype. #base builders who understand this win.",
              tweet_create_time: "2026-03-30T09:00:00.000Z",
              view_count: 9000,
              like_count: 300,
              reply_count: 17,
              retweet_count: 70,
              quote_count: 4,
            },
            {
              tweet_id: "t3",
              author_handle: "dopamyn",
              body: "Most founders still treat community as a launch tactic instead of an operating system. Here's why.",
              tweet_create_time: "2026-03-28T09:00:00.000Z",
              view_count: 7000,
              like_count: 260,
              reply_count: 12,
              retweet_count: 42,
              quote_count: 3,
            },
          ],
          message: "ok",
        })
      );

    const tool = createAnalyzeTweetsTool("Bearer test-token") as unknown as {
      execute: (input: {
        interval?: "1day" | "7day" | "30day";
        sortBy?: "view_count_desc" | "tweet_create_time_desc";
        limit?: number;
        goal?: "reply" | "dm" | "general";
      }) => Promise<Record<string, unknown>>;
    };

    const result = await tool.execute({
      interval: "30day",
      limit: 3,
      goal: "reply",
    });

    expect(result.success).toBe(true);
    expect(result.handle).toBe("dopamyn");
    expect(result.summary).toEqual(expect.stringContaining("Analyzed 3 tweets"));
    expect(result.sortBy).toBe("tweet_create_time_desc");
    expect(result.voiceProfile).toEqual(expect.arrayContaining([expect.any(String)]));
    expect(result.replyAngles).toEqual(expect.arrayContaining([expect.any(String)]));
    expect(result.dmAngles).toEqual(expect.arrayContaining([expect.any(String)]));
    expect(result.tweets).toHaveLength(3);
    expect(result.dominantCashtags).toEqual(expect.arrayContaining(["$eth (1)"]));
    expect(result.dominantHashtags).toEqual(expect.arrayContaining(["#base (1)"]));

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "http://localhost:8000/user-info",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer test-token",
        }),
      })
    );

    expect(String(fetchMock.mock.calls[1]?.[0])).toContain(
      "/user/get-top-tweets?author_handle=dopamyn&interval=30day&sort_by=tweet_create_time_desc&limit=3"
    );
  });

  it("[agent-analyze-top-tweets-requires-handle-or-auth] returns a clear error when it cannot infer which account to analyze", async () => {
    const tool = createAnalyzeTweetsTool(null) as unknown as {
      execute: (input: {
        goal?: "general";
      }) => Promise<Record<string, unknown>>;
    };

    const result = await tool.execute({
      goal: "general",
    });

    expect(result).toEqual({
      success: false,
      error:
        "Provide a handle to analyze, or authenticate first so I can infer your own X account.",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
