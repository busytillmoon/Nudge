"use client";

import { Fragment, useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUp, Loader2 } from "@/components/icons";
import IntentLanding from "@/features/common/components/IntentLanding";
import type { IntentCategory } from "@/features/common/components/intent-landing-types";
import { ModelSelectorDisplay } from "@/features/agent/components/AgentModelDisplay";
import type { DirectoryAssistantResponse } from "@/features/directory/assistant/shared";
import type {
  DirectoryIntentCategory,
  DirectoryIntentQuickLink,
  DirectoryIntentTemplate,
} from "@/features/directory/config/directoryIntentPaths";

interface DirectoryPageClientProps {
  categories: readonly DirectoryIntentCategory[];
  templates: readonly DirectoryIntentTemplate[];
  quickLinks: readonly DirectoryIntentQuickLink[];
}

const EMPTY_PROMPT_MESSAGE =
  "Ask for an audience, company, or signal first, then run the search.";

const FALLBACK_ERROR_MESSAGE =
  "Could not start that search right now. Try one of the templates below.";

type DirectoryCard = DirectoryIntentTemplate & { categoryId: string };

export default function DirectoryPageClient({
  categories,
  templates,
  quickLinks,
}: DirectoryPageClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeCategoryId, setActiveCategoryId] = useState(
    categories[0]?.id ?? "",
  );
  const [isNavigating, startTransition] = useTransition();

  const runGuidedSearch = useCallback(
    async (rawQuery: string) => {
      const trimmed = rawQuery.trim();

      if (!trimmed) {
        setFeedback(EMPTY_PROMPT_MESSAGE);
        return;
      }

      setIsSubmitting(true);
      setFeedback(null);

      try {
        const response = await fetch("/api/directory/chat-filter", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: trimmed }),
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const payload = (await response.json()) as DirectoryAssistantResponse;

        if (payload.search?.href) {
          startTransition(() => {
            router.push(payload.search!.href);
          });
          return;
        }

        setFeedback(
          payload.message ||
            "Could not map that request into a directory search yet.",
        );
      } catch {
        setFeedback(FALLBACK_ERROR_MESSAGE);
      } finally {
        setIsSubmitting(false);
      }
    },
    [router],
  );

  // Auto-submit when redirected from agents with ?q= param
  useEffect(() => {
    const q = searchParams.get("q");
    if (q) {
      setQuery(q);
      void runGuidedSearch(q);
    }
    // Only run on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTemplateSelect = useCallback(
    async (template: DirectoryIntentTemplate) => {
      if (template.href) {
        setFeedback(null);
        startTransition(() => {
          router.push(template.href!);
        });
        return;
      }

      if (!template.query) return;

      setQuery(template.query);
      await runGuidedSearch(template.query);
    },
    [router, runGuidedSearch],
  );

  const isBusy = isSubmitting || isNavigating;

  const visibleTemplates = templates.filter(
    (t) => t.categoryId === activeCategoryId,
  );

  const intentCategories: IntentCategory[] = categories.map((c) => ({
    id: c.id,
    label: c.label,
  }));

  const cards: DirectoryCard[] = visibleTemplates.map((t) => ({
    ...t,
    categoryId: t.categoryId,
  }));

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6">
      <IntentLanding
        hero={{
          heading: (
            <>
              Find the right people
              <br />
              in Web3
            </>
          ),
        }}
        categories={intentCategories}
        activeCategoryId={activeCategoryId}
        onCategoryChange={(id) => {
          setActiveCategoryId(id);
          if (feedback) setFeedback(null);
        }}
        disableTabs={isBusy}
        tabVariant="pill"
        visibleCards={cards}
        renderCard={(card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => {
              void handleTemplateSelect(card);
            }}
            disabled={isBusy}
            className="group rounded-2xl border border-subtle-border bg-primary-card px-4 py-4 text-left shadow-[var(--surface-shadow-sm)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--surface-shadow-md)] disabled:pointer-events-none disabled:opacity-50"
          >
            <p className="text-sm font-medium leading-5 text-primary-text">
              {card.title}
            </p>
            <p className="mt-1 text-xs leading-5 text-secondary-text">
              {card.description}
            </p>
          </button>
        )}
        inputArea={{
          query,
          onQueryChange: (value) => {
            setQuery(value);
            if (feedback) setFeedback(null);
          },
          placeholder: "Describe who you want to find in Web3.",
          isBusy,
          textareaProps: {
            id: "directory-intent-query",
            onKeyDown: (event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void runGuidedSearch(query);
              }
            },
          },
          onSubmit: (event) => {
            event.preventDefault();
            void runGuidedSearch(query);
          },
          renderStatus: () =>
            feedback ? (
              <div
                aria-live="polite"
                className="mt-2 text-xs text-secondary-text"
              >
                {feedback}
              </div>
            ) : null,
          renderToolbar: () => (
            <>
              <ModelSelectorDisplay />
              <button
                type="submit"
                aria-label="Search directory"
                disabled={isBusy || !query.trim()}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-text text-inverse-text transition-opacity disabled:opacity-30"
              >
                {isBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ArrowUp className="h-3.5 w-3.5" />
                )}
              </button>
            </>
          ),
        }}
        quickLinks={
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-secondary-text">
            <span>Or browse directly:</span>
            {quickLinks.map((quickLink, index) => (
              <Fragment key={quickLink.id}>
                <Link
                  href={quickLink.href}
                  className="font-medium text-primary-text transition-colors hover:text-red"
                >
                  {quickLink.label}
                </Link>
                {index < quickLinks.length - 1 ? (
                  <span className="text-tertiary-text">&middot;</span>
                ) : null}
              </Fragment>
            ))}
          </div>
        }
        className="mx-auto w-full max-w-[800px]"
      />
    </div>
  );
}
