"use client";

import type { Dispatch, SetStateAction } from "react";
import { isTextUIPart } from "ai";
import { ArrowUp } from "@/components/icons";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Textarea } from "@/components/ui/textarea";
import type { DopamynAgentUIMessage } from "@/lib/agent/dopamyn-agent";
import { ModelSelectorDisplay } from "./AgentModelDisplay";
import { AgentAssistantMessage } from "./AgentAssistantMessage";
import AiElementsLab from "./AiElementsLab";
import { AgentMobileComposer } from "./AgentMobileComposer";
import { AgentThinkingIndicator } from "./AgentThinkingIndicator";
import {
  HARD_CODED_UI_ELEMENTS_ASSISTANT_MESSAGE_ID,
} from "../hardcoded-ui-elements";
import { cn } from "@/lib/utils";

const MARKDOWN_CLASSES = [
  "text-[14px] leading-[1.65] font-medium text-primary-text",
  "[&>*:first-child]:mt-0 [&>*:last-child]:mb-0",
  "[&_*]:text-primary-text",
  "[&_strong]:font-semibold",
  "[&_em]:italic",
  "[&_code]:bg-neutral-border/50 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[12px] [&_code]:font-mono",
  "[&_pre]:bg-primary-bg [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:overflow-x-auto [&_pre]:my-4",
  "[&_table]:border-collapse [&_table]:w-full [&_table]:my-4",
  "[&_table]:border [&_table]:border-neutral-border [&_table]:rounded-lg",
  "[&_th]:border [&_th]:border-neutral-border [&_th]:px-3 [&_th]:py-2 [&_th]:bg-primary-bg [&_th]:text-left [&_th]:text-[12px] [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-wide",
  "[&_td]:border [&_td]:border-neutral-border [&_td]:px-3 [&_td]:py-2 [&_td]:text-[14px]",
  "[&_ul]:list-disc [&_ul]:pl-6 [&_ul]:my-3 [&_ul]:space-y-2",
  "[&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:my-3 [&_ol]:space-y-2",
  "[&_li]:text-[14px] [&_li]:leading-[1.7]",
  "[&_h1]:text-[14px] [&_h1]:font-semibold [&_h1]:mt-5 [&_h1]:mb-2",
  "[&_h2]:text-[14px] [&_h2]:font-semibold [&_h2]:mt-5 [&_h2]:mb-2",
  "[&_h3]:text-[14px] [&_h3]:font-semibold [&_h3]:mt-4 [&_h3]:mb-2",
  "[&_p]:my-3 [&_p]:leading-[1.7]",
  "[&_hr]:border-neutral-border [&_hr]:my-5",
  "[&_blockquote]:border-l-2 [&_blockquote]:border-red/40 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-secondary-text",
  "[&_a]:text-red [&_a]:underline [&_a]:underline-offset-2",
].join(" ");

type AgentConversationPaneProps = {
  messages: DopamynAgentUIMessage[];
  status: string;
  isLoading: boolean;
  input: string;
  onInputChange: (value: string) => void;
  onSubmit: (e?: { preventDefault?: () => void }) => void;
  isCatalogReady: boolean;
  isCatalogLoading: boolean;
  catalogError: boolean;
  onRetryCatalog: () => void;
  canSubmit: boolean;
  onNavigate: (href: string) => void;
  rejectedDraftBatchIds: string[];
  setRejectedDraftBatchIds: Dispatch<SetStateAction<string[]>>;
};

function ComposerStatus({
  isCatalogLoading,
  catalogError,
  onRetryCatalog,
}: {
  isCatalogLoading: boolean;
  catalogError: boolean;
  onRetryCatalog: () => void;
}) {
  if (isCatalogLoading) {
    return (
      <div className="flex items-center gap-2 text-xs text-secondary-text">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red/80" />
        Loading directory filters...
      </div>
    );
  }

  if (catalogError) {
    return (
      <div className="flex items-center justify-between gap-3 text-xs text-secondary-text">
        <span>Couldn&apos;t load directory filters yet.</span>
        <button
          type="button"
          onClick={onRetryCatalog}
          className="inline-flex h-7 items-center rounded-full border border-neutral-border bg-primary-card px-3 text-[11px] font-medium text-primary-text transition-colors hover:bg-tertiary-bg"
        >
          Retry
        </button>
      </div>
    );
  }

  return null;
}

export function AgentConversationPane({
  messages,
  status,
  isLoading,
  input,
  onInputChange,
  onSubmit,
  isCatalogReady,
  isCatalogLoading,
  catalogError,
  onRetryCatalog,
  canSubmit,
  onNavigate,
  rejectedDraftBatchIds,
  setRejectedDraftBatchIds,
}: AgentConversationPaneProps) {
  const composerPlaceholder = isCatalogLoading
    ? "Loading directory filters..."
    : catalogError
      ? "Retry loading filters to start chatting..."
      : "Ask Dopamyn anything...";
  const lastUserMessage = [...messages].reverse().find((message) => message.role === "user");
  const lastUserMessageText =
    lastUserMessage?.parts
      .filter(isTextUIPart)
      .map((part) => part.text)
      .join("") ?? "";
  const hasAssistantAfterLatestUser = Boolean(
    lastUserMessage &&
      messages.some((message) => {
        if (message.role !== "assistant") return false;
        const latestUserIndex = messages.findIndex((entry) => entry.id === lastUserMessage.id);
        const assistantIndex = messages.findIndex((entry) => entry.id === message.id);
        return assistantIndex > latestUserIndex;
      })
  );
  const shouldPinLatestUserPrompt =
    status === "streaming" || status === "submitted" || hasAssistantAfterLatestUser;

  return (
    <>
      <Conversation
        className="flex-1 bg-primary-bg animate-in fade-in slide-in-from-bottom-4 duration-500"
        data-testid="agent-chat-conversation"
      >
        <ConversationContent
          className="gap-8 px-5 pt-5 pb-[calc(124px+env(safe-area-inset-bottom))] md:gap-4 md:px-6 md:pt-8 md:pb-40"
          data-testid="agent-chat-conversation-content"
        >
          <div className="mx-auto flex w-full max-w-[740px] flex-col gap-8 md:gap-4">
            {shouldPinLatestUserPrompt && lastUserMessageText ? (
              <div className="sticky top-[calc(var(--app-header-height)+6px)] z-30 py-1">
                <div className="flex justify-end">
                  <div className="max-w-[78%] rounded-[24px] border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-6 py-3.5 text-primary-text shadow-[var(--table-chip-shadow)] md:max-w-[85%] md:px-6 md:py-3">
                    <p className="whitespace-pre-wrap text-[14px] font-medium leading-[1.6]">
                      {lastUserMessageText}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  message.role === "user" &&
                  shouldPinLatestUserPrompt &&
                  message.id === lastUserMessage?.id
                    ? "opacity-0 pointer-events-none select-none h-0 overflow-hidden"
                    : undefined
                )}
              >
                {message.role === "user" ? (
                  <div className="flex justify-end">
                    <div className="max-w-[78%] rounded-[24px] border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-6 py-3.5 text-primary-text shadow-[var(--table-chip-shadow)] md:max-w-[85%] md:px-6 md:py-3">
                      <p className="whitespace-pre-wrap text-[14px] font-medium leading-[1.6]">
                        {message.parts
                          .filter(isTextUIPart)
                          .map((part) => part.text)
                          .join("") || ""}
                      </p>
                    </div>
                  </div>
                ) : null}

                {message.role === "assistant" ? (
                  <div className="flex justify-start">
                    <div className="w-full min-w-0">
                      <AgentAssistantMessage
                        parts={message.parts}
                        isStreaming={
                          status === "streaming" &&
                          message.id === messages[messages.length - 1]?.id
                        }
                        onNavigate={onNavigate}
                        rejectedDraftBatchIds={rejectedDraftBatchIds}
                        setRejectedDraftBatchIds={setRejectedDraftBatchIds}
                        markdownClasses={MARKDOWN_CLASSES}
                      />
                      {message.id === HARD_CODED_UI_ELEMENTS_ASSISTANT_MESSAGE_ID ? (
                        <div className="pt-4">
                          <AiElementsLab mode="inline" />
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            ))}

            {isLoading && messages[messages.length - 1]?.role === "user" ? (
              <div className="flex justify-start animate-in fade-in duration-300">
                <AgentThinkingIndicator />
              </div>
            ) : null}
          </div>
        </ConversationContent>
        <ConversationScrollButton
          className="border-neutral-border bg-primary-bg text-primary-text hover:bg-secondary-bg"
          data-testid="agent-chat-scroll-button"
        />
      </Conversation>

      <div className="pointer-events-none absolute inset-x-4 bottom-0 pb-[calc(8px+env(safe-area-inset-bottom))] md:hidden">
        <AgentMobileComposer
          input={input}
          onInputChange={onInputChange}
          onSubmit={onSubmit}
          disabled={!isCatalogReady}
          canSubmit={canSubmit}
          placeholder={composerPlaceholder}
          footer={
            isCatalogLoading || catalogError ? (
              <ComposerStatus
                isCatalogLoading={isCatalogLoading}
                catalogError={catalogError}
                onRetryCatalog={onRetryCatalog}
              />
            ) : undefined
          }
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden justify-center px-6 pb-5 pt-4 md:flex">
        <form
          onSubmit={onSubmit}
          className="pointer-events-auto w-full max-w-[800px] rounded-[24px] border border-black/[0.06] bg-[color-mix(in_srgb,var(--primary-bg)_74%,white_26%)] p-[18px] shadow-[0_-8px_48px_rgba(15,23,42,0.08),0_-4px_12px_rgba(15,23,42,0.04)] backdrop-blur-[16px] dark:border-white/[0.08] dark:bg-[color-mix(in_srgb,var(--sidebar-bg,var(--primary-bg))_88%,black_12%)] dark:shadow-[0_-10px_54px_rgba(0,0,0,0.32),0_-4px_14px_rgba(0,0,0,0.18)]"
        >
          <Textarea
            value={input}
            onChange={(event) => onInputChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                onSubmit();
              }
            }}
            disabled={!isCatalogReady}
            placeholder={composerPlaceholder}
            className="!min-h-[40px] !border-0 !bg-transparent !px-0 !py-0 text-[14px] leading-[1.6] text-primary-text !shadow-none !ring-0 resize-none disabled:cursor-wait disabled:opacity-80 focus-visible:!ring-0 focus-visible:!ring-offset-0"
          />
          {isCatalogLoading || catalogError ? (
            <div className="mt-2">
              <ComposerStatus
                isCatalogLoading={isCatalogLoading}
                catalogError={catalogError}
                onRetryCatalog={onRetryCatalog}
              />
            </div>
          ) : null}

          <div className="mt-1.5 flex items-center justify-end gap-3">
            <ModelSelectorDisplay />
            <button
              type="submit"
              aria-label="Send message"
              disabled={!canSubmit}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-text text-inverse-text transition-opacity disabled:opacity-30"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
