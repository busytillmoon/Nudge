import {
  isProfileSummaryRoute,
  isDirectoryRoute,
  shouldBypassDevAuthForPath,
} from "@/lib/auth/middleware-routes";

describe("auth middleware route guards", () => {
  it("[auth-middleware-directory-dev-bypass] bypasses auth for directory routes in development", () => {
    expect(isDirectoryRoute("/directory")).toBe(true);
    expect(isDirectoryRoute("/directory/all")).toBe(true);
    expect(isDirectoryRoute("/directory/companies")).toBe(true);

    expect(shouldBypassDevAuthForPath("/directory", "development")).toBe(true);
    expect(shouldBypassDevAuthForPath("/directory/all", "development")).toBe(
      true
    );
    expect(
      shouldBypassDevAuthForPath("/directory/companies", "development")
    ).toBe(true);
  });

  it("[auth-middleware-directory-prod-protected] keeps directory auth-enabled outside development and does not bypass unrelated routes", () => {
    expect(shouldBypassDevAuthForPath("/directory", "production")).toBe(false);
    expect(shouldBypassDevAuthForPath("/directory/all", "test")).toBe(false);
    expect(shouldBypassDevAuthForPath("/subscription", "development")).toBe(
      false
    );
    expect(isDirectoryRoute("/subscription")).toBe(false);
  });

  it("[auth-middleware-profile-summary-public] treats profile-summary and legacy profile-dna routes as auth-optional public routes", () => {
    expect(isProfileSummaryRoute("/profile-summary")).toBe(true);
    expect(isProfileSummaryRoute("/profile-summary/overview")).toBe(true);
    expect(isProfileSummaryRoute("/profile-dna")).toBe(true);
    expect(isProfileSummaryRoute("/profile-dna/legacy")).toBe(true);
    expect(isProfileSummaryRoute("/profile-reports")).toBe(false);
  });
});
