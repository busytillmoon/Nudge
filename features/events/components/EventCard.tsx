"use client";

import { Heart } from "@phosphor-icons/react";
import { cn, formatCompactNumber } from "@/lib/utils";
import {
  ExternalLink,
  UsersIcon,
} from "@/components/icons";
import { getCountryFlagEmojiForLocation } from "../countryFlag";
import { getMegaEventDisplayName, getMegaEventLogoUrl } from "@/features/audiences/audienceFilterConfig";
import type { EventListItem, EventPerson } from "../types";

/* ── Date / time helpers ── */

function formatTime(value?: string) {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

function formatTimeRange(start?: string, end?: string) {
  const s = formatTime(start);
  const e = formatTime(end);
  if (!s) return null;
  if (!e) return s;
  return `${s} – ${e}`;
}

function formatDayOfWeek(value?: string) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("en", { weekday: "long" }).format(d);
}

function formatShortDate(value?: string) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("en", { month: "long", day: "numeric" }).format(d);
}

function formatTimezoneWithOffset(tz: string, dateStr?: string): string {
  const date = dateStr ? new Date(dateStr) : new Date();
  try {
    const parts = new Intl.DateTimeFormat("en", {
      timeZone: tz,
      timeZoneName: "shortOffset",
    }).formatToParts(date);
    const offset = parts.find((p) => p.type === "timeZoneName")?.value ?? "";
    // Convert "GMT+X" / "GMT-X" / "GMT" → "UTC+X" / "UTC-X" / "UTC"
    const utcOffset = offset.replace(/^GMT/, "UTC");
    // Show "TZ (UTC+X)" or just "UTC+X" if tz is already a plain abbreviation
    const tzShort = tz.includes("/") ? tz.split("/").pop()!.replace(/_/g, " ") : tz;
    return utcOffset === "UTC" ? `${tzShort} (UTC)` : `${tzShort} (${utcOffset})`;
  } catch {
    return tz;
  }
}

function formatGuests(value?: number) {
  if (typeof value !== "number") return null;
  if (value === 0) return "–";
  if (value < 1000) return value.toLocaleString();
  return formatCompactNumber(value, 1);
}

/* ── Event status ── */

export type EventStatus = "live" | "upcoming" | "past";

export function getEventStatus(event: EventListItem): EventStatus {
  const now = Date.now();
  const startRaw = event.startDateTime ?? event.eventDate;
  const endRaw = event.endDateTime;

  if (!startRaw) return "upcoming"; // no date → treat as upcoming

  const start = new Date(startRaw).getTime();
  if (Number.isNaN(start)) return "upcoming";

  // If there's an end time, check if we're between start and end
  if (endRaw) {
    const end = new Date(endRaw).getTime();
    if (!Number.isNaN(end)) {
      if (now >= start && now <= end) return "live";
      if (now > end) return "past";
      return "upcoming";
    }
  }

  // No end time — treat same-day as live, past if before today
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  if (start >= todayStart.getTime() && start <= todayEnd.getTime()) return "live";
  if (start < todayStart.getTime()) return "past";
  return "upcoming";
}

/* ── Status badge ── */

const STATUS_CONFIG: Record<EventStatus, { label: string; dot?: boolean; className: string }> = {
  live: {
    label: "Live",
    dot: true,
    className:
      "bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400",
  },
  upcoming: {
    label: "Upcoming",
    className:
      "bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400",
  },
  past: {
    label: "Ended",
    className:
      "bg-neutral-500/10 text-neutral-500 dark:bg-neutral-500/20 dark:text-neutral-400",
  },
};

function StatusBadge({ status }: { status: EventStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-semibold leading-none",
        cfg.className
      )}
    >
      {cfg.dot && (
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
        </span>
      )}
      {cfg.label}
    </span>
  );
}

/* ── Category badge ── */

const CATEGORY_STYLES: Record<string, string> = {
  builder:
    "bg-sky-500/10 text-sky-700 dark:bg-sky-500/20 dark:text-sky-400",
  investor:
    "bg-violet-500/10 text-violet-700 dark:bg-violet-500/20 dark:text-violet-400",
  fitness:
    "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400",
  social:
    "bg-pink-500/10 text-pink-700 dark:bg-pink-500/20 dark:text-pink-400",
  general:
    "bg-neutral-500/10 text-neutral-600 dark:bg-neutral-500/20 dark:text-neutral-400",
};

/* ── Score pill ── */

function scoreTone(score?: number) {
  if (typeof score !== "number")
    return "bg-neutral-100 text-neutral-400 dark:bg-neutral-800 dark:text-neutral-500";
  if (score >= 80)
    return "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400";
  if (score >= 60)
    return "bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400";
  return "bg-orange-500/10 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400";
}

/* ── Main card ── */

export default function EventCard({
  event,
  onClick,
  isInterested,
  onToggleInterested,
  megaEvents,
  hideMegaEvent,
}: {
  event: EventListItem;
  onClick?: (event: EventListItem) => void;
  isInterested?: boolean;
  onToggleInterested?: (event: EventListItem) => void;
  /** Mega events from filter options — used to match display names to mega event cards */
  megaEvents?: Array<{ mega_event: string; mega_event_calender_api_id: string }> | null;
  /** When true, hides the mega event name row (used inside grouped accordions) */
  hideMegaEvent?: boolean;
}) {
  const status = getEventStatus(event);
  const isPast = status === "past";
  const timeRange = formatTimeRange(event.startDateTime, event.endDateTime);
  const dayOfWeek = formatDayOfWeek(event.startDateTime ?? event.eventDate);
  const shortDate = formatShortDate(event.startDateTime ?? event.eventDate);
  const timezone = (event as EventListItem & { timezone?: string }).timezone ?? null;
  const location = [event.city, event.country].filter(Boolean).join(", ") || null;
  const flag = getCountryFlagEmojiForLocation(event.country, event.city);
  const guests = formatGuests(event.guestsCount);

  const allPeople: EventPerson[] = [...(event.hosts ?? []), ...(event.featuredGuests ?? [])];
  const MAX_AVATARS = 4;
  const visiblePeople = allPeople.slice(0, MAX_AVATARS);
  const overflowCount = allPeople.length - MAX_AVATARS;

  const megaLogoUrl = event.megaEventName ? getMegaEventLogoUrl(event.megaEventName) : null;
  const megaDisplayName = event.megaEventName
    ? getMegaEventDisplayName(event.megaEventId ?? event.megaEventName, megaEvents)
    : null;

  return (
    <div
      onClick={() => onClick?.(event)}
      className={cn(
        "group/card relative cursor-pointer rounded-xl border px-3.5 py-3 transition-all duration-200",
        "border-[var(--table-chip-border)] bg-white dark:bg-[#1e2024]",
        "shadow-[0_2px_8px_rgba(0,0,0,0.07),0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.35),0_1px_2px_rgba(0,0,0,0.2)]",
        "hover:shadow-[0_4px_16px_rgba(0,0,0,0.10),0_1px_3px_rgba(0,0,0,0.06)] dark:hover:shadow-[0_4px_16px_rgba(0,0,0,0.45),0_1px_3px_rgba(0,0,0,0.25)]",
        "hover:border-[color-mix(in_srgb,var(--table-chip-border)_60%,var(--primary-text)_40%)]",
        isPast && "opacity-60 hover:opacity-80"
      )}
    >
      {/* ── Mega event name (hidden when inside a grouped accordion) ── */}
      {!hideMegaEvent && megaDisplayName && (
        <div className="mb-1.5">
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <span className="flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden rounded-[4px] border border-[var(--table-chip-border)] bg-secondary-bg">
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
                {megaDisplayName.charAt(0)}
              </span>
            </span>
            <span className="truncate text-[13px] text-tertiary-text">{megaDisplayName}</span>
          </span>
        </div>
      )}

      {/* ── Row 1: Title + category pill + score ── */}
      <div className="flex items-start justify-between gap-2">
        <h3
          className={cn(
            "min-w-0 flex-1 text-[15px] font-semibold leading-snug text-primary-text",
            isPast && "line-clamp-1"
          )}
        >
          {event.eventName}
        </h3>
        <div className="flex shrink-0 items-center gap-1.5">
          {event.eventCategory && (
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2 py-0.5 text-[13px] font-medium",
                CATEGORY_STYLES[event.eventCategory] ?? CATEGORY_STYLES.general
              )}
            >
              {event.eventCategory.charAt(0).toUpperCase() + event.eventCategory.slice(1)}
            </span>
          )}
          {typeof event.eventScore === "number" && (
            <span
              className={cn(
                "inline-flex min-w-[32px] items-center justify-center rounded-full px-2 py-0.5 text-[13px] font-bold tabular-nums",
                scoreTone(event.eventScore)
              )}
            >
              {event.eventScore.toFixed(event.eventScore >= 10 ? 0 : 1)}
            </span>
          )}
        </div>
      </div>

      {/* ── Row 2: Location ── */}
      {location && (
        <div className="mt-1.5 text-[13px] text-secondary-text">
          <span className="flex items-center gap-1">
            {flag && (
              <span className="text-[13px] leading-none" aria-hidden>{flag}</span>
            )}
            <span className="truncate max-w-[200px] font-medium">{location}</span>
          </span>
        </div>
      )}

      {/* ── Row 2.5: Hosts & featured guests avatars ── */}
      {visiblePeople.length > 0 && (
        <div className="mt-1.5 flex items-center gap-1.5">
          <div className="flex -space-x-1.5">
            {visiblePeople.map((person, idx) => (
              <div
                key={`${person.apiId ?? person.name}-${idx}`}
                title={person.name}
                className="relative h-5 w-5 shrink-0 overflow-hidden rounded-full border border-[var(--table-chip-border)] bg-secondary-bg"
              >
                {person.avatarUrl ? (
                  <img
                    src={person.avatarUrl}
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
                  style={{ display: person.avatarUrl ? "none" : "flex" }}
                  className="absolute inset-0 items-center justify-center text-[8px] font-bold uppercase text-tertiary-text"
                >
                  {person.name.charAt(0)}
                </span>
              </div>
            ))}
            {overflowCount > 0 && (
              <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--table-chip-border)] bg-secondary-bg text-[9px] font-semibold text-tertiary-text">
                +{overflowCount}
              </div>
            )}
          </div>
          <span className="truncate text-[12px] text-tertiary-text">
            {visiblePeople.slice(0, 2).map((p) => p.name).join(", ")}
            {allPeople.length > 2 && ` +${allPeople.length - 2}`}
          </span>
        </div>
      )}

      {/* ── Row 3: Day · Date · Time  ——  attendees | heart ── */}
      <div className={cn("flex items-center gap-x-2 text-[13px] text-secondary-text", location ? "mt-1" : "mt-1.5")}>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5">
          {dayOfWeek && <span>{dayOfWeek}</span>}
          {shortDate && <span>{shortDate}</span>}

          {timeRange && (
            <>
              {(dayOfWeek || shortDate) && (
                <span className="text-tertiary-text/50 select-none">·</span>
              )}
              <span className="whitespace-nowrap">
                {timeRange}
                {timezone && (
                  <span className="ml-1 text-[13px] text-tertiary-text">
                    {formatTimezoneWithOffset(timezone, event.startDateTime)}
                  </span>
                )}
              </span>
            </>
          )}

          {event.eventUrl && (
            <>
              {(dayOfWeek || shortDate || timeRange) && (
                <span className="text-tertiary-text/50 select-none">·</span>
              )}
              <a
                href={event.eventUrl}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-[13px] text-tertiary-text transition-colors hover:text-secondary-text"
              >
                <ExternalLink className="h-3 w-3" />
                Event page
              </a>
            </>
          )}
        </div>

        {/* Attendees + heart — right side */}
        <div className="flex shrink-0 items-center gap-1.5">
          {guests && (
            <span className="flex items-center gap-1 text-[13px] font-medium text-secondary-text tabular-nums">
              <UsersIcon className="h-3 w-3 text-tertiary-text" />
              {guests}
            </span>
          )}
          {guests && (
            <span className="text-[12px] text-tertiary-text/50 select-none">|</span>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleInterested?.(event);
            }}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-tertiary-text transition-colors hover:text-[var(--red)]"
            aria-label={isInterested ? "Remove from interested" : "Add to interested"}
          >
            <Heart
              size={15}
              weight={isInterested ? "fill" : "regular"}
              className={isInterested ? "text-[var(--red)]" : undefined}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
