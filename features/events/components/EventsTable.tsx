"use client";

import { useEffect, useMemo, useRef } from "react";
import type * as Ttable from "@tanstack/react-table";
import { CalendarIcon, Globe, MapPin, Sparkles, UsersIcon } from "@/components/icons";
import { useObserver } from "@/hooks/use-observer";
import { cn, formatCompactNumber } from "@/lib/utils";
import { useReactTable } from "@/features/table/hook";
import * as Table from "@/features/table/table";
import { createColumnHelper } from "@/features/table/utils";
import type { EventListItem } from "../types";

const columnBuilder = createColumnHelper<EventListItem>();

const EVENTS_COLUMN_WIDTHS: Record<string, string> = {
  event: "minmax(300px, 1.9fr)",
  date: "minmax(170px, 1.1fr)",
  location: "minmax(180px, 1.1fr)",
  guests: "minmax(112px, 0.75fr)",
  vcShare: "minmax(120px, 0.78fr)",
  projectShare: "minmax(128px, 0.82fr)",
  kolShare: "minmax(116px, 0.76fr)",
  score: "minmax(96px, 0.72fr)",
};

function formatDateLabel(value?: string) {
  if (!value) return "Date TBA";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

function formatTimeLabel(value?: string) {
  if (!value) return undefined;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

function formatShare(percentage?: number, count?: number) {
  if (percentage == null && count == null) return null;
  return {
    percentage:
      percentage != null ? `${percentage.toFixed(percentage >= 10 ? 0 : 1)}%` : "--",
    count:
      typeof count === "number"
        ? `${new Intl.NumberFormat("en").format(count)} people`
        : undefined,
  };
}

function formatGuests(value?: number) {
  if (typeof value !== "number") return "--";
  if (value < 1000) return value.toLocaleString();
  return formatCompactNumber(value, 1);
}

function scoreTone(score?: number) {
  if (typeof score !== "number") return "bg-secondary-bg text-tertiary-text";
  if (score >= 80) return "bg-[#EAF8EF] text-[#17803d]";
  if (score >= 60) return "bg-[#EEF5FF] text-[#0b65c2]";
  return "bg-[var(--red-bg)] text-[var(--red)]";
}

export default function EventsTable({
  events,
  isLoading,
  error,
  hasMore,
  isFetchingNextPage,
  onLoadMore,
  onTableInstance,
}: {
  events: EventListItem[];
  isLoading: boolean;
  error?: Error | null;
  hasMore: boolean;
  isFetchingNextPage: boolean;
  onLoadMore: () => void;
  onTableInstance?: (table: Ttable.Table<EventListItem> | null) => void;
}) {
  const loadMoreRef = useRef<HTMLLIElement>(null);

  useObserver(
    loadMoreRef,
    () => {
      if (!hasMore || isLoading || isFetchingNextPage) return;
      onLoadMore();
    },
    [hasMore, isLoading, isFetchingNextPage, onLoadMore]
  );

  const { columns } = useMemo(
    () =>
      columnBuilder.build([
        columnBuilder.accessorFn((row) => row.eventName, {
          id: "event",
          label: "Event",
          enableHiding: false,
          header: () => (
            <span className="flex items-center gap-1.5">
              <CalendarIcon className="h-3 w-3" />
              Event
            </span>
          ),
          cell: ({ row }) => {
            const event = row.original;
            return (
              <div className="flex min-w-0 flex-col gap-1 py-0.5">
                <span className="truncate font-medium text-primary-text">
                  {event.eventName}
                </span>
                <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-tertiary-text">
                  {event.megaEventName ? (
                    <span className="inline-flex max-w-full items-center rounded-full bg-secondary-bg px-2 py-0.5 text-[11px] font-medium text-secondary-text">
                      <span className="truncate">{event.megaEventName}</span>
                    </span>
                  ) : null}
                  {event.eventUrl ? (
                    <a
                      href={event.eventUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(eventClick) => eventClick.stopPropagation()}
                      className="text-[11px] font-medium text-[#0b65c2] transition-colors hover:text-[#084f96]"
                    >
                      Open event
                    </a>
                  ) : null}
                </div>
              </div>
            );
          },
        }),
        columnBuilder.accessorFn(
          (row) => row.startDateTime ?? row.eventDate ?? "",
          {
            id: "date",
            label: "Date",
            header: () => (
              <span className="flex items-center gap-1.5">
                <CalendarIcon className="h-3 w-3" />
                Date
              </span>
            ),
            cell: ({ row }) => {
              const event = row.original;
              const primary = formatDateLabel(event.startDateTime ?? event.eventDate);
              const startTime = formatTimeLabel(event.startDateTime);
              const endTime = formatTimeLabel(event.endDateTime);
              const secondary = startTime
                ? `${startTime}${endTime ? ` - ${endTime}` : ""}`
                : event.timezone ?? "Time TBA";

              return (
                <div className="flex flex-col py-0.5">
                  <span className="text-primary-text">{primary}</span>
                  <span className="text-xs text-tertiary-text">{secondary}</span>
                </div>
              );
            },
          }
        ),
        columnBuilder.accessorFn(
          (row) => [row.city, row.country].filter(Boolean).join(", "),
          {
            id: "location",
            label: "Location",
            header: () => (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3 w-3" />
                Location
              </span>
            ),
            cell: ({ row }) => {
              const event = row.original;
              const location =
                [event.city, event.country].filter(Boolean).join(", ") || "Location TBA";

              return (
                <div className="flex flex-col py-0.5">
                  <span className="truncate text-primary-text">{location}</span>
                  <span className="text-xs text-tertiary-text">
                    {event.timezone ?? "Timezone TBA"}
                  </span>
                </div>
              );
            },
          }
        ),
        columnBuilder.accessorFn((row) => row.guestsCount ?? 0, {
          id: "guests",
          label: "Guests",
          header: () => (
            <span className="flex items-center gap-1.5">
              <UsersIcon className="h-3 w-3" />
              Guests
            </span>
          ),
          cell: ({ row }) => (
            <div className="py-0.5">
              <span className="text-primary-text">
                {formatGuests(row.original.guestsCount)}
              </span>
            </div>
          ),
        }),
        columnBuilder.accessorFn((row) => row.vcPercentage ?? -1, {
          id: "vcShare",
          label: "VC share",
          header: () => (
            <span className="flex items-center gap-1.5">
              <Globe className="h-3 w-3" />
              VC share
            </span>
          ),
          cell: ({ row }) => {
            const share = formatShare(row.original.vcPercentage, row.original.vcCount);
            if (!share) return <span className="text-tertiary-text">--</span>;
            return (
              <div className="flex flex-col py-0.5">
                <span className="text-primary-text">{share.percentage}</span>
                {share.count ? (
                  <span className="text-xs text-tertiary-text">{share.count}</span>
                ) : null}
              </div>
            );
          },
        }),
        columnBuilder.accessorFn((row) => row.projectPercentage ?? -1, {
          id: "projectShare",
          label: "Project share",
          header: () => (
            <span className="flex items-center gap-1.5">
              <Globe className="h-3 w-3" />
              Project share
            </span>
          ),
          cell: ({ row }) => {
            const share = formatShare(
              row.original.projectPercentage,
              row.original.projectCount
            );
            if (!share) return <span className="text-tertiary-text">--</span>;
            return (
              <div className="flex flex-col py-0.5">
                <span className="text-primary-text">{share.percentage}</span>
                {share.count ? (
                  <span className="text-xs text-tertiary-text">{share.count}</span>
                ) : null}
              </div>
            );
          },
        }),
        columnBuilder.accessorFn((row) => row.kolPercentage ?? -1, {
          id: "kolShare",
          label: "KOL share",
          header: () => (
            <span className="flex items-center gap-1.5">
              <Globe className="h-3 w-3" />
              KOL share
            </span>
          ),
          cell: ({ row }) => {
            const share = formatShare(row.original.kolPercentage, row.original.kolCount);
            if (!share) return <span className="text-tertiary-text">--</span>;
            return (
              <div className="flex flex-col py-0.5">
                <span className="text-primary-text">{share.percentage}</span>
                {share.count ? (
                  <span className="text-xs text-tertiary-text">{share.count}</span>
                ) : null}
              </div>
            );
          },
        }),
        columnBuilder.accessorFn((row) => row.eventScore ?? -1, {
          id: "score",
          label: "Score",
          header: () => (
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3 w-3" />
              Score
            </span>
          ),
          cell: ({ row }) => {
            const score = row.original.eventScore;

            return (
              <div className="py-0.5">
                <span
                  className={cn(
                    "inline-flex min-w-[52px] items-center justify-center rounded-full px-2 py-1 text-xs font-semibold",
                    scoreTone(score)
                  )}
                >
                  {typeof score === "number" ? score.toFixed(score >= 10 ? 0 : 1) : "--"}
                </span>
              </div>
            );
          },
        }),
      ]),
    []
  );

  const table = useReactTable({
    columns,
    data: events,
    manualSorting: true,
    manualFiltering: true,
  });

  useEffect(() => {
    onTableInstance?.(table);
    return () => onTableInstance?.(null);
  }, [onTableInstance, table]);

  const errorMessage =
    error instanceof Error ? error.message : error ? "Failed to load events." : undefined;

  return (
    <Table.Container
      table={table}
      isLoading={isLoading}
      error={errorMessage}
      hasMore={hasMore}
      loadMoreRef={loadMoreRef}
      defaultColumnWidths={EVENTS_COLUMN_WIDTHS}
      className="min-h-[440px]"
      rowClassName="group/row hover:bg-subtle-bg transition-colors"
      spacer={false}
    >
      {!isLoading && !errorMessage && events.length === 0 ? (
        <li className="col-span-full flex min-h-[280px] items-center justify-center px-6 py-16">
          <div className="max-w-md text-center">
            <div className="text-sm font-medium text-primary-text">
              No events match the current filters.
            </div>
            <p className="mt-2 text-sm text-secondary-text">
              Try widening the year, guest threshold, or mega event selection.
            </p>
          </div>
        </li>
      ) : null}
    </Table.Container>
  );
}
