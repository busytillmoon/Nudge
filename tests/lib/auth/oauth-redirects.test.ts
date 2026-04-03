import { getOAuthRedirectUrls } from "@/lib/auth/context/auth-context";

describe("getOAuthRedirectUrls", () => {
  it("[auth-oauth-redirects-absolute-origin] builds absolute callback URLs from the active browser origin", () => {
    expect(getOAuthRedirectUrls("http://localhost:3000")).toEqual({
      redirectUrl: "http://localhost:3000/sso-callback",
      redirectUrlComplete: "http://localhost:3000/",
    });

    expect(getOAuthRedirectUrls("http://localhost:3000/")).toEqual({
      redirectUrl: "http://localhost:3000/sso-callback",
      redirectUrlComplete: "http://localhost:3000/",
    });
  });

  it("[auth-oauth-redirects-relative-fallback] falls back to relative paths when the browser origin is unavailable", () => {
    expect(getOAuthRedirectUrls(undefined)).toEqual({
      redirectUrl: "/sso-callback",
      redirectUrlComplete: "/",
    });
  });
});
