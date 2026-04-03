"use client";

import { useEffect } from "react";
import type { ReadonlyURLSearchParams } from "next/navigation";

type SessionSummary = {
  id: string;
};

type UseAgentPageSessionSyncParams = {
  isPageMode: boolean;
  searchParams: ReadonlyURLSearchParams | null;
  activeSessionId: string | null;
  sessions: SessionSummary[];
  handleNewChat: () => void;
  handleSelectSession: (id: string) => void;
};

export function useAgentPageSessionSync({
  isPageMode,
  searchParams,
  activeSessionId,
  sessions,
  handleNewChat,
  handleSelectSession,
}: UseAgentPageSessionSyncParams) {
  useEffect(() => {
    if (!isPageMode) return;

    const requestedNewAgent = searchParams?.get("newAgent") === "1";
    if (requestedNewAgent) {
      handleNewChat();
      return;
    }

    const sessionFromQuery = searchParams?.get("agentSession");
    if (!sessionFromQuery || sessionFromQuery === activeSessionId) return;
    const exists = sessions.some((session) => session.id === sessionFromQuery);
    if (!exists) return;
    handleSelectSession(sessionFromQuery);
  }, [
    activeSessionId,
    handleNewChat,
    handleSelectSession,
    isPageMode,
    searchParams,
    sessions,
  ]);
}
