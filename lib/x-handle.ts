const X_HANDLE_PATTERN = /^[A-Za-z0-9_]{1,15}$/;

export function normalizeXHandle(value?: string | null): string {
  return (value || "").trim().replace(/^@+/, "");
}

export function formatXHandle(value?: string | null): string {
  const handle = normalizeXHandle(value);
  return handle ? `@${handle}` : "";
}

export function isValidXHandle(value?: string | null): boolean {
  const handle = normalizeXHandle(value);
  return X_HANDLE_PATTERN.test(handle);
}
