import { isAuthenticationErrorMessage } from "@/lib/auth-error";

export const DIRECTORY_AUTH_REQUIRED_MESSAGE =
  "Sign in to load live directory data.";

export function createDirectoryAuthRequiredError() {
  return new Error(DIRECTORY_AUTH_REQUIRED_MESSAGE);
}

export function isDirectoryAuthError(error: unknown) {
  if (!(error instanceof Error)) return false;

  return (
    error.message === DIRECTORY_AUTH_REQUIRED_MESSAGE ||
    isAuthenticationErrorMessage(error.message)
  );
}

export function shouldRetryDirectoryRequest(
  failureCount: number,
  error: unknown,
) {
  if (isDirectoryAuthError(error)) return false;
  return failureCount < 1;
}
