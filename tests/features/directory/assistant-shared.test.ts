import { buildDirectoryAssistantHref } from "@/features/directory/assistant/shared";

describe("directory assistant shared helpers", () => {
  it("[directory-assistant-href-targets-results-view] sends assistant-built searches to the results route instead of the overview page", () => {
    expect(
      buildDirectoryAssistantHref({
        tags: "vc",
        entityType: "organization",
      })
    ).toBe("/directory/all?tags=vc&entityType=organization");

    expect(buildDirectoryAssistantHref({})).toBe("/directory/all");
  });
});
