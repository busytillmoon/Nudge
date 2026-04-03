"use client";

import { cn } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";
import type { IntentCardItem, IntentLandingProps } from "./intent-landing-types";

const TAB_CLASSES = {
  compact: {
    base: "rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition",
    active:
      "border-red/30 bg-red/10 text-red shadow-[0_8px_14px_rgba(218,50,57,0.12)]",
    inactive:
      "border-subtle-border bg-primary-card text-secondary-text hover:bg-secondary-bg",
  },
  pill: {
    base: "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
    active: "bg-red text-inverse-text",
    inactive:
      "border border-subtle-border bg-primary-card text-secondary-text hover:text-primary-text",
  },
} as const;

export default function IntentLanding<T extends IntentCardItem>({
  hero,
  categories,
  activeCategoryId,
  onCategoryChange,
  disableTabs,
  visibleCards,
  renderCard,
  gridClassName = "md:grid-cols-3",
  aboveGrid,
  gridSectionRef,
  inputArea,
  quickLinks,
  disclaimer,
  tabVariant = "compact",
  layout = "centered",
  showDecoBlurs,
  className,
}: IntentLandingProps<T>) {
  const tabStyle = TAB_CLASSES[tabVariant];

  return (
    <section
      className={cn(
        "relative flex min-h-full w-full flex-col",
        showDecoBlurs && "items-stretch",
        className,
      )}
    >
      {showDecoBlurs ? (
        <>
          <div className="pointer-events-none absolute left-10 top-10 h-32 w-32 rounded-full bg-[#0b65c2]/6 blur-3xl" />
          <div className="pointer-events-none absolute bottom-8 right-12 h-24 w-24 rounded-full bg-red/5 blur-3xl" />
        </>
      ) : null}

      <div
        className={cn(
          "relative flex h-full w-full flex-col items-center gap-8",
          layout === "spread" ? "justify-between" : "justify-center",
        )}
      >
        {/* Hero */}
        <div className="flex flex-col items-center text-center">
          {hero.icon}
          <h1 className="max-w-4xl text-balance font-heading text-5xl leading-tight tracking-[-0.04em] text-red">
            {hero.heading}
          </h1>
          {hero.subheading ? (
            <p className="body-readable mx-auto mt-3 max-w-2xl text-sm leading-6 text-secondary-text">
              {hero.subheading}
            </p>
          ) : null}
        </div>

        {/* Category tabs */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              aria-pressed={activeCategoryId === category.id}
              onClick={() => onCategoryChange(category.id)}
              disabled={disableTabs}
              className={cn(
                tabStyle.base,
                activeCategoryId === category.id
                  ? tabStyle.active
                  : tabStyle.inactive,
              )}
            >
              {category.label}
            </button>
          ))}
        </div>

        {aboveGrid}

        {/* Card grid */}
        <div
          ref={gridSectionRef}
          className={cn("grid w-full gap-3", gridClassName)}
        >
          {visibleCards.map((card, index) => renderCard(card, index))}
        </div>

        {/* Bottom section: quick links + input + disclaimer */}
        {inputArea || quickLinks || disclaimer ? (
          <div className="w-full">
            {quickLinks}

            {inputArea ? (
              <form
                className="w-full"
                onSubmit={inputArea.onSubmit}
              >
                <div className="rounded-[24px] border border-black/[0.06] bg-[color-mix(in_srgb,var(--primary-bg)_74%,white_26%)] p-4 shadow-[0_-8px_48px_rgba(15,23,42,0.08),0_-4px_12px_rgba(15,23,42,0.04)] backdrop-blur-[16px] dark:border-white/[0.08] dark:bg-[color-mix(in_srgb,var(--sidebar-bg,var(--primary-bg))_88%,black_12%)] dark:shadow-[0_-10px_54px_rgba(0,0,0,0.32),0_-4px_14px_rgba(0,0,0,0.18)]">
                  <Textarea
                    ref={inputArea.textareaRef}
                    value={inputArea.query}
                    onChange={(event) =>
                      inputArea.onQueryChange(event.target.value)
                    }
                    placeholder={inputArea.placeholder}
                    disabled={inputArea.isBusy}
                    className="!min-h-[32px] !border-0 !bg-transparent !px-0 !py-0 text-sm text-primary-text !shadow-none !ring-0 resize-none disabled:cursor-wait disabled:opacity-80 focus-visible:!ring-0 focus-visible:!ring-offset-0"
                    {...inputArea.textareaProps}
                  />

                  {inputArea.renderStatus?.()}

                  <div className="mt-1 flex items-center justify-between gap-3">
                    <div className="flex-1" />
                    {inputArea.renderToolbar()}
                  </div>
                </div>
              </form>
            ) : null}

            {disclaimer}
          </div>
        ) : null}
      </div>
    </section>
  );
}
