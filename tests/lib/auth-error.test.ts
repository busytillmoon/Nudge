import { isAuthenticationErrorMessage } from "@/lib/auth-error";

describe("isAuthenticationErrorMessage", () => {
  it("[lib-auth-error-core-phrases] detects the canonical authentication failure phrases", () => {
    expect(isAuthenticationErrorMessage("Invalid authentication credentials")).toBe(true);
    expect(isAuthenticationErrorMessage("HTTP 401 while calling upstream")).toBe(true);
    expect(isAuthenticationErrorMessage("Token may be expired")).toBe(true);
    expect(isAuthenticationErrorMessage("No authentication token was provided")).toBe(true);
    expect(isAuthenticationErrorMessage("Authentication failed during refresh")).toBe(true);
  });

  it("[lib-auth-error-empty-message] returns false when the message is empty or unrelated", () => {
    expect(isAuthenticationErrorMessage("")).toBe(false);
    expect(isAuthenticationErrorMessage(undefined)).toBe(false);
    expect(isAuthenticationErrorMessage("Rate limit exceeded")).toBe(false);
  });
});
