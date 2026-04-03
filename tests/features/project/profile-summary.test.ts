import { getProjectProfileSummaryData } from "@/features/project/api/profile-summary";

describe("project profile summary adapter", () => {
  it("[project-profile-summary-unknown-handle-does-not-clone-dopamyn] returns an empty public summary for unknown handles instead of reusing Dopamyn data", () => {
    const summary = getProjectProfileSummaryData("innitgoldie");

    expect(summary.handle).toBe("innitgoldie");
    expect(summary.one_line_description).toBeNull();
    expect(summary.narratives).toEqual([]);
    expect(summary.core_technology?.product_ecosystem).toEqual([]);
    expect(summary.market_strength?.industry_recognition).toBeNull();
  });

  it("[project-profile-summary-dopamyn-seed-stays-available] keeps the curated Dopamyn seed data for the canonical Dopamyn handle", () => {
    const summary = getProjectProfileSummaryData("dopamyn_fun");

    expect(summary.handle).toBe("dopamyn_fun");
    expect(summary.one_line_description).toContain("AI-powered marketing copilot");
    expect(summary.narratives).toContain("aiagent");
  });
});
