"use client";

import type { Dispatch, SetStateAction } from "react";
import { isTextUIPart, isToolUIPart, type ToolUIPart } from "ai";
import {
  MessageResponse,
} from "@/components/ai-elements/message";
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from "@/components/ai-elements/reasoning";
import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
} from "@/components/ai-elements/tool";
import type { AskAISearchResult } from "@/features/agent/shared";
import type { AgentDmDraftBatch } from "@/lib/agent/dm-drafts";
import { AgentDmDraftBatchCard } from "./AgentDmDraftBatchCard";
import { SearchResultCard } from "./AgentSearchResultCard";
import { ToolResultCard, getToolLabel } from "./AgentToolResultCard";
import type { AgentMessagePart } from "./agent-chat-types";

function getToolName(part: AgentMessagePart) {
  return part.type.startsWith("tool-")
    ? part.type.slice(5)
    : (part as { toolName?: string }).toolName ?? "tool";
}

function renderToolBody({
  part,
  toolName,
  onNavigate,
  rejectedDraftBatchIds,
  setRejectedDraftBatchIds,
}: {
  part: ToolUIPart;
  toolName: string;
  onNavigate: (href: string) => void;
  rejectedDraftBatchIds: string[];
  setRejectedDraftBatchIds: Dispatch<SetStateAction<string[]>>;
}) {
  if (toolName === "updateUserProfile") {
    return null;
  }

  if (part.state === "output-error" || part.state === "output-denied") {
    return (
      <ToolOutput
        errorText={part.errorText}
        output={part.output}
      />
    );
  }

  if (part.state !== "output-available") {
    return null;
  }

  const result = part.output as
    | {
        success?: boolean;
        search?: AskAISearchResult;
        draftBatch?: AgentDmDraftBatch;
        message?: string;
        error?: string;
      }
    | undefined;

  if (!result) {
    return null;
  }

  if (result.success && result.search) {
    return (
      <SearchResultCard
        search={result.search}
        onNavigate={onNavigate}
      />
    );
  }

  if (result.success && result.draftBatch) {
    const batch = result.draftBatch;

    if (rejectedDraftBatchIds.includes(batch.batchId)) {
      return (
        <p className="rounded-[20px] border border-subtle-border bg-primary-card px-5 py-3 text-[14px] leading-[1.45] text-secondary-text italic shadow-[var(--shadow-xs)]">
          Draft rejected.
        </p>
      );
    }

    return (
      <AgentDmDraftBatchCard
        batch={batch}
        onReject={(batchId) =>
          setRejectedDraftBatchIds((prev) =>
            prev.includes(batchId) ? prev : [...prev, batchId]
          )
        }
      />
    );
  }

  return (
    <ToolResultCard
      toolName={toolName}
      result={result as Record<string, unknown>}
      onNavigate={onNavigate}
    />
  );
}

export function AgentAssistantMessage({
  parts,
  isStreaming,
  onNavigate,
  rejectedDraftBatchIds,
  setRejectedDraftBatchIds,
  markdownClasses,
}: {
  parts: AgentMessagePart[];
  isStreaming: boolean;
  onNavigate: (href: string) => void;
  rejectedDraftBatchIds: string[];
  setRejectedDraftBatchIds: Dispatch<SetStateAction<string[]>>;
  markdownClasses: string;
}) {
  const hasFinalText = parts.some(
    (part) => isTextUIPart(part) && Boolean(part.text?.trim())
  );

  return (
    <div className="w-full min-w-0 max-w-full space-y-4 md:max-w-[88%] md:space-y-3">
      {parts.map((part, partIndex) => {
        if (part.type === "step-start") {
          return null;
        }

        if (part.type === "reasoning" && typeof part.text === "string" && part.text.length > 0) {
          return (
            <Reasoning
              key={`reasoning-${partIndex}`}
              className="rounded-[18px] border border-neutral-border/40 bg-[color:color-mix(in_srgb,var(--primary-bg)_92%,transparent)] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]"
              defaultOpen
              isStreaming={isStreaming}
            >
              <ReasoningTrigger className="text-[14px] font-medium tracking-[0.01em] text-secondary-text" />
              <ReasoningContent className="pl-6 text-[14px] leading-[1.65] text-secondary-text">
                {part.text}
              </ReasoningContent>
            </Reasoning>
          );
        }

        if (isToolUIPart(part)) {
          const toolName = getToolName(part);

          if (toolName === "updateUserProfile" && part.state === "output-available") {
            return null;
          }

          const toolKey = [
            "tool",
            part.toolCallId ?? partIndex,
            part.state,
            hasFinalText ? "with-text" : "tool-only",
          ].join("-");
          const defaultOpen =
            isStreaming || part.state !== "output-available" || !hasFinalText;

          return (
            <Tool
              key={toolKey}
              className="overflow-hidden rounded-[20px] border-neutral-border bg-primary-card shadow-none"
              defaultOpen={defaultOpen}
            >
              <ToolHeader
                className="px-4 py-3"
                title={getToolLabel(toolName)}
                type={part.type}
                state={part.state}
              />
              <ToolContent className="border-t border-neutral-border/60 bg-secondary-bg/20">
                {part.input !== undefined && part.state !== "input-streaming" ? (
                  <ToolInput input={part.input} />
                ) : null}
                <div className="p-4 pt-0">
                  {renderToolBody({
                    part,
                    toolName,
                    onNavigate,
                    rejectedDraftBatchIds,
                    setRejectedDraftBatchIds,
                  })}
                </div>
              </ToolContent>
            </Tool>
          );
        }

        if (isTextUIPart(part) && part.text) {
          return (
            <div
              key={`text-${partIndex}`}
              className="px-0 py-1 md:px-1"
            >
              <MessageResponse
                className={markdownClasses}
                data-testid="agent-chat-message-response"
              >
                {part.text}
              </MessageResponse>
            </div>
          );
        }

        return null;
      })}
    </div>
  );
}
