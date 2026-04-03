import {
  DIRECTORY_AUTH_REQUIRED_MESSAGE,
  createDirectoryAuthRequiredError,
  isDirectoryAuthError,
  shouldRetryDirectoryRequest,
} from "@/features/directory/api/auth";

describe("directory api auth helpers", () => {
  it("[directory-api-auth-required-error] creates and recognizes the explicit missing-session error", () => {
    const error = createDirectoryAuthRequiredError();

    expect(error.message).toBe(DIRECTORY_AUTH_REQUIRED_MESSAGE);
    expect(isDirectoryAuthError(error)).toBe(true);
  });

  it("[directory-api-auth-retry-policy] does not retry auth failures and only retries non-auth failures once", () => {
    expect(
      shouldRetryDirectoryRequest(
        0,
        new Error("Invalid authentication credentials"),
      ),
    ).toBe(false);
    expect(
      shouldRetryDirectoryRequest(0, new Error("No authentication token found")),
    ).toBe(false);
    expect(
      shouldRetryDirectoryRequest(0, new Error("HTTP 500")),
    ).toBe(true);
    expect(
      shouldRetryDirectoryRequest(1, new Error("HTTP 500")),
    ).toBe(false);
  });
});
