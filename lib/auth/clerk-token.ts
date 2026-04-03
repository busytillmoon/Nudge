/**
 * Clerk token bridge for non-React code (e.g. axios interceptors).
 * ClerkAuthProvider calls setTokenGetter() synchronously during render,
 * then any code can call getClerkToken() to get the current session JWT.
 */

let tokenGetter: (() => Promise<string | null>) | null = null;

export function setTokenGetter(fn: () => Promise<string | null>) {
  tokenGetter = fn;
}

/**
 * Get the current Clerk session token.
 * If the token getter hasn't been set yet (provider still mounting),
 * waits briefly with retries to handle the race condition.
 */
export async function getClerkToken(): Promise<string | null> {
  if (!tokenGetter) {
    // Wait for the provider to mount and set the token getter
    for (let i = 0; i < 10; i++) {
      await new Promise((r) => setTimeout(r, 100));
      if (tokenGetter) break;
    }
    if (!tokenGetter) return null;
  }

  const token = await tokenGetter();

  // If token is null, Clerk session might still be loading — retry briefly
  if (!token) {
    for (let i = 0; i < 5; i++) {
      await new Promise((r) => setTimeout(r, 200));
      const retryToken = await tokenGetter();
      if (retryToken) return retryToken;
    }
  }

  return token;
}
