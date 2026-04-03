function normalizePathname(pathname?: string | null) {
  if (!pathname) return "/";
  return pathname.trim() || "/";
}

export function isProfileSummaryRoute(_pathname?: string | null) {
  return false;
}

export function isDirectoryRoute(_pathname?: string | null) {
  return false;
}

export function shouldBypassDevAuthForPath(
  _pathname?: string | null,
  _nodeEnv: string | undefined = process.env.NODE_ENV
) {
  return false;
}
