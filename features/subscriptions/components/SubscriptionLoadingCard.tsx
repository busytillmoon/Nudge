"use client";

import { Loader2, Sparkles } from "@/components/icons";
import { cn } from "@/lib/utils";

interface SubscriptionLoadingCardProps {
  title: string;
  description: string;
}

export function SubscriptionLoadingCard({
  title,
  description,
}: SubscriptionLoadingCardProps) {
  const statusItems = [
    {
      label: "Looking up your active plan",
      active: true,
    },
    {
      label: "Confirming premium access",
      active: false,
    },
    {
      label: "Preparing this page",
      active: false,
    },
  ];

  return (
    <div
      className="mx-auto w-full max-w-[560px] rounded-2xl border border-subtle-border bg-primary-card p-6 shadow-sm md:p-8"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-subtle-border bg-secondary-bg">
          <Loader2 className="h-5 w-5 animate-spin text-red" />
        </div>
        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-red/20 bg-red/5 px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-red">
          <Sparkles className="h-3 w-3" />
          Access Check
        </div>
        <h2 className="mt-4 text-xl font-heading font-semibold text-primary-text">
          {title}
        </h2>
        <p className="mt-2 max-w-md text-sm text-secondary-text">
          {description}
        </p>
      </div>

      <div className="mt-6 grid gap-2">
        {statusItems.map((item) => (
          <div
            key={item.label}
            className="flex items-center gap-3 rounded-lg border border-subtle-border bg-secondary-bg/65 px-3 py-3"
          >
            {item.active ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-red" />
            ) : (
              <div className="h-2 w-2 shrink-0 rounded-full bg-subtle-border" />
            )}
            <span
              className={cn(
                "text-sm",
                item.active ? "font-medium text-primary-text" : "text-secondary-text"
              )}
            >
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
