"use client";

import Link from "next/link";
import { ArrowUpRight, Check, ChevronRight, Circle } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import type { ReportDailyBrief } from "@/features/profile-reports/types";
import { cn } from "@/lib/utils";

type ProfileReportsBriefPanelsProps = {
  dailyBrief: ReportDailyBrief;
};

export function ProfileReportsBriefPanels({
  dailyBrief,
}: ProfileReportsBriefPanelsProps) {
  return (
    <section className="relative z-10 pl-12 md:pl-20">
      <div className="absolute left-0 top-1 flex h-8 w-8 items-center justify-center rounded-full border border-outline-variant bg-primary-bg text-secondary-text ring-4 ring-primary-bg md:left-4">
        <ChevronRight className="h-4 w-4" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.05fr)_380px]">
        <div className="rounded-[24px] border border-subtle-border bg-primary-card p-6 shadow-[0_8px_24px_rgba(25,28,29,0.06)]">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Next up
            </p>
            <h2 className="page-header-title mt-2">Today&apos;s priorities</h2>
          </div>

          <div className="space-y-4">
            {dailyBrief.recommendedActions.map((action) => (
              <article key={action.id} className="rounded-2xl bg-secondary-bg/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="section-title">{action.title}</h3>
                    <p className="body-readable mt-2 text-sm leading-6 text-secondary-text">
                      {action.description}
                    </p>
                  </div>
                  <Badge variant={action.status === "setup" ? "yellow" : "red"}>
                    {action.status === "setup" ? "Setup" : "Do next"}
                  </Badge>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-medium text-primary-text">
                    {action.impactLabel}
                  </p>
                  <Link
                    href={action.ctaHref}
                    className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                  >
                    {action.ctaLabel}
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>

        <aside className="rounded-[24px] border border-subtle-border bg-primary-card p-6 shadow-[0_8px_24px_rgba(25,28,29,0.06)]">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Recent work
            </p>
            <h2 className="page-header-title mt-2">Agent activity</h2>
          </div>

          <div className="relative pl-9">
            <div className="pointer-events-none absolute bottom-2 left-[11px] top-2 w-px bg-gradient-to-b from-outline-variant via-subtle-border to-transparent" />
            {dailyBrief.activity.map((item, index) => (
              <article
                key={item.id}
                className={cn(
                  "relative pb-8",
                  index === dailyBrief.activity.length - 1 ? "pb-0" : ""
                )}
              >
                <div className="absolute left-[-36px] top-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-subtle-border bg-primary-card">
                  {index === 0 ? (
                    <Check className="h-3.5 w-3.5 text-green" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 text-tertiary-text" />
                  )}
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={item.statusLabel === "Setup" ? "yellow" : "subtle"}
                      className="min-w-[86px] justify-center"
                    >
                      {item.statusLabel}
                    </Badge>
                  </div>
                  <span className="text-xs text-tertiary-text">{item.timeLabel}</span>
                </div>

                <h3 className="mt-5 text-[1.75rem] leading-[1.05] font-heading font-medium tracking-[-0.03em] text-primary-text">
                  {item.title}
                </h3>
                <p className="body-readable mt-4 text-sm leading-8 text-secondary-text">
                  {item.detail}
                </p>
                <p className="mt-5 text-sm font-medium text-primary-text">{item.impact}</p>
              </article>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}
