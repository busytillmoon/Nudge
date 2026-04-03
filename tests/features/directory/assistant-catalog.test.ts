import { describe, expect, it } from "vitest";
import {
  buildAssistantCatalog,
  hasUsableAssistantCatalog,
} from "@/features/agent/catalog";

describe("assistant catalog builder", () => {
  it("[directory-assistant-catalog-merges-filter-options] merges common-followers and event filter payloads into the searchable assistant catalog", () => {
    const catalog = buildAssistantCatalog(
      {
        tags: ["ai_agent", "vc"],
        professions: ["founder/ceo"],
        profession: ["investor/vc"],
        departments: ["community/devrel"],
        projects: ["solana"],
        narratives: ["restaking"],
        locations: ["United States", "Singapore"],
      },
      {
        tags: ["project_member"],
        professions: ["events"],
        departments: ["marketing/cmo"],
        mega_events: [
          {
            mega_event: "token2049_singapore",
            mega_event_calender_api_id: "cal-token2049",
          },
        ],
      },
      {
        "cal-token2049": [
          {
            event_api_id: "evt-vc-breakfast",
            event_name: "VC Breakfast",
          },
        ],
      }
    );

    expect(catalog.asset_class?.map((option) => option.value)).toContain("defi");
    expect(catalog.tags?.map((option) => option.value)).toEqual([
      "ai_agent",
      "project_member",
      "vc",
    ]);
    expect(catalog.profession?.map((option) => option.value)).toEqual([
      "events",
      "founder/ceo",
      "investor/vc",
    ]);
    expect(catalog.department?.map((option) => option.value)).toEqual([
      "community/devrel",
      "marketing/cmo",
    ]);
    expect(catalog.location?.map((option) => option.value)).toEqual([
      "Singapore",
      "United States",
    ]);
    expect(catalog.mega_event).toEqual([
      { value: "cal-token2049", label: "Token2049 Singapore" },
    ]);
    expect(catalog.event).toEqual([
      { value: "evt-vc-breakfast", label: "VC Breakfast" },
    ]);
    expect(hasUsableAssistantCatalog(catalog)).toBe(true);
  });

  it("[directory-assistant-catalog-static-only-is-not-usable] treats static-only fallback options as an incomplete catalog so the live loader keeps retrying", () => {
    const catalog = buildAssistantCatalog(null, null, null);

    expect(catalog.entity_type?.map((option) => option.value)).toEqual([
      "organization",
      "person",
    ]);
    expect(catalog.tags).toEqual([]);
    expect(catalog.profession).toEqual([]);
    expect(hasUsableAssistantCatalog(catalog)).toBe(false);
  });

  it("[directory-assistant-catalog-ignores-malformed-events] skips malformed mega-event and event rows so one bad payload row cannot collapse catalog loading", () => {
    const catalog = buildAssistantCatalog(
      null,
      {
        mega_events: [
          {
            mega_event: "token2049_singapore",
            mega_event_calender_api_id: " cal-token2049 ",
          },
          {
            mega_event: "",
            mega_event_calender_api_id: "",
          } as any,
          null as any,
        ],
      },
      {
        "cal-token2049": [
          {
            event_api_id: " evt-vc-breakfast ",
            event_name: " VC Breakfast ",
          },
          {
            event_api_id: "",
            event_name: "Invalid Event",
          } as any,
          {
            event_api_id: "evt-missing-name",
            event_name: null,
          } as any,
        ],
        broken_group: null as any,
      } as any
    );

    expect(catalog.mega_event).toEqual([
      { value: "cal-token2049", label: "Token2049 Singapore" },
    ]);
    expect(catalog.event).toEqual([
      { value: "evt-vc-breakfast", label: "VC Breakfast" },
    ]);
    expect(hasUsableAssistantCatalog(catalog)).toBe(true);
  });
});
