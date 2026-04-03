"use client";

import { useState, useEffect } from "react";
import { getClerkToken } from "@/lib/auth/clerk-token";
import type { AgentUserProfile } from "@/lib/agent/user-profile";
import type { AgentUserInfo } from "@/lib/agent/system-prompt";

export function useAgentUserInfo(open: boolean) {
  const [userProfile, setUserProfile] = useState<AgentUserProfile>({});
  const [userInfo, setUserInfo] = useState<AgentUserInfo>({});

  // Fetch user-info from backend on mount.
  // Populates both userInfo (account data for system prompt) and
  // userProfile (agent-learned preferences stored in curated_data.agent_profile).
  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    (async () => {
      try {
        const token = await getClerkToken();
        if (!token || cancelled) return;
        const res = await fetch("/api/user-info", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok || cancelled) return;
        const json = await res.json();
        const data = json?.data;
        if (!data || cancelled) return;

        // Build AgentUserInfo from curated_data + engagement_summary
        const curated = data.curated_data ?? {};
        const info: AgentUserInfo = {
          handle: data.handle ?? undefined,
          ...curated,
          engagement_summary: data.engagement_summary ?? undefined,
        };
        setUserInfo(info);

        // Extract agent_profile (written by updateUserProfile tool)
        const ap = curated.agent_profile as AgentUserProfile | undefined;
        if (ap && typeof ap === "object") {
          setUserProfile(ap);
        }
      } catch {
        // Non-critical — agent works without user-info
      }
    })();
    return () => { cancelled = true; };
  }, [open]);

  return { userInfo, userProfile, setUserProfile };
}
