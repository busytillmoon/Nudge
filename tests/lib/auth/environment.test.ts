import {
  getClerkLocalDevSetupMessage,
  isLocalAuthBlockedOnLocalhost,
  isLoopbackHostname,
  isProductionClerkPublishableKey,
  LOCALHOST_PRODUCTION_CLERK_MESSAGE,
  MISSING_CLERK_PUBLISHABLE_KEY_MESSAGE,
} from "@/lib/auth/environment";

describe("auth environment guards", () => {
  it("[auth-environment-loopback-detection] detects loopback hostnames used for local development", () => {
    expect(isLoopbackHostname("localhost")).toBe(true);
    expect(isLoopbackHostname("127.0.0.1")).toBe(true);
    expect(isLoopbackHostname("::1")).toBe(true);
    expect(isLoopbackHostname("app.dopamyn.fun")).toBe(false);
  });

  it("[auth-environment-production-key-detection] distinguishes production Clerk publishable keys from test keys", () => {
    expect(isProductionClerkPublishableKey("pk_live_example")).toBe(true);
    expect(isProductionClerkPublishableKey("pk_test_example")).toBe(false);
    expect(isProductionClerkPublishableKey(undefined)).toBe(false);
  });

  it("[auth-environment-localhost-production-block] blocks localhost auth only when a production Clerk key is active", () => {
    expect(
      isLocalAuthBlockedOnLocalhost({
        hostname: "localhost",
        publishableKey: "pk_live_example",
      })
    ).toBe(true);

    expect(
      isLocalAuthBlockedOnLocalhost({
        hostname: "localhost",
        publishableKey: "pk_test_example",
      })
    ).toBe(false);

    expect(LOCALHOST_PRODUCTION_CLERK_MESSAGE).toContain("pk_live");
  });

  it("[auth-environment-clerk-local-setup-message] surfaces missing key and localhost production key issues", () => {
    expect(getClerkLocalDevSetupMessage({ publishableKey: "", hostname: "localhost" })).toBe(
      MISSING_CLERK_PUBLISHABLE_KEY_MESSAGE,
    );
    expect(
      getClerkLocalDevSetupMessage({ publishableKey: "   ", hostname: "localhost" }),
    ).toBe(MISSING_CLERK_PUBLISHABLE_KEY_MESSAGE);
    expect(
      getClerkLocalDevSetupMessage({
        publishableKey: "pk_live_xxxxxxxxxxxxxxxx",
        hostname: "localhost",
      }),
    ).toBe(LOCALHOST_PRODUCTION_CLERK_MESSAGE);
    expect(
      getClerkLocalDevSetupMessage({
        publishableKey: "pk_test_xxxxxxxxxxxxxxxx",
        hostname: "localhost",
      }),
    ).toBeNull();
    expect(
      getClerkLocalDevSetupMessage({
        publishableKey: "pk_test_xxxxxxxxxxxxxxxx",
        hostname: "app.example.com",
      }),
    ).toBeNull();
  });
});
