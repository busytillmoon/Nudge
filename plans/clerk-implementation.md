# Clerk Authentication — UI Implementation Guide

This document provides everything a UI/frontend developer needs to implement Clerk authentication and integrate with the Dopamyn backend API.

---

## 1. Overview

- **Backend auth**: The API expects a **Clerk session JWT** in the `Authorization: Bearer <token>` header on every authenticated request.
- **No custom JWT**: The backend does not issue its own tokens. All auth flows through Clerk.
- **Twitter sign-in**: Users sign in with Twitter (X) via Clerk. The backend links Clerk users to existing DB users automatically via webhooks.

---

## 2. Environment Variables (Frontend)

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_...
```

Use the same Clerk application keys as the backend. The publishable key is safe to expose; the secret key stays backend-only.

---

## 3. Clerk Setup (Dashboard)

1. **Twitter provider**: Enable Twitter (X) as a sign-in option.
2. **Session token customization**: Add custom claims to the session token so the backend can use them:
   - **Session token** → Customize → Add claims:
     - `x_handle`: `{{user.public_metadata.x_handle}}`
     - `x_id`: `{{user.public_metadata.x_id}}`
   - These are set when the user connects Twitter; they may be empty for new users until Twitter is linked.
3. **Webhook** (backend): Backend handles `user.created`, `user.updated`, `user.deleted` — no frontend action needed.

---

## 4. Installing Clerk (React / Next.js)

```bash
npm install @clerk/nextjs
```

Wrap your app with `ClerkProvider`:

```tsx
// app/layout.tsx (App Router)
import { ClerkProvider } from '@clerk/nextjs'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY!}>
      {children}
    </ClerkProvider>
  )
}
```

Use `<SignIn />` and `<SignOut />` components, or the headless hooks described below.

---

## 5. Getting the Session Token for API Calls

The backend expects the **Clerk session token** (JWT) on every authenticated request.

**React / Next.js:**

```tsx
import { useAuth } from '@clerk/nextjs'

function useApiFetch() {
  const { getToken } = useAuth()

  const apiFetch = async (path: string, options: RequestInit = {}) => {
    const token = await getToken()
    if (!token) throw new Error('Not authenticated')

    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    })
    return res
  }

  return apiFetch
}
```

**Important:** Use `getToken()` (or `session.getToken()`) — this returns the JWT the backend verifies. Do not send the raw session object.

---

## 6. Backend API Authentication

### Request format

```
Authorization: Bearer <clerk_session_token>
```

- The token is the JWT from `auth.getToken()` / `session.getToken()`.
- Do **not** prefix with `"Bearer "` in the token itself — only in the header value.

### Base URL

Use `NEXT_PUBLIC_API_URL` (or equivalent) for your backend, e.g. `https://api.example.com` or `http://localhost:8000`.

### CORS

The backend uses `ALLOWED_ORIGINS`. Ensure your frontend origin (e.g. `https://your-app.com` or `http://localhost:3000`) is in this env var.

---

## 7. Key Auth Endpoints

### `GET /auth/me`

Returns the current user from the backend DB.

**Response (200):** User object including `x_handle`, `clerk_user_id`, `twitter_connected`, profile data, etc.

**Response (202 Accepted):** "Account syncing - please retry in a moment"

- Occurs when the user just signed in and the webhook has not yet synced the user to the DB.
- **Action:** Retry after 1–2 seconds (e.g. with exponential backoff or a simple delay).

**Response (401):** Invalid or missing token.

### `GET /auth/clerk/social-accounts`

Returns connected social accounts (e.g. Twitter) for the current user.

---

## 8. Handling 202 (Account Syncing)

After sign-in, the backend may return **202 Accepted** because user sync via webhook is still in progress.

**Recommended flow:**

1. Call `GET /auth/me` with the Clerk token.
2. If 202: show "Setting up your account..." and retry after ~1.5s.
3. Repeat up to 3–5 times.
4. If still 202: show "This is taking longer than usual. Please refresh."

Example:

```tsx
async function fetchCurrentUser() {
  const token = await getToken()
  if (!token) return null

  let attempt = 0
  const maxAttempts = 5

  while (attempt < maxAttempts) {
    const res = await fetch(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (res.ok) return res.json()
    if (res.status === 202) {
      await new Promise((r) => setTimeout(r, 1500))
      attempt++
      continue
    }
    throw new Error('Auth failed')
  }

  throw new Error('Account sync timed out')
}
```

---

## 9. Twitter Connection Requirement

Some features (quests, rewards, campaigns, tweet verification) require Twitter to be connected. If it is not, the backend returns **403** with:

```json
{
  "detail": "Twitter connection required for this action. Please connect your Twitter account in settings."
}
```

**UI behavior:**

- Show a clear message and a CTA to connect Twitter in Clerk (e.g. account/settings).
- Twitter connection is done through Clerk, not a custom backend flow.

---

## 10. Sign-In / Sign-Out Flow

**Sign in:**

- Use Clerk’s `<SignIn />` or a custom flow with Clerk’s redirect/callback.
- Ensure Twitter is the primary or available sign-in option.

**Sign out:**

- Use Clerk’s `<SignOut />` or `signOut()` from `useClerk()`.

**After sign-in:**

1. Clerk sets the session and the user is “signed in” from Clerk’s perspective.
2. Your app calls `GET /auth/me` with the token.
3. If 202, retry as described above.
4. Once 200, use the returned user data for the app state.

---

## 11. Protecting Routes

Use Clerk’s auth helpers to protect routes:

**Next.js App Router:**

```tsx
import { authMiddleware } from '@clerk/nextjs'

export default authMiddleware({
  publicRoutes: ['/', '/public-page'],
  // All other routes require sign-in
})
```

**React (client):**

```tsx
import { useAuth } from '@clerk/nextjs'

function ProtectedPage() {
  const { isSignedIn, isLoaded } = useAuth()

  if (!isLoaded) return <Spinner />
  if (!isSignedIn) return <Redirect to="/" />
  return <YourContent />
}
```

---

## 12. API Client Pattern

Centralize API calls with a shared client that attaches the Clerk token:

```tsx
// lib/api.ts
const API_URL = process.env.NEXT_PUBLIC_API_URL!

export async function apiClient(
  path: string,
  token: string | null,
  options: RequestInit = {}
): Promise<Response> {
  if (!token) throw new Error('Not authenticated')

  return fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  })
}

// Usage in client component:
// const { getToken } = useAuth()
// const token = await getToken()
// const res = await apiClient('/auth/me', token)
```

---

## 13. Response Structure

The backend wraps responses in:

```json
{
  "data": { ... },
  "message": "User fetched successfully"
}
```

For `GET /auth/me`, `data` contains the user object.

---

## 14. Checklist for UI Agent

- [ ] Install `@clerk/nextjs` and wrap app with `ClerkProvider`
- [ ] Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` in env
- [ ] Configure Twitter sign-in in Clerk Dashboard
- [ ] Customize session token with `x_handle` and `x_id` claims (Clerk Dashboard)
- [ ] Use `getToken()` to obtain the JWT for API calls
- [ ] Attach `Authorization: Bearer <token>` to all authenticated API requests
- [ ] Handle 202 from `GET /auth/me` with retry logic
- [ ] Handle 403 “Twitter connection required” with a clear CTA to connect Twitter
- [ ] Ensure frontend origin is in backend `ALLOWED_ORIGINS`
- [ ] Protect routes that require authentication

---

## 15. Reference: Backend Behavior

| Scenario                     | Backend response                             |
|-----------------------------|-----------------------------------------------|
| Valid token, user synced     | 200 + user data                              |
| Valid token, user syncing   | 202 “Account syncing - please retry”         |
| Invalid/expired token       | 401 Unauthorized                             |
| No token on protected route  | 401 Unauthorized                             |
| Twitter required, not linked | 403 “Twitter connection required…”           |

---

## 16. X (Twitter) Login — Use x.com + User Info Proxy

### The Problem

Clerk's built-in X OAuth sends users to `twitter.com`; X now stores cookies on `x.com`. Also, X's User Info API returns nested `{ data: { id, username, ... } }` which Clerk's attribute mapping doesn't handle well.

### Fix: Custom X Provider + User Info Proxy

**1. User Info Proxy** (already in codebase)

`app/api/auth/x-user-info/route.ts` proxies X's `/2/users/me` and flattens the response to OIDC-style claims (`sub`, `preferred_username`, `name`, `picture`).

**2. Clerk Dashboard** → Custom X provider (key: `oauth_custom_x`):

| Field | Value |
|-------|-------|
| Authorization URL | `https://x.com/i/oauth2/authorize` |
| Token URL | `https://api.x.com/2/oauth2/token` |
| **User Info URL** | `https://app.dopamyn.fun/api/auth/x-user-info` (prod) or ngrok URL for local |
| Client ID / Secret | From X Developer Portal |
| Scopes | `users.read tweet.read offline.access` |
| PKCE | Enable |

**3. Attribute mapping:**
- User ID → `sub`
- Username → `preferred_username`
- Full name → `name`
- Avatar URL → `picture`

**4. Backend** `clerk_webhooks.py` recognizes `oauth_custom_x` and `custom_x` as Twitter providers.

---

## 17. Links

- [Clerk Docs](https://clerk.com/docs)
- [Clerk React/Next.js](https://clerk.com/docs/quickstarts/nextjs)
- [Clerk Session Token](https://clerk.com/docs/backend-requests/making/custom-session-token)
