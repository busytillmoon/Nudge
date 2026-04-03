import { afterEach, describe, expect, it, vi } from "vitest";
import { createSearchDirectoryTool } from "@/lib/agent/tools/search-directory";
import type { DirectoryAssistantCatalog } from "@/features/agent/shared";

const BASE_CATALOG: DirectoryAssistantCatalog = {
  entity_type: [
    { value: "person", label: "Person" },
    { value: "organization", label: "Organization" },
  ],
  tags: [
    { value: "vc", label: "VC" },
    { value: "project_member", label: "Project Member" },
  ],
  profession: [{ value: "founder/ceo", label: "Founder/CEO" }],
  role: [],
  company: [],
  department: [],
  project: [],
  narrative: [],
  location: [{ value: "United States", label: "United States" }],
  asset_class: [{ value: "defi", label: "DeFi" }],
  tge_status: [
    { value: "launched", label: "Launched" },
    { value: "not_launched", label: "Not Launched" },
  ],
  mega_event: [],
  event: [],
};

const SPARSE_CATALOG: DirectoryAssistantCatalog = {
  entity_type: [
    { value: "person", label: "Person" },
    { value: "organization", label: "Organization" },
  ],
  tags: [],
  profession: [],
  role: [],
  company: [],
  department: [],
  project: [],
  narrative: [],
  location: [],
  asset_class: [{ value: "defi", label: "DeFi" }],
  tge_status: [
    { value: "launched", label: "Launched" },
    { value: "not_launched", label: "Not Launched" },
  ],
  mega_event: [],
  event: [],
};

const PARTIAL_DYNAMIC_CATALOG: DirectoryAssistantCatalog = {
  ...BASE_CATALOG,
  profession: [],
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("searchDirectory tool", () => {
  it("[directory-search-tool-rejects-unsupported-catalog-values] fails when the model uses a categorical value that is not present in the current catalog", async () => {
    const tool = createSearchDirectoryTool("Bearer test", BASE_CATALOG) as any;

    const result = await tool.execute({
      summary: "Find crypto accounts",
      assumptions: ["Assuming 'crypto' tag exists to filter crypto accounts"],
      filters: [
        {
          kind: "categorical",
          fieldId: "tags",
          operator: "includes_any",
          values: ["crypto"],
        },
      ],
    });

    expect(result.success).toBe(false);
    expect(result.message).toContain("unsupported filter values");
    expect(result.message).toContain("Tags (crypto)");
  });

  it("[directory-search-tool-drops-speculative-assumptions] ignores speculative model assumptions when the filters already map to catalog-backed values", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        total_count: 1,
        profiles: [
          {
            author_handle: "latebuddha",
            twitter_name: "Late Buddha",
            profile_image_url: null,
            primary_profession: "founder/ceo",
            profession: "founder/ceo",
            followers_count: 3210,
            quality_score: 77,
            tags: ["vc"],
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const tool = createSearchDirectoryTool("Bearer test", BASE_CATALOG) as any;

    const result = await tool.execute({
      summary: "Find VCs",
      assumptions: ["Assuming 'vc' tag exists"],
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
    expect(result.search.assumptions).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("[directory-search-tool-rejects-missing-tags-catalog] rejects strict categorical fields when their catalog is unavailable", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        total_count: 1,
        profiles: [
          {
            author_handle: "cryptobuilder",
            twitter_name: "Crypto Builder",
            profile_image_url: null,
            primary_profession: "founder/ceo",
            profession: "founder/ceo",
            followers_count: 25000,
            quality_score: 81,
            tags: ["crypto"],
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const tool = createSearchDirectoryTool("Bearer test", SPARSE_CATALOG) as any;

    const result = await tool.execute({
      summary: "Find crypto accounts",
      assumptions: [],
      filters: [
        {
          kind: "categorical",
          fieldId: "tags",
          operator: "includes_any",
          values: ["crypto"],
        },
      ],
    });

    expect(result.success).toBe(false);
    expect(result.message).toContain("temporarily unavailable");
    expect(result.message).toContain("Tags");
    expect(fetchMock).toHaveBeenCalledTimes(0);
  });

  it("[directory-search-tool-rejects-hidden-fields] rejects filters that are not enabled for assistant-driven directory search", async () => {
    const tool = createSearchDirectoryTool("Bearer test", BASE_CATALOG) as any;

    const result = await tool.execute({
      summary: "Find people at Paradigm",
      assumptions: [],
      filters: [
        {
          kind: "categorical",
          fieldId: "company",
          operator: "includes_any",
          values: ["paradigm"],
        },
      ],
    });

    expect(result.success).toBe(false);
    expect(result.message).toContain("not enabled");
  });

  it("[directory-search-tool-rejects-field-level-catalog-gaps] rejects strict categorical filters when that field catalog is missing even if other fields loaded", async () => {
    const tool = createSearchDirectoryTool(
      "Bearer test",
      PARTIAL_DYNAMIC_CATALOG
    ) as any;

    const result = await tool.execute({
      summary: "Find founders",
      assumptions: [],
      filters: [
        {
          kind: "categorical",
          fieldId: "profession",
          operator: "includes_any",
          values: ["founder/ceo"],
        },
      ],
    });

    expect(result.success).toBe(false);
    expect(result.message).toContain("temporarily unavailable");
    expect(result.message).toContain("Profession");
  });
});
