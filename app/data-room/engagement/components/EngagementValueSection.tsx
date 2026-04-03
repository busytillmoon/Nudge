"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useReactTable } from "@/features/table/hook";
import * as Table from "@/features/table/table";
import { createColumnHelper } from "@/features/table/utils";
import { useMockEngagementDashboard } from "@/features/engagement/api";
import type {
  EngagementPriority,
  EngagementRelationshipDirection,
  RelationshipAccount,
} from "@/features/engagement/types";
import { formatCompactNumber } from "@/lib/utils";
import {
  ArrowDownRight,
  ArrowUpRight,
  Handshake,
  Loader2,
  Repeat,
  Sparkles,
  Users,
} from "@/components/icons";

const TAB_OPTIONS: Array<{
  id: EngagementRelationshipDirection;
  label: string;
}> = [
    { id: "inbound", label: "Who engaged with me" },
    { id: "outbound", label: "Who I engaged" },
    { id: "mutual", label: "Mutual engagement" },
  ];

const PRIORITY_LABEL_CLASS: Record<EngagementPriority, string> = {
  high: "text-red",
  medium: "text-yellow",
  low: "text-secondary-text",
};

const columnBuilder = createColumnHelper<RelationshipAccount>();

function isRelationshipDirection(
  value: string
): value is EngagementRelationshipDirection {
  return TAB_OPTIONS.some((option) => option.id === value);
}

function formatDelta(value: number): string {
  if (value > 0) return `+${value}%`;
  if (value < 0) return `${value}%`;
  return "0%";
}

function formatMetricValue(
  value: number,
  unit?: "count" | "percent" | "score"
): string {
  if (unit === "percent") return `${value.toFixed(1)}%`;
  if (unit === "score") return value.toFixed(0);
  return formatCompactNumber(value);
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function truncateText(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength - 1).trimEnd()}...`;
}

function directionalActionCount(
  account: RelationshipAccount,
  direction: EngagementRelationshipDirection
): number {
  if (direction === "inbound") return account.inboundActions;
  if (direction === "outbound") return account.outboundActions;
  return account.mutualActions;
}

function getTabActionTotal(
  tabs: Array<{
    direction: EngagementRelationshipDirection;
    actionBreakdown: Record<string, number>;
  }>,
  direction: EngagementRelationshipDirection
): number {
  const tab = tabs.find((item) => item.direction === direction);
  if (!tab) return 0;

  return Object.values(tab.actionBreakdown).reduce(
    (sum, value) => sum + value,
    0
  );
}

export function EngagementValueSection({ handle }: { handle?: string }) {
  const { data, isLoading, error } = useMockEngagementDashboard(handle);
  const [activeDirection, setActiveDirection] =
    useState<EngagementRelationshipDirection>("inbound");
  const [hoveredVennRegion, setHoveredVennRegion] =
    useState<EngagementRelationshipDirection | null>(null);
  const [expandedInsightIds, setExpandedInsightIds] = useState<Set<string>>(
    new Set()
  );

  useEffect(() => {
    if (!data?.tabs?.length) return;
    const hasActiveDirection = data.tabs.some(
      (tab) => tab.direction === activeDirection
    );
    if (!hasActiveDirection) {
      setActiveDirection(data.tabs[0].direction);
    }
  }, [activeDirection, data?.tabs]);

  const activeTabData = useMemo(() => {
    if (!data?.tabs?.length) return null;
    return (
      data.tabs.find((tab) => tab.direction === activeDirection) ?? data.tabs[0]
    );
  }, [activeDirection, data?.tabs]);

  const maxPostEngagements = useMemo(() => {
    if (!data?.topPosts?.length) return 1;
    return Math.max(...data.topPosts.map((post) => post.totalEngagements), 1);
  }, [data?.topPosts]);

  const maxRelativeReach = useMemo(() => {
    const accounts = activeTabData?.accounts ?? [];
    if (!accounts.length) return 1;
    return Math.max(...accounts.map((account) => account.avg_views), 1);
  }, [activeTabData?.accounts]);

  const relationshipVenn = useMemo(() => {
    if (!data?.tabs?.length) {
      return {
        inbound: 0,
        outbound: 0,
        mutual: 0,
      };
    }

    const inbound = getTabActionTotal(data.tabs, "inbound");
    const outbound = getTabActionTotal(data.tabs, "outbound");
    const rawMutual = getTabActionTotal(data.tabs, "mutual");
    const minSide = Math.min(inbound, outbound);
    const mutual =
      minSide > 0 ? Math.min(rawMutual, Math.max(minSide - 1, 0)) : 0;

    return {
      inbound,
      outbound,
      mutual,
    };
  }, [data?.tabs]);

  const relationshipVennPercentages = useMemo(() => {
    const denominator =
      relationshipVenn.inbound + relationshipVenn.outbound - relationshipVenn.mutual;

    if (denominator <= 0) {
      return {
        inbound: 0,
        outbound: 0,
        mutual: 0,
      };
    }

    return {
      inbound: Math.max((relationshipVenn.inbound / denominator) * 100, 0),
      outbound: Math.max((relationshipVenn.outbound / denominator) * 100, 0),
      mutual: Math.max((relationshipVenn.mutual / denominator) * 100, 0),
    };
  }, [relationshipVenn]);


  const relationshipColumns = useMemo(() => {
    const { columns } = columnBuilder.build([
      columnBuilder.accessorFn((row) => row.handle, {
        id: "account",
        label: "Account",
        enableHiding: false,
        header: () => "Account",
        cell: (props) => {
          const account = props.row.original;
          return (
            <div className="flex min-w-0 items-center gap-2">

              <Image
                src="/placeholder-user.jpg"
                alt={`${account.handle} avatar`}
                width={24}
                height={24}
                className="size-6 rounded-full object-cover shrink-0"
              />
              <a
                href={`https://x.com/${account.handle}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block min-w-0 truncate font-medium text-primary-text hover:text-red"
              >
                {account.handle}
              </a>
            </div>
          );
        },
      }),
      columnBuilder.accessorFn((row) => row.segment, {
        id: "segment",
        label: "Segment",
        header: () => "Segment",
        cell: (props) => (
          <span className="rounded-full border border-subtle-border px-2 py-0.5 text-xs text-secondary-text">
            {props.getValue()}
          </span>
        ),
      }),
      columnBuilder.accessorFn(
        (row) => directionalActionCount(row, activeDirection),
        {
          id: "actions",
          label: "Actions",
          header: () => "Actions",
          cell: (props) => (
            <span className="font-medium text-primary-text tabular-nums">
              {formatCompactNumber(props.getValue())}
            </span>
          ),
        }
      ),
      columnBuilder.accessorFn((row) => row.followers, {
        id: "followers",
        label: "Followers",
        header: () => "Followers",
        cell: (props) => (
          <span className="text-secondary-text tabular-nums">
            {formatCompactNumber(props.getValue())}
          </span>
        ),
      }),
      columnBuilder.accessorFn((row) => row.lastInteractionAt, {
        id: "lastInteractionAt",
        label: "Last interaction",
        header: () => "Last interaction",
        cell: (props) => (
          <span className="text-secondary-text">{formatDate(props.getValue())}</span>
        ),
      }),
      columnBuilder.accessorFn((row) => row.avg_views, {
        id: "relativeReach",
        label: "Relative reach",
        header: () => "Relative reach",
        cell: (props) => {
          const avgViews = props.getValue();
          const relativeWidth =
            maxRelativeReach > 0
              ? Math.max(8, Math.round((avgViews / maxRelativeReach) * 100))
              : 0;

          return (
            <div className="flex items-center gap-2">
              <div className="h-1.5 w-20 rounded-full bg-tertiary-bg">
                <div
                  className="h-1.5 rounded-full bg-red"
                  style={{ width: `${avgViews > 0 ? relativeWidth : 0}%` }}
                />
              </div>
              <span className="text-xs text-primary-text tabular-nums">
                {formatCompactNumber(avgViews)}
              </span>
            </div>
          );
        },
      }),
    ]);

    return columns;
  }, [activeDirection, maxRelativeReach]);

  const relationshipTable = useReactTable({
    columns: relationshipColumns,
    data: activeTabData?.accounts ?? [],
  });

  const handleDirectionChange = (value: string) => {
    if (isRelationshipDirection(value)) {
      setActiveDirection(value);
    }
  };

  const toggleInsightExpansion = (insightId: string) => {
    setExpandedInsightIds((prev) => {
      const next = new Set(prev);
      if (next.has(insightId)) {
        next.delete(insightId);
      } else {
        next.add(insightId);
      }
      return next;
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-secondary-text" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-neutral-border bg-secondary-bg p-4 text-sm text-red">
        Unable to load engagement sections.
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-5">
      <section className="rounded-xl border border-neutral-border bg-secondary-bg p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-primary-text">
              Mentions and popularity overview
            </h2>
            <p className="text-xs text-secondary-text">
              {data.timeframeLabel} | Updated {formatDateTime(data.lastUpdatedAt)}
            </p>
          </div>
          <span className="rounded-full border border-subtle-border px-2.5 py-1 text-xs text-secondary-text">
            Mock API data
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {data.kpis.map((card) => {
            const isPositive = card.deltaPct >= 0;
            return (
              <article
                key={card.id}
                className="rounded-lg border border-subtle-border bg-primary-bg p-3"
              >
                <p className="text-xs text-secondary-text">{card.label}</p>
                <p className="mt-1 text-2xl font-semibold text-primary-text tabular-nums">
                  {formatMetricValue(card.value, card.unit)}
                </p>
                <div className="mt-2 flex items-center gap-1.5 text-xs">
                  {isPositive ? (
                    <ArrowUpRight className="h-3.5 w-3.5 text-green" />
                  ) : (
                    <ArrowDownRight className="h-3.5 w-3.5 text-red" />
                  )}
                  <span className={isPositive ? "text-green" : "text-red"}>
                    {formatDelta(card.deltaPct)}
                  </span>
                  <span className="text-tertiary-text">vs previous period</span>
                </div>
                <p className="mt-2 text-xs text-tertiary-text">
                  {card.helperText}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border border-neutral-border bg-secondary-bg p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-primary-text">
              Relationship intelligence
            </h2>
            <p className="text-xs text-secondary-text">
              Identify accounts worth deeper engagement.
            </p>
          </div>
          <Tabs
            value={activeDirection}
            onValueChange={handleDirectionChange}
            className="w-full md:w-auto"
          >
            <TabsList className="h-auto w-full justify-start rounded-none border-b border-subtle-border bg-transparent p-0 md:w-auto">
              {TAB_OPTIONS.map((option) => (
                <TabsTrigger
                  key={option.id}
                  value={option.id}
                  className="rounded-none border-b-2 border-transparent px-3 py-2 text-xs text-secondary-text transition-colors hover:text-primary-text data-[state=active]:border-red data-[state=active]:text-primary-text"
                >
                  {option.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {activeTabData && (
          <>
            <p className="mt-3 text-sm text-secondary-text">{activeTabData.summary}</p>

            <div className="mt-4 grid gap-4 xl:grid-cols-[320px_1fr]">
              <div className="rounded-lg border border-subtle-border bg-primary-bg p-3">
                <p className="text-xs text-tertiary-text">Relationship overlap</p>
                <div className="mt-3 relative flex justify-center pt-6">
                  {hoveredVennRegion ? (
                    <div
                      className={`pointer-events-none absolute -top-1 z-10 whitespace-nowrap rounded-md border border-subtle-border bg-primary-bg px-2 py-1 text-xs font-medium shadow-sm ${hoveredVennRegion === "inbound"
                        ? "left-[26%] -translate-x-1/2 text-[#ef4444]"
                        : hoveredVennRegion === "outbound"
                          ? "left-[74%] -translate-x-1/2 text-[#38bdf8]"
                          : "left-1/2 -translate-x-1/2 text-[#8b5cf6]"
                        }`}
                    >
                      {hoveredVennRegion === "inbound"
                        ? `Who engaged with me: ${formatCompactNumber(relationshipVenn.inbound)}`
                        : hoveredVennRegion === "outbound"
                          ? `Who I engaged: ${formatCompactNumber(relationshipVenn.outbound)}`
                          : `Mutual engagement: ${formatCompactNumber(relationshipVenn.mutual)}`}
                    </div>
                  ) : null}
                  <svg
                    viewBox="0 0 240 148"
                    className="h-[148px] w-full max-w-[240px]"
                    role="img"
                    aria-label="Venn diagram for relationship engagement overlap"
                    onMouseLeave={() => setHoveredVennRegion(null)}
                  >
                    <circle
                      cx="92"
                      cy="74"
                      r="52"
                      fill={
                        hoveredVennRegion === "inbound"
                          ? "rgba(239, 68, 68, 0.5)"
                          : "rgba(239, 68, 68, 0.35)"
                      }
                      stroke="rgba(239, 68, 68, 0.9)"
                      strokeWidth={hoveredVennRegion === "inbound" ? 2.4 : 1.4}
                      className="cursor-pointer transition-all"
                      onMouseEnter={() => setHoveredVennRegion("inbound")}
                    />
                    <circle
                      cx="148"
                      cy="74"
                      r="52"
                      fill={
                        hoveredVennRegion === "outbound"
                          ? "rgba(56, 189, 248, 0.5)"
                          : "rgba(56, 189, 248, 0.35)"
                      }
                      stroke="rgba(56, 189, 248, 0.9)"
                      strokeWidth={hoveredVennRegion === "outbound" ? 2.4 : 1.4}
                      className="cursor-pointer transition-all"
                      onMouseEnter={() => setHoveredVennRegion("outbound")}
                    />
                    <ellipse
                      cx="120"
                      cy="74"
                      rx="19"
                      ry="34"
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredVennRegion("mutual")}
                    />
                    <text
                      x="70"
                      y="78"
                      textAnchor="middle"
                      className="fill-primary-text text-sm font-semibold"
                    >
                      {formatMetricValue(relationshipVennPercentages.inbound, "percent")}
                    </text>
                    <text
                      x="170"
                      y="78"
                      textAnchor="middle"
                      className="fill-primary-text text-sm font-semibold"
                    >
                      {formatMetricValue(relationshipVennPercentages.outbound, "percent")}
                    </text>
                    <text
                      x="120"
                      y="78"
                      textAnchor="middle"
                      className="fill-primary-text text-sm font-semibold"
                    >
                      {formatMetricValue(relationshipVennPercentages.mutual, "percent")}
                    </text>
                  </svg>
                </div>
                <div className="mt-2 space-y-0.5 rounded-md border border-subtle-border bg-secondary-bg p-1.5">
                  <div className="grid grid-cols-[1fr_auto] items-center gap-x-2 rounded-sm px-1.5 py-1">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#ef4444]">
                      <span className="h-2 w-2 rounded-full bg-[#ef4444]" />
                      Who engaged with me
                    </span>
                    <span className="min-w-[4ch] text-right text-xs font-medium text-[#ef4444] tabular-nums">
                      {formatCompactNumber(relationshipVenn.inbound)}
                    </span>
                  </div>
                  <div className="grid grid-cols-[1fr_auto] items-center gap-x-2 rounded-sm px-1.5 py-1">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#38bdf8]">
                      <span className="h-2 w-2 rounded-full bg-[#38bdf8]" />
                      Who I engaged
                    </span>
                    <span className="min-w-[4ch] text-right text-xs font-medium text-[#38bdf8] tabular-nums">
                      {formatCompactNumber(relationshipVenn.outbound)}
                    </span>
                  </div>
                  <div className="grid grid-cols-[1fr_auto] items-center gap-x-2 rounded-sm px-1.5 py-1">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#8b5cf6]">
                      <span className="h-2 w-2 rounded-full bg-[#8b5cf6]" />
                      Mutual engagement
                    </span>
                    <span className="min-w-[4ch] text-right text-xs font-medium text-[#8b5cf6] tabular-nums">
                      {formatCompactNumber(relationshipVenn.mutual)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-subtle-border bg-primary-bg p-3">
                <Table.Container
                  className="max-h-[430px] overflow-y-auto overflow-x-hidden"
                  headerCellClassName="min-w-0 text-xs font-medium text-secondary-text"
                  bodyCellClassName="min-h-[42px] min-w-0"
                  defaultColumnTemplate="minmax(0,2.3fr) minmax(0,1.1fr) minmax(0,0.9fr) minmax(0,1fr) minmax(0,1.2fr) minmax(0,1.4fr)"
                  table={relationshipTable}
                  spacer={false}
                >
                  {!activeTabData.accounts.length ? (
                    <li className="col-span-full py-12 flex items-center justify-center text-xs text-tertiary-text">
                      No accounts found
                    </li>
                  ) : null}
                </Table.Container>
              </div>
            </div>
          </>
        )}
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-xl border border-neutral-border bg-secondary-bg p-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-red" />
            <h3 className="text-sm font-semibold text-primary-text">
              Actionable insights
            </h3>
          </div>
          <div className="mt-3 space-y-3 max-h-[450px] overflow-y-auto pr-1">
            {data.insights.map((insight) => {
              const isExpanded = expandedInsightIds.has(insight.id);
              const collapsedAction = truncateText(insight.action, 78);
              const hasExpandableContent =
                insight.description.length > 0 || insight.action.length > 78;

              return (
                <article
                  key={insight.id}
                  className="rounded-lg border border-subtle-border bg-primary-bg p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-primary-text">
                      {insight.title}
                    </p>
                    <span
                      className={`text-xs uppercase tracking-wide ${PRIORITY_LABEL_CLASS[insight.priority]}`}
                    >
                      {insight.priority}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-primary-text">
                    {isExpanded ? insight.action : collapsedAction}
                  </p>
                  {insight.expectedImpact ? (
                    <p className="mt-1.5 text-xs text-green">
                      Expected impact: {insight.expectedImpact}
                    </p>
                  ) : null}
                  {isExpanded ? (
                    <p className="mt-2 text-xs text-secondary-text">
                      {insight.description}
                    </p>
                  ) : null}
                  {hasExpandableContent ? (
                    <button
                      type="button"
                      onClick={() => toggleInsightExpansion(insight.id)}
                      className="mt-1.5 text-xs font-medium text-red hover:underline"
                    >
                      {isExpanded ? "Show less" : "Read more"}
                    </button>
                  ) : null}
                </article>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-neutral-border bg-secondary-bg p-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-red" />
            <h3 className="text-sm font-semibold text-primary-text">
              Posts driving relationship growth
            </h3>
          </div>
          <div className="mt-3 space-y-3">
            {data.topPosts.map((post) => {
              const barWidth = Math.max(
                8,
                Math.round((post.totalEngagements / maxPostEngagements) * 100)
              );
              return (
                <article
                  key={post.id}
                  className="rounded-lg border border-subtle-border bg-primary-bg p-3"
                >
                  <p className="text-sm text-primary-text line-clamp-2">{post.bodyPreview}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-secondary-text">
                    <span>{formatDate(post.publishedAt)}</span>
                    <span>{formatCompactNumber(post.views)} views</span>
                    <span>{formatCompactNumber(post.engagedAccounts)} engaged accounts</span>
                  </div>

                  <div className="mt-3 h-2 rounded-full bg-tertiary-bg">
                    <div
                      className="h-2 rounded-full bg-red"
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-primary-text tabular-nums">
                      {formatCompactNumber(post.totalEngagements)} interactions
                    </span>
                    <span className="text-tertiary-text">{post.standoutWhy}</span>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-3 rounded-lg border border-subtle-border bg-primary-bg p-3 text-xs text-secondary-text">
            <p className="flex items-center gap-1.5 text-primary-text font-medium">
              <Repeat className="h-3.5 w-3.5" />
              Keep compounding what works
            </p>
            <p className="mt-1">
              Prioritize follow-up content around top post themes and re-engage
              the same high-signal accounts within 48 hours.
            </p>
          </div>
        </section>
      </div>

      <div className="rounded-xl border border-dashed border-subtle-border bg-primary-bg px-4 py-3 text-xs text-secondary-text">
        <p className="flex items-center gap-1.5">
          <Handshake className="h-3.5 w-3.5 text-red" />
          This section uses frontend mock API contracts. Replace
          `fetchMockEngagementDashboard` with backend endpoints later without
          changing the UI structure.
        </p>
      </div>
    </div>
  );
}
