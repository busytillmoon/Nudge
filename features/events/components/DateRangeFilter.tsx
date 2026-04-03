"use client";

import { useCallback, useMemo, useState } from "react";
import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  addMonths,
  subYears,
  endOfDay,
  format,
} from "date-fns";
import { CalendarIcon, ChevronDown } from "@/components/icons";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import type { DateRange } from "react-day-picker";

type PresetKey = "this-week" | "this-month" | "next-6-months" | "this-year" | "custom" | "past-events";

interface Preset {
  key: PresetKey;
  label: string;
  getRange: () => { from: Date; to: Date };
}

const PRESETS: Preset[] = [
  {
    key: "this-week",
    label: "This week",
    getRange: () => {
      const now = new Date();
      return { from: startOfWeek(now, { weekStartsOn: 1 }), to: endOfWeek(now, { weekStartsOn: 1 }) };
    },
  },
  {
    key: "this-month",
    label: "This month",
    getRange: () => {
      const now = new Date();
      return { from: startOfMonth(now), to: endOfMonth(now) };
    },
  },
  {
    key: "next-6-months",
    label: "Next 6 months",
    getRange: () => {
      const now = new Date();
      return { from: now, to: endOfMonth(addMonths(now, 5)) };
    },
  },
  {
    key: "this-year",
    label: "This year",
    getRange: () => {
      const now = new Date();
      return { from: startOfYear(now), to: endOfYear(now) };
    },
  },
];

const PAST_EVENTS_PRESET: Preset = {
  key: "past-events",
  label: "Past events",
  getRange: () => {
    const now = new Date();
    return { from: subYears(now, 50), to: endOfDay(now) };
  },
};

interface DateRangeFilterProps {
  dateFrom: string | undefined;
  dateTo: string | undefined;
  onChangeRange: (from: string | undefined, to: string | undefined) => void;
  className?: string;
}

export default function DateRangeFilter({
  dateFrom,
  dateTo,
  onChangeRange,
  className,
}: DateRangeFilterProps) {
  const [open, setOpen] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);

  const activePreset = useMemo<PresetKey | null>(() => {
    if (!dateFrom || !dateTo) return null;
    for (const preset of PRESETS) {
      const { from, to } = preset.getRange();
      if (format(from, "yyyy-MM-dd") === dateFrom && format(to, "yyyy-MM-dd") === dateTo) {
        return preset.key;
      }
    }
    const { from, to } = PAST_EVENTS_PRESET.getRange();
    if (format(from, "yyyy-MM-dd") === dateFrom && format(to, "yyyy-MM-dd") === dateTo) {
      return "past-events";
    }
    return "custom";
  }, [dateFrom, dateTo]);

  const displayLabel = useMemo(() => {
    if (!dateFrom && !dateTo) return "Upcoming";
    const preset = PRESETS.find((p) => p.key === activePreset);
    if (preset) return preset.label;
    if (activePreset === "past-events") return "Past events";
    // Custom range — show compact dates
    const fromStr = dateFrom ? format(new Date(dateFrom), "MMM d") : "...";
    const toStr = dateTo ? format(new Date(dateTo), "MMM d, yyyy") : "...";
    return `${fromStr} – ${toStr}`;
  }, [dateFrom, dateTo, activePreset]);

  const handlePreset = useCallback(
    (preset: Preset) => {
      const { from, to } = preset.getRange();
      onChangeRange(format(from, "yyyy-MM-dd"), format(to, "yyyy-MM-dd"));
      setShowCalendar(false);
      setOpen(false);
    },
    [onChangeRange]
  );

  const handleClear = useCallback(() => {
    onChangeRange(undefined, undefined);
    setShowCalendar(false);
    setOpen(false);
  }, [onChangeRange]);

  const handleCalendarSelect = useCallback(
    (range: DateRange | undefined) => {
      if (!range) return;
      const from = range.from ? format(range.from, "yyyy-MM-dd") : undefined;
      const to = range.to ? format(range.to, "yyyy-MM-dd") : undefined;
      onChangeRange(from, to);
      // Close once both ends are selected
      if (range.from && range.to) {
        setTimeout(() => setOpen(false), 200);
      }
    },
    [onChangeRange]
  );

  const calendarRange: DateRange | undefined = useMemo(() => {
    if (!dateFrom && !dateTo) return undefined;
    return {
      from: dateFrom ? new Date(dateFrom) : undefined,
      to: dateTo ? new Date(dateTo) : undefined,
    };
  }, [dateFrom, dateTo]);

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setShowCalendar(false);
      }}
    >
      <PopoverTrigger asChild>
        <button
          className={cn(
            "table-chip flex h-8 w-full select-none items-center justify-between rounded-full px-3 text-[13px] font-body font-medium leading-4 text-secondary-text",
            "placeholder:text-muted-foreground focus:outline-none focus:ring-0 focus:ring-offset-0",
            className,
          )}
          style={{ fontSize: "13px", lineHeight: "16px" }}
        >
          <div
            className="flex min-w-0 flex-1 items-center gap-[6px] text-[13px] leading-4"
            style={{ fontSize: "13px", lineHeight: "16px" }}
          >
            <CalendarIcon className="h-4 w-4 shrink-0 text-secondary-text" />
            <span className="font-body font-medium text-current whitespace-nowrap">
              {displayLabel}
            </span>
          </div>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-tertiary-text" />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className={cn(
          "w-auto min-w-[220px] rounded-lg border-subtle-border bg-primary-card p-0 text-primary-text shadow-[var(--shadow-md)]",
          showCalendar && "w-auto",
        )}
      >
        {showCalendar ? (
          <div className="flex flex-col">
            <button
              onClick={() => setShowCalendar(false)}
              className="flex items-center gap-1.5 px-3 pt-3 pb-1 text-xs text-tertiary-text hover:text-primary-text transition-colors"
            >
              <ChevronDown className="h-3 w-3 rotate-90" />
              Back to presets
            </button>
            <Calendar
              mode="range"
              selected={calendarRange}
              onSelect={handleCalendarSelect}
              numberOfMonths={2}
              defaultMonth={dateFrom ? new Date(dateFrom) : new Date()}
            />
          </div>
        ) : (
          <div className="flex flex-col py-1">
            {/* Header */}
            <div className="flex items-center gap-2 px-3 py-2.5 text-tertiary-text text-sm font-normal">
              <CalendarIcon className="w-3 h-3 text-tertiary-text" />
              Date range
            </div>

            {/* Clear / Upcoming option */}
            <button
              onClick={handleClear}
              className={cn(
                "px-3 py-2 text-left text-sm rounded-md mx-1 transition-colors",
                !dateFrom && !dateTo
                  ? "text-red font-normal"
                  : "text-primary-text font-normal hover:text-red",
              )}
            >
              Upcoming
            </button>

            {/* Presets */}
            {PRESETS.map((preset) => (
              <button
                key={preset.key}
                onClick={() => handlePreset(preset)}
                className={cn(
                  "px-3 py-2 text-left text-sm rounded-md mx-1 transition-colors",
                  activePreset === preset.key
                    ? "text-red font-normal"
                    : "text-primary-text font-normal hover:text-red",
                )}
              >
                {preset.label}
              </button>
            ))}

            {/* Custom */}
            <button
              onClick={() => setShowCalendar(true)}
              className={cn(
                "px-3 py-2 text-left text-sm rounded-md mx-1 transition-colors",
                activePreset === "custom"
                  ? "text-red font-normal"
                  : "text-primary-text font-normal hover:text-red",
              )}
            >
              Custom range...
            </button>

            {/* Past events */}
            <button
              onClick={() => handlePreset(PAST_EVENTS_PRESET)}
              className={cn(
                "px-3 py-2 text-left text-sm rounded-md mx-1 transition-colors",
                activePreset === "past-events"
                  ? "text-red font-normal"
                  : "text-primary-text font-normal hover:text-red",
              )}
            >
              Past events
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
