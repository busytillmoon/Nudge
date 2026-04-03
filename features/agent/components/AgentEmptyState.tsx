"use client";

import { useState } from "react";
import { ArrowUp } from "@/components/icons";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import type { UserContext } from "@/features/agent/shared";
import { ModelSelectorDisplay } from "./AgentModelDisplay";
import type { SuggestionTab, TaggedSuggestion } from "./agent-chat-types";

// ---------------------------------------------------------------------------
// Suggested prompts
// ---------------------------------------------------------------------------

const SUGGESTION_TABS = [
  "Recommended",
  "Profile DNA",
  "Research",
  "Audience",
  "Creators",
  "Campaigns",
  "Outreach",
] as const;

const SUGGESTED_PROMPTS: TaggedSuggestion[] = [
  { text: "Find 20 high-intent accounts and draft first DM wave", tab: "Outreach" },
  { text: "How do I improve my Profile DNA?", tab: "Profile DNA" },
  { text: "What campaign should I launch this week?", tab: "Campaigns" },
  { text: "Show me VCs based in the US.", tab: "Research" },
  { text: "Find projects going to Token2049 with strong quality scores.", tab: "Research" },
  { text: "Show potential customers for a DeFi product.", tab: "Audience" },
  { text: "Find creators in RWA with more than 10k followers.", tab: "Creators" },
  { text: "Who should I target for my next campaign?", tab: "Campaigns" },
];

function buildDynamicSuggestions(userContext: UserContext): TaggedSuggestion[] {
  const suggestions: TaggedSuggestion[] = [];
  if (userContext.watchlists.length > 0) {
    const first = userContext.watchlists[0];
    suggestions.push({
      text: `Find followers of my "${first.name}" watchlist who are VCs.`,
      tab: "Audience",
    });
  }
  if (userContext.audiences.length > 0) {
    const first = userContext.audiences[0];
    suggestions.push({
      text: `Show my "${first.name}" list.`,
      tab: "Audience",
    });
  }
  return suggestions;
}

function getGreetingName(displayName: string) {
  const trimmed = displayName.trim();
  if (!trimmed || trimmed === "User") return "there";
  if (trimmed.startsWith("@")) return trimmed.replace(/^@+/, "");
  return trimmed.split(/\s+/)[0] ?? "there";
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface AgentEmptyStateProps {
  input: string;
  onInputChange: (value: string) => void;
  onSubmit: (e?: { preventDefault?: () => void }) => void;
  onSuggestion: (text: string) => void;
  userContext: UserContext;
  isCatalogReady: boolean;
  isCatalogLoading: boolean;
  catalogError: boolean;
  onRetryCatalog: () => void;
  isLoading: boolean;
  canSubmit: boolean;
  knowsUser: boolean;
}

export function AgentEmptyState({
  input,
  onInputChange,
  onSubmit,
  onSuggestion,
  userContext,
  isCatalogReady,
  isCatalogLoading,
  catalogError,
  onRetryCatalog,
  isLoading,
  canSubmit,
  knowsUser,
}: AgentEmptyStateProps) {
  const [activeTab, setActiveTab] = useState<SuggestionTab>("Recommended");
  const { getDisplayName } = useTwitterDatabaseSync();

  const composerPlaceholder = isCatalogLoading
    ? "Loading directory filters..."
    : catalogError
      ? "Retry loading filters to start chatting..."
      : "Ask Dopamyn anything...";

  const dynamicSuggestions = buildDynamicSuggestions(userContext);

  const allSuggestions: TaggedSuggestion[] = knowsUser
    ? [
        ...dynamicSuggestions,
        ...SUGGESTED_PROMPTS,
      ]
    : [
        { text: "Tell me about my project and goals", tab: "Recommended" },
        ...SUGGESTED_PROMPTS,
        ...dynamicSuggestions,
      ];

  const filteredSuggestions =
    activeTab === "Recommended"
      ? allSuggestions.slice(0, 3)
      : allSuggestions.filter((suggestion) => suggestion.tab === activeTab).slice(0, 3);
  const greetingName = getGreetingName(getDisplayName());

  const renderComposerStatus = () => {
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
  };

  return (
    <>
      <div className="relative flex min-h-0 flex-1 flex-col bg-primary-bg animate-in fade-in duration-300 md:hidden">
        <div className="flex min-h-0 flex-1 flex-col px-4 pt-2 pb-[calc(156px+env(safe-area-inset-bottom))]">
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1 items-center justify-center pb-4 pt-1">
              <div className="w-full max-w-[330px] text-center">
                <p className="text-center text-[15px] leading-none tracking-[-0.03em] text-secondary-text">
                  Hi {greetingName}
                </p>
                <h2 className="mt-3 text-center font-heading text-[42px] leading-[0.96] tracking-[-0.045em] text-red">
                  Work with your
                  <br />
                  agentic growth team
                </h2>
              </div>
            </div>

            <div className="mt-auto flex flex-col gap-3">
              <div className="-mx-1 flex snap-x snap-mandatory items-center gap-2 overflow-x-auto px-1 pb-1 scrollbar-none">
                {SUGGESTION_TABS.map((tab) => (
                  <button
                    key={`mobile-tab-${tab}`}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={cn(
                      "snap-start whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors",
                      activeTab === tab
                        ? "bg-red text-inverse-text"
                        : "border border-subtle-border bg-primary-card text-secondary-text hover:text-primary-text"
                    )}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {filteredSuggestions.map((suggestion) => (
                <button
                  key={`mobile-${suggestion.text}`}
                  type="button"
                  onClick={() => onSuggestion(suggestion.text)}
                  disabled={!isCatalogReady || isLoading}
                  className="w-full rounded-[30px] border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-5 py-4 text-left shadow-[var(--table-chip-shadow)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)] disabled:pointer-events-none disabled:opacity-50"
                >
                  <span className="block text-[14px] font-medium leading-[1.35] tracking-[-0.02em] text-primary-text">
                    {suggestion.text}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-4 bottom-0 pb-[calc(8px+env(safe-area-inset-bottom))]">
          <form
            onSubmit={onSubmit}
            className="pointer-events-auto w-full rounded-[24px] border border-neutral-border bg-[color-mix(in_srgb,var(--primary-bg)_74%,white_26%)] p-[18px] shadow-[0_-8px_48px_rgba(15,23,42,0.08),0_-4px_12px_rgba(15,23,42,0.04)] backdrop-blur-[16px] dark:bg-[color-mix(in_srgb,var(--sidebar-bg,var(--primary-bg))_88%,black_12%)] dark:shadow-[0_-10px_54px_rgba(0,0,0,0.32),0_-4px_14px_rgba(0,0,0,0.18)]"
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
              className="!min-h-[32px] !border-0 !bg-transparent !px-0 !py-0 text-[14px] leading-[1.45] text-primary-text !shadow-none !ring-0 resize-none disabled:cursor-wait disabled:opacity-80 focus-visible:!ring-0 focus-visible:!ring-offset-0"
            />
            {isCatalogLoading || catalogError ? (
              <div className="mt-2">{renderComposerStatus()}</div>
            ) : null}

            <div className="mt-1 flex items-center justify-end gap-3">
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
      </div>

      <div className="hidden flex-1 flex-col animate-in fade-in duration-300 md:flex md:items-center md:justify-center md:px-6 md:pb-6 md:pt-6">
        <div className="mx-auto flex w-full max-w-[800px] flex-col items-center gap-8">
          <div className="flex w-full flex-col items-center gap-8">
            <h2 className="font-heading text-5xl tracking-[-0.04em] text-red text-center leading-tight">
              Work with your
              <br />
              agentic growth team
            </h2>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {SUGGESTION_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                    activeTab === tab
                      ? "bg-red text-inverse-text"
                      : "border border-subtle-border bg-primary-card text-secondary-text hover:text-primary-text"
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="grid w-full gap-3 md:grid-cols-3">
              {filteredSuggestions.map((suggestion) => (
                <button
                  key={suggestion.text}
                  type="button"
                  onClick={() => onSuggestion(suggestion.text)}
                  disabled={!isCatalogReady || isLoading}
                  className="group rounded-[30px] border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-4 py-3 text-left shadow-[var(--table-chip-shadow)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)] disabled:pointer-events-none disabled:opacity-50"
                >
                  <p className="text-sm font-medium leading-5 text-primary-text">
                    {suggestion.text}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={onSubmit}
            className="w-full rounded-[24px] border border-neutral-border bg-[color-mix(in_srgb,var(--primary-bg)_74%,white_26%)] p-[18px] shadow-[0_-8px_48px_rgba(15,23,42,0.08),0_-4px_12px_rgba(15,23,42,0.04)] backdrop-blur-[16px] dark:bg-[color-mix(in_srgb,var(--sidebar-bg,var(--primary-bg))_88%,black_12%)] dark:shadow-[0_-10px_54px_rgba(0,0,0,0.32),0_-4px_14px_rgba(0,0,0,0.18)]"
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
              className="!min-h-[32px] !border-0 !bg-transparent !px-0 !py-0 text-[14px] leading-[1.45] text-primary-text !shadow-none !ring-0 resize-none disabled:cursor-wait disabled:opacity-80 focus-visible:!ring-0 focus-visible:!ring-offset-0"
            />
            {isCatalogLoading || catalogError ? (
              <div className="mt-2">{renderComposerStatus()}</div>
            ) : null}

            <div className="mt-1 flex items-center justify-end gap-3">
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
      </div>
    </>
  );
}
