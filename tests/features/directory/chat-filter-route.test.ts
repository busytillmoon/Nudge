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

describe("directory chat-filter route", () => {
  beforeEach(() => {
    vi.resetModules();
    mocks.generateObject.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("[directory-chat-filter-route-missing-query] returns 400 for missing query text", async () => {
    const { POST } = await import("@/app/api/directory/chat-filter/route");
    const request = new Request("http://localhost/api/directory/chat-filter", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({ query: "   " }),
    });

    const response = await POST(request);

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual(
      expect.objectContaining({
        message: "Ask for the accounts you want to see.",
      })
    );
  });

  it("[directory-chat-filter-route-rejects-hidden-fields] rejects fields that are outside the agent-exposed directory surface", async () => {
    mocks.generateObject.mockResolvedValue({
      object: {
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
      },
    });

    const { POST } = await import("@/app/api/directory/chat-filter/route");
    const request = new Request("http://localhost/api/directory/chat-filter", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        query: "Find people at Paradigm",
        availableOptions: {
          tags: [{ value: "vc", label: "VC" }],
        },
      }),
    });

    const response = await POST(request);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(
      expect.objectContaining({
        search: null,
        message: expect.stringContaining("not enabled"),
      })
    );
  });

  it("[directory-chat-filter-route-rejects-field-level-catalog-gaps] rejects strict categorical filters when that field catalog is missing", async () => {
    mocks.generateObject.mockResolvedValue({
      object: {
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
      },
    });

    const { POST } = await import("@/app/api/directory/chat-filter/route");
    const request = new Request("http://localhost/api/directory/chat-filter", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        query: "Find founders",
        availableOptions: {
          tags: [{ value: "vc", label: "VC" }],
          profession: [],
        },
      }),
    });

    const response = await POST(request);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(
      expect.objectContaining({
        search: null,
        message: expect.stringContaining("temporarily unavailable"),
      })
    );
  });
});
