"use client";

import { useToast } from "@/hooks/use-toast";
import { UserType } from "@/lib/types";
import { useTwitterAuth } from "@/lib/auth/context/auth-context";
import { useAuth } from "@clerk/nextjs";
import React, { createContext, useContext, useCallback, useEffect, useRef, useState } from "react";
import { getBestProfileImageUrl } from "@/lib/profile-image";

interface UserContextType {
  user: UserType | null;
  setUser: React.Dispatch<React.SetStateAction<UserType | null>>;
  refreshUser: () => Promise<void>;
  handleTokenExpiry: () => void;
  isLoading: boolean;
  fetchError: boolean;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [lastFetchTime, setLastFetchTime] = useState<number | null>(null);
  const [lastErrorTime, setLastErrorTime] = useState<number | null>(null);
  const { isAuthenticated } = useTwitterAuth();
  const { getToken } = useAuth();
  const { toast } = useToast();

  const isFetchingRef = useRef(false);
  const fetchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastErrorToastAtRef = useRef(0);

  // Cache duration in milliseconds (5 minutes)
  const CACHE_DURATION = 5 * 60 * 1000;
  // Error backoff duration (30 seconds)
  const ERROR_BACKOFF_DURATION = 30 * 1000;
  const AUTH_FAILURE_STATUSES = new Set([401, 403]);
  const TOAST_COOLDOWN_MS = 120000;

  const maybeShowErrorToast = useCallback(
    (title: string, description: string, duration = 4000) => {
      const now = Date.now();
      if (description === "Please try refreshing the page." && lastErrorToastAtRef.current > 0) {
        return;
      }
      if (now - lastErrorToastAtRef.current < TOAST_COOLDOWN_MS) return;
      lastErrorToastAtRef.current = now;
      toast({ title, description, duration });
    },
    [toast]
  );

  const scheduleRetry = useCallback(() => {
    if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
    retryTimeoutRef.current = setTimeout(() => {
      if (isAuthenticated && !isFetchingRef.current) {
        fetchUser(0, true);
      }
    }, ERROR_BACKOFF_DURATION + 1000);
  }, [isAuthenticated]);

  const fetchUser = async (retries = 0, forceRefresh = false) => {
    const MAX_RETRIES = 5;
    const TOKEN_RETRY_BASE_DELAY_MS = 250;

    if (isFetchingRef.current) {
      return;
    }

    // Check if we have cached data that's still valid
    if (
      !forceRefresh &&
      user &&
      lastFetchTime &&
      Date.now() - lastFetchTime < CACHE_DURATION
    ) {
      return;
    }

    // Check if we're in error backoff period
    if (lastErrorTime && Date.now() - lastErrorTime < ERROR_BACKOFF_DURATION) {
      return;
    }

    isFetchingRef.current = true;
    setIsLoading(true);

    try {
      const token = await getToken();
      if (!token) {
        if (retries < MAX_RETRIES) {
          const delay = Math.min(
            TOKEN_RETRY_BASE_DELAY_MS * Math.pow(2, retries),
            2000
          );
          console.log(
            `Clerk token not ready yet (attempt ${retries + 1}/${MAX_RETRIES}), retrying in ${delay}ms...`
          );
          isFetchingRef.current = false;
          await new Promise((resolve) => setTimeout(resolve, delay));
          await fetchUser(retries + 1, forceRefresh);
          return;
        }

        throw new Error("No Clerk session token");
      }

      const response = await fetch("/api/auth/me", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      // Handle 202 - webhook sync not yet complete, retry with backoff
      if (response.status === 202) {
        if (retries < MAX_RETRIES) {
          const delay = Math.min(1000 * Math.pow(2, retries), 8000);
          console.log(
            `Account syncing (attempt ${retries + 1}/${MAX_RETRIES}), retrying in ${delay}ms...`
          );
          isFetchingRef.current = false;
          await new Promise((resolve) => setTimeout(resolve, delay));
          await fetchUser(retries + 1, forceRefresh);
          return;
        } else {
          console.warn("Account sync timed out after max retries");
          setLastErrorTime(Date.now());
          maybeShowErrorToast(
            "Account syncing",
            "Your account is still being set up. Please refresh in a moment.",
            5000
          );
          return;
        }
      }

      if (!response.ok) {
        if (AUTH_FAILURE_STATUSES.has(response.status)) {
          // Treat auth failures as a disconnected profile state; don't spam destructive toasts.
          setUser(null);
          setFetchError(false);
          setLastErrorTime(Date.now());
          return;
        }

        if (retries < 3) {
          console.warn(
            `Failed to fetch user (attempt ${retries + 1}). Retrying...`
          );
          await new Promise((resolve) => setTimeout(resolve, 1000));
          isFetchingRef.current = false;
          await fetchUser(retries + 1, forceRefresh);
          return;
        } else {
          setLastErrorTime(Date.now());
          setFetchError(true);
          // Only clear user if we never had data — preserve cached user on transient errors
          if (!user) {
            setUser(null);
          }
          maybeShowErrorToast(
            "Unable to load profile data",
            "Please try refreshing the page.",
            5000
          );
          scheduleRetry();
          return;
        }
      }

      const responseData = await response.json();

      if (responseData.result) {
        const normalizedProfileImageUrl = getBestProfileImageUrl(
          responseData.result.profile_image_url
        );
        setUser({
          ...responseData.result,
          profile_image_url:
            normalizedProfileImageUrl ?? responseData.result.profile_image_url,
          followers: responseData.result.followers_count,
          smart_followers: responseData.result.smart_followers_count
        });
        setLastFetchTime(Date.now());
        setLastErrorTime(null);
        setFetchError(false);
        if (typeof window !== "undefined") {
          if (responseData.result.referral_code_used) {
            // Keep localStorage in sync with what's stored in the DB
            localStorage.setItem("referral_code", responseData.result.referral_code_used);
          } else {
            // New user — apply any referral code captured before signup
            const pendingCode = localStorage.getItem("referral_code");
            if (pendingCode) {
              fetch(
                `/api/user/apply-referral-code?referral_code=${encodeURIComponent(pendingCode)}`,
                {
                  method: "POST",
                  headers: { Authorization: `Bearer ${token}` },
                }
              )
                .then((res) => res.json())
                .then((data) => {
                  if (data?.result?.applied) {
                    // Keep the code in localStorage so it stays in sync
                    console.log("[referral] Applied referral code:", pendingCode);
                  }
                })
                .catch(() => {
                  // Non-critical — silently ignore
                });
            }
          }
        }
      }
    } catch (error) {
      console.error("Error fetching user data:", error);
      setLastErrorTime(Date.now());

      if (
        error instanceof Error &&
        error.message === "No Clerk session token"
      ) {
        // No token available - user may not be fully signed in yet
        scheduleRetry();
        return;
      }

      setFetchError(true);
      maybeShowErrorToast(
        "Failed to load user data.",
        "Please try refreshing the page.",
        3000
      );
      scheduleRetry();
    } finally {
      isFetchingRef.current = false;
      setIsLoading(false);
    }
  };

  const refreshUser = async () => {
    if (isAuthenticated) {
      await fetchUser(0, true);
    }
  };

  const handleTokenExpiry = () => {
    // With Clerk, session management is automatic.
    // This is kept for interface compatibility.
    setUser(null);
  };

  // Fetch user when authenticated
  useEffect(() => {
    if (fetchTimeoutRef.current) {
      clearTimeout(fetchTimeoutRef.current);
      fetchTimeoutRef.current = null;
    }

    if (isAuthenticated) {
      fetchTimeoutRef.current = setTimeout(() => {
        if (!isFetchingRef.current) {
          fetchUser();
        }
      }, 100);
    } else {
      setUser(null);
      setIsLoading(false);
      setFetchError(false);
    }

    return () => {
      if (fetchTimeoutRef.current) {
        clearTimeout(fetchTimeoutRef.current);
        fetchTimeoutRef.current = null;
      }
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
        retryTimeoutRef.current = null;
      }
    };
  }, [isAuthenticated]);

  const value: UserContextType = {
    user,
    setUser,
    refreshUser,
    handleTokenExpiry,
    isLoading,
    fetchError,
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}
