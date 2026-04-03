"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  isToolUIPart,
  lastAssistantMessageIsCompleteWithToolCalls,
} from "ai";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useHeader } from "@/contexts/HeaderContext";
import { useAgentSessions } from "@/features/agent/hooks/useAgentSessions";
import { useAudiencesList } from "@/features/audiences/api";
import { useUserWatchlists } from "@/features/competitors/api";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { cn } from "@/lib/utils";
import { useAgentUserInfo } from "@/features/agent/hooks/useAgentUserInfo";
import { useAgentCatalog } from "@/features/agent/hooks/useAgentCatalog";
import { useHardcodedUiElementsReplay } from "@/features/agent/hooks/useHardcodedUiElementsReplay";
import { useAgentPageHeader } from "@/features/agent/hooks/useAgentPageHeader";
import { useAgentPageSessionSync } from "@/features/agent/hooks/useAgentPageSessionSync";
import type { AgentUserProfile } from "@/lib/agent/user-profile";
import type { DopamynAgentUIMessage } from "@/lib/agent/dopamyn-agent";
import { AgentConversationPane } from "./AgentConversationPane";
import { AgentDialogLauncher } from "./AgentDialogLauncher";
import { AgentSessionSidebar } from "./AgentSessionSidebar";
import { AgentEmptyState } from "./AgentEmptyState";
import { isHardcodedUiElementsPrompt } from "../hardcoded-ui-elements";
import { shouldIgnoreShortcutTarget } from "./agent-chat-shortcuts";
import type { UserContext } from "@/features/agent/shared";

type UpdateUserProfileToolOutput = {
  success?: boolean;
  agentProfile?: AgentUserProfile;
};

export default function AgentChatDialog({
  initialOpen = false,
  mode = "dialog",
}: {
  initialOpen?: boolean;
  mode?: "dialog" | "page";
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setHeaderContent } = useHeader();
  const isPageMode = mode === "page";
  const [dialogOpen, setDialogOpen] = useState(initialOpen);
  const open = isPageMode || dialogOpen;
  const { userInfo, userProfile, setUserProfile } = useAgentUserInfo(open);
  const {
    catalog,
    catalogStatus,
    retryCatalogLoad,
    isCatalogReady,
    isCatalogLoading,
  } = useAgentCatalog();
  // Fetch user's lists via existing hooks
  const { data: audiencesData } = useAudiencesList({}, { enabled: open });
  const { data: watchlistsData } = useUserWatchlists({ enabled: open });

  const userContext = useMemo<UserContext>(
    () => ({
      watchlists: (watchlistsData?.watchlists ?? []).map((wl) => ({
        short_id: wl.short_id,
        name: wl.watchlist_name,
        items_count: wl.items_count,
      })),
      audiences: (audiencesData?.audiences ?? []).map((aud) => ({
        short_id: aud.short_id,
        name: aud.audience_name,
        type: aud.type,
        items_count: aud.items_count,
      })),
    }),
    [audiencesData, watchlistsData]
  );

  // Managed input state (useChat v6 doesn't provide input/handleInputChange)
  const [input, setInput] = useState("");

  // Refs that always hold the latest state — used by the transport body closure.
  // The transport is memoized once (stable identity for useChat), so a plain
  // closure over state variables would capture stale initial values.
  const userContextRef = useRef(userContext);
  const userProfileRef = useRef(userProfile);
  const userInfoRef = useRef(userInfo);
  const catalogRef = useRef(catalog);
  // sessionIdRef must be declared here (before the transport) so the transport
  // closure captures the same ref object. useAgentSessions receives and updates it.
  const sessionIdRef = useRef<string | null>(null);
  useEffect(() => { userContextRef.current = userContext; }, [userContext]);
  useEffect(() => { userProfileRef.current = userProfile; }, [userProfile]);
  useEffect(() => { userInfoRef.current = userInfo; }, [userInfo]);
  useEffect(() => { catalogRef.current = catalog; }, [catalog]);

  // Memoize transport to avoid re-creating on every render
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/agent/chat",
        headers: async () => {
          const token = await getClerkToken();
          return token
            ? ({ Authorization: `Bearer ${token}` } as Record<string, string>)
            : ({} as Record<string, string>);
        },
        body: () => ({
          sessionId: sessionIdRef.current,
          userContext: userContextRef.current,
          userProfile: userProfileRef.current,
          userInfo: userInfoRef.current,
          availableOptions: catalogRef.current,
        }),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [] // Stable transport — body reads latest state via refs
  );

  // useChat — streaming chat with tool calls
  const { messages, sendMessage, setMessages, status } =
    useChat<DopamynAgentUIMessage>({
      transport,
      sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
    });
  const isChatLoading = status === "streaming" || status === "submitted";
  const clearHardcodedReplayRef = useRef<() => void>(() => {});
  const handleSessionClearReplay = useCallback(() => {
    clearHardcodedReplayRef.current();
  }, []);

  // Watch for updateUserProfile tool outputs and update local state.
  // The tool already persisted to the backend via PUT /user-info.
  useEffect(() => {
    for (const msg of messages) {
      if (msg.role !== "assistant") continue;
      for (const part of msg.parts) {
        if (
          isToolUIPart(part) &&
          part.type === "tool-updateUserProfile" &&
          part.state === "output-available"
        ) {
          const output = part.output as UpdateUserProfileToolOutput | undefined;
          if (output?.success && output?.agentProfile) {
            setUserProfile(output.agentProfile);
          }
        }
      }
    }
  }, [messages, setUserProfile]);

  const {
    sessions,
    activeSessionId,
    activeSession,
    rejectedDraftBatchIds,
    setRejectedDraftBatchIds,
    ensureActiveSession,
    handleNewChat,
    handleSelectSession,
    handleDeleteSession,
    handleRenameSession,
  } = useAgentSessions({
    messages,
    setMessages,
    isLoading: isChatLoading,
    isPageMode,
    router,
    onClearReplay: handleSessionClearReplay,
    sessionIdRef,
  });
  const {
    clearHardcodedReplay,
    isHardcodedStreaming,
    replayHardcodedUiElementsDemo,
  } = useHardcodedUiElementsReplay({
    messages,
    setMessages,
    ensureActiveSession,
    setRejectedDraftBatchIds,
  });
  useEffect(() => {
    clearHardcodedReplayRef.current = clearHardcodedReplay;
  }, [clearHardcodedReplay]);
  const isLoading = isChatLoading || isHardcodedStreaming;
  const canSubmit = isCatalogReady && !isLoading && input.trim().length > 0;

  const handleDialogOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!isPageMode) {
        setDialogOpen(nextOpen);
      }
    },
    [isPageMode]
  );

  useAgentPageSessionSync({
    isPageMode,
    searchParams,
    activeSessionId,
    sessions,
    handleNewChat,
    handleSelectSession,
  });

  useAgentPageHeader({
    isPageMode,
    activeSession,
    setHeaderContent,
    handleRenameSession,
    handleDeleteSession,
  });

  // Keyboard shortcut
  useEffect(() => {
    if (isPageMode) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (shouldIgnoreShortcutTarget(event.target)) return;
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setDialogOpen((current) => !current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPageMode]);

  const onNavigate = (href: string) => {
    if (!isPageMode) {
      setDialogOpen(false);
    }
    router.push(href);
  };

  const submitSuggestion = (text: string) => {
    if (!isCatalogReady || isLoading) return;
    if (isHardcodedUiElementsPrompt(text)) {
      replayHardcodedUiElementsDemo(text);
      return;
    }
    ensureActiveSession();
    void sendMessage({ text });
  };

  const handleFormSubmit = (e?: { preventDefault?: () => void }) => {
    e?.preventDefault?.();
    const trimmed = input.trim();
    if (!trimmed || isLoading || !isCatalogReady) return;
    setInput("");
    if (isHardcodedUiElementsPrompt(trimmed)) {
      replayHardcodedUiElementsDemo(trimmed);
      return;
    }
    ensureActiveSession();
    void sendMessage({ text: trimmed });
  };

  const knowsUser = !!(
    userProfile.companyName ||
    userProfile.role ||
    userProfile.industry ||
    userInfo.handle ||
    userInfo.twitter_profile?.bio ||
    userInfo.persona?.length
  );
  const showSessionRail = !isPageMode;

  const chatLayout = (
    <div
      className={cn(
        "flex min-h-0",
        isPageMode ? "h-full" : "max-h-[78vh] min-h-[560px]"
      )}
    >
            {showSessionRail && (
              <AgentSessionSidebar
                sessions={sessions}
                activeSessionId={activeSessionId}
                userProfile={userProfile}
                userInfo={userInfo}
                onNew={handleNewChat}
                onSelect={handleSelectSession}
                onDelete={handleDeleteSession}
              />
            )}

            {/* ---- Main chat area ---- */}
            <div className="relative flex min-w-0 flex-1 flex-col">
              <div className="flex min-h-0 flex-1 flex-col">
                {messages.length === 0 ? (
                  <AgentEmptyState
                    input={input}
                    onInputChange={setInput}
                    onSubmit={handleFormSubmit}
                    onSuggestion={submitSuggestion}
                    userContext={userContext}
                    isCatalogReady={isCatalogReady}
                    isCatalogLoading={isCatalogLoading}
                    catalogError={catalogStatus === "error"}
                    onRetryCatalog={retryCatalogLoad}
                    isLoading={isLoading}
                    canSubmit={canSubmit}
                    knowsUser={knowsUser}
                  />
                ) : (
                  <AgentConversationPane
                    messages={messages}
                    status={status}
                    isLoading={isLoading}
                    input={input}
                    onInputChange={setInput}
                    onSubmit={handleFormSubmit}
                    isCatalogReady={isCatalogReady}
                    isCatalogLoading={isCatalogLoading}
                    catalogError={catalogStatus === "error"}
                    onRetryCatalog={retryCatalogLoad}
                    canSubmit={canSubmit}
                    onNavigate={onNavigate}
                    rejectedDraftBatchIds={rejectedDraftBatchIds}
                    setRejectedDraftBatchIds={setRejectedDraftBatchIds}
                  />
                )}
              </div>
            </div> {/* /main chat area */}
    </div>
  );

  if (isPageMode) {
    return chatLayout;
  }

  return (
    <>
      <AgentDialogLauncher onOpen={() => handleDialogOpenChange(true)} />

      <Dialog open={open} onOpenChange={handleDialogOpenChange}>
        <DialogContent
          bgBlur
          className="max-w-5xl gap-0 overflow-hidden rounded-[28px] border-neutral-border bg-primary-bg p-0 text-primary-text"
        >
          <DialogTitle className="sr-only">Dopamyn Assistant</DialogTitle>
          {chatLayout}
        </DialogContent>
      </Dialog>
    </>
  );
}
