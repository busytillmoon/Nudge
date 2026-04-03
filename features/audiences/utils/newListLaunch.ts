type SearchParamsLike = Pick<URLSearchParams, "toString"> | null | undefined;

const NEW_LIST_BASE_PATH = "/saved-by-you";

export function buildCreateListLaunchHref(
  pathname: string | null | undefined,
  searchParams: SearchParamsLike
): string {
  const params = new URLSearchParams();
  params.set("create", "1");

  if (pathname) {
    const query = searchParams?.toString() ?? "";
    const origin = query ? `${pathname}?${query}` : pathname;
    params.set("origin", origin);
  }

  return `${NEW_LIST_BASE_PATH}?${params.toString()}`;
}

export function resolveCreateListOrigin(
  originParam: string | null | undefined
): string | null {
  if (!originParam) return null;
  if (!originParam.startsWith("/") || originParam.startsWith("//")) return null;
  if (originParam.includes("://")) return null;

  try {
    const parsed = new URL(originParam, "http://localhost");
    parsed.searchParams.delete("create");
    parsed.searchParams.delete("origin");

    const query = parsed.searchParams.toString();
    return `${parsed.pathname}${query ? `?${query}` : ""}${parsed.hash}`;
  } catch {
    return null;
  }
}

