import { STUDIO_SECTIONS } from "@/components/Sidebar";

describe("Sidebar sections", () => {
  it("[sidebar-sections-remove-project-reports-and-outreach] removes the ICP coverage, target token buyers, and outreach entries from the studio sidebar configuration", () => {
    const allChildren = STUDIO_SECTIONS.flatMap((section) => section.children);

    expect(STUDIO_SECTIONS).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "icp-coverage",
        }),
      ]),
    );

    expect(allChildren).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "profile-reports-target-users",
          href: "/data-room/target-users",
        }),
        expect.objectContaining({
          id: "profile-reports-target-token-buyers",
          href: "/data-room/target-token-buyers",
        }),
        expect.objectContaining({
          id: "studio-outreach",
          href: "/studio/outreach",
        }),
      ]),
    );
  });

  it("[sidebar-sections-hide-leaderboard-your-campaigns] omits the Leaderboard and Your campaigns groups from the studio sidebar configuration", () => {
    const sectionIds = STUDIO_SECTIONS.map((section) => section.id);
    expect(sectionIds).not.toContain("studio-community");
    expect(sectionIds).not.toContain("studio-your-campaigns");
  });

  it("[sidebar-sections-hide-studio-campaigns-nav] omits the Campaigns link from the studio sidebar live campaigns group", () => {
    const allChildren = STUDIO_SECTIONS.flatMap((section) => section.children);
    expect(allChildren).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ id: "studio-campaigns" })]),
    );
  });
});
