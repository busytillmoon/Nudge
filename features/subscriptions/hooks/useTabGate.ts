"use client";

import { useCallback } from "react";
import { useSubscriptionGate } from "./useSubscriptionGate";

interface TabGateConfig {
  gatedTabs: string[];
}

export function useTabGate({ gatedTabs }: TabGateConfig) {
  const { isSubscribed, isLoading } = useSubscriptionGate();

  const isTabGated = useCallback(
    (tabId: string) => gatedTabs.includes(tabId) && !isSubscribed,
    [gatedTabs, isSubscribed]
  );

  return { isTabGated, isSubscribed, isLoading };
}
