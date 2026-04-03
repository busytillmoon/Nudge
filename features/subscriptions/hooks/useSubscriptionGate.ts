"use client";

import { useMemo } from "react";
import { useUser } from "@/lib/auth/context/user-context";
import { useTwitterAuth } from "@/lib/auth/context/auth-context";

export function useSubscriptionGate() {
  const { user, isLoading, fetchError } = useUser();
  const { isAuthenticated } = useTwitterAuth();

  const isSubscribed = useMemo(() => {
    if (!user) return false;
    if (!user.dopamyn_plan_tier) return false;
    if (!user.subscription_expires_at) return false;
    return new Date(user.subscription_expires_at) > new Date();
  }, [user, isAuthenticated, fetchError]);

  return { isSubscribed, isLoading, user };
}
