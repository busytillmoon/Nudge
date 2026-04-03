"use client";

import { Check } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import type { ReportDailyBrief } from "@/features/profile-reports/types";

type ProfileReportsOperatingSnapshotProps = {
  dailyBrief: ReportDailyBrief;
};

export function ProfileReportsOperatingSnapshot({
  dailyBrief,
}: ProfileReportsOperatingSnapshotProps) {
  return (
    <section className="relative z-10 mb-16 pl-12 md:pl-20">
      <div className="absolute left-0 top-1 flex h-8 w-8 items-center justify-center rounded-full border border-subtle-border bg-primary-bg text-secondary-text ring-4 ring-primary-bg md:left-4">
        <Check className="h-3.5 w-3.5" />
      </div>

      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
          Operating snapshot
        </p>
        <h2 className="page-header-title mt-2">What moved today</h2>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {dailyBrief.movers.map((mover) => (
          <article
            key={mover.id}
            data-testid="operator-kpi-card"
            className="rounded-[24px] border border-subtle-border bg-primary-card p-5 shadow-[0_8px_24px_rgba(25,28,29,0.06)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-tertiary-text">
                  {mover.label}
                </p>
                <h3 className="mt-3 text-2xl font-heading font-medium text-primary-text">
                  {mover.value}
                </h3>
              </div>
              <Badge
                variant={
                  mover.trend === "up"
                    ? "green"
                    : mover.trend === "down"
                      ? "yellow"
                      : "subtle"
                }
              >
                {mover.changeLabel}
              </Badge>
            </div>
            <p className="mt-3 text-sm leading-6 text-secondary-text">
              {mover.insight}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
