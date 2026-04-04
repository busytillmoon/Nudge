"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { cn } from "@/lib/utils";
import {
  ICP_COVERAGE_SNAPSHOT,
  buildIcpCoverageActions,
  buildIcpCoverageBlockers,
  buildIcpCoverageStats,
  formatCompact,
  formatFull,
  formatPercent,
} from "@/features/profile-reports/demo-state";

const ICP_ACTIVITY_LOG = [
  {
    id: "icp-log-1",
    status: "Completed",
    timeLabel: "Today, 08:40",
    title: "Warm ICP list refreshed",
    detail:
      "The reachable segment was rescored so the next warm sprint only includes qualified accounts.",
    impact: "The next DM sprint can start immediately.",
  },
  {
    id: "icp-log-2",
    status: "Recommended",
    timeLabel: "Today, 09:15",
    title: "Reply wave prioritized",
    detail:
      "The highest-likelihood reply targets were ranked from the current coverage gap.",
    impact: "Expected to widen ICP reach outside the warm segment.",
  },
  {
    id: "icp-log-3",
    status: "Queued",
    timeLabel: "Today, 10:00",
    title: "Proof-content sprint drafted",
    detail:
      "Content themes were aligned to the pain points showing up across untouched ICP accounts.",
    impact: "Improves conversion quality before scaling paid or creator distribution.",
  },
];

function normalizeHandle(handle?: string | null) {
  return (handle ?? "").trim().replace(/^@/, "");
}

export function IcpCoveragePage({
  handle,
  reportTitle = "ICP Coverage",
  reportDescription,
}: {
  handle?: string | null;
  reportTitle?: string;
  reportDescription?: string;
}) {
  const [selectedActionId, setSelectedActionId] = useState<string | null>(null);
  const normalizedHandle = normalizeHandle(handle);
  const handleLabel = normalizedHandle ? `@${normalizedHandle}` : null;

  const stats = useMemo(() => buildIcpCoverageStats(ICP_COVERAGE_SNAPSHOT), []);
  const blockers = useMemo(
    () => buildIcpCoverageBlockers(ICP_COVERAGE_SNAPSHOT),
    [],
  );
  const rankedActions = useMemo(
    () => buildIcpCoverageActions(ICP_COVERAGE_SNAPSHOT),
    [],
  );

  useEffect(() => {
    if (!selectedActionId && rankedActions[0]) {
      setSelectedActionId(rankedActions[0].id);
    }
  }, [rankedActions, selectedActionId]);

  const selectedAction =
    rankedActions.find((action) => action.id === selectedActionId) ?? rankedActions[0];

  const railSegments = [
    {
      id: "warm",
      label: "Warm",
      value: ICP_COVERAGE_SNAPSHOT.warmAccounts,
      width: `${Math.max(stats.coverageRate, 2)}%`,
      tone: "from-[#0b65c2] to-[#4e97f4]",
    },
    {
      id: "contacted",
      label: "Contacted",
      value: ICP_COVERAGE_SNAPSHOT.contactedAccounts,
      width: `${Math.max(stats.contactCoverageRate, 2)}%`,
      tone: "from-[#ff6156] to-[#ff8a7b]",
    },
    {
      id: "replied",
      label: "Replied",
      value: ICP_COVERAGE_SNAPSHOT.repliedAccounts,
      width: `${Math.max(stats.replyCoverageRate, 2)}%`,
      tone: "from-[#f3a51c] to-[#f9c96d]",
    },
    {
      id: "engaged",
      label: "Engaged",
      value: ICP_COVERAGE_SNAPSHOT.engagedAccounts,
      width: `${Math.max(stats.engagementRate, 2)}%`,
      tone: "from-[#16a34a] to-[#5ed38b]",
    },
  ];

  const pageTitle = handleLabel ? `${handleLabel} ${reportTitle}` : reportTitle;
  const pageDescription = handleLabel
    ? reportDescription ??
      `Measure how much of ${handleLabel}'s ideal market is already within reach, then launch the action most likely to close the gap.`
    : reportDescription ??
      "Measure how much of the ideal market is already within reach, then launch the action most likely to close the gap.";

  return (
    <div className="page-stack">
      <PageHeader
        title={pageTitle}
        description={pageDescription}
        action={
          handleLabel ? (
            <Badge variant="red">Campaign host {handleLabel}</Badge>
          ) : (
            <Badge variant="red">Flagship report</Badge>
          )
        }
      />

      <section className="surface-card-strong relative overflow-hidden rounded-[30px] p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-90"
          style={{
            background:
              "radial-gradient(circle at top right, rgba(255,97,86,0.12), transparent 32%), radial-gradient(circle at bottom left, rgba(11,101,194,0.09), transparent 30%)",
          }}
        />

        <div className="relative">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="subtle">
              Segment: {ICP_COVERAGE_SNAPSHOT.segmentLabel}
            </Badge>
            <Badge variant="blue">
              ICP coverage {formatPercent(stats.coverageRate)}
            </Badge>
            <Badge variant="green">
              +{ICP_COVERAGE_SNAPSHOT.deltaPctPoints.toFixed(1)} pts vs last 7d
            </Badge>
          </div>

          <div className="mt-8 grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_320px]">
            <div>
              <div className="flex flex-wrap items-end gap-3">
                <p className="text-6xl leading-none font-heading font-medium tracking-[-0.04em] text-primary-text sm:text-7xl">
                  {formatCompact(ICP_COVERAGE_SNAPSHOT.totalAddressableUsers)}
                </p>
                <p className="pb-2 text-base text-secondary-text">
                  reachable {ICP_COVERAGE_SNAPSHOT.segmentLabel.toLowerCase()}
                </p>
              </div>

              <p className="mt-5 max-w-2xl text-base leading-7 text-secondary-text">
                Coverage is moving, but the ICP gap is still dominated by warm accounts that have never been contacted and a wide untouched market outside the current follower graph.
              </p>

              <div className="mt-8 rounded-[28px] border border-subtle-border bg-primary-card/80 p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-sm text-secondary-text">Warm ICP accounts</p>
                    <p className="mt-2 text-3xl font-heading font-medium text-primary-text">
                      {formatFull(ICP_COVERAGE_SNAPSHOT.warmAccounts)}
                    </p>
                    <p className="mt-2 text-sm text-secondary-text">
                      {formatPercent(stats.followerFitRate)} of the current follower base matches the ICP.
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-sm text-secondary-text">Untouched ICP gap</p>
                    <p className="mt-2 text-3xl font-heading font-medium text-primary-text">
                      {formatFull(stats.untouchedAccounts)}
                    </p>
                    <p className="mt-2 text-sm text-secondary-text">
                      Accounts still outside your current reach.
                    </p>
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  {railSegments.map((segment) => (
                    <div key={segment.id}>
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="text-primary-text">{segment.label}</span>
                        <span className="text-secondary-text">
                          {formatFull(segment.value)}
                        </span>
                      </div>
                      <div className="mt-2 h-3 overflow-hidden rounded-full bg-subtle-bg">
                        <div
                          className={cn(
                            "h-full rounded-full bg-gradient-to-r",
                            segment.tone,
                          )}
                          style={{ width: segment.width }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-[28px] border border-subtle-border bg-primary-card/80 p-5">
              <p className="text-sm text-secondary-text">North-star KPI</p>
              <p className="mt-4 text-5xl font-heading font-medium tracking-[-0.05em] text-primary-text">
                {formatPercent(stats.coverageRate)}
              </p>
              <p className="mt-3 text-sm leading-6 text-secondary-text">
                ICP coverage = warm ICP accounts divided by the total addressable market.
              </p>

              <div className="mt-5 grid gap-3">
                <div className="rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4">
                  <p className="text-sm text-secondary-text">Contact coverage</p>
                  <p className="mt-2 text-2xl font-heading font-medium text-primary-text">
                    {formatPercent(stats.contactCoverageRate)}
                  </p>
                </div>
                <div className="rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4">
                  <p className="text-sm text-secondary-text">Reply coverage</p>
                  <p className="mt-2 text-2xl font-heading font-medium text-primary-text">
                    {formatPercent(stats.replyCoverageRate)}
                  </p>
                </div>
                <div className="rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4">
                  <p className="text-sm text-secondary-text">Engaged ICP accounts</p>
                  <p className="mt-2 text-2xl font-heading font-medium text-primary-text">
                    {formatFull(ICP_COVERAGE_SNAPSHOT.engagedAccounts)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-surface">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Badge variant="red">Next best action</Badge>
            <h2 className="mt-4 text-2xl font-heading font-medium text-primary-text">
              {selectedAction.title}
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-secondary-text">
              {selectedAction.description}
            </p>
          </div>
          <Badge variant="subtle">{selectedAction.step}</Badge>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <article className="rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4">
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
              Expected lift
            </p>
            <p className="mt-2 text-sm font-medium text-primary-text">
              {selectedAction.expectedLift}
            </p>
          </article>
          <article className="rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4 sm:col-span-2">
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
              Why now
            </p>
            <p className="mt-2 text-sm leading-6 text-secondary-text">
              {selectedAction.blocker}
            </p>
          </article>
        </div>

        <div className="mt-6">
          <p className="text-sm font-medium text-primary-text">Why this is next</p>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-secondary-text">
            {blockers.map((blocker) => (
              <li key={blocker} className="flex gap-2">
                <span aria-hidden="true" className="text-tertiary-text">
                  *
                </span>
                <span>{blocker}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <Button asChild size="lg">
            <Link data-testid="icp-primary-cta" href={selectedAction.ctaHref}>
              {selectedAction.ctaLabel}
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </Button>

          <Button asChild size="lg" variant="outline">
            <Link href="/agents">
              Open execution chat
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      <section>
        <div className="section-heading">
          <h2 className="section-title">Other ranked actions</h2>
          <p className="section-subtitle">
            Keep one action in motion. Switch only when priority changes.
          </p>
        </div>

        <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rankedActions.map((action) => {
            const Icon = action.icon;
            const isSelected = action.id === selectedAction?.id;

            return (
              <button
                key={action.id}
                data-testid="icp-action-card"
                type="button"
                onClick={() => setSelectedActionId(action.id)}
                className={cn(
                  "section-surface text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red/20",
                  isSelected
                    ? "border-red/25 bg-red-bg/10 shadow-[var(--shadow-md)]"
                    : "hover:-translate-y-0.5 hover:border-primary-border hover:shadow-[var(--shadow-md)]",
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-subtle-bg text-primary-text">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-primary-text">
                        {action.title}
                      </p>
                      <p className="text-xs text-tertiary-text">
                        {action.channel}
                      </p>
                    </div>
                  </div>
                  <Badge variant={isSelected ? "red" : "subtle"}>
                    {action.step}
                  </Badge>
                </div>
                <p className="mt-3 text-sm leading-6 text-secondary-text">
                  {action.expectedLift}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <details className="section-surface group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
            <div>
              <h2 className="section-title">Recent activity</h2>
              <p className="section-subtitle">
                Supporting context from the agent layer.
              </p>
            </div>
            <Badge variant="subtle">{ICP_ACTIVITY_LOG.length} updates</Badge>
          </summary>

          <div className="mt-4 grid gap-3 xl:grid-cols-3">
            {ICP_ACTIVITY_LOG.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-subtle-border bg-secondary-bg/60 p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <Badge
                    variant={
                      item.status === "Completed"
                        ? "green"
                        : item.status === "Queued"
                          ? "yellow"
                          : "blue"
                    }
                  >
                    {item.status}
                  </Badge>
                  <span className="text-xs text-tertiary-text">
                    {item.timeLabel}
                  </span>
                </div>

                <h3 className="mt-3 text-base font-heading font-medium text-primary-text">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-secondary-text">
                  {item.detail}
                </p>
                <p className="mt-3 text-sm font-medium text-primary-text">
                  {item.impact}
                </p>
              </article>
            ))}
          </div>
        </details>
      </section>
    </div>
  );
}
