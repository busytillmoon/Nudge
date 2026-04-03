"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import {
  deserializeMessages,
  serializeMessages,
  titleFromMessages,
} from "@/lib/agent/session-store";
import { LocalAgentSessionStore } from "@/lib/agent/local-session-store";
import type {
  AgentSessionRecord as AgentSession,
  SerializedAgentPart,
} from "@/lib/agent/session-types";
import {
  emitStoredAgentSessionsUpdated,
  saveStoredAgentSessions,
  setActiveAgentSessionId,
  type StoredAgentSession,
} from "@/lib/agentSessionManager";
import type { DopamynAgentUIMessage } from "@/lib/agent/dopamyn-agent";

type UseAgentSessionsParams = {
  messages: DopamynAgentUIMessage[];
  setMessages: (messages: DopamynAgentUIMessage[]) => void;
  isLoading: boolean;
  isPageMode: boolean;
  router: AppRouterInstance;
  onClearReplay?: () => void;
  /** External ref created before the transport so the transport closure can
   *  capture the same object. The hook updates `.current` whenever the active
   *  session changes. */
  sessionIdRef: MutableRefObject<string | null>;
};

function extractSessionPrompt(messages: AgentSession["messages"]): string {
  const firstUserMessage = messages.find((message) => message.role === "user");
  if (!firstUserMessage) return "";

  return firstUserMessage.parts
    .filter(
      (part): part is Extract<SerializedAgentPart, { type: "text" }> =>
        part.type === "text"
    )
    .map((part) => part.text)
    .join(" ")
    .trim();
}

export function useAgentSessions({
  messages,
  setMessages,
  isLoading,
  isPageMode,
  router,
  onClearReplay,
  sessionIdRef,
}: UseAgentSessionsParams) {
  const sessionStore = useMemo(() => new LocalAgentSessionStore(), []);
  const [sessions, setSessions] = useState<AgentSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [rejectedDraftBatchIds, setRejectedDraftBatchIds] = useState<string[]>(
    []
  );

  // Track whether we're loading a saved session (to suppress auto-save)
  const isRestoringRef = useRef(false);
  const activeSessionIdRef = useRef<string | null>(null);
  const pendingSessionRef = useRef<AgentSession | null>(null);

  // Load sessions from localStorage on mount
  useEffect(() => {
    const all = sessionStore.listSessions();
    setSessions(all);
  }, [sessionStore]);

  useEffect(() => {
    setActiveAgentSessionId(activeSessionId);
  }, [activeSessionId]);

  // Keep sessionIdRef and activeSessionIdRef in sync with activeSessionId
  useEffect(() => {
    sessionIdRef.current = activeSessionId;
    activeSessionIdRef.current = activeSessionId;
  }, [activeSessionId]);

  // --- Persist messages to active session ---
  useEffect(() => {
    if (isRestoringRef.current) return; // Don't save while restoring
    if (messages.length === 0) return;
    const serializedMessages = serializeMessages(messages);
    if (serializedMessages.length === 0) return;
    const sessionId = activeSessionIdRef.current;

    if (!sessionId) {
      // First message in a new chat — create session
      const session = sessionStore.createSession();
      session.messages = serializedMessages;
      session.title = titleFromMessages(session.messages);
      session.updatedAt = Date.now();
      sessionStore.saveSession(session);
      setActiveSessionId(session.id);
      activeSessionIdRef.current = session.id;
      sessionIdRef.current = session.id;
      setSessions((prev) => [session, ...prev]);
      if (isPageMode) {
        router.replace(`/agents?agentSession=${encodeURIComponent(session.id)}`, {
          scroll: false,
        });
      }
      return;
    }

    // Update existing session
    const session =
      sessionStore.getSession(sessionId) ??
      (pendingSessionRef.current?.id === sessionId
        ? pendingSessionRef.current
        : null);
    if (!session) return;
    session.messages = serializedMessages;
    session.title = titleFromMessages(session.messages);
    session.updatedAt = Date.now();
    sessionStore.saveSession(session);
    pendingSessionRef.current = null;
    setSessions((prev) => {
      const rest = prev.filter((s) => s.id !== session.id);
      return [session, ...rest];
    });
  }, [activeSessionId, isPageMode, messages, router, sessionStore]);

  useEffect(() => {
    const storedSessions: StoredAgentSession[] = sessions.map((session) => ({
      id: session.id,
      title: session.title,
      prompt: extractSessionPrompt(session.messages) || session.title,
      filter: "Agents",
      createdAt: new Date(session.updatedAt).toISOString(),
      status:
        session.id === activeSessionId && isLoading ? "running" : "ready",
      runTraceId: `agent-chat-${session.id}`,
      model: "dopamyn-agent-chat",
      activeStepIndex: 0,
      selectedWaveHandles: [],
    }));

    saveStoredAgentSessions(storedSessions);
    emitStoredAgentSessionsUpdated();
  }, [activeSessionId, isLoading, sessions]);

  const ensureActiveSession = useCallback(() => {
    const existingSessionId = activeSessionIdRef.current;
    if (existingSessionId) return existingSessionId;

    const session = sessionStore.createSession();
    pendingSessionRef.current = session;
    activeSessionIdRef.current = session.id;
    sessionIdRef.current = session.id;
    setActiveSessionId(session.id);
    return session.id;
  }, [sessionStore]);

  // --- Session actions ---
  const handleNewChat = useCallback(() => {
    onClearReplay?.();
    setMessages([]);
    setActiveSessionId(null);
    activeSessionIdRef.current = null;
    sessionIdRef.current = null;
    pendingSessionRef.current = null;
    setRejectedDraftBatchIds([]);
    if (isPageMode) {
      router.replace("/agents", { scroll: false });
    }
  }, [isPageMode, onClearReplay, router, setMessages]);

  const handleSelectSession = useCallback(
    (id: string) => {
      onClearReplay?.();
      if (id === activeSessionId) return;
      const session = sessionStore.getSession(id);
      if (!session) return;
      isRestoringRef.current = true;
      pendingSessionRef.current = null;
      setActiveSessionId(id);
      activeSessionIdRef.current = id;
      sessionIdRef.current = id;
      setMessages(deserializeMessages<DopamynAgentUIMessage>(session.messages));
      setRejectedDraftBatchIds([]);
      if (isPageMode) {
        router.replace(`/agents?agentSession=${encodeURIComponent(id)}`, {
          scroll: false,
        });
      }
      // Allow saves again after React flushes
      requestAnimationFrame(() => {
        isRestoringRef.current = false;
      });
    },
    [activeSessionId, isPageMode, onClearReplay, router, sessionStore, setMessages]
  );

  const handleDeleteSession = useCallback(
    (id: string) => {
      onClearReplay?.();
      const nextSessions = sessions.filter((session) => session.id !== id);
      sessionStore.deleteSession(id);
      setSessions(nextSessions);
      if (pendingSessionRef.current?.id === id) {
        pendingSessionRef.current = null;
      }
      if (id === activeSessionId) {
        setMessages([]);
        setActiveSessionId(null);
        activeSessionIdRef.current = null;
        sessionIdRef.current = null;
        setRejectedDraftBatchIds([]);
        if (isPageMode) {
          const nextSession = nextSessions[0] ?? null;
          router.replace(
            nextSession
              ? `/agents?agentSession=${encodeURIComponent(nextSession.id)}`
              : "/agents",
            { scroll: false }
          );
          if (nextSession) {
            isRestoringRef.current = true;
            setActiveSessionId(nextSession.id);
            activeSessionIdRef.current = nextSession.id;
            sessionIdRef.current = nextSession.id;
            setMessages(deserializeMessages<DopamynAgentUIMessage>(nextSession.messages));
            requestAnimationFrame(() => {
              isRestoringRef.current = false;
            });
          }
        }
      }
    },
    [activeSessionId, isPageMode, onClearReplay, router, sessionStore, sessions, setMessages]
  );

  const handleRenameSession = useCallback(
    (id: string) => {
      if (typeof window === "undefined") return;
      const session = sessionStore.getSession(id);
      if (!session) return;
      const nextTitle = window.prompt("Rename chat", session.title);
      if (nextTitle == null) return;
      const trimmedTitle = nextTitle.trim();
      if (!trimmedTitle || trimmedTitle === session.title) return;

      session.title = trimmedTitle;
      session.updatedAt = Date.now();
      sessionStore.saveSession(session);
      setSessions((prev) =>
        prev.map((current) => (current.id === id ? session : current))
      );
    },
    [sessionStore]
  );

  const activeSession = useMemo(
    () => sessions.find((session) => session.id === activeSessionId) ?? null,
    [activeSessionId, sessions]
  );

  return {
    sessions,
    activeSessionId,
    activeSession,
    sessionIdRef,
    activeSessionIdRef,
    rejectedDraftBatchIds,
    setRejectedDraftBatchIds,
    ensureActiveSession,
    handleNewChat,
    handleSelectSession,
    handleDeleteSession,
    handleRenameSession,
  };
}
