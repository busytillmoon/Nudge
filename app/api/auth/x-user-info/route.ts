/**
 * Proxy for X (Twitter) User Info — used by Clerk's custom OAuth provider.
 *
 * X's GET /2/users/me returns nested { data: { id, username, name, ... } }.
 * Clerk's attribute mapping expects flat OIDC-style claims. This proxy:
 * 1. Receives Clerk's request (Authorization: Bearer <access_token>)
 * 2. Fetches from X API
 * 3. Flattens to OIDC-style claims plus extra profile fields we can reuse later
 *
 * In Clerk Dashboard → Custom X provider → User Info URL:
 * https://app.dopamyn.fun/api/auth/x-user-info
 * (or http://localhost:3000/api/auth/x-user-info for local dev with ngrok)
 *
 * Attribute mapping: User ID → sub, Username → preferred_username,
 * Full name → name, Avatar URL → picture
 */
import { NextRequest, NextResponse } from "next/server";
import { getBestProfileImageUrl } from "@/lib/profile-image";

const X_USER_ME_URL =
  "https://api.x.com/2/users/me?user.fields=id,username,name,profile_image_url,description,location,public_metrics,verified,created_at,url,protected";

export async function GET(request: NextRequest) {
  const auth = request.headers.get("Authorization");
  if (!auth) {
    return NextResponse.json({ error: "Missing Authorization header" }, { status: 401 });
  }

  try {
    const res = await fetch(X_USER_ME_URL, {
      headers: {
        Authorization: auth,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("[x-user-info] X API error:", res.status, text);
      return NextResponse.json(
        { error: "X API request failed" },
        { status: res.status }
      );
    }

    const json = (await res.json()) as {
      data?: {
        id?: string;
        username?: string;
        name?: string;
        profile_image_url?: string;
        description?: string;
        location?: string;
        verified?: boolean;
        created_at?: string;
        url?: string;
        protected?: boolean;
        public_metrics?: {
          followers_count?: number;
          following_count?: number;
          tweet_count?: number;
          listed_count?: number;
        };
      };
    };
    const d = json?.data;

    if (!d?.id) {
      console.error("[x-user-info] Invalid X response:", json);
      return NextResponse.json(
        { error: "Invalid X user response" },
        { status: 400 }
      );
    }

    // Flatten to OIDC-style claims for Clerk attribute mapping.
    // Extra profile fields are included as best-effort data for downstream syncs.
    const flattened = {
      sub: String(d.id),
      x_id: String(d.id),
      preferred_username: d.username || "",
      username: d.username || "",
      name: d.name || d.username || "",
      picture:
        getBestProfileImageUrl(d.profile_image_url) ??
        d.profile_image_url ??
        "",
      description: d.description || "",
      location: d.location || "",
      verified: d.verified ?? false,
      is_verified: d.verified ?? false,
      created_at: d.created_at || "",
      url: d.url || "",
      protected: d.protected ?? false,
      public_metrics: d.public_metrics || null,
      x_public_metrics: d.public_metrics || null,
    };

    console.log("[x-user-info] Flattened X profile payload", {
      username: flattened.username,
      x_id: flattened.x_id,
      is_verified: flattened.is_verified,
      location: flattened.location,
      public_metrics: flattened.public_metrics,
    });

    return NextResponse.json(flattened);
  } catch (error) {
    console.error("[x-user-info] Proxy error:", error);
    return NextResponse.json(
      { error: "User info fetch failed" },
      { status: 500 }
    );
  }
}
