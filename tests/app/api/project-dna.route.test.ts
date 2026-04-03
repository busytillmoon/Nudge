import { GET } from "@/app/api/project-dna/[handle]/route";

const mocks = vi.hoisted(() => ({
  fetchProjectDnaSummaryFromService: vi.fn(),
}));

vi.mock("@/features/project/api/project-dna", () => ({
  fetchProjectDnaSummaryFromService: mocks.fetchProjectDnaSummaryFromService,
}));

describe("project dna route", () => {
  beforeEach(() => {
    mocks.fetchProjectDnaSummaryFromService.mockReset();
  });

  it("[project-dna-route-returns-normalized-summary] returns the normalized Project DNA payload from the upstream service adapter", async () => {
    mocks.fetchProjectDnaSummaryFromService.mockResolvedValue({
      handle: "dopamyn_fun",
      narratives: ["aiagent"],
      one_line_description: "Live Project DNA summary",
    });

    const response = await GET(new Request("http://localhost/api/project-dna/dopamyn_fun"), {
      params: Promise.resolve({ handle: "dopamyn_fun" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      handle: "dopamyn_fun",
      narratives: ["aiagent"],
      one_line_description: "Live Project DNA summary",
    });
  });

  it("[project-dna-route-maps-not-found] returns 404 when the upstream Project DNA service has no summary for the handle", async () => {
    mocks.fetchProjectDnaSummaryFromService.mockResolvedValue(null);

    const response = await GET(new Request("http://localhost/api/project-dna/missing_project"), {
      params: Promise.resolve({ handle: "missing_project" }),
    });

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: "No Project DNA found for missing_project",
    });
  });
});
