export const LOCALHOST_PRODUCTION_CLERK_MESSAGE =
  "Localhost is using production Clerk keys, and Clerk blocks pk_live authentication on localhost. Use the test env for local auth, or run the app on a Dopamyn HTTPS subdomain instead of localhost.";

function normalizeHostname(hostname?: string | null) {
  return hostname?.trim().toLowerCase() ?? "";
}

export function isLoopbackHostname(hostname?: string | null) {
  const normalized = normalizeHostname(hostname);
  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "::1"
  );
}

export function isProductionClerkPublishableKey(
  publishableKey?: string | null
) {
  return (publishableKey ?? "").trim().startsWith("pk_live_");
}

export function isLocalAuthBlockedOnLocalhost(params: {
  hostname?: string | null;
  publishableKey?: string | null;
}) {
  return (
    isLoopbackHostname(params.hostname) &&
    isProductionClerkPublishableKey(params.publishableKey)
  );
}

export const MISSING_CLERK_PUBLISHABLE_KEY_MESSAGE =
  "Add NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY to .env.local. For localhost use Clerk test keys (pk_test_…). Match NEXT_PUBLIC_BASE_URL to your dev URL (for example http://localhost:3001) and add the same origin under Clerk Dashboard → redirect URLs / authorized origins.";

/**
 * Returns a user-facing explanation when X sign-in cannot work in local dev.
 * Null means no known static misconfiguration (OAuth may still fail if redirect URLs do not match).
 */
export function getClerkLocalDevSetupMessage(params: {
  publishableKey?: string | null;
  hostname: string;
}): string | null {
  const pk = params.publishableKey?.trim() ?? "";
  if (!pk) {
    return MISSING_CLERK_PUBLISHABLE_KEY_MESSAGE;
  }
  if (
    isLocalAuthBlockedOnLocalhost({
      hostname: params.hostname,
      publishableKey: pk,
    })
  ) {
    return LOCALHOST_PRODUCTION_CLERK_MESSAGE;
  }
  return null;
}
