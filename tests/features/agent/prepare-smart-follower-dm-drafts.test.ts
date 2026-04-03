import { createPrepareSmartFollowerDmDraftsTool } from "@/lib/agent/tools/prepare-smart-follower-dm-drafts";

function jsonResponse(payload: unknown) {
  return {
    ok: true,
    json: vi.fn().mockResolvedValue(payload),
  } as unknown as Response;
}

function errorJsonResponse(status: number, payload: unknown) {
  return {
    ok: false,
    status,
    json: vi.fn().mockResolvedValue(payload),
  } as unknown as Response;
}

describe("prepareSmartFollowerDmDrafts tool", () => {
  const fetchMock = vi.fn<typeof fetch>();
  type PreparedTool = {
    execute: (input: {
      recipientSource?:
        | "auto"
        | "followers"
        | "smart_followers"
        | "directory"
        | "audience";
      summary?: string;
      handles?: string[];
      audienceName?: string | null;
      audienceShortId?: string | null;
      filters?: Array<Record<string, unknown>>;
      recipientLimit?: number;
      objective?: string | null;
      tone?: string | null;
      messageTemplate?: string | null;
      messageHints?: string | null;
      excludeHandles?: string[];
      excludeRecentlyMessagedWithinDays?: number | null;
      excludeRecipientsWithExistingConversations?: boolean;
    }) => Promise<{
      success: boolean;
      error?: string;
      warning?: string;
      draftBatch?: {
        sourceType: string;
        sourceHandle: string;
        objective: string;
        warning?: string | null;
        recipients: Array<{
          handle: string;
          company?: string | null;
          region?: string | null;
          followers?: number | null;
          smartFollowers?: number | null;
        }>;
        messageTemplate: string;
      };
    }>;
  };

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("[agent-smart-followers-dm-draft-top-20] resolves the current handle, loads top followers, and returns a shared DM template", async () => {
    const followers = Array.from({ length: 20 }, (_, index) => ({
      username: `smart_${index + 1}`,
      company: `Company ${index + 1}`,
      region: "US",
      is_verified: index % 2 === 0,
      tag: "vc",
      tags: ["vc", "smart"],
      followers: 1000 + index,
      smarts: 500 - index,
      average_views: 300 + index,
    }));

    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { handle: "dopamyn" },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          result: { followers },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            result: {
              text: "Hey, we've got something relevant for you. If interested, happy to share more.",
            },
          },
        })
      );

    const tool = createPrepareSmartFollowerDmDraftsTool(
      "Bearer test-token",
      {}
    ) as unknown as PreparedTool;
    const result = await tool.execute({
      recipientLimit: 20,
      objective: "invite followers to our private beta",
      tone: "warm and direct",
    });

    expect(result.success).toBe(true);
    expect(result.draftBatch?.sourceType).toBe("followers");
    expect(result.draftBatch?.sourceHandle).toBe("dopamyn");
    expect(result.draftBatch?.recipients).toHaveLength(20);
    expect(result.draftBatch?.recipients[0]).toMatchObject({
      handle: "smart_1",
      company: "Company 1",
      region: "US",
      smartFollowers: 500,
    });
    expect(result.draftBatch?.messageTemplate).toBe(
      "Hey, we've got something relevant for you. If interested, happy to share more."
    );

    expect(fetchMock).toHaveBeenCalledTimes(3);

    const followersUrl = new URL(fetchMock.mock.calls[1][0] as string);
    expect(followersUrl.pathname).toContain("/user/analytics/followers/dopamyn/list");
    expect(followersUrl.searchParams.get("segment")).toBe("all");
    expect(followersUrl.searchParams.get("sort_by")).toBe("followers_desc");
    expect(followersUrl.searchParams.get("limit")).toBe("20");

    const generationRequest = fetchMock.mock.calls[2];
    const generationUrl = new URL(generationRequest[0] as string);
    const generationBody = JSON.parse(String(generationRequest[1]?.body ?? "{}"));
    expect(generationUrl.searchParams.get("stream")).toBe("false");
    expect(generationBody.contents[0].role).toBeUndefined();
    expect(generationBody.contents[0].parts[0].text).toContain(
      "invite followers to our private beta"
    );
    expect(generationBody.contents[0].parts[0].text).toContain(
      "warm and direct"
    );
    expect(generationBody.contents[0].parts[0].text).toContain(
      "prefer {{first_name}} over mentioning the recipient's X handle"
    );
  });

  it("[agent-smart-followers-dm-draft-default-objective] falls back to a default outreach objective when the prompt does not specify one", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { handle: "dopamyn" },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          result: {
            followers: [
              {
                username: "smart_1",
                smarts: 500,
                followers: 1000,
              },
            ],
          },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            result: {
              text: "Hey, wanted to reach out and see if you'd be open to hearing more.",
            },
          },
        })
      );

    const tool = createPrepareSmartFollowerDmDraftsTool(
      "Bearer test-token",
      {}
    ) as unknown as PreparedTool;
    const result = await tool.execute({ recipientLimit: 1 });

    expect(result.success).toBe(true);
    expect(result.draftBatch?.objective).toBe(
      "start a warm conversation with my top followers and see if they want to hear more"
    );

    const generationRequest = fetchMock.mock.calls[2];
    const generationBody = JSON.parse(String(generationRequest[1]?.body ?? "{}"));
    expect(generationBody.contents[0].parts[0].text).toContain(
      "start a warm conversation with my top followers and see if they want to hear more"
    );
  });

  it("[agent-dm-draft-uses-user-template] uses the user-provided DM template directly instead of generating a new one", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { handle: "dopamyn" },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          result: {
            followers: [
              {
                username: "smart_1",
                smarts: 500,
                followers: 1000,
              },
            ],
          },
        })
      );

    const tool = createPrepareSmartFollowerDmDraftsTool(
      "Bearer test-token",
      {}
    ) as unknown as PreparedTool;
    const result = await tool.execute({
      recipientLimit: 1,
      objective: "invite followers to our private beta",
      tone: "warm and direct",
      messageTemplate:
        "Hey, we're opening up a private beta and thought it could be relevant for you. If you'd like, I can share details.",
    });

    expect(result.success).toBe(true);
    expect(result.draftBatch?.messageTemplate).toBe(
      "Hey, we're opening up a private beta and thought it could be relevant for you. If you'd like, I can share details."
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("[agent-dm-draft-generates-from-user-hints] passes user messaging hints into the DM generation prompt", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { handle: "dopamyn" },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          result: {
            followers: [
              {
                username: "smart_1",
                smarts: 500,
                followers: 1000,
              },
            ],
          },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            result: {
              text: "Hey, we're opening an invite-only beta for active crypto operators. If that sounds relevant, happy to send a quick overview.",
            },
          },
        })
      );

    const tool = createPrepareSmartFollowerDmDraftsTool(
      "Bearer test-token",
      {}
    ) as unknown as PreparedTool;
    const result = await tool.execute({
      recipientLimit: 1,
      objective: "invite followers to our private beta",
      tone: "warm and direct",
      messageHints:
        "Mention that this is an invite-only beta for active crypto operators and end by asking if they want a quick overview.",
    });

    expect(result.success).toBe(true);
    expect(result.draftBatch?.messageTemplate).toContain("invite-only beta");

    const generationRequest = fetchMock.mock.calls[2];
    const generationBody = JSON.parse(String(generationRequest[1]?.body ?? "{}"));
    expect(generationBody.contents[0].parts[0].text).toContain(
      "Mention that this is an invite-only beta for active crypto operators and end by asking if they want a quick overview."
    );
  });

  it("[agent-dm-draft-accepts-null-optional-inputs] accepts null for unused optional string inputs in model-generated tool calls", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { handle: "dopamyn" },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          profiles: [
            {
              author_handle: "korean_vc_alpha",
              twitter_name: "Korean VC Alpha",
              current_company: "Alpha Ventures",
              tags: ["vc"],
              followers_count: 12000,
              smart_followers_count: 380,
              average_views_30day: "1400",
              profile_image_url: null,
              signal_strength: "verified",
            },
          ],
          total_count: 1,
          is_more_data: false,
          start: 0,
          limit: 25,
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            result: {
              text: "Hello, I wanted to invite you to try Dopamyn, our crypto insights product. If this is relevant, I would be glad to share more details.",
            },
          },
        })
      );

    const tool = createPrepareSmartFollowerDmDraftsTool("Bearer test-token", {
      location: [{ value: "south korea", label: "South Korea" }],
    }) as unknown as PreparedTool;

    const result = await tool.execute({
      summary:
        "Send formal DMs to 25 Korean accounts with >10k Twitter followers inviting them to Dopamyn",
      handles: [],
      audienceName: null,
      recipientSource: "directory",
      audienceShortId: null,
      tone: "formal",
      filters: [
        {
          kind: "categorical",
          fieldId: "location",
          operator: "includes_any",
          values: ["Korea"],
        },
        {
          kind: "numeric",
          fieldId: "followers",
          operator: "gte",
          value: 10000,
        },
      ],
      messageHints:
        "Invite them to try Dopamyn's crypto insights tool. Formal tone.",
      recipientLimit: 25,
      messageTemplate: null,
      objective: "Invite to use Dopamyn",
    });

    expect(result.success).toBe(true);
    expect(result.draftBatch?.recipients).toHaveLength(1);

    const directoryUrl = new URL(fetchMock.mock.calls[1][0] as string);
    expect(directoryUrl.searchParams.get("followers_count_gte")).toBe("10000");
  });

  it("[agent-dm-draft-fails-when-generation-returns-empty] returns an explicit error when DM generation produces no text", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { handle: "dopamyn" },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          result: {
            followers: [
              {
                username: "smart_1",
                smarts: 500,
                followers: 1000,
              },
            ],
          },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            result: {
              text: "",
            },
          },
        })
      );

    const tool = createPrepareSmartFollowerDmDraftsTool(
      "Bearer test-token",
      {}
    ) as unknown as PreparedTool;
    const result = await tool.execute({
      recipientLimit: 1,
      objective: "share a quick preview of our product",
      tone: "warm and direct",
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe(
      "Couldn't generate the DM template. Ask the model to try again or provide the exact DM copy."
    );
  });

  it("[agent-dm-draft-surfaces-readable-generation-errors] surfaces nested backend generation errors as readable text", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { handle: "dopamyn" },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          result: {
            followers: [
              {
                username: "smart_1",
                smarts: 500,
                followers: 1000,
              },
            ],
          },
        })
      )
      .mockResolvedValueOnce(
        errorJsonResponse(502, {
          detail: {
            message: "Model provider timed out",
          },
        })
      );

    const tool = createPrepareSmartFollowerDmDraftsTool(
      "Bearer test-token",
      {}
    ) as unknown as PreparedTool;
    const result = await tool.execute({
      recipientLimit: 1,
      objective: "share a quick preview of our product",
      tone: "warm and direct",
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe(
      "Couldn't generate the DM template: Model provider timed out"
    );
  });

  it("[agent-dm-draft-smart-followers-source] resolves the user smart followers from the follower list endpoint using the smart segment and sort", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { handle: "dopamyn" },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          result: {
            followers: [
              {
                username: "smart_alpha",
                smarts: 850,
                followers: 4200,
                company: "Alpha Labs",
              },
              {
                username: "smart_beta",
                smarts: 640,
                followers: 3100,
                company: "Beta Ventures",
              },
            ],
          },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            result: {
              text: "Hey, reaching out to a few of my smartest followers because this might be relevant. Happy to share more if useful.",
            },
          },
        })
      );

    const tool = createPrepareSmartFollowerDmDraftsTool(
      "Bearer test-token",
      {}
    ) as unknown as PreparedTool;
    const result = await tool.execute({
      recipientLimit: 2,
      recipientSource: "smart_followers",
      objective: "invite smart followers to our private beta",
      tone: "warm and direct",
    });

    expect(result.success).toBe(true);
    expect(result.draftBatch?.sourceType).toBe("followers");
    expect(result.draftBatch?.recipients).toHaveLength(2);
    expect(result.draftBatch?.recipients[0]).toMatchObject({
      handle: "smart_alpha",
      smartFollowers: 850,
      followers: 4200,
      company: "Alpha Labs",
    });

    const followersUrl = new URL(fetchMock.mock.calls[1][0] as string);
    expect(followersUrl.searchParams.get("segment")).toBe("smart");
    expect(followersUrl.searchParams.get("sort_by")).toBe("smart_desc");

    const generationRequest = fetchMock.mock.calls[2];
    const generationBody = JSON.parse(String(generationRequest[1]?.body ?? "{}"));
    expect(generationBody.contents[0].parts[0].text).toContain(
      "Recipient audience: smart followers of @dopamyn"
    );
  });

  it("[agent-dm-draft-saved-list-by-name] resolves a saved list by name and drafts DMs for the people in that list", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { handle: "dopamyn" },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          audiences: [
            {
              id: 1,
              short_id: "aud_new3",
              audience_name: "new3 list",
              type: "static",
              items_count: 2,
              created_at: "",
              updated_at: "",
            },
          ],
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          profiles: [
            {
              author_handle: "builder_alpha",
              twitter_name: "Builder Alpha",
              current_company: "Alpha Labs",
              tags: ["builder"],
              followers_count: 1800,
              smart_followers_count: 220,
              average_views_30day: "700",
              profile_image_url: null,
              signal_strength: "verified",
            },
            {
              author_handle: "builder_beta",
              twitter_name: "Builder Beta",
              current_company: "Beta Protocol",
              tags: ["builder"],
              followers_count: 1200,
              smart_followers_count: 160,
              average_views_30day: "450",
              profile_image_url: null,
              signal_strength: null,
            },
          ],
          total_count: 2,
          is_more_data: false,
          start: 0,
          limit: 20,
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            result: {
              text: "Hey, reaching out because I think this could be relevant for your list. Happy to share more if useful.",
            },
          },
        })
      );

    const tool = createPrepareSmartFollowerDmDraftsTool(
      "Bearer test-token",
      {}
    ) as unknown as PreparedTool;
    const result = await tool.execute({
      recipientSource: "audience",
      audienceName: "new3 list",
      recipientLimit: 20,
      objective: "invite the saved list to our private beta",
      tone: "warm and direct",
    });

    expect(result.success).toBe(true);
    expect(result.draftBatch?.sourceType).toBe("directory");
    expect(result.draftBatch?.recipients).toHaveLength(2);
    expect(result.draftBatch?.recipients[0]).toMatchObject({
      handle: "builder_alpha",
      company: "Alpha Labs",
      followers: 1800,
      smartFollowers: 220,
    });

    const audiencesUrl = new URL(fetchMock.mock.calls[1][0] as string);
    expect(audiencesUrl.pathname).toContain("/audiences/list");

    const membersUrl = new URL(fetchMock.mock.calls[2][0] as string);
    expect(membersUrl.pathname).toContain("/audiences/aud_new3/members");
    expect(membersUrl.searchParams.get("limit")).toBe("20");
    expect(membersUrl.searchParams.get("sort_by")).toBe("followers_count_desc");

    const generationRequest = fetchMock.mock.calls[3];
    const generationBody = JSON.parse(String(generationRequest[1]?.body ?? "{}"));
    expect(generationBody.contents[0].parts[0].text).toContain(
      "Recipient audience: people in saved list new3 list"
    );
  });

  it("[agent-generic-dm-draft-directory-filters] resolves recipients from directory-style filters and drafts one shared message for that audience", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { handle: "dopamyn" },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          profiles: [
            {
              author_handle: "kol_alpha",
              twitter_name: "KOL Alpha",
              current_company: "Alpha Research",
              tags: ["vc", "kol"],
              followers_count: 2200,
              smart_followers_count: 400,
              average_views_30day: "1200",
              profile_image_url: null,
              signal_strength: "verified",
            },
            {
              author_handle: "kol_beta",
              twitter_name: "KOL Beta",
              current_company: "Beta Capital",
              tags: ["vc"],
              followers_count: 1800,
              smart_followers_count: 260,
              average_views_30day: "900",
              profile_image_url: null,
              signal_strength: null,
            },
          ],
          total_count: 2,
          is_more_data: false,
          start: 0,
          limit: 20,
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            result: {
              text: "Hey, building something relevant for Web3 investors and would love to show you a quick preview if you're open.",
            },
          },
        })
      );

    const tool = createPrepareSmartFollowerDmDraftsTool("Bearer test-token", {
      tags: [{ value: "vc", label: "VC" }],
    }) as unknown as PreparedTool;

    const result = await tool.execute({
      recipientSource: "directory",
      summary: "VC KOLs with more than 500 followers",
      recipientLimit: 20,
      filters: [
        {
          kind: "categorical",
          fieldId: "tags",
          operator: "includes_any",
          values: ["vc"],
        },
        {
          kind: "numeric",
          fieldId: "followers",
          operator: "gte",
          value: 500,
        },
      ],
      objective: "invite them to our private beta",
      tone: "warm and direct",
    });

    expect(result.success).toBe(true);
    expect(result.draftBatch?.sourceType).toBe("directory");
    expect(result.draftBatch?.recipients).toHaveLength(2);
    expect(result.draftBatch?.recipients[0]).toMatchObject({
      handle: "kol_alpha",
      company: "Alpha Research",
      followers: 2200,
      smartFollowers: 400,
    });

    const directoryUrl = new URL(fetchMock.mock.calls[1][0] as string);
    expect(directoryUrl.pathname).toContain("/directory/profiles");
    expect(directoryUrl.searchParams.get("limit")).toBe("20");
    expect(directoryUrl.searchParams.get("sort_by")).toBe("followers_count_desc");
    expect(directoryUrl.searchParams.get("tags")).toBe("vc");
    expect(directoryUrl.searchParams.get("followers_count_gte")).toBe("500");
    expect(directoryUrl.searchParams.get("quality_score_gte")).toBeNull();
    expect(directoryUrl.searchParams.get("score_gte")).toBeNull();

    const generationRequest = fetchMock.mock.calls[2];
    const generationBody = JSON.parse(String(generationRequest[1]?.body ?? "{}"));
    expect(generationBody.contents[0].parts[0].text).toContain(
      "Recipient audience: VC KOLs with more than 500 followers"
    );
    expect(generationBody.contents[0].parts[0].text).toContain(
      "invite them to our private beta"
    );
  });

  it("[agent-dm-draft-directory-ignores-quality-score-filters] strips quality-score filters from directory DM lookups and sorts by followers instead", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { handle: "dopamyn" },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          profiles: [
            {
              author_handle: "vc_alpha",
              twitter_name: "VC Alpha",
              current_company: "Alpha Capital",
              tags: ["vc"],
              followers_count: 9000,
              smart_followers_count: 400,
              average_views_30day: "1100",
              profile_image_url: null,
              signal_strength: "verified",
            },
          ],
          total_count: 1,
          is_more_data: false,
          start: 0,
          limit: 20,
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            result: {
              text: "Hey, sharing something relevant for crypto investors and happy to send more details if useful.",
            },
          },
        })
      );

    const tool = createPrepareSmartFollowerDmDraftsTool("Bearer test-token", {
      tags: [{ value: "vc", label: "VC" }],
    }) as unknown as PreparedTool;

    const result = await tool.execute({
      recipientSource: "directory",
      summary: "VCs with more than 500 followers",
      recipientLimit: 20,
      filters: [
        {
          kind: "categorical",
          fieldId: "tags",
          operator: "includes_any",
          values: ["vc"],
        },
        {
          kind: "numeric",
          fieldId: "followers",
          operator: "gte",
          value: 500,
        },
        {
          kind: "numeric",
          fieldId: "quality_score",
          operator: "gte",
          value: 80,
        },
        {
          kind: "numeric",
          fieldId: "score",
          operator: "gte",
          value: 70,
        },
      ],
      objective: "invite them to our private beta",
      tone: "warm and direct",
    });

    expect(result.success).toBe(true);

    const directoryUrl = new URL(fetchMock.mock.calls[1][0] as string);
    expect(directoryUrl.searchParams.get("sort_by")).toBe("followers_count_desc");
    expect(directoryUrl.searchParams.get("tags")).toBe("vc");
    expect(directoryUrl.searchParams.get("followers_count_gte")).toBe("500");
    expect(directoryUrl.searchParams.get("quality_score_gte")).toBeNull();
    expect(directoryUrl.searchParams.get("score_gte")).toBeNull();
  });

  it("[agent-dm-draft-explicit-handles] drafts a shared DM for exact X handles without running follower or directory discovery", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { handle: "dopamyn" },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            result: {
              text: "Hey, reaching out because this might be relevant. If you're open, happy to share more.",
            },
          },
        })
      );

    const tool = createPrepareSmartFollowerDmDraftsTool(
      "Bearer test-token",
      {}
    ) as unknown as PreparedTool;
    const result = await tool.execute({
      handles: ["@alice", "bob", "@alice"],
      recipientLimit: 2,
      objective: "share a quick preview of our product",
      tone: "warm and direct",
    });

    expect(result.success).toBe(true);
    expect(result.draftBatch?.sourceType).toBe("directory");
    expect(result.draftBatch?.recipients).toEqual([
      expect.objectContaining({ handle: "alice" }),
      expect.objectContaining({ handle: "bob" }),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(2);

    const generationRequest = fetchMock.mock.calls[1];
    const generationBody = JSON.parse(String(generationRequest[1]?.body ?? "{}"));
    expect(generationBody.contents[0].parts[0].text).toContain(
      "Recipient audience: @alice, @bob"
    );
    expect(generationBody.contents[0].parts[0].text).toContain(
      "share a quick preview of our product"
    );
  });

  it("[agent-dm-draft-rejects-self-recipient] rejects DM draft requests that target the same X handle as the sending account", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        success: true,
        data: { handle: "dopamyn" },
      })
    );

    const tool = createPrepareSmartFollowerDmDraftsTool(
      "Bearer test-token",
      {}
    ) as unknown as PreparedTool;
    const result = await tool.execute({
      handles: ["@dopamyn"],
      recipientLimit: 1,
      messageTemplate: "Hey, checking in.",
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe(
      "Cannot prepare a DM draft to the same X handle as the sending account. Choose the other party in the conversation or a different recipient."
    );
  });

  it("[agent-dm-draft-excludes-recently-contacted-directory-recipients] skips recently contacted handles before finalizing a fresh directory-targeted batch", async () => {
    const directoryProfiles = Array.from({ length: 60 }, (_, index) => ({
      author_handle: `vc_${index + 1}`,
      twitter_name: `VC ${index + 1}`,
      current_company: `Fund ${index + 1}`,
      tags: ["vc"],
      followers_count: 10_000 - index,
      smart_followers_count: 400 - index,
      average_views_30day: "800",
      profile_image_url: null,
      signal_strength: "verified",
    }));

    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: [
            {
              id: "hist-1",
              recipient_x_handle: "vc_1",
              status: "sent",
              sent_at: "2026-03-29 08:00:00",
              created_at: "2026-03-29T08:00:00.000Z",
            },
            {
              id: "hist-2",
              recipient_x_handle: "vc_2",
              status: "sent",
              sent_at: "2026-03-29 09:00:00",
              created_at: "2026-03-29T09:00:00.000Z",
            },
          ],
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
            accounts: [{ x_id: "me-1" }],
          },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { handle: "dopamyn" },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          profiles: directoryProfiles,
          total_count: directoryProfiles.length,
          is_more_data: false,
          start: 0,
          limit: 200,
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            result: {
              text: "Hey, sharing something relevant for active crypto investors. Happy to send details if useful.",
            },
          },
        })
      );

    const tool = createPrepareSmartFollowerDmDraftsTool("Bearer test-token", {
      tags: [{ value: "vc", label: "VC" }],
    }) as unknown as PreparedTool;

    const result = await tool.execute({
      recipientSource: "directory",
      summary: "Top VCs with more than 1000 followers, but not the people I messaged yesterday",
      recipientLimit: 50,
      excludeRecentlyMessagedWithinDays: 7,
      filters: [
        {
          kind: "categorical",
          fieldId: "tags",
          operator: "includes_any",
          values: ["vc"],
        },
        {
          kind: "numeric",
          fieldId: "followers",
          operator: "gte",
          value: 1000,
        },
      ],
      objective: "invite them to our private beta",
      tone: "warm and direct",
    });

    expect(result.success).toBe(true);
    expect(result.draftBatch?.recipients).toHaveLength(50);
    expect(result.draftBatch?.recipients[0]?.handle).toBe("vc_3");
    expect(result.draftBatch?.recipients.some((recipient) => recipient.handle === "vc_1")).toBe(false);
    expect(result.draftBatch?.recipients.some((recipient) => recipient.handle === "vc_2")).toBe(false);
    expect(result.warning).toContain("Excluded 2 previously contacted");

    const directoryUrl = new URL(fetchMock.mock.calls[5][0] as string);
    expect(directoryUrl.searchParams.get("limit")).toBe("200");
  });

  it("[agent-dm-draft-limit-requires-explicit-count] asks for an explicit DM count when the user has not provided one", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        success: true,
        data: { handle: "dopamyn" },
      })
    );

    const tool = createPrepareSmartFollowerDmDraftsTool(
      "Bearer test-token",
      {}
    ) as unknown as PreparedTool;
    const result = await tool.execute({
      objective: "invite followers to our beta",
      tone: "warm and direct",
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe(
      "Ask the user how many DMs to prepare. There is no default DM count, and the maximum is 500."
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("[agent-dm-draft-limit-clamps-to-500] caps requested DM recipient counts at 500 and warns when the user asks for more than 100", async () => {
    const followers = Array.from({ length: 520 }, (_, index) => ({
      username: `follower_${index + 1}`,
      followers: 1000 + index,
      smarts: 100 + index,
    }));

    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { handle: "dopamyn" },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          result: { followers },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: {
            result: {
              text: "Hey, reaching out with something relevant and happy to share more if useful.",
            },
          },
        })
      );

    const tool = createPrepareSmartFollowerDmDraftsTool(
      "Bearer test-token",
      {}
    ) as unknown as PreparedTool;
    const result = await tool.execute({
      recipientLimit: 520,
      objective: "invite followers to our beta",
      tone: "warm and direct",
    });

    expect(result.success).toBe(true);
    expect(result.warning).toBe(
      "Sending more than 100 DMs at once isn't recommended."
    );
    expect(result.draftBatch?.warning).toBe(
      "Sending more than 100 DMs at once isn't recommended."
    );
    expect(result.draftBatch?.recipients).toHaveLength(500);

    const followersUrl = new URL(fetchMock.mock.calls[1][0] as string);
    expect(followersUrl.searchParams.get("limit")).toBe("500");
  });
});
