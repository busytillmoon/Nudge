"use client";

import { useEffect, useCallback, useDeferredValue, useMemo, useRef, useState } from "react";
import {
  ArrowUpDown,
  CalendarIcon,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  Sparkles,
  Tag,
  UsersIcon,
  X,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandGroup, CommandItem, CommandList } from "@/components/ui/command";
import { Switch } from "@/components/ui/switch";
import { SearchableMultiSelectFilter } from "@/components/ui/searchable-multi-select-filter";
import Dropdown from "@/components/dropdown-2";
import { formatMegaEventName, getMegaEventDisplayName, getMegaEventLogoUrl, getMegaEventLocation } from "@/features/audiences/audienceFilterConfig";
import { PageHeader, PageHeaderIconChip } from "@/components/ui/page-header";
import { TableSummaryMetric } from "@/components/ui/table-summary-metric";
import { useEventsFilterOptions } from "@/features/directory/api";
import DateRangeFilter from "./DateRangeFilter";
import EventCard from "./EventCard";
import EventDetailDrawer from "./EventDetailDrawer";
import EventsSidebar from "./EventsSidebar";
import { useEventsCount, useEventsList } from "../api";
import type {
  EventListItem,
  EventSortKey,
  EventsFilters,
  EventsListPage,
} from "../types";

const FILTER_PILL_CLASSNAME =
  "table-chip h-8 w-auto rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-2.5 text-[13px] font-body font-medium text-secondary-text shadow-[var(--table-chip-shadow)] hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]";

const TOOLBAR_SEARCH_CLASS =
  "table-chip relative flex h-8 items-center overflow-hidden rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] text-secondary-text shadow-[var(--table-chip-shadow)] transition-[width,padding,background-color,border-color,box-shadow] duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:border-[var(--table-chip-border)] hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)] focus-within:ring-1 focus-within:ring-secondary-text/50";

const GUEST_THRESHOLD_OPTIONS = [
  { value: "all", label: "Any attendee count", selectedLabel: "Any attendee count" },
  { value: "50", label: "50+ attendees", selectedLabel: "50+ attendees" },
  { value: "100", label: "100+ attendees", selectedLabel: "100+ attendees" },
  { value: "250", label: "250+ attendees", selectedLabel: "250+ attendees" },
  { value: "500", label: "500+ attendees", selectedLabel: "500+ attendees" },
];

const SCORE_THRESHOLD_OPTIONS = [
  { value: "all", label: "Any score", selectedLabel: "Any score" },
  { value: "50", label: "50+ event score", selectedLabel: "50+ event score" },
  { value: "70", label: "70+ event score", selectedLabel: "70+ event score" },
  { value: "85", label: "85+ event score", selectedLabel: "85+ event score" },
];

function toTitleCase(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

function parseDateValue(value?: string | null): number {
  if (!value) return Number.NaN;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value;
  return new Date(normalized).getTime();
}

const SORT_OPTIONS: Array<{
  value: EventSortKey;
  label: string;
  selectedLabel: string;
}> = [
  {
    value: "event_date_asc",
    label: "Earliest first",
    selectedLabel: "Earliest first",
  },
  {
    value: "event_date_desc",
    label: "Latest first",
    selectedLabel: "Latest first",
  },
  {
    value: "guests_count_desc",
    label: "Most guests",
    selectedLabel: "Most guests",
  },
  {
    value: "event_score_desc",
    label: "Highest score",
    selectedLabel: "Highest score",
  },
  {
    value: "vc_percentage_desc",
    label: "Highest VC share",
    selectedLabel: "Highest VC share",
  },
  {
    value: "kol_percentage_desc",
    label: "Highest KOL share",
    selectedLabel: "Highest KOL share",
  },
  {
    value: "country_asc",
    label: "Country A-Z",
    selectedLabel: "Country A-Z",
  },
];

type ActiveChip = {
  id: string;
  label: string;
};

const INTERESTED_EVENTS_KEY = "dopamyn-events-interested";

function getEventIdentityKey(event: EventListItem): string {
  const preferredId = [event.eventApiId, event.id]
    .map((value) => value?.trim())
    .find(
      (value): value is string =>
        Boolean(value) && value !== event.megaEventId
    );

  if (preferredId) return preferredId;

  return [
    event.megaEventId ?? event.megaEventName ?? "event",
    event.eventName,
    event.startDateTime ?? event.endDateTime ?? event.eventDate ?? "tba",
    event.city ?? "",
    event.country ?? "",
  ]
    .map((part) => part.trim().toLowerCase() || "unknown")
    .join("||");
}

function dedupeEventItems(events: EventListItem[]): EventListItem[] {
  const seen = new Set<string>();
  return events.filter((event) => {
    const key = getEventIdentityKey(event);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function loadInterestedEvents(): EventListItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(INTERESTED_EVENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as EventListItem[];
    return Array.isArray(parsed) ? dedupeEventItems(parsed) : [];
  } catch {
    return [];
  }
}

function saveInterestedEvents(events: EventListItem[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      INTERESTED_EVENTS_KEY,
      JSON.stringify(dedupeEventItems(events))
    );
  } catch {
    return;
  }
}

/* ── Mega event date-range helper ── */

function formatMegaEventDateRange(
  startDate?: string | null,
  endDate?: string | null,
): string | null {
  const timestamps = [startDate, endDate]
    .filter(Boolean)
    .map((value) => parseDateValue(value))
    .filter((timestamp) => !Number.isNaN(timestamp));
  if (timestamps.length === 0) return null;
  const minDate = new Date(Math.min(...timestamps));
  const maxDate = new Date(Math.max(...timestamps));
  const fmt = (d: Date) =>
    new Intl.DateTimeFormat("en", { month: "short" }).format(d);
  const minY = minDate.getFullYear();
  const maxY = maxDate.getFullYear();
  const minM = minDate.getMonth();
  const maxM = maxDate.getMonth();
  if (minY === maxY && minM === maxM) return `${fmt(minDate)} ${minY}`;
  if (minY === maxY) return `${fmt(minDate)} – ${fmt(maxDate)} ${minY}`;
  return `${fmt(minDate)} ${minY} – ${fmt(maxDate)} ${maxY}`;
}

/* ── Date helpers ── */

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function toMonthKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function getEventDateKey(event: EventListItem): string | null {
  const raw = event.startDateTime ?? event.eventDate;
  if (!raw) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return toDateKey(parsed);
}

function getEventMonthKey(event: EventListItem): string | null {
  const raw = event.startDateTime ?? event.eventDate;
  if (!raw) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return toMonthKey(parsed);
}

function formatMonthLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split("-");
  const d = new Date(Number(yearStr), Number(monthStr) - 1, 1);
  return new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(d);
}

/** Compact day label for the sticky month pill: "Sunday, March 22" */
function formatDayLabelCompact(dateKey: string): string | null {
  if (dateKey === "tba") return null;
  const d = new Date(dateKey + "T00:00:00");
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(d);
}

function formatDayLabel(dateKey: string): string {
  const d = new Date(dateKey + "T00:00:00");
  if (Number.isNaN(d.getTime())) return dateKey;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);
  const diffMs = target.getTime() - today.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  const formatted = new Intl.DateTimeFormat("en", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(d);

  if (diffDays === 0) return `Today · ${formatted}`;
  if (diffDays === 1) return `Tomorrow · ${formatted}`;
  if (diffDays === -1) return `Yesterday · ${formatted}`;
  return formatted;
}

function getDateStatus(dateKey: string): "today" | "upcoming" | "past" {
  if (dateKey === "tba") return "upcoming";
  const d = new Date(dateKey + "T00:00:00");
  if (Number.isNaN(d.getTime())) return "upcoming";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);
  const diff = target.getTime() - today.getTime();
  if (diff === 0) return "today";
  if (diff < 0) return "past";
  return "upcoming";
}

function getMonthStatus(monthKey: string): "current" | "upcoming" | "past" {
  const now = new Date();
  const currentMonthKey = toMonthKey(now);
  if (monthKey === currentMonthKey) return "current";
  return monthKey < currentMonthKey ? "past" : "upcoming";
}

/* ── Two-level grouping: Month → Date → Events ── */

interface DateGroup {
  dateKey: string;
  label: string;
  events: EventListItem[];
  status: "today" | "upcoming" | "past";
}

interface MonthGroup {
  monthKey: string;
  label: string;
  status: "current" | "upcoming" | "past";
  dateGroups: DateGroup[];
  eventCount: number;
}

function groupEventsByMonthAndDate(events: EventListItem[]): MonthGroup[] {
  // First pass: bucket events by month, then by date
  const monthMap = new Map<string, Map<string, EventListItem[]>>();
  const tba: EventListItem[] = [];

  for (const event of events) {
    const monthKey = getEventMonthKey(event);
    const dateKey = getEventDateKey(event);

    if (!monthKey || !dateKey) {
      tba.push(event);
      continue;
    }

    let dateMap = monthMap.get(monthKey);
    if (!dateMap) {
      dateMap = new Map();
      monthMap.set(monthKey, dateMap);
    }

    let list = dateMap.get(dateKey);
    if (!list) {
      list = [];
      dateMap.set(dateKey, list);
    }
    list.push(event);
  }

  const sortedMonths = [...monthMap.keys()].sort();
  const result: MonthGroup[] = sortedMonths.map((monthKey) => {
    const dateMap = monthMap.get(monthKey)!;
    const sortedDates = [...dateMap.keys()].sort();
    const dateGroups: DateGroup[] = sortedDates.map((dateKey) => ({
      dateKey,
      label: formatDayLabel(dateKey),
      events: dateMap.get(dateKey)!,
      status: getDateStatus(dateKey),
    }));
    const eventCount = dateGroups.reduce((s, g) => s + g.events.length, 0);
    return {
      monthKey,
      label: formatMonthLabel(monthKey),
      status: getMonthStatus(monthKey),
      dateGroups,
      eventCount,
    };
  });

  if (tba.length > 0) {
    result.push({
      monthKey: "tba",
      label: "Date TBA",
      status: "upcoming",
      dateGroups: [
        {
          dateKey: "tba",
          label: "Date TBA",
          events: tba,
          status: "upcoming",
        },
      ],
      eventCount: tba.length,
    });
  }

  return result;
}

/* ── Sub-group events within a day by mega event ── */

interface MegaEventSubGroup {
  megaEventKey: string; // megaEventId or "__none__"
  megaEventName: string | null;
  events: EventListItem[];
}

function groupDayEventsByMegaEvent(events: EventListItem[]): MegaEventSubGroup[] {
  const grouped = new Map<string, { name: string | null; events: EventListItem[] }>();
  const order: string[] = [];

  for (const event of events) {
    const key = event.megaEventId ?? event.megaEventName ?? "__none__";
    let entry = grouped.get(key);
    if (!entry) {
      entry = { name: event.megaEventName ?? null, events: [] };
      grouped.set(key, entry);
      order.push(key);
    }
    entry.events.push(event);
  }

  return order.map((key) => ({
    megaEventKey: key,
    megaEventName: grouped.get(key)!.name,
    events: grouped.get(key)!.events,
  }));
}

/* ── Mega-event accent color mapping ── */

const MEGA_EVENT_ACCENT_COLORS: Array<[string, string]> = [
  ["superteam", "#e11d48"],    // rose-600 — from their red logo
  ["ethcc", "#3b82f6"],        // blue-500 — EthCC blue
  ["token2049", "#f59e0b"],    // amber-500
  ["ethdenver", "#8b5cf6"],    // violet-500
  ["eth_denver", "#8b5cf6"],
  ["breakpoint", "#06b6d4"],   // cyan-500 — Solana-adjacent
  ["devcon", "#6366f1"],       // indigo-500
  ["consensus", "#0ea5e9"],    // sky-500
  ["permissionless", "#f97316"], // orange-500
  ["hkweb3", "#10b981"],      // emerald-500
  ["devconnect", "#a855f7"],   // purple-500
  ["solana", "#14f195"],       // Solana green
  ["coinfest", "#ec4899"],     // pink-500
  ["near", "#22d3ee"],         // cyan-400
];

function getMegaEventAccentColor(slug: string | null): string {
  if (!slug) return "#94a3b8"; // slate-400 fallback
  const lower = slug.toLowerCase();
  for (const [key, color] of MEGA_EVENT_ACCENT_COLORS) {
    if (lower.includes(key)) return color;
  }
  // Stable hash-based color for unknown mega events
  let hash = 0;
  for (let i = 0; i < lower.length; i++) {
    hash = lower.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 55%, 50%)`;
}

/* ── Collapsible mega-event group within a day ── */

function MegaEventAccordion({
  group,
  onEventClick,
  interestedEventKeys,
  onToggleInterested,
  megaEvents,
}: {
  group: MegaEventSubGroup;
  onEventClick: (event: EventListItem) => void;
  interestedEventKeys: Set<string>;
  onToggleInterested: (event: EventListItem) => void;
  megaEvents?: Array<{ mega_event: string; mega_event_calender_api_id: string }> | null;
}) {
  const [expanded, setExpanded] = useState(true);
  const megaLogoUrl = group.megaEventName ? getMegaEventLogoUrl(group.megaEventName) : null;
  const displayName = group.megaEventName
    ? getMegaEventDisplayName(group.events[0].megaEventId ?? group.megaEventName, megaEvents)
    : null;
  const accentColor = getMegaEventAccentColor(group.megaEventName);
  const totalGuests = group.events.reduce(
    (sum, e) => sum + (typeof e.guestsCount === "number" ? e.guestsCount : 0),
    0,
  );

  return (
    <div
      className="rounded-lg border-l-[3px] bg-white/60 pl-3 pr-2 dark:bg-white/10"
      style={{ borderLeftColor: accentColor }}
    >
      {/* Accordion header — single row */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center gap-2 py-2 text-left"
      >
        {/* Mega event logo */}
        <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-[4px] border border-[var(--table-chip-border)] bg-secondary-bg">
          {megaLogoUrl ? (
            <img
              src={megaLogoUrl}
              alt=""
              className="h-full w-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = "none";
                const fb = e.currentTarget.nextElementSibling as HTMLElement | null;
                if (fb) fb.style.display = "flex";
              }}
            />
          ) : null}
          <span
            style={{ display: megaLogoUrl ? "none" : "flex" }}
            className="h-full w-full items-center justify-center text-[8px] font-bold uppercase text-tertiary-text"
          >
            {(displayName ?? "?").charAt(0)}
          </span>
        </span>

        {/* Name + count inline */}
        <span className="min-w-0 flex-1 flex items-center gap-2">
          <span className="truncate text-[13px] font-semibold text-primary-text">
            {displayName ?? "Events"}
          </span>
          <span
            className="shrink-0 text-[13px] font-medium"
            style={{ color: accentColor }}
          >
            {group.events.length} {group.events.length === 1 ? "event" : "events"}
            {totalGuests > 0 && (
              <>, {totalGuests >= 1000
                ? `${(totalGuests / 1000).toFixed(1)}k`
                : totalGuests.toLocaleString()} attendees</>
            )}
          </span>
        </span>

        {/* Chevron */}
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-tertiary-text transition-transform duration-200",
            expanded && "rotate-180",
          )}
        />
      </button>

      {/* Expanded event list */}
      {expanded && (
        <div className="space-y-3 pb-2 pt-1.5">
          {group.events.map((event) => (
            <EventCard
              key={getEventIdentityKey(event)}
              event={event}
              onClick={onEventClick}
              isInterested={interestedEventKeys.has(getEventIdentityKey(event))}
              onToggleInterested={onToggleInterested}
              megaEvents={megaEvents ?? undefined}
              hideMegaEvent
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Event card skeleton (matches EventCard layout) ── */

function EventCardSkeleton() {
  return (
    <div
      className={cn(
        "rounded-xl border p-3.5",
        "border-[var(--table-chip-border)] bg-white dark:bg-[#1e2024]",
        "shadow-[0_2px_8px_rgba(0,0,0,0.07),0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.35),0_1px_2px_rgba(0,0,0,0.2)]"
      )}
    >
      <div className="flex items-start gap-3.5">
        {/* Image placeholder */}
        <Skeleton className="h-[60px] w-[60px] shrink-0 rounded-lg" />
        {/* Content */}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <Skeleton className="h-4 w-3/4 rounded-full" />
            <Skeleton className="h-3.5 w-16 shrink-0 rounded-full" />
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            <Skeleton className="h-3.5 w-28 rounded-full" />
            <Skeleton className="h-3.5 w-20 rounded-full" />
            <Skeleton className="h-3.5 w-24 rounded-full" />
          </div>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-5 w-10 rounded-full" />
            <Skeleton className="h-5 w-14 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Main view ── */

export default function EventsResultsView() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMegaEvent, setSelectedMegaEvent] = useState("all");
  const [dateFrom, setDateFrom] = useState<string | undefined>(undefined);
  const [dateTo, setDateTo] = useState<string | undefined>(undefined);
  const [selectedGuests, setSelectedGuests] = useState("all");
  const [selectedScore, setSelectedScore] = useState("all");
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<EventSortKey>("event_date_asc");
  const [drawerEvent, setDrawerEvent] = useState<EventListItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchExpanded, setSearchExpanded] = useState(Boolean(searchTerm.trim()));
  const [viewMode, setViewMode] = useState<"upcoming" | "past">("upcoming");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [tagsPopoverOpen, setTagsPopoverOpen] = useState(false);
  const [selectedHosts, setSelectedHosts] = useState<string[]>([]);
  const [hostsPopoverOpen, setHostsPopoverOpen] = useState(false);
  const [locationsPopoverOpen, setLocationsPopoverOpen] = useState(false);
  const [guestsPopoverOpen, setGuestsPopoverOpen] = useState(false);
  const [scorePopoverOpen, setScorePopoverOpen] = useState(false);
  const [savedEventsOnly, setSavedEventsOnly] = useState(false);
  const [interestedEvents, setInterestedEvents] = useState<EventListItem[]>([]);
  const [hasLoadMoreIntent, setHasLoadMoreIntent] = useState(false);
  const [loadMoreWasOutOfView, setLoadMoreWasOutOfView] = useState(false);

  // Hydrate interested events from localStorage on mount
  useEffect(() => {
    setInterestedEvents(loadInterestedEvents());
  }, []);

  const interestedEventKeys = useMemo(
    () => new Set(interestedEvents.map((event) => getEventIdentityKey(event))),
    [interestedEvents]
  );

  const handleToggleInterested = useCallback(
    (event: EventListItem) => {
      const eventKey = getEventIdentityKey(event);
      setInterestedEvents((prev) => {
        const exists = prev.some((item) => getEventIdentityKey(item) === eventKey);
        const next = exists
          ? prev.filter((item) => getEventIdentityKey(item) !== eventKey)
          : dedupeEventItems([...prev, event]);
        saveInterestedEvents(next);
        return next;
      });
    },
    []
  );

  const loadMoreRef = useRef<HTMLDivElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const monthGroupRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const dateGroupRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const megaEventScrollRef = useRef<HTMLDivElement>(null);
  const [megaScrollState, setMegaScrollState] = useState<"start" | "middle" | "end" | "none">("start");
  const [activeDateKey, setActiveDateKey] = useState<string | null>(null);

  const hasSearchValue = Boolean(searchTerm.trim());
  const isSearchExpanded = searchExpanded || hasSearchValue;

  const setMonthGroupRef = useCallback(
    (key: string, el: HTMLDivElement | null) => {
      if (el) {
        monthGroupRefs.current.set(key, el);
      } else {
        monthGroupRefs.current.delete(key);
      }
    },
    []
  );

  const setDateGroupRef = useCallback(
    (key: string, el: HTMLDivElement | null) => {
      if (el) {
        dateGroupRefs.current.set(key, el);
      } else {
        dateGroupRefs.current.delete(key);
      }
    },
    []
  );

  const scrollToDate = useCallback((dateKey: string) => {
    const el = dateGroupRefs.current.get(dateKey);
    if (!el) return;
    const scrollParent = el.closest("main") ?? window;
    const elRect = el.getBoundingClientRect();
    const offset = 120; // account for navbar + sticky month pill
    if (scrollParent instanceof Window) {
      window.scrollTo({ top: elRect.top + window.scrollY - offset, behavior: "smooth" });
    } else {
      scrollParent.scrollTo({ top: el.offsetTop - offset, behavior: "smooth" });
    }
  }, []);

  // Auto-focus search when expanded
  useEffect(() => {
    if (!isSearchExpanded) return;
    const timeoutId = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 140);
    return () => window.clearTimeout(timeoutId);
  }, [isSearchExpanded]);

  // Close search on outside click (if empty)
  useEffect(() => {
    if (!isSearchExpanded) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        !hasSearchValue &&
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setSearchExpanded(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [hasSearchValue, isSearchExpanded]);

  const deferredSearchTerm = useDeferredValue(searchTerm);

  const eventsFilterOptionsQuery = useEventsFilterOptions();

  const tagOptions = useMemo<Array<{ value: string; label: string }>>(() => {
    const categories = eventsFilterOptionsQuery.data?.event_categories;
    if (!categories || categories.length === 0) return [];
    return categories.map((c) => ({ value: c, label: toTitleCase(c) }));
  }, [eventsFilterOptionsQuery.data?.event_categories]);

  // When no custom date range is set, restrict to the relevant time window automatically
  // so the backend never sends thousands of irrelevant past/future events.
  const todayStr = useMemo(() => toDateKey(new Date()), []);
  const effectiveStartDateGte = dateFrom ?? (viewMode === "upcoming" ? todayStr : undefined);
  const effectiveStartDateLte = dateTo ?? (viewMode === "past" ? todayStr : undefined);

  // Build filters sent to the backend — includes city and category (multi-select, comma-separated).
  const filters = useMemo<EventsFilters>(
    () => ({
      searchTerm: deferredSearchTerm.trim() || undefined,
      megaEventCalendarApiIds:
        selectedMegaEvent !== "all" ? selectedMegaEvent : undefined,
      startDateGte: effectiveStartDateGte,
      startDateLte: effectiveStartDateLte,
      guestsCountGte: selectedGuests !== "all" ? selectedGuests : undefined,
      eventScoreGte: selectedScore !== "all" ? selectedScore : undefined,
      eventCategory: selectedTags.length > 0 ? selectedTags.join(",") : undefined,
      city: selectedCities.length > 0 ? selectedCities.join(",") : undefined,
      hostName: selectedHosts.length > 0 ? selectedHosts.join(",") : undefined,
    }),
    [
      deferredSearchTerm,
      effectiveStartDateGte,
      effectiveStartDateLte,
      selectedGuests,
      selectedMegaEvent,
      selectedScore,
      selectedTags,
      selectedCities,
      selectedHosts,
    ]
  );

  const browseEnabled = !savedEventsOnly;
  const eventsQuery = useEventsList(sortBy, filters, browseEnabled);
  const countQuery = useEventsCount(filters, browseEnabled);

  const eventPages = useMemo(() => {
    const data = eventsQuery.data;
    if (data && "pages" in data) {
      return data.pages as EventsListPage[];
    }
    return [] as EventsListPage[];
  }, [eventsQuery.data]);

  const events = useMemo(
    () => dedupeEventItems(eventPages.flatMap((page) => page.events)),
    [eventPages]
  );

  // Show skeleton when showing all events (not saved-only) and the query is still loading/fetching
  const isLoading =
    !savedEventsOnly &&
    (eventsQuery.isLoading ||
      eventsQuery.status === "pending" ||
      (events.length === 0 && eventsQuery.isFetching));
  const hasMore = Boolean(eventsQuery.hasNextPage);
  const isFetchingNextPage = eventsQuery.isFetchingNextPage;
  const fetchNextEventsPage = eventsQuery.fetchNextPage;

  useEffect(() => {
    setHasLoadMoreIntent(false);
    setLoadMoreWasOutOfView(false);
  }, [filters, savedEventsOnly, sortBy]);

  useEffect(() => {
    if (!browseEnabled) return;

    const markLoadMoreIntent = () => setHasLoadMoreIntent(true);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "ArrowDown" ||
        event.key === "PageDown" ||
        event.key === "End" ||
        event.key === " "
      ) {
        markLoadMoreIntent();
      }
    };

    window.addEventListener("wheel", markLoadMoreIntent, { passive: true });
    window.addEventListener("touchmove", markLoadMoreIntent, { passive: true });
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("wheel", markLoadMoreIntent);
      window.removeEventListener("touchmove", markLoadMoreIntent);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [browseEnabled]);

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || !browseEnabled) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;

        if (!entry.isIntersecting) {
          setLoadMoreWasOutOfView(true);
          return;
        }

        if (!hasMore || isLoading || isFetchingNextPage) return;
        if (!hasLoadMoreIntent && !loadMoreWasOutOfView) return;

        void fetchNextEventsPage();
      },
      { rootMargin: "240px 0px" },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [
    browseEnabled,
    fetchNextEventsPage,
    hasLoadMoreIntent,
    hasMore,
    isFetchingNextPage,
    isLoading,
    loadMoreWasOutOfView,
  ]);

  // When savedEventsOnly: show only heart-marked events (with optional search). Otherwise: API-filtered events.
  const displayEvents = useMemo(() => {
    if (savedEventsOnly) {
      const term = deferredSearchTerm.trim().toLowerCase();
      const base = dedupeEventItems(interestedEvents);
      if (!term) return base;
      return base.filter(
        (e) =>
          e.eventName?.toLowerCase().includes(term) ||
          e.city?.toLowerCase().includes(term) ||
          e.country?.toLowerCase().includes(term) ||
          e.megaEventName?.toLowerCase().includes(term)
      );
    }
    return events;
  }, [savedEventsOnly, events, interestedEvents, deferredSearchTerm]);

  // Two-level grouping: Month → Date → Events
  const allMonthGroups = useMemo(() => groupEventsByMonthAndDate(displayEvents), [displayEvents]);

  // Filter by view mode (upcoming/past), excluding past dates within the current month
  const monthGroups = useMemo(() => {
    if (viewMode === "upcoming") {
      return allMonthGroups
        .filter((g) => g.status === "current" || g.status === "upcoming")
        .map((g) => {
          if (g.status !== "current") return g;
          // For current month, strip out past date groups
          const filteredDateGroups = g.dateGroups.filter(
            (dg) => dg.status === "today" || dg.status === "upcoming"
          );
          if (filteredDateGroups.length === 0) return null;
          return {
            ...g,
            dateGroups: filteredDateGroups,
            eventCount: filteredDateGroups.reduce((s, dg) => s + dg.events.length, 0),
          };
        })
        .filter(Boolean) as MonthGroup[];
    }
    return allMonthGroups.filter((g) => g.status === "past" || g.status === "current")
      .map((g) => {
        if (g.status !== "current") return g;
        // For current month in past view, only show past date groups
        const filteredDateGroups = g.dateGroups.filter((dg) => dg.status === "past");
        if (filteredDateGroups.length === 0) return null;
        return {
          ...g,
          dateGroups: filteredDateGroups,
          eventCount: filteredDateGroups.reduce((s, dg) => s + dg.events.length, 0),
        };
      })
      .filter(Boolean) as MonthGroup[];
  }, [allMonthGroups, viewMode]);

  // No auto-scroll needed — past events are hidden in upcoming mode,
  // so the list naturally starts at today/next upcoming date.

  useEffect(() => {
    const refs = dateGroupRefs.current;
    const keys = monthGroups
      .flatMap((monthGroup) => monthGroup.dateGroups.map((dateGroup) => dateGroup.dateKey))
      .filter((key) => refs.get(key));

    if (keys.length === 0) {
      setActiveDateKey(null);
      return;
    }

    const firstEl = refs.get(keys[0]);
    const scrollRoot = firstEl?.closest("main") ?? window;
    let rafId = 0;

    const updateActiveDateKey = () => {
      const anchorTop =
        scrollRoot instanceof Window
          ? 120
          : scrollRoot.getBoundingClientRect().top + 120;

      let closestPassedKey: string | null = null;
      let closestPassedTop = Number.NEGATIVE_INFINITY;
      let closestUpcomingKey: string | null = null;
      let closestUpcomingTop = Number.POSITIVE_INFINITY;

      for (const key of keys) {
        const el = refs.get(key);
        if (!el) continue;

        const top = el.getBoundingClientRect().top;
        if (top <= anchorTop && top > closestPassedTop) {
          closestPassedTop = top;
          closestPassedKey = key;
          continue;
        }

        if (top > anchorTop && top < closestUpcomingTop) {
          closestUpcomingTop = top;
          closestUpcomingKey = key;
        }
      }

      const nextActiveDateKey = closestPassedKey ?? closestUpcomingKey ?? keys[0] ?? null;
      setActiveDateKey((prev) => (prev === nextActiveDateKey ? prev : nextActiveDateKey));
    };

    const requestUpdate = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(updateActiveDateKey);
    };

    requestUpdate();

    if (scrollRoot instanceof Window) {
      window.addEventListener("scroll", requestUpdate, { passive: true });
    } else {
      scrollRoot.addEventListener("scroll", requestUpdate, { passive: true });
    }
    window.addEventListener("resize", requestUpdate);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (scrollRoot instanceof Window) {
        window.removeEventListener("scroll", requestUpdate);
      } else {
        scrollRoot.removeEventListener("scroll", requestUpdate);
      }
      window.removeEventListener("resize", requestUpdate);
    };
  }, [monthGroups]);

  const pageTotalCount = useMemo(
    () => eventPages.find((page) => typeof page.totalCount === "number")?.totalCount,
    [eventPages]
  );

  const uniqueMegaEventCount = useMemo(
    () =>
      new Set(
        events
          .map((event) => event.megaEventId ?? event.megaEventName)
          .filter(Boolean)
      ).size,
    [events]
  );

  const guestTotalFallback = useMemo(
    () =>
      events.reduce((sum, event) => sum + (typeof event.guestsCount === "number" ? event.guestsCount : 0), 0),
    [events]
  );

  const totalEvents =
    countQuery.data?.totalEvents ?? pageTotalCount ?? events.length;
  const totalMegaEvents =
    countQuery.data?.totalMegaEvents ?? uniqueMegaEventCount;
  const totalGuests = countQuery.data?.totalGuests ?? guestTotalFallback;

  // KPI counts: use API totals when browsing, displayEvents counts when saved-only
  const kpiEventCount = savedEventsOnly ? displayEvents.length : totalEvents;
  const kpiGuestCount = savedEventsOnly
    ? displayEvents.reduce(
        (sum, e) => sum + (typeof e.guestsCount === "number" ? e.guestsCount : 0),
        0
      )
    : totalGuests;
  const kpiMegaEventCount = savedEventsOnly
    ? new Set(
        displayEvents
          .map((e) => e.megaEventId ?? e.megaEventName)
          .filter(Boolean)
      ).size
    : totalMegaEvents;

  const megaEventOptions = useMemo(() => {
    const seen = new Set<string>();
    return (eventsFilterOptionsQuery.data?.mega_events ?? [])
      .filter((item) => {
        if (seen.has(item.mega_event_calender_api_id)) return false;
        seen.add(item.mega_event_calender_api_id);
        return true;
      })
      .map((item) => ({
        value: item.mega_event_calender_api_id,
        slug: item.mega_event,
        label: formatMegaEventName(item.mega_event),
        selectedLabel: formatMegaEventName(item.mega_event),
        eventCount: item.event_count ?? 0,
        guestCount: item.guest_count ?? 0,
        startDate: item.start_date ?? null,
        endDate: item.end_date ?? null,
        location: getMegaEventLocation(item.mega_event, new Map()),
      }));
  }, [eventsFilterOptionsQuery.data?.mega_events]);

  const sortedMegaEventOptions = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTs = today.getTime();
    type Annotated = {
      option: (typeof megaEventOptions)[number];
      isPast: boolean;
      nextRelevantDate: number;
    };
    const annotated: Annotated[] = megaEventOptions.map((option) => {
      const startTs = parseDateValue(option.startDate);
      const endTs = parseDateValue(option.endDate);
      const safeStartTs = Number.isNaN(startTs) ? Infinity : startTs;
      const safeEndTs = Number.isNaN(endTs) ? safeStartTs : endTs;
      const isPast = safeEndTs < todayTs;
      const nextRelevantDate =
        safeStartTs >= todayTs ? safeStartTs : safeEndTs;
      return { option, isPast, nextRelevantDate };
    });

    return annotated.sort((a, b) => {
      const aUpcoming = !a.isPast;
      const bUpcoming = !b.isPast;
      if (aUpcoming && !bUpcoming) return -1;
      if (!aUpcoming && bUpcoming) return 1;
      return a.nextRelevantDate - b.nextRelevantDate;
    });
  }, [megaEventOptions]);

  const handleDateRangeChange = useCallback(
    (from: string | undefined, to: string | undefined) => {
      setDateFrom(from);
      setDateTo(to);
    },
    []
  );

  // Build city options from filter-options API (pre-aggregated with counts)
  const cityOptions = useMemo(() => {
    const apiCities = eventsFilterOptionsQuery.data?.cities;
    if (apiCities && apiCities.length > 0) {
      return apiCities.map((c) => ({
        value: c.city,
        label: `${c.city} (${c.event_count})`,
      }));
    }
    return [];
  }, [eventsFilterOptionsQuery.data?.cities]);

  const hostOptions = useMemo(() => {
    const apiHosts = eventsFilterOptionsQuery.data?.hosts;
    if (apiHosts && apiHosts.length > 0) {
      return apiHosts.map((h) => ({
        value: h.host_name,
        label: `${h.host_name} (${h.event_count})`,
        avatarUrl: h.avatar_url ?? undefined,
      }));
    }
    return [];
  }, [eventsFilterOptionsQuery.data?.hosts]);

  // Handle globe city click — toggle filter
  const handleGlobeCityClick = useCallback(
    (city: string) => {
      setSelectedCities((prev) =>
        prev.includes(city) ? prev.filter((c) => c !== city) : [...prev, city]
      );
    },
    []
  );

  const updateMegaScrollState = useCallback(() => {
    const el = megaEventScrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    if (scrollWidth <= clientWidth) {
      setMegaScrollState("none");
    } else if (scrollLeft <= 4) {
      setMegaScrollState("start");
    } else if (scrollLeft + clientWidth >= scrollWidth - 4) {
      setMegaScrollState("end");
    } else {
      setMegaScrollState("middle");
    }
  }, []);

  const scrollMegaCards = useCallback((dir: "left" | "right") => {
    const el = megaEventScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === "right" ? 480 : -480, behavior: "smooth" });
  }, []);

  // Recompute scroll state when options load
  useEffect(() => {
    updateMegaScrollState();
  }, [megaEventOptions, updateMegaScrollState]);

  const activeChips = useMemo<ActiveChip[]>(() => {
    const chips: ActiveChip[] = [];

    if (searchTerm.trim()) {
      chips.push({ id: "search", label: `Search: ${searchTerm.trim()}` });
    }
    if (selectedHosts.length > 0) {
      const hostLabel = selectedHosts.length <= 2
        ? selectedHosts.join(", ")
        : `${selectedHosts.slice(0, 2).join(", ")} +${selectedHosts.length - 2}`;
      chips.push({ id: "hosts", label: `Hosts: ${hostLabel}` });
    }

    return chips;
  }, [
    searchTerm,
    selectedHosts,
  ]);

  const handleRemoveChip = (chipId: ActiveChip["id"]) => {
    switch (chipId) {
      case "search":
        setSearchTerm("");
        break;
      case "guests":
        setSelectedGuests("all");
        break;
      case "score":
        setSelectedScore("all");
        break;
      case "city":
        setSelectedCities([]);
        break;
      case "tags":
        setSelectedTags([]);
        break;
      case "hosts":
        setSelectedHosts([]);
        break;
      default:
        break;
    }
  };

  const resetAllFilters = () => {
    setSearchTerm("");
    setSelectedMegaEvent("all");
    setDateFrom(undefined);
    setDateTo(undefined);
    setSelectedGuests("all");
    setSelectedScore("all");
    setSelectedCities([]);
    setSelectedTags([]);
    setSelectedHosts([]);
  };

  const handleRowClick = (event: EventListItem) => {
    setDrawerEvent(event);
    setDrawerOpen(true);
  };

  return (
    <div className="page-stack !space-y-10">
      {/* ── Header ── */}
      <section className="section-heading">
        <PageHeader
          title={
            <span className="flex items-center gap-2.5">
              <PageHeaderIconChip iconSrc="/icons/calendar.svg" />
              Web3 Events
            </span>
          }
          description="Track the major Web3 gatherings, side events, and private rooms shaping the market."
          className="mb-0"
        />
      </section>

      <div className="space-y-4">
        {/* ── Search + Filter Bar ── */}
        <div className="flex flex-col gap-10">
          {/* ── Mega Event Cards Row (moved above filters) ── */}
          {megaEventOptions.length > 0 && (
            <div className="relative">
              {/* Left fade + button */}
              {(megaScrollState === "middle" || megaScrollState === "end") && (
                <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[var(--primary-bg)] to-transparent" />
              )}
              {(megaScrollState === "middle" || megaScrollState === "end") && (
                <button
                  type="button"
                  onClick={() => scrollMegaCards("left")}
                  className="absolute left-1 top-1/2 z-20 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--table-chip-border)] bg-[var(--primary-bg)] text-secondary-text shadow-sm transition-colors hover:bg-secondary-bg hover:text-primary-text"
                  aria-label="Scroll left"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
              )}

              {/* Scrollable track — padding lets shadows render without clipping */}
              <div
                ref={megaEventScrollRef}
                onScroll={updateMegaScrollState}
                className="flex gap-2.5 overflow-x-auto px-0.5 pb-3 pt-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {sortedMegaEventOptions.map(({ option, isPast }) => {
                  const logoUrl = getMegaEventLogoUrl(option.slug);
                  const isSelected = selectedMegaEvent === option.value;
                  const cardDateRange = formatMegaEventDateRange(
                    option.startDate,
                    option.endDate,
                  );
                  const cardLocation = option.location;
                  // Strip trailing city from the label for a clean title line
                  const cardTitle = (() => {
                    if (!cardLocation) return option.label;
                    const labelLower = option.label.toLowerCase();
                    const cityLower = cardLocation.toLowerCase();
                    if (labelLower.endsWith(` ${cityLower}`)) {
                      return option.label.slice(0, -(cardLocation.length + 1));
                    }
                    return option.label;
                  })();

                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setSelectedMegaEvent((prev) => prev === option.value ? "all" : option.value)}
                      className={cn(
                        "group relative flex w-[160px] shrink-0 flex-col items-center gap-2 rounded-xl border px-3 pb-3 pt-3 transition-all duration-150",
                        isSelected
                          ? "border-[var(--red)] bg-white dark:bg-[#1e2024] shadow-[0_0_0_2px_color-mix(in_srgb,var(--red)_15%,transparent),0_4px_16px_rgba(0,0,0,0.10)] dark:shadow-[0_0_0_2px_color-mix(in_srgb,var(--red)_15%,transparent),0_4px_16px_rgba(0,0,0,0.4)]"
                          : isPast
                            ? "border-[var(--table-chip-border)] bg-white dark:bg-[#1e2024] opacity-35 hover:opacity-55"
                            : "border-[var(--table-chip-border)] bg-white dark:bg-[#1e2024] shadow-[0_2px_8px_rgba(0,0,0,0.07),0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.35),0_1px_2px_rgba(0,0,0,0.2)] hover:shadow-[0_4px_16px_rgba(0,0,0,0.10),0_1px_3px_rgba(0,0,0,0.06)] dark:hover:shadow-[0_4px_16px_rgba(0,0,0,0.45),0_1px_3px_rgba(0,0,0,0.25)]"
                      )}
                    >
                      {/* Deselect X button */}
                      {isSelected && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedMegaEvent("all");
                          }}
                          className="absolute right-1.5 top-1.5 z-10 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--red)]/10 text-[var(--red)] transition-colors hover:bg-[var(--red)]/20"
                          aria-label="Deselect"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}

                      {/* Logo */}
                      <div
                        className={cn(
                          "relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border",
                          isSelected
                            ? "border-[color-mix(in_srgb,var(--red)_30%,transparent)] bg-[color-mix(in_srgb,var(--red)_10%,transparent)]"
                            : "border-[var(--table-chip-border)] bg-secondary-bg"
                        )}
                      >
                        {logoUrl && (
                          <img
                            src={logoUrl}
                            alt={option.label}
                            className="h-full w-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                              const fb = e.currentTarget.nextElementSibling as HTMLElement | null;
                              if (fb) fb.style.display = "flex";
                            }}
                          />
                        )}
                        <span
                          style={{ display: logoUrl ? "none" : "flex" }}
                          className="h-full w-full items-center justify-center text-sm font-bold uppercase text-secondary-text"
                        >
                          {option.label.charAt(0)}
                        </span>
                      </div>

                      {/* Name: title line + location line (fixed 2-row height for uniformity) */}
                      <div className="flex w-full flex-col items-center gap-0" style={{ minHeight: "calc(2 * 13px * 1.5)" }}>
                        {cardLocation ? (
                          // Has location: 1-line title + 1-line location
                          <>
                            <span
                              className={cn(
                                "w-full truncate text-center text-[13px] font-medium leading-snug",
                                isSelected ? "text-[var(--red)]" : "text-primary-text"
                              )}
                            >
                              {cardTitle}
                            </span>
                            <span
                              className={cn(
                                "w-full truncate text-center text-[13px] font-medium leading-snug",
                                isSelected ? "text-[var(--red)]" : "text-primary-text"
                              )}
                            >
                              {cardLocation}
                            </span>
                          </>
                        ) : (
                          // No location: title wraps across both lines
                          <span
                            className={cn(
                              "w-full text-center text-[13px] font-medium leading-snug",
                              isSelected ? "text-[var(--red)]" : "text-primary-text"
                            )}
                            style={{
                              display: "-webkit-box",
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: "vertical",
                              overflow: "hidden",
                            }}
                          >
                            {cardTitle}
                          </span>
                        )}
                      </div>

                      {/* Stats */}
                      <div className="flex w-full flex-col items-center gap-0.5">
                        <span className="text-[13px] font-semibold text-primary-text">
                          {option.eventCount > 0 ? option.eventCount.toLocaleString() : "—"}{" "}
                          <span className="font-normal text-tertiary-text">
                            {option.eventCount === 1 ? "event" : "events"}
                          </span>
                        </span>
                        {option.guestCount > 0 && (
                          <span className="text-[13px] text-tertiary-text">
                            {option.guestCount >= 1000
                              ? `${(option.guestCount / 1000).toFixed(1)}k`
                              : option.guestCount.toLocaleString()}{" "}
                            guests
                          </span>
                        )}
                        {cardDateRange && (
                          <span className="mt-0.5 text-[11px] text-tertiary-text/70">
                            {cardDateRange}
                          </span>
                        )}
                      </div>

                    </button>
                  );
                })}
              </div>

              {/* Right fade + button */}
              {(megaScrollState === "start" || megaScrollState === "middle") && (
                <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[var(--primary-bg)] to-transparent" />
              )}
              {(megaScrollState === "start" || megaScrollState === "middle") && (
                <button
                  type="button"
                  onClick={() => scrollMegaCards("right")}
                  className="absolute right-1 top-1/2 z-20 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--table-chip-border)] bg-[var(--primary-bg)] text-secondary-text shadow-sm transition-colors hover:bg-secondary-bg hover:text-primary-text"
                  aria-label="Scroll right"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          <div className="flex flex-col gap-[26px]">
            {/* Row 1: Filter pills + Saved events toggle */}
            <div className="flex flex-wrap items-center gap-2.5 text-[13px] font-body font-medium leading-4">
            <div className="sm:flex-none">
              <DateRangeFilter
                dateFrom={dateFrom}
                dateTo={dateTo}
                onChangeRange={handleDateRangeChange}
                className={FILTER_PILL_CLASSNAME}
              />
            </div>

            <div className="sm:flex-none">
              <Popover open={tagsPopoverOpen} onOpenChange={setTagsPopoverOpen}>
                <PopoverTrigger asChild>
                  {selectedTags.length === 0 ? (
                    <button
                      type="button"
                      className={cn(FILTER_PILL_CLASSNAME, "inline-flex items-center gap-1.5")}
                    >
                      <Tag className="h-3.5 w-3.5 shrink-0" />
                      <span className="whitespace-nowrap">All tags</span>
                      <ChevronDown className="h-3 w-3 shrink-0 text-tertiary-text" />
                    </button>
                  ) : (
                    <div className={cn(FILTER_PILL_CLASSNAME, "inline-flex items-center gap-1.5 pr-2 text-primary-text")}>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5"
                      >
                        <Tag className="h-3.5 w-3.5 shrink-0" />
                        <span className="whitespace-nowrap">
                          {selectedTags.slice(0, 2).map((t) => tagOptions.find((o) => o.value === t)?.label ?? t).join(", ")}
                        </span>
                        {selectedTags.length > 2 && (
                          <span className="inline-flex items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--primary-text)_10%,transparent)] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-primary-text">
                            +{selectedTags.length - 2}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTags([]);
                        }}
                        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-tertiary-text transition-colors hover:bg-tertiary-bg hover:text-primary-text"
                        aria-label="Clear tags"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </PopoverTrigger>
                <PopoverContent
                  className="w-[200px] p-0 bg-secondary-bg border-neutral-border text-primary-text"
                  align="start"
                >
                  <Command className="bg-secondary-bg text-primary-text" shouldFilter={false}>
                    <CommandList className="max-h-[280px] overflow-y-auto">
                      <CommandGroup>
                        <CommandItem
                          onSelect={() => setSelectedTags([])}
                          className="cursor-pointer hover:bg-tertiary-bg data-[selected=true]:bg-tertiary-bg data-[selected=true]:text-primary-text"
                        >
                          <Check className={cn("size-4", selectedTags.length === 0 ? "opacity-100" : "opacity-0")} />
                          <span>All</span>
                        </CommandItem>
                        {tagOptions.map((option) => {
                          const selected = selectedTags.includes(option.value);
                          return (
                            <CommandItem
                              key={option.value}
                              onSelect={() => {
                                setSelectedTags((prev) =>
                                  prev.includes(option.value)
                                    ? prev.filter((t) => t !== option.value)
                                    : [...prev, option.value]
                                );
                              }}
                              className="cursor-pointer hover:bg-tertiary-bg data-[selected=true]:bg-tertiary-bg data-[selected=true]:text-primary-text"
                            >
                              <Check className={cn("size-4", selected ? "opacity-100" : "opacity-0")} />
                              <span>{option.label}</span>
                            </CommandItem>
                          );
                        })}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="sm:flex-none">
              <Popover open={guestsPopoverOpen} onOpenChange={setGuestsPopoverOpen}>
                <PopoverTrigger asChild>
                  {selectedGuests === "all" ? (
                    <button
                      type="button"
                      className={cn(FILTER_PILL_CLASSNAME, "inline-flex items-center gap-1.5")}
                    >
                      <UsersIcon className="h-3.5 w-3.5 shrink-0" />
                      <span className="whitespace-nowrap">Any attendee count</span>
                      <ChevronDown className="h-3 w-3 shrink-0 text-tertiary-text" />
                    </button>
                  ) : (
                    <div className={cn(FILTER_PILL_CLASSNAME, "inline-flex items-center gap-1.5 pr-2 text-primary-text")}>
                      <button type="button" className="inline-flex items-center gap-1.5">
                        <UsersIcon className="h-3.5 w-3.5 shrink-0" />
                        <span className="whitespace-nowrap">
                          {GUEST_THRESHOLD_OPTIONS.find((o) => o.value === selectedGuests)?.selectedLabel ?? selectedGuests}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setSelectedGuests("all"); }}
                        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-tertiary-text transition-colors hover:bg-tertiary-bg hover:text-primary-text"
                        aria-label="Clear attendee filter"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </PopoverTrigger>
                <PopoverContent
                  className="w-[200px] p-0 bg-secondary-bg border-neutral-border text-primary-text"
                  align="start"
                >
                  <Command className="bg-secondary-bg text-primary-text" shouldFilter={false}>
                    <CommandList className="max-h-[280px] overflow-y-auto">
                      <CommandGroup>
                        {GUEST_THRESHOLD_OPTIONS.map((option) => (
                          <CommandItem
                            key={option.value}
                            onSelect={() => { setSelectedGuests(option.value); setGuestsPopoverOpen(false); }}
                            className="cursor-pointer hover:bg-tertiary-bg data-[selected=true]:bg-tertiary-bg data-[selected=true]:text-primary-text"
                          >
                            <Check className={cn("size-4", selectedGuests === option.value ? "opacity-100" : "opacity-0")} />
                            <span>{option.label}</span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="sm:flex-none">
              <Popover open={scorePopoverOpen} onOpenChange={setScorePopoverOpen}>
                <PopoverTrigger asChild>
                  {selectedScore === "all" ? (
                    <button
                      type="button"
                      className={cn(FILTER_PILL_CLASSNAME, "inline-flex items-center gap-1.5")}
                    >
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                      <span className="whitespace-nowrap">Any score</span>
                      <ChevronDown className="h-3 w-3 shrink-0 text-tertiary-text" />
                    </button>
                  ) : (
                    <div className={cn(FILTER_PILL_CLASSNAME, "inline-flex items-center gap-1.5 pr-2 text-primary-text")}>
                      <button type="button" className="inline-flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 shrink-0" />
                        <span className="whitespace-nowrap">
                          {SCORE_THRESHOLD_OPTIONS.find((o) => o.value === selectedScore)?.selectedLabel ?? selectedScore}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setSelectedScore("all"); }}
                        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-tertiary-text transition-colors hover:bg-tertiary-bg hover:text-primary-text"
                        aria-label="Clear score filter"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </PopoverTrigger>
                <PopoverContent
                  className="w-[200px] p-0 bg-secondary-bg border-neutral-border text-primary-text"
                  align="start"
                >
                  <Command className="bg-secondary-bg text-primary-text" shouldFilter={false}>
                    <CommandList className="max-h-[280px] overflow-y-auto">
                      <CommandGroup>
                        {SCORE_THRESHOLD_OPTIONS.map((option) => (
                          <CommandItem
                            key={option.value}
                            onSelect={() => { setSelectedScore(option.value); setScorePopoverOpen(false); }}
                            className="cursor-pointer hover:bg-tertiary-bg data-[selected=true]:bg-tertiary-bg data-[selected=true]:text-primary-text"
                          >
                            <Check className={cn("size-4", selectedScore === option.value ? "opacity-100" : "opacity-0")} />
                            <span>{option.label}</span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="sm:flex-none">
              <SearchableMultiSelectFilter
                selected={selectedCities}
                onSelectedChange={setSelectedCities}
                options={cityOptions}
                icon={<MapPin className="h-3.5 w-3.5 shrink-0" />}
                allLabel="All locations"
                searchPlaceholder="Search locations..."
                popoverWidth="w-[260px]"
                clearLabel="Clear locations"
                open={locationsPopoverOpen}
                onOpenChange={setLocationsPopoverOpen}
              />
            </div>

            <div className="sm:flex-none">
              <SearchableMultiSelectFilter
                selected={selectedHosts}
                onSelectedChange={setSelectedHosts}
                options={hostOptions.map((h) => ({
                  value: h.value,
                  label: h.label,
                  icon: h.avatarUrl ? (
                    <img
                      src={h.avatarUrl}
                      alt=""
                      className="h-4 w-4 shrink-0 rounded-full"
                      onError={(e) => { e.currentTarget.style.display = "none"; }}
                    />
                  ) : undefined,
                }))}
                icon={<UsersIcon className="h-3.5 w-3.5 shrink-0" />}
                allLabel="All hosts"
                searchPlaceholder="Search hosts..."
                popoverWidth="w-[280px]"
                clearLabel="Clear hosts"
                open={hostsPopoverOpen}
                onOpenChange={setHostsPopoverOpen}
              />
            </div>

            <div className="flex items-center gap-2 sm:flex-none">
              <Switch
                checked={savedEventsOnly}
                onCheckedChange={setSavedEventsOnly}
                aria-label="Saved events only"
              />
              <span className="text-[13px] font-medium text-secondary-text">Saved events only</span>
            </div>

            {activeChips.map((chip) => (
              <div
                key={chip.id}
                className="table-chip inline-flex h-8 w-auto max-w-full items-center gap-2 rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] pl-2.5 pr-2 text-[13px] font-body font-medium text-secondary-text transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]"
              >
                <span className="max-w-[260px] truncate">{chip.label}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveChip(chip.id)}
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full text-tertiary-text transition-colors hover:bg-tertiary-bg hover:text-primary-text"
                  aria-label={`Remove ${chip.label}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}

            {(activeChips.length > 0 || selectedGuests !== "all" || selectedScore !== "all" || selectedTags.length > 0 || selectedCities.length > 0) && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex h-8 items-center rounded-full border border-transparent px-1.5 text-[13px] font-medium text-secondary-text transition-colors hover:text-primary-text"
              >
                Clear all
              </button>
            )}
            </div>

            {/* Row 2: KPIs + Search + Sort */}
            <div className="flex items-center gap-2">
              <div
                className="min-w-0 flex-1 overflow-hidden"
              >
                <div
                  className="inline-flex min-h-8 items-center gap-3 whitespace-nowrap text-[13px] font-normal"
                style={{ fontSize: 13, fontWeight: 400, lineHeight: "18px" }}
              >
                <TableSummaryMetric
                  value={kpiEventCount.toLocaleString()}
                  label={kpiEventCount === 1 ? "event" : "events"}
                />
                <span className="text-tertiary-text">•</span>
                <TableSummaryMetric
                  value={
                    kpiGuestCount >= 1000
                      ? `${(kpiGuestCount / 1000).toFixed(1)}k`
                      : kpiGuestCount.toLocaleString()
                  }
                  label="attendees"
                />
                <span className="text-tertiary-text">•</span>
                <TableSummaryMetric
                  value={kpiMegaEventCount.toLocaleString()}
                  label={kpiMegaEventCount === 1 ? "mega event" : "mega events"}
                />
              </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {/* Expandable search */}
                <div
                  ref={searchContainerRef}
                  className={cn(
                    TOOLBAR_SEARCH_CLASS,
                    isSearchExpanded ? "w-8 px-0 sm:w-[280px] sm:px-1.5" : "w-8 px-0"
                  )}
                  onClick={() => {
                    if (isSearchExpanded) {
                      searchInputRef.current?.focus();
                    }
                  }}
                >
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setSearchExpanded(true);
                    }}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-tertiary-text transition-colors duration-300 hover:text-primary-text"
                    aria-label={isSearchExpanded ? "Focus event search" : "Open event search"}
                    aria-expanded={isSearchExpanded}
                  >
                    <Search className="h-3.5 w-3.5" />
                  </button>
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Search events..."
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        if (hasSearchValue) {
                          setSearchTerm("");
                        }
                        setSearchExpanded(false);
                      }
                    }}
                    className={cn(
                      "hidden min-w-0 flex-1 border-none bg-transparent text-[13px] text-primary-text outline-none transition-[opacity,transform] duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] placeholder:text-tertiary-text sm:block",
                      isSearchExpanded
                        ? "translate-x-0 opacity-100 delay-100"
                        : "pointer-events-none -translate-x-2 opacity-0 delay-0"
                    )}
                    aria-label="Search events"
                  />
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setSearchTerm("");
                      setSearchExpanded(false);
                    }}
                    className={cn(
                      "inline-flex h-6 shrink-0 items-center justify-center overflow-hidden rounded-full text-tertiary-text transition-[width,opacity,transform,color,margin] duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:text-primary-text",
                      isSearchExpanded && hasSearchValue
                        ? "ml-1 w-6 scale-100 opacity-100"
                        : "ml-0 w-0 scale-75 opacity-0 pointer-events-none"
                    )}
                    aria-label="Clear event search"
                    tabIndex={isSearchExpanded && hasSearchValue ? 0 : -1}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Sort dropdown */}
                <Dropdown
                  value={sortBy}
                  onValueChange={(value) => setSortBy(value as EventSortKey)}
                  options={SORT_OPTIONS}
                  placeholder="Sort events"
                  icon={ArrowUpDown}
                  mobileIconOnly
                  showChevron={false}
                  className={FILTER_PILL_CLASSNAME}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ── Two-column: Timeline + Sidebar ── */}
        <div className="-mt-1 flex gap-6">
          {/* Left column: Event timeline */}
          <div className="min-w-0 flex-1">
            {isLoading ? (
              <div className="space-y-4 pt-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <EventCardSkeleton key={i} />
                ))}
              </div>
            ) : eventsQuery.error ? (
              <div className="flex min-h-[280px] items-center justify-center px-6 py-16">
                <div className="max-w-md text-center">
                  <div className="text-sm font-medium text-primary-text">
                    Failed to load events.
                  </div>
                  <p className="mt-2 text-sm text-secondary-text">
                    {eventsQuery.error instanceof Error
                      ? eventsQuery.error.message
                      : "An unexpected error occurred."}
                  </p>
                </div>
              </div>
            ) : monthGroups.length === 0 && (savedEventsOnly || !eventsQuery.isFetching) ? (
              <div className="flex min-h-[280px] items-center justify-center px-6 py-16">
                <div className="max-w-md text-center">
                  <div className="text-sm font-medium text-primary-text">
                    {savedEventsOnly
                      ? "No events saved yet."
                      : viewMode === "past"
                        ? "No past events found."
                        : "No upcoming events match the current filters."}
                  </div>
                  <p className="mt-2 text-sm text-secondary-text">
                    {savedEventsOnly
                      ? "Browse events and click the heart icon to save them."
                      : viewMode === "past"
                        ? "Switch to Upcoming to see future events."
                        : "Try widening the year, guest threshold, or mega event selection."}
                  </p>
                </div>
              </div>
            ) : monthGroups.length === 0 ? (
              <div className="space-y-4 pt-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <EventCardSkeleton key={i} />
                ))}
              </div>
            ) : (
              <div className="pt-2">
                {monthGroups.map((monthGroup) => {
                  // Check if the active date belongs to this month
                  const activeDateInMonth = activeDateKey && monthGroup.dateGroups.some((dg) => dg.dateKey === activeDateKey)
                    ? formatDayLabelCompact(activeDateKey)
                    : null;

                  return (
                  <div
                    key={monthGroup.monthKey}
                    ref={(el) => setMonthGroupRef(monthGroup.monthKey, el)}
                  >
                    {/* ── Sticky month pill ── */}
                    <div className="sticky top-[var(--app-header-height)] z-30 pb-3 pt-1">
                      <span className="table-chip inline-flex h-8 items-center gap-2 rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-2.5 shadow-[var(--table-chip-shadow)]">
                        <span className="text-[13px] font-semibold text-primary-text">
                          {monthGroup.label}
                        </span>
                        {activeDateInMonth && (
                          <>
                            <span className="text-[12px] text-tertiary-text/40 select-none">·</span>
                            <span className="text-[13px] font-medium text-[var(--red)]">
                              {activeDateInMonth}
                            </span>
                          </>
                        )}
                      </span>
                    </div>

                    {/* ── Date groups within this month ── */}
                    <div className="space-y-6 pb-6">
                      {monthGroup.dateGroups.map((dayGroup) => (
                        <div key={dayGroup.dateKey} ref={(el) => setDateGroupRef(dayGroup.dateKey, el)}>
                          {/* Day label — inline, not sticky */}
                          <div className="pb-3 pt-1">
                            <span
                              className={cn(
                                "text-[13px] font-medium",
                                dayGroup.status === "today"
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-tertiary-text"
                              )}
                            >
                              {dayGroup.label}
                            </span>
                          </div>

                          {/* Event cards — grouped by mega event when 2+ share the same one */}
                          <div className="space-y-4">
                            {(() => {
                              const subGroups = groupDayEventsByMegaEvent(dayGroup.events);
                              return subGroups.map((sg) => {
                                // Group events under an accordion if they belong to a mega event
                                if (sg.megaEventKey !== "__none__") {
                                  return (
                                    <MegaEventAccordion
                                      key={sg.megaEventKey}
                                      group={sg}
                                      onEventClick={handleRowClick}
                                      interestedEventKeys={interestedEventKeys}
                                      onToggleInterested={handleToggleInterested}
                                      megaEvents={eventsFilterOptionsQuery.data?.mega_events ?? undefined}
                                    />
                                  );
                                }
                                // Single event or no mega event — render flat
                                return sg.events.map((event) => (
                                  <EventCard
                                    key={getEventIdentityKey(event)}
                                    event={event}
                                    onClick={handleRowClick}
                                    isInterested={interestedEventKeys.has(getEventIdentityKey(event))}
                                    onToggleInterested={handleToggleInterested}
                                    megaEvents={eventsFilterOptionsQuery.data?.mega_events ?? undefined}
                                  />
                                ));
                              });
                            })()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  );
                })}
              </div>
            )}

            {/* ── Infinite scroll sentinel ── */}
            <div ref={loadMoreRef} className="h-px" />

            {isFetchingNextPage && (
              <div className="space-y-4 py-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <EventCardSkeleton key={i} />
                ))}
              </div>
            )}
          </div>

          {/* Right column: Sidebar (hidden on mobile) */}
          <div className="hidden w-[300px] shrink-0 lg:block">
            <div className="sticky top-[var(--app-header-height)] pt-2">
              <EventsSidebar
                events={savedEventsOnly ? displayEvents : undefined}
                dateKeys={savedEventsOnly ? undefined : (countQuery.data?.dateKeys ?? [])}
                cityCounts={
                  savedEventsOnly
                    ? undefined
                    : (countQuery.data?.cityCounts ?? [])
                }
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                onDateClick={scrollToDate}
                selectedCity={selectedCities.length > 0 ? selectedCities[0] : undefined}
                onCityClick={handleGlobeCityClick}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Event Detail Drawer ── */}
      <EventDetailDrawer
        event={drawerEvent}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        megaEvents={eventsFilterOptionsQuery.data?.mega_events ?? undefined}
      />
    </div>
  );
}
