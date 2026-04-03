import {
  fetchProjectDnaSummaryViaRoute,
  normalizeProjectDnaServiceResponse,
} from "@/features/project/api/project-dna";

describe("project dna api helpers", () => {
  it("[project-dna-api-normalizes-service-summary] preserves the summary JSON shape and backfills one_line_description from the Railway payload", () => {
    const result = normalizeProjectDnaServiceResponse(
      {
        project: {
          handle: "Dopamyn_Fun",
        },
        summary: {
          oneLineDescription: "Live Project DNA summary",
          summaryJson: {
            handle: "ignored_handle",
            narratives: ["aiagent"],
          },
        },
      },
      "dopamyn_fun"
    );

    expect(result).toMatchObject({
      handle: "dopamyn_fun",
      narratives: ["aiagent"],
      one_line_description: "Live Project DNA summary",
      __projectDnaMeta: {
        sourceRows: [],
        sourceProvider: null,
        modelUsed: null,
        summaryShape: null,
      },
    });
  });

  it("[project-dna-api-normalizes-legacy-dossier-shape] flattens the old dossier payload into the page model and preserves upstream source rows", () => {
    const result = normalizeProjectDnaServiceResponse(
      {
        project: {
          handle: "askroger_ai",
        },
        summary: {
          oneLineDescription: "The AI+Data Backbone of Web3.",
          summaryShape: "legacy_curated_data_v1",
          modelUsed: "gemini-2.5-flash",
          sourceProvider: "gemini",
          summaryJson: {
            handle: "askRoger_AI",
            executive_summary: "Legacy dossier summary",
            core_technology: {
              core_features: ["Unified analytics"],
            },
            recent_developments: {
              product_enhancements: [
                {
                  name: "New leaderboard",
                  reference: {
                    tweetId: "12345",
                    posted: "2026-03-28",
                  },
                },
              ],
              community_initiatives: [
                {
                  name: "Telegram launch",
                },
              ],
            },
            strategic_partnerships: {
              specific_partnerships: [
                {
                  name: "Coiniseasy community push",
                  description: "Community growth in Korea",
                },
              ],
            },
            team_and_leadership: {
              product_development: ["Shipped weekly"],
              execution_track_record: ["Won Base Batch"],
              community_engagement: ["Runs Telegram drops"],
            },
          },
        },
        sources: [
          {
            id: "source-1",
            sourceType: "website_scrape",
            sourceUrl: "https://askroger.ai/",
            fetchedAt: "2026-03-28T08:01:31.704Z",
            payload: {
              title: "askRoger",
            },
          },
        ],
      },
      "askroger_ai"
    );

    expect(result).toMatchObject({
      handle: "askroger_ai",
      one_line_description: "The AI+Data Backbone of Web3.",
      executive_summary: {
        "Project Identity": {
          summary: "Legacy dossier summary",
          key_points: [],
        },
      },
      core_technology: {
        core_features: [{ name: "Unified analytics" }],
      },
      recent_developments: [
        {
          name: "New leaderboard",
          reference: {
            tweetId: "12345",
            posted: "2026-03-28",
          },
        },
      ],
      community_initiatives: [
        {
          name: "Telegram launch",
        },
      ],
      strategic_partnerships: {
        community_growth: [
          {
            name: "Coiniseasy community push",
          },
        ],
      },
      team_and_leadership: {
        product_development_and_innovation_approach: ["Shipped weekly"],
        execution_track_record_and_milestones_achieved: ["Won Base Batch"],
        community_engagement_and_marketing_effectiveness: ["Runs Telegram drops"],
      },
      __projectDnaMeta: {
        sourceProvider: "gemini",
        modelUsed: "gemini-2.5-flash",
        summaryShape: "legacy_curated_data_v1",
        sourceRows: [
          {
            id: "source-1",
            sourceType: "website_scrape",
            sourceUrl: "https://askroger.ai/",
          },
        ],
      },
    });
  });

  it("[project-dna-api-route-fetcher-uses-local-proxy] requests the local Next adapter route and returns the parsed summary body", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        handle: "dopamyn_fun",
        narratives: ["socialfi"],
      }),
    });

    const result = await fetchProjectDnaSummaryViaRoute("Dopamyn_Fun", fetchMock);

    expect(fetchMock).toHaveBeenCalledWith("/api/project-dna/dopamyn_fun", {
      headers: {
        Accept: "application/json",
      },
    });
    expect(result).toEqual({
      handle: "dopamyn_fun",
      narratives: ["socialfi"],
    });
  });
});
