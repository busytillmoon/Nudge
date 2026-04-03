function normalizePathname(pathname?: string | null) {
  if (!pathname) return "/";
  return pathname.trim() || "/";
}

export function isProfileSummaryRoute(pathname?: string | null) {
  const normalized = normalizePathname(pathname);
  return (
    normalized === "/profile-summary" ||
    normalized.startsWith("/profile-summary/") ||
    normalized === "/profile-dna" ||
    normalized.startsWith("/profile-dna/")
  );
}

export function isDirectoryRoute(pathname?: string | null) {
  const normalized = normalizePathname(pathname);
  return normalized === "/directory" || normalized.startsWith("/directory/");
}

export function shouldBypassDevAuthForPath(
  pathname?: string | null,
  nodeEnv: string | undefined = process.env.NODE_ENV
) {
  return nodeEnv === "development" && isDirectoryRoute(pathname);
}
