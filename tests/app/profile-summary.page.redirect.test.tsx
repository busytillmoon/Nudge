import ProfileSummaryLegacyPage from "@/app/profile-summary/page";

const mocks = vi.hoisted(() => ({
  redirect: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
}));

describe("profile-summary route", () => {
  beforeEach(() => {
    mocks.redirect.mockReset();
  });

  it("[profile-summary-page-redirects-to-profile-dna] redirects the legacy profile-summary route to the canonical profile-dna page", () => {
    ProfileSummaryLegacyPage();

    expect(mocks.redirect).toHaveBeenCalledWith("/profile-dna");
  });
});
