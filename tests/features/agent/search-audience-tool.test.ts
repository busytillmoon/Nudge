import { afterEach, describe, expect, it, vi } from "vitest";
import { createSearchAudienceTool } from "@/lib/agent/tools/search-audience";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("searchAudience tool", () => {
  it("[agent-search-audience-tool-accepts-short-id-alias] accepts short_id-only tool inputs and synthesizes a summary for saved-list lookups", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        profiles: [
          {
            author_handle: "alpha_vc",
            twitter_name: "Alpha VC",
            profile_image_url: "",
            followers_count: 12000,
            smart_followers_count: 320,
            tags: ["vc"],
          },
        ],
        total_count: 1,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const tool = createSearchAudienceTool("Bearer test") as any;

    const result = await tool.execute({
      short_id: "kDxys3cODW",
    });

    expect(result.success).toBe(true);
    expect(result.search.audienceShortId).toBe("kDxys3cODW");
    expect(result.search.href).toBe("/saved-by-you/kDxys3cODW");
    expect(result.search.summary).toBe("Open saved list kDxys3cODW");
    expect(fetchMock.mock.calls[0]?.[0]).toContain(
      "/audiences/kDxys3cODW/members"
    );
  });
});
