import { buildProfileDNA } from "@/features/profile-dna/model";

describe("buildProfileDNA", () => {
  it("[profile-dna-model-ready-execution] marks richly populated profiles as ready for execution", () => {
    const dna = buildProfileDNA({
      user: {
        name: "Dopamyn",
        x_handle: "dopamyn",
        followers: 12400,
        smart_followers: 321,
        engagement_score: 7.2,
        mindshare: 0.42,
        evm_wallet: "0xabc123",
      } as never,
      onboarding: {
        role: "founder",
        flowType: "brand",
        goals: ["launch a campaign"],
        affiliationProject: "Dopamyn",
        socialLinks: {
          website: "https://dopamyn.ai",
          telegram: "dopamyn",
        },
        token: {
          ticker: "DOPE",
          blockchain: "base",
          tokenStatus: "pre-tge",
        },
      } as never,
    });

    expect(dna.readinessLabel).toBe("Ready for execution");
    expect(dna.readinessTone).toBe("green");
    expect(dna.coveragePercent).toBeGreaterThanOrEqual(80);
    expect(dna.primaryGap).toBe("No critical gaps");
    expect(dna.headline).toContain("@dopamyn");
    expect(dna.headline.toLowerCase()).toContain("founder");
    expect(dna.sections.find((section) => section.id === "execution-readiness")?.status).toBe(
      "complete"
    );
  });

  it("[profile-dna-model-priority-gap] prioritizes missing persona and signal gaps for thin profiles", () => {
    const dna = buildProfileDNA({
      user: {
        x_handle: "dopamyn",
      } as never,
      onboarding: null,
    });

    expect(dna.readinessLabel).toBe("Thin profile");
    expect(dna.primaryGap).toBe("Primary persona");
    expect(dna.missingCritical).toContain("Market context");
    expect(dna.missingCritical).toContain("Audience signal");
    expect(dna.headline).toBe(
      "@dopamyn has account signal, but the core role and market story are still thin."
    );
    expect(dna.sections.find((section) => section.id === "identity")?.status).toBe(
      "partial"
    );
  });
});
