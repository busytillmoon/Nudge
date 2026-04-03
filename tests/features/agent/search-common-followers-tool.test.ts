import { afterEach, describe, expect, it, vi } from "vitest";
import { createSearchCommonFollowersTool } from "@/lib/agent/tools/search-common-followers";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("searchCommonFollowers tool", () => {
  it("[agent-search-common-followers-tool-accepts-array-filters] accepts array-style filter rules and normalizes them into common-followers query params", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        watchlist_info: {
          short_id: "CvrG9kzlg5lu",
          total_followers: 12,
        },
        result: [
          {
            author_handle: "fundalpha",
            followers_count: 12000,
            smart_followers_count: 88,
            tags: ["vc"],
            profile_image_url: "",
            profession: ["investor"],
            account_based_in: "New York",
            average_views_30day: 1000,
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const tool = createSearchCommonFollowersTool("Bearer test") as any;

    const result = await tool.execute({
      summary:
        "Find followers of @latebuddha's 'Power Crypto Accounts' watchlist who are VCs",
      watchlist_short_id: "CvrG9kzlg5lu",
      watchlist_name: "Power Crypto Accounts",
      filters: [
        {
          kind: "categorical",
          fieldId: "tags",
          operator: "includes_any",
          values: ["vc"],
        },
      ],
    });

    expect(result.success).toBe(true);
    expect(result.search.commonFollowersFilters).toEqual({ tags: "vc" });
    expect(result.search.href).toContain("/common-followers/CvrG9kzlg5lu");
    expect(result.search.href).toContain("tags=vc");
    expect(fetchMock.mock.calls[0]?.[0]).toContain("tags=vc");
  });

  it("[agent-search-common-followers-tool-preserves-flat-filter-maps] keeps flat key-value filter maps working for existing tool calls", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        watchlist_info: {
          short_id: "CvrG9kzlg5lu",
          total_followers: 3,
        },
        result: [],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const tool = createSearchCommonFollowersTool("Bearer test") as any;

    const result = await tool.execute({
      summary: "Find verified VCs in the watchlist followers",
      watchlist_short_id: "CvrG9kzlg5lu",
      filters: {
        tags: "vc",
        is_verified: true,
      },
    });

    expect(result.success).toBe(true);
    expect(result.search.commonFollowersFilters).toEqual({
      tags: "vc",
      is_verified: "true",
    });
    expect(fetchMock.mock.calls[0]?.[0]).toContain("tags=vc");
    expect(fetchMock.mock.calls[0]?.[0]).toContain("is_verified=true");
  });
});
