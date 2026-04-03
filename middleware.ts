import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { APP_URL } from "@/lib/constants";
import {
  isProfileSummaryRoute,
  shouldBypassDevAuthForPath,
} from "@/lib/auth/middleware-routes";

const isPublicRoute = createRouteMatcher([
  "/",
  "/sso-callback(.*)",
  "/studio/campaigns(.*)",
  "/communities(.*)",
  "/inactive-kols(.*)",
  "/competitors/audience(.*)",
  "/studio(.*)",
  "/projects(.*)",
  "/claim(.*)",
  "/api/(.*)",
]);

export default clerkMiddleware(async (auth, request) => {
  const { pathname, searchParams } = new URL(request.url);
  const shouldBypassAuth = shouldBypassDevAuthForPath(pathname);
  const isProfileSummaryPublicRoute = isProfileSummaryRoute(pathname);

  if (!isPublicRoute(request) && !isProfileSummaryPublicRoute && !shouldBypassAuth) {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  const referralCode = searchParams.get("referral_code");

  const response = NextResponse.next();

  // Set Cross-Origin-Opener-Policy header to allow OAuth redirects
  if (!response.headers.has("Cross-Origin-Opener-Policy")) {
    response.headers.set("Cross-Origin-Opener-Policy", "unsafe-none");
  }

  const requestUrl = new URL(request.url);
  const baseUrl = requestUrl.origin || APP_URL || `https://${request.headers.get("host")}`;
  const previewVersion = searchParams.get("ogv") || "2";

  // Ensure any referral URL gets the referral OG card, regardless of pathname.
  if (referralCode) {
    response.headers.set(
      "x-og-image",
      `${baseUrl}/api/og?referral_code=${encodeURIComponent(referralCode)}&v=${encodeURIComponent(
        previewVersion
      )}`
    );
  } else if (pathname === "/") {
    response.headers.set("x-og-image", `${baseUrl}/api/og`);
  }

  return response;
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
