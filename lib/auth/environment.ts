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
