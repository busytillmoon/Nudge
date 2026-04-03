const AUTH_ERROR_PATTERN =
  /invalid authentication credentials|authentication failed|token may be invalid|token may be expired|no authentication token|not authenticated|http 401/i;

export function isAuthenticationErrorMessage(message?: string | null): boolean {
  if (!message) return false;
  return AUTH_ERROR_PATTERN.test(message.toLowerCase());
}
