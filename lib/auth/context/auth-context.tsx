"use client";

import React, { createContext, useContext, useMemo } from "react";
import {
  useAuth,
  useUser as useClerkUser,
  useClerk,
  useSignIn,
} from "@clerk/nextjs";
import { setTokenGetter } from "@/lib/auth/clerk-token";
import { getClerkLocalDevSetupMessage } from "@/lib/auth/environment";
import { getBestProfileImageUrl } from "@/lib/profile-image";

export interface TwitterUser {
  id: string;
  username: string;
  name: string;
  description?: string;
  profile_image_url?: string;
  verified?: boolean;
  verified_type?: string;
  is_identity_verified?: boolean;
  subscription_type?: string;
  location?: string;
  verified_followers_count?: string;
  public_metrics?: {
    followers_count?: number;
    following_count?: number;
    tweet_count?: number;
    listed_count?: number;
    like_count?: number;
    media_count?: number;
  };
}

interface TwitterAuthContextType {
  user: TwitterUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: () => void;
  logout: () => void;
  refreshUser: () => void;
}

const TwitterAuthContext = createContext<TwitterAuthContextType | undefined>(
  undefined,
);

export function ClerkAuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isSignedIn, isLoaded, getToken } = useAuth();
  const { user: clerkUser, isLoaded: isUserLoaded } = useClerkUser();
  const clerk = useClerk();
  const { signIn } = useSignIn();

  // Bridge Clerk's getToken to the token module so axios/non-React code can use it.
  // Set synchronously during render (not in useEffect) to avoid race conditions
  // where child components' effects fire before this parent's effect.
  setTokenGetter(getToken);

  // Map Clerk's Twitter/X external account to our TwitterUser type
  const twitterUser: TwitterUser | null = useMemo(() => {
    if (!clerkUser) return null;

    const xAccount = clerkUser.externalAccounts?.find(
      (a) => a.provider === "x" || a.provider === "twitter" || a.provider === "custom_x",
    );

    if (xAccount) {
      const resolvedProfileImage =
        getBestProfileImageUrl((xAccount as { imageUrl?: string }).imageUrl) ??
        getBestProfileImageUrl(clerkUser.imageUrl) ??
        undefined;
      return {
        id: xAccount.providerUserId || clerkUser.id,
        username: xAccount.username || "",
        name: clerkUser.fullName || xAccount.username || "",
        profile_image_url: resolvedProfileImage,
      };
    }

    // User is signed in but no Twitter/X connected
    return {
      id: clerkUser.id,
      username: "",
      name: clerkUser.fullName || "",
      profile_image_url:
        getBestProfileImageUrl(clerkUser.imageUrl) ?? clerkUser.imageUrl,
    };
  }, [clerkUser]);

  const login = () => {
    if (typeof window !== "undefined") {
      const block = getClerkLocalDevSetupMessage({
        publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
        hostname: window.location.hostname,
      });
      if (block) {
        console.warn("[auth] Sign-in blocked:", block);
        return;
      }
    }

    if (!isLoaded || !isUserLoaded) {
      console.warn(
        "[auth] Clerk is still loading; wait a moment and try again.",
      );
      return;
    }

    // Use clerk.client.signIn (the live Clerk singleton) rather than the React
    // hook's signIn, which in @clerk/react@6.x may be a limited wrapper object
    // that doesn't expose all methods like authenticateWithRedirect.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const si = (clerk as any).client?.signIn ?? signIn;
    if (!si) {
      console.error(
        "[auth] Clerk sign-in is unavailable. Check NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and the Clerk dashboard.",
      );
      return;
    }
    void si.authenticateWithRedirect({
      strategy: "oauth_custom_x",
      redirectUrl: "/sso-callback",
      redirectUrlComplete: "/sso-callback",
    });
  };

  const logout = () => {
    clerk.signOut();
  };

  const refreshUser = () => {
    clerkUser?.reload();
  };

  const value: TwitterAuthContextType = {
    user: twitterUser,
    isAuthenticated: !!isSignedIn,
    isLoading: !isLoaded || !isUserLoaded,
    login,
    logout,
    refreshUser,
  };

  return (
    <TwitterAuthContext.Provider value={value}>
      {children}
    </TwitterAuthContext.Provider>
  );
}

export function useTwitterAuth() {
  const context = useContext(TwitterAuthContext);
  if (context === undefined) {
    throw new Error("useTwitterAuth must be used within a ClerkAuthProvider");
  }
  return context;
}
