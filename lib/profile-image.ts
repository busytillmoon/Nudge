export function getBestProfileImageUrl(url?: string | null): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const isXAvatarHost = host.includes("twimg.com");

    if (!isXAvatarHost) return trimmed;

    // Upgrade common low-res X avatar filename suffixes.
    parsed.pathname = parsed.pathname
      .replace(
        /_(normal|bigger|mini|200x200|96x96|73x73|48x48)(\.(jpg|jpeg|png|webp))$/i,
        "_400x400$2"
      )
      .replace(/_(normal|bigger|mini|200x200|96x96|73x73|48x48)$/i, "_400x400");

    // Upgrade query-size variants only when X already provides a `name` param.
    // Adding `name=large` to classic `/profile_images/..._normal.jpg` URLs can 404.
    const name = parsed.searchParams.get("name");
    if (name) {
      const normalizedName = name.toLowerCase();
      if (["normal", "small", "bigger", "mini"].includes(normalizedName)) {
        parsed.searchParams.set("name", "large");
      }
    }

    return parsed.toString();
  } catch {
    // Fallback for malformed URLs.
    return trimmed
      .replace(
        /_(normal|bigger|mini|200x200|96x96|73x73|48x48)(\.(jpg|jpeg|png|webp))/i,
        "_400x400$2"
      )
      .replace(/([?&])name=(normal|small|bigger|mini)\b/i, "$1name=large");
  }
}

const PROFILE_IMAGE_KEYS = new Set([
  "profile_image_url",
  "profileImage",
  "profile_image",
]);

/**
 * Recursively upgrade profile image URL fields in API payloads.
 * Mutates objects/arrays in place and also returns the same reference.
 */
export function normalizeProfileImageUrlsDeep<T>(input: T): T {
  if (input == null) return input;
  if (typeof input !== "object") return input;

  const seen = new WeakSet<object>();

  const visit = (value: unknown) => {
    if (!value || typeof value !== "object") return;
    if (seen.has(value as object)) return;
    seen.add(value as object);

    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }

    const record = value as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      const currentValue = record[key];

      if (PROFILE_IMAGE_KEYS.has(key) && typeof currentValue === "string") {
        record[key] = getBestProfileImageUrl(currentValue) ?? currentValue;
        continue;
      }

      visit(currentValue);
    }
  };

  visit(input);
  return input;
}
