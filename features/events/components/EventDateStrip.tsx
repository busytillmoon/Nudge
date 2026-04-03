"use client";

import { useMemo, useRef } from "react";
import { ChevronLeft, ChevronRight } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { EventListItem } from "../types";

/** Returns current month key, e.g. "2026-03" */
export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

const FULL_MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
] as const;

function toMonthKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function parseEventDate(event: EventListItem): string | null {
  const raw = event.startDateTime ?? event.eventDate;
  if (!raw) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return toMonthKey(parsed);
}

export interface DateStripMonth {
  key: string;        // "YYYY-MM"
  monthName: string;  // "Mar"
  fullMonthName: string; // "March"
  year: number;
  count: number;
}

export function useDateStrip(events: EventListItem[]) {
  return useMemo(() => {
    const countByMonth = new Map<string, number>();
    let tbaCount = 0;

    for (const event of events) {
      const monthKey = parseEventDate(event);
      if (monthKey) {
        countByMonth.set(monthKey, (countByMonth.get(monthKey) ?? 0) + 1);
      } else {
        tbaCount++;
      }
    }

    const sortedKeys = [...countByMonth.keys()].sort();

    const months: DateStripMonth[] = sortedKeys.map((key) => {
      const [yearStr, monthStr] = key.split("-");
      const year = Number(yearStr);
      const monthIndex = Number(monthStr) - 1;
      return {
        key,
        monthName: MONTH_NAMES[monthIndex],
        fullMonthName: FULL_MONTH_NAMES[monthIndex],
        year,
        count: countByMonth.get(key) ?? 0,
      };
    });

    return { months, tbaCount };
  }, [events]);
}

export default function EventDateStrip({
  months,
  tbaCount,
  selectedMonth,
  onSelectMonth,
}: {
  months: DateStripMonth[];
  tbaCount: number;
  selectedMonth: string | null;
  onSelectMonth: (month: string | null) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const currentMonthKey = useMemo(() => getCurrentMonthKey(), []);

  const scroll = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const amount = el.clientWidth * 0.6;
    el.scrollBy({
      left: direction === "left" ? -amount : amount,
      behavior: "smooth",
    });
  };

  if (months.length === 0 && tbaCount === 0) return null;

  return (
    <div className="relative flex items-center gap-1">
      <button
        type="button"
        onClick={() => scroll("left")}
        className="hidden shrink-0 items-center justify-center rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] p-1 text-secondary-text transition-colors hover:bg-secondary-bg hover:text-primary-text sm:flex"
        aria-label="Scroll left"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <div
        ref={scrollRef}
        className="scrollbar-none flex flex-1 gap-1.5 overflow-x-auto"
      >
        {/* All button */}
        <button
          type="button"
          onClick={() => onSelectMonth(null)}
          className={cn(
            "flex shrink-0 flex-col items-center rounded-lg border px-3 py-2 text-xs transition-colors",
            selectedMonth === null
              ? "border-[color-mix(in_srgb,var(--red)_30%,transparent)] bg-[color-mix(in_srgb,var(--red)_10%,transparent)] text-[var(--red)] font-semibold"
              : "border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] text-secondary-text hover:bg-secondary-bg"
          )}
        >
          <span className="text-[11px] font-medium leading-none">All</span>
          <span className="mt-0.5 text-sm font-semibold leading-none">
            months
          </span>
        </button>

        {months.map((month) => {
          const isCurrentMonth = month.key === currentMonthKey;

          return (
            <button
              key={month.key}
              type="button"
              onClick={() =>
                onSelectMonth(selectedMonth === month.key ? null : month.key)
              }
              className={cn(
                "flex shrink-0 flex-col items-center rounded-lg border px-3 py-2 text-xs transition-colors",
                selectedMonth === month.key
                  ? "border-[color-mix(in_srgb,var(--red)_30%,transparent)] bg-[color-mix(in_srgb,var(--red)_10%,transparent)] text-[var(--red)] font-semibold"
                  : "border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] text-secondary-text hover:bg-secondary-bg"
              )}
            >
              <span className="text-sm font-semibold leading-none">
                {month.monthName}
              </span>
              <span className="mt-0.5 text-[10px] leading-none text-tertiary-text">
                {month.year}
              </span>
              {month.count > 0 && (
                <span
                  className={cn(
                    "mt-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-none",
                    selectedMonth === month.key
                      ? "bg-[color-mix(in_srgb,var(--red)_20%,transparent)] text-[var(--red)]"
                      : "bg-secondary-bg text-tertiary-text"
                  )}
                >
                  {month.count}
                </span>
              )}
              {isCurrentMonth && (
                <span className="mt-0.5 text-[9px] font-medium leading-none text-[var(--red)]">
                  Now
                </span>
              )}
            </button>
          );
        })}

        {tbaCount > 0 && (
          <button
            type="button"
            onClick={() =>
              onSelectMonth(selectedMonth === "tba" ? null : "tba")
            }
            className={cn(
              "flex shrink-0 flex-col items-center rounded-lg border px-3 py-2 text-xs transition-colors",
              selectedMonth === "tba"
                ? "border-[color-mix(in_srgb,var(--red)_30%,transparent)] bg-[color-mix(in_srgb,var(--red)_10%,transparent)] text-[var(--red)] font-semibold"
                : "border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] text-secondary-text hover:bg-secondary-bg"
            )}
          >
            <span className="text-sm font-semibold leading-none">
              TBA
            </span>
            <span className="mt-0.5 text-[10px] leading-none text-tertiary-text">
              —
            </span>
            <span
              className={cn(
                "mt-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-none",
                selectedMonth === "tba"
                  ? "bg-[color-mix(in_srgb,var(--red)_20%,transparent)] text-[var(--red)]"
                  : "bg-secondary-bg text-tertiary-text"
              )}
            >
              {tbaCount}
            </span>
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => scroll("right")}
        className="hidden shrink-0 items-center justify-center rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] p-1 text-secondary-text transition-colors hover:bg-secondary-bg hover:text-primary-text sm:flex"
        aria-label="Scroll right"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
