import { DOPAMYN_DIRECT_LINKS } from "@/lib/sidebar-nav";

describe("dopamyn sidebar nav", () => {
  it("[sidebar-nav-excludes-legacy-chat] removes the legacy Chat direct link so the agent workspace only appears once in the Dopamyn sidebar", () => {
    expect(DOPAMYN_DIRECT_LINKS).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "chat",
        }),
      ])
    );
  });

  it("[sidebar-nav-keeps-new-session-entry] keeps New Session as the single primary direct link into the Dopamyn chat workspace", () => {
    expect(DOPAMYN_DIRECT_LINKS).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "new-agent",
          label: "New Session",
          href: "/agents?newAgent=1",
        }),
      ])
    );
  });

  it("[sidebar-nav-excludes-profile-dna] keeps Profile DNA out of the primary direct links so it can live under My data", () => {
    expect(DOPAMYN_DIRECT_LINKS).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "profile-dna",
        }),
      ])
    );
  });
});
